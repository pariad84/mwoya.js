/*! mwoya.store.js v2.0.0 | MIT License | https://github.com/pariad84/mwoya.js */
// Auto-generated ES module wrapper. Edit plugins/mwoya.store.js and run `npm run build`.
const _mwoyaModule = { exports: {} };
(function (module, exports) {
/**
 * mwoya.store.js v2.0.0
 * Official zero-magic state store plugin for mwoya.js v2.0.0.
 *
 * Features:
 * - Microtask batching (multiple synchronous `set()` calls flush once)
 * - Re-entrancy safe (calling `set()` inside listeners flushes in the next microtask)
 * - Selective slice subscriptions via `watch(selector, fn, { abortable? })` with shallow equality
 * - Pull-based 1-step memoized getters via `derive(selector, compute)`
 * - Direct `ref` cleanup integration (`ref: (el) => store.watch(...)`)
 * - Zero Proxy/Signal magic, zero dependencies
 *
 * Usage:
 *   mw.use({ plugin: mwoyaStore });
 *   const store = mw.store.create({ initial: { count: 0 } });
 */
(function (global) {
    'use strict';

    const VERSION = '2.0.0';
    const hasOwn = Object.prototype.hasOwnProperty;
    const isCommonJS = typeof module !== 'undefined' && typeof module.exports === 'object' && module.exports !== null;

    if (!isCommonJS && global.mwoyaStore && global.mwoyaStore.version) {
        if (global.mwoyaStore.version !== VERSION) {
            console.warn(`[mw.store] version mismatch: existing v${global.mwoyaStore.version} kept over v${VERSION}`);
        }
        return;
    }

    const scheduleMicrotask = typeof queueMicrotask === 'function'
        ? queueMicrotask
        : (fn) => Promise.resolve().then(fn);

    function isPlainObject(v) {
        if (!v || typeof v !== 'object') return false;
        const proto = Object.getPrototypeOf(v);
        return proto === Object.prototype || proto === null;
    }

    function shallowEqual(a, b) {
        if (Object.is(a, b)) return true;
        if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
        if (Array.isArray(a) || Array.isArray(b)) {
            if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
            for (let i = 0; i < a.length; i++) {
                if (!Object.is(a[i], b[i])) return false;
            }
            return true;
        }
        if (!isPlainObject(a) || !isPlainObject(b)) return false;
        const keysA = Object.keys(a);
        const keysB = Object.keys(b);
        if (keysA.length !== keysB.length) return false;
        for (let i = 0; i < keysA.length; i++) {
            const k = keysA[i];
            if (!hasOwn.call(b, k) || !Object.is(a[k], b[k])) return false;
        }
        return true;
    }

    function cloneValue(v) {
        if (v === null || typeof v !== 'object') return v;
        if (typeof structuredClone === 'function') {
            try {
                return structuredClone(v);
            } catch (_) {}
        }
        if (Array.isArray(v)) return v.slice();
        return isPlainObject(v) ? Object.assign({}, v) : v;
    }

    function createStore(opt) {
        if (!opt || typeof opt !== 'object' || !hasOwn.call(opt, 'initial')) {
            throw new Error('[mw.store] create() requires an object with an "initial" property');
        }

        const initialSnapshot = cloneValue(opt.initial);
        let state = cloneValue(opt.initial);
        let lastNotifiedState = state;
        const MAX_REENTRANCY = (typeof opt.maxReentrancy === 'number' && opt.maxReentrancy >= 0) ? opt.maxReentrancy : 100;
        const UNSET = {};
        let destroyed = false;
        let pending = false;
        let flushing = false;
        let reentryCount = 0;
        const listeners = new Set();

        function abortEntry(entry) {
            if (entry.controller) {
                const ctrl = entry.controller;
                entry.controller = null;
                try { ctrl.abort(); } catch (_) {}
            }
        }

        function notifyAll(syncDrain) {
            while (pending && !destroyed) {
                pending = false;
                const prevState = lastNotifiedState;
                const nextState = state;
                const sameAsLastNotified = Object.is(prevState, nextState);
                lastNotifiedState = nextState;

                flushing = true;
                try {
                    const snapshot = Array.from(listeners);
                    for (let i = 0; i < snapshot.length; i++) {
                        const entry = snapshot[i];
                        if (!listeners.has(entry)) continue;
                        try {
                            if (entry.selector) {
                                const nextSlice = entry.selector(nextState);
                                if (!entry.equal(entry.prevSlice, nextSlice)) {
                                    const oldSlice = entry.prevSlice;
                                    entry.prevSlice = nextSlice;
                                    if (entry.abortable) {
                                        abortEntry(entry);
                                        if (destroyed || !listeners.has(entry)) continue;
                                        const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
                                        entry.controller = ctrl;
                                        entry.fn(nextSlice, oldSlice, nextState, ctrl ? ctrl.signal : undefined);
                                    } else {
                                        entry.fn(nextSlice, oldSlice, nextState);
                                    }
                                }
                            } else {
                                if (entry.skipState !== UNSET) {
                                    const seenState = entry.skipState;
                                    entry.skipState = UNSET;
                                    if (Object.is(seenState, nextState)) continue;
                                    entry.fn(nextState, seenState);
                                } else if (!sameAsLastNotified) {
                                    entry.fn(nextState, prevState);
                                }
                            }
                        } catch (err) {
                            console.error('[mw.store] listener error:', err);
                        }
                    }
                } finally {
                    flushing = false;
                }

                if (pending && !destroyed) {
                    reentryCount += 1;
                    if (reentryCount > MAX_REENTRANCY) {
                        pending = false;
                        reentryCount = 0;
                        console.error('[mw.store] max re-entrancy depth (' + MAX_REENTRANCY + ') exceeded; aborting flush cycle');
                        return;
                    }
                    if (syncDrain) continue;
                    pending = false;
                    scheduleFlush();
                    return;
                } else {
                    reentryCount = 0;
                    return;
                }
            }
        }

        function scheduleFlush() {
            if (pending || destroyed) return;
            pending = true;
            if (!flushing) {
                scheduleMicrotask(() => notifyAll(false));
            }
        }

        const api = {
            get() {
                return state;
            },

            set(patchOrUpdater) {
                if (destroyed) return state;
                let next;
                if (typeof patchOrUpdater === 'function') {
                    next = patchOrUpdater(state);
                } else if (isPlainObject(patchOrUpdater) && isPlainObject(state)) {
                    const keys = Object.keys(patchOrUpdater);
                    let changed = false;
                    for (let i = 0; i < keys.length; i++) {
                        const k = keys[i];
                        if (!hasOwn.call(state, k) || !Object.is(state[k], patchOrUpdater[k])) {
                            changed = true;
                            break;
                        }
                    }
                    if (!changed) return state;
                    next = Object.assign({}, state, patchOrUpdater);
                } else {
                    next = patchOrUpdater;
                }
                if (Object.is(next, state)) return state;
                state = next;
                scheduleFlush();
                return state;
            },

            flush() {
                if (destroyed || !pending || flushing) return;
                notifyAll(true);
            },

            subscribe(fn, options) {
                if (typeof fn !== 'function') {
                    throw new Error('[mw.store] subscribe() requires a listener function');
                }
                if (destroyed) return () => {};
                const entry = { fn, selector: null, equal: null, prevSlice: undefined, skipState: pending ? state : UNSET };
                listeners.add(entry);
                if (options && options.immediate) {
                    try {
                        fn(state, undefined);
                    } catch (err) {
                        console.error('[mw.store] listener error:', err);
                    }
                }
                return () => {
                    listeners.delete(entry);
                };
            },

            watch(selector, fn, options) {
                if (typeof selector !== 'function' || typeof fn !== 'function') {
                    throw new Error('[mw.store] watch() requires selector and listener functions');
                }
                if (destroyed) return () => {};
                const equal = (options && typeof options.equal === 'function') ? options.equal : shallowEqual;
                const abortable = Boolean(options && options.abortable);
                const initialSlice = selector(state);
                const entry = { fn, selector, equal, prevSlice: initialSlice, abortable, controller: null };
                listeners.add(entry);
                if (options && options.immediate) {
                    try {
                        if (abortable) {
                            const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
                            entry.controller = ctrl;
                            fn(initialSlice, undefined, state, ctrl ? ctrl.signal : undefined);
                        } else {
                            fn(initialSlice, undefined, state);
                        }
                    } catch (err) {
                        console.error('[mw.store] listener error:', err);
                    }
                }
                return () => {
                    listeners.delete(entry);
                    abortEntry(entry);
                };
            },

            derive(selector, compute, options) {
                if (typeof selector !== 'function' || typeof compute !== 'function') {
                    throw new Error('[mw.store] derive() requires selector and compute functions');
                }
                const equal = (options && typeof options.equal === 'function') ? options.equal : shallowEqual;
                let initialized = false;
                let prevSlice;
                let cached;
                return function getDerived() {
                    const curState = state;
                    const nextSlice = selector(curState);
                    if (!initialized || !equal(prevSlice, nextSlice)) {
                        const nextValue = compute(nextSlice, curState);
                        prevSlice = nextSlice;
                        cached = nextValue;
                        initialized = true;
                    }
                    return cached;
                };
            },

            reset() {
                if (destroyed) return state;
                state = cloneValue(initialSnapshot);
                scheduleFlush();
                return state;
            },

            destroy() {
                destroyed = true;
                pending = false;
                reentryCount = 0;
                const snapshot = Array.from(listeners);
                listeners.clear();
                snapshot.forEach(abortEntry);
            },

            listenerCount() {
                return listeners.size;
            }
        };

        return api;
    }

    function mwoyaStore(ctx) {
        if (!ctx || !ctx.mw) {
            throw new Error('[mw.store] must be registered via mw.use({ plugin: mwoyaStore })');
        }
        ctx.mw.store = {
            version: VERSION,
            create: createStore,
            shallowEqual
        };
    }

    mwoyaStore.version = VERSION;
    mwoyaStore.create = createStore;
    mwoyaStore.shallowEqual = shallowEqual;

    if (isCommonJS) {
        module.exports = mwoyaStore;
    } else {
        global.mwoyaStore = mwoyaStore;
    }
})(typeof globalThis !== 'undefined' ? globalThis : window);
})(_mwoyaModule, _mwoyaModule.exports);
const mwoyaStore = _mwoyaModule.exports;
export default mwoyaStore;
export const { version, create, shallowEqual } = mwoyaStore;
