/**
 * TypeScript definitions for mwoya.data.js v2.0.0
 * Official zero-magic form-to-data binding plugin for mwoya.js v2.0.0.
 */
import mw = require('../mwoya');

declare namespace mwoyaData {
  export type MwDataRoot = Element | Document | DocumentFragment;

  export interface MwDataClearOptions {
    /** Preserves `<input type="hidden">` by default; set `true` to clear hidden inputs too. */
    includeHidden?: boolean;
  }

  export interface MwDataApi {
    readonly version: string;
    /** Collected like native `FormData`: disabled controls are skipped, `number`/`range` inputs return `number` (empty -> `null`). */
    get(el: mw.MwNullableTarget<MwDataRoot>): Record<string, unknown>;
    set<E extends MwDataRoot = Element>(
      el: mw.MwNullableTarget<E>,
      values: Record<string, unknown>
    ): mw.MwNullableTarget<E>;
    clear<E extends MwDataRoot = Element>(
      el: mw.MwNullableTarget<E>,
      opt?: MwDataClearOptions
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
