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
        translate: 'no',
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

    it('creates SVG elements explicitly with mw.svg() and keeps mw.h() HTML-only', () => {
      const svg = inst.svg({
        tag: 'svg',
        viewBox: '0 0 100 100',
        children: [
          inst.svg({ tag: 'defs', children: inst.svg({ tag: 'linearGradient', id: 'g1' }) }),
          inst.svg({ tag: 'title', text: 'Icon' }),
          inst.svg({ tag: 'circle', cx: '50', cy: '50', r: '40' })
        ]
      });

      const SVG_NS = 'http://www.w3.org/2000/svg';
      assert.equal(svg.namespaceURI, SVG_NS);
      const grad = svg.querySelector('#g1');
      assert.equal(grad.namespaceURI, SVG_NS);
      assert.equal(grad.tagName, 'linearGradient');
      assert.equal(svg.querySelector('title').namespaceURI, SVG_NS);
      assert.equal(svg.querySelector('circle').namespaceURI, SVG_NS);

      const htmlSvg = inst.h({ tag: 'svg' });
      assert.notEqual(htmlSvg.namespaceURI, SVG_NS);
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

    it('blocks javascript:/vbscript: URLs while allowing legitimate data: links and custom attributes', () => {
      const origWarn = console.warn;
      const warnings = [];
      console.warn = (...args) => warnings.push(args.join(' '));
      try {
        const a = inst.h({
          tag: 'a',
          href: '  JaVaScRiPt:alert(1)',
          online: 'true'
        });
        assert.equal(a.hasAttribute('href'), false);
        assert.equal(a.getAttribute('online'), 'true');

        const form = inst.h({ tag: 'form', action: 'vbscript:msgbox(1)' });
        assert.equal(form.hasAttribute('action'), false);

        const csvLink = inst.h({ tag: 'a', href: 'data:text/csv;charset=utf-8,a,b', download: 'out.csv' });
        assert.equal(csvLink.getAttribute('href'), 'data:text/csv;charset=utf-8,a,b');

        const safeImg = inst.h({ tag: 'img', src: 'data:image/png;base64,iVBORw0KGgo=' });
        assert.equal(safeImg.getAttribute('src'), 'data:image/png;base64,iVBORw0KGgo=');

        assert.equal(warnings.length, 2);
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

    it('lifts retained grandchild nodes out of removed wrappers while running wrapper cleanup', () => {
      const log = [];
      const kept = inst.h({ tag: 'span', text: 'kept', ref: () => () => log.push('kept') });
      const sibling = inst.h({ tag: 'em', text: 'drop', ref: () => () => log.push('sibling') });
      const wrapper = inst.h({
        tag: 'div',
        ref: () => () => log.push('wrapper'),
        children: [kept, sibling]
      });
      const root = inst.h({ tag: 'section', children: [wrapper] });

      inst.render({ target: root, children: [kept] });
      assert.equal(root.childNodes.length, 1);
      assert.equal(root.firstChild, kept);
      assert.deepEqual(log, ['sibling', 'wrapper']);

      inst.destroy({ target: root });
      assert.deepEqual(log, ['sibling', 'wrapper', 'kept']);
    });

    it('prevents stale outer keyed render() from overwriting a re-entrant inner render()', () => {
      const ul = inst.h({ tag: 'ul' });
      const cleaned = [];
      let triggered = false;

      const makeRow = (item) => {
        const el = inst.h({
          tag: 'li',
          text: item.label,
          ref: () => () => cleaned.push(item.label)
        });
        return {
          el,
          update: (next) => {
            el.textContent = next.label;
            if (!triggered && next.label === 'A-stale') {
              triggered = true;
              inst.render({
                target: ul,
                items: [{ id: 1, label: 'A-latest' }, { id: 3, label: 'C-latest' }],
                key: 'id',
                create: makeRow
              });
            }
          }
        };
      };

      inst.render({ target: ul, items: [{ id: 1, label: 'A-init' }], key: 'id', create: makeRow });
      inst.render({
        target: ul,
        items: [{ id: 1, label: 'A-stale' }, { id: 2, label: 'B-stale' }],
        key: 'id',
        create: makeRow
      });

      assert.deepEqual(
        Array.from(ul.children).map((n) => n.textContent),
        ['A-latest', 'C-latest']
      );
      assert.deepEqual(cleaned, []);

      inst.destroy({ target: ul });
      assert.deepEqual(cleaned, ['A-init', 'C-latest']);
    });

    it('immediately runs returned ref cleanup if element is destroyed or cleared during ref()', () => {
      const log = [];

      // Case 1: direct mw.destroy during ref()
      inst.h({
        tag: 'div',
        ref: (el) => {
          inst.destroy({ target: el });
          return () => log.push('direct-cleaned');
        }
      });
      assert.deepEqual(log, ['direct-cleaned']);

      // Case 2: ancestor mw.clear during ref()
      const parent = inst.h({ tag: 'section' });
      const child = inst.h({ tag: 'span' });
      parent.appendChild(child);
      inst.render({
        target: child,
        ref: () => {
          inst.clear({ target: parent });
          return () => log.push('ancestor-cleaned');
        }
      });
      assert.deepEqual(log, ['direct-cleaned', 'ancestor-cleaned']);
    });

    it('warns once per render when duplicate keys are passed to keyed render()', () => {
      const ul = inst.h({ tag: 'ul' });
      const warns = [];
      const origWarn = console.warn;
      console.warn = (...args) => warns.push(args.join(' '));
      try {
        inst.render({
          target: ul,
          items: [{ id: 1 }, { id: 1 }, { id: 1 }],
          key: 'id',
          create: (it) => inst.h({ tag: 'li', text: String(it.id) })
        });
      } finally {
        console.warn = origWarn;
      }
      assert.equal(ul.children.length, 3);
      assert.equal(warns.length, 1);
      assert.ok(warns[0].includes('duplicate key "1"'));
    });

    it('preserves node identity across append, prepend, middle insert, swap, and reverse', () => {
      const ul = inst.h({ tag: 'ul' });
      const createdById = new Map();
      const create = (id) => {
        const el = inst.h({ tag: 'li', text: id });
        createdById.set(id, el);
        return { el, update: () => {} };
      };
      const order = () => Array.from(ul.children).map((n) => n.textContent);

      inst.render({ target: ul, items: ['B', 'C'], key: (x) => x, create });
      assert.deepEqual(order(), ['B', 'C']);

      // Append (prefix fast path)
      inst.render({ target: ul, items: ['B', 'C', 'D', 'E'], key: (x) => x, create });
      assert.deepEqual(order(), ['B', 'C', 'D', 'E']);

      // Prepend (suffix fast path)
      inst.render({ target: ul, items: ['A', 'B', 'C', 'D', 'E'], key: (x) => x, create });
      assert.deepEqual(order(), ['A', 'B', 'C', 'D', 'E']);

      // Middle insert (prefix + suffix meet)
      inst.render({ target: ul, items: ['A', 'B', 'X', 'C', 'D', 'E'], key: (x) => x, create });
      assert.deepEqual(order(), ['A', 'B', 'X', 'C', 'D', 'E']);

      // Middle swap (narrowed LIS)
      inst.render({ target: ul, items: ['A', 'B', 'C', 'X', 'D', 'E'], key: (x) => x, create });
      assert.deepEqual(order(), ['A', 'B', 'C', 'X', 'D', 'E']);

      // Full reverse (full LIS)
      inst.render({ target: ul, items: ['E', 'D', 'X', 'C', 'B', 'A'], key: (x) => x, create });
      assert.deepEqual(order(), ['E', 'D', 'X', 'C', 'B', 'A']);

      // All original DOM nodes reused
      for (const [id, el] of createdById) {
        assert.equal(el.parentNode, ul, `node ${id} still attached`);
      }
      assert.equal(createdById.size, 6);
    });

    it('converts URL attribute values to string once to prevent TOCTOU bypass', () => {
      let calls = 0;
      const tricky = {
        toString() {
          calls += 1;
          return calls === 1 ? 'https://safe.test' : 'javascript:alert(1)';
        }
      };
      const a = inst.h({ tag: 'a', href: tricky });
      assert.equal(calls, 1);
      assert.equal(a.getAttribute('href'), 'https://safe.test');
    });

    it('preserves re-entrant render() content triggered inside mw.clear(), render({ text }), and unkeyed render()', () => {
      // 1) mw.clear() with re-entrant render({ children })
      const box = inst.h({ tag: 'div' });
      const log = [];
      const fresh = inst.h({ tag: 'p', text: 'fresh', ref: () => () => log.push('fresh-cleaned') });
      const old = inst.h({
        tag: 'span',
        text: 'old',
        ref: () => () => {
          log.push('old-cleaned');
          inst.render({ target: box, children: fresh });
        }
      });
      box.appendChild(old);

      inst.clear({ target: box });
      assert.equal(box.childNodes.length, 1);
      assert.equal(box.firstChild, fresh);
      assert.deepEqual(log, ['old-cleaned']);

      inst.destroy({ target: box });
      assert.deepEqual(log, ['old-cleaned', 'fresh-cleaned']);

      // 2) mw.render({ target, text }) with re-entrant render({ children })
      const box2 = inst.h({ tag: 'div' });
      const fresh2 = inst.h({ tag: 'b', text: 'kept' });
      box2.appendChild(inst.h({
        tag: 'span',
        ref: () => () => inst.render({ target: box2, children: fresh2 })
      }));
      inst.render({ target: box2, text: 'stale-text' });
      assert.equal(box2.firstChild, fresh2);

      // 3) Unkeyed render({ items }) with re-entrant render({ children })
      const box3 = inst.h({ tag: 'div' });
      const staleCleaned = [];
      const fresh3 = inst.h({ tag: 'em', text: 'winner' });
      box3.appendChild(inst.h({
        tag: 'span',
        ref: () => () => inst.render({ target: box3, children: fresh3 })
      }));
      inst.render({
        target: box3,
        items: ['x'],
        create: (x) => inst.h({ tag: 'i', text: x, ref: () => () => staleCleaned.push(x) })
      });
      assert.equal(box3.childNodes.length, 1);
      assert.equal(box3.firstChild, fresh3);
      assert.deepEqual(staleCleaned, ['x']);
    });

    it('sets muted as a DOM property and guards retained reconcileChildren, applyProps, and prevCleanup re-entrancy', () => {
      // 1) video.muted DOM property
      const video = inst.h({ tag: 'video', muted: true });
      assert.equal(video.muted, true);
      inst.render({ target: video, muted: false });
      assert.equal(video.muted, false);

      // 2) reconcileChildren with retained.size > 0 + re-entrant render in removed child's cleanup
      const container = inst.h({ tag: 'div' });
      const kept = inst.h({ tag: 'span', text: 'kept' });
      const override = inst.h({ tag: 'p', text: 'override' });
      const drop = inst.h({
        tag: 'em',
        ref: () => () => inst.render({ target: container, children: [override] })
      });
      container.append(kept, drop);
      inst.render({ target: container, children: [kept] });
      assert.equal(container.childNodes.length, 1);
      assert.equal(container.firstChild, override);

      // 3) applyProps early return prevents class/ref mixing when text clear is superseded
      const box = inst.h({ tag: 'div' });
      let outerRefRan = false;
      box.appendChild(inst.h({
        tag: 'span',
        ref: () => () => inst.render({ target: box, class: 'inner', text: 'inner' })
      }));
      inst.render({ target: box, class: 'outer', text: 'outer', ref: () => { outerRefRan = true; } });
      assert.equal(box.className, 'inner');
      assert.equal(box.textContent, 'inner');
      assert.equal(outerRefRan, false);

      // 4) prevCleanup re-entrant ref replacement skips stale outer ref
      const log = [];
      const target = inst.h({
        tag: 'div',
        ref: (el) => () => {
          inst.render({ target: el, ref: () => () => log.push('inner-cleanup') });
        }
      });
      inst.render({
        target,
        ref: () => {
          log.push('outer-ref-should-not-run');
          return () => log.push('outer-cleanup');
        }
      });
      inst.render({ target, ref: null });
      assert.deepEqual(log, ['inner-cleanup']);
    });
  });

  describe('delegate, ref cleanup, and plugin ctx.addCleanup', () => {
    it('supports delegated events and removal', () => {
      const clicks = [];
      const list = inst.h({
        tag: 'ul',
        delegate: {
          'click .item': (_e, matched) => clicks.push(matched.dataset.id)
        },
        children: [
          inst.h({ tag: 'li', class: 'item', 'data-id': '1', children: inst.h({ tag: 'span', text: 'One' }) }),
          inst.h({ tag: 'li', class: 'item', 'data-id': '2', text: 'Two' })
        ]
      });

      list.querySelector('span').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      list.querySelector('[data-id="2"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      assert.deepEqual(clicks, ['1', '2']);

      inst.render({ target: list, delegate: { 'click .item': null } });
      list.querySelector('span').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      assert.deepEqual(clicks, ['1', '2']);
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
    it('gets, sets, and clears standard named form controls with coerce', () => {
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
          inst.h({
            tag: 'select',
            name: 'skills',
            multiple: true,
            children: [
              inst.h({ tag: 'option', value: 'js', text: 'JS', selected: true }),
              inst.h({ tag: 'option', value: 'css', text: 'CSS' }),
              inst.h({ tag: 'option', value: 'svg', text: 'SVG', selected: true })
            ]
          }),
          inst.h({ tag: 'textarea', name: 'note', value: 'memo' })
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
        mode: 'b',
        role: 'admin',
        skills: ['js', 'svg'],
        note: 'memo'
      });

      inst.data.set({
        target: form,
        values: { title: 'Updated', qty: 9, tags: ['dom'], mode: 'a', skills: ['css'], note: 'edited' }
      });
      assert.equal(inst.data.get({ target: form, coerce: true }).title, 'Updated');
      assert.deepEqual(inst.data.get({ target: form }).tags, ['dom']);
      assert.deepEqual(inst.data.get({ target: form }).skills, ['css']);
      assert.equal(inst.data.get({ target: form }).note, 'edited');

      inst.data.clear({ target: form });
      const cleared = inst.data.get({ target: form, coerce: true });
      assert.equal(cleared.title, '');
      assert.equal(cleared.token, 'sec', 'hidden input preserved by default');
      assert.equal(cleared.role, 'user', 'select resets to first option');
      assert.deepEqual(cleared.skills, []);
      assert.equal(cleared.note, '');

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

  it('rejects { el } handles, plain objects, and nested arrays in children with TypeError', () => {
    const inner = inst.h({ tag: 'span', text: 'viewer' });
    const handle = { el: inner, focusRow: () => 42 };

    assert.throws(() => inst.h({ tag: 'div', children: [handle] }), TypeError);
    assert.throws(() => inst.h({ tag: 'div', children: handle }), TypeError);
    assert.throws(() => inst.h({ tag: 'div', children: [{ tag: 'span' }] }), TypeError);
    assert.throws(() => inst.h({ tag: 'div', children: [[inner]] }), TypeError);
    assert.throws(() => inst.h({ tag: 'div', text: 'hi', children: [[inner]] }), TypeError);

    const rows = [inst.h({ tag: 'span', text: 'a' }), inst.h({ tag: 'span', text: 'b' })];
    const wrap = inst.h({ tag: 'div', text: 'head ', children: [handle.el, ...rows] });
    assert.equal(wrap.childNodes.length, 4);
    assert.equal(wrap.childNodes[0].textContent, 'head ');
    assert.equal(wrap.childNodes[1], inner);
    assert.equal(wrap.childNodes[2], rows[0]);
    assert.equal(wrap.childNodes[3], rows[1]);
    assert.equal(handle.focusRow(), 42);
  });

  it('unwraps DocumentFragment children without nesting', () => {
    const frag = document.createDocumentFragment();
    const a = inst.h({ tag: 'span', text: 'a' });
    const b = inst.h({ tag: 'span', text: 'b' });
    frag.appendChild(a);
    frag.appendChild(b);

    const wrap = inst.h({ tag: 'div', children: [frag] });
    assert.equal(wrap.childNodes.length, 2);
    assert.equal(wrap.childNodes[0], a);
    assert.equal(wrap.childNodes[1], b);
  });

  it('requires explicit .el for class components in children while supporting { el, update } in keyed list create()', () => {
    class Panel {
      constructor(label) {
        this.el = inst.h({ tag: 'span', text: label });
      }
      update(label) {
        inst.render({ target: this.el, text: label });
      }
    }

    const p = new Panel('hello');
    assert.throws(() => inst.h({ tag: 'div', children: [p] }), TypeError);

    const wrap = inst.h({ tag: 'div', children: [p.el] });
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
