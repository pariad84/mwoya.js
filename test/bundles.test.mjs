import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const pkg = require('../package.json');

describe('distribution bundles (CJS, ESM, minified, browser global)', () => {
  it('loads CJS source and minified bundles with matching version and API', () => {
    for (const corePath of ['../mwoya.js', '../mwoya.min.js']) {
      const mw = require(corePath);
      assert.equal(mw.version, pkg.version);
      assert.equal(mw.data, undefined, `${corePath} should not bundle mw.data in core`);
      assert.equal(mw.render, undefined, `${corePath} should expose update/list instead of render`);
      for (const fn of ['h', 'svg', 'update', 'list', 'clear', 'destroy', 'use', 'createInstance']) {
        assert.ok(mw[fn], `${corePath} missing ${fn}`);
      }
    }
    for (const pluginPath of [
      '../plugins/mwoya.store.js',
      '../plugins/mwoya.store.min.js',
      '../plugins/mwoya.data.js',
      '../plugins/mwoya.data.min.js'
    ]) {
      const plugin = require(pluginPath);
      assert.equal(typeof plugin, 'function');
      assert.equal(plugin.version, pkg.version);
    }
  });

  it('loads ESM source and minified bundles with named + default exports and zero global pollution', async () => {
    for (const [corePath, storePath, dataPath] of [
      ['../mwoya.mjs', '../plugins/mwoya.store.mjs', '../plugins/mwoya.data.mjs'],
      ['../mwoya.min.mjs', '../plugins/mwoya.store.min.mjs', '../plugins/mwoya.data.min.mjs']
    ]) {
      const core = await import(corePath);
      const store = await import(storePath);
      const data = await import(dataPath);
      assert.equal(globalThis.mw, undefined);
      assert.equal(globalThis.mwoyaStore, undefined);
      assert.equal(globalThis.mwoyaData, undefined);
      assert.equal(core.version, pkg.version);
      assert.equal(core.default.version, pkg.version);
      assert.equal(core.h, core.default.h);
      assert.equal(store.version, pkg.version);
      assert.equal(typeof store.default, 'function');
      assert.equal(data.version, pkg.version);
      assert.equal(typeof data.default, 'function');
      assert.equal(typeof data.get, 'function');
      const inst = core.createInstance();
      inst.use({ plugin: store.default });
      inst.use({ plugin: data.default });
      const s = inst.store.create({ initial: { v: 1 } });
      s.set({ v: 2 });
      assert.equal(s.get().v, 2);
      assert.deepEqual(inst.data.get({ target: null }), {});
    }
  });

  it('attaches globals in browser script mode and guards duplicate/mismatched loads', () => {
    const warnings = [];
    const sandbox = {
      console: {
        warn: (...args) => warnings.push(args.join(' ')),
        error: (...args) => warnings.push(args.join(' '))
      }
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;

    const coreMin = readFileSync(new URL('../mwoya.min.js', import.meta.url), 'utf8');
    const storeMin = readFileSync(new URL('../plugins/mwoya.store.min.js', import.meta.url), 'utf8');
    const dataMin = readFileSync(new URL('../plugins/mwoya.data.min.js', import.meta.url), 'utf8');

    vm.runInNewContext(coreMin, sandbox);
    vm.runInNewContext(storeMin, sandbox);
    vm.runInNewContext(dataMin, sandbox);
    assert.equal(sandbox.mw.version, pkg.version);
    assert.equal(sandbox.mwoyaStore.version, pkg.version);
    assert.equal(sandbox.mwoyaData.version, pkg.version);

    const firstMw = sandbox.mw;
    const firstStore = sandbox.mwoyaStore;
    const firstData = sandbox.mwoyaData;

    // Same-version reload is a silent no-op preserving existing instances
    vm.runInNewContext(coreMin, sandbox);
    vm.runInNewContext(storeMin, sandbox);
    vm.runInNewContext(dataMin, sandbox);
    assert.equal(sandbox.mw, firstMw);
    assert.equal(sandbox.mwoyaStore, firstStore);
    assert.equal(sandbox.mwoyaData, firstData);
    assert.equal(warnings.length, 0);

    // Mismatched-version reload warns and preserves existing version
    sandbox.mw = { version: '0.9.0' };
    sandbox.mwoyaStore = { version: '0.9.0' };
    sandbox.mwoyaData = { version: '0.9.0' };
    vm.runInNewContext(coreMin, sandbox);
    vm.runInNewContext(storeMin, sandbox);
    vm.runInNewContext(dataMin, sandbox);
    assert.equal(sandbox.mw.version, '0.9.0');
    assert.equal(sandbox.mwoyaStore.version, '0.9.0');
    assert.equal(sandbox.mwoyaData.version, '0.9.0');
    assert.equal(warnings.length, 3);
    assert.match(warnings[0], /version mismatch/);
    assert.match(warnings[1], /version mismatch/);
    assert.match(warnings[2], /version mismatch/);
  });
});
