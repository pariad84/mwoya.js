/*! mwoya.js v2.0.0 | MIT License | https://github.com/pariad84/mwoya.js */
// Auto-generated ES module wrapper. Edit mwoya.js and run `npm run build`.
const _mwoyaModule = { exports: {} };
(function (module, exports) {
/**
 * mwoya.js v2.0.0 — Ultra-simple, zero-dependency Vanilla JS UI core
 * Flat API: mw.h, mw.svg, mw.render, mw.clear, mw.destroy + mw.data + mw.use()
 */

((global) => {
    'use strict';

    const VERSION = '2.0.0';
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
    const hasOwn = Object.prototype.hasOwnProperty;

    const URL_ATTRS = Object.assign(Object.create(null), {
        href: 1, src: 1, action: 1, formaction: 1, 'xlink:href': 1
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

    const RESERVED_KEYS = Object.assign(Object.create(null), {
        tag: 1, class: 1, classToggle: 1, style: 1, text: 1,
        children: 1, value: 1, event: 1, delegate: 1, ref: 1,
        items: 1, create: 1, key: 1, empty: 1
    });

    const DELEGATE_KEY_RE = /^\s*([^\s]+)\s+(.+)$/;
    const BIND_SELECTOR = 'input[name], select[name], textarea[name]';
    const IGNORED_INPUT_TYPES = Object.assign(Object.create(null), {
        button: 1, submit: 1, reset: 1, image: 1
    });

    function isPlainObject(val) {
        if (val === null || typeof val !== 'object') return false;
        const proto = Object.getPrototypeOf(val);
        return proto === Object.prototype || proto === null;
    }

    function isDomNode(val) {
        return val !== null && typeof val === 'object' && typeof val.nodeType === 'number';
    }

    function computeLisDesc(seq) {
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
        const lis = [];
        let k = tails.length > 0 ? tails[tails.length - 1] : -1;
        while (k !== -1) {
            lis.push(k);
            k = prev[k];
        }
        return lis;
    }

    function insertRange(parent, ordered, start, end, refNode) {
        if (start === end) {
            parent.insertBefore(ordered[start], refNode);
            return;
        }
        const frag = document.createDocumentFragment();
        for (let i = start; i <= end; i++) frag.appendChild(ordered[i]);
        parent.insertBefore(frag, refNode);
    }

    function placeByLis(parent, ordered) {
        const len = ordered.length;
        if (len === 0) return;
        let startCur = parent.firstChild;
        if (!startCur) {
            insertRange(parent, ordered, 0, len - 1, null);
            return;
        }

        let start = 0;
        while (startCur && start < len && startCur === ordered[start]) {
            startCur = startCur.nextSibling;
            start++;
        }
        if (start === len && !startCur) return;
        if (!startCur) {
            insertRange(parent, ordered, start, len - 1, null);
            return;
        }

        let end = len - 1;
        let endCur = parent.lastChild;
        while (end >= start && endCur && endCur === ordered[end]) {
            const hitStart = endCur === startCur;
            endCur = endCur.previousSibling;
            end--;
            if (hitStart) {
                if (start <= end) insertRange(parent, ordered, start, end, ordered[end + 1]);
                return;
            }
        }

        const anchor = end + 1 < len ? ordered[end + 1] : null;
        if (start > end) return;

        const oldIndexMap = new Map();
        for (let n = startCur, idx = 0; n; n = n.nextSibling, idx++) {
            oldIndexMap.set(n, idx);
            if (n === endCur) break;
        }
        const midLen = end - start + 1;
        const seq = new Array(midLen);
        for (let i = 0; i < midLen; i++) {
            const idx = oldIndexMap.get(ordered[start + i]);
            seq[i] = idx !== undefined ? idx : -1;
        }
        const lis = computeLisDesc(seq);

        let refNode = anchor;
        let lisPtr = 0;
        for (let i = midLen - 1; i >= 0; i--) {
            const node = ordered[start + i];
            if (lisPtr < lis.length && lis[lisPtr] === i) {
                lisPtr++;
            } else if (node.parentNode !== parent || node.nextSibling !== refNode) {
                parent.insertBefore(node, refNode);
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
            throw new TypeError('[mw] "create" cannot return a DocumentFragment');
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
            for (const key in val) {
                if (hasOwn.call(val, key) && val[key]) {
                    const trimmed = key.trim();
                    if (trimmed) out.push(trimmed);
                }
            }
        }
    }

    function applyClassToggle(el, map) {
        if (!isPlainObject(map)) return;
        for (const key in map) {
            if (!hasOwn.call(map, key)) continue;
            const active = Boolean(map[key]);
            for (const part of key.trim().split(/\s+/)) {
                if (part) el.classList.toggle(part, active);
            }
        }
        if (el.classList.length === 0) el.removeAttribute('class');
    }

    function isUnsafeUrl(value) {
        const normalized = String(value).replace(/[\u0000-\u001F\u007F\s]+/g, '').toLowerCase();
        return normalized.startsWith('javascript:') || normalized.startsWith('vbscript:');
    }

    function applyAttr(el, key, value, isUpdate) {
        const lowerKey = key.toLowerCase();
        if (value === null || value === undefined) {
            if (isUpdate) el.removeAttribute(key);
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
                el.removeAttribute(key);
            }
            return;
        }
        if (URL_ATTRS[lowerKey] && isUnsafeUrl(value)) {
            console.warn(`[mw] blocked unsafe URL in "${key}"`);
            if (isUpdate) el.removeAttribute(key);
            return;
        }
        el.setAttribute(key, String(value));
    }

    function applyStyles(el, style, isUpdate) {
        if (style === null || style === false) {
            if (isUpdate) el.removeAttribute('style');
            return;
        }
        if (typeof style === 'string') {
            el.setAttribute('style', style);
            return;
        }
        if (!isPlainObject(style)) return;
        for (const key in style) {
            if (!hasOwn.call(style, key)) continue;
            const value = style[key];
            if (value === false || value === null || value === undefined) {
                if (isUpdate) {
                    if (key.includes('-')) el.style.removeProperty(key);
                    else el.style[key] = '';
                }
                continue;
            }
            if (key.includes('-')) {
                el.style.setProperty(key, String(value));
            } else {
                el.style[key] = value;
            }
        }
    }

    // --- Form <-> Data binding ---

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

    function validateTarget(target, apiName) {
        if (target == null || target === false) return false;
        if (!isDomNode(target)) {
            throw new TypeError(`[mw] ${apiName}() "target" must be a DOM Node`);
        }
        return true;
    }

    const dataBinder = {
        get(opt) {
            const target = opt && opt.target;
            if (!validateTarget(target, 'data.get')) return {};
            const coerce = Boolean(opt && opt.coerce);
            const result = {};
            const { entries, checkboxCounts } = collectDataControls(target);
            for (const [el, key, kind] of entries) {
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
                    if (coerce && el.tagName === 'INPUT' && (el.type === 'number' || el.type === 'range')) {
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
        },

        set(opt) {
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
                    const set = getValSet(key, val);
                    for (let i = 0; i < el.options.length; i++) {
                        el.options[i].selected = set.has(el.options[i].value);
                    }
                } else {
                    el.value = (val === null) ? '' : String(val);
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
                    el.value = el.options.length > 0 ? el.options[0].value : '';
                } else {
                    el.value = '';
                }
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
        const activeRefs = new Map();

        function ensureMeta(el) {
            let meta = metaMap.get(el);
            if (!meta) {
                meta = { cleanups: [] };
                metaMap.set(el, meta);
            }
            return meta;
        }

        function detachListeners(el, map) {
            map.forEach((rec) => el.removeEventListener(rec[0], rec[1], rec[2]));
            map.clear();
        }

        function cleanupEl(el) {
            if (!el) return;
            activeRefs.delete(el);
            const meta = metaMap.get(el);
            if (!meta) return;
            metaMap.delete(el);
            if (meta.eventOffs) detachListeners(el, meta.eventOffs);
            if (meta.delegateOffs) detachListeners(el, meta.delegateOffs);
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
                if (metaMap.has(node) || activeRefs.has(node)) order.push(node);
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

        function flattenChildren(child, out) {
            if (child === null || child === undefined || child === false || child === true) return;
            if (Array.isArray(child)) {
                for (const item of child) flattenChildren(item, out);
            } else if (isDomNode(child)) {
                if (child.nodeType === 11) {
                    for (const node of Array.from(child.childNodes)) flattenChildren(node, out);
                    return;
                }
                out.push(child);
            } else if (typeof child === 'object' && isDomNode(child.el)) {
                flattenChildren(child.el, out);
            } else if (typeof child === 'string' || typeof child === 'number') {
                out.push(document.createTextNode(String(child)));
            } else {
                console.warn('[mw] invalid child:', child);
            }
        }

        function reconcileChildren(parent, rawChildren, isUpdate) {
            const nextNodes = [];
            flattenChildren(rawChildren, nextNodes);

            if (!isUpdate) {
                if (nextNodes.length === 0) return;
                insertRange(parent, nextNodes, 0, nextNodes.length - 1, null);
                return;
            }

            const retained = new Set();
            const nextSet = new Set(nextNodes);
            for (let i = 0; i < nextNodes.length; i++) {
                const node = nextNodes[i];
                const p = node.parentNode;
                if (p === parent || (p !== null && node !== parent && parent.contains(node))) {
                    retained.add(node);
                }
            }

            if (retained.size === 0) {
                mw.clear({ target: parent });
                if (nextNodes.length === 0) return;
                insertRange(parent, nextNodes, 0, nextNodes.length - 1, null);
                return;
            }

            const meta = metaMap.get(parent);
            if (meta) {
                if (meta.keyedNodes) meta.keyedNodes.clear();
                meta.renderGen = (meta.renderGen || 0) + 1;
            }

            cleanupDescendants(parent, retained);

            const heldDirect = new Set();
            for (const r of retained) {
                if (r.parentNode === parent) continue;
                let cur = r.parentNode;
                while (cur && cur.parentNode !== parent) cur = cur.parentNode;
                if (cur) heldDirect.add(cur);
            }

            const deferredRemovals = [];
            let ch = parent.lastChild;
            while (ch) {
                const prev = ch.previousSibling;
                if (!nextSet.has(ch)) {
                    if (heldDirect.has(ch)) deferredRemovals.push(ch);
                    else parent.removeChild(ch);
                }
                ch = prev;
            }

            placeByLis(parent, nextNodes);

            for (let i = 0; i < deferredRemovals.length; i++) {
                const d = deferredRemovals[i];
                if (d.parentNode === parent && !nextSet.has(d)) {
                    parent.removeChild(d);
                }
            }
        }

        function clearListeners(el, storeKey) {
            const existing = metaMap.get(el);
            if (existing && existing[storeKey]) detachListeners(el, existing[storeKey]);
        }

        function syncListeners(el, storeKey, entries, hasAdditions) {
            if (entries.length === 0) return;
            const meta = hasAdditions ? ensureMeta(el) : metaMap.get(el);
            if (!meta) return;
            let map = meta[storeKey];
            if (!map) {
                if (!hasAdditions) return;
                map = new Map();
                meta[storeKey] = map;
            }
            for (const [key, type, listener, options] of entries) {
                const prev = map.get(key);
                if (prev) {
                    el.removeEventListener(prev[0], prev[1], prev[2]);
                    map.delete(key);
                }
                if (listener) {
                    const capture = typeof options === 'boolean' ? options : Boolean(options && options.capture);
                    el.addEventListener(type, listener, options);
                    map.set(key, [type, listener, capture]);
                }
            }
        }

        function applyEvents(el, map, isUpdate) {
            if (map === null || map === false) {
                if (isUpdate) clearListeners(el, 'eventOffs');
                return;
            }
            if (!isPlainObject(map)) return;
            const entries = [];
            let hasAdditions = false;
            for (const type in map) {
                if (!type || !hasOwn.call(map, type)) continue;
                const spec = map[type];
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
            if (!isPlainObject(map)) return;
            const entries = [];
            let hasAdditions = false;
            for (const rawKey in map) {
                if (!hasOwn.call(map, rawKey)) continue;
                const parsed = DELEGATE_KEY_RE.exec(rawKey);
                if (!parsed) continue;
                const spec = map[rawKey];
                const type = parsed[1];
                const selector = parsed[2].trim();
                const normKey = `${type} ${selector}`;
                const handler = typeof spec === 'function' ? spec : (spec && spec.handler);
                const options = typeof spec === 'function' ? undefined : (spec && spec.options);
                let listener = null;
                if (typeof handler === 'function') {
                    hasAdditions = true;
                    listener = (e) => {
                        const origin = e && e.target;
                        const start = origin && (origin.closest ? origin : origin.parentElement);
                        if (!start) return;
                        const matched = start.closest(selector);
                        if (matched && el.contains(matched)) {
                            handler.call(matched, e, matched);
                        }
                    };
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
                    if (isUpdate) el.removeAttribute('class');
                } else {
                    const cls = normalizeClass(props.class);
                    if (cls) el.setAttribute('class', cls);
                    else if (el.hasAttribute('class')) el.removeAttribute('class');
                }
            }
            if (hasOwn.call(props, 'classToggle') && props.classToggle !== undefined
                && props.classToggle !== null && props.classToggle !== false) {
                applyClassToggle(el, props.classToggle);
            }
            if (hasOwn.call(props, 'style') && props.style !== undefined) {
                applyStyles(el, props.style, isUpdate);
            }

            for (const k in props) {
                if (!hasOwn.call(props, k) || RESERVED_KEYS[k] || (isUpdate && k === 'target')) continue;
                const val = props[k];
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
                    const refToken = {};
                    activeRefs.set(el, refToken);
                    let cleanup;
                    try {
                        cleanup = props.ref(el);
                    } finally {
                        const alive = activeRefs.get(el) === refToken;
                        if (alive) activeRefs.delete(el);
                        if (typeof cleanup === 'function') {
                            if (alive) {
                                const meta = ensureMeta(el);
                                meta.refCleanup = cleanup;
                                meta.cleanups.push(cleanup);
                            } else {
                                try {
                                    cleanup(el);
                                } catch (err) {
                                    console.error('[mw] ref cleanup error:', err);
                                }
                            }
                        }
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
            const el = forceSvg
                ? document.createElementNS(SVG_NS, trimmedTag)
                : document.createElement(trimmedTag);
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
                    if (!validateTarget(target, 'render')) return [];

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
                        const gen = (parentMeta.renderGen || 0) + 1;
                        parentMeta.renderGen = gen;
                        const prevMap = parentMeta.keyedNodes;
                        const nextMap = new Map();
                        const keptSet = new Set();
                        const ordered = [];
                        const newlyCreated = [];
                        let reusedCount = 0;
                        let warnedDup = false;
                        const isStale = () => metaMap.get(target) !== parentMeta || parentMeta.renderGen !== gen;
                        const cleanupNew = () => {
                            for (let j = newlyCreated.length - 1; j >= 0; j--) {
                                if (newlyCreated[j].parentNode !== target) cleanupSubtree(newlyCreated[j]);
                            }
                        };

                        try {
                            for (let i = 0; i < list.length; i++) {
                                const item = list[i];
                                const rawKey = typeof keySpec === 'function'
                                    ? keySpec(item, i)
                                    : (item != null ? item[keySpec] : i);
                                const k = String(rawKey);
                                const isDuplicate = nextMap.has(k);
                                if (isDuplicate && !warnedDup) {
                                    warnedDup = true;
                                    console.warn(`[mw] duplicate key "${k}" in render()`);
                                }
                                const cand = prevMap && prevMap.get(k);
                                const existing = (cand && cand.parentNode === target) ? cand : null;
                                const itemMeta = existing && metaMap.get(existing);
                                const itemUpdate = itemMeta && itemMeta.itemUpdate;

                                if (existing && !isDuplicate && itemUpdate) {
                                    nextMap.set(k, existing);
                                    const isNewKeep = !keptSet.has(existing);
                                    keptSet.add(existing);
                                    try { itemUpdate(item, i); }
                                    catch (err) { console.error('[mw] error in update:', err); }
                                    if (isNewKeep && existing.parentNode === target) reusedCount++;
                                    ordered.push(existing);
                                } else {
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

                                if (isStale()) {
                                    cleanupNew();
                                    return [];
                                }
                            }
                        } catch (err) {
                            cleanupNew();
                            throw err;
                        }

                        if (reusedCount < target.childNodes.length) {
                            const existingChildren = Array.from(target.childNodes);
                            for (let i = existingChildren.length - 1; i >= 0; i--) {
                                const child = existingChildren[i];
                                if (!keptSet.has(child)) {
                                    cleanupSubtree(child);
                                    if (isStale()) {
                                        cleanupNew();
                                        return [];
                                    }
                                    if (child.parentNode === target) target.removeChild(child);
                                }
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

                if (!validateTarget(target, 'render')) return target;
                applyProps(target, opt, true);
                return target;
            },

            clear(opt) {
                const target = opt && opt.target;
                if (!validateTarget(target, 'clear')) return;
                const meta = metaMap.get(target);
                if (meta) {
                    if (meta.keyedNodes) meta.keyedNodes.clear();
                    meta.renderGen = (meta.renderGen || 0) + 1;
                }
                cleanupDescendants(target, null);
                if (target.replaceChildren) target.replaceChildren();
                else while (target.firstChild) target.removeChild(target.firstChild);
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
