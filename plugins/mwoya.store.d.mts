import mwoyaStore = require('./mwoya.store.js');

export type {
  CreateStoreOptions,
  SubscribeOptions,
  WatchOptions,
  DeriveOptions,
  Unsubscribe,
  StorePatch,
  MwStore,
  MwStoreApi,
  MwStorePlugin
} from './mwoya.store.js';

export declare const version: mwoyaStore.MwStoreApi['version'];
export declare const create: mwoyaStore.MwStoreApi['create'];
export declare const shallowEqual: mwoyaStore.MwStoreApi['shallowEqual'];

export default mwoyaStore;
