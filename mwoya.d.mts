import mw = require('./mwoya.js');

export type {
  MwComponentHandle,
  MwChild,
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
  MwAutoSvgTag,
  MwHtmlSpec,
  MwSvgSpec,
  MwGenericSpec,
  MwKeyedItemResult,
  MwNullableTarget,
  MwRenderPatchOptions,
  MwRenderKeyedListOptions,
  MwRenderListOptions,
  MwTargetOption,
  MwDataGetOptions,
  MwDataSetOptions,
  MwDataClearOptions,
  MwDataBinder,
  MwPluginContext,
  MwUseOptions,
  MwInstance
} from './mwoya.js';

export declare const version: mw.MwInstance['version'];
export declare const h: mw.MwInstance['h'];
export declare const svg: mw.MwInstance['svg'];
export declare const render: mw.MwInstance['render'];
export declare const clear: mw.MwInstance['clear'];
export declare const destroy: mw.MwInstance['destroy'];
export declare const data: mw.MwInstance['data'];
export declare const use: mw.MwInstance['use'];
export declare const createInstance: mw.MwInstance['createInstance'];

export default mw;
