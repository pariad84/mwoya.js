import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import mw from '../mwoya.mjs';
import mwoyaStore from '../plugins/mwoya.store.mjs';
import { setupDom } from './helpers/dom.mjs';

const flushMicrotasks = () => new Promise((r) => queueMicrotask(() => queueMicrotask(r)));

describe('mwoya.store.js plugin', () => {
  let env;
  let inst;

  beforeEach(() => {
    env = setupDom();
    inst = mw.createInstance();
    inst.use({ plugin: mwoyaStore });
  });

  afterEach(async () => {
    await env.teardown();
  });

  it('batches synchronous set() updates into a single microtask notification and supports flush()', async () => {
    const store = inst.store.create({ initial: { count: 0, text: 'a' } });
    const events = [];
    store.subscribe((next, prev) => events.push({ next, prev }));

    store.set({ count: 1 });
    store.set({ count: 2 });
    store.set({ text: 'b' });
    assert.equal(events.length, 0);

    await flushMicrotasks();
    assert.equal(events.length, 1);
    assert.deepEqual(events[0].prev, { count: 0, text: 'a' });
    assert.deepEqual(events[0].next, { count: 2, text: 'b' });

    // Identical shallow patch is a no-op
    store.set({ count: 2, text: 'b' });
    store.flush();
    assert.equal(events.length, 1);

    // Synchronous flush()
    store.set({ count: 3 });
    store.flush();
    assert.equal(events.length, 2);
    assert.equal(events[1].next.count, 3);
  });

  it('guards against __proto__ pollution in plain-object patches', () => {
    const store = inst.store.create({ initial: { safe: true } });
    const malicious = JSON.parse('{"__proto__":{"polluted":true},"safe":false}');
    store.set(malicious);
    assert.equal(({}).polluted, undefined);
    assert.equal(store.get().safe, false);
  });

  it('handles subscribe() during pending batch without duplicate fire', async () => {
    const store = inst.store.create({ initial: { count: 0 } });
    store.set({ count: 1 });

    const seen = [];
    store.subscribe((next) => seen.push(next.count));

    await flushMicrotasks();
    assert.deepEqual(seen, []);

    store.set({ count: 2 });
    await flushMicrotasks();
    assert.deepEqual(seen, [2]);
  });

  it('watch() notifies only when selected slice changes and integrates with ref cleanup', async () => {
    const store = inst.store.create({ initial: { count: 0, filter: 'all' } });
    const calls = [];

    const badge = inst.h({
      tag: 'span',
      ref: (el) => store.watch(
        (s) => ({ count: s.count }),
        (slice) => {
          calls.push(slice.count);
          el.textContent = String(slice.count);
        },
        { immediate: true }
      )
    });

    assert.equal(badge.textContent, '0');
    assert.deepEqual(calls, [0]);
    assert.equal(store.listenerCount(), 1);

    // Unrelated field change should not trigger watcher
    store.set({ filter: 'done' });
    store.flush();
    assert.deepEqual(calls, [0]);

    // Relevant field change updates DOM
    store.set({ count: 5 });
    store.flush();
    assert.equal(badge.textContent, '5');
    assert.deepEqual(calls, [0, 5]);

    // Destroying element automatically unsubscribes watcher
    inst.destroy({ target: badge });
    assert.equal(store.listenerCount(), 0);
    store.set({ count: 9 });
    store.flush();
    assert.deepEqual(calls, [0, 5]);
  });

  it('deep-clones initial state for reset() and skips no-op resets', () => {
    const initial = { items: [1, 2], created: new Date('2026-01-01T00:00:00Z'), set: new Set(['a']) };
    const store = inst.store.create({ initial });
    initial.items.push(999);
    assert.deepEqual(store.get().items, [1, 2]);

    let notifications = 0;
    store.subscribe(() => { notifications += 1; });

    store.reset();
    store.flush();
    assert.equal(notifications, 0);

    store.set({ items: [3] });
    store.flush();
    assert.equal(notifications, 1);

    store.reset();
    store.flush();
    assert.equal(notifications, 2);
    assert.deepEqual(store.get().items, [1, 2]);
  });

  it('guards against infinite re-entrant set() loops via maxReentrancy', () => {
    const store = inst.store.create({ initial: { n: 0 }, maxReentrancy: 3 });
    const origError = console.error;
    const errors = [];
    console.error = (...args) => errors.push(args.join(' '));
    try {
      store.subscribe((s) => {
        store.set({ n: s.n + 1 });
      });
      store.set({ n: 1 });
      store.flush();
      assert.equal(store.get().n, 5);
      assert.ok(errors.some((e) => e.includes('max re-entrancy depth (3) exceeded')));
    } finally {
      console.error = origError;
    }

    store.destroy();
    assert.equal(store.listenerCount(), 0);
  });

  it('memoizes derived values via store.derive()', () => {
    const store = inst.store.create({ initial: { items: [1, 2, 3], unrelated: 0 } });
    let runs = 0;
    const getSum = store.derive(
      (s) => s.items,
      (items) => {
        runs++;
        return items.reduce((a, b) => a + b, 0);
      }
    );

    assert.equal(getSum(), 6);
    assert.equal(getSum(), 6);
    assert.equal(runs, 1);

    store.set({ unrelated: 1 });
    assert.equal(getSum(), 6);
    assert.equal(runs, 1);

    store.set({ items: [1, 2, 3, 4] });
    assert.equal(getSum(), 10);
    assert.equal(runs, 2);
    store.destroy();
  });

  it('aborts previous async work when watch({ abortable: true }) re-triggers or unsubscribes', () => {
    const store = inst.store.create({ initial: { q: 'a' } });
    const signals = [];
    const unsub = store.watch(
      (s) => s.q,
      (_q, _prev, _state, signal) => {
        signals.push(signal);
      },
      { immediate: true, abortable: true }
    );

    assert.equal(signals.length, 1);
    assert.equal(signals[0].aborted, false);

    store.set({ q: 'ab' });
    store.flush();
    assert.equal(signals.length, 2);
    assert.equal(signals[0].aborted, true);
    assert.equal(signals[1].aborted, false);

    unsub();
    assert.equal(signals[1].aborted, true);
    store.destroy();
  });

  it('notifies mid-batch immediate subscriber when state reverts A -> B -> A before flush', () => {
    const store = inst.store.create({ initial: { v: 'A' } });
    const seen = [];

    store.set({ v: 'B' });
    store.subscribe((next, prev) => {
      seen.push([next.v, prev ? prev.v : undefined]);
    }, { immediate: true });
    store.set({ v: 'A' });
    store.flush();

    assert.deepEqual(seen, [['B', undefined], ['A', 'B']]);
    store.destroy();
  });

  it('deep-clones TypedArray, DataView, ArrayBuffer, and Node Buffer for reset() equality', () => {
    const ab = new ArrayBuffer(4);
    new Uint8Array(ab).set([1, 2, 3, 4]);
    const u8 = new Uint8Array([10, 20, 30]);
    const buf = Buffer.from([7, 8, 9]);
    const store = inst.store.create({ initial: { ab, u8, buf } });

    // Mutate external references after store creation; snapshot must stay intact
    new Uint8Array(ab)[0] = 99;
    u8[0] = 99;
    buf[0] = 99;

    const next = store.reset();
    assert.deepEqual(Array.from(new Uint8Array(next.ab)), [1, 2, 3, 4]);
    assert.deepEqual(Array.from(next.u8), [10, 20, 30]);
    assert.ok(Buffer.isBuffer(next.buf));
    assert.deepEqual(Array.from(next.buf), [7, 8, 9]);

    // Second reset with identical binary contents should be a no-op
    let calls = 0;
    store.subscribe(() => { calls++; });
    store.reset();
    store.flush();
    assert.equal(calls, 0);
    store.destroy();
  });

  it('does not poison derive() cache when compute throws and guards abort-triggered unsubscribe', () => {
    const store = inst.store.create({ initial: { n: 1 } });
    let shouldThrow = true;
    const getVal = store.derive(
      (s) => s.n,
      (n) => {
        if (shouldThrow) throw new Error('boom');
        return n * 10;
      }
    );

    assert.throws(() => getVal(), /boom/);
    shouldThrow = false;
    assert.equal(getVal(), 10);

    let retriggeredAfterUnsub = false;
    let unsub;
    unsub = store.watch(
      (s) => s.n,
      (n, _prev, _state, signal) => {
        if (n === 1) {
          signal.addEventListener('abort', () => { unsub(); });
        } else {
          retriggeredAfterUnsub = true;
        }
      },
      { immediate: true, abortable: true }
    );

    store.set({ n: 2 });
    store.flush();
    assert.equal(retriggeredAfterUnsub, false);
    store.destroy();
  });

  it('prevents abortable watch re-triggering when abort callback flushes during unsubscribe() or destroy()', () => {
    const store = inst.store.create({ initial: { q: 'a' } });
    const calls = [];
    const signals = [];
    const unsub = store.watch(
      (s) => s.q,
      (q, _prev, _state, signal) => {
        calls.push(q);
        signals.push(signal);
        if (q === 'a') {
          signal.addEventListener('abort', () => {
            store.set({ q: 'after-unsub' });
            store.flush();
          });
        }
      },
      { immediate: true, abortable: true }
    );

    unsub();
    assert.deepEqual(calls, ['a']);
    assert.equal(signals.length, 1);
    assert.equal(signals[0].aborted, true);

    let countDuringDestroyAbort = -1;
    store.watch(
      (s) => s.q,
      (_q, _prev, _state, signal) => {
        signal.addEventListener('abort', () => {
          countDuringDestroyAbort = store.listenerCount();
        });
      },
      { immediate: true, abortable: true }
    );
    store.destroy();
    assert.equal(countDuringDestroyAbort, 0);
  });
});
