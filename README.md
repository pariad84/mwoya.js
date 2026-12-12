# mwoya.js v1.0.0

Ultra-simple, zero-dependency, zero-build Vanilla JS UI core with zero implicit magic.

- **10 public functions**: `mw.h`, `mw.svg`, `mw.render`, `mw.clear`, `mw.destroy`, `mw.data.get/set/clear`, `mw.use`, `mw.createInstance`
- **Clean DOM**: Zero internal attributes added to your markup — cleanup tracking runs via an isolated `WeakMap`
- **Secure by default**: No `innerHTML`, blocks unsafe tags, inline `on*` attributes, `srcdoc`, and unsafe URL schemes (with strict raster-image `data:` whitelist)
- **Fast keyed lists**: Longest Increasing Subsequence (LIS) minimal DOM moves with `{ el, update }` reuse
- **Optional zero-magic store**: `plugins/mwoya.store.js` for microtask-batched state, `watch(selector, fn)` with shallow equality, and direct `ref` cleanup integration
- **TypeScript & AI-ready**: Full UMD `.d.ts` definitions and `llms.txt` quick reference included

## Directory Structure

```text
mwoya.js/
├── package.json
├── README.md
├── LICENSE
├── llms.txt
├── mwoya.js
├── mwoya.d.ts
├── plugins/
│   ├── mwoya.store.js
│   └── mwoya.store.d.ts
└── examples/
    ├── todo-store.html      # Starter: core + official store plugin
    ├── spreadsheet.html     # Showcase: formula engine & SVG chart
    └── space-shooter.html   # Showcase: 60fps SVG arcade game
```

## Quick Start (Browser, Zero Build)

```html
<div id="app"></div>
<script src="./mwoya.js"></script>
<script src="./plugins/mwoya.store.js"></script>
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

## CommonJS / Node.js / Bundlers

```js
const mw = require('mwoya.js');
const mwoyaStore = require('mwoya.js/store');

mw.use({ plugin: mwoyaStore });
```

## Core API

| Function | Purpose |
|---|---|
| `mw.h(spec)` | Create an HTML element (auto-namespaces unambiguous SVG tags) |
| `mw.svg(spec)` | Create an SVG-namespace element explicitly |
| `mw.render(opt)` | Patch `target` in place or render a (keyed/unkeyed) `items` list |
| `mw.clear({ target })` | Run cleanups on managed descendants and empty `target` |
| `mw.destroy({ target })` | Run cleanups on `target` + descendants and remove `target` |
| `mw.data.get/set/clear` | Form & `data-mw-bind` DOM-to-data binding with `data-mw-scope` isolation |
| `mw.use({ plugin, options? })` | Register a plugin (e.g. `mwoyaStore`) |
| `mw.createInstance()` | Create an isolated `mw` instance with its own `WeakMap` registry |

## Official Store Plugin (`plugins/mwoya.store.js`)

- `mw.store.create({ initial, maxReentrancy? })` — Create a store with a deep-cloned initial snapshot (default re-entrancy guard: `100`).
- `store.get()` — Read current state.
- `store.set(patchOrUpdater)` — Shallow-merge plain objects (no-op when values are identical, `__proto__` guarded) or run `(prev) => next`; batches synchronous updates into one microtask.
- `store.flush()` — Synchronously drain pending notifications including re-entrant updates.
- `store.subscribe(fn, { immediate? })` — Subscribe to state changes; returns `unsubscribe()`.
- `store.watch(selector, fn, { immediate?, equal? })` — Subscribe to a derived slice with default `shallowEqual`; returns `unsubscribe()`.
- `store.reset()` / `store.destroy()` / `store.listenerCount()` — Reset to initial snapshot, clear all listeners, or inspect active listener count.

## AI / LLM Usage

Provide `llms.txt` as context when working with AI coding assistants for complete API rules and recommended patterns.

## License

MIT
