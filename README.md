# mwoya.js v2.0.0

Imperative, explicit, zero-dependency, zero-build Vanilla JS DOM UI core.

**Design philosophy**: Not a declarative framework, and no reactive magic — no virtual DOM, no signals, no Proxies, no templates, and no compiler. You create real DOM nodes, update them explicitly when you want, and keep full control over execution order.

- **8 public core functions**: `mw.h`, `mw.svg`, `mw.update`, `mw.list`, `mw.clear`, `mw.destroy`, `mw.use`, `mw.createInstance` (1 function = 1 clear responsibility & 1 return type, zero overloads)
- **Imperative & intuitive**: Real `HTMLElement`/`SVGElement` nodes returned directly (`mw.h()` for HTML, `mw.svg()` for SVG); explicit updates (`mw.update`) and list syncing (`mw.list`) without hidden re-render cycles; explicit `comp.el` and 1D `children`/`class` arrays (no auto-unwrapping or recursive flattening)
- **Clean DOM**: Zero internal attributes added to your markup — cleanup tracking runs via an isolated `WeakMap`
- **Safe by default**: No `innerHTML` (`textContent` only) and automatic `javascript:`/`vbscript:` URL blocking on URL attributes (`href`, `src`, `action`, `formaction`)
- **Fast keyed lists**: `mw.list()` with Longest Increasing Subsequence (LIS) minimal DOM moves (same key = same DOM node; optional `{ el, update }` for changing content)
- **Tiny footprint**: `mwoya.min.js` is **4.90 KB gzipped** (12.08 KB minified)
- **Optional official plugins**:
  - `plugins/mwoya.store.js` (**1.74 KB gzipped**) — microtask-batched pub/sub state, `watch(selector, fn, { abortable? })` with shallow equality, pull-based `derive(selector, compute)` memoization, and direct `ref` cleanup integration
  - `plugins/mwoya.data.js` (**1.39 KB gzipped**) — standard named HTML form-to-data binding (`get`, `set`, `clear`, zero custom `data-mw-*` attributes)
- **TypeScript & AI-ready**: Full CJS + ESM `.d.ts`/`.d.mts` definitions and `llms.txt` quick reference included

## Design Principles & Non-Goals

`mwoya.js` intentionally draws clear boundaries to stay tiny, predictable, and fast:

- **No declarative or reactive magic**: No VDOM, signals, Proxies, template compilers, or hidden re-render cycles. You create real DOM nodes and update them explicitly (`mw.h()` for HTML, `mw.svg()` for SVG, `mw.update()` for single-node patching/mounting, `mw.list()` for list syncing, explicit CSS units with no auto-`px`, explicit `comp.el` and `[...rows]` with no `{ el }` auto-unwrapping or nested-array flattening).
- **Clean DOM via `WeakMap`**: Zero internal DOM attributes are written to your markup; listeners, `ref` cleanups, and keyed maps live in an isolated `WeakMap`.
- **No `MutationObserver` / external DOM spying**: `mwoya.js` does not observe external `el.remove()` or `innerHTML = ''` mutations (which add overhead and break legitimate node moves). Always tear down managed nodes via `mw.destroy()`/`mw.clear()`, and isolate third-party widgets inside a dedicated container cleaned up in `ref`.
- **Not an untrusted-JSON sanitizer**: Structural safety (`textContent` only, no `innerHTML`) plus `javascript:`/`vbscript:` URL blocking is built in, without false-positive tag/attribute blacklists (`script`, `data:`, `on*`). Sanitize untrusted inputs at the application boundary or with CSP.
- **Minimal core over defensive bloat**: Guard real runtime hazards (re-entrant updates/lists, orphan `ref` cleanups, `O(N^2)` reconciliation) with minimal code, and avoid heavy abstractions or speculative edge-case bloat.

## CDN (Zero Build)

### Classic `<script>` (jsDelivr — GitHub tag)

```html
<script src="https://cdn.jsdelivr.net/gh/pariad84/mwoya.js@v2.0.0/mwoya.min.js"></script>
<!-- Optional official plugins -->
<script src="https://cdn.jsdelivr.net/gh/pariad84/mwoya.js@v2.0.0/plugins/mwoya.store.min.js"></script>
<script src="https://cdn.jsdelivr.net/gh/pariad84/mwoya.js@v2.0.0/plugins/mwoya.data.min.js"></script>
```

### Native ES Modules (`<script type="module">`)

```html
<script type="module">
  import mw, { h, update, list } from 'https://cdn.jsdelivr.net/gh/pariad84/mwoya.js@v2.0.0/mwoya.min.mjs';
  import mwoyaStore from 'https://cdn.jsdelivr.net/gh/pariad84/mwoya.js@v2.0.0/plugins/mwoya.store.min.mjs';
  import mwoyaData from 'https://cdn.jsdelivr.net/gh/pariad84/mwoya.js@v2.0.0/plugins/mwoya.data.min.mjs';

  mw.use({ plugin: mwoyaStore });
  mw.use({ plugin: mwoyaData });
</script>
```

### npm / unpkg / jsDelivr (when published to npm)

```html
<script src="https://cdn.jsdelivr.net/npm/mwoya.js@2.0.0/mwoya.min.js"></script>
<!-- or -->
<script src="https://unpkg.com/mwoya.js@2.0.0/mwoya.min.js"></script>
```

## Quick Start (Pure Imperative, Zero Build)

```html
<div id="app"></div>
<script src="https://cdn.jsdelivr.net/gh/pariad84/mwoya.js@v2.0.0/mwoya.min.js"></script>
<script>
  let count = 0;

  const label = mw.h({ tag: 'span', text: 'Count: 0' });
  const button = mw.h({
    tag: 'button',
    text: '+1',
    event: {
      click: () => {
        count += 1;
        mw.update({ target: label, text: `Count: ${count}` });
      }
    }
  });

  mw.update({
    target: document.querySelector('#app'),
    children: [label, button]
  });
</script>
```

### With Optional Store Plugin (`plugins/mwoya.store.js`)

```html
<div id="app"></div>
<script src="https://cdn.jsdelivr.net/gh/pariad84/mwoya.js@v2.0.0/mwoya.min.js"></script>
<script src="https://cdn.jsdelivr.net/gh/pariad84/mwoya.js@v2.0.0/plugins/mwoya.store.min.js"></script>
<script>
  mw.use({ plugin: mwoyaStore });
  const store = mw.store.create({ initial: { count: 0 } });

  const app = mw.h({
    tag: 'div',
    children: [
      mw.h({
        tag: 'span',
        ref: (el) => store.watch(
          (s) => s.count,
          (c) => { el.textContent = `Count: ${c}`; },
          { immediate: true }
        )
      }),
      mw.h({
        tag: 'button',
        text: '+1',
        event: { click: () => store.set((s) => ({ ...s, count: s.count + 1 })) }
      })
    ]
  });

  mw.update({ target: document.querySelector('#app'), children: app });
</script>
```

## Node.js / Bundlers (ESM & CommonJS)

```js
// ES Modules
import mw, { h, update, list } from 'mwoya.js';
import mwoyaStore from 'mwoya.js/store';
import mwoyaData from 'mwoya.js/data';

mw.use({ plugin: mwoyaStore });
mw.use({ plugin: mwoyaData });
```

```js
// CommonJS
const mw = require('mwoya.js');
const mwoyaStore = require('mwoya.js/store');
const mwoyaData = require('mwoya.js/data');

mw.use({ plugin: mwoyaStore });
mw.use({ plugin: mwoyaData });
```

## Bundle Sizes

| File | Raw | Gzip | Format |
|---|---:|---:|---|
| `mwoya.js` | 33.24 KB | 7.27 KB | Browser Global / CJS (source) |
| `mwoya.min.js` | 12.08 KB | 4.90 KB | Browser Global / CJS (minified) |
| `mwoya.mjs` | 33.63 KB | 7.46 KB | ES Module |
| `mwoya.min.mjs` | 12.37 KB | 5.04 KB | ES Module (minified) |
| `plugins/mwoya.store.js` | 12.58 KB | 2.75 KB | Browser Global / CJS (source) |
| `plugins/mwoya.store.min.js` | 4.33 KB | 1.74 KB | Browser Global / CJS (minified) |
| `plugins/mwoya.store.mjs` | 12.97 KB | 2.93 KB | ES Module |
| `plugins/mwoya.store.min.mjs` | 4.49 KB | 1.81 KB | ES Module (minified) |
| `plugins/mwoya.data.js` | 7.32 KB | 2.02 KB | Browser Global / CJS (source) |
| `plugins/mwoya.data.min.js` | 3.15 KB | 1.39 KB | Browser Global / CJS (minified) |
| `plugins/mwoya.data.mjs` | 7.71 KB | 2.19 KB | ES Module |
| `plugins/mwoya.data.min.mjs` | 3.31 KB | 1.47 KB | ES Module (minified) |

Regenerate artifacts, print SRI (`sha384`) hashes, and run all tests & type checks:

```bash
npm run build
npm run check
```

## Directory Structure

```text
mwoya.js/
├── package.json
├── README.md
├── LICENSE
├── llms.txt
├── mwoya.js / mwoya.min.js
├── mwoya.mjs / mwoya.min.mjs
├── mwoya.d.ts / mwoya.d.mts
├── plugins/
│   ├── mwoya.store.js / mwoya.store.min.js
│   ├── mwoya.store.mjs / mwoya.store.min.mjs
│   ├── mwoya.store.d.ts / mwoya.store.d.mts
│   ├── mwoya.data.js / mwoya.data.min.js
│   ├── mwoya.data.mjs / mwoya.data.min.mjs
│   └── mwoya.data.d.ts / mwoya.data.d.mts
├── scripts/
│   └── build.mjs
└── examples/
    ├── todo-store.html      # Starter: core + store & data plugins
    ├── spreadsheet.html     # Showcase: formula engine & SVG chart
    └── space-shooter.html   # Showcase: 60fps SVG arcade game
```

## Core API

| Function | Purpose |
|---|---|
| `mw.h(spec)` | Create an HTML element (`children` and `class` accept a single value or flat 1D array; `DocumentFragment` children are unpacked) |
| `mw.svg(spec)` | Create an SVG-namespace element (`svg`, `path`, `circle`, `title`, etc.) |
| `mw.update(opt)` | Patch a single `target` element in place or mount/replace its `children` (always returns `Element`) |
| `mw.list(opt)` | Sync an `items` array/iterable into `target` with required `key` reuse & LIS minimal moves (always returns `Element[]`; use `mw.update({ target, children: items.map(...) })` for unkeyed replacement) |
| `mw.clear({ target })` | Run cleanups on managed descendants and empty `target` |
| `mw.destroy({ target })` | Run cleanups on `target` + descendants and remove `target` |
| `mw.use({ plugin, options? })` | Register a plugin (e.g. `mwoyaStore`, `mwoyaData`) |
| `mw.createInstance()` | Create an isolated `mw` instance with its own `WeakMap` registry |

## Optional Store Plugin (`plugins/mwoya.store.js`)

- `mw.store.create({ initial, maxReentrancy? })` — Create a store with a cloned initial snapshot via `structuredClone` (with shallow fallback for non-cloneable values; default re-entrancy guard: `100`).
- `store.get()` — Read current state.
- `store.set(patchOrUpdater)` — Shallow-merge plain objects (no-op when values are identical) or run `(prev) => next`; batches synchronous updates into one microtask.
- `store.flush()` — Synchronously drain pending notifications including re-entrant updates.
- `store.subscribe(fn, { immediate? })` — Subscribe to state changes; returns `unsubscribe()`.
- `store.watch(selector, fn, { immediate?, equal?, abortable? })` — Subscribe to a selected slice with default `shallowEqual`; pass `abortable: true` to receive a 4th `AbortSignal` argument that aborts previous in-flight work on re-trigger, `unsubscribe()`, or `destroy()`.
- `store.derive(selector, compute, { equal? })` — Create a pull-based 1-step memoized getter `() => R` that recomputes `compute(slice, state)` only when `selector(state)` changes.
- `store.reset()` / `store.destroy()` / `store.listenerCount()` — Reset to initial snapshot, clear all listeners, or inspect active listener count.

## Optional Data Plugin (`plugins/mwoya.data.js`)

Register via `mw.use({ plugin: mwoyaData })` (or call `mwoyaData.get/set/clear` standalone). Works strictly on standard named HTML form controls (`input[name]`, `select[name]`, `textarea[name]`) with zero custom `data-mw-*` attributes:

- `mw.data.get({ target })` — Collect form values inside `target` like native `FormData` (skips disabled controls; supports multi-checkbox arrays, radio groups, file lists, `select[multiple]`; `type="number"`/`range` return `Number`, empty -> `null`).
- `mw.data.set({ target, values })` — Populate matching named controls inside `target`.
- `mw.data.clear({ target, includeHidden? })` — Reset controls inside `target` (preserves `<input type="hidden">` by default; pass `includeHidden: true` to clear hidden inputs too).

## AI / LLM Usage

Provide `llms.txt` as context when working with AI coding assistants for complete API rules and recommended imperative patterns.

## License

MIT
