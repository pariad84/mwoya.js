import mw, { h, svg, render, clear, destroy, data, use, createInstance, version } from '../mwoya.mjs';
import mwoyaStore, { create, shallowEqual } from '../plugins/mwoya.store.mjs';

const ver: string = version;
const inst = createInstance();
use({ plugin: mwoyaStore });
inst.use({
  plugin: ({ addCleanup }) => {
    const off: () => void = addCleanup(h({ tag: 'div' }), () => {});
    off();
  }
});

const div: HTMLDivElement = h({ tag: 'div', text: ver });
const title: SVGTitleElement = svg({ tag: 'title', text: 'chart' });
render({ target: div, children: [title] });
const values: Record<string, unknown> = data.get({ target: div, coerce: true });
clear({ target: div });
destroy({ target: div });

const s = create({ initial: { count: 1 } });
const eq: boolean = shallowEqual({ a: 1 }, { a: 1 });
mw.store.create({ initial: { ok: true } });

void values;
void s;
void eq;
