# mwoya.js v2.0.0

Imperative, explicit, zero-dependency, zero-build Vanilla JS DOM UI core.

**Design philosophy**: Not a declarative framework, and no reactive magic — no virtual DOM, no signals, no Proxies, no templates, and no compiler. You create real DOM nodes, update them explicitly when you want, and keep full control over execution order.

- **10 public functions**: `mw.h`, `mw.svg`, `mw.render`, `mw.clear`, `mw.destroy`, `mw.data.get/set/clear`, `mw.use`, `mw.createInstance`
- **Imperative & intuitive**: Real `HTMLElement`/`SVGElement` nodes returned directly (`mw.h()` for HTML, `mw.svg()` for SVG); explicit updates without hidden re-render cycles; explicit `comp.el` and 1D `children` arrays (no auto-unwrapping or recursive flattening)
- **Clean DOM**: Zero internal attributes added to your markup — cleanup tracking runs via an isolated `WeakMap`
- **Safe by default**: No `innerHTML` (`textContent` only) and automatic `javascript:`/`vbscript:` URL blocking on URL attributes (`href`, `src`, `action`, `formaction`, `xlink:href`)
- **Fast keyed lists**: Longest Increasing Subsequence (LIS) minimal DOM moves with `{ el, update }` reuse
- **Tiny footprint**: `mwoya.min.js` is **5.59 KB gzipped** (13.87 KB minified)
- **Optional explicit store**: `plugins/mwoya.store.js` (**1.74 KB gzipped**) for microtask-batched pub/sub state, `watch(selector, fn, { abortable? })` with shallow equality, pull-based `derive(selector, compute)` memoization, and direct `ref` cleanup integration
- **TypeScript & AI-ready**: Full CJS + ESM `.d.ts`/`.d.mts` definitions and `llms.txt` quick reference included

## Design Principles & Non-Goals

`mwoya.js` intentionally draws clear boundaries to stay tiny, predictable, and fast:

- **No declarative or reactive magic**: No VDOM, signals, Proxies, template compilers, or hidden re-render cycles. You create real DOM nodes and update them explicitly (`mw.h()` for HTML, `mw.svg()` for SVG, explicit CSS units with no auto-`px`, explicit `comp.el` and `[...rows]` with no `{ el }` auto-unwrapping or nested-array flattening).
- **Clean DOM via `WeakMap`**: Zero internal DOM attributes are written to your markup; listeners, `ref` cleanups, and keyed maps live in an isolated `WeakMap`.
- **No `MutationObserver` / external DOM spying**: `mwoya.js` does not observe external `el.remove()` or `innerHTML = ''` mutations (which add overhead and break legitimate node moves). Always tear down managed nodes via `mw.destroy()`/`mw.clear()`, and isolate third-party widgets inside a dedicated container cleaned up in `ref`.
- **Not an untrusted-JSON sanitizer**: Structural safety (`textContent` only, no `innerHTML`) plus `javascript:`/`vbscript:` URL blocking is built in, without false-positive tag/attribute blacklists (`script`, `data:`, `on*`). Sanitize untrusted inputs at the application boundary or with CSP.
- **Minimal core over defensive bloat**: Guard real runtime hazards (re-entrant keyed renders, orphan `ref` cleanups, `O(N^2)` reconciliation) with minimal code, and avoid heavy abstractions or speculative edge-case bloat.

## CDN (Zero Build)

### Classic `<script>` (jsDelivr — GitHub tag)

```html
<script src="https://cdn.jsdelivr.net/gh/pariad84/mwoya.js@v2.0.0/mwoya.min.js"></script>
<!-- Optional store plugin -->
<script src="https://cdn.jsdelivr.net/gh/pariad84/mwoya.js@v2.0.0/plugins/mwoya.store.min.js"></script>
```

### Native ES Modules (`<script type="module">`)

```html
<script type="module">
  import mw, { h, render } from 'https://cdn.jsdelivr.net/gh/pariad84/mwoya.js@v2.0.0/mwoya.min.mjs';
  import mwoyaStore from 'https://cdn.jsdelivr.net/gh/pariad84/mwoya.js@v2.0.0/plugins/mwoya.store.min.mjs';

  mw.use({ plugin: mwoyaStore });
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
        mw.render({ target: label, text: `Count: ${count}` });
      }
    }
  });

  mw.render({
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

  mw.render({ target: document.querySelector('#app'), children: app });
</script>
```

## Node.js / Bundlers (ESM & CommonJS)

```js
// ES Modules
import mw, { h, render } from 'mwoya.js';
import mwoyaStore from 'mwoya.js/store';

mw.use({ plugin: mwoyaStore });
```

```js
// CommonJS
const mw = require('mwoya.js');
const mwoyaStore = require('mwoya.js/store');

mw.use({ plugin: mwoyaStore });
```

## Bundle Sizes

| File | Raw | Gzip | Format |
|---|---:|---:|---|
| `mwoya.js` | 38.68 KB | 8.04 KB | Browser Global / CJS (source) |
| `mwoya.min.js` | 13.60 KB | 5.47 KB | Browser Global / CJS (minified) |
| `mwoya.mjs` | 39.07 KB | 8.22 KB | ES Module |
| `mwoya.min.mjs` | 13.89 KB | 5.61 KB | ES Module (minified) |
| `plugins/mwoya.store.js` | 12.58 KB | 2.75 KB | Browser Global / CJS (source) |
| `plugins/mwoya.store.min.js` | 4.33 KB | 1.74 KB | Browser Global / CJS (minified) |
| `plugins/mwoya.store.mjs` | 12.97 KB | 2.93 KB | ES Module |
| `plugins/mwoya.store.min.mjs` | 4.49 KB | 1.81 KB | ES Module (minified) |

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
│   └── mwoya.store.d.ts / mwoya.store.d.mts
├── scripts/
│   └── build.mjs
└── examples/
    ├── todo-store.html      # Starter: core + optional store plugin
    ├── spreadsheet.html     # Showcase: formula engine & SVG chart
    └── space-shooter.html   # Showcase: 60fps SVG arcade game
```

## Core API

| Function | Purpose |
|---|---|
| `mw.h(spec)` | Create an HTML element (`children` accepts a single node/primitive or 1D array; `DocumentFragment` children are unpacked) |
| `mw.svg(spec)` | Create an SVG-namespace element (`svg`, `path`, `circle`, `title`, etc.) |
| `mw.render(opt)` | Patch `target` in place or render a (keyed/unkeyed) `items` list |
| `mw.clear({ target })` | Run cleanups on managed descendants and empty `target` |
| `mw.destroy({ target })` | Run cleanups on `target` + descendants and remove `target` |
| `mw.data.get/set/clear` | Form-to-data binding for standard named HTML controls (`input[name]`, `select[name]`, `textarea[name]`) |
| `mw.use({ plugin, options? })` | Register a plugin (e.g. `mwoyaStore`) |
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

## AI / LLM Usage

Provide `llms.txt` as context when working with AI coding assistants for complete API rules and recommended imperative patterns.

## License

MIT
