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
      for (const fn of ['h', 'svg', 'render', 'clear', 'destroy', 'data', 'use', 'createInstance']) {
        assert.ok(mw[fn], `${corePath} missing ${fn}`);
      }
    }
    for (const storePath of ['../plugins/mwoya.store.js', '../plugins/mwoya.store.min.js']) {
      const storePlugin = require(storePath);
      assert.equal(typeof storePlugin, 'function');
      assert.equal(storePlugin.version, pkg.version);
    }
  });

  it('loads ESM source and minified bundles with named + default exports and zero global pollution', async () => {
    for (const [corePath, storePath] of [
      ['../mwoya.mjs', '../plugins/mwoya.store.mjs'],
      ['../mwoya.min.mjs', '../plugins/mwoya.store.min.mjs']
    ]) {
      const core = await import(corePath);
      const store = await import(storePath);
      assert.equal(globalThis.mw, undefined);
      assert.equal(globalThis.mwoyaStore, undefined);
      assert.equal(core.version, pkg.version);
      assert.equal(core.default.version, pkg.version);
      assert.equal(core.h, core.default.h);
      assert.equal(store.version, pkg.version);
      assert.equal(typeof store.default, 'function');
      const inst = core.createInstance();
      inst.use({ plugin: store.default });
      const s = inst.store.create({ initial: { v: 1 } });
      s.set({ v: 2 });
      assert.equal(s.get().v, 2);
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

    vm.runInNewContext(coreMin, sandbox);
    vm.runInNewContext(storeMin, sandbox);
    assert.equal(sandbox.mw.version, pkg.version);
    assert.equal(sandbox.mwoyaStore.version, pkg.version);

    const firstMw = sandbox.mw;
    const firstStore = sandbox.mwoyaStore;

    // Same-version reload is a silent no-op preserving existing instances
    vm.runInNewContext(coreMin, sandbox);
    vm.runInNewContext(storeMin, sandbox);
    assert.equal(sandbox.mw, firstMw);
    assert.equal(sandbox.mwoyaStore, firstStore);
    assert.equal(warnings.length, 0);

    // Mismatched-version reload warns and preserves existing version
    sandbox.mw = { version: '0.9.0' };
    sandbox.mwoyaStore = { version: '0.9.0' };
    vm.runInNewContext(coreMin, sandbox);
    vm.runInNewContext(storeMin, sandbox);
    assert.equal(sandbox.mw.version, '0.9.0');
    assert.equal(sandbox.mwoyaStore.version, '0.9.0');
    assert.equal(warnings.length, 2);
    assert.match(warnings[0], /version mismatch/);
    assert.match(warnings[1], /version mismatch/);
  });
});
