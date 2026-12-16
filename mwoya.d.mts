import mw = require('./mwoya.js');

export type {
  MwChildItem,
  MwChild,
  MwClassItem,
  MwClassValue,
  MwUnitlessCssProp,
  MwCssLengthOrStringProp,
  MwStyleObject,
  MwStyleValue,
  MwEventHandler,
  MwEventListener,
  MwEventMap,
  MwDelegateHandler,
  MwDelegateListener,
  MwDelegateMap,
  MwRefCleanup,
  MwRefCallback,
  MwBaseProps,
  MwHtmlSpec,
  MwSvgSpec,
  MwGenericSpec,
  MwKeyedItemResult,
  MwNullableTarget,
  MwUpdateOptions,
  MwListKeyedOptions,
  MwListOptions,
  MwTargetOption,
  MwPluginContext,
  MwUseOptions,
  MwInstance
} from './mwoya.js';

export declare const version: mw.MwInstance['version'];
export declare const h: mw.MwInstance['h'];
export declare const svg: mw.MwInstance['svg'];
export declare const update: mw.MwInstance['update'];
export declare const list: mw.MwInstance['list'];
export declare const clear: mw.MwInstance['clear'];
export declare const destroy: mw.MwInstance['destroy'];
export declare const use: mw.MwInstance['use'];
export declare const createInstance: mw.MwInstance['createInstance'];

export default mw;
