import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { setupDom } from './helpers/dom.mjs';

const require = createRequire(import.meta.url);
const mwRoot = require('../mwoya.js');
const mwoyaData = require('../plugins/mwoya.data.js');

describe('mwoya.data.js plugin', () => {
  let dom;
  let inst;

  beforeEach(() => {
    dom = setupDom();
    inst = mwRoot.createInstance();
    inst.use({ plugin: mwoyaData });
  });

  afterEach(async () => {
    await dom.teardown();
  });

  it('gets, sets, and clears standard named form controls with automatic number coercion', () => {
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

    const snapshot = inst.data.get({ target: form });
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
    assert.equal(inst.data.get({ target: form }).title, 'Updated');
    assert.deepEqual(inst.data.get({ target: form }).tags, ['dom']);
    assert.deepEqual(inst.data.get({ target: form }).skills, ['css']);
    assert.equal(inst.data.get({ target: form }).note, 'edited');

    inst.data.clear({ target: form });
    const cleared = inst.data.get({ target: form });
    assert.equal(cleared.title, '');
    assert.equal(cleared.token, 'sec', 'hidden input preserved by default');
    assert.equal(cleared.role, 'user', 'select resets to first option');
    assert.deepEqual(cleared.skills, []);

    inst.data.clear({ target: form, includeHidden: true });
    assert.equal(inst.data.get({ target: form }).token, '');
  });

  it('skips disabled controls and controls inside a disabled fieldset like native FormData', () => {
    const form = inst.h({
      tag: 'form',
      children: [
        inst.h({ tag: 'input', type: 'text', name: 'on', value: 'yes' }),
        inst.h({ tag: 'input', type: 'text', name: 'off', value: 'no', disabled: true }),
        inst.h({
          tag: 'fieldset',
          disabled: true,
          children: [inst.h({ tag: 'input', type: 'number', name: 'inner', value: '3' })]
        })
      ]
    });
    assert.deepEqual(inst.data.get({ target: form }), { on: 'yes' });
  });

  it('works standalone and validates target strictly', () => {
    const form = inst.h({
      tag: 'form',
      children: [inst.h({ tag: 'input', type: 'text', name: 'user', value: 'alice' })]
    });
    assert.deepEqual(mwoyaData.get({ target: form }), { user: 'alice' });
    mwoyaData.set({ target: form, values: { user: 'bob' } });
    assert.deepEqual(mwoyaData.get({ target: form }), { user: 'bob' });
    mwoyaData.clear({ target: form });
    assert.deepEqual(mwoyaData.get({ target: form }), { user: '' });

    assert.deepEqual(mwoyaData.get({ target: null }), {});
    assert.throws(() => mwoyaData.get({ target: '#form' }), TypeError);
    assert.throws(() => mwoyaData.set({ target: '#form', values: {} }), TypeError);
    assert.throws(() => mwoyaData.clear({ target: '#form' }), TypeError);
    assert.throws(() => mwoyaData(), /mw\.use/);
  });
});
