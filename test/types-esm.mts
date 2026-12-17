import mw, { h, svg, update, list, clear, destroy, use, createInstance, version } from '../mwoya.mjs';
import mwoyaStore, { create, shallowEqual } from '../plugins/mwoya.store.mjs';
import mwoyaData, { get as dataGet, set as dataSet, clear as dataClear } from '../plugins/mwoya.data.mjs';

const ver: string = version;
const inst = createInstance();
use({ plugin: mwoyaStore });
use({ plugin: mwoyaData });
inst.use({
  plugin: ({ addCleanup }) => {
    const off: () => void = addCleanup(h({ tag: 'div' }), () => {});
    off();
  }
});

const div: HTMLDivElement = h({ tag: 'div', text: ver, class: ['box', true && 'ready'] });
const title: SVGTitleElement = svg({ tag: 'title', text: 'chart' });
const patched: HTMLDivElement = update({ target: div, children: [title] });
const rows: HTMLLIElement[] = list({
  target: div,
  items: [{ id: 1, name: 'a' }],
  key: 'id',
  create: (it) => ({ el: h({ tag: 'li', text: it.name }), update: (n) => { void n.name; } })
});
const values: Record<string, unknown> = mw.data.get({ target: div, coerce: true });
const values2: Record<string, unknown> = dataGet({ target: div, coerce: true });
dataSet({ target: div, values: { a: 1 } });
dataClear({ target: div, includeHidden: true });
clear({ target: div });
destroy({ target: div });

const s = create({ initial: { count: 1 } });
const eq: boolean = shallowEqual({ a: 1 }, { a: 1 });
mw.store.create({ initial: { ok: true } });

void patched;
void rows;
void values;
void values2;
void s;
const panel = { el: div, reset: () => {} };
h({ tag: 'section', children: [panel.el] });
// @ts-expect-error { el } handles are not auto-unwrapped in children
h({ tag: 'section', children: [panel] });
// @ts-expect-error nested arrays are not allowed in children
h({ tag: 'section', children: [[div]] });
// @ts-expect-error object syntax is not allowed in class (use classToggle)
h({ tag: 'section', class: { active: true } });
// @ts-expect-error nested arrays are not allowed in class
h({ tag: 'section', class: [['a']] });
// @ts-expect-error key is required in list()
list({ target: div, items: [{ id: 1 }], create: () => div });
const derived: () => number = s.derive((st) => st.count, (c) => c + 1);
const unsubSig = s.watch((st) => st.count, (_n, _p, _st, sig: AbortSignal) => { void sig.aborted; }, { abortable: true });

void eq;
void derived;
void unsubSig;
