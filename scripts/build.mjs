#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { transform } from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const CHECK_ONLY = process.argv.includes('--check');

const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8'));
const VERSION = pkg.version;
const REPO_URL = 'https://github.com/pariad84/mwoya.js';

const TARGETS = [
  {
    name: 'mwoya.js',
    src: 'mwoya.js',
    minJs: 'mwoya.min.js',
    mjs: 'mwoya.mjs',
    minMjs: 'mwoya.min.mjs',
    exportVar: 'mw',
    namedExports: ['version', 'h', 'svg', 'update', 'list', 'clear', 'destroy', 'use', 'createInstance']
  },
  {
    name: 'mwoya.store.js',
    src: 'plugins/mwoya.store.js',
    minJs: 'plugins/mwoya.store.min.js',
    mjs: 'plugins/mwoya.store.mjs',
    minMjs: 'plugins/mwoya.store.min.mjs',
    exportVar: 'mwoyaStore',
    namedExports: ['version', 'create', 'shallowEqual']
  },
  {
    name: 'mwoya.data.js',
    src: 'plugins/mwoya.data.js',
    minJs: 'plugins/mwoya.data.min.js',
    mjs: 'plugins/mwoya.data.mjs',
    minMjs: 'plugins/mwoya.data.min.mjs',
    exportVar: 'mwoyaData',
    namedExports: ['version', 'get', 'set', 'clear']
  }
];

function banner(name) {
  return `/*! ${name} v${VERSION} | MIT License | ${REPO_URL} */\n`;
}

function assertVersion(source, relPath) {
  const match = source.match(/const VERSION = ['"]([^'"]+)['"]/);
  if (!match || match[1] !== VERSION) {
    throw new Error(
      `Version mismatch in ${relPath}: expected "${VERSION}", found "${match ? match[1] : 'none'}"`
    );
  }
}

function wrapAsEsm(source, target) {
  const names = target.namedExports.join(', ');
  return [
    banner(target.name).trimEnd(),
    '// Auto-generated ES module wrapper. Edit ' + target.src + ' and run `npm run build`.',
    'const _mwoyaModule = { exports: {} };',
    '(function (module, exports) {',
    source.trimEnd(),
    '})(_mwoyaModule, _mwoyaModule.exports);',
    `const ${target.exportVar} = _mwoyaModule.exports;`,
    `export default ${target.exportVar};`,
    `export const { ${names} } = ${target.exportVar};`,
    ''
  ].join('\n');
}

async function minifyCode(code, { format, name }) {
  const options = {
    loader: 'js',
    minify: true,
    target: 'es2020',
    legalComments: 'none',
    banner: banner(name)
  };
  if (format) options.format = format;
  const result = await transform(code, options);
  return result.code;
}

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(2)} KB`;
}

function sriSha384(content) {
  const digest = createHash('sha384').update(content, 'utf8').digest('base64');
  return `sha384-${digest}`;
}

function writeOrCheck(relPath, content, diffs) {
  const absPath = resolve(ROOT, relPath);
  if (CHECK_ONLY) {
    const existing = existsSync(absPath) ? readFileSync(absPath, 'utf8') : null;
    if (existing !== content) {
      diffs.push(relPath);
    }
    return;
  }
  writeFileSync(absPath, content, 'utf8');
}

async function main() {
  const diffs = [];
  const rows = [];

  for (const target of TARGETS) {
    const srcCode = readFileSync(resolve(ROOT, target.src), 'utf8');
    assertVersion(srcCode, target.src);

    const minJsCode = await minifyCode(srcCode, { name: target.name });
    const mjsCode = wrapAsEsm(srcCode, target);
    const minMjsCode = await minifyCode(mjsCode, { format: 'esm', name: target.name });

    writeOrCheck(target.minJs, minJsCode, diffs);
    writeOrCheck(target.mjs, mjsCode, diffs);
    writeOrCheck(target.minMjs, minMjsCode, diffs);

    for (const [relPath, code] of [
      [target.src, srcCode],
      [target.minJs, minJsCode],
      [target.mjs, mjsCode],
      [target.minMjs, minMjsCode]
    ]) {
      const rawBytes = Buffer.byteLength(code, 'utf8');
      const gzBytes = gzipSync(code, { level: 9 }).length;
      rows.push({
        file: relPath,
        raw: formatKb(rawBytes),
        gzip: formatKb(gzBytes),
        sri: relPath.includes('.min.') ? sriSha384(code) : ''
      });
    }
  }

  if (CHECK_ONLY) {
    if (diffs.length > 0) {
      console.error('[build:check] Out-of-date build artifacts:\n  - ' + diffs.join('\n  - '));
      console.error('Run `npm run build` to regenerate them.');
      process.exit(1);
    }
    console.log(`[build:check] PASS — all artifacts match v${VERSION} sources.`);
    return;
  }

  console.log(`[build] mwoya.js v${VERSION} artifacts generated:\n`);
  for (const row of rows) {
    const line = `  ${row.file.padEnd(28)} raw ${row.raw.padStart(8)}  |  gzip ${row.gzip.padStart(8)}`;
    console.log(line);
    if (row.sri) {
      console.log(`    SRI: ${row.sri}`);
    }
  }
}

main().catch((err) => {
  console.error('[build] Error:', err);
  process.exit(1);
});
