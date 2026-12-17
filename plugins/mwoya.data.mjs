/*! mwoya.data.js v2.0.0 | MIT License | https://github.com/pariad84/mwoya.js */
// Auto-generated ES module wrapper. Edit plugins/mwoya.data.js and run `npm run build`.
const _mwoyaModule = { exports: {} };
(function (module, exports) {
/**
 * mwoya.data.js v2.0.0
 * Official zero-magic form-to-data binding plugin for mwoya.js v2.0.0.
 *
 * Features:
 * - Standard HTML form controls only (`input[name]`, `select[name]`, `textarea[name]`) — zero custom `data-mw-*` attributes
 * - `get({ target })`: collect values like native `FormData` (skips disabled controls; `number`/`range` -> `Number`, empty -> `null`)
 * - `set({ target, values })`: populate matching named controls (including multi-checkboxes, radios, and `select[multiple]`)
 * - `clear({ target, includeHidden? })`: reset controls (preserves `<input type="hidden">` by default)
 * - Zero dependencies; usable via `mw.use({ plugin: mwoyaData })` or standalone (`mwoyaData.get/set/clear`)
 *
 * Usage:
 *   mw.use({ plugin: mwoyaData });
 *   const values = mw.data.get({ target: formEl });
 */
(function (global) {
    'use strict';

    const VERSION = '2.0.0';
    const hasOwn = Object.prototype.hasOwnProperty;
    const isCommonJS = typeof module !== 'undefined' && typeof module.exports === 'object' && module.exports !== null;

    if (!isCommonJS && global.mwoyaData && global.mwoyaData.version) {
        if (global.mwoyaData.version !== VERSION) {
            console.warn(`[mw.data] version mismatch: existing v${global.mwoyaData.version} kept over v${VERSION}`);
        }
        return;
    }

    const BIND_SELECTOR = 'input[name], select[name], textarea[name]';
    const IGNORED_INPUT_TYPES = Object.assign(Object.create(null), {
        button: 1,
        submit: 1,
        reset: 1,
        image: 1
    });

    function isDomNode(val) {
        return val !== null && typeof val === 'object' && typeof val.nodeType === 'number';
    }

    function validateTarget(target, apiName) {
        if (target == null || target === false) return false;
        if (!isDomNode(target)) {
            throw new TypeError(`[mw] ${apiName}() "target" must be a DOM Node`);
        }
        return true;
    }

    function collectDataControls(root) {
        const entries = [];
        const checkboxCounts = Object.create(null);
        const nodes = root.querySelectorAll(BIND_SELECTOR);
        for (let i = 0; i < nodes.length; i++) {
            const el = nodes[i];
            if (el.tagName === 'INPUT' && IGNORED_INPUT_TYPES[el.type]) continue;
            const key = el.getAttribute('name');
            if (!key) continue;
            const tag = el.tagName;
            const kind = tag === 'INPUT'
                ? (el.type === 'checkbox' || el.type === 'radio' || el.type === 'file' ? el.type : 'value')
                : (tag === 'SELECT' ? (el.multiple ? 'select-multiple' : 'select') : 'value');
            entries.push([el, key, kind]);
            if (kind === 'checkbox') {
                checkboxCounts[key] = (checkboxCounts[key] || 0) + 1;
            }
        }
        return { entries, checkboxCounts };
    }

    function get(opt) {
        const target = opt && opt.target;
        if (!validateTarget(target, 'data.get')) return {};
        const result = {};
        const { entries, checkboxCounts } = collectDataControls(target);
        for (const [el, key, kind] of entries) {
            if (el.disabled || el.closest('fieldset[disabled]')) continue;
            if (kind === 'checkbox') {
                if (checkboxCounts[key] > 1) {
                    if (!hasOwn.call(result, key) || !Array.isArray(result[key])) result[key] = [];
                    if (el.checked) result[key].push(el.value);
                } else {
                    result[key] = el.checked;
                }
            } else if (kind === 'radio') {
                if (!hasOwn.call(result, key)) result[key] = null;
                if (el.checked) result[key] = el.value;
            } else if (kind === 'file') {
                result[key] = el.files;
            } else if (kind === 'select-multiple') {
                const out = [];
                for (let i = 0; i < el.options.length; i++) {
                    if (el.options[i].selected) out.push(el.options[i].value);
                }
                result[key] = out;
            } else {
                let val = el.value;
                if (el.tagName === 'INPUT' && (el.type === 'number' || el.type === 'range')) {
                    if (val === '') val = null;
                    else {
                        const num = Number(val);
                        if (Number.isFinite(num)) val = num;
                    }
                }
                result[key] = val;
            }
        }
        return result;
    }

    function set(opt) {
        const target = opt && opt.target;
        if (!validateTarget(target, 'data.set')) return target;
        const values = opt && opt.values;
        if (!values) return target;
        const { entries, checkboxCounts } = collectDataControls(target);
        const setCache = Object.create(null);
        const getValSet = (key, val) => setCache[key] || (setCache[key] = new Set(Array.isArray(val) ? val.map(String) : []));
        for (const [el, key, kind] of entries) {
            if (!hasOwn.call(values, key) || values[key] === undefined) continue;
            const val = values[key];
            if (kind === 'checkbox') {
                if (checkboxCounts[key] > 1 || Array.isArray(val)) {
                    el.checked = getValSet(key, val).has(String(el.value));
                } else {
                    el.checked = Boolean(val);
                }
            } else if (kind === 'radio') {
                el.checked = (val !== null && String(el.value) === String(val));
            } else if (kind === 'file') {
                continue;
            } else if (kind === 'select-multiple') {
                const valSet = getValSet(key, val);
                for (let i = 0; i < el.options.length; i++) {
                    el.options[i].selected = valSet.has(el.options[i].value);
                }
            } else {
                el.value = (val === null) ? '' : String(val);
            }
        }
        return target;
    }

    function clear(opt) {
        const target = opt && opt.target;
        if (!validateTarget(target, 'data.clear')) return target;
        const includeHidden = Boolean(opt && opt.includeHidden);
        for (const [el, , kind] of collectDataControls(target).entries) {
            if (el.tagName === 'INPUT' && el.type === 'hidden' && !includeHidden) continue;
            if (kind === 'checkbox' || kind === 'radio') el.checked = false;
            else if (kind === 'file') el.value = '';
            else if (kind === 'select-multiple') {
                for (let i = 0; i < el.options.length; i++) el.options[i].selected = false;
            } else if (kind === 'select') {
                el.value = el.options.length > 0 ? el.options[0].value : '';
            } else {
                el.value = '';
            }
        }
        return target;
    }

    function mwoyaData(ctx) {
        if (!ctx || !ctx.mw) {
            throw new Error('[mw.data] must be registered via mw.use({ plugin: mwoyaData })');
        }
        ctx.mw.data = {
            version: VERSION,
            get,
            set,
            clear
        };
    }

    mwoyaData.version = VERSION;
    mwoyaData.get = get;
    mwoyaData.set = set;
    mwoyaData.clear = clear;

    if (isCommonJS) {
        module.exports = mwoyaData;
    } else {
        global.mwoyaData = mwoyaData;
    }
})(typeof globalThis !== 'undefined' ? globalThis : window);
})(_mwoyaModule, _mwoyaModule.exports);
const mwoyaData = _mwoyaModule.exports;
export default mwoyaData;
export const { version, get, set, clear } = mwoyaData;
