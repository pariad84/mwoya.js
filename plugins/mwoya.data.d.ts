/**
 * TypeScript definitions for mwoya.data.js v2.0.0
 * Official zero-magic form-to-data binding plugin for mwoya.js v2.0.0.
 */
import mw = require('../mwoya');

declare namespace mwoyaData {
  export interface MwDataGetOptions {
    /** Collected like native `FormData`: disabled controls are skipped, `number`/`range` inputs return `number` (empty -> `null`). */
    target: mw.MwNullableTarget<Element | Document | DocumentFragment>;
  }

  export interface MwDataSetOptions<E extends Element | Document | DocumentFragment = Element> {
    target: mw.MwNullableTarget<E>;
    values: Record<string, unknown>;
  }

  export interface MwDataClearOptions<E extends Element | Document | DocumentFragment = Element> {
    target: mw.MwNullableTarget<E>;
    /** Preserves `<input type="hidden">` by default; set `true` to clear hidden inputs too. */
    includeHidden?: boolean;
  }

  export interface MwDataApi {
    readonly version: string;
    get(opt: MwDataGetOptions): Record<string, unknown>;
    set<E extends Element | Document | DocumentFragment = Element>(
      opt: MwDataSetOptions<E>
    ): mw.MwNullableTarget<E>;
    clear<E extends Element | Document | DocumentFragment = Element>(
      opt: MwDataClearOptions<E>
    ): mw.MwNullableTarget<E>;
  }

  export interface MwDataPlugin extends MwDataApi {
    (ctx: mw.MwPluginContext<unknown>): void;
  }
}

declare const mwoyaData: mwoyaData.MwDataPlugin;

declare global {
  namespace mw {
    interface MwInstance {
      data: mwoyaData.MwDataApi;
    }
  }
  interface Window {
    mwoyaData: mwoyaData.MwDataPlugin;
  }
}

export = mwoyaData;
export as namespace mwoyaData;
