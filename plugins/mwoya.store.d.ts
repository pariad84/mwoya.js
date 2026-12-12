/**
 * TypeScript definitions for mwoya.store.js v1.0.0
 * Official zero-magic store plugin for mwoya.js v1.0.0.
 */
import mw = require('../mwoya');

declare namespace mwoyaStore {
  export interface CreateStoreOptions<S> {
    initial: S;
    /** Max consecutive re-entrant flushes before aborting an infinite loop (default: 100). */
    maxReentrancy?: number;
  }

  export interface SubscribeOptions {
    /** When `true`, invokes the listener immediately with the current state. */
    immediate?: boolean;
  }

  export interface WatchOptions<T> {
    /** When `true`, invokes the listener immediately with the initial slice. */
    immediate?: boolean;
    /** Custom equality comparator (defaults to `shallowEqual`). */
    equal?: (prev: T, next: T) => boolean;
  }

  export type Unsubscribe = () => void;

  export type StorePatch<S> =
    | (S extends object ? Partial<S> : S)
    | ((prev: S) => S);

  export interface MwStore<S> {
    /** Returns the current state snapshot. */
    get(): S;
    /** Updates state (shallow-merges plain objects or applies updater) and schedules a batched microtask flush. */
    set(patchOrUpdater: StorePatch<S>): S;
    /** Synchronously flushes any pending batched notifications. */
    flush(): void;
    /** Subscribes to all state changes. Returns an unsubscribe function compatible with `ref`. */
    subscribe(
      fn: (next: S, prev: S | undefined) => void,
      options?: SubscribeOptions
    ): Unsubscribe;
    /** Subscribes to a selected slice; fires only when the slice changes (default: shallow equality). */
    watch<T>(
      selector: (state: S) => T,
      fn: (next: T, prev: T | undefined, state: S) => void,
      options?: WatchOptions<T>
    ): Unsubscribe;
    /** Resets state to the initial snapshot and schedules a flush. */
    reset(): S;
    /** Clears all subscribers and cancels pending flushes. */
    destroy(): void;
    /** Returns the current number of active subscribers/watchers. */
    listenerCount(): number;
  }

  export interface MwStoreApi {
    readonly version: string;
    create<S>(opt: CreateStoreOptions<S>): MwStore<S>;
    shallowEqual(a: unknown, b: unknown): boolean;
  }

  export interface MwStorePlugin extends MwStoreApi {
    (ctx: mw.MwPluginContext<unknown>): void;
  }
}

declare const mwoyaStore: mwoyaStore.MwStorePlugin;

declare module '../mwoya' {
  interface MwInstance {
    store: mwoyaStore.MwStoreApi;
  }
}

declare global {
  namespace mw {
    interface MwInstance {
      store: mwoyaStore.MwStoreApi;
    }
  }
  interface Window {
    mwoyaStore: mwoyaStore.MwStorePlugin;
  }
}

export = mwoyaStore;
export as namespace mwoyaStore;
