import mw = require('../mwoya.js');
import mwoyaStore = require('../plugins/mwoya.store.js');
import mwoyaData = require('../plugins/mwoya.data.js');

mw.use({ plugin: mwoyaStore });
mw.use({ plugin: mwoyaData });
mw.use({
  plugin: ({ mw: m, addCleanup }) => {
    const el = m.h({ tag: 'div', text: 'hi' });
    const off: () => void = addCleanup(el, () => {});
    const snap: Record<string, unknown> = m.data.get({ target: el });
    void snap;
    off();
  }
});

const btn: HTMLButtonElement = mw.h({
  tag: 'button',
  class: ['btn', true && 'active'],
  classToggle: { active: true },
  style: { width: '100px', opacity: 0.9, '--x': '1px' },
  event: { click: (e: MouseEvent) => { void e.clientX; } }
});

const circle: SVGCircleElement = mw.svg({ tag: 'circle', cx: '10', cy: '10', r: '5' });
const anim: SVGAnimateElement = mw.svg({ tag: 'animate', attributeName: 'opacity' });

const store = mw.store.create({ initial: { count: 0 } });
const unsub: () => void = store.watch(
  (s) => s.count,
  (next: number, prev: number | undefined) => { void next; void prev; },
  { immediate: true }
);

const updatedBtn: HTMLButtonElement = mw.update({ target: btn, text: 'clicked', classToggle: { active: false } });
const listNodes: HTMLLIElement[] = mw.list({
  target: document.body,
  items: [{ id: 1, name: 'a' }],
  key: 'id',
  create: (item) => ({
    el: mw.h({ tag: 'li', text: item.name }),
    update: (next) => { void next.name; }
  })
});

void updatedBtn;
void listNodes;
void circle;
void anim;
const handle = { el: btn, focus: () => btn.focus() };
mw.h({ tag: 'div', children: [handle.el] });
// @ts-expect-error { el } handles are not auto-unwrapped in children
mw.h({ tag: 'div', children: [handle] });
// @ts-expect-error nested arrays are not allowed in children
mw.h({ tag: 'div', children: [[btn]] });
// @ts-expect-error object syntax is not allowed in class (use classToggle)
mw.h({ tag: 'div', class: ['btn', { active: true }] });
// @ts-expect-error empty must be text or a factory, not a pre-built node
mw.list({ target: document.body, items: [{ id: 1 }], key: 'id', create: () => btn, empty: btn });
// @ts-expect-error key is required in mw.list()
mw.list({ target: document.body, items: [{ id: 1 }], create: () => btn });

const getDoubled: () => number = store.derive((s) => s.count, (c) => c * 2);
const unsubAbort: () => void = store.watch(
  (s) => s.count,
  (next: number, _prev, _state, signal: AbortSignal) => { void next; void signal.aborted; },
  { abortable: true }
);

void unsub;
void getDoubled;
void unsubAbort;
