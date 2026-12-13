/*! mwoya.js v1.1.1 | MIT License | https://github.com/pariad84/mwoya.js */
// Auto-generated ES module wrapper. Edit mwoya.js and run `npm run build`.
const _mwoyaModule = { exports: {} };
(function (module, exports) {
/**
 * mwoya.js v1.1.1 — Ultra-simple, zero-dependency Vanilla JS UI core
 * Flat API: mw.h, mw.svg, mw.render, mw.clear, mw.destroy + mw.data + mw.use()
 */

((global) => {
    'use strict';

    const VERSION = '1.1.1';
    const isCommonJS = typeof module !== 'undefined' && typeof module.exports === 'object' && module.exports !== null;

    if (!isCommonJS && global.mw && global.mw.version) {
        if (global.mw.version !== VERSION) {
            console.warn(`[mw] version mismatch: existing v${global.mw.version} kept over v${VERSION}`);
        }
        return;
    }

    // =========================================================================
    // Shared constants and stateless helpers
    // =========================================================================

    const SVG_NS = 'http://www.w3.org/2000/svg';
    const XLINK_NS = 'http://www.w3.org/1999/xlink';
    const SCOPE_ATTR = 'data-mw-scope';
    const hasOwn = Object.prototype.hasOwnProperty;

    const BLOCKED_TAGS = Object.assign(Object.create(null), {
        script: 1, base: 1, meta: 1, object: 1, embed: 1
    });

    const URL_ATTRS = Object.assign(Object.create(null), {
        href: 1, src: 1, action: 1, formaction: 1, 'xlink:href': 1, data: 1, poster: 1
    });

    const DOM_PROPS = Object.assign(Object.create(null), {
        checked: 1, selected: 1, multiple: 1, indeterminate: 1
    });

    const BOOL_ATTRS = Object.assign(Object.create(null), {
        disabled: 1, hidden: 1, readonly: 1, required: 1, open: 1,
        autofocus: 1, autoplay: 1, controls: 1, loop: 1, muted: 1,
        novalidate: 1, reversed: 1, formnovalidate: 1, defer: 1,
        async: 1, ismap: 1, inert: 1, nomodule: 1, playsinline: 1
    });

    const ENUM_BOOL_ATTRS = Object.assign(Object.create(null), {
        draggable: 1, spellcheck: 1, contenteditable: 1
    });

    const SVG_ONLY_TAGS = Object.assign(Object.create(null), {
        svg: 'svg', path: 'path', circle: 'circle', rect: 'rect', line: 'line',
        polyline: 'polyline', polygon: 'polygon', ellipse: 'ellipse', g: 'g',
        defs: 'defs', symbol: 'symbol', use: 'use', text: 'text', image: 'image',
        clippath: 'clipPath', mask: 'mask', pattern: 'pattern', marker: 'marker',
        lineargradient: 'linearGradient', radialgradient: 'radialGradient',
        stop: 'stop', textpath: 'textPath', tspan: 'tspan',
        foreignobject: 'foreignObject', desc: 'desc', metadata: 'metadata',
        filter: 'filter', fegaussianblur: 'feGaussianBlur', fedropshadow: 'feDropShadow',
        feoffset: 'feOffset', feblend: 'feBlend', fecolormatrix: 'feColorMatrix',
        fecomposite: 'feComposite', feflood: 'feFlood', femerge: 'feMerge',
        femergenode: 'feMergeNode', femorphology: 'feMorphology',
        feturbulence: 'feTurbulence', fedisplacementmap: 'feDisplacementMap'
    });

    const RESERVED_KEYS = Object.assign(Object.create(null), {
        tag: 1, class: 1, classToggle: 1, style: 1, text: 1,
        children: 1, value: 1, event: 1, delegate: 1, ref: 1,
        items: 1, create: 1, key: 1, empty: 1
    });

    const INLINE_EVENT_RE = /^on[a-z]/i;
    const DELEGATE_KEY_RE = /^\s*([^\s]+)\s+(.+)$/;
    const BIND_SELECTOR = '[data-mw-bind], input[name], select[name], textarea[name]';
    const IGNORED_INPUT_TYPES = Object.assign(Object.create(null), {
        button: 1, submit: 1, reset: 1, image: 1
    });

    function isPlainObject(val) {
        if (val === null || typeof val !== 'object') return false;
        const proto = Object.getPrototypeOf(val);
        return proto === Object.prototype || proto === null;
    }

    function isDomNode(val) {
        if (val === null || typeof val !== 'object') return false;
        if (typeof Node !== 'undefined' && val instanceof Node) return true;
        return typeof val.nodeType === 'number' && typeof val.nodeName === 'string';
    }

    function setOwnProp(obj, key, value) {
        Object.defineProperty(obj, key, {
            value,
            writable: true,
            enumerable: true,
            configurable: true
        });
    }

    function computeLisSet(seq) {
        const n = seq.length;
        const tails = [];
        const prev = new Array(n);
        for (let i = 0; i < n; i++) {
            const val = seq[i];
            if (val < 0) continue;
            let lo = 0;
            let hi = tails.length;
            while (lo < hi) {
                const mid = (lo + hi) >> 1;
                if (seq[tails[mid]] < val) lo = mid + 1;
                else hi = mid;
            }
            prev[i] = lo > 0 ? tails[lo - 1] : -1;
            tails[lo] = i;
        }
        const lis = new Set();
        let k = tails.length > 0 ? tails[tails.length - 1] : -1;
        while (k !== -1) {
            lis.add(k);
            k = prev[k];
        }
        return lis;
    }

    function placeByLis(parent, ordered) {
        const oldIndexMap = new Map();
        if (parent.childNodes) {
            for (let i = 0; i < parent.childNodes.length; i++) {
                oldIndexMap.set(parent.childNodes[i], i);
            }
        }
        const seq = new Array(ordered.length);
        for (let i = 0; i < ordered.length; i++) {
            const idx = oldIndexMap.get(ordered[i]);
            seq[i] = idx !== undefined ? idx : -1;
        }
        const lisSet = computeLisSet(seq);

        let refNode = null;
        for (let i = ordered.length - 1; i >= 0; i--) {
            const node = ordered[i];
            if (!lisSet.has(i)) {
                if (node.parentNode !== parent || node.nextSibling !== refNode) {
                    parent.insertBefore(node, refNode);
                }
            }
            refNode = node;
        }
    }

    function extractCreatedNode(res) {
        const el = isDomNode(res) ? res : (res !== null && typeof res === 'object' ? res.el : null);
        if (!isDomNode(el)) {
            throw new Error('[mw] "create" must return a DOM Node or { el, update }');
        }
        if (el.nodeType === 11) {
            throw new TypeError('[mw] "create" must return a single Element/Node, not a DocumentFragment');
        }
        return el;
    }

    function normalizeClass(val, out) {
        if (!out) {
            if (typeof val === 'string') return val;
            if (!val) return '';
            const tokens = [];
            normalizeClass(val, tokens);
            return tokens.join(' ');
        }
        if (!val) return;
        if (typeof val === 'string') {
            const trimmed = val.trim();
            if (trimmed) out.push(trimmed);
            return;
        }
        if (Array.isArray(val)) {
            for (const item of val) normalizeClass(item, out);
            return;
        }
        if (isPlainObject(val)) {
            for (const [key, active] of Object.entries(val)) {
                if (active) {
                    const trimmed = key.trim();
                    if (trimmed) out.push(trimmed);
                }
            }
        }
    }

    function applyClassToggle(el, map) {
        if (typeof el.setAttribute !== 'function') return;
        if (!isPlainObject(map)) {
            console.warn('[mw] ignored unsupported "classToggle" value (expected object)');
            return;
        }
        const current = (el.getAttribute && el.getAttribute('class')) || '';
        const tokens = new Set(current.trim() ? current.trim().split(/\s+/) : []);
        for (const [key, val] of Object.entries(map)) {
            const rawKey = key.trim();
            if (!rawKey) continue;
            const active = Boolean(val);
            for (const part of rawKey.split(/\s+/)) {
                if (active) tokens.add(part);
                else tokens.delete(part);
            }
        }
        const next = Array.from(tokens).join(' ');
        if (next) {
            el.setAttribute('class', next);
        } else if (el.hasAttribute && el.hasAttribute('class')) {
            el.removeAttribute('class');
        }
    }

    const SAFE_DATA_URL_RE = /^data:image\/(png|jpe?g|gif|webp|avif)(?:[;,]|$)/i;

    function isUnsafeUrl(value) {
        const normalized = String(value).replace(/[\u0000-\u001F\u007F\s]+/g, '').toLowerCase();
        if (normalized.startsWith('javascript:') || normalized.startsWith('vbscript:')) {
            return true;
        }
        if (normalized.startsWith('data:')) {
            return !SAFE_DATA_URL_RE.test(normalized);
        }
        return false;
    }

    function removeAttr(el, key, lowerKey) {
        if (lowerKey === 'xlink:href' && typeof el.removeAttributeNS === 'function') {
            el.removeAttributeNS(XLINK_NS, 'href');
        }
        if (typeof el.removeAttribute === 'function') el.removeAttribute(key);
    }

    function applyAttr(el, key, value, isUpdate) {
        if (typeof el.setAttribute !== 'function') return;
        const lowerKey = key.toLowerCase();
        if (value === null || value === undefined) {
            if (isUpdate) removeAttr(el, key, lowerKey);
            return;
        }
        if (INLINE_EVENT_RE.test(lowerKey)) {
            console.warn(`[mw] blocked inline event attribute "${key}" (use event: { click: ... } instead)`);
            if (isUpdate) removeAttr(el, key, lowerKey);
            return;
        }
        if (lowerKey === 'srcdoc') {
            console.warn('[mw] blocked unsafe "srcdoc" attribute');
            if (isUpdate) removeAttr(el, key, lowerKey);
            return;
        }
        if (typeof value === 'boolean' && lowerKey === 'translate') {
            el.setAttribute(key, value ? 'yes' : 'no');
            return;
        }
        if (typeof value === 'boolean' || BOOL_ATTRS[lowerKey]) {
            if (lowerKey === 'hidden' && typeof value === 'string' && value !== '') {
                el.setAttribute(key, value);
            } else if (lowerKey.startsWith('aria-') || ENUM_BOOL_ATTRS[lowerKey]) {
                el.setAttribute(key, String(Boolean(value)));
            } else if (value) {
                el.setAttribute(key, '');
            } else if (isUpdate) {
                removeAttr(el, key, lowerKey);
            }
            return;
        }
        const isSrcsetUrl = lowerKey === 'srcset'
            && String(value).split(',').some((entry) => {
                const rawUrl = entry.trim().split(/\s+/)[0] || '';
                const cleanUrl = entry.replace(/[\u0000-\u001F\u007F]/g, '').trim().split(/ +/)[0] || '';
                return isUnsafeUrl(rawUrl) || isUnsafeUrl(cleanUrl);
            });
        const isSvgAnimUrl = el.namespaceURI === SVG_NS
            && (lowerKey === 'to' || lowerKey === 'from' || lowerKey === 'values')
            && String(value).split(';').some((part) => isUnsafeUrl(part));
        if ((URL_ATTRS[lowerKey] && isUnsafeUrl(value)) || isSrcsetUrl || isSvgAnimUrl) {
            console.warn(`[mw] blocked unsafe URL in "${key}"`);
            if (isUpdate) removeAttr(el, key, lowerKey);
            return;
        }
        if (lowerKey === 'xlink:href' && typeof el.setAttributeNS === 'function') {
            el.setAttributeNS(XLINK_NS, 'xlink:href', String(value));
            return;
        }
        el.setAttribute(key, String(value));
    }

    const IMPORTANT_RE = /\s*!important\s*$/i;
    const CAMEL_TO_KEBAB_RE = /[A-Z]/g;

    function applyStyles(el, style, isUpdate) {
        if (style === null || style === false) {
            if (isUpdate && el.removeAttribute) el.removeAttribute('style');
            return;
        }
        if (typeof style === 'string') {
            if (el.setAttribute) el.setAttribute('style', style);
            return;
        }
        if (!isPlainObject(style)) {
            console.warn('[mw] ignored unsupported "style" value (expected object, string, false, or null)');
            return;
        }
        if (!el.style) return;
        for (const [key, value] of Object.entries(style)) {
            if (value === false || value === null || value === undefined) {
                if (isUpdate) {
                    if (key.includes('-')) el.style.removeProperty(key);
                    else el.style[key] = '';
                }
                continue;
            }
            const strVal = String(value);
            if (IMPORTANT_RE.test(strVal)) {
                const propName = key.startsWith('--') || key.includes('-')
                    ? key
                    : key.replace(CAMEL_TO_KEBAB_RE, (m) => `-${m.toLowerCase()}`);
                el.style.setProperty(propName, strVal.replace(IMPORTANT_RE, '').trim(), 'important');
            } else if (key.includes('-')) {
                el.style.setProperty(key, strVal);
            } else {
                el.style[key] = value;
            }
        }
    }

    // --- DOM <-> Data binding ---

    function isWithinScope(el, root) {
        let cur = el;
        while (cur && cur !== root) {
            if (cur.hasAttribute && cur.hasAttribute(SCOPE_ATTR)) {
                return false;
            }
            cur = cur.parentNode;
        }
        return true;
    }

    function collectDataControls(root) {
        const entries = [];
        const checkboxCounts = Object.create(null);
        const checkboxArrayKeys = Object.create(null);
        if (!root.querySelectorAll) {
            return { entries, checkboxCounts, checkboxArrayKeys };
        }
        const nodes = root.querySelectorAll(BIND_SELECTOR);
        for (let i = 0; i < nodes.length; i++) {
            const el = nodes[i];
            if (!isWithinScope(el, root)) continue;
            if (el.tagName === 'INPUT' && IGNORED_INPUT_TYPES[el.type]) continue;
            const key = el.getAttribute('data-mw-bind') || el.getAttribute('name');
            if (!key) continue;
            const tag = el.tagName;
            const kind = tag === 'INPUT'
                ? (el.type === 'checkbox' || el.type === 'radio' || el.type === 'file' ? el.type : 'value')
                : (tag === 'SELECT' ? (el.multiple ? 'select-multiple' : 'select') : (tag === 'TEXTAREA' ? 'value' : 'text'));
            entries.push([el, key, kind]);
            if (kind === 'checkbox') {
                checkboxCounts[key] = (checkboxCounts[key] || 0) + 1;
                if (el.hasAttribute && el.hasAttribute('data-mw-bind-array')) {
                    checkboxArrayKeys[key] = true;
                }
            }
        }
        return { entries, checkboxCounts, checkboxArrayKeys };
    }

    function validateTarget(target, apiName) {
        if (target == null || target === false) return false;
        if (typeof target === 'string') {
            throw new TypeError(`[mw] ${apiName}() "target" must be a DOM Node, not selector string "${target}" (pass document.querySelector("${target}"))`);
        }
        if (typeof target.nodeType !== 'number') {
            throw new TypeError(`[mw] ${apiName}() "target" must be a DOM Node (got ${typeof target})`);
        }
        return true;
    }

    const dataBinder = {
        get(opt) {
            const target = opt && opt.target;
            if (!validateTarget(target, 'data.get')) return {};
            const coerce = Boolean(opt && opt.coerce);
            const result = {};
            const { entries, checkboxCounts, checkboxArrayKeys } = collectDataControls(target);
            for (const [el, key, kind] of entries) {
                if (kind === 'checkbox') {
                    if (checkboxCounts[key] > 1 || checkboxArrayKeys[key]) {
                        if (!hasOwn.call(result, key) || !Array.isArray(result[key])) setOwnProp(result, key, []);
                        if (el.checked) result[key].push(el.value);
                    } else {
                        setOwnProp(result, key, el.checked);
                    }
                } else if (kind === 'radio') {
                    if (!hasOwn.call(result, key)) setOwnProp(result, key, null);
                    if (el.checked) setOwnProp(result, key, el.value);
                } else if (kind === 'file') {
                    setOwnProp(result, key, el.files);
                } else if (kind === 'select-multiple') {
                    setOwnProp(result, key, Array.from(el.selectedOptions, (o) => o.value));
                } else if (kind === 'select' || kind === 'value') {
                    let val = el.value;
                    if (coerce && el.tagName === 'INPUT' && (el.type === 'number' || el.type === 'range')) {
                        if (val === '') val = null;
                        else {
                            const num = Number(val);
                            if (Number.isFinite(num)) val = num;
                        }
                    }
                    setOwnProp(result, key, val);
                } else {
                    setOwnProp(result, key, el.textContent);
                }
            }
            return result;
        },

        set(opt) {
            const target = opt && opt.target;
            if (!validateTarget(target, 'data.set')) return target;
            const values = opt && opt.values;
            if (!values) return target;
            const { entries, checkboxCounts, checkboxArrayKeys } = collectDataControls(target);
            for (const [el, key, kind] of entries) {
                if (!hasOwn.call(values, key) || values[key] === undefined) continue;
                const val = values[key];
                if (kind === 'checkbox') {
                    if (checkboxCounts[key] > 1 || checkboxArrayKeys[key] || Array.isArray(val)) {
                        const arr = Array.isArray(val) ? val.map(String) : [];
                        el.checked = arr.includes(String(el.value));
                    } else {
                        el.checked = Boolean(val);
                    }
                } else if (kind === 'radio') {
                    el.checked = (val !== null && String(el.value) === String(val));
                } else if (kind === 'file') {
                    continue;
                } else if (kind === 'select-multiple') {
                    const arr = Array.isArray(val) ? val.map(String) : [];
                    for (const o of Array.from(el.options)) {
                        o.selected = arr.includes(o.value);
                    }
                } else if (kind === 'select' || kind === 'value') {
                    el.value = (val === null) ? '' : String(val);
                } else {
                    el.textContent = (val === null) ? '' : String(val);
                }
            }
            return target;
        },

        clear(opt) {
            const target = opt && opt.target;
            if (!validateTarget(target, 'data.clear')) return target;
            const includeHidden = Boolean(opt && opt.includeHidden);
            for (const [el, , kind] of collectDataControls(target).entries) {
                if (el.tagName === 'INPUT' && el.type === 'hidden' && !includeHidden) continue;
                if (kind === 'checkbox' || kind === 'radio') el.checked = false;
                else if (kind === 'file') el.value = '';
                else if (kind === 'select-multiple') {
                    for (const o of Array.from(el.options)) o.selected = false;
                } else if (kind === 'select') {
                    el.value = (el.options && el.options.length > 0) ? el.options[0].value : '';
                } else if (kind === 'value') el.value = '';
                else el.textContent = '';
            }
            return target;
        }
    };

    // =========================================================================
    // Per-instance factory
    // =========================================================================

    function createInstance() {
        const mw = {};
        const metaMap = new WeakMap();

        function ensureMeta(el) {
            let meta = metaMap.get(el);
            if (!meta) {
                meta = { cleanups: [] };
                metaMap.set(el, meta);
            }
            return meta;
        }

        function cleanupEl(el) {
            const meta = el && metaMap.get(el);
            if (!meta) return;
            metaMap.delete(el);
            for (const fn of meta.cleanups.slice()) {
                try {
                    fn(el);
                } catch (err) {
                    console.error('[mw] cleanup error:', err);
                }
            }
        }

        function cleanupDescendants(root, retained) {
            if (!root) return;
            const stack = [];
            const order = [];
            let cur = root.firstChild;
            while (cur) {
                if (cur.nodeType === 1 && !(retained && retained.has(cur))) {
                    stack.push(cur);
                }
                cur = cur.nextSibling;
            }
            while (stack.length > 0) {
                const node = stack.pop();
                if (metaMap.has(node)) order.push(node);
                let child = node.firstChild;
                while (child) {
                    if (child.nodeType === 1 && !(retained && retained.has(child))) {
                        stack.push(child);
                    }
                    child = child.nextSibling;
                }
            }
            for (let i = order.length - 1; i >= 0; i--) {
                cleanupEl(order[i]);
            }
        }

        function cleanupSubtree(target) {
            if (!target) return;
            cleanupDescendants(target, null);
            cleanupEl(target);
        }

        function flattenChildren(child, parentEl, out) {
            if (child === null || child === undefined || child === false || child === true) return;
            if (Array.isArray(child)) {
                for (const item of child) flattenChildren(item, parentEl, out);
            } else if (isDomNode(child)) {
                if (child.nodeType === 11) {
                    const fragChildren = Array.from(child.childNodes);
                    for (let i = 0; i < fragChildren.length; i++) {
                        flattenChildren(fragChildren[i], parentEl, out);
                    }
                    return;
                }
                if (parentEl && parentEl.namespaceURI === SVG_NS
                    && (parentEl.localName || parentEl.tagName || '').toLowerCase() !== 'foreignobject'
                    && child.nodeType === 1
                    && child.namespaceURI !== SVG_NS) {
                    console.warn(`[mw] non-SVG element <${String(child.tagName || '').toLowerCase()}> appended to <${String(parentEl.tagName || '').toLowerCase()}> (use mw.svg() instead)`);
                }
                out.push(child);
            } else if (typeof child === 'object' && isDomNode(child.el)) {
                flattenChildren(child.el, parentEl, out);
            } else if (typeof child === 'string' || typeof child === 'number') {
                out.push(document.createTextNode(String(child)));
            } else {
                console.warn('[mw] ignored unsupported child (wrap element specs with mw.h() or mw.svg()):', child);
            }
        }

        function dedupeNodes(nodes) {
            if (nodes.length < 2) return nodes;
            const seen = new Set();
            const out = [];
            for (let i = 0; i < nodes.length; i++) {
                const n = nodes[i];
                if (seen.has(n)) continue;
                seen.add(n);
                out.push(n);
            }
            return out;
        }

        function reconcileChildren(parent, rawChildren, isUpdate) {
            const rawNext = [];
            flattenChildren(rawChildren, parent, rawNext);
            const nextNodes = dedupeNodes(rawNext);

            if (!isUpdate) {
                if (nextNodes.length === 0) return;
                const frag = document.createDocumentFragment();
                for (let i = 0; i < nextNodes.length; i++) frag.appendChild(nextNodes[i]);
                parent.appendChild(frag);
                return;
            }

            const retained = new Set();
            const nextSet = new Set(nextNodes);
            for (let i = 0; i < nextNodes.length; i++) {
                const node = nextNodes[i];
                if (node !== parent && typeof parent.contains === 'function' && parent.contains(node)) {
                    retained.add(node);
                }
            }

            if (retained.size === 0) {
                mw.clear({ target: parent });
                if (nextNodes.length === 0) return;
                const frag = document.createDocumentFragment();
                for (let i = 0; i < nextNodes.length; i++) frag.appendChild(nextNodes[i]);
                parent.appendChild(frag);
                return;
            }

            const meta = metaMap.get(parent);
            if (meta && meta.keyedNodes) meta.keyedNodes.clear();

            cleanupDescendants(parent, retained);

            const existing = parent.childNodes ? Array.from(parent.childNodes) : [];
            const deferredRemovals = [];
            for (let i = 0; i < existing.length; i++) {
                const ch = existing[i];
                if (nextSet.has(ch)) continue;
                let holdsRetained = false;
                if (typeof ch.contains === 'function') {
                    for (const r of retained) {
                        if (ch.contains(r)) { holdsRetained = true; break; }
                    }
                }
                if (holdsRetained) deferredRemovals.push(ch);
                else if (ch.parentNode === parent) parent.removeChild(ch);
            }

            placeByLis(parent, nextNodes);

            for (let i = 0; i < deferredRemovals.length; i++) {
                const ch = deferredRemovals[i];
                if (ch.parentNode === parent && !nextSet.has(ch)) {
                    parent.removeChild(ch);
                }
            }
        }

        function clearListeners(el, storeKey) {
            const existing = metaMap.get(el);
            if (existing && existing[storeKey]) {
                existing[storeKey].forEach((off) => off());
                existing[storeKey].clear();
            }
        }

        function syncListeners(el, storeKey, entries, hasAdditions) {
            if (entries.length === 0) return;
            const meta = hasAdditions ? ensureMeta(el) : metaMap.get(el);
            if (!meta) return;
            if (!meta[storeKey]) {
                if (!hasAdditions) return;
                const map = new Map();
                meta[storeKey] = map;
                meta.cleanups.push(() => {
                    map.forEach((off) => off());
                    map.clear();
                });
            }
            const map = meta[storeKey];
            for (const [key, type, listener, options] of entries) {
                const prevOff = map.get(key);
                if (prevOff) {
                    prevOff();
                    map.delete(key);
                }
                if (listener) {
                    const capture = typeof options === 'boolean' ? options : Boolean(options && options.capture);
                    el.addEventListener(type, listener, options);
                    map.set(key, () => el.removeEventListener(type, listener, capture));
                }
            }
        }

        function applyEvents(el, map, isUpdate) {
            if (map === null || map === false) {
                if (isUpdate) clearListeners(el, 'eventOffs');
                return;
            }
            if (!isPlainObject(map)) {
                console.warn('[mw] ignored unsupported "event" value (expected object, false, or null)');
                return;
            }
            const entries = [];
            let hasAdditions = false;
            for (const [type, spec] of Object.entries(map)) {
                if (!type) continue;
                const handler = typeof spec === 'function' ? spec : (spec && spec.handler);
                const options = typeof spec === 'function' ? undefined : (spec && spec.options);
                const listener = typeof handler === 'function' ? handler : null;
                if (listener) hasAdditions = true;
                entries.push([type, type, listener, options]);
            }
            syncListeners(el, 'eventOffs', entries, hasAdditions);
        }

        function applyDelegates(el, map, isUpdate) {
            if (map === null || map === false) {
                if (isUpdate) clearListeners(el, 'delegateOffs');
                return;
            }
            if (!isPlainObject(map)) {
                console.warn('[mw] ignored unsupported "delegate" value (expected object, false, or null)');
                return;
            }
            const entries = [];
            let hasAdditions = false;
            for (const [rawKey, spec] of Object.entries(map)) {
                const parsed = DELEGATE_KEY_RE.exec(rawKey);
                if (!parsed) continue;
                const type = parsed[1];
                const selector = parsed[2].trim();
                const normKey = `${type} ${selector}`;
                const handler = typeof spec === 'function' ? spec : (spec && spec.handler);
                const options = typeof spec === 'function' ? undefined : (spec && spec.options);
                let listener = null;
                if (typeof handler === 'function') {
                    if (typeof document !== 'undefined' && typeof document.createDocumentFragment === 'function') {
                        const probe = document.createDocumentFragment();
                        if (typeof probe.querySelector === 'function') {
                            try {
                                probe.querySelector(selector);
                            } catch (err) {
                                console.warn(`[mw] ignored invalid delegate selector "${selector}"`);
                                continue;
                            }
                        }
                    }
                    hasAdditions = true;
                    const isOnce = Boolean(options && typeof options === 'object' && options.once);
                    const nativeOptions = isOnce ? Object.assign({}, options, { once: false }) : options;
                    const capture = typeof nativeOptions === 'boolean' ? nativeOptions : Boolean(nativeOptions && nativeOptions.capture);
                    listener = (e) => {
                        const origin = e && e.target;
                        const start = origin && typeof origin.closest === 'function'
                            ? origin
                            : (origin && origin.parentNode && typeof origin.parentNode.closest === 'function'
                                ? origin.parentNode : null);
                        if (!start) return;
                        const matched = start.closest(selector);
                        if (matched && (matched === el || (typeof el.contains === 'function' && el.contains(matched)))) {
                            if (isOnce) {
                                el.removeEventListener(type, listener, capture);
                                const meta = metaMap.get(el);
                                if (meta && meta.delegateOffs) meta.delegateOffs.delete(normKey);
                            }
                            handler.call(matched, e, matched);
                        }
                    };
                    entries.push([normKey, type, listener, nativeOptions]);
                    continue;
                }
                entries.push([normKey, type, listener, options]);
            }
            syncListeners(el, 'delegateOffs', entries, hasAdditions);
        }

        function applyProps(el, props, isUpdate) {
            if (!props) return;

            const hasChildren = hasOwn.call(props, 'children') && props.children !== undefined;
            const hasText = props.text !== undefined && props.text !== null && props.text !== false;
            let fastTextNode = null;
            if (isUpdate && !hasChildren && props.text !== undefined) {
                const meta = metaMap.get(el);
                const hasKeyed = Boolean(meta && meta.keyedNodes && meta.keyedNodes.size > 0);
                const first = el.firstChild;
                if (hasText && !hasKeyed && (!first || (first.nodeType === 3 && !first.nextSibling))) {
                    fastTextNode = first;
                } else {
                    mw.clear({ target: el });
                }
            }

            if (props.class !== undefined) {
                if (props.class === null || props.class === false) {
                    if (isUpdate && el.removeAttribute) el.removeAttribute('class');
                } else {
                    const cls = normalizeClass(props.class);
                    if (cls) {
                        if (typeof el.setAttribute === 'function') el.setAttribute('class', cls);
                    } else if (el.hasAttribute && el.hasAttribute('class')) {
                        el.removeAttribute('class');
                    }
                }
            }
            if (hasOwn.call(props, 'classToggle') && props.classToggle !== undefined
                && props.classToggle !== null && props.classToggle !== false) {
                applyClassToggle(el, props.classToggle);
            }
            if (hasOwn.call(props, 'style') && props.style !== undefined) {
                applyStyles(el, props.style, isUpdate);
            }

            for (const [k, val] of Object.entries(props)) {
                if (RESERVED_KEYS[k] || (isUpdate && k === 'target')) continue;
                if (DOM_PROPS[k]) {
                    if (val !== undefined) el[k] = Boolean(val);
                    continue;
                }
                applyAttr(el, k, val, isUpdate);
            }

            if (hasChildren) {
                const combined = hasText ? [String(props.text), props.children] : props.children;
                reconcileChildren(el, combined, isUpdate);
            } else if (hasText) {
                const nextText = String(props.text);
                if (fastTextNode) {
                    if (fastTextNode.nodeValue !== nextText) fastTextNode.nodeValue = nextText;
                } else {
                    el.textContent = nextText;
                }
            }
            if (props.value !== undefined) {
                const nextVal = props.value === null ? '' : String(props.value);
                if (!(el.tagName === 'INPUT' && el.type === 'file' && nextVal !== '')) {
                    if (el.value !== nextVal) el.value = nextVal;
                }
            }
            if (hasOwn.call(props, 'event') && props.event !== undefined) {
                applyEvents(el, props.event, isUpdate);
            }
            if (hasOwn.call(props, 'delegate') && props.delegate !== undefined) {
                applyDelegates(el, props.delegate, isUpdate);
            }
            if (hasOwn.call(props, 'ref') && props.ref !== undefined) {
                const prevMeta = metaMap.get(el);
                if (prevMeta && prevMeta.refCleanup) {
                    const prevCleanup = prevMeta.refCleanup;
                    prevMeta.refCleanup = null;
                    const idx = prevMeta.cleanups.indexOf(prevCleanup);
                    if (idx !== -1) prevMeta.cleanups.splice(idx, 1);
                    try {
                        prevCleanup(el);
                    } catch (err) {
                        console.error('[mw] ref cleanup error:', err);
                    }
                }
                if (typeof props.ref === 'function') {
                    const cleanup = props.ref(el);
                    if (typeof cleanup === 'function') {
                        const meta = ensureMeta(el);
                        meta.refCleanup = cleanup;
                        meta.cleanups.push(cleanup);
                    }
                }
            }
        }

        function buildNode(spec, forceSvg) {
            const apiName = forceSvg ? 'mw.svg' : 'mw.h';
            const trimmedTag = (isPlainObject(spec) && typeof spec.tag === 'string') ? spec.tag.trim() : '';
            if (!trimmedTag) {
                throw new Error(`[${apiName}] "tag" must be a non-empty string`);
            }
            const lowerTag = trimmedTag.toLowerCase();
            if (BLOCKED_TAGS[lowerTag]) {
                throw new Error(`[${apiName}] blocked unsafe tag "${trimmedTag}"`);
            }
            const canonicalSvg = SVG_ONLY_TAGS[lowerTag];
            const ns = forceSvg || canonicalSvg ? SVG_NS : null;
            const tagName = ns ? (canonicalSvg || trimmedTag) : trimmedTag;
            const el = ns ? document.createElementNS(ns, tagName) : document.createElement(tagName);
            try {
                applyProps(el, spec, false);
            } catch (err) {
                cleanupSubtree(el);
                throw err;
            }
            return el;
        }

        // =====================================================================
        // 1. Create HTML & SVG elements (mw.h, mw.svg)
        // =====================================================================

        mw.h = (spec) => buildNode(spec, false);
        mw.svg = (spec) => buildNode(spec, true);

        // =====================================================================
        // 2. Render & lifecycle (mw.render, mw.clear, mw.destroy)
        // =====================================================================

        Object.assign(mw, {
            render(opt) {
                if (!isPlainObject(opt)) return undefined;
                const target = opt.target;

                if (hasOwn.call(opt, 'items') && opt.items !== undefined) {
                    if (!validateTarget(target, 'render')) {
                        console.warn('[mw] render() called with empty "target"');
                        return [];
                    }

                    const rawItems = opt.items;
                    const list = rawItems == null ? [] : (Array.isArray(rawItems) ? rawItems : Array.from(rawItems));
                    if (list.length === 0) {
                        const empty = (opt.empty !== undefined && opt.empty !== null && opt.empty !== false)
                            ? (typeof opt.empty === 'function' ? opt.empty() : opt.empty)
                            : null;
                        applyProps(target, { children: empty }, true);
                        return [];
                    }

                    const createFn = opt.create;
                    if (typeof createFn !== 'function') {
                        throw new Error('[mw] render() requires a "create" function');
                    }

                    const keySpec = (typeof opt.key === 'function' || typeof opt.key === 'string') ? opt.key : null;

                    if (keySpec) {
                        const parentMeta = ensureMeta(target);
                        const prevMap = parentMeta.keyedNodes;
                        const oldMap = new Map();
                        if (prevMap) {
                            prevMap.forEach((node, k) => {
                                if (node && node.parentNode === target) {
                                    oldMap.set(k, node);
                                }
                            });
                        }

                        const nextMap = new Map();
                        const keptSet = new Set();
                        const ordered = [];
                        const newlyCreated = [];
                        let warnedNoUpdate = false;
                        let warnedDuplicate = false;

                        try {
                            for (let i = 0; i < list.length; i++) {
                                const item = list[i];
                                const rawKey = typeof keySpec === 'function'
                                    ? keySpec(item, i)
                                    : (item != null ? item[keySpec] : i);
                                const k = String(rawKey);
                                const isDuplicate = nextMap.has(k);
                                if (isDuplicate && !warnedDuplicate) {
                                    warnedDuplicate = true;
                                    console.warn(`[mw] duplicate key "${k}" in keyed render()`);
                                }
                                const existing = oldMap.get(k);
                                const itemMeta = existing && metaMap.get(existing);
                                const itemUpdate = itemMeta && itemMeta.itemUpdate;

                                if (existing && !isDuplicate && itemUpdate) {
                                    nextMap.set(k, existing);
                                    keptSet.add(existing);
                                    try { itemUpdate(item, i); }
                                    catch (err) { console.error('[mw] error in update:', err); }
                                    ordered.push(existing);
                                } else {
                                    if (existing && !isDuplicate && !warnedNoUpdate) {
                                        warnedNoUpdate = true;
                                        console.warn('[mw] keyed render() replaced node without an update hook (return { el, update } to reuse)');
                                    }
                                    const res = createFn(item, i);
                                    const el = extractCreatedNode(res);
                                    newlyCreated.push(el);
                                    if (res !== el && typeof res.update === 'function') {
                                        ensureMeta(el).itemUpdate = res.update;
                                    }
                                    if (!isDuplicate) nextMap.set(k, el);
                                    keptSet.add(el);
                                    ordered.push(el);
                                }
                            }
                        } catch (err) {
                            for (let j = newlyCreated.length - 1; j >= 0; j--) {
                                cleanupSubtree(newlyCreated[j]);
                            }
                            throw err;
                        }

                        const existingChildren = target.childNodes ? Array.from(target.childNodes) : [];
                        for (let i = existingChildren.length - 1; i >= 0; i--) {
                            const child = existingChildren[i];
                            if (!keptSet.has(child)) {
                                cleanupSubtree(child);
                                if (child.parentNode === target) target.removeChild(child);
                            }
                        }

                        placeByLis(target, ordered);

                        parentMeta.keyedNodes = nextMap;
                        return ordered;
                    }

                    const frag = document.createDocumentFragment();
                    const created = [];
                    try {
                        for (let i = 0; i < list.length; i++) {
                            const el = extractCreatedNode(createFn(list[i], i));
                            frag.appendChild(el);
                            created.push(el);
                        }
                    } catch (err) {
                        for (let j = created.length - 1; j >= 0; j--) {
                            cleanupSubtree(created[j]);
                        }
                        throw err;
                    }
                    mw.clear({ target });
                    if (frag.firstChild) target.appendChild(frag);
                    return created;
                }

                if (!validateTarget(target, 'render')) {
                    console.warn('[mw] render() called with empty "target"');
                    return target;
                }
                applyProps(target, opt, true);
                return target;
            },

            clear(opt) {
                const target = opt && opt.target;
                if (!validateTarget(target, 'clear')) return;
                const meta = metaMap.get(target);
                if (meta && meta.keyedNodes) meta.keyedNodes.clear();
                cleanupDescendants(target, null);
                while (target.firstChild) target.removeChild(target.firstChild);
            },

            destroy(opt) {
                const target = opt && opt.target;
                if (!validateTarget(target, 'destroy')) return;
                cleanupSubtree(target);
                if (target.parentNode) target.parentNode.removeChild(target);
            }
        });

        // =====================================================================
        // 3. mw.data — DOM <-> Data binding (get, set, clear)
        // =====================================================================

        mw.data = dataBinder;

        // =====================================================================
        // 4. Plugin hook & instance metadata
        // =====================================================================

        function addCleanup(target, fn) {
            if (!validateTarget(target, 'addCleanup') || typeof fn !== 'function') {
                return () => {};
            }
            const meta = ensureMeta(target);
            meta.cleanups.push(fn);
            let active = true;
            return () => {
                if (!active) return;
                active = false;
                const cur = metaMap.get(target);
                if (!cur) return;
                const idx = cur.cleanups.indexOf(fn);
                if (idx !== -1) cur.cleanups.splice(idx, 1);
            };
        }

        mw.use = (opt) => {
            const plugin = opt && opt.plugin;
            if (typeof plugin !== 'function') {
                throw new Error('[mw.use] requires a "plugin" function');
            }
            plugin({ mw, options: opt.options, addCleanup });
            return mw;
        };

        mw.version = VERSION;
        mw.createInstance = createInstance;
        return mw;
    }

    const defaultInstance = createInstance();

    if (isCommonJS) {
        module.exports = defaultInstance;
    } else {
        global.mw = defaultInstance;
    }
})(typeof globalThis !== 'undefined' ? globalThis : window);
})(_mwoyaModule, _mwoyaModule.exports);
const mw = _mwoyaModule.exports;
export default mw;
export const { version, h, svg, render, clear, destroy, data, use, createInstance } = mw;
