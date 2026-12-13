/**
 * TypeScript definitions for mwoya.js v1.0.0
 * Zero-dependency, zero-build Vanilla JS UI core (single-object API).
 *
 * File must keep the `.d.ts` extension (`mwoya.d.ts`).
 * Works in:
 * - Plain JS editors (VS Code / Cursor / Antigravity) via global `mw` (`const { h } = mw`)
 * - CommonJS (`const mw = require('./mwoya')`)
 * - TypeScript ESM (`import mw from './mwoya'` with `esModuleInterop: true`)
 */

declare namespace mw {
  export interface MwComponentHandle<E extends Node = Node> {
    readonly el: E;
  }

  export type MwChild =
    | Node
    | MwComponentHandle
    | string
    | number
    | boolean
    | null
    | undefined
    | readonly MwChild[];

  export type MwClassValue =
    | string
    | null
    | false
    | undefined
    | readonly MwClassValue[]
    | Record<string, boolean | null | undefined>;

  /**
   * CSS properties that legitimately accept unitless numbers in mwoya.js.
   * Length properties (width, height, padding, margin, top, left, fontSize, etc.)
   * intentionally require strings with units (e.g. '100px') because mwoya.js
   * never auto-appends 'px'.
   */
  export type MwUnitlessCssProp =
    | 'opacity'
    | 'zIndex'
    | 'flex'
    | 'flexGrow'
    | 'flexShrink'
    | 'fontWeight'
    | 'lineHeight'
    | 'order'
    | 'zoom'
    | 'columnCount'
    | 'fillOpacity'
    | 'strokeOpacity'
    | 'strokeMiterlimit'
    | 'orphans'
    | 'widows'
    | 'tabSize'
    | 'scale';

  export type MwCssLengthOrStringProp = Exclude<
    keyof {
      [K in keyof CSSStyleDeclaration as CSSStyleDeclaration[K] extends string ? K : never]: true;
    },
    MwUnitlessCssProp | 'length' | 'parentRule'
  >;

  export type MwStyleObject = {
    [K in MwUnitlessCssProp]?: string | number | null | false;
  } & {
    [K in MwCssLengthOrStringProp]?: string | null | false;
  } & {
    [cssVar: `--${string}`]: string | number | null | false;
    [kebabProp: `${string}-${string}`]: string | number | null | false;
  };

  export type MwStyleValue = MwStyleObject | string | null | false | undefined;

  /** Bivariant handler so specific event subtypes (e.g. MouseEvent, KeyboardEvent) assign cleanly. */
  export type MwEventHandler<E extends Event = Event> = {
    bivarianceHack(event: E): void;
  }['bivarianceHack'];

  export type MwEventListener<E extends Event = Event> =
    | MwEventHandler<E>
    | {
        handler: MwEventHandler<E>;
        options?: boolean | AddEventListenerOptions;
      }
    | null
    | false;

  export type MwEventMap = {
    [K in keyof HTMLElementEventMap]?: MwEventListener<HTMLElementEventMap[K]>;
  } & {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [customEvent: string]: MwEventListener<any> | undefined;
  };

  /** Bivariant delegate handler with `HTMLElement` default for `matchedEl` (supports `.dataset`, `.focus()`, etc.). */
  export type MwDelegateHandler<E extends Event = any, T extends Element = HTMLElement> = {
    bivarianceHack(event: E, matchedEl: T): void;
  }['bivarianceHack'];

  export type MwDelegateListener<E extends Event = any, T extends Element = HTMLElement> =
    | MwDelegateHandler<E, T>
    | {
        handler: MwDelegateHandler<E, T>;
        options?: boolean | AddEventListenerOptions;
      }
    | null
    | false;

  export type MwDelegateMap = Record<string, MwDelegateListener | undefined>;

  export type MwRefCleanup<E extends Element = Element> = (el: E) => void;
  export type MwRefCallback<E extends Element = Element> =
    | ((el: E) => void | MwRefCleanup<E>)
    | null;

  export interface MwBaseProps<E extends Element = Element> {
    /** Replaces the element's class list. Pass `null` or `false` on update to remove. */
    class?: MwClassValue;
    /** Toggles space-separated classes without wiping existing ones (preferred on `render()` updates). */
    classToggle?: Record<string, boolean | null | undefined>;
    /**
     * Inline styles. No automatic `px` suffix is added: pass units for lengths
     * (e.g. `width: '100px'`). Numbers are allowed only for unitless CSS properties.
     */
    style?: MwStyleValue;
    /** Safe `textContent` assignment (no HTML parsing). Prepended when combined with `children`. */
    text?: string | number | null | false;
    /** Child nodes/text. Nested arrays are flattened; booleans/null/undefined are skipped. */
    children?: MwChild;
    /** Sets `.value` on form controls (safe for clearing `input[type="file"]`). */
    value?: string | number | null;
    /** DOM event listeners. Omitted keys are preserved on `render()`; pass `null`/`false` to remove. */
    event?: MwEventMap | null | false;
    /** Delegated listeners keyed as `'event selector'` (e.g. `'click .item'`). */
    delegate?: MwDelegateMap | null | false;
    /**
     * Runs when the element is created/updated (before DOM connection in `mw.h()`).
     * Return a cleanup function to run automatically on `destroy`/`clear`/`render` or `ref: null`.
     */
    ref?: MwRefCallback<E>;
    /** `hidden: 'until-found'` preserves the string; `true` sets `""`; falsy removes. */
    hidden?: boolean | 'until-found' | '' | 0;
    /** Enumerated boolean attributes serialize to `"true"` / `"false"`. */
    draggable?: boolean | 'true' | 'false';
    spellcheck?: boolean | 'true' | 'false';
    contenteditable?: boolean | 'true' | 'false' | 'plaintext-only';
    /** Serializes booleans to `"yes"` / `"no"`. */
    translate?: boolean | 'yes' | 'no';
    /** Standard boolean attributes (coerced by truthiness). */
    disabled?: boolean;
    readonly?: boolean;
    required?: boolean;
    checked?: boolean;
    selected?: boolean;
    multiple?: boolean;
    open?: boolean;
    autofocus?: boolean;
    indeterminate?: boolean;
    /** Forces a single checkbox to be collected as an array by `mw.data.get()`. */
    'data-mw-bind-array'?: boolean | '';
    /** Scopes `mw.data.get/set/clear` boundaries on nested drawers/modals. */
    'data-mw-scope'?: string;
    /** Binds leaf elements (e.g. `<span>`, `<td>`) or controls to `mw.data.get/set/clear`. */
    'data-mw-bind'?: string;
    /**
     * Additional HTML/SVG, `aria-*`, or `data-*` attributes.
     * Note: `on*` inline handler attributes and unsafe URLs (`javascript:`, `srcdoc`, etc.)
     * are blocked automatically by mwoya.js.
     */
    [attr: string]: unknown;
  }

  /** Unambiguous SVG tags automatically created in the SVG namespace by `mw.h()`. */
  export type MwAutoSvgTag =
    | 'svg'
    | 'path'
    | 'circle'
    | 'rect'
    | 'line'
    | 'polyline'
    | 'polygon'
    | 'ellipse'
    | 'g'
    | 'defs'
    | 'symbol'
    | 'use'
    | 'text'
    | 'image'
    | 'clipPath'
    | 'mask'
    | 'pattern'
    | 'marker'
    | 'linearGradient'
    | 'radialGradient'
    | 'stop'
    | 'textPath'
    | 'tspan'
    | 'foreignObject'
    | 'desc'
    | 'metadata'
    | 'filter'
    | 'feGaussianBlur'
    | 'feDropShadow'
    | 'feOffset'
    | 'feBlend'
    | 'feColorMatrix'
    | 'feComposite'
    | 'feFlood'
    | 'feMerge'
    | 'feMergeNode'
    | 'feMorphology'
    | 'feTurbulence'
    | 'feDisplacementMap';

  export type MwHtmlSpec<K extends keyof HTMLElementTagNameMap> = MwBaseProps<
    HTMLElementTagNameMap[K]
  > & {
    tag: K;
  };

  export type MwSvgSpec<K extends keyof SVGElementTagNameMap> = MwBaseProps<
    SVGElementTagNameMap[K]
  > & {
    tag: K;
  };

  export type MwGenericSpec = MwBaseProps<Element> & {
    tag: string;
  };

  export interface MwKeyedItemResult<T, E extends Node = Element> {
    el: E;
    update: (item: T, index: number) => void;
  }

  export type MwNullableTarget<E extends Element = Element> = E | null | undefined | false;

  export interface MwRenderPatchOptions<E extends Element = Element> extends MwBaseProps<E> {
    target: MwNullableTarget<E>;
    items?: undefined;
  }

  export interface MwRenderKeyedListOptions<T, E extends Node = Element> {
    target: MwNullableTarget<Element>;
    items: readonly T[] | Iterable<T> | null;
    key: (keyof T & string) | ((item: T, index: number) => string | number);
    create: (item: T, index: number) => MwKeyedItemResult<T, E> | E;
    empty?: MwChild | (() => MwChild);
  }

  export interface MwRenderListOptions<T, E extends Node = Element> {
    target: MwNullableTarget<Element>;
    items: readonly T[] | Iterable<T> | null;
    key?: undefined;
    create: (item: T, index: number) => E | MwKeyedItemResult<T, E>;
    empty?: MwChild | (() => MwChild);
  }

  export interface MwTargetOption {
    target: MwNullableTarget<Element>;
  }

  export interface MwDataGetOptions {
    target: MwNullableTarget<Element | Document | DocumentFragment>;
    /** When `true`, converts `type="number"`/`range` inputs to `number` (empty string -> `null`). */
    coerce?: boolean;
  }

  export interface MwDataSetOptions<E extends Element | Document | DocumentFragment = Element> {
    target: MwNullableTarget<E>;
    values: Record<string, unknown>;
  }

  export interface MwDataClearOptions<E extends Element | Document | DocumentFragment = Element> {
    target: MwNullableTarget<E>;
    /** Preserves `<input type="hidden">` by default; set `true` to clear hidden inputs too. */
    includeHidden?: boolean;
  }

  export interface MwDataBinder {
    get(opt: MwDataGetOptions): Record<string, unknown>;
    set<E extends Element | Document | DocumentFragment = Element>(
      opt: MwDataSetOptions<E>
    ): MwNullableTarget<E>;
    clear<E extends Element | Document | DocumentFragment = Element>(
      opt: MwDataClearOptions<E>
    ): MwNullableTarget<E>;
  }

  export interface MwPluginContext<O = unknown> {
    mw: MwInstance;
    options: O;
    /** Attach an independent teardown callback to a DOM node without colliding with user `ref` cleanups. */
    addCleanup: <E extends Element = Element>(
      target: MwNullableTarget<E>,
      fn: MwRefCleanup<E>
    ) => () => void;
  }

  export interface MwUseOptions<O = unknown> {
    plugin: (ctx: MwPluginContext<O>) => void;
    options?: O;
  }

  export interface MwInstance {
    readonly version: string;

    /** Create an HTML element (or auto-namespaced SVG element for unambiguous SVG tags). */
    h<K extends MwAutoSvgTag>(spec: MwSvgSpec<K>): SVGElementTagNameMap[K];
    h<K extends keyof HTMLElementTagNameMap>(spec: MwHtmlSpec<K>): HTMLElementTagNameMap[K];
    h(spec: MwGenericSpec): HTMLElement | SVGElement;

    /** Explicitly create an SVG-namespace element (e.g. `a`, `title`, `style`, `animate`). */
    svg<K extends keyof SVGElementTagNameMap>(spec: MwSvgSpec<K>): SVGElementTagNameMap[K];
    svg(spec: MwGenericSpec): SVGElement;

    /** Render a keyed list with LIS minimal DOM moves and node reuse. */
    render<T, E extends Node = Element>(opt: MwRenderKeyedListOptions<T, E>): E[];
    /** Render an unkeyed list (replaces all child nodes on each call). */
    render<T, E extends Node = Element>(opt: MwRenderListOptions<T, E>): E[];
    /** Patch an existing target element in place (omitted keys are preserved). */
    render<E extends Element = Element>(opt: MwRenderPatchOptions<E> & { target: E }): E;
    render<E extends Element = Element>(opt: MwRenderPatchOptions<E>): MwNullableTarget<E>;

    /** Run cleanups on all managed descendants and empty `target` (keeps `target`). */
    clear(opt: MwTargetOption): void;

    /** Run cleanups on `target` and all managed descendants, then remove `target` from DOM. */
    destroy(opt: MwTargetOption): void;

    /** DOM <-> Data binding helpers (`get`, `set`, `clear`). */
    readonly data: MwDataBinder;

    /** Extend `mw` via a plugin function; returns `mw`. */
    use<O = unknown>(opt: MwUseOptions<O>): this;

    /** Create an isolated `mw` instance with its own WeakMap metadata registry. */
    createInstance(): MwInstance;

    /** Allow plugin extensions attached via `mw.use()`. */
    [pluginKey: string]: unknown;
  }
}

declare const mw: mw.MwInstance;

declare global {
  interface Window {
    mw: mw.MwInstance;
  }
}

export = mw;
export as namespace mw;
