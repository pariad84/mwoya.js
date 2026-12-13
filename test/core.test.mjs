import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import mw from '../mwoya.mjs';
import { setupDom } from './helpers/dom.mjs';

describe('mwoya.js core', () => {
  let env;
  let inst;

  beforeEach(() => {
    env = setupDom();
    inst = mw.createInstance();
  });

  afterEach(async () => {
    await env.teardown();
  });

  describe('mw.h() and mw.svg()', () => {
    it('creates HTML elements with class, style, text, children, and attributes', () => {
      const el = inst.h({
        tag: 'div',
        id: 'card',
        class: ['box', { active: true, hidden: false }],
        style: { width: '120px', opacity: 0.5, '--accent': '#4f46e5' },
        'data-id': '42',
        'aria-expanded': false,
        draggable: true,
        translate: false,
        text: 'Hello ',
        children: [inst.h({ tag: 'strong', text: 'world' }), null, false, true, 123]
      });

      assert.equal(el.tagName, 'DIV');
      assert.equal(el.id, 'card');
      assert.equal(el.getAttribute('class'), 'box active');
      assert.equal(el.style.width, '120px');
      assert.equal(el.style.opacity, '0.5');
      assert.equal(el.style.getPropertyValue('--accent'), '#4f46e5');
      assert.equal(el.getAttribute('data-id'), '42');
      assert.equal(el.getAttribute('aria-expanded'), 'false');
      assert.equal(el.getAttribute('draggable'), 'true');
      assert.equal(el.getAttribute('translate'), 'no');
      assert.equal(el.textContent, 'Hello world123');
    });

    it('auto-namespaces unambiguous SVG tags with canonical camelCase and supports explicit mw.svg()', () => {
      const svg = inst.h({
        tag: 'svg',
        viewBox: '0 0 100 100',
        children: [
          inst.h({ tag: 'defs', children: inst.h({ tag: 'lineargradient', id: 'g1' }) }),
          inst.svg({ tag: 'title', text: 'Icon' }),
          inst.h({ tag: 'circle', cx: '50', cy: '50', r: '40' })
        ]
      });

      const SVG_NS = 'http://www.w3.org/2000/svg';
      assert.equal(svg.namespaceURI, SVG_NS);
      const grad = svg.querySelector('#g1');
      assert.equal(grad.namespaceURI, SVG_NS);
      assert.equal(grad.tagName, 'linearGradient');
      assert.equal(svg.querySelector('title').namespaceURI, SVG_NS);
      assert.equal(svg.querySelector('circle').namespaceURI, SVG_NS);
    });

    it('handles boolean attrs, hidden until-found, and DOM_PROPS cleanly', () => {
      const btn = inst.h({ tag: 'button', disabled: true, hidden: 'until-found' });
      assert.equal(btn.hasAttribute('disabled'), true);
      assert.equal(btn.getAttribute('hidden'), 'until-found');

      inst.render({ target: btn, disabled: false, hidden: false });
      assert.equal(btn.hasAttribute('disabled'), false);
      assert.equal(btn.hasAttribute('hidden'), false);

      const cb = inst.h({ tag: 'input', type: 'checkbox', checked: true, indeterminate: true });
      assert.equal(cb.checked, true);
      assert.equal(cb.indeterminate, true);
    });

    it('blocks unsafe tags, inline event attributes, srcdoc, and unsafe URLs', () => {
      for (const badTag of ['script', 'base', 'meta', 'object', 'embed']) {
        assert.throws(() => inst.h({ tag: badTag }), /blocked unsafe tag/);
      }

      const origWarn = console.warn;
      const warnings = [];
      console.warn = (...args) => warnings.push(args.join(' '));
      try {
        const a = inst.h({
          tag: 'a',
          href: '  JaVaScRiPt:alert(1)',
          onclick: 'alert(1)',
          oncustom: 'bad'
        });
        assert.equal(a.hasAttribute('href'), false);
        assert.equal(a.hasAttribute('onclick'), false);
        assert.equal(a.hasAttribute('oncustom'), false);

        const iframe = inst.h({ tag: 'iframe', srcdoc: '<script>x</script>', src: 'data:text/html,hi' });
        assert.equal(iframe.hasAttribute('srcdoc'), false);
        assert.equal(iframe.hasAttribute('src'), false);

        const svgDataImg = inst.h({ tag: 'img', src: 'data:image/svg+xml,<svg/>' });
        assert.equal(svgDataImg.hasAttribute('src'), false);

        const safeImg = inst.h({ tag: 'img', src: 'data:image/png;base64,iVBORw0KGgo=' });
        assert.equal(safeImg.getAttribute('src'), 'data:image/png;base64,iVBORw0KGgo=');

        const badSrcset = inst.h({ tag: 'img', srcset: 'https://a.test/1.png 1x, javascript:evil() 2x' });
        assert.equal(badSrcset.hasAttribute('srcset'), false);

        const badAnim = inst.svg({ tag: 'animate', attributeName: 'href', values: 'https://ok.test;javascript:alert(1)' });
        assert.equal(badAnim.hasAttribute('values'), false);

        assert.ok(warnings.length >= 6);
      } finally {
        console.warn = origWarn;
      }
    });
  });

  describe('mw.render() patching & text fast path', () => {
    it('preserves omitted keys and clears when null/false is passed', () => {
      let clicks = 0;
      const el = inst.h({
        tag: 'button',
        class: 'btn primary',
        style: { color: 'red', padding: '8px' },
        event: { click: () => { clicks += 1; } }
      });

      inst.render({ target: el, classToggle: { active: true, primary: false }, style: { color: null } });
      assert.equal(el.getAttribute('class'), 'btn active');
      assert.equal(el.style.color, '');
      assert.equal(el.style.padding, '8px');

      el.dispatchEvent(new Event('click'));
      assert.equal(clicks, 1);

      inst.render({ target: el, event: { click: null } });
      el.dispatchEvent(new Event('click'));
      assert.equal(clicks, 1);
    });

    it('updates single text nodes in place without recreating Text nodes, and still cleans up elements when replaced with text', () => {
      const label = inst.h({ tag: 'span', text: '0' });
      const initialTextNode = label.firstChild;
      assert.equal(initialTextNode.nodeType, 3);

      inst.render({ target: label, text: '1' });
      assert.equal(label.firstChild, initialTextNode);
      assert.equal(label.textContent, '1');

      inst.render({ target: label, text: '1' });
      assert.equal(label.firstChild, initialTextNode);

      // Replacing managed element children with text must still trigger cleanup
      let cleaned = 0;
      const box = inst.h({
        tag: 'div',
        children: inst.h({ tag: 'span', text: 'child', ref: () => () => { cleaned += 1; } })
      });
      inst.render({ target: box, text: 'plain' });
      assert.equal(cleaned, 1);
      assert.equal(box.textContent, 'plain');

      // Passing text: null clears element
      inst.render({ target: box, text: null });
      assert.equal(box.textContent, '');
      assert.equal(box.childNodes.length, 0);
    });

    it('throws TypeError when target is a selector string and no-ops on null/undefined/false', () => {
      assert.throws(() => inst.render({ target: '#app', text: 'hi' }), TypeError);
      assert.throws(() => inst.clear({ target: '#app' }), TypeError);
      assert.throws(() => inst.destroy({ target: '#app' }), TypeError);
      assert.throws(() => inst.data.get({ target: '#app' }), TypeError);

      const origWarn = console.warn;
      console.warn = () => {};
      try {
        assert.equal(inst.render({ target: null, text: 'hi' }), null);
        assert.equal(inst.render({ target: false, text: 'hi' }), false);
      } finally {
        console.warn = origWarn;
      }
    });
  });

  describe('keyed list rendering (LIS) & reconciliation', () => {
    it('reuses DOM nodes with { el, update }, runs cleanups on removed rows, and handles empty fallback', () => {
      const ul = inst.h({ tag: 'ul' });
      const createdIds = [];
      const cleanedIds = [];

      const createRow = (item) => {
        createdIds.push(item.id);
        let span;
        const el = inst.h({
          tag: 'li',
          ref: () => () => cleanedIds.push(item.id),
          children: inst.h({ tag: 'span', ref: (n) => { span = n; } })
        });
        const update = (next) => { span.textContent = next.label; };
        update(item);
        return { el, update };
      };

      const r1 = inst.render({
        target: ul,
        items: [
          { id: 'a', label: 'A1' },
          { id: 'b', label: 'B1' },
          { id: 'c', label: 'C1' }
        ],
        key: 'id',
        create: createRow,
        empty: () => inst.h({ tag: 'li', class: 'empty', text: 'Empty' })
      });

      assert.deepEqual(createdIds, ['a', 'b', 'c']);
      assert.deepEqual(Array.from(ul.children).map((n) => n.textContent), ['A1', 'B1', 'C1']);

      // Reorder + update + remove 'b' + insert 'd'
      const r2 = inst.render({
        target: ul,
        items: [
          { id: 'c', label: 'C2' },
          { id: 'a', label: 'A2' },
          { id: 'd', label: 'D1' }
        ],
        key: 'id',
        create: createRow,
        empty: () => inst.h({ tag: 'li', class: 'empty', text: 'Empty' })
      });

      assert.equal(r2[0], r1[2], 'node c should be reused');
      assert.equal(r2[1], r1[0], 'node a should be reused');
      assert.deepEqual(cleanedIds, ['b']);
      assert.deepEqual(Array.from(ul.children).map((n) => n.textContent), ['C2', 'A2', 'D1']);

      // Empty state tears down all remaining items
      inst.render({
        target: ul,
        items: [],
        key: 'id',
        create: createRow,
        empty: () => inst.h({ tag: 'li', class: 'empty', text: 'Empty' })
      });

      assert.deepEqual(cleanedIds.sort(), ['a', 'b', 'c', 'd']);
      assert.equal(ul.querySelector('.empty').textContent, 'Empty');
    });

    it('cleans up newly created nodes if create() throws mid-list', () => {
      const ul = inst.h({ tag: 'ul' });
      let rolledBack = 0;

      assert.throws(() => {
        inst.render({
          target: ul,
          items: [1, 2, 3],
          key: (x) => x,
          create: (x) => {
            if (x === 3) throw new Error('boom');
            return {
              el: inst.h({ tag: 'li', text: String(x), ref: () => () => { rolledBack += 1; } }),
              update: () => {}
            };
          }
        });
      }, /boom/);

      assert.equal(rolledBack, 2);
    });
  });

  describe('delegate, ref cleanup, and plugin ctx.addCleanup', () => {
    it('supports delegated events including once option and removal', () => {
      const clicks = [];
      const list = inst.h({
        tag: 'ul',
        delegate: {
          'click .item': {
            handler: (_e, matched) => clicks.push(matched.dataset.id),
            options: { once: true }
          }
        },
        children: [
          inst.h({ tag: 'li', class: 'item', 'data-id': '1', children: inst.h({ tag: 'span', text: 'One' }) }),
          inst.h({ tag: 'li', class: 'item', 'data-id': '2', text: 'Two' })
        ]
      });

      list.querySelector('span').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      list.querySelector('[data-id="2"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      assert.deepEqual(clicks, ['1']);
    });

    it('lets plugins register independent cleanups via ctx.addCleanup without colliding with ref', () => {
      const log = [];

      inst.use({
        plugin: ({ mw: m, addCleanup }) => {
          m.attachLog = (el, label) => addCleanup(el, () => log.push(label));
        }
      });

      const el = inst.h({
        tag: 'div',
        ref: () => () => log.push('ref-1')
      });

      const unsubB = inst.attachLog(el, 'plugin-b');
      inst.attachLog(el, 'plugin-a');

      // Replacing ref must only run ref-1 and must NOT clobber plugin cleanups
      inst.render({ target: el, ref: () => () => log.push('ref-2') });
      assert.deepEqual(log, ['ref-1']);

      // Unsubscribing plugin-b prevents it from running on destroy
      unsubB();
      unsubB(); // idempotent

      inst.destroy({ target: el });
      assert.deepEqual(log, ['ref-1', 'plugin-a', 'ref-2']);
    });
  });

  describe('mw.data binding', () => {
    it('gets, sets, and clears form controls with coerce and data-mw-scope isolation', () => {
      const form = inst.h({
        tag: 'form',
        children: [
          inst.h({ tag: 'input', type: 'text', name: 'title', value: 'Hello' }),
          inst.h({ tag: 'input', type: 'number', name: 'qty', value: '5' }),
          inst.h({ tag: 'input', type: 'number', name: 'emptyNum', value: '' }),
          inst.h({ tag: 'input', type: 'hidden', name: 'token', value: 'sec' }),
          inst.h({ tag: 'input', type: 'checkbox', name: 'agree', checked: true }),
          inst.h({ tag: 'input', type: 'checkbox', name: 'tags', value: 'js', checked: true }),
          inst.h({ tag: 'input', type: 'checkbox', name: 'tags', value: 'dom', checked: false }),
          inst.h({ tag: 'input', type: 'checkbox', name: 'singleArr', 'data-mw-bind-array': true, value: 'x', checked: true }),
          inst.h({ tag: 'input', type: 'radio', name: 'mode', value: 'a' }),
          inst.h({ tag: 'input', type: 'radio', name: 'mode', value: 'b', checked: true }),
          inst.h({
            tag: 'select',
            name: 'role',
            children: [
              inst.h({ tag: 'option', value: 'user', text: 'User' }),
              inst.h({ tag: 'option', value: 'admin', text: 'Admin' })
            ],
            value: 'admin'
          }),
          inst.h({ tag: 'span', 'data-mw-bind': 'status', text: 'ok' }),
          inst.h({
            tag: 'div',
            'data-mw-scope': 'modal',
            children: inst.h({ tag: 'input', type: 'text', name: 'title', value: 'Inner' })
          })
        ]
      });

      const snapshot = inst.data.get({ target: form, coerce: true });
      assert.deepEqual(snapshot, {
        title: 'Hello',
        qty: 5,
        emptyNum: null,
        token: 'sec',
        agree: true,
        tags: ['js'],
        singleArr: ['x'],
        mode: 'b',
        role: 'admin',
        status: 'ok'
      });

      inst.data.set({
        target: form,
        values: { title: 'Updated', qty: 9, tags: ['dom'], mode: 'a', status: 'done' }
      });
      assert.equal(inst.data.get({ target: form, coerce: true }).title, 'Updated');
      assert.deepEqual(inst.data.get({ target: form }).tags, ['dom']);
      assert.equal(form.querySelector('[data-mw-scope="modal"] input').value, 'Inner');

      inst.data.clear({ target: form });
      const cleared = inst.data.get({ target: form, coerce: true });
      assert.equal(cleared.title, '');
      assert.equal(cleared.token, 'sec', 'hidden input preserved by default');
      assert.equal(cleared.role, 'user', 'select resets to first option');
      assert.equal(cleared.status, '');

      inst.data.clear({ target: form, includeHidden: true });
      assert.equal(inst.data.get({ target: form }).token, '');
    });
  });

  describe('mw.createInstance() isolation', () => {
    it('isolates WeakMap cleanup registries across instances', () => {
      const other = mw.createInstance();
      let cleaned = 0;
      const el = inst.h({ tag: 'div', ref: () => () => { cleaned += 1; } });

      other.destroy({ target: el });
      assert.equal(cleaned, 0);

      inst.destroy({ target: el });
      assert.equal(cleaned, 1);
    });
  });

  it('auto-unwraps { el } component handles in children without affecting raw spec warnings', () => {
    const inner = inst.h({ tag: 'span', text: 'viewer' });
    const handle = { el: inner, focusRow: () => 42 };
    const wrap = inst.h({ tag: 'div', children: [handle] });
    assert.equal(wrap.childNodes.length, 1);
    assert.equal(wrap.childNodes[0], inner);
    assert.equal(handle.focusRow(), 42);

    const origWarn = console.warn;
    let warns = 0;
    console.warn = () => { warns++; };
    try {
      const bad = inst.h({ tag: 'div', children: [{ tag: 'span' }] });
      assert.equal(bad.childNodes.length, 0);
      assert.equal(warns, 1);
    } finally {
      console.warn = origWarn;
    }
  });

  it('flattens DocumentFragment children and warns if an HTML element is inside an SVG parent', () => {
    const frag = document.createDocumentFragment();
    const a = inst.h({ tag: 'span', text: 'a' });
    const b = inst.h({ tag: 'span', text: 'b' });
    frag.appendChild(a);
    frag.appendChild(b);

    const wrap = inst.h({ tag: 'div', children: [frag] });
    assert.equal(wrap.childNodes.length, 2);
    assert.equal(wrap.childNodes[0], a);
    assert.equal(wrap.childNodes[1], b);

    const svgFrag = document.createDocumentFragment();
    svgFrag.appendChild(inst.h({ tag: 'div', text: 'oops' }));
    const origWarn = console.warn;
    let warns = 0;
    console.warn = () => { warns++; };
    try {
      inst.svg({ tag: 'svg', children: [svgFrag] });
      assert.equal(warns, 1);
    } finally {
      console.warn = origWarn;
    }
  });

  it('blocks control-character obfuscated javascript: URLs inside srcset', () => {
    const origWarn = console.warn;
    let warns = 0;
    console.warn = () => { warns++; };
    try {
      const img = inst.h({
        tag: 'img',
        srcset: 'https://example.com/ok.png 1x, j\tava\nscript:alert(1) 2x'
      });
      assert.equal(img.getAttribute('srcset'), null);
      assert.equal(warns, 1);
    } finally {
      console.warn = origWarn;
    }
  });

  it('supports class instances implementing { el } handles in children and list create()', () => {
    class Panel {
      constructor(label) {
        this.el = inst.h({ tag: 'span', text: label });
      }
      update(label) {
        inst.render({ target: this.el, text: label });
      }
    }

    const p = new Panel('hello');
    const wrap = inst.h({ tag: 'div', children: [p] });
    assert.equal(wrap.childNodes.length, 1);
    assert.equal(wrap.childNodes[0], p.el);

    const listHost = inst.h({ tag: 'div' });
    inst.render({
      target: listHost,
      items: ['one', 'two'],
      key: (_item, i) => i,
      create: (item) => new Panel(item)
    });
    assert.equal(listHost.childNodes.length, 2);
    assert.equal(listHost.childNodes[0].textContent, 'one');
    assert.equal(listHost.childNodes[1].textContent, 'two');
  });
});
