/* Instance Chimericore 0.92.h · build micuseve
 * Copyright © 2026 Instance
 * Licensed under the Instance Source License v1.4 (the "License"). You may not use this file except in compliance
 * with the License. You may obtain a copy of the License at https://codeberg.org/voidsymbol/The-Instance-Source-License/
 * Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific
 * language governing permissions and limitations under the License. */
(function () {
'use strict';

void function ($0, $1, $2) {
	const ensure = (proto, name) => {
		if (!Object.prototype.hasOwnProperty.call(proto, name)) {
			Object.defineProperty(proto, name, {
				value: {
					[$1](key, dv) { return this.has(key) ? this.get(key) : (this.set(key, dv), dv); },
					[$2](key, fn) {
						if (this.has(key)) return this.get(key);
						if (typeof fn !== $0) throw new TypeError(`${$2} requires a ${$0}`);
						const computed = fn(key, this);
						return (this.set(key, computed), computed);
					}
				}[name], writable: true, configurable: true, enumerable: false
			});
		}
	};
	for (const proto of [WeakMap.prototype, Map.prototype]) { ensure(proto, $1); ensure(proto, $2); }
}('function', 'getOrInsert', 'getOrInsertComputed');

const GLOBAL = (($) =>
	typeof globalThis !== $ ? globalThis :
	typeof window !== $ ? window :
	typeof self !== $ ? self :
	typeof global !== $ ? global :
	this ?? Function('return this')()
)(typeof void 0);

const VERSION         = '0.92.h';
const CHIMERA_VERSION = '18.5.5';
const ø      = (o = {}) => ({ __proto__: null, ...o });
const ψ      = (Ctor, ...sizes) => sizes.map(size => new Ctor(size));
const encode = (r, e, a, c, t) => (81 * r + 27 * e + 9 * a + 3 * c + t);

const {
	is, values, getOwnPropertyNames, getOwnPropertyDescriptor,
	getPrototypeOf, setPrototypeOf, defineProperty, defineProperties,
	defineProperty: def, keys: objKeys, create: $create,
	hasOwn, keys, entries, getOwnPropertyDescriptor: $ownDesc
} = Object;

const doc = typeof document !== 'undefined' ? document : (GLOBAL.document ?? null);

class IVC {
	static #REG     = new Map();
	static #PROV    = new Map();
	static #pending = new Map();
	static #LISTEN  = Object.create(null);
	static #settle  = null;
	static #ready   = new Promise(r => { IVC.#settle = r; });

	static cmp(a, b) {
		const A = String(a).split('.'), B = String(b).split('.');
		for (let i = 0; i < Math.max(A.length, B.length); i++) {
			const x = A[i] ?? '', y = B[i] ?? '';
			const d = (/^\d+$/.test(x) && /^\d+$/.test(y)) ? (+x - +y) : (x < y ? -1 : x > y ? 1 : 0);
			if (d) return d < 0 ? -1 : 1;
		}
		return 0;
	}
	static #newest(ks) { return ks.length ? ks.slice().sort(IVC.cmp)[ks.length - 1] : undefined; }
	static #pick(spec) {
		const ks = [...IVC.#REG.keys()];
		if (spec == null || typeof spec !== 'string' || spec === 'latest' || spec === '*') return IVC.#newest(ks);
		return IVC.#REG.has(spec) ? spec : IVC.#newest(ks.filter(k => k.startsWith(spec + '.')));
	}
	static resolve(version, domain) {
		const v = IVC.#pick(version), rec = v !== undefined ? IVC.#REG.get(v) : undefined;
		return !rec ? undefined : domain == null ? rec.instance : rec.domains.get(String(domain));
	}
	static provide(decl) {
		if (!decl || typeof decl !== 'object') return IVC;
		const name = String(decl.module || decl.name || '').toLowerCase();
		if (!name) return IVC;
		IVC.#PROV.set(name, { value: decl.value, from: decl.from || null, to: decl.to || null });
		if (IVC.#REG.size) IVC.adopt('latest');
		let first = null;
		for (const fn of (IVC.#LISTEN.provide || []))
			try { fn(name); } catch (e) { console.error('[Instance] IVC provide listener threw:', e); first = first || e; }
		if (first) throw first;
		return IVC;
	}
	static provides(name) { return IVC.#PROV.get(String(name).toLowerCase())?.value; }
	static declared(name) { return IVC.#PROV.get(String(name).toLowerCase()) || null; }
	static on(evt, fn)    { (IVC.#LISTEN[evt] ||= []).push(fn); return IVC; }
	static adopt(version) {
		const v = IVC.#pick(version); if (v === undefined) return IVC;
		const rec = IVC.#REG.get(v);
		for (const [name, p] of IVC.#PROV) {
			if (p.value !== undefined) rec.domains.set(name, p.value);
			if ((p.from && IVC.cmp(v, p.from) < 0) || (p.to && IVC.cmp(v, p.to) > 0))
				console.warn('[Instance] module "' + name + '" declares Instance ' + p.from + ' \u2026 ' + p.to + ' but this build is ' + v + ' \u2014 loaded anyway; behaviour is not claimed.');
		}
		return IVC;
	}
	static domain(name, value, version) {
		const v = version == null ? null : IVC.#pick(version);
		if (v == null) IVC.#pending.set(String(name), value);
		else IVC.#REG.get(v)?.domains.set(String(name), value);
		return value;
	}
	static register(version, instance) {
		const key = String(version), rec = IVC.#REG.get(key) || { instance, domains: new Map() };
		rec.instance = instance;
		for (const [k, val] of IVC.#pending) rec.domains.set(k, val);
		IVC.#REG.set(key, rec); IVC.#pending = new Map(); IVC.adopt(key);
		if (IVC.#settle) { const f = IVC.#settle; IVC.#settle = null; f(instance); }
		return IVC;
	}
	static ready(version)       { return IVC.#REG.size ? Promise.resolve(IVC.resolve(version)) : IVC.#ready; }
	static versions()           { return [...IVC.#REG.keys()].sort(IVC.cmp); }
	static domains(version)     { const v = IVC.#pick(version); return v === undefined ? [] : [...IVC.#REG.get(v).domains.keys()]; }
	static has(version, domain) { return IVC.resolve(version, domain) !== undefined; }
	static IVC = 2;
}

const BROKER = (function () {
	const _slot  = Reflect.getOwnPropertyDescriptor(GLOBAL, Symbol.for('Instance'));
	const _found = _slot && typeof _slot.get === 'function' ? _slot.get() : null;
	if (typeof _found === 'function' && typeof _found.register === 'function') return _found;
	const broker = (version, domain) => IVC.resolve(version, domain);
	for (const k of getOwnPropertyNames(IVC)) {
		if (k !== 'length' && k !== 'name' && k !== 'prototype' && k !== 'resolve')
			broker[k] = typeof IVC[k] === 'function' ? IVC[k].bind(IVC) : IVC[k];
	}
	if (!_slot) Reflect.defineProperty(GLOBAL, Symbol.for('Instance'), { get() { return broker; }, configurable: false, enumerable: false });
	return broker;
})();

class DSLError extends Error {
	constructor(msg, raw = '') { super(`[DSL] ${msg}${raw ? ` — "${raw}"` : ''}`); this.name = 'DSLError'; }
}

const ROUTE_COUNT = { bare: 'all' };

class DSL {
	static parse(str)             { return new DSL(str)._exec(); }
	static targets(ast, root)     { return ast ? new DSL(ast.raw)._resolve(ast, root ?? doc) : []; }
	static place(ast, el, target) { if (ast && el && target) DSL.#insert(ast.placement, el, target, ast.ordinalIndex, ast); return el; }
	static route(ast, el, root)   { return DSL.place(ast, el, DSL.targets(ast, root)[0]); }
	static pipe(str, el, root)    { return DSL.route(DSL.parse(str), el, root); }
	static isDirective(arg)       { return typeof arg === 'string' && arg[0] === '@'; }

	static #SELECTOR = /^(?:[#.][A-Za-z_$][\w$-]*)+$/;
	static isSelector(arg) { return typeof arg === 'string' && DSL.#SELECTOR.test(arg); }
	static applySelector(el, sel) {
		for (const tok of sel.match(/[#.][^#.]+/g)) {
			if (tok[0] === '#') { if (!el.id) el.id = tok.slice(1); }
			else el.classList.add(tok.slice(1));
		}
		return el;
	}

	static #PIPE = /^(@[\s\S]*?[^|\s])\s*\|\s*((?:[#.][A-Za-z_$][\w$-]*)+)\s*$/;

	static split(args) {
		let route = null, init = null;
		const content = [], selectors = [], events = [];
		for (const arg of args) {
			if (route === null && arg instanceof RouteTo) {

				route = arg;
				if (arg.sel !== null) selectors.push(arg.sel);
			}
			else if (route === null && DSL.isDirective(arg)) {

				const [r, sel] = DSL.cut(arg);
				route = r;
				if (sel !== null) selectors.push(sel);
			}
			else if (DSL.isSelector(arg)) selectors.push(arg);
			else if (isEventNode(arg)) events.push(arg);
			else if (arg !== null && typeof arg === 'object' && getPrototypeOf(arg) === Object.prototype) {

				const [r, rest] = DSL.routeOf(arg);
				if (r !== null) {
					if (route !== null) throw new DSLError('one route per element', r.raw);
					route = r;
				}
				if (rest !== null) init = init === null ? rest : { ...init, ...rest };
			}
			else content.push(arg);
		}
		return { route, selectors, content, events, init };
	}

	static cut(arg) { const m = DSL.#PIPE.exec(arg); return m === null ? [arg, null] : [m[1], m[2]]; }

	static #ROUTE_KEYS = new Map();
	static #routeWords(key) {
		let plan = DSL.#ROUTE_KEYS.get(key);
		if (plan !== undefined) return plan;
		if (DSL.#ROUTE_KEYS.size > 1024) DSL.#ROUTE_KEYS.clear();
		const words = key.slice(1).trim();
		plan = null;
		try {
			const p = routePlan(words === '' ? '@*' : '@' + words + ' *');
			let holder = p.ast;
			while (holder.container.type === 'ordinal') holder = holder.container;
			const c = holder.container;
			if (c.type === 'selector' && c.selector === '*' && c.index === undefined && c.target === undefined) plan = p;
		} catch (e) {}
		DSL.#ROUTE_KEYS.set(key, plan);
		return plan;
	}
	static routeOf(obj) {
		let route = null, rest = null;
		for (const key of objKeys(obj)) {
			const v = obj[key];
			if (key[0] === '@') {
				const base = DSL.#routeWords(key), isNodes = DSL.#isNodes(v);
				if (base !== null) {
					if (!isNodes) throw new DSLError(`'${key}' takes a node, or a list of nodes; a selector goes in a string: '${key} #id'`, key);
					if (route !== null) throw new DSLError('one route per element', route.raw + ', ' + key);
					route = DSL.#routeTo(key, base, DSL.#nodesOf(v, key));
					continue;
				}
				if (isNodes) throw new DSLError(`'${key}' names a target in its key; a route's key is its words alone ('@', '@before', '@second child of') and the value is the node`, key);
			}
			(rest ??= {})[key] = v;
		}
		return [route, rest];
	}
	static #routeTo(key, base, nodes) {
		const ast = JSON.parse(JSON.stringify(base.ast));
		ast.raw = key;
		let holder = ast;
		while (holder.container.type === 'ordinal') holder = holder.container;
		holder.container = { type: 'node', plural: nodes.length > 1 };
		const canon = routeCanon(ast);
		holder.container.nodes = nodes;
		return new RouteTo({ ast, canon, verb: base.verb, last: base.last }, nodes, 0, null, key);
	}
	static #isNodes(v) {
		if (typeof Node === 'undefined' || v === null || typeof v !== 'object') return false;
		if (v instanceof Node) return true;
		return typeof v[Symbol.iterator] === 'function' && [...v].every(n => n instanceof Node);
	}
	static #nodesOf(v, key) {
		if (typeof Node !== 'undefined' && v instanceof Node) {
			if (v.nodeType === 9) throw new DSLError(`'${key}' cannot take the document itself; did you mean document.body?`, key);
			return [v];
		}
		if (v !== null && typeof v === 'object' && typeof v[Symbol.iterator] === 'function') {
			const list = [...v];
			if (list.length === 0) throw new DSLError(`'${key}' has nothing to go to: the list is empty`, key);
			for (const n of list) if (typeof Node === 'undefined' || !(n instanceof Node) || n.nodeType === 9) throw new DSLError(`'${key}' takes a node, or a list of nodes`, key);
			return list;
		}
		throw new DSLError(`'${key}' takes a node, or a list of nodes; a selector goes in a string: '${key} #id'`, key);
	}
	static make(item) {
		if (typeof item !== 'function') return item;
		return (item.prototype && typeof Node !== 'undefined' && item.prototype instanceof Node) ? new item() : item();
	}
	static #HTML = /<[^>]+>/;
	static isMarkup(s) { return DSL.#HTML.test(s); }
	static content(items, d = doc) {
		if (!items || !items.length || !d) return null;
		const frag = d.createDocumentFragment();
		for (let item of items) {
			if (Array.isArray(item)) { const sub = DSL.content(item, d); if (sub) frag.appendChild(sub); continue; }
			if (typeof item === 'function') item = DSL.make(item);
			if (typeof Node !== 'undefined' && item instanceof Node) frag.appendChild(item);
			else if (typeof item === 'string') {
				if (DSL.#HTML.test(item)) {
					const temp = d.createElement('div');
					temp.innerHTML = item;
					while (temp.firstChild) frag.appendChild(temp.firstChild);
				} else frag.appendChild(d.createTextNode(item));
			} else if (item != null) frag.appendChild(d.createTextNode(String(item)));
		}
		return frag;
	}

	static #VERB     = { before: 'before', after: 'after', wrap: 'wrap', replace: 'replace', prepend: 'firstchild', append: 'lastchild' };
	static #ORDINALS = new Map([['first', 1], ['second', 2], ['third', 3], ['fourth', 4], ['fifth', 5], ['sixth', 6], ['seventh', 7], ['eighth', 8], ['ninth', 9], ['tenth', 10], ['last', -1]]);
	static #ORD_RE   = /^(?:the\s+)?(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|last)\b/i;
	static #genOf(word) { return word === 'child' ? 1 : /^(?:great-)*grandchild$/.test(word) ? (word.match(/great-/g)?.length ?? 0) + 2 : 0; }

	#raw; #s;
	constructor(str) { this.#raw = str; this.#s = String(str ?? '').trim(); }
	#ast(props = {}) { return Object.assign({ placement: 'append', container: null, singular: false, raw: this.#raw }, props); }
	#instanceAst(name, plural) { return this.#ast({ instance: true, singular: !plural, container: { type: 'selector', selector: name.trim(), plural, instance: true } }); }

	_exec() {
		let s = this.#s;
		if (!s) throw new DSLError('Empty selector', this.#raw);

		let plural = null;
		if (s.startsWith('@@'))     { plural = true; s = s.slice(2).trim(); routeWarn(this.#raw); }
		else if (s.startsWith('%')) { return this.#instanceAst(s.slice(1), false); }
		else if (s.startsWith('@')) { s = s.slice(1).trim(); }
		else throw new DSLError('Selectors must start with @ or @@', this.#raw);
		if (!s) throw new DSLError('Empty selector after sigil', this.#raw);

		if (/^(?:every\b|each\b|any(?=\s))/i.test(s)) {
			const after = s.replace(/^(?:every|each|any)\s*/i, '');
			if (!DSL.#ORD_RE.test(after)) {
				plural = true; s = after.trim();
				if (!s) throw new DSLError('Missing selector after @every/@each', this.#raw);
			}
		}
		if (s.startsWith('%')) return this.#instanceAst(s.slice(1), plural === true);
		const defaultPlural = plural, singular = plural !== true;
		s = s.replace(/(?<![.#\w-])(first|last)child\b/gi, '$1 child');

		const vm = /^(before|after|wrap|replace|prepend|append)\b/i.exec(s);
		if (vm) {
			const op = DSL.#VERB[vm[1].toLowerCase()], rest = s.slice(vm[0].length).trim().replace(/^(?:to|within|of)\s+/i, '').trim();
			if (!rest) throw new DSLError(`Placement "${vm[1]}" requires a selector`, this.#raw);
			return this.#ast({ placement: op, container: this.#parseContainer(rest, defaultPlural), singular });
		}
		const head = this.#matchOrdinalHead(s);
		if (head) {

			const container = this.#parseContainer(head.rest, defaultPlural);
			let below = 0;
			for (let c = container; c.type === 'ordinal'; c = c.container) { if (c.depthWord) { below += DSL.#genOf(c.depthWord); break; } below++; }
			const descend = Math.max(1, (head.depthWord ? DSL.#genOf(head.depthWord) : below + 1) - below);
			if (head.fromLast || head.filter || descend > 1)
				return this.#ast({ placement: 'slot', container, singular, slot: { ordinal: head.ordinal, fromLast: head.fromLast, descend, filter: head.filter } });
			const op = head.ordinal === 1 ? 'firstchild' : head.ordinal === -1 ? 'lastchild' : 'nth';
			return this.#ast({ placement: op, container, singular, ordinalIndex: op === 'nth' ? head.ordinal : undefined });
		}
		return this.#ast({ placement: 'append', container: this.#parseContainer(s, defaultPlural), singular });
	}

	#parseContainer(str, defaultPlural) {
		str = str.trim();
		const head = this.#matchOrdinalHead(str);
		if (head) return { type: 'ordinal', ordinal: head.ordinal, fromLast: head.fromLast, every: head.every, depthWord: head.depthWord, filter: head.filter, container: this.#parseContainer(head.rest, defaultPlural) };
		let plural = defaultPlural, sel = str;
		if (/^(?:every\b|each\b|any(?=\s))/i.test(sel)) {
			plural = true; sel = sel.replace(/^(?:every|each|any)\s*/i, '').trim();
			if (!sel) throw new DSLError('Empty selector after every/each', this.#raw);
		}
		if (sel.startsWith('%')) return { type: 'selector', selector: sel.slice(1).trim(), plural, instance: true };
		for (const [sym, kind, dir] of [['<<=', 'route', 'any'], ['<=', 'route', 'immediate'], ['<<', 'ancestor', 'any'], ['<', 'ancestor', 'immediate']]) {
			const idx = sel.indexOf(sym);
			if (idx !== -1) {
				const left = sel.slice(0, idx).trim(), target = sel.slice(idx + sym.length).trim();
				if (!left || !target) throw new DSLError(`Invalid arrow expression "${sym}"`, this.#raw);
				return { type: 'selector', selector: DSL.deep(left), plural, target: DSL.deep(target), [kind]: dir };
			}
		}
		if (!sel) throw new DSLError('Empty selector', this.#raw);
		const [one, index] = DSL.index(sel);
		if (index !== null && !one) throw new DSLError('Empty selector', this.#raw);

		return index === null ? { type: 'selector', selector: DSL.deep(sel), plural } : { type: 'selector', selector: DSL.deep(one), plural: false, index };
	}

	#matchOrdinalHead(str) {
		const m = /\sof(?=\s|$)/i.exec(str);
		if (!m) return null;
		let head = str.slice(0, m.index).trim().replace(/^the\s+/i, ''), every = false, fromLast = false, depthWord = null;
		const rest = str.slice(m.index + m[0].length).trim();
		if (!rest) throw new DSLError('Missing container after "of"', this.#raw);
		if (/^every\s+/i.test(head)) { every = true; head = head.replace(/^every\s+/i, '').trim(); }
		const om = /^([a-z]+)\b/i.exec(head);
		if (!om) throw new DSLError('Malformed ordinal expression', this.#raw);
		const ordWord = om[1].toLowerCase(), ordinal = DSL.#ORDINALS.get(ordWord);
		if (ordinal === undefined) throw new DSLError(`Invalid ordinal "${ordWord}"`, this.#raw);
		let tail = head.slice(om[0].length).trim();
		if (/^from\s+last\b/i.test(tail)) { fromLast = true; tail = tail.replace(/^from\s+last\s*/i, '').trim(); }
		const dm = /^((?:great-)*grandchild|child)\b/i.exec(tail);
		if (dm) { depthWord = dm[1].toLowerCase(); tail = tail.slice(dm[0].length).trim(); }
		return { ordinal, fromLast, every, depthWord, filter: tail ? DSL.deep(tail) : null, rest };
	}

	_resolve(ast, scope) {
		if (ast.instance) throw new DSLError('Instance selector (%) resolution is not yet implemented', ast.raw);
		if (!ast.container) throw new DSLError('No container in AST', ast.raw);
		const { els } = this.#resolveContainer(ast.container, scope);
		if (!els.length) throw new DSLError('No elements found for the given expression', ast.raw);
		return els;
	}

	#resolveContainer(c, scope) {
		if (c.type === 'node') return { els: c.nodes, gen: 0 };
		if (c.type === 'selector') {
			if (c.instance) throw new DSLError('Instance selector (%) resolution is not yet implemented', this.#raw);
			let raw = [...scope.querySelectorAll(c.selector)];
			if (c.ancestor) raw = raw.filter(el => c.ancestor === 'immediate' ? !!el.parentElement?.matches(c.target) : !!el.closest(c.target));
			else if (c.route) {
				const seen = new Set();
				for (const el of raw) {
					const found = c.route === 'immediate' ? (el.parentElement?.matches(c.target) ? el.parentElement : null) : el.closest(c.target);
					if (found) seen.add(found);
				}
				raw = [...seen];
			}
			if (c.index !== undefined) {
				const one = DSL.nth(raw, c.index);
				return { els: one !== undefined ? [one] : [], gen: 0 };
			}
			return { els: (c.plural ?? ROUTE_COUNT.bare === 'all') ? raw : raw.slice(0, 1), gen: 0 };
		}
		const { els: innerEls, gen: innerGen } = this.#resolveContainer(c.container, scope);
		const thisGen = c.depthWord ? DSL.#genOf(c.depthWord) : innerGen + 1;
		const descend = Math.max(1, thisGen - innerGen), out = [];
		for (const inner of innerEls) {
			let pool = [...inner.children];
			for (let i = 1; i < descend; i++) pool = pool.flatMap(e => [...e.children]);
			if (c.filter) pool = pool.filter(e => e.matches(c.filter));
			if (c.every) {
				if (c.ordinal === -1) { if (pool.length) out.push(pool[pool.length - 1]); }
				else if (c.fromLast) { for (let i = pool.length - c.ordinal; i >= 0; i -= c.ordinal) out.push(pool[i]); }
				else { for (let i = c.ordinal - 1; i < pool.length; i += c.ordinal) out.push(pool[i]); }
			} else if (pool.length) {
				const picked = c.fromLast ? pool[pool.length - c.ordinal] : c.ordinal === -1 ? pool[pool.length - 1] : pool[c.ordinal - 1];
				if (picked) out.push(picked);
			}
		}
		return { els: out, gen: thisGen };
	}

	static #KEYS = new Map();
	static #ROUTE_WORDS = new Set(['append', 'prepend', 'before', 'after', 'replace', 'wrap', 'the', 'each', 'every', 'first', 'second',
		'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'last', 'firstchild', 'lastchild']);

	static key(str) {
		let pk = DSL.#KEYS.get(str);

		if (pk === undefined) {
			pk = DSL.#readKey(str);
			DSL.#KEYS.set(str, pk);
		}

		return pk;
	}

	static #LISTS = new Map();

	static keys(str) {
		if (typeof str !== 'string' || str.charCodeAt(0) !== 64 || !str.includes(',')) return null;

		let list = DSL.#LISTS.get(str);
		if (list !== undefined) return list;

		const parts = [];
		let depth = 0;
		let quote = 0;
		let from = 0;

		for (let i = 0; i < str.length; i++) {
			const c = str.charCodeAt(i);

			if (quote !== 0) {
				if (c === 92) i++;
				else if (c === quote) quote = 0;
				continue;
			}
			if (c === 34 || c === 39) quote = c;
			else if (c === 40 || c === 91) depth++;
			else if (c === 41 || c === 93) depth--;

			if (c !== 44 || depth !== 0) continue;

			let j = i + 1;
			while (str.charCodeAt(j) === 32 || str.charCodeAt(j) === 9) j++;
			if (str.charCodeAt(j) !== 64) continue;

			parts.push(str.slice(from, i).trim());
			from = j;
			i = j;
		}

		if (parts.length === 0) {
			list = null;
		} else {
			parts.push(str.slice(from).trim());
			list = parts;
		}

		DSL.#LISTS.set(str, list);
		return list;
	}

	static #readKey(key) {
		if (typeof key !== 'string' || key.charCodeAt(0) !== 64 || key.length === 1) return null;

		let s = key;
		let type;
		let i;

		const wks = s.charCodeAt(1) === 64 ? /^@@([A-Za-z]+)(?![\w-])/.exec(s) : null;

		if (wks !== null && JSDOM.WELL_KNOWN_SYMBOLS.has(wks[1])) {

			type = '@' + wks[1];
			i = 2 + wks[1].length;
		} else if (s.charCodeAt(1) === 64) {

			type = 'insertion';
			s = '@insertion @' + s.slice(2);
			i = 10;
		} else {
			const m = /^@([A-Za-z][\w-]*(?::[A-Za-z][\w-]*)*)/.exec(s);
			if (m === null) return null;
			type = m[1];

			if (type.includes(':') && !CUSTOM_EVENTS.has(type)) type = type.slice(0, type.indexOf(':'));

			if (DSL.#ROUTE_WORDS.has(type)) return null;
			if (TAG_NAMES.has(type) && !isEventWord(type)) return null;

			i = 1 + type.length;
		}

		const pk = { key, type, arg: null, plain: i === s.length, self: [], up: [], route: [], deleg: null, name: null, canon: '@' + type, error: null };
		if (pk.plain) return pk;

		const bad = why => {
			pk.error = why;
			return pk;
		};

		const read = (text, what) => {
			const [written, index] = DSL.index(text.trim());
			const sel = DSL.deep(written);

			if (pk.error === null && (sel === '' || DSL.#ROUTE_WORDS.has(sel) || !DSL.isValidSelector(sel))) {
				pk.error = `${what} '${text.trim()}' is not a selector`;
			}

			return { sel, index };
		};

		if (type === 'media') {

			const end = DSL.#scan(s, i, false);
			pk.arg = s.slice(i, end).trim().replace(/\s+/g, ' ');
			i = end;
			if (pk.arg === '') return bad("'@media' takes its query, as in ['@media (max-width: 600px)']");
		} else {

			let j = i;
			while (s.charCodeAt(j) === 32) j++;

			if (s.charCodeAt(j) === 40) {
				let depth = 0;
				let k = j;

				for (; k < s.length; k++) {
					const c = s.charCodeAt(k);
					if (c === 40) depth++;
					else if (c === 41 && --depth === 0) break;
				}

				if (k === s.length) return bad('a parenthesis is not closed');
				pk.arg = s.slice(j + 1, k).trim();
				i = k + 1;
			}
		}

		const g = s.charCodeAt(i);
		const glued = i < s.length && g !== 32 && g !== 9 && g !== 60 && g !== 62 && g !== 64 && !(g === 35 && s.charCodeAt(i + 1) === 35);

		if (glued) {
			const end = DSL.#scan(s, i, true);
			const text = DSL.deep(s.slice(i, end));

			if (!DSL.isValidSelector(text)) return bad(`'${text}' is not a selector`);
			pk.self.push(text);
			i = end;
		}

		while (i < s.length) {
			const c = s.charCodeAt(i);

			if (c === 32 || c === 9) {
				i++;
				continue;
			}

			if (c === 35 && s.charCodeAt(i + 1) === 35) {
				const m = /^##([\w-]+)/.exec(s.slice(i));
				if (m === null) return bad("a name follows '##'");
				pk.name = m[1];
				i += m[0].length;
				continue;
			}

			if (c === 60) {
				const any = s.charCodeAt(i + 1) === 60;
				i += any ? 2 : 1;
				if (s.charCodeAt(i) === 61) return bad("'<=' and '<<=' are a route's arrows, not a key's");
				while (s.charCodeAt(i) === 32) i++;

				const end = DSL.#scan(s, i, true);
				pk.up.push({ any, ...read(s.slice(i, end), any ? "after '<<'," : "after '<',") });
				i = end;
				continue;
			}

			if (c === 64) {
				const end = DSL.#scan(s, i + 1, false);
				const text = s.slice(i + 1, end).trim().replace(/\s+/g, ' ');
				i = end;

				let plan = null;
				try {
					plan = routePlan('@' + text);
				} catch (e) {
					if (pk.error === null) pk.error = `the route '${text}' is not one the DSL reads`;
				}

				if (plan === null) {
					pk.route.push({ all: false, sel: text, index: null });
					continue;
				}

				if (plan.verb === 'replace' && pk.error === null) {
					pk.error = `the route '${text}': what an element replaced is gone, so no key can ask for it`;
				}

				const at = plan.ast.container;
				const simple = plan.ast.placement === 'append' && at !== null && at.type === 'selector' && !at.instance
					&& at.ancestor === undefined && at.route === undefined;

				if (simple) {
					if (pk.error === null && !DSL.isValidSelector(at.selector)) pk.error = `the route '${text}' is not a selector`;
					pk.route.push({ all: at.plural === true, sel: at.selector, index: at.index ?? null });
				} else {
					pk.route.push({ plan, text });
				}
				continue;
			}

			if (pk.deleg !== null) return bad('a key names one element inside THIS');

			let child = c === 62;

			if (child && s.charCodeAt(++i) === 62) {
				child = false;
				i++;
			}

			const end = DSL.#scan(s, i, false);
			const d = read(s.slice(i, end), 'the selector');
			const simple = !/[\s>+~,]/.test(d.sel.replace(/\[[^\]]*\]|\([^)]*\)/g, ''));

			pk.deleg = { child, sel: d.sel, index: d.index, simple, scoped: DSL.scoped(d.sel, child) };
			i = end;
		}

		const nth = n => n === null ? '' : '(' + n + ')';
		const arg = pk.arg === null ? '' : type === 'media' ? ' ' + pk.arg : '(' + pk.arg + ')';
		const deleg = pk.deleg === null ? '' : (pk.deleg.child ? ' > ' : ' ') + pk.deleg.sel + nth(pk.deleg.index);
		const up = pk.up.map(u => (u.any ? ' << ' : ' < ') + u.sel + nth(u.index)).join('');
		const route = pk.route.map(r => ' @' + (r.plan !== undefined ? r.text : (r.all ? 'each ' : '') + r.sel + nth(r.index))).join('');

		pk.canon = '@' + type + arg + pk.self.join('') + deleg + up + route;
		return pk;
	}

	static #scan(s, i, compound) {
		let depth = 0;
		let quote = 0;

		for (; i < s.length; i++) {
			const c = s.charCodeAt(i);

			if (quote !== 0) {
				if (c === 92) i++;
				else if (c === quote) quote = 0;
				continue;
			}

			if (c === 34 || c === 39) {
				quote = c;
				continue;
			}

			if (c === 40 || c === 91) {
				depth++;
				continue;
			}

			if (c === 41 || c === 93) {
				depth--;
				continue;
			}

			if (depth !== 0) continue;
			if (c === 60 || (c === 35 && s.charCodeAt(i + 1) === 35)) return i;

			if (compound) {
				if (c === 32 || c === 9 || c === 62 || c === 64) return i;
			} else if (c === 64 && (s.charCodeAt(i - 1) === 32 || s.charCodeAt(i - 1) === 9)) {
				return i;
			}
		}

		return i;
	}

	static deep(sel) {
		if (!sel.includes('>>')) return sel;

		let out = '';
		let quote = 0;
		let square = 0;

		for (let i = 0; i < sel.length; i++) {
			const c = sel.charCodeAt(i);

			if (quote !== 0) {
				out += sel[i];
				if (c === 92 && i + 1 < sel.length) out += sel[++i];
				else if (c === quote) quote = 0;
				continue;
			}

			if (c === 34 || c === 39) quote = c;
			else if (c === 91) square++;
			else if (c === 93) square--;

			if (c !== 62 || square !== 0 || sel.charCodeAt(i + 1) !== 62) {
				out += sel[i];
				continue;
			}

			let j = i + 2;
			while (sel.charCodeAt(j) === 32 || sel.charCodeAt(j) === 9) j++;

			const before = out.trimEnd();
			const next = sel[j];

			if (before === '' || next === undefined || /[>+~,(]$/.test(before) || /[>+~,)]/.test(next)) return sel;

			out = before + ' ';
			i = j - 1;
		}

		return out;
	}

	static index(sel) {
		const m = /\((-?\d+)\)$/.exec(sel);
		if (m === null) return [sel, null];

		let j = m.index;
		while (j > 0 && /[\w-]/.test(sel[j - 1])) j--;

		const pseudo = j !== m.index && j > 0 && sel[j - 1] === ':';
		return pseudo ? [sel, null] : [sel.slice(0, m.index), +m[1]];
	}

	static isValidSelector(sel) {
		if (doc === null) return true;

		try {
			doc.createDocumentFragment().querySelector(sel);
			return true;
		} catch (e) {
			return false;
		}
	}

	static scoped(sel, child) {
		const parts = [];
		let depth = 0;
		let from = 0;

		for (let i = 0; i < sel.length; i++) {
			const c = sel.charCodeAt(i);

			if (c === 40 || c === 91) depth++;
			else if (c === 41 || c === 93) depth--;
			else if (c === 44 && depth === 0) {
				parts.push(sel.slice(from, i));
				from = i + 1;
			}
		}

		parts.push(sel.slice(from));
		return parts.map(p => ':scope ' + (child ? '> ' : '') + p.trim()).join(', ');
	}

	static nth(list, n) {
		return n < 0 ? list[list.length + n] : list[n];
	}

	static #at(parent, sel, index, any) {
		if (index === null) return any ? parent.closest(sel) !== null : parent.matches(sel);

		const want = DSL.nth(parent.ownerDocument.querySelectorAll(sel), index);
		return want !== undefined && (any ? want.contains(parent) : want === parent);
	}

	static holds(el, pk, was) {
		for (let i = 0; i < pk.self.length; i++) {
			if (!el.matches(pk.self[i])) return false;
		}

		if (pk.up.length === 0 && pk.route.length === 0) return true;

		const parent = was && was.nodeType === 1 ? was : el.parentElement;
		if (parent === null) return false;

		for (let i = 0; i < pk.up.length; i++) {
			const u = pk.up[i];
			if (!DSL.#at(parent, u.sel, u.index, u.any)) return false;
		}

		for (let i = 0; i < pk.route.length; i++) {
			const r = pk.route[i];

			if (r.plan !== undefined) {
				if (!DSL.#routeHolds(el, r.plan, parent)) return false;
				continue;
			}

			const index = r.index !== null ? r.index : r.all || ROUTE_COUNT.bare === 'all' ? null : 0;
			if (!DSL.#at(parent, r.sel, index, false)) return false;
		}

		return true;
	}

	static #routeHolds(el, plan, parent) {
		let targets;

		try {
			targets = DSL.targets(plan.ast, el.ownerDocument ?? doc);
		} catch (e) {
			return false;
		}

		const ast = plan.ast;
		const here = el.parentElement === parent;

		switch (ast.placement) {
			case 'before':     return here && el.nextElementSibling !== null && targets.includes(el.nextElementSibling);
			case 'after':      return here && el.previousElementSibling !== null && targets.includes(el.previousElementSibling);
			case 'wrap':       return targets.some(t => t.parentElement === el);
			case 'replace':    return false;
			case 'firstchild': return here && targets.includes(parent) && parent.firstElementChild === el;
			case 'lastchild':  return targets.includes(parent) && (!plan.last || (here && parent.lastElementChild === el));
			case 'nth':        return here && targets.includes(parent) && parent.children[(ast.ordinalIndex ?? 1) - 1] === el;
			case 'slot': {
				if (!here) return false;
				const { ordinal: n, fromLast, descend, filter } = ast.slot;

				for (const t of targets) {
					let pool = [...t.children];
					for (let i = 1; i < descend; i++) pool = pool.flatMap(x => [...x.children]);
					if (filter) pool = pool.filter(x => x.matches(filter));
					if (pool[n === -1 ? pool.length - 1 : fromLast ? pool.length - n : n - 1] === el) return true;
				}

				return false;
			}
			default:           return targets.includes(parent);
		}
	}

	static matches(el, node, pk) {
		const d = pk.deleg;

		if (d.index === null && d.simple) {
			return (!d.child || node.parentElement === el) && node.matches(d.sel);
		}

		const list = el.querySelectorAll(d.scoped);
		if (d.index !== null) return DSL.nth(list, d.index) === node;

		for (let i = 0; i < list.length; i++) {
			if (list[i] === node) return true;
		}

		return false;
	}

	static #insert(placement, element, target, ordinalIndex, ast) {
		switch (placement) {
			case 'before':     target.insertAdjacentElement('beforebegin', element); break;
			case 'after':      target.insertAdjacentElement('afterend',    element); break;
			case 'firstchild': target.insertAdjacentElement('afterbegin',  element); break;
			case 'nth': {
				const ref = target.children[(ordinalIndex ?? 1) - 1];
				if (ref) target.insertBefore(element, ref); else target.appendChild(element);
				break;
			}

			case 'slot': {
				const { ordinal: n, fromLast, descend, filter } = ast.slot;
				let pool = [...target.children], home = target;
				for (let i = 1; i < descend; i++) { home = home && home.firstElementChild; pool = pool.flatMap(e => [...e.children]); }
				if (filter) pool = pool.filter(e => e.matches(filter));
				const ref = pool[n === -1 ? pool.length - 1 : fromLast ? pool.length - n : n - 1];
				if (ref) ref.insertAdjacentElement(n === -1 || fromLast ? 'afterend' : 'beforebegin', element);
				else if (pool.length) (fromLast ? pool[0] : pool[pool.length - 1]).insertAdjacentElement(fromLast ? 'beforebegin' : 'afterend', element);
				else if (home) home.appendChild(element);
				else throw new DSLError('Nothing stands above that depth to hold the new element', ast.raw);
				break;
			}
			case 'wrap':       target.insertAdjacentElement('beforebegin', element); element.appendChild(target); break;
			case 'replace':    target.insertAdjacentElement('beforebegin', element); target.remove(); break;
			default:           target.appendChild(element); break;
		}
	}
}
GLOBAL[Symbol.for('Instance/DSL')] = () => ({ DSL, DSLError });
BROKER.provide({ module: 'dsl', value: { DSL, DSLError }, from: '0.89.c', to: '0.92.z' });

const [
	F_DEAD, F_HANDLE, F_MOUNTED, F_DETACHED, F_ARMED, F_DISPOSED, F_RELEASED,
	F_CLAIMED, F_WIRED, F_BOOTED, F_LEVEL, F_SPLICED, F_NAMED, F_STYLED, F_SEEDED, F_SEALED,
	L1, L2, L3, L4, L5, L_MAX
] = Array.from({ length: 22 }, (_, i) => 1 << i);

const [S_DURABLE, S_DIRTY, S_GATE, S_PARKED, S_UNREAD, S_CLEANUP] = [F_CLAIMED, F_WIRED, F_BOOTED, F_LEVEL, F_SPLICED, F_NAMED];

const S_TARGET = F_STYLED;

const [
	_FLAGS, MINTED, EFFECT_NAMES, LC_LISTENERS, _EV, _SUBS, _NS_CACHE, _NS_CLEAN, ACTIVE_TR
] = Array.from({ length: 9 }, () => new WeakMap());

class InstanceError extends Error { get name() { return 'InstanceError'; } }

function ifndef(object, property, can_define = function () {}, can_not_define = function () {}, MAX_DEPTH = 50) {
	try {
		var collision;
		let proto = object, depth = 0;
		while (proto !== null) {
			if (++depth > MAX_DEPTH) throw new RangeError(`Max prototype depth of ${MAX_DEPTH} exceeded.`);
			if (Reflect.getOwnPropertyDescriptor(proto, property)) { collision = true; break; }
			proto = Reflect.getPrototypeOf(proto);
		}
	} catch (e) {
		console.warn(e instanceof RangeError ? 'Performance / Security warning: ' + e.message : 'Unexpected Error during ifndef check:', e);
		collision = true;
	} finally {
		return (!collision ? can_define : can_not_define).call(object, property, object);
	}
}

class Interface {
	static #DIRECTIVE  = { 'static=>static': true, 'proto=>proto': true };
	static #SOURCE     = (() => {})();
	static #SYM        = Symbol('Interface');
	static #SKIP       = new Set(['length', 'name', 'prototype']);
	static #SKIP_PROTO = new Set(['constructor']);
	static #VERSION    = 0xffac;

	static #copyTo(to, from, avoid) {
		for (const k of Reflect.ownKeys(from)) if (!avoid.has(k)) defineProperty(to, k, $ownDesc(from, k));
	}
	static #splice({ target, source, dir = Interface.#DIRECTIVE }) {
		if (!source) throw new TypeError('source must allow properties');
		if (typeof source === 'object') return this.#copyTo(target, source, this.#SKIP_PROTO);
		if (dir['static=>static']) this.#copyTo(target, source, this.#SKIP);
		if (dir['proto=>static'])  this.#copyTo(target, source.prototype, this.#SKIP_PROTO);
		if (dir['static=>proto'])  this.#copyTo(target.prototype, source, this.#SKIP);
		if (dir['proto=>proto'])   this.#copyTo(target.prototype, source.prototype, this.#SKIP_PROTO);
	}
	static [Symbol.toPrimitive](hint) {
		if (this === Interface) return hint === 'string' ? this.#SYM : hint === 'number' ? this.#VERSION : this.#SOURCE;
		return Function.prototype.toString.call(this);
	}
	constructor(first, second) {
		if (first === null) return this;
		const newt = new.target, direct = newt === Interface;
		if (direct && typeof first === 'function' && second == null) { Interface.#SOURCE = first; return Interface; }
		let directives = Interface.#DIRECTIVE, targetArg = first;
		if (first && typeof first === 'object' && 'target' in first) { targetArg = first.target; directives = first; }
		const target  = targetArg ?? (direct ? null : newt[Interface.#SYM]) ?? Interface.#SOURCE?.();
		const sources = direct ? [second] : [];
		if (target == null) throw new Error('[Interface]: no declared or implicit splice target.');
		if (!direct) for (let C = newt; C && C !== Interface; C = getPrototypeOf(C)) sources.push(C);
		for (let n = sources.length; n--; ) {
			const source = sources[n];
			if (source == null || (typeof source !== 'function' && typeof source !== 'object'))
				throw new Error('[Interface]: no source to splice');
			Interface.#splice({ target, source, dir: directives });
		}
		return target;
	}
}

class JSDOM extends Interface {
	static #W3  = 'https://www.w3.org/';
	static #_   = (s, x, t = (x ? 'sloppy|strict|literals|constants|cursed|nodejs' : 'stable|baseline|experimental|deprecated|legacy|obsolete').split('|'), o = {}) => (
		s.matchAll(/(\d):\[([^\]]*)\]\s*/g).forEach(([, i, b]) => o[t[i]] = b ? b.split('|') : []),
		o.all = Object.values(o).flat().sort(), o
	);
	static #__  = s => s.split('|').reduce((a, v) => { a[v.toLowerCase()] = v; return a; }, {});
	static #set = s => new Set(s.split('|'));

	static DESCRIPTORS = Object.freeze({
		ply:   Object.freeze({ e: false, c: true,  w: true  }),
		let:   Object.freeze({ e: false, c: false, w: true  }),
		pin:   Object.freeze({ e: true,  c: false, w: true  }),
		get:   Object.freeze({ e: false, c: true,  w: false }),
		const: Object.freeze({ e: false, c: false, w: false }),
		set:   Object.freeze({ e: false, c: false, w: false, s: true }),
		azo:   Object.freeze({ e: true,  c: true,  w: false }),
		enum:  Object.freeze({ e: true,  c: false, w: false }),
	});
	static BARE_ROW = Object.freeze({ e: true, c: true, w: true });

	static SIGIL_REF = Object.freeze({
		'Δ':  Object.freeze({ A: 'union',     C: 'shallow' }),
		'ΔΔ': Object.freeze({ A: 'union',     C: 'deep'    }),
		'Σ':  Object.freeze({ A: 'consensus', C: 'shallow' }),
		'ΣΣ': Object.freeze({ A: 'consensus', C: 'deep'    }),
		'Φ':  Object.freeze({ A: 'union',     C: 'atomic'  }),
		'ΦΦ': Object.freeze({ A: 'consensus', C: 'atomic'  }),
		'$': 'Φ', '$$': 'ΦΦ',   /* `ø` was `Φ`'s alias here until 30 Nov 2026 — retired (C-VOCABULARY): `øname` is a plain name now */
	});

	static NATIVE = new Map(Object.entries({
		method: 'addEventListener after animate append appendChild ariaNotify attachInternals attachShadow before blur checkVisibility click cloneNode closest compareDocumentPosition computedStyleMap contains dispatchEvent focus getAnimations getAttribute getAttributeNS getAttributeNames getAttributeNode getAttributeNodeNS getBoundingClientRect getClientRects getElementsByClassName getElementsByTagName getElementsByTagNameNS getHTML getRootNode hasAttribute hasAttributeNS hasAttributes hasChildNodes hasPointerCapture hidePopover insertAdjacentElement insertAdjacentHTML insertAdjacentText insertBefore isDefaultNamespace isEqualNode isSameNode lookupNamespaceURI lookupPrefix matches moveBefore normalize prepend querySelector querySelectorAll releasePointerCapture remove removeAttribute removeAttributeNS removeAttributeNode removeChild removeEventListener replaceChild replaceChildren replaceWith requestFullscreen requestPointerLock scroll scrollBy scrollIntoView scrollIntoViewIfNeeded scrollTo setAttribute setAttributeNS setAttributeNode setAttributeNodeNS setHTMLUnsafe setPointerCapture showPopover toggleAttribute togglePopover webkitMatchesSelector webkitRequestFullScreen webkitRequestFullscreen when',
		readonly: 'ATTRIBUTE_NODE CDATA_SECTION_NODE COMMENT_NODE DOCUMENT_FRAGMENT_NODE DOCUMENT_NODE DOCUMENT_POSITION_CONTAINED_BY DOCUMENT_POSITION_CONTAINS DOCUMENT_POSITION_DISCONNECTED DOCUMENT_POSITION_FOLLOWING DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC DOCUMENT_POSITION_PRECEDING DOCUMENT_TYPE_NODE ELEMENT_NODE ENTITY_NODE ENTITY_REFERENCE_NODE NOTATION_NODE PROCESSING_INSTRUCTION_NODE TEXT_NODE assignedSlot attributeStyleMap attributes baseURI childElementCount childNodes children clientHeight clientLeft clientTop clientWidth currentCSSZoom dataset firstChild firstElementChild isConnected isContentEditable lastChild lastElementChild localName namespaceURI nextElementSibling nextSibling nodeName nodeType offsetHeight offsetLeft offsetParent offsetTop offsetWidth ownerDocument parentElement parentNode prefix previousElementSibling previousSibling scrollHeight scrollWidth shadowRoot tagName',
		property: 'accessKey ariaActiveDescendantElement ariaAtomic ariaAutoComplete ariaBrailleLabel ariaBrailleRoleDescription ariaBusy ariaChecked ariaColCount ariaColIndex ariaColIndexText ariaColSpan ariaControlsElements ariaCurrent ariaDescribedByElements ariaDescription ariaDetailsElements ariaDisabled ariaErrorMessageElements ariaExpanded ariaFlowToElements ariaHasPopup ariaHidden ariaInvalid ariaKeyShortcuts ariaLabel ariaLabelledByElements ariaLevel ariaLive ariaModal ariaMultiLine ariaMultiSelectable ariaOrientation ariaPlaceholder ariaPosInSet ariaPressed ariaReadOnly ariaRelevant ariaRequired ariaRoleDescription ariaRowCount ariaRowIndex ariaRowIndexText ariaRowSpan ariaSelected ariaSetSize ariaSort ariaValueMax ariaValueMin ariaValueNow ariaValueText autocapitalize autofocus classList className contentEditable dir draggable editContext elementTiming enterKeyHint hidden id inert innerHTML innerText inputMode lang nodeValue nonce onabort onanimationend onanimationiteration onanimationstart onauxclick onbeforecopy onbeforecut onbeforeinput onbeforematch onbeforepaste onbeforetoggle onbeforexrselect onblur oncancel oncanplay oncanplaythrough onchange onclick onclose oncommand oncontentvisibilityautostatechange oncontextlost oncontextmenu oncontextrestored oncopy oncuechange oncut ondblclick ondrag ondragend ondragenter ondragleave ondragover ondragstart ondrop ondurationchange onemptied onended onerror onfocus onformdata onfullscreenchange onfullscreenerror ongotpointercapture oninput oninvalid onkeydown onkeypress onkeyup onload onloadeddata onloadedmetadata onloadstart onlostpointercapture onmousedown onmouseenter onmouseleave onmousemove onmouseout onmouseover onmouseup onmousewheel onpaste onpause onplay onplaying onpointercancel onpointerdown onpointerenter onpointerleave onpointermove onpointerout onpointerover onpointerrawupdate onpointerup onprogress onratechange onreset onresize onscroll onscrollend onscrollsnapchange onscrollsnapchanging onsearch onsecuritypolicyviolation onseeked onseeking onselect onselectionchange onselectstart onslotchange onstalled onsubmit onsuspend ontimeupdate ontoggle ontransitioncancel ontransitionend ontransitionrun ontransitionstart onvolumechange onwaiting onwebkitanimationend onwebkitanimationiteration onwebkitanimationstart onwebkitfullscreenchange onwebkitfullscreenerror onwebkittransitionend onwheel outerHTML outerText part popover role scrollLeft scrollTop slot spellcheck style tabIndex textContent title translate virtualKeyboardPolicy writingSuggestions',
	}).flatMap(([kind, names]) => names.trim().split(/\s+/).map(n => [n, kind])));

	static #EVTG = ø({
		'': 'click|dblclick|scroll|storage|hashchange|visibilitychange|beforeunload|unload|fullscreenchange|fullscreenerror|copy|cut|paste|contextmenu|input|submit|reset|select|wheel|resize|popstate|drop|abort|change|load',
		focus: '|in|out', key: 'down|up|press', mouse: 'down|up|move|over|out|enter|leave',
		pointer: 'down|up|move|over|out|enter|leave|cancel', touch: 'start|end|move|cancel',
		drag: '|start|end|enter|leave|over', transition: 'start|end|cancel', animation: 'start|end|iteration'
	});
	static EVENTS = ø({
		grammar: this.#EVTG,
		case:    this.#__('DblClick|ContextMenu|HashChange|VisibilityChange|BeforeUnload|FullscreenChange|FullscreenError|PopState'),
		scope:   this.#set('storage|hashchange|popstate|beforeunload|unload|resize|load'),
		all:     Object.entries(this.#EVTG).flatMap(([pre, alts]) => alts.split('|').map(x => pre + x)).filter(Boolean).sort()
	});

	static ISBADDIE = /^(?:Audio|Error|Image|Map|Math|Object|Option)$/;
	static XMLNSW3C = ø({ math: this.#W3 + '1998/Math/MathML', html: this.#W3 + '1999/xhtml', svg: this.#W3 + '2000/svg' });
	static SUPPORTS = ø({ html: 99.97, svg: 99.84, math: 91.57, '@': '16/3/26' });
	static ELEMENTS = ø({
		core: this.#_('0:[a|abbr|acronym|address|area|article|aside|audio|b|base|bdi|bdo|blockquote|body|br|button|canvas|caption|cite|code|col|colgroup|data|datalist|dd|del|details|dfn|dialog|div|dl|dt|em|embed|fieldset|figcaption|figure|footer|form|head|header|hgroup|h1|h2|h3|h4|h5|h6|hr|html|i|iframe|img|input|ins|kbd|label|legend|li|link|main|map|mark|menu|meta|meter|nav|noscript|object|ol|optgroup|option|output|p|picture|pre|progress|q|rp|rt|ruby|s|samp|script|section|select|slot|small|source|span|strong|style|sub|summary|sup|svg|table|tbody|td|template|textarea|tfoot|th|thead|time|title|tr|track|u|ul|var|video|wbr] 1:[search] 2:[fencedframe|geolocation|selectedcontent] 3:[basefont|big|center|dir|font|nobr|rb|rtc|strike|tt]4:[listing|marquee|noembed|noframes|plaintext|xmp] 5:[applet|blink|frame|frameset|isindex|keygen|menuitem|multicol|nextid|param|spacer]'),
		math: this.#_('1:[annotation|annotation-xml|math|merror|mfrac|mi|mmultiscripts|mn|mo|mover|mpadded|mphantom|mprescripts|mroot|mrow|ms|mspace|msqrt|mstyle|msub|msubsup|msup|mtable|mtd|mtext|mtr|munder|munderover|none|semantics] 3:[maction|mfenced] 5:[menclose]'),
		svg:  this.#_('0:[a|animate|animateMotion|animateTransform|circle|clipPath|defs|desc|ellipse|feBlend|feColorMatrix|feComponentTransfer|feComposite|feConvolveMatrix|feDiffuseLighting|feDisplacementMap|feDistantLight|feDropShadow|feFlood|feFuncA|feFuncB|feFuncG|feFuncR|feGaussianBlur|feImage|feMerge|feMergeNode|feMorphology|feOffset|fePointLight|feSpecularLighting|feSpotLight|feTile|feTurbulence|filter|foreignObject|g|image|line|linearGradient|marker|mask|metadata|mpath|path|pattern|polygon|polyline|radialGradient|rect|set|stop|style|svg|switch|symbol|text|textPath|title|tspan|use|view]')
	});
	static KEYWORDS = this.#_('0:[break|case|catch|class|const|continue|debugger|default|delete|do|else|export|extends|finally|for|function|if|import|in|instanceof|new|return|super|switch|this|throw|try|typeof|var|void|while|with|yield]1:[arguments|enum|eval|implements|interface|let|package|private|protected|public|static] 2:[false|null|true] 3:[undefined|NaN|Infinity] 4:[async|await|defer|get|set] 5:[__dirname|__filename|exports|global|module|process|require]', 1);
	static DICTIONS = ø({
		Pascalite: this.#__('BDI|HTML|TBody|BDO|IFrame|TD|BR|KBD|TFoot|DD|LI|TH|DFN|OL|THead|DL|RB|TR|DT|RP|TT|RT|UL|HGroup|RTC|WBR|SVG|XMP|HR'),
		Pascal:    this.#__('BaseFont|KeyGen|BlockQuote|MenuItem|ColGroup|NoFrames|DataList|NoScript|FencedFrame|OptGroup|FieldSet|SelectedContent|FigCaption|TBody|FrameSet|TextArea|HGroup|TFoot|IFrame|THead')
	});
	static TYPESETS           = this.#set('initial|jquery|pascal|pascalite|uppercase|none');
	static ACRONYMS           = this.#set('LI|UL|OL|DL|DT|DD|TD|TH|TR|TT|HR|BR|BDI|BDO|DFN|KBD|SVG|WBR|XMP|HTML|RB|RP|RT|RTC');
	static SYMBOLS            = this.#set('ELEMENTS|METADATA|PROXIES|LEAF');
	static WELL_KNOWN_SYMBOLS = this.#set('asyncDispose|asyncIterator|dispose|hasInstance|isConcatSpreadable|iterator|match|matchAll|replace|search|species|split|toPrimitive|toStringTag|unscopables');
	static PRIVATE_SYMBOLS    = this.#set('REACTIVE_STORE|LAYER|PACE|DEEP_PROXIES|QUORUM|CASCADE|DICTIONARY|MARK|ENGINE|PROXY_REF|CALL|GEN_CTX|AWAITING|PTR|GEN|VETO|FREEZE_PROBE');

	static BEHAVIORS = ø({
		PROXIES: store => ø({
			value(type, factory) {
				const registry = store.getOrInsertComputed(this, () => new Map());
				if (type === WellKnownSymbols.DISPOSE) {
					for (const v of registry.values()) { try { v && v.remove && v.remove(); } catch (e) {} }
					registry.clear(); return;
				}
				return factory ? registry.getOrInsertComputed(type, () => factory.call(this)) : registry.get(type);
			},
			writable: false, configurable: true, enumerable: false
		})
	});

	static #SHORTHANDS = { core: 'core.stable', stable: 'core.stable', baseline: 'core.baseline', experimental: 'core.experimental', deprecated: 'core.deprecated', legacy: 'core.legacy', obsolete: 'core.obsolete' };
	static hasAttr(el, ...names) { return !!(el && el.hasAttribute && names.some(n => el.hasAttribute(n) || el.hasAttribute('data-' + n))); }
	static autoclass(script) {
		const ELEMENTS = this.ELEMENTS, SHORTHANDS = this.#SHORTHANDS, result = { core: [], math: [], svg: [] };
		const known    = { core: new Set(ELEMENTS.core.all), math: new Set(ELEMENTS.math.all), svg: new Set(ELEMENTS.svg.all) };
		const read     = k => (script?.getAttribute?.(k) ?? '').normalize('NFC').toLowerCase().split(/[\s,|]+/).filter(Boolean);
		const tokens   = script?.getAttribute ? [...new Set([...read('data-autoclass'), ...read('autoclass')])] : [];
		for (const token of tokens) {
			if (token.includes('.')) {
				const dot = token.indexOf('.'), ns = token.slice(0, dot), bucket = token.slice(dot + 1);
				if (hasOwn(result, ns)) result[ns].push(...(hasOwn(ELEMENTS[ns], bucket) ? (ELEMENTS[ns][bucket] || []) : known[ns].has(bucket) ? [bucket] : []));
			} else if (hasOwn(SHORTHANDS, token)) {
				const [ns, bucket] = SHORTHANDS[token].split('.');
				result[ns].push(...(ELEMENTS[ns][bucket] || []));
			} else if (known.core.has(token)) result.core.push(token);
		}
		keys(result).forEach(ns => (result[ns] = [...new Set(result[ns])].sort()));
		if (!keys(result).some(ns => result[ns].length)) result.core = (ELEMENTS.core.stable || []).slice();
		return { core: new Set(result.core), math: new Set(result.math), svg: new Set(result.svg) };
	}
	static typeset(input, whitelist = this.TYPESETS) {
		const raw = typeof input === 'string' ? input : Array.from(input?.attributes ?? []).flatMap(({ name, value }) => {
			const ln = name.toLowerCase(), base = ln.startsWith('data-') ? ln.slice(5) : ln.startsWith('@') ? ln.slice(1) : ln;
			return (base !== 'typeset' && !this.TYPESETS.has(base)) ? [] : [base === 'typeset' ? value : value ? base + '=' + value : base];
		}).join(', ');
		const seen = new Set(), list = whitelist && new Set(whitelist);
		const arr  = raw.split(',').flatMap(segment => {
			let [key, ...rest] = segment.split('=').map(s => s.trim().normalize('NFC'));
			if (!key) return [];
			key = key.toLowerCase();
			const value = rest.join('=') || null, id = key + '|' + value;
			return (!list || list.has(key)) && !seen.has(id) ? (seen.add(id), { key, value }) : [];
		});
		return arr.length ? arr : [{ key: 'pascalite', value: null }];
	}
}

const _txt = el => { try { return el.textContent || ''; } catch (e) { return ''; } };
const _low = el => _txt(el).toLowerCase();

const WKS_TOLD = new Set(), WKS_HEARD = new Set(), WKS_NONE = new WeakSet();
let lifeFire = null;
function wksTell(host, key, a, b) {
	if (typeof host === 'function') {
		if (WKS_NONE.has(host) || Instance.hasFlag(host, F_HANDLE)) return;

		let fn;
		for (let C = host; typeof C === 'function' && C !== Instance; C = getPrototypeOf(C)) {
			const d = $ownDesc(C, key);
			if (d !== undefined && typeof d.value === 'function') {
				fn = d.value;
				break;
			}
		}

		if (fn === undefined) {

			let any = false;
			for (let C = host; !any && typeof C === 'function' && C !== Instance; C = getPrototypeOf(C)) {
				any = getOwnPropertyNames(C).some(n => n.charCodeAt(0) === 64 && n.charCodeAt(1) === 64);
			}
			if (!any) WKS_NONE.add(host);
			return;
		}
		if (WKS_TOLD.has(key)) return;

		WKS_TOLD.add(key);
		try {
			lifeOne(host, fn, key, [a, b]);
		} finally {
			WKS_TOLD.delete(key);
		}
		return;
	}

	if (!WKS_HEARD.has(key) && $ownDesc(host, key) === undefined) return;
	if (lifeFire === null || WKS_TOLD.has(key) || !MINTED.has(host)) return;

	WKS_TOLD.add(key);
	try {
		lifeFire(host, key, a, b);
	} finally {
		WKS_TOLD.delete(key);
	}
}

const UNSCOPABLES = typeof GLOBAL.Element === 'function' ? GLOBAL.Element.prototype[Symbol.unscopables] : undefined;

function* registryEach(all) {
	if (all) for (let i = 0; i < all.length; ) yield all[i++];
}
function* matchAllOf(self, query) {
	const q = String(query ?? '').toLowerCase();
	if (typeof self === 'function') {
		const reg = self[ELEMENTS] || [];
		for (let i = 0; i < reg.length; i++) if (q && _low(reg[i]).includes(q)) yield { element: reg[i], index: i, input: query };
		return;
	}
	if (!q) return;
	const text = _txt(self), h = text.toLowerCase();
	for (let from = 0, at; (at = h.indexOf(q, from)) !== -1; from = at + q.length)
		yield { text: text.slice(at, at + q.length), index: at, input: text };
}

class WellKnownSymbols extends JSDOM {
	static { for (const s of this.PRIVATE_SYMBOLS) this[s] = Symbol(s); }

	static CHIMERA       = Symbol.for('Chimera');
	static INSTANCE      = Symbol.for('Instance');
	static EFFECTS       = Symbol.for('Instance.effects');
	static DISPOSE       = Symbol.for('Instance.dispose');
	static ASYNC_DISPOSE = Symbol.for('Instance.dispose.async');
	static DETACH_TOKEN  = Symbol.for('Instance.detach');
	static PENDING       = Symbol.for('??');
	static BLANK         = Symbol.for('..');
	static POISONED      = Symbol.for('!!');
	static EVT_TYPE      = Symbol.for('Instance.event.type');
	static EVT_HANDLE    = Symbol.for('Instance.event.handle');
	static LC_DETACHED   = Symbol('Instance:lc.detached');

	static {
		if (!$ownDesc(Symbol, 'new')) defineProperty(Symbol, 'new', { get: () => WellKnownSymbols.INSTANCE, configurable: true });
		for (const name of this.SYMBOLS) {
			const store  = new WeakMap(), sym = (this[name] = Symbol(`Instance:${name.toLowerCase()}`)), preset = this.BEHAVIORS[name];
			const desc   = preset
				? ø({ configurable: true, enumerable: false, value: preset(store).value, writable: false })
				: ø({ configurable: true, enumerable: false, get() { return store.get(this) ?? null; }, set(v) { store.set(this, v); } });
			defineProperty(this, sym, desc);
			defineProperty(this.prototype, sym, desc);
		}
		const lcDesc = {
			configurable: true, enumerable: false,
			get()  { return Instance.hasFlag(this, F_DETACHED); },
			set(v) { v ? Instance.setFlag(this, F_DETACHED) : Instance.clearFlag(this, F_DETACHED); }
		};
		defineProperty(this, this.LC_DETACHED, lcDesc);
		defineProperty(this.prototype, this.LC_DETACHED, lcDesc);
	}

	[Symbol.for('Instance')](gen)         { return instanceHook(this, gen); }
	[Symbol.for('Instance.effects')]()    { return effectDescriptors(this); }
	static held(fn)                       { _DEBUG.hold++; try { return fn(); } finally { _DEBUG.hold--; } }
	static pause()                        { _DEBUG.armed.add(this); return this; }
	static unpause()                      { _DEBUG.armed.delete(this); return this; }
	pause()                               { const c = ctlOf(this); if (c && !c.done) c.paused = true; return this; }
	get settled()                         { return !isSettling(this); }
	get settling()                        { return isSettling(this); }
	get paused()                          { const c = ctlOf(this); return !!c && c.paused && !c.done; }

	at(n) {
		const a = collOf(this);
		if (typeof this === 'function') return a === undefined ? undefined : a.at(n);
		if (a !== undefined) return a.at(n);
		let k = Math.trunc(Number(n)); if (k !== k) k = 0;
		return (k === 0 || k === -1) ? this : undefined;
	}

	[Symbol.asyncIterator]() {
		wksTell(this, '@@asyncIterator');
		if (typeof this !== 'function' || Instance.hasFlag(this, F_HANDLE)) return this[Symbol.for('Instance.stream')]();

		const all = [...(this[ELEMENTS] ?? [])];
		return (async function* () {
			for (const el of all) {
				await el;
				if (!Instance.hasFlag(el, F_RELEASED)) yield el;
			}
		})();
	}
	static *[Symbol.for('Instance.iterate')]() {}

	[Symbol.for('Instance.iterate')](face) {
		if (face === 'async') return this[Symbol.for('Instance.stream')]();
		const self = this;
		return (function* () { for (const k of objKeys(self)) yield [k, self[k]]; })();
	}
	async *[Symbol.for('Instance.stream')]() {
		const q = emitQueue(this);
		if (!q.closing) { q.closing = true; Promise.resolve(this).then(() => closeEmits(this), () => closeEmits(this)); }
		for (;;) {
			if (q.buf.length) { yield q.buf.shift(); continue; }
			if (q.done) return;
			const r = await new Promise(res => q.waiters.push(res));
			if (r.done) return;
			yield r.value;
		}
	}

	next(inject) {
		const c = ctlOf(this);
		if (!c || c.done) return this;
		c.paused = true;
		if (!_toAwait(c)) return this;
		c.parked = false; c.pending = null; c.send = inject;
		_toAwait(c); return this;
	}
	step(inject) {
		const c = ctlOf(this);
		if (!c || c.done) return { done: true, value: undefined };
		c.paused = true; c.seq++;
		const send = c.first ? c.superInput : inject;
		c.first = false; c.parked = false;
		try { var r = c.it.next(send); }
		catch (e) { c.done = true; c.wake?.(); closeEmits(this); throw e; }
		if (r.done) { c.done = true; c.wake?.(); closeEmits(this); } else c.at = null;
		return r;
	}
	throw(err) {
		const c = ctlOf(this);
		if (!c || c.done) throw err;
		c.paused = true; c.seq++;
		if (!c.parked) _toAwait(c);
		c.parked = false; c.first = false;
		try { var r = c.it.throw(err); }
		catch (e) {
			c.done = false; c.err = e; c.paused = false;
			if (c.wake) { const w = c.wake; c.wake = null; w(); }
			throw e;
		}
		if (r.done) { c.done = true; c.wake?.(); closeEmits(this); }
		return this;
	}
	return(value) {
		const c = ctlOf(this);
		if (!c || c.done) return this;
		c.seq++;
		try { c.it.return(value); }
		finally { c.done = true; c.parked = false; c.wake?.(); c.finish?.(); }
		return this;
	}
	resume() {
		const c = ctlOf(this);
		if (!c) return Promise.resolve(this);
		c.paused = false;
		if (c.wake) { const w = c.wake; c.wake = null; w(); }
		return (c.settled || Promise.resolve()).then(() => this, () => this);
	}

	static [Symbol.hasInstance](value) {
		const self = this;
		const object = value !== null && (typeof value === 'object' || typeof value === 'function');
		if (self === Signal || Signal.isPrototypeOf(self)) {
			/* a reactive class's instance is the proxy super() returned (C-SIGNALPROXY): the brand sits on its handle */
			const h = object && !Instance.hasFlag(value, F_HANDLE) ? kernelHost(value) : value;
			return object && Instance.hasFlag(h, F_HANDLE) && (self === Signal || Function.prototype[Symbol.hasInstance].call(self, h));
		}

		let is = false;
		if (object && !Instance.hasFlag(value, F_HANDLE)) {
			const isSub = ctor => {
				for (let cur = ctor; cur && cur !== Function.prototype; cur = getPrototypeOf(cur))
					if (cur === self || (self === Instance && REGISTRY[cur.name] === cur)) return true;
				return false;
			};
			if (typeof value === 'function') is = isSub(value);
			else {

				const ctor = MINTED.get(value) || value[WellKnownSymbols.LEAF] || value[WellKnownSymbols.METADATA]?.constructor || eventClassOf(value);
				if (typeof ctor === 'function') is = isSub(ctor);
				else { try { is = Function.prototype[Symbol.hasInstance].call(self, value); } catch (_) { is = false; } }
				if (!is && _ENGINE.on && value.nodeType === 1) { try { const _tc = _TAG_CLASS.get(value.localName); is = _tc !== undefined && isSub(_tc); } catch (_) {} }
			}
		}
		wksTell(self, '@@hasInstance', value, is);
		return is;
	}
	[Symbol.hasInstance](value) { return WellKnownSymbols[Symbol.hasInstance].call(this, value); }

	get [Symbol.toStringTag]() {
		if (Instance.hasFlag(this, F_HANDLE)) return 'Signal';
		wksTell(this, '@@toStringTag');
		if (typeof this === 'function') return (this.id ?? 'Anonymous') + ' Class';
		const md = this[WellKnownSymbols.METADATA];
		return md ? (md.constructor?.id ?? md.constructor?.name ?? this.tagName?.toLowerCase() ?? '') : (this.tagName?.toLowerCase() ?? '');
	}

	get [Symbol.isConcatSpreadable]() { wksTell(this, '@@isConcatSpreadable'); return true; }
	get [Symbol.unscopables]()        { wksTell(this, '@@unscopables'); return UNSCOPABLES; }
	[Symbol.for('Instance.dispose')](unmint)       { return typeof this === 'function' && !Instance.hasFlag(this, F_HANDLE) ? Instance[DISPOSE].call(this, unmint) : this.dispose(); }
	[Symbol.for('Instance.dispose.async')](unmint) { return typeof this === 'function' && !Instance.hasFlag(this, F_HANDLE) ? Instance[ASYNC_DISPOSE].call(this, unmint) : Instance.disposeAsync(this); }
	[Symbol.dispose ?? Symbol.for('Instance.dispose.shim')]()           { wksTell(this, '@@dispose'); return this[DISPOSE](); }
	[Symbol.asyncDispose ?? Symbol.for('Instance.asyncDispose.shim')]() { wksTell(this, '@@asyncDispose'); return this[ASYNC_DISPOSE](); }

	[Symbol.toPrimitive](hint) {
		if (Instance.hasFlag(this, F_HANDLE)) {
			const v = unpend((hint === 'default') ? this.peek() : this.get());
			/* an object converts as it would on its own (C-VALUES): 'x' + h over [1, 2, 3] is 'x1,2,3', a Date its string */
			if (isKeyable(v) && hint !== 'number') return typeof v[Symbol.toPrimitive] === 'function' ? v[Symbol.toPrimitive](hint) : String(v);
			return hint === 'number' ? (typeof v === 'number' ? v : (Number(v) || 0)) : hint === 'string' ? (v != null ? String(v) : '') : (v ?? null);
		}
		wksTell(this, '@@toPrimitive', hint);
		if (typeof this === 'function')
			return hint === 'string' ? (this.id ?? this.name ?? 'anonymous') : hint === 'number' ? (this[ELEMENTS]?.length ?? 0) : this;
		if (hint === 'string') {
			const md = this[METADATA];
			return md ? (md.constructor?.id ?? md.constructor?.name ?? this.tagName?.toLowerCase() ?? '') : (this.tagName?.toLowerCase() ?? '');
		}
		return hint === 'number' ? (this[ELEMENTS] ? this[ELEMENTS].indexOf(this) : 0) : this;
	}

	get flags()  { return 'gi'; }
	get global() { return true; }

	[Symbol.search](query) {
		wksTell(this, '@@search', query);
		const q = String(query ?? '').toLowerCase();
		return typeof this === 'function' ? (q ? (this[ELEMENTS] || []).findIndex(el => _low(el).includes(q)) : -1) : (q ? _low(this).indexOf(q) : -1);
	}
	[Symbol.match](query) {
		wksTell(this, '@@match', query);
		const q = String(query ?? '').toLowerCase();
		if (typeof this === 'function') {
			const out = q ? (this[ELEMENTS] || []).filter(el => _low(el).includes(q)) : [];
			return Instance.from ? Instance.from(out) : out;
		}
		return (q && _low(this).includes(q)) ? this : null;
	}
	[Symbol.matchAll](query) { wksTell(this, '@@matchAll', query); return matchAllOf(this, query); }
	[Symbol.replace](query, replacement) {
		wksTell(this, '@@replace', query, replacement);
		const q = String(query ?? ''), ql = q.toLowerCase();
		const swap = el => {
			const text = _txt(el); if (!q || !text) return;
			const low = text.toLowerCase(); let res = '', from = 0, at;
			while ((at = low.indexOf(ql, from)) !== -1) {
				const seg = text.slice(at, at + q.length);
				res += text.slice(from, at) + (typeof replacement === 'function' ? replacement(seg, el) : String(replacement));
				from = at + q.length;
			}
			if (from > 0) { try { el.textContent = res + text.slice(from); } catch (e) {} }
		};
		if (typeof this === 'function') {
			const reg = this[ELEMENTS] || [], hit = [];
			for (let i = 0; i < reg.length; i++) if (ql && _low(reg[i]).includes(ql)) { hit.push(reg[i]); swap(reg[i]); }
			return Instance.from ? Instance.from(hit) : hit;
		}
		swap(this); return this;
	}
	[Symbol.split](query) {
		wksTell(this, '@@split', query);
		const q = String(query ?? '').toLowerCase();
		if (typeof this === 'function') {
			const reg = this[ELEMENTS] || [], hit = [], miss = [];
			for (let i = 0; i < reg.length; i++) (q && _low(reg[i]).includes(q) ? hit : miss).push(reg[i]);
			return Instance.from ? [Instance.from(hit), Instance.from(miss)] : [hit, miss];
		}
		const text = _txt(this); if (!q) return [text];
		const at = text.toLowerCase().indexOf(q);
		return at === -1 ? [text] : [text.slice(0, at), text.slice(at + q.length)];
	}
	[Symbol.iterator]() {
		if (Instance.hasFlag(this, F_HANDLE)) { const v = unpend(this.get()); return (v != null && typeof v[Symbol.iterator] === 'function') ? v[Symbol.iterator]() : [][Symbol.iterator](); }   /* doc:C-VALUES — a handle iterates its value; nothing, where the value has no iterator */
		wksTell(this, '@@iterator'); return typeof this === 'function' ? registryEach(this[ELEMENTS]) : listOf(this)[Symbol.iterator]();
	}
}

const {
	CHIMERA, REACTIVE_STORE, LAYER, PACE, DEEP_PROXIES, QUORUM, CASCADE, DICTIONARY,
	MARK, ENGINE, PROXY_REF, CALL, GEN_CTX, AWAITING, PTR, GEN, VETO,
	INSTANCE, EFFECTS, DISPOSE, ASYNC_DISPOSE, DETACH_TOKEN,
	PENDING, BLANK, POISONED, EVT_TYPE, EVT_HANDLE, FREEZE_PROBE,
	ELEMENTS, METADATA, PROXIES, LEAF, LC_DETACHED
} = WellKnownSymbols;

class Lexeme extends String {
	static #TYPESETS = JSDOM.TYPESETS;
	static #DICTIONS = JSDOM.DICTIONS;
	constructor(text, convention = 'pascalite', id, alreadyTransformed) {
		super(text);
		convention = Lexeme.#TYPESETS.has(convention) ? convention : 'pascalite';
		defineProperty(this, 'id',         { value: id ?? text.toUpperCase(), enumerable: true });
		defineProperty(this, 'original',   { value: text, enumerable: true });
		defineProperty(this, 'convention', { value: convention, enumerable: true });
		return alreadyTransformed || convention === 'none' ? this : this[convention]();
	}
	#lookup(convention, fallback) {
		const d = Lexeme.#DICTIONS?.[convention], k = this.toLowerCase();
		return this.#derive((d && hasOwn(d, k) ? d[k] : void 0) ?? String(fallback));
	}
	#derive(value)        { return new Lexeme(String(value), this.convention, this.id, true); }
	alias(convention)     { return new Lexeme(this.original, convention, this.id); }
	suffixize(regex, str) { return regex.test(this) ? this.#derive(this + str) : this; }
	prefix(str)           { return str ? this.#derive(str + this) : this; }
	initial()             { return this.length ? this.#derive(this[0].toUpperCase() + this.slice(1).toLowerCase()) : this; }
	pascalite()           { return this.#lookup('Pascalite', this.initial()); }
	uppercase()           { return this.#derive(super.toUpperCase()); }
	pascal()              { return this.#lookup('Pascal', this.pascalite()); }
	jquery()              { return this.#derive('$' + this.initial()); }
	none()                { return this; }
}

const ROOT_MOUNT = 121, Z = 128, U = 'undefined';
const [R, E, A, C, T]       = [3 ** 4, 3 ** 3, 3 ** 2, 3 ** 1, 3 ** 0];
const SIZES                 = { L1, L2, L3, L4, L5 };
const PENDING_START         = 1024;
const resolveSize           = x => (typeof x === 'number' && x > 0 ? (x | 0) : (SIZES[x] ?? SIZES.L3));

const [EDGE_TARGET, EDGE_NEXT, EDGE_SHIFT, EDGE_PREV_SUB, EDGE_PAIR, EDGE_STRIDE] = [0, 1, 2, 2, 3, 4];
const [TREE_PARENT, TREE_CHILD, TREE_SIB]              = [0, 1, 2];
const EDGE_DIRTY_FLAG      = 0x80000000;
const EDGE_TARGET_MASK     = 0x7FFFFFFF;
const ID_MULTIPLIER_BIGINT = BigInt(L_MAX);

const EAGER_HI      = -41, EAGER_LO = -67;
const TRIT_STORE    = encode(+1,  0,  0,  0,  0);
const TRIT_STATE    = encode(+1,  0,  0,  0, -1);
const TRIT_COMPUTED = encode(-1, -1, +1, -0, -1);
const TRIT_EFFECT   = encode(-1,  1, -1, -0, -1);
const LOCK_DELTA    = R, DIRTY_DELTA = R * 2, SETTLE_DELTA = E * 2;

const [LUT_R, LUT_E, LUT_A, LUT_C, LUT_T] = ψ(Int8Array, 256, 256, 256, 256, 256);
void (rnd => {
	for (let i = ROOT_MOUNT; i >= -ROOT_MOUNT; i--) {
		const r = rnd(i / R), e = rnd((i - R * r) / E), a = rnd((i - R * r - E * e) / A), c = rnd((i - R * r - E * e - A * a) / C);
		LUT_R[i + Z] = r; LUT_E[i + Z] = e; LUT_A[i + Z] = a; LUT_C[i + Z] = c; LUT_T[i + Z] = i - R * r - E * e - A * a - C * c;
	}
})(Math.round);

function r_axis(v, r) { return typeof r === U ? LUT_R[v + Z] : encode(r, LUT_E[v + Z], LUT_A[v + Z], LUT_C[v + Z], LUT_T[v + Z]); }
function e_axis(v, e) { return typeof e === U ? LUT_E[v + Z] : encode(LUT_R[v + Z], e, LUT_A[v + Z], LUT_C[v + Z], LUT_T[v + Z]); }
function a_axis(v, a) { return typeof a === U ? LUT_A[v + Z] : encode(LUT_R[v + Z], LUT_E[v + Z], a, LUT_C[v + Z], LUT_T[v + Z]); }
function c_axis(v, c) { return typeof c === U ? LUT_C[v + Z] : encode(LUT_R[v + Z], LUT_E[v + Z], LUT_A[v + Z], c, LUT_T[v + Z]); }
function t_axis(v, t) { return typeof t === U ? LUT_T[v + Z] : encode(LUT_R[v + Z], LUT_E[v + Z], LUT_A[v + Z], LUT_C[v + Z], t); }
function s_axis(v, s) { return typeof s === U ? LUT_S[v + Z] : encode(LUT_R[v + Z], LUT_E[v + Z], LUT_A[v + Z], LUT_C[v+ Z], LUT_T[v + Z], LUT_S[v+ Z]); }

const STALE_CAPTURE = "[Chimera] the C axis is named cursor (deep · atomic · shallow); 'capture' is the compiler's and the DOM's word";
const POLE = {
	R: { FRESH: 1, STASIS: 0, FROZEN: 0, STALE: -1 },
	E: { PUSH: 1, DETACHED: 0, PULL: -1 },
	A: { UNION: 1, PHANTOM: 0, CONSENSUS: -1, ANY: 1, AS: 0, ALL: -1 },
	C: { DEEP: 1, ATOMIC: 0, SHALLOW: -1 },
	T: { VOLATILE: 1, UNTRACKED: 0, SEMANTIC: -1 },
	S: { LATCHED: 1, STREAM: 0, PULSE: -1 },
};

const _DESC_KEYS = new Set(['scope', 'key', 'value', 'get', 'set', 'options']);
const DOOR_KEYS  = new Set(['Σ', 'ΣΣ', 'Φ', 'ΦΦ', '$', '$$', 'Δ', 'ΔΔ', 'ψ']);   /* `ø` retired 30 Nov 2026 (C-VOCABULARY) */
const RESERVED   = new Set(['Σ', 'ΣΣ', '$', '$$', 'Φ', 'Δ', 'ΔΔ', 'ψ', 'get', 'set', 'delete', 'clear']);
const TEXT_SYNC  = `%c[Chimera V${CHIMERA_VERSION}] Trit Arena Active (Sync).`;

const noStore      = n => { throw new TypeError(`Signal.Store does not support ${n}()`); };
const isClass      = x => typeof x === 'function' && /^class[\s+{]/.test(Function.prototype.toString.call(x));
const isScope      = x => x === null || isClass(x) || (typeof x === 'object' && x !== null && x[REACTIVE_STORE]);
const isKeyable    = v => v !== null && (typeof v === 'object' || typeof v === 'function');
const isDescriptor = a => a !== null && typeof a === 'object' && !Array.isArray(a) && objKeys(a).length > 0 && objKeys(a).every(k => _DESC_KEYS.has(k));

const EXOTIC_TAGS = new Set(['[object Map]', '[object Set]', '[object WeakMap]', '[object WeakSet]', '[object Date]', '[object RegExp]', '[object Promise]', '[object DataView]', '[object ArrayBuffer]', '[object SharedArrayBuffer]', '[object Error]']);
const _ots = Object.prototype.toString;
function isExoticOpaque(o) {
	const p = getPrototypeOf(o);
	return p !== Object.prototype && p !== Array.prototype && p !== null && ((typeof o.nodeType === 'number' && typeof o.nodeName === 'string') || ArrayBuffer.isView(o) || EXOTIC_TAGS.has(_ots.call(o)));
}
function isOpaqueValue(o) {
	if (isExoticOpaque(o)) return true;
	const pr = getPrototypeOf(o);
	return pr !== Object.prototype && pr !== null && !Array.isArray(o);
}

class CachedThrow { constructor(e) { this.e = e; } }
class HeldArg     { constructor(o) { this.ref = new WeakRef(o); } }

const SIGIL_REF = JSDOM.SIGIL_REF, RUN_META = {}, CANON_SPELLING = {};
for (const run of objKeys(SIGIL_REF)) {
	const def = SIGIL_REF[run], d = typeof def === 'string' ? SIGIL_REF[def] : def;
	const depth = d.C === 'deep' ? Infinity : d.C === 'shallow' ? 1 : 0, type = d.A;
	RUN_META[run] = Object.freeze({ type, depth });
	if (typeof def !== 'string' && CANON_SPELLING[type + ':' + depth] === undefined) CANON_SPELLING[type + ':' + depth] = run;
}
const SIGIL_CHARS    = new Set(objKeys(SIGIL_REF).map(k => k[0]));
const _escapedChars  = [...SIGIL_CHARS].map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('');
const SIGIL_STRIP_RE = new RegExp(`^[${_escapedChars}]+`);
const PREFIX_RE      = new RegExp(`^([${_escapedChars}]{1,3})(.*)$`);
const SUFFIX_RE      = new RegExp(`^(.*?)([${_escapedChars}]{1,3})$`);
const SIGILS         = SIGIL_REF;

function sigilMeta(sigil) {
	if (typeof sigil !== 'string' || sigil.length === 0) return null;
	if (new Set(sigil).size > 1) throw new TypeError(`Mixed sigils: "${sigil}"`);
	return RUN_META[sigil] ?? RUN_META[sigil.slice(0, 2)] ?? RUN_META[sigil[0]] ?? null;
}
function canonOf({ type, depth }) {
	return CANON_SPELLING[type + ':' + depth] ?? (depth === 0 ? (type === 'consensus' ? '$$' : '$') : type === 'union' ? (depth === Infinity ? 'ΔΔ' : 'Δ') : (depth === Infinity ? 'ΣΣ' : 'Σ'));
}
function poleOf(meta) {
	return { affect: meta.type === 'union' ? 'union' : 'consensus', cursor: meta.depth > 1 ? 'deep' : meta.depth === 1 ? 'shallow' : 'atomic' };
}
function sigilOf(run) {
	try { var meta = sigilMeta(run); } catch (e) { return null; }
	if (!meta) return null;
	const pole = poleOf(meta);
	return { sigil: canonOf(meta), affect: pole.affect, cursor: pole.cursor, type: meta.type, depth: meta.depth };
}
function parse(key) {
	if (typeof key !== 'string') return null;
	const pm = PREFIX_RE.exec(key), sm = SUFFIX_RE.exec(key);
	const prefix = pm ? { sigil: pm[1], name: pm[2] } : null;
	const suffix = sm ? { sigil: sm[2], name: sm[1] } : null;
	if ((prefix && !prefix.name) || (suffix && !suffix.name)) return null;
	if (prefix && suffix) throw new TypeError(`Double-sided sigils are banned: key "${key}" carries both a prefix and a suffix run.`);
	if (!prefix && !suffix) return null;
	const { sigil, name } = prefix || suffix, mode = prefix ? 'prefix' : 'suffix';
	if (new Set(sigil).size > 1) throw new TypeError(`Key "${key}" has mixed sigils. All consecutive sigils must be identical.`);
	const meta = sigilMeta(sigil);
	if (!meta) return null;
	const sig = canonOf(meta), pole = poleOf(meta);
	return { key, mode, name, sigil, depth: meta.depth, type: meta.type, affect: pole.affect, cursor: pole.cursor, canonKey: mode === 'prefix' ? sig + name : name + sig };
}
function canonKey(key) { const m = parse(key); return m ? m.canonKey : key; }
/* A PLAIN NAME ON A REACTIVE CLASS (C-SIGNALPROXY, ruled 2 Dec 2026: "Extends Signal returns a Proxy from super() by
 * default" — and, values being sigil-less, a plain field on it is state as on an element). The meta a plain key carries
 * through the root proxy's traps: `$name`'s discipline — atomic, union, no depth — under the bare name as the stored
 * key, so `c.n` and `c.$.n` are one node. The kernel's own names (RESERVED, the handle's API on Instance.prototype) and
 * a method on the class stay what they are: a plain key is state only once it is in the dictionary, which a class
 * field's definition or a write puts it in. */
let _armingRuns = 0;   /* > 0 while a reactive class's own effects take their first run in super() (C-SIGNALPROXY) */
const plainMeta = key => ({ key, mode: 'prefix', name: key, sigil: '', depth: 0, type: 'union', affect: 'union', cursor: 'atomic', canonKey: key });
const hasSetterAbove = (t, k) => { for (let o = t; o !== null && o !== Instance.prototype; o = getPrototypeOf(o)) { const d = $ownDesc(o, k); if (d) return typeof d.set === 'function'; } return false; };
const plainKeyOf = (traps, k) => typeof k === 'string' && k.length !== 0 && !RESERVED.has(k) && !(k in Instance.prototype) && k !== 'constructor' && parse(k) === null;
function canonSigil(p) { const m = sigilMeta(p); return m ? canonOf(m) : p; }

function assertDisciplines(obj) {
	const seen = new Map();
	for (const k of objKeys(obj)) {
		const m = parse(k), bare = m ? m.name : k, mode = m ? m.mode : 'prefix';
		const disc = m ? `${m.type}:${m.depth}` : 'inherit', g = bare + '\u0000' + mode, prev = seen.get(g);
		if (prev && prev.disc !== disc) throw new TypeError(`Conflicting disciplines for "${bare}": "${prev.k}" vs "${k}" at the same level.`);
		seen.set(g, { k, disc });
	}
}

const [TRIADS, _deepCache, _storeNested, _RESULT_PROXIES] = Array.from({ length: 4 }, () => new WeakMap());
const _proxySet = new WeakSet();
const [_accessorSet, _nodeHome, _recipes, _composers, _parkedBy, _parkedHandles, _targets] = Array.from({ length: 7 }, () => new Map());

const PARKED_SLOT   = Object.freeze({ parked: true });
const PARKED_STACK  = Object.freeze([]);
const NO_OPERANDS   = Object.freeze([]);
const ZEROES        = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const RUN_SLOTS_CAP = 4096;
const _runSlots     = new Int32Array(RUN_SLOTS_CAP);
let _runSlotsN = 0, _runSlotsFull = false, _runDepth = 0;

const BY_CLASS_CAP = 1024;
const CLASS_IDS = new WeakMap(), _classRefs = [undefined];
function classId(K) {
	let id = CLASS_IDS.get(K);
	if (id !== undefined) return id;
	id = _classRefs.length;
	CLASS_IDS.set(K, id); _classRefs.push(new WeakRef(K));
	if (id >= _runsBy.length) { const bigger = new Uint32Array(_runsBy.length * 2); bigger.set(_runsBy); _runsBy = bigger; }
	return id;
}

let MAX_NODES, MAX_EDGES, EDGE_MAX_STRIDE, _growAt = 0;
let _edgePtr, _nodePtr, _globalUUID, _traceEpoch, _activePtr, _activeGen = 0n;
let _pendingHead, _pendingTail, _batchDepth, _rootPtr, _liveNodes, _freeNodeHead, _freeEdgeHead;
let _isFlushing, _isPaused, _isBooted;
let _parkedHosts = 0, _unparkHook = null, _collectedHook = null, _arenaSerial = 0, _ownElements = false, _inCascade = false;

const _cleanups = [], _cleanupClass = new Map();
let _cleanupRoot = 0, _cleanupAsync = false, _cleanupReaping = false, _cleanupsBusy = false, _teardownDepth = 0;

let _trits, _parkedTrit, _runCount, _depsCount, _readyCount, _slotFlags, _layer,
	_edgeEpoch, _nodeTree, _nodeGen, _owner, _predicates,
	_temporalEntropy, _firedAt, _bornAt, _fires,
	_speed,
	_waveRuns = 0, _waveEdges = 0, _waveWrites = 0, _creditsWave = 0,
	_weightRuns = 1, _weightEdges = 1, _weightWrites = 1,
	_classOf,
	_crediting = 0,
	_tier,
	_runsBy = new Uint32Array(64), _byTouched = new Int32Array(BY_CLASS_CAP), _byTouchedN = 0, _byTouchedFull = false,
	_wave = 0, _inWave = 0, _pulsed = [], _pulsedN = 0, _readerHooks = new Map(), _unread = [], _unreadN = 0, _cleaning = 0, _untracking = 0,
	_ticks16 = 0, _speed16 = 16, _speedLog = [],
	_sweepDepth = 0, _sweepTold = false,
	_sigHead, _headDep, _pendingQueue, _pendingGens, _pausedGens = [],
	_edges, _values, _ctx, _handles;

const _reaper = typeof FinalizationRegistry === 'function' ? new FinalizationRegistry(held => {
	if (held.arena !== _arenaSerial) return;
	_cleanupReaping = true;
	try {
		if (held.variant !== undefined) {
			const ref = held.variant, ptr = Number(ref % ID_MULTIPLIER_BIGINT), gen = ref / ID_MULTIPLIER_BIGINT;
			if (ptr > 0 && ptr < MAX_NODES && _nodeGen[ptr] === gen && _trits[ptr] !== 0) tagForDisposal(ptr);
		} else {
			if (held.event !== true && _parkedHosts > 0) _parkedHosts--;
			for (const ref of held.refs) {
				const ptr = Number(ref % ID_MULTIPLIER_BIGINT), gen = ref / ID_MULTIPLIER_BIGINT;
				if (ptr > 0 && ptr < MAX_NODES && _nodeGen[ptr] === gen && _trits[ptr] !== 0) tagForDisposal(ptr);
			}
		}
	} finally { _cleanupReaping = false; }
	cleanupAtRest();
	if (held.variant === undefined && _collectedHook !== null && held.farewell !== undefined) {
		try { _collectedHook(held.farewell, held.leftAt, held.id); } catch (e) {}
		cleanupAtRest();
	}
}) : null;

function refOf(ptr)          { return _nodeGen[ptr] * ID_MULTIPLIER_BIGINT + BigInt(ptr); }
function isLive(ptr, gen)    { return _nodeGen[ptr] === gen && _trits[ptr] !== 0; }
function isFrozen(ptr)       { return (r_axis(_trits[ptr]) === 0) && (_trits[ptr] !== 0); }
function isRunnable(ptr)     { return typeof _values[ptr] === 'function' && (e_axis(_trits[ptr]) !== 0 || _parkedTrit[ptr] !== 0); }

function restoreActive(p, g) {
	_activePtr = (p === 0 || (_nodeGen[p] === g && _trits[p] !== 0)) ? p : 0; _activeGen = g;
	if (p === 0 && _untracking === 0 && _cleaning === 0) { if (_unreadN !== 0) settleUnread(); if (_cleanups.length !== 0) cleanupAtRest(); }
}

function resetFuse() {
	if (_runSlotsFull) _runCount.fill(0);
	else for (let i = 0; i < _runSlotsN; i++) _runCount[_runSlots[i]] = 0;
	_runSlotsN = 0; _runSlotsFull = false;
}

function init(size = L3) {
	if (!(size > 0) || size > L_MAX)
		throw new RangeError(`[Chimera ${CHIMERA_VERSION}] arena size ${size} exceeds the ref layout (max ${L_MAX} slots per shard)`);
	const N = (MAX_NODES = size), E = (MAX_EDGES = size * 4);
	EDGE_MAX_STRIDE = E * EDGE_STRIDE;

	[_trits, _parkedTrit] = ψ(Int8Array, N, N);
	[_runCount, _depsCount, _readyCount, _slotFlags] = ψ(Uint16Array, N, N, N, N);
	_runSlotsN = 0; _runSlotsFull = false;
	[_nodeTree] = ψ(Uint32Array, N * 3);

	if (_handles !== undefined) {
		for (const h of _handles) if (h !== undefined) Instance.mark(h);
		for (const wr of _parkedHandles.values()) { const h = wr.deref(); if (h !== undefined) Instance.mark(h); }
		for (const wr of _parkedBy.values()) { const h = wr.deref(); if (h !== undefined) Instance.mark(h); }
		for (const wr of _targets.values()) { const h = wr.deref(); if (h !== undefined) Instance.mark(h); }
	}
	_nodeHome.clear(); _recipes.clear(); _accessorSet.clear();
	_cleanupClass.clear(); _cleanups.length = 0;
	_activePtr = 0; _activeGen = 0n; _pausedGens.length = 0;
	[_sigHead, _headDep, _edges] = ψ(Int32Array, N, N, EDGE_MAX_STRIDE);
	[_nodeGen]  = ψ(BigUint64Array, N);
	[_edgeEpoch] = ψ(Uint32Array, E + 1);
	[_temporalEntropy] = ψ(Int8Array, N); [_firedAt, _bornAt, _fires] = ψ(Uint32Array, N, N, N); [_speed] = ψ(Uint8Array, N);
	[_classOf] = ψ(Uint32Array, N); _runsBy.fill(0); _byTouchedN = 0; _byTouchedFull = false;
	[_tier] = ψ(Uint8Array, N);
	_wave = 0; _inWave = 0; _pulsedN = 0; _readerHooks.clear(); _doorOwned.clear();
	_ticks16 = 0; _speed16 = 16; _speedLog = [{ wave: 0, ticks16: 0, speed16: 16 }];
	_waveRuns = _waveEdges = _waveWrites = 0; _creditsWave = 0;
	[_values, _ctx, _owner, _predicates, _handles] = ψ(Array, N, N, N, N, N);
	_pendingQueue = new Int32Array(PENDING_START); _pendingGens = new BigUint64Array(PENDING_START);
	_layer = new Uint8Array(N);
	_parkedHosts = 0; _parkedBy.clear(); _parkedHandles.clear(); _targets.clear(); _arenaSerial++;

	_growAt  = Math.floor(N * 0.9);
	_edgePtr = EDGE_STRIDE;
	_nodePtr = 1;
	if (_globalUUID === undefined) _globalUUID = 0n;
	_traceEpoch = 0n;
	[_activePtr, _pendingHead, _pendingTail, _batchDepth, _rootPtr, _liveNodes, _freeNodeHead, _freeEdgeHead, _isFlushing, _isPaused] = ZEROES;
	_values.fill(void 0); _ctx.fill(null); _isBooted = true;
}

function grow() {
	if (!_isBooted) return false;
	const size = MAX_NODES * 2;
	if (size > L_MAX) return false;
	const N0 = MAX_NODES, N = (MAX_NODES = size), E = (MAX_EDGES = size * 4);
	EDGE_MAX_STRIDE = E * EDGE_STRIDE;
	const up = (old, Ctor, n) => { const a = new Ctor(n); a.set(old); return a; };
	_trits = up(_trits, Int8Array, N); _parkedTrit = up(_parkedTrit, Int8Array, N);
	_runCount = up(_runCount, Uint16Array, N); _depsCount = up(_depsCount, Uint16Array, N); _readyCount = up(_readyCount, Uint16Array, N); _slotFlags = up(_slotFlags, Uint16Array, N);
	_nodeTree = up(_nodeTree, Uint32Array, N * 3);
	_sigHead = up(_sigHead, Int32Array, N); _headDep = up(_headDep, Int32Array, N); _edges = up(_edges, Int32Array, EDGE_MAX_STRIDE);
	_nodeGen = up(_nodeGen, BigUint64Array, N); _edgeEpoch = up(_edgeEpoch, Uint32Array, E + 1);
	_temporalEntropy = up(_temporalEntropy, Int8Array, N); _firedAt = up(_firedAt, Uint32Array, N); _bornAt = up(_bornAt, Uint32Array, N); _fires = up(_fires, Uint32Array, N); _speed = up(_speed, Uint8Array, N);
	_classOf = up(_classOf, Uint32Array, N);
	_tier = up(_tier, Uint8Array, N);
	_layer = up(_layer, Uint8Array, N);
	_values.length = _ctx.length = _owner.length = _predicates.length = _handles.length = N;
	for (let i = N0; i < N; i++) _ctx[i] = null;
	_growAt = Math.floor(N * 0.9);
	return true;
}

function allocNode() {
	if (!_isBooted) init(L3);
	for (var ptr;;) {
		if (_freeNodeHead !== 0) { ptr = _freeNodeHead; _freeNodeHead = _headDep[ptr]; break; }
		if (_nodePtr < MAX_NODES) { ptr = _nodePtr++; break; }
		if (grow()) continue;
		throw new Error(`[Chimera ${CHIMERA_VERSION}] arena OOM: ${MAX_NODES} slots, the ceiling of the ref layout, and ${_liveNodes} live`);
	}
	_nodeGen[ptr] = ++_globalUUID;
	_headDep[ptr] = _sigHead[ptr] = 0;
	_nodeTree[(ptr * 3) + TREE_PARENT] = _nodeTree[(ptr * 3) + TREE_CHILD] = _nodeTree[(ptr * 3) + TREE_SIB] = 0;
	_layer[ptr] = _runCount[ptr] = _depsCount[ptr] = _readyCount[ptr] = _slotFlags[ptr] = 0;
	_temporalEntropy[ptr] = 1; _bornAt[ptr] = _wave; _firedAt[ptr] = _fires[ptr] = 0; _speed[ptr] = 0; _classOf[ptr] = _crediting; _tier[ptr] = 0;
	_values[ptr] = undefined; _ctx[ptr] = null;
	if (++_liveNodes >= _growAt) grow();
	return ptr;
}

function allocEdge() {
	for (var idx;;) {
		if (_freeEdgeHead !== 0) { idx = _freeEdgeHead; _freeEdgeHead = _edges[idx + EDGE_NEXT]; break; }
		if ((_edgePtr + EDGE_STRIDE) < EDGE_MAX_STRIDE) { idx = _edgePtr; _edgePtr += EDGE_STRIDE; break; }
		if (grow()) continue;
		throw new Error(`[Chimera ${CHIMERA_VERSION}] arena OOM: ${MAX_EDGES} edges exhausted`);
	}
	_edges[idx + EDGE_TARGET] = _edges[idx + EDGE_NEXT] = _edges[idx + EDGE_PREV_SUB] = _edges[idx + EDGE_PAIR] = 0;
	_edgeEpoch[idx >> EDGE_SHIFT] = 0;
	return idx;
}

function freeEdge(idx) { _edges[idx + EDGE_NEXT] = _freeEdgeHead; _freeEdgeHead = idx; }
function root() {
	if (_rootPtr === 0) { _rootPtr = allocNode(); _trits[_rootPtr] = ROOT_MOUNT; }
	return Signal(_rootPtr);
}

function _wire(trit, val, free, ctor, entropy) {
	const ptr = allocNode();
	_slotFlags[ptr] = S_DURABLE;
	if (free > 0) _temporalEntropy[ptr] = 0; else if (entropy === -1) _temporalEntropy[ptr] = -1;
	_trits[ptr] = trit; _values[ptr] = val;
	if (_activePtr !== 0) adopt(_activePtr, ptr);
	const h = Reflect.construct(Instance, [ptr, _nodeGen[ptr], undefined], ctor === undefined ? Signal : ctor);
	_handles[ptr] = h;
	markCleanup(ptr, ctor);
	if (trit >= EAGER_LO && trit <= EAGER_HI) runNode(ptr);
	return h;
}

function subscribe(consumer, source) {
	for (let dep = _headDep[consumer]; dep !== 0; dep = _edges[dep + EDGE_NEXT]) {
		if (_edges[dep + EDGE_TARGET] === source) return false;
	}
	const wasUnread = _sigHead[source] === 0;
	const subIdx = allocEdge();
	try { var depIdx = allocEdge(); } catch (e) { freeEdge(subIdx); throw e; }
	try {
		_edges[subIdx + EDGE_TARGET] = consumer; _edges[depIdx + EDGE_TARGET] = source;
		_edges[subIdx + EDGE_PAIR]   = depIdx;   _edges[depIdx + EDGE_PAIR]   = subIdx;
		const sHead = _sigHead[source];
		_edges[subIdx + EDGE_NEXT] = sHead; _edges[subIdx + EDGE_PREV_SUB] = 0;
		if (sHead !== 0) _edges[sHead + EDGE_PREV_SUB] = subIdx;
		_sigHead[source] = subIdx;
		_edges[depIdx + EDGE_NEXT] = _headDep[consumer]; _headDep[consumer] = depIdx;
		if (_trits[source] !== 0) _depsCount[consumer]++;
	} catch (e) { freeEdge(subIdx); freeEdge(depIdx); throw e; }
	if (wasUnread && _readerHooks.size !== 0) {
		if (_slotFlags[source] & S_UNREAD) _slotFlags[source] &= ~S_UNREAD;
		else { const hk = _readerHooks.get(source); if (hk !== undefined) hk.first(); }
	}
	return true;
}

function unlinkSub(subIdx, source) {
	const p = _edges[subIdx + EDGE_PREV_SUB], n = _edges[subIdx + EDGE_NEXT];
	if (p === 0) _sigHead[source] = n; else _edges[p + EDGE_NEXT] = n;
	if (n !== 0) _edges[n + EDGE_PREV_SUB] = p;
	if (p === 0 && n === 0 && _readerHooks.size !== 0 && _trits[source] !== 0 && _readerHooks.has(source)) {
		if (_cleaning !== 0) { if (!(_slotFlags[source] & S_UNREAD)) { _slotFlags[source] |= S_UNREAD; _unread[_unreadN++] = source; } }
		else _readerHooks.get(source).last();
	}
}

function readerHooks(ptr, first, last) { _readerHooks.set(ptr, { first, last }); }
function settleUnread() {
	const n = _unreadN; _unreadN = 0;
	for (let i = 0; i < n; i++) {
		const src = _unread[i];
		if (!(_slotFlags[src] & S_UNREAD)) continue;
		_slotFlags[src] &= ~S_UNREAD;
		if (_trits[src] !== 0 && _sigHead[src] === 0) { const hk = _readerHooks.get(src); if (hk !== undefined) hk.last(); }
	}
}

function unsubscribe(consumer, source) {
	let prev = 0;
	for (let dep = _headDep[consumer]; dep !== 0; prev = dep, dep = _edges[dep + EDGE_NEXT]) {
		if (_edges[dep + EDGE_TARGET] !== source) continue;
		if (prev === 0) _headDep[consumer] = _edges[dep + EDGE_NEXT];
		else _edges[prev + EDGE_NEXT] = _edges[dep + EDGE_NEXT];
		const sub = _edges[dep + EDGE_PAIR];
		unlinkSub(sub, source); freeEdge(sub); freeEdge(dep);
		if (_depsCount[consumer] > 0 && _trits[source] !== 0) _depsCount[consumer]--;
		return true;
	}
	return false;
}

function adopt(parent, child) {
	if (parent === 0 || child === 0 || parent === child) return;
	if (_classOf[child] === 0) _classOf[child] = _classOf[parent];
	if (_tier[child] === 0) _tier[child] = _tier[parent];
	unlinkSibling(child);
	_nodeTree[(child * 3) + TREE_PARENT] = parent;
	_nodeTree[(child * 3) + TREE_SIB]    = _nodeTree[(parent * 3) + TREE_CHILD];
	_nodeTree[(parent * 3) + TREE_CHILD] = child;
}

function unlinkSibling(child) {
	const parent = _nodeTree[(child * 3) + TREE_PARENT];
	if (parent === 0) return;
	let prev = 0, cur = _nodeTree[(parent * 3) + TREE_CHILD];
	while (cur !== 0 && cur !== child) { prev = cur; cur = _nodeTree[(cur * 3) + TREE_SIB]; }
	if (cur === child) {
		if (prev === 0) _nodeTree[(parent * 3) + TREE_CHILD] = _nodeTree[(child * 3) + TREE_SIB];
		else _nodeTree[(prev * 3) + TREE_SIB] = _nodeTree[(child * 3) + TREE_SIB];
	}
	_nodeTree[(child * 3) + TREE_PARENT] = _nodeTree[(child * 3) + TREE_SIB] = 0;
}

function walkSubscribers(p, fn) {
	const tp = _nodeTree[(p * 3) + TREE_PARENT];
	for (let sub = _sigHead[p]; sub !== 0;) {
		const raw = _edges[sub + EDGE_TARGET], consumer = raw & EDGE_TARGET_MASK, nextSub = _edges[sub + EDGE_NEXT];
		if (consumer !== 0 && consumer !== tp && _trits[consumer] !== 0 && !isFrozen(consumer)) fn(consumer, raw, sub);
		sub = nextSub;
	}
}

function dirtyConsumer(consumer, cv) {
	const nv = (_trits[consumer] = cv - DIRTY_DELTA);
	if (e_axis(nv) === 1) {
		if (_pendingTail === _pendingQueue.length) growPending();
		_pendingGens[_pendingTail] = _nodeGen[consumer]; _pendingQueue[_pendingTail++] = consumer;
		return true;
	}
	return false;
}

function growPending() {
	const n = _pendingQueue.length * 2, q = new Int32Array(n), g = new BigUint64Array(n);
	q.set(_pendingQueue); g.set(_pendingGens);
	_pendingQueue = q; _pendingGens = g;
}

function openWave() {
	if (_inWave !== 0) return false;
	_inWave = 1; _wave++; _ticks16 += _speed16;
	_waveRuns = _waveEdges = _waveWrites = 0; _creditsWave = _wave;
	if (_byTouchedN !== 0) { for (let i = 0; i < _byTouchedN; i++) _runsBy[_byTouched[i]] = 0; _byTouchedN = 0; }
	if (_byTouchedFull) { _runsBy.fill(0); _byTouchedFull = false; }
	return true;
}

function countRun(ptr) {
	_waveRuns++;
	const c = _classOf[ptr];
	if (c === 0) return;
	if (_runsBy[c] === 0) { if (_byTouchedN < BY_CLASS_CAP) _byTouched[_byTouchedN++] = c; else _byTouchedFull = true; }
	_runsBy[c]++;
}

function inputMark()      { return (_activePtr === 0 && _untracking === 0 && _isFlushing === 0) ? _wave : -1; }
function inputCount(mark) { if (mark >= 0 && (_wave !== mark || _inWave !== 0)) _waveWrites++; }
function ticksAt(w) {
	let bp = _speedLog[0];
	for (let i = _speedLog.length - 1; i >= 0; i--) if (_speedLog[i].wave <= w) { bp = _speedLog[i]; break; }
	return bp.ticks16 + (w - bp.wave) * bp.speed16;
}

const TIERS = Object.freeze(['private', 'protected', 'public']);

function tierByte(v) {
	const i = typeof v === 'string' ? TIERS.indexOf(v) : (v === 0 || v === 1 || v === 2) ? v : -1;
	if (i < 0) throw new RangeError('[Chimera] tier: private, protected or public, not ' + String(v));
	return i;
}

function speedByte(v) {
	const s = Math.round(Number(v) * 16);
	if (!Number.isFinite(s) || s < 1 || s > 255) throw new RangeError('[Chimera] speed: ticks per wave, from 1/16 to 255/16 (one tick a wave is 1), not ' + String(v));
	return s;
}

function fallingEdge() {
	for (let i = 0; i < _pulsedN; i++) { const p = _pulsed[i]; if (_trits[p] !== 0 && _temporalEntropy[p] === -1) _values[p] = undefined; }
	_pulsedN = 0; _inWave = 0;
	if (_unreadN !== 0 && _cleaning === 0 && _activePtr === 0 && _untracking === 0) settleUnread();
	if (_cleanups.length !== 0) cleanupAtRest();
}

function trigger(sigPtr) {
	const _sv = _trits[sigPtr];
	if (_sv < -121 || _sv > 121 || (_sv >= -40 && _sv <= 40)) return;
	const outer = openWave();
	try {
		if (_firedAt[sigPtr] !== _wave) { _firedAt[sigPtr] = _wave; _fires[sigPtr]++; }
		let queued = false, wi = 0;
		const work = [sigPtr];
		while (wi < work.length) {
			const source = work[wi++];
			for (let e = _sigHead[source]; e !== 0;) {
				const nx = _edges[e + EDGE_NEXT], packed = _edges[e + EDGE_TARGET], target = packed & EDGE_TARGET_MASK, v = _trits[target];
				_edgeEpoch[e >> EDGE_SHIFT] = _wave; _waveEdges++;
				if (v !== 0 && e_axis(v) === 0 && r_axis(v) !== 0) { _slotFlags[target] |= S_DIRTY; e = nx; continue; }
				if (v > 40) {

					if (a_axis(v) === -1 && ((typeof _values[target] !== 'function' && _predicates[target] === undefined && _temporalEntropy[target] !== 0) || (_slotFlags[target] & S_GATE) !== 0)) {
						if (packed >= 0) {
							_edges[e + EDGE_TARGET] = packed | EDGE_DIRTY_FLAG;
							if (++_readyCount[target] >= _depsCount[target]) {
								queued = dirtyConsumer(target, v) || queued;
								if (_sigHead[target] !== 0) work.push(target);
							}
						}
					} else {
						if (e_axis(v) === 1) queued = dirtyConsumer(target, v) || queued;
						else _trits[target] = v - DIRTY_DELTA;
						if (_sigHead[target] !== 0) work.push(target);
					}
				}
				e = nx;
			}
		}
		if (queued && _batchDepth === 0 && !_isFlushing) { if (_sweepDepth !== 0) _sweepTold = true; else flushQueue(); }
	} finally { if (outer) fallingEdge(); }
}

function flushQueue() {
	if (_isFlushing || _isPaused) return;
	const outer = openWave();
	_isFlushing = 1;
	try {
		while (_pendingHead < _pendingTail) {
			const g = _pendingGens[_pendingHead], ptr = _pendingQueue[_pendingHead++];
			if (_nodeGen[ptr] !== g || _trits[ptr] === 0) continue;
			if (_temporalEntropy[ptr] === 0) next(ptr); else runNode(ptr);
		}
	} finally {
		_isFlushing = _pendingHead = _pendingTail = 0;
		resetFuse();
		if (outer) fallingEdge();
	}
}

function runNode(ptr) {
	_runDepth++;
	try {
		if ((_slotFlags[ptr] & S_PARKED) && !Instance._wakeSlot(ptr)) return;
		const v = _trits[ptr];
		if (v === 0 || v < EAGER_LO || v > EAGER_HI) return;
		if (_runCount[ptr] === 0) { if (_runSlotsN < RUN_SLOTS_CAP) _runSlots[_runSlotsN++] = ptr; else _runSlotsFull = true; }
		if (++_runCount[ptr] > 100) {
			const _panic = new Error(`[Chimera ${CHIMERA_VERSION}] Topology Panic: at ${ptr}`);
			_ctx[ptr] = new CachedThrow(_panic); throw _panic;
		}
		countRun(ptr);
		const gen = _nodeGen[ptr], prevActive = _activePtr, prevGen = _activeGen;
		_trits[ptr] = v + LOCK_DELTA;
		cleanupDeps(ptr, 2);
		_activePtr = ptr; _activeGen = gen; _traceEpoch++;
		abortRun(ptr);
		if (_nodeTree[(ptr * 3) + TREE_CHILD] !== 0) {
			disposeChildren(ptr);
			if (!isLive(ptr, gen)) { restoreActive(prevActive, prevGen); return; }
		}
		let started = false;
		try {
			const fn  = _ctx[ptr]?.[GEN_CTX] || _values[ptr];
			const res = typeof fn === 'function' ? fn() : void 0;
			if (!isLive(ptr, gen)) return;
			if (typeof res?.next === 'function') {
				const old = _ctx[ptr];
				res[GEN_CTX] = fn; _ctx[ptr] = res; _temporalEntropy[ptr] = 0; started = true;
				if (old != null && old !== res) { closeGen(old); if (!isLive(ptr, gen)) return; }
			} else if (res !== undefined && e_axis(v) === 1) {
				const prev = _ctx[ptr], cAx = c_axis(_trits[ptr]);
				const out  = cAx !== 0 ? resultProxy(res, cAx === 1 ? Infinity : 1, ptr) : res;
				_ctx[ptr] = out; _trits[ptr] = e_axis(_trits[ptr], -1);
				settle(ptr, prev, out);
			}
			_trits[ptr] += LOCK_DELTA;
		} catch (e) {
			console.error(`[Chimera ${CHIMERA_VERSION}] runNode error:`, e);
			if (!isLive(ptr, gen)) return;
			const _pv = _ctx[ptr]; _ctx[ptr] = new CachedThrow(e); _trits[ptr] += LOCK_DELTA;
			settle(ptr, _pv, _ctx[ptr]);
		} finally { restoreActive(prevActive, prevGen); }
		if (started && isLive(ptr, gen)) next(ptr);
	} finally { if (--_runDepth === 0 && !_isFlushing) resetFuse(); }
}

function recompute(ptr) {
	if ((_slotFlags[ptr] & S_PARKED) && !Instance._wakeSlot(ptr)) return;
	const v = _trits[ptr];
	if (v >= -40) return;
	const gen = _nodeGen[ptr], fn = _values[ptr];
	_trits[ptr] = v + LOCK_DELTA;
	if (typeof fn !== 'function') {
		if (_predicates[ptr] !== undefined) {
			cleanupDeps(ptr, 2);
			const prev = _ctx[ptr], out = runMembrane(ptr, fn);
			if (!isLive(ptr, gen)) return false;
			if (out !== VETO) _ctx[ptr] = out;
			_trits[ptr] += LOCK_DELTA;
			if (out !== VETO && !is(prev, out)) settle(ptr, prev, out);
			return isLive(ptr, gen);
		}
		_readyCount[ptr] = 0;
		const deps = [];
		for (let d = _headDep[ptr]; d !== 0; d = _edges[d + EDGE_NEXT]) {
			const sub = _edges[d + EDGE_PAIR];
			if (sub !== 0) _edges[sub + EDGE_TARGET] &= EDGE_TARGET_MASK;
			const t = _edges[d + EDGE_TARGET];
			deps.push(t, _nodeGen[t]);
		}
		for (let i = 0; i < deps.length; i += 2) {
			if (isLive(deps[i], deps[i + 1])) recompute(deps[i]);
			if (!isLive(ptr, gen)) return false;
		}
		_trits[ptr] += LOCK_DELTA;
		return true;
	}
	const prevActive = _activePtr, prevGen = _activeGen;
	cleanupDeps(ptr, 2);
	_activePtr = ptr; _activeGen = gen; _traceEpoch++;
	countRun(ptr);
	if (_nodeTree[(ptr * 3) + TREE_CHILD] !== 0) {
		disposeChildren(ptr);
		if (!isLive(ptr, gen)) { restoreActive(prevActive, prevGen); return false; }
	}
	try {
		let res = fn(), landed = true;
		if (!isLive(ptr, gen)) { restoreActive(prevActive, prevGen); return false; }
		if (_predicates[ptr] !== undefined) {
			const gated = runMembrane(ptr, res);
			if (!isLive(ptr, gen)) { restoreActive(prevActive, prevGen); return false; }
			if (gated === VETO) landed = false; else res = gated;
		}
		if (landed) {
			const cAx = c_axis(_trits[ptr] - LOCK_DELTA);
			_ctx[ptr] = cAx !== 0 ? resultProxy(res, cAx === 1 ? Infinity : 1, ptr) : res;
		}
	} catch (e) {
		if (!isLive(ptr, gen)) { restoreActive(prevActive, prevGen); return false; }
		_ctx[ptr] = new CachedThrow(e);
	}
	_trits[ptr] += LOCK_DELTA;
	restoreActive(prevActive, prevGen);
	return isLive(ptr, gen);
}

const STEPPING = Symbol('/Chimera step running'), CLOSE_AFTER = Symbol('/Chimera close after its step');

const LANDED = Symbol('/Chimera resumed from a promise it waited for');

const _runAborts = new Map(), _lifeAborts = new Map(), NOOP = () => {};
let _ownedFx = false;

function abortRecord(aborts, ptr, why) {
	const r = aborts.get(ptr);
	if (r === undefined) return;
	aborts.delete(ptr);
	try { r.ctl.abort(new DOMException(why, 'AbortError')); } catch (e) {}
	for (let i = 0; i < r.reqs.length; i++) { const p = r.reqs[i].deref(); if (p !== undefined) p.then(undefined, NOOP); }
	r.reqs.length = 0;
}
function runAbort(ptr) {
	let r = _runAborts.get(ptr);
	if (r === undefined || r.gen !== _nodeGen[ptr]) { r = { gen: _nodeGen[ptr], ctl: new AbortController(), reqs: [] }; _runAborts.set(ptr, r); }
	return r;
}
function abortRun(ptr)  { if (_runAborts.size !== 0) abortRecord(_runAborts, ptr, '[Chimera] the run that made this request was replaced or disposed'); }
function abortLife(ptr) { if (_lifeAborts.size !== 0) abortRecord(_lifeAborts, ptr, '[Instance] the element that made this request is disposed'); }

function lifeAbort(host) {
	const node = kernelHost(host);
	if (!Instance.isSignal(node) || Instance.dead(node)) return null;
	const ptr = Instance.ptrOf(node);
	let r = _lifeAborts.get(ptr);
	if (r === undefined || r.gen !== _nodeGen[ptr]) { r = { gen: _nodeGen[ptr], ctl: new AbortController(), reqs: [] }; _lifeAborts.set(ptr, r); }
	return r;
}

function reqRecord() {
	if (_activePtr !== 0) return runAbort(_activePtr);
	return _momentHost !== null ? lifeAbort(_momentHost) : null;
}
function holdReq(r, p) {
	if (p === null || typeof p !== 'object' || typeof p.then !== 'function') return;
	if (r.reqs.length >= 64) { let n = 0; for (let i = 0; i < r.reqs.length; i++) if (r.reqs[i].deref() !== undefined) r.reqs[n++] = r.reqs[i]; r.reqs.length = n; }
	r.reqs.push(new WeakRef(p));
}
const _nativeFetch = (typeof GLOBAL.fetch === 'function') ? GLOBAL.fetch : null;

function netFetch(input, init, viaGlobal) {
	const G = GLOBAL.fetch, F = (viaGlobal === true && G !== netFetch && typeof G === 'function') ? G : _nativeFetch;
	if (F === null) return Promise.reject(new Error('[Instance] fetch(url): no fetch in this environment'));
	const given = init != null ? init.signal : undefined;
	if (given === null || (init != null && init.keepalive === true)) return F.call(GLOBAL, input, init);
	const r = reqRecord();
	if (r === null) return F.call(GLOBAL, input, init);
	const theirs = given !== undefined ? given
		: (input !== null && typeof input === 'object' && typeof AbortSignal === 'function' && input.signal instanceof AbortSignal) ? input.signal : undefined;
	const own = r.ctl.signal, any = typeof AbortSignal.any === 'function';
	const signal = theirs ? (any ? AbortSignal.any([theirs, own]) : theirs) : (any && _activePtr === 0 ? AbortSignal.any([own]) : own);
	const p = F.call(GLOBAL, input, init != null ? { ...init, signal } : { signal });
	holdReq(r, p);
	return p;
}

function closeIterator(it) {
	const prev = _activePtr, prevGen = _activeGen;
	_activePtr = 0; if (prev !== 0) _untracking++;
	_teardownDepth++;
	try {
		const r = it.return();
		if (r != null && typeof r.then === 'function') r.then(undefined, e => console.error(`[Chimera ${CHIMERA_VERSION}] a generator effect's finally threw:`, e));
	} catch (e) { console.error(`[Chimera ${CHIMERA_VERSION}] a generator effect's finally threw:`, e); }
	finally { if (prev !== 0) _untracking--; restoreActive(prev, prevGen); _teardownDepth--; }
}
function stepGen(it, x, thrown) {
	it[STEPPING] = true;
	try { return thrown ? it.throw(x) : it.next(x); }
	finally { it[STEPPING] = false; if (it[CLOSE_AFTER] === true) { it[CLOSE_AFTER] = false; closeIterator(it); } }
}
function closeGen(it) {
	if (it == null || it[GEN_CTX] === undefined || typeof it.next !== 'function' || typeof it.return !== 'function') return;
	if (it[STEPPING] === true) { it[CLOSE_AFTER] = true; return; }
	closeIterator(it);
}

function closeStream(ptr) {
	if (_temporalEntropy[ptr] !== 0) return true;
	const gen = _nodeGen[ptr];
	closeGen(_ctx[ptr]);
	if (!isLive(ptr, gen)) return false;
	_temporalEntropy[ptr] = 1;
	return true;
}

function next(ptr) {
	if ((_slotFlags[ptr] & S_PARKED) && !Instance._wakeSlot(ptr)) return;
	if (_trits[ptr] === 0) return;
	const savedGen = _nodeGen[ptr];
	let iter = _ctx[ptr];
	if (!iter || typeof iter.next !== 'function' || iter[AWAITING]) {
		const fn = iter?.[GEN_CTX] || _values[ptr];
		if (typeof fn !== 'function') return;
		const old = iter;

		abortRun(ptr);
		if (_nodeTree[(ptr * 3) + TREE_CHILD] !== 0) { disposeChildren(ptr); if (!isLive(ptr, savedGen)) return; }
		iter = fn();
		if (!isLive(ptr, savedGen) || !iter || typeof iter.next !== 'function') return;
		iter[GEN_CTX] = fn; _ctx[ptr] = iter;
		if (old != null && old !== iter) { closeGen(old); if (!isLive(ptr, savedGen)) return; }
	}
	const prevActive = _activePtr, prevGen = _activeGen;
	if (iter[LANDED] === true) iter[LANDED] = false; else cleanupDeps(ptr, 2);
	_activePtr = ptr; _activeGen = savedGen; _traceEpoch++;
	countRun(ptr);

	const waiting = () => { iter[AWAITING] = true; if (_trits[ptr] !== 0) _trits[ptr] = r_axis(_trits[ptr], 1); };
	const step = result => {
		if (!isLive(ptr, savedGen)) return;
		if (typeof result?.then === 'function') { waiting(); result.then(onStepped, onFailed); return; }
		if (result.done) {
			_values[ptr] = result.value; _ctx[ptr] = { [GEN_CTX]: iter[GEN_CTX] };
			if (_trits[ptr] !== 0) _trits[ptr] = r_axis(_trits[ptr], 1);
			trigger(ptr); return;
		}
		const y = result.value;
		if (typeof y?.then === 'function') { waiting(); y.then(onValue, onError); }
		else { _values[ptr] = y; if (_trits[ptr] !== 0) _trits[ptr] = r_axis(_trits[ptr], 1); trigger(ptr); }
	};
	const onStepped = r => {
		if (!isLive(ptr, savedGen) || _ctx[ptr] !== iter) return;
		if (_slotFlags[ptr] & S_PARKED) Instance._wakeSlot(ptr);
		iter[AWAITING] = false;
		step(r);
	};
	const onFailed = e => {
		if (!isLive(ptr, savedGen) || _ctx[ptr] !== iter) return;
		if (_slotFlags[ptr] & S_PARKED) Instance._wakeSlot(ptr);
		iter[AWAITING] = false;
		console.error(`[Chimera ${CHIMERA_VERSION}] next error:`, e);
		_values[ptr] = new CachedThrow(e); _ctx[ptr] = { [GEN_CTX]: iter[GEN_CTX] };
		if (_trits[ptr] !== 0) _trits[ptr] = r_axis(_trits[ptr], 1);
		trigger(ptr);
	};
	const onValue = v => {
		if (!isLive(ptr, savedGen)) return;
		if (_slotFlags[ptr] & S_PARKED) Instance._wakeSlot(ptr);
		if (_ctx[ptr] !== iter) return;
		iter[AWAITING] = false; iter[LANDED] = true; _values[ptr] = v;
		if (_trits[ptr] !== 0) _trits[ptr] = r_axis(_trits[ptr], 1);
		trigger(ptr);
		if (!isLive(ptr, savedGen)) return;
		if (_pendingTail === _pendingQueue.length) growPending();
		_pendingGens[_pendingTail] = savedGen; _pendingQueue[_pendingTail++] = ptr;
		flushQueue();
	};
	const onError = e => {
		if (!isLive(ptr, savedGen)) return;
		if (_slotFlags[ptr] & S_PARKED) Instance._wakeSlot(ptr);
		if (_ctx[ptr] !== iter) return;
		iter[AWAITING] = false;

		const pA = _activePtr, pG = _activeGen;
		_activePtr = ptr; _activeGen = savedGen; _traceEpoch++;
		try { var rr = stepGen(iter, e, true); }
		catch (fatal) {
			restoreActive(pA, pG);
			console.error(`[Chimera ${CHIMERA_VERSION}] next error:`, fatal);
			if (!isLive(ptr, savedGen)) return;
			_values[ptr] = new CachedThrow(fatal);
			_ctx[ptr] = { [GEN_CTX]: iter[GEN_CTX] };
			if (_trits[ptr] !== 0) _trits[ptr] = r_axis(_trits[ptr], 1);
			trigger(ptr); return;
		}
		restoreActive(pA, pG);
		step(rr);
	};
	let restored = false;
	try {
		const result = stepGen(iter, _values[ptr], false);
		restoreActive(prevActive, prevGen); restored = true;
		step(result);
	} catch (e) {
		console.error(`[Chimera ${CHIMERA_VERSION}] next error:`, e);
		if (!isLive(ptr, savedGen)) return;
		_values[ptr] = new CachedThrow(e);

		_ctx[ptr] = { [GEN_CTX]: iter[GEN_CTX] };
		if (_trits[ptr] !== 0) _trits[ptr] = r_axis(_trits[ptr], 1);
		trigger(ptr);
	} finally { if (!restored) restoreActive(prevActive, prevGen); }
}

function get(ptr, mark = true) {
	if ((_slotFlags[ptr] & S_PARKED) && !Instance._wakeSlot(ptr)) return;
	const v = _trits[ptr];
	if (v === 0) return;
	if (v < -40 || (t_axis(v) === 1 && e_axis(v) === -1 && v > 40 && typeof _values[ptr] === 'function')) {
		if (v >= -40) _trits[ptr] = r_axis(v, -1);
		if (recompute(ptr) === false) return;
	}
	const locus = _values[ptr];
	const value = (typeof locus === 'function' && (e_axis(v) !== 0 || _parkedTrit[ptr] !== 0)) ? _ctx[ptr]
		: (_predicates[ptr] !== undefined && typeof locus !== 'function') ? _ctx[ptr] : locus;
	if (value instanceof CachedThrow) {
		if (mark !== false && !(v >= -40 && v <= 40)) track(ptr);
		throw value.e;
	}
	if (v >= -40 && v <= 40) return value;
	if (mark !== false) track(ptr);
	return value;
}

function track(ptr) {
	const a = _activePtr;
	if (a !== 0 && a !== ptr && t_axis(_trits[a]) !== 0 && t_axis(_trits[ptr]) !== 0) subscribe(a, ptr);
}

function set(ptr, val) {
	if ((_slotFlags[ptr] & S_PARKED) && !Instance._wakeSlot(ptr)) return;
	const v = _trits[ptr];
	if (v === 0) return;
	if (v >= -40 && v <= 40) throw new TypeError('❄️ Cannot write to frozen Signal');
	const mark = inputMark();
	if (e_axis(v) === 0 && _parkedTrit[ptr] !== 0) {
		if (typeof _values[ptr] === 'function') _ctx[ptr] = val; else _values[ptr] = val;
		inputCount(mark);
		return;
	}
	if (_predicates[ptr] !== undefined && typeof _values[ptr] !== 'function') { predicatedWrite(ptr, val); inputCount(mark); return; }
	const changed = !is(_values[ptr], val);
	_values[ptr] = val;
	if (_temporalEntropy[ptr] === -1) { _pulsed[_pulsedN++] = ptr; trigger(ptr); inputCount(mark); return; }
	const t = t_axis(v);
	if (t === 1 || (t === -1 && changed)) trigger(ptr);
	inputCount(mark);
}

function rawset(ptr, val) {
	const v = _trits[ptr];
	if (v === 0) return;
	if (v >= -40 && v <= 40) throw new TypeError('❄️ Cannot write to frozen Signal');
	const mark = inputMark();
	_values[ptr] = val;
	if (t_axis(v) !== 0) trigger(ptr);
	inputCount(mark);
}

function silentSet(ptr, val) { if (_trits[ptr] !== 0) _values[ptr] = val; }

function detach(ptr) {
	const v = _trits[ptr], e = e_axis(v);
	if (v === 0 || e === 0 || (v >= -40 && v <= 40)) return;
	_parkedTrit[ptr] = v; _slotFlags[ptr] &= ~S_DIRTY; _trits[ptr] = r_axis(v - e * E, 1);
	invalidateConsumers(ptr);
}

function attach(ptr, sign) {
	const v = _trits[ptr];
	if (e_axis(v) !== 0) return;
	const ticket = _parkedTrit[ptr];
	if (ticket === 0) return;
	const s = (sign === 1 || sign === -1) ? sign : e_axis(ticket);
	if (s === 0) return;
	_parkedTrit[ptr] = 0;
	const dirty = (_slotFlags[ptr] & S_DIRTY) !== 0;
	_slotFlags[ptr] &= ~S_DIRTY;
	walkSubscribers(ptr, consumer => { if (_trits[consumer] > -40) _depsCount[consumer]++; });
	const t = t_axis(v);
	if (t === 1 || (t === -1 && dirty)) {
		_trits[ptr] = r_axis(v + s * E, -1);
		s === 1 ? runNode(ptr) : recompute(ptr);
	} else _trits[ptr] = r_axis(v + s * E, 1);
}

function freeze(ptr, deep = true) {
	const v = _trits[ptr];
	if (v >= -40 && v <= 40) return;
	_trits[ptr] = r_axis(v, 0);
	if (deep) for (let child = _nodeTree[(ptr * 3) + TREE_CHILD]; child !== 0; child = _nodeTree[(child * 3) + TREE_SIB]) freeze(child, true);
}

function thaw(ptr) {
	const v = _trits[ptr];
	if (v > 40 || v < -40 || v === 0) return;
	_trits[ptr] = r_axis(v, -1);
	recompute(ptr);
}

function disposeChildren(ptr) {
	for (let child; (child = _nodeTree[(ptr * 3) + TREE_CHILD]) !== 0;) {
		_nodeTree[(ptr * 3) + TREE_CHILD] = _nodeTree[(child * 3) + TREE_SIB];
		_nodeTree[(child * 3) + TREE_PARENT] = _nodeTree[(child * 3) + TREE_SIB] = 0;
		tagForDisposal(child);
	}
}

function hasExternalReader(p) {
	const tp = _nodeTree[(p * 3) + TREE_PARENT];
	for (let sub = _sigHead[p]; sub !== 0; sub = _edges[sub + EDGE_NEXT])
		if ((_edges[sub + EDGE_TARGET] & EDGE_TARGET_MASK) !== tp) return true;
	return false;
}

function cleanupDeps(ptr, reap) {
	if (reap !== 2) return cleanupDeps0(ptr, reap);
	_cleaning++; try { return cleanupDeps0(ptr, undefined); } finally { _cleaning--; }
}
function cleanupDeps0(ptr, reap) {
	_depsCount[ptr] = _readyCount[ptr] = 0;
	for (let depIdx = _headDep[ptr]; depIdx !== 0;) {
		const subIdx = _edges[depIdx + EDGE_PAIR], signal = _edges[depIdx + EDGE_TARGET], nx = _edges[depIdx + EDGE_NEXT];
		if (subIdx !== 0) { unlinkSub(subIdx, signal); freeEdge(subIdx); _edgeEpoch[subIdx >> EDGE_SHIFT] = 0; }
		_edges[depIdx + EDGE_TARGET] &= EDGE_TARGET_MASK;
		freeEdge(depIdx); _edgeEpoch[depIdx >> EDGE_SHIFT] = 0;
		if (reap && signal !== 0 && signal !== ptr && !(_slotFlags[signal] & S_DURABLE) &&
			_nodeTree[(signal * 3) + TREE_PARENT] !== 0 && _nodeTree[(signal * 3) + TREE_CHILD] === 0 &&
			_parkedTrit[signal] === 0 && !hasExternalReader(signal)) tagForDisposal(signal);
		depIdx = nx;
	}
	_headDep[ptr] = 0;
}

function tagForDisposal(ptr) {
	if (_trits[ptr] === 0) return;
	_teardownDepth++;
	try { tagForDisposal0(ptr); } finally { _teardownDepth--; }
}

function latchTarget(ptr) {
	const wr = _targets.get(ptr);

	if (wr === undefined) {
		return;
	}
	_targets.delete(ptr);

	const host = wr.deref();

	if (host !== undefined) {
		Instance.mark(host);
	}
}

function targetOf(ptr) {
	const host = _targets.get(ptr)?.deref();

	if (host !== undefined) {
		return host;
	}

	const dead = Reflect.construct(Instance, [ptr, -1n, undefined], Signal);

	Instance.mark(dead);
	return dead;
}

function tagForDisposal0(ptr) {
	if (_slotFlags[ptr] & S_PARKED) Instance._deathOfParked(ptr);
	const tomb = (_slotFlags[ptr] & S_CLEANUP) !== 0 ? tombstoneOf(ptr) : null;
	if (ptr === _cleanupRoot) _cleanupRoot = 0;
	if (ptr === _activePtr) _activePtr = 0;
	_trits[ptr] = 0;
	{ const h = _handles[ptr]; if (h !== undefined) Instance.mark(h); }
	if ((_slotFlags[ptr] & S_TARGET) !== 0) latchTarget(ptr);
	if (_temporalEntropy[ptr] === 0) closeGen(_ctx[ptr]);
	if (_doorOwned.size !== 0) endDoorOwned(ptr);
	abortRun(ptr); abortLife(ptr);

	const frontier = [];
	if (_nodeTree[(ptr * 3) + TREE_CHILD] !== 0) disposeChildren(ptr);
	unlinkSibling(ptr);
	cleanupDeps(ptr, 1);

	for (let subIdx = _sigHead[ptr]; subIdx !== 0;) {
		const depIdx = _edges[subIdx + EDGE_PAIR], rawSub = _edges[subIdx + EDGE_TARGET], nextSub = _edges[subIdx + EDGE_NEXT];
		const consumer = rawSub & EDGE_TARGET_MASK, cv = consumer !== 0 ? _trits[consumer] : 0;
		if (cv !== 0) {
			if (rawSub < 0 && _readyCount[consumer] > 0) _readyCount[consumer]--;
			if (_depsCount[consumer] > 0) _depsCount[consumer]--;
			if (cv > 40) {
				const eAxis = e_axis(cv);
				if (eAxis === 1) { if (_depsCount[consumer] === 0) detach(consumer); }
				else if (eAxis === -1 && _temporalEntropy[ptr] !== 0) frontier.push(consumer);
			}
		}
		if (depIdx !== 0) {
			let prev = 0, cur = _headDep[consumer];
			while (cur !== 0 && cur !== depIdx) { prev = cur; cur = _edges[cur + EDGE_NEXT]; }
			if (cur === depIdx) {
				if (prev === 0) _headDep[consumer] = _edges[depIdx + EDGE_NEXT];
				else _edges[prev + EDGE_NEXT] = _edges[depIdx + EDGE_NEXT];
			}
			_edges[depIdx + EDGE_TARGET] &= EDGE_TARGET_MASK;
			freeEdge(depIdx); _edgeEpoch[depIdx >> EDGE_SHIFT] = 0;
		}
		freeEdge(subIdx); _edgeEpoch[subIdx >> EDGE_SHIFT] = 0;
		subIdx = nextSub;
	}
	_sigHead[ptr] = _nodeTree[(ptr * 3) + TREE_PARENT] = _nodeTree[(ptr * 3) + TREE_CHILD] = _nodeTree[(ptr * 3) + TREE_SIB] = 0;
	for (let i = 0; i < frontier.length; i++) {
		const consumer = frontier[i], ev0 = _trits[consumer];
		if (ev0 > 40 && e_axis(ev0) === -1) _trits[consumer] = ev0 - DIRTY_DELTA;
	}

	_nodeGen[ptr] = 0n;
	_handles[ptr] = _owner[ptr] = _predicates[ptr] = _values[ptr] = undefined;
	_parkedTrit[ptr] = _layer[ptr] = _slotFlags[ptr] = _speed[ptr] = 0;
	_ctx[ptr] = null;
	if (_accessorSet.size !== 0)   _accessorSet.delete(ptr);
	if (_nodeHome.size !== 0)      _nodeHome.delete(ptr);
	if (_recipes.size !== 0)       _recipes.delete(ptr);
	if (_parkedBy.size !== 0)      _parkedBy.delete(ptr);
	if (_parkedHandles.size !== 0) _parkedHandles.delete(ptr);
	if (_readerHooks.size !== 0)   _readerHooks.delete(ptr);
	_headDep[ptr] = _freeNodeHead; _freeNodeHead = ptr; _liveNodes--;
	if (tomb !== null) _cleanups.push(tomb);
}

function invalidateConsumers(p) {
	walkSubscribers(p, (consumer, raw, sub) => {
		if (raw < 0) { _edges[sub + EDGE_TARGET] &= EDGE_TARGET_MASK; if (_readyCount[consumer] > 0) _readyCount[consumer]--; }
		if (_depsCount[consumer] > 0) _depsCount[consumer]--;
	});
}

function fireAndWithdraw(p) {
	if (_trits[p] >= -40 && _trits[p] <= 40 && _trits[p] !== 0) return;
	let queued = false;
	walkSubscribers(p, (consumer, raw, sub) => {
		const cv = _trits[consumer];
		if (cv <= -40) return;
		if (cv > 40 && e_axis(cv) === -1 && typeof _values[consumer] === 'function') {
			if (_depsCount[consumer] > 0) _depsCount[consumer]--;
			_trits[consumer] = cv - DIRTY_DELTA; return;
		}
		if ((raw & EDGE_DIRTY_FLAG) === 0) { _edges[sub + EDGE_TARGET] |= EDGE_DIRTY_FLAG; _readyCount[consumer]++; }
		if (_depsCount[consumer] > 0) _depsCount[consumer]--;
		if (cv > 40 && (a_axis(cv) === 1 || _readyCount[consumer] >= _depsCount[consumer])) queued = dirtyConsumer(consumer, cv) || queued;
	});
	if (queued && _batchDepth === 0 && !_isFlushing) { if (_sweepDepth !== 0) _sweepTold = true; else flushQueue(); }
}

const _doorOwned = new Map();
function doorOwn(storePtr, ptr) {
	let e = _doorOwned.get(storePtr);
	if (e === undefined || e.gen !== _nodeGen[storePtr]) _doorOwned.set(storePtr, e = { gen: _nodeGen[storePtr], refs: new Set() });
	if (e.refs.size >= 32) for (const r of e.refs) { const p = Number(r % ID_MULTIPLIER_BIGINT); if (_nodeGen[p] !== r / ID_MULTIPLIER_BIGINT || _trits[p] === 0) e.refs.delete(r); }
	e.refs.add(refOf(ptr));
}
function endDoorOwned(ptr) {
	const e = _doorOwned.get(ptr);
	if (e === undefined) return;
	_doorOwned.delete(ptr);
	if (e.gen !== _nodeGen[ptr]) return;
	for (const r of e.refs) { const p = Number(r % ID_MULTIPLIER_BIGINT); if (p > 0 && p < MAX_NODES && _nodeGen[p] === r / ID_MULTIPLIER_BIGINT && _trits[p] !== 0) tagForDisposal(p); }
}

function sweepBegin() { _sweepDepth++; }
function sweepEnd() {
	if (--_sweepDepth === 0 && _sweepTold) { _sweepTold = false; if (_batchDepth === 0 && !_isFlushing) flushQueue(); }
	if (_sweepDepth === 0 && _cleanups.length !== 0) cleanupAtRest();
}

function cleanupAtRest() {
	if (_cleanups.length !== 0 && _teardownDepth === 0 && _inWave === 0 && _activePtr === 0 && _untracking === 0 && _cleaning === 0 && _sweepDepth === 0 && _isFlushing === 0) settleCleanups();
}

function settleCleanups() {
	if (_cleanupsBusy) return;
	_cleanupsBusy = true;
	try { for (let i = 0; i < _cleanups.length; i++) { const c = _cleanups[i]; fireCleanup(c.klass, c.listeners, c.how, c.ref); } }
	finally { _cleanups.length = 0; _cleanupsBusy = false; }
}

function tombstoneOf(ptr) {
	const h = _handles[ptr], klass = _cleanupClass.get(ptr);
	_cleanupClass.delete(ptr);
	return { klass, listeners: h !== undefined ? LC_LISTENERS.get(h)?.get('@void') : undefined,
		how: ptr === _cleanupRoot ? (_cleanupAsync ? 'async' : 'manual') : _cleanupReaping ? 'collected' : 'owner', ref: refOf(ptr) };
}

function hearCleanup(ptr, K) { _slotFlags[ptr] |= S_CLEANUP; _cleanupClass.set(ptr, K === undefined || K === Instance ? Signal : K); }

function markCleanup(ptr, K) {
	if (K === undefined || K === null || K === Signal) return;
	const p = K.prototype;
	if (p !== undefined && p !== null && (p['@void'] !== Instance.prototype['@void'] || p['@cleanup'] !== undefined)) hearCleanup(ptr, K);
}

function disposeByHand(ptr, async) {
	if (_trits[ptr] === 0) return;
	_cleanupRoot = ptr;
	_cleanupAsync = async === true;
	try { tagForDisposal(ptr); } finally { _cleanupAsync = false; }
}
function withdrawKey(node) {
	const p = node[PTR], prev = _values[p];
	_values[p] = undefined;
	if (prev !== undefined) fireAndWithdraw(p);
	if (!Instance.dead(node)) tagForDisposal(p);
}

function settle(ptr, prev, nextVal, manual) {
	if (nextVal === undefined) { if (!manual) invalidateConsumers(ptr); else if (prev !== undefined) fireAndWithdraw(ptr); }
	else trigger(ptr);
}

function runMembrane(ptr, incoming) {
	const stack = _predicates[ptr];
	if (stack === undefined) return incoming;
	const owner = _owner[ptr], lens = owner ? Instance.door(owner, '\u03A6') : undefined, self = _ctx[ptr];
	const prevA = _activePtr, prevGen = _activeGen, gen = _nodeGen[ptr];
	_activePtr = ptr; _activeGen = gen; _traceEpoch++;
	try {
		let cur = incoming;
		for (let i = 0; i < stack.length; i++) {
			cur = stack[i].fn.call(lens, lens, self, cur);
			if (cur === undefined || !isLive(ptr, gen)) return VETO;
		}
		return cur;
	} finally { restoreActive(prevA, prevGen); }
}

function predicatedWrite(ptr, val) {
	const gen = _nodeGen[ptr];
	cleanupDeps(ptr);
	const out = runMembrane(ptr, val);
	if (out === VETO || !isLive(ptr, gen)) return;
	const prevPub = _ctx[ptr];
	_values[ptr] = val; _ctx[ptr] = out;
	const t = t_axis(_trits[ptr]);
	if (t === 1 || (t === -1 && !is(prevPub, out))) trigger(ptr);
}

function wrapRecipe(ptr, rec) {
	const { fn, lens, ops } = rec, self = lens ?? _handles[ptr];
	return ops.length === 0 ? () => fn.call(self, lens) : () => fn.call(self, lens, ...ops);
}

function bindOperands(ptr, args) {
	const rec = _recipes.get(ptr);
	if (rec === undefined) return false;
	if (isFrozen(ptr)) throw new TypeError('[Chimera] a frozen cell cannot take an operand \u2744');
	const mark = inputMark();
	if (rec.ops.length === args.length && rec.ops.every((v, i) => is(v, args[i]))) { inputCount(mark); return true; }
	rec.ops = args.length === 0 ? NO_OPERANDS : args.slice();
	_values[ptr] = wrapRecipe(ptr, rec);
	_trits[ptr]  = r_axis(_trits[ptr], -1);
	if (e_axis(_trits[ptr]) === 1) runNode(ptr); else trigger(ptr);
	inputCount(mark);
	return true;
}

function installRecipe(ptr, fn, opts) {
	const cur = _trits[ptr];
	if (cur === 0) return undefined;
	if (isFrozen(ptr)) throw new TypeError('[Chimera] a frozen cell cannot take a formula \u2744');
	const mark = inputMark();
	if (!closeStream(ptr)) return undefined;
	cleanupDeps(ptr);
	const owner = _owner[ptr], lens = owner ? Instance.door(owner, '\u03A6') : undefined;
	if (opts && opts.capture !== undefined) throw new TypeError(STALE_CAPTURE);
	const oA = opts && opts.affect  != null ? POLE.A[String(opts.affect).toUpperCase()]  : undefined;
	const oC = opts && opts.cursor != null ? POLE.C[String(opts.cursor).toUpperCase()] : undefined;
	let A = oA !== undefined ? oA : a_axis(cur);
	if (A === 0) A = 1;
	const C = oC !== undefined ? oC : c_axis(cur), E = opts && opts.effect === 'push' ? 1 : -1;
	if (A === -1) _slotFlags[ptr] |= S_GATE; else _slotFlags[ptr] &= ~S_GATE;
	const prev = _recipes.get(ptr), rec = { fn, lens, ops: prev !== undefined ? prev.ops : NO_OPERANDS };
	_recipes.set(ptr, rec);
	_values[ptr] = wrapRecipe(ptr, rec); _ctx[ptr] = undefined; _trits[ptr] = encode(-1, E, A, C, -1);
	if (E === 1) runNode(ptr); else trigger(ptr);
	inputCount(mark);
	return _handles[ptr];
}

function retypeConstant(ptr) {
	const cur = _trits[ptr];
	if (_recipes.size !== 0) _recipes.delete(ptr);
	if (!closeStream(ptr)) return false;
	cleanupDeps(ptr);
	_slotFlags[ptr] &= ~S_GATE; _predicates[ptr] = _ctx[ptr] = undefined;
	_trits[ptr] = encode(1, 0, a_axis(cur), c_axis(cur), t_axis(cur) || -1);
	return true;
}

function installConstant(ptr, v) {
	if (_trits[ptr] === 0) return undefined;
	if (isFrozen(ptr)) throw new TypeError('[Chimera] frozen \u2744');
	const mark = inputMark();
	const prev = _ctx[ptr];
	if (!retypeConstant(ptr)) return undefined;
	_values[ptr] = v;
	if (!is(prev, v)) trigger(ptr);
	inputCount(mark);
	return _handles[ptr];
}

function mintField(val) {
	const prev = _activePtr, prevGen = _activeGen;
	_activePtr = 0;
	try {
		const h = _wire(TRIT_STATE, val, 0);
		_slotFlags[Instance.ptrOf(h)] &= ~S_DURABLE;
		return h;
	} finally { restoreActive(prev, prevGen); }
}

function resolveSlice(store, key) {
	if (typeof key !== 'string') return undefined;
	for (let cut = key.lastIndexOf('.'); cut > 0;) {
		const anc = key.slice(0, cut), aNode = Signal.deref(Instance.stateOf(store).dict.get(anc));
		const aObj = aNode ? _values[aNode[PTR]] : null;
		if (aObj !== null && typeof aObj === 'object') {
			let v = aObj;
			for (const seg of key.slice(cut + 1).split('.')) {
				if (v === null || typeof v !== 'object') return undefined;
				v = v[seg];
			}
			return v;
		}
		cut = anc.lastIndexOf('.');
	}
	return undefined;
}

function writeThrough(store, key, val) {
	if (typeof key !== 'string') return;
	const cut = key.lastIndexOf('.');
	if (cut < 1) return;
	const pNode = Signal.deref(Instance.stateOf(store).dict.get(key.slice(0, cut)));
	let pObj = pNode ? _values[pNode[PTR]] : null;
	if (pObj === null || typeof pObj !== 'object') {
		pObj = resolveSlice(store, key.slice(0, cut));
		if (pObj === null || typeof pObj !== 'object') return;
	}
	pObj[key.slice(cut + 1)] = val;
}

function purgeQuorumChild(store, dottedKey) {
	if (typeof dottedKey !== 'string') return;
	const dot = dottedKey.lastIndexOf('.');
	if (dot > 0) Instance.stateOf(store).quorums.get(dottedKey.slice(0, dot))?.delete(dottedKey.slice(dot + 1));
}

function cascadeUp(store, childName) {
	const outer = openWave();
	_batchDepth++;
	try {
		for (var name = childName;;) {
			const cut = name.lastIndexOf('.');
			if (cut < 1) return;
			const parentName = name.slice(0, cut), childKey = name.slice(cut + 1), st = Instance.stateOf(store);
			const pRef = st.dict.get(parentName);
			let pNode  = pRef != null ? Signal.deref(pRef) : null;
			if (!pNode) {
				const slice = resolveSlice(store, parentName);
				if (slice === null || typeof slice !== 'object') return;
				_inCascade = true;
				try { pNode = storeLand(store, parentName, slice); } finally { _inCascade = false; }
			}
			let pObj = _values[pNode[PTR]];
			if (pObj === null || typeof pObj !== 'object') {
				pObj = resolveSlice(store, parentName);
				if (pObj === null || typeof pObj !== 'object' || Instance.dead(pNode)) return;
				_values[pNode[PTR]] = pObj;
			}
			const pA = a_axis(_trits[pNode[PTR]]), fam = pA !== 0 ? pA : (st.family ?? -1);
			let fired;
			if (fam === 1) fired = true;
			else {
				const q = st.quorums.getOrInsertComputed(parentName, () => new Set());
				q.add(childKey);
				if (q.size >= objKeys(pObj).filter(kk => kk[0] !== '@').length) { q.clear(); fired = true; }
				else fired = false;
			}
			if (!fired || Instance.dead(pNode)) return;
			trigger(pNode[PTR]);
			name = parentName;
		}
	} finally { if (--_batchDepth === 0) flushQueue(); if (outer) fallingEdge(); }
}

function reconcileSubtree(store, name, prevValue, nextValue) {
	const previousIsObject = isKeyable(prevValue), nextIsObject = isKeyable(nextValue);
	if (!previousIsObject && !nextIsObject) return;
	const st = Instance.stateOf(store), storeDict = st.dict, propertyKeys = new Set();
	if (previousIsObject) { for (const key in prevValue) propertyKeys.add(key); if (Array.isArray(prevValue)) propertyKeys.add('length'); }
	if (nextIsObject)     { for (const key in nextValue) propertyKeys.add(key); if (Array.isArray(nextValue)) propertyKeys.add('length'); }

	for (const key of propertyKeys) {
		const dottedChildKey = name + '.' + canonKey(key), childRef = storeDict.get(dottedChildKey);
		if (childRef == null) continue;
		const childNode = Signal.deref(childRef);
		if (!childNode || Instance.dead(childNode)) continue;

		const childPtr = childNode[PTR];
		const nextChildValue = nextIsObject ? nextValue[key] : void 0;
		if (Instance.dead(childNode)) continue;
		const previousChildValue = _values[childPtr];

		if (is(previousChildValue, nextChildValue)) continue;
		_values[childPtr] = nextChildValue;
		st.proxies.delete(dottedChildKey);
		reconcileSubtree(store, dottedChildKey, previousIsObject ? prevValue[key] : void 0, nextChildValue);
		if (Instance.dead(childNode)) continue;
		if (nextChildValue === undefined && _nodeTree[(childPtr * 3) + TREE_CHILD] === 0 && !hasExternalReader(childPtr)) {
			purgeQuorumChild(store, dottedChildKey);
			storeDict.delete(dottedChildKey);
			tagForDisposal(childPtr);
		} else settle(childPtr, previousChildValue, nextChildValue);
	}
}

function settleDotted(store, st, key, node, oldV, val) {
	const outer = openWave();
	_batchDepth++;
	try {
		settle(node[PTR], oldV, val, true);
		reconcileSubtree(store, key, oldV, val);
		st.proxies.delete(key);
		writeThrough(store, key, val);
		if (st.cascade !== false && !_inCascade) cascadeUp(store, key);
	} finally { if (--_batchDepth === 0) flushQueue(); if (outer) fallingEdge(); }
}

function storeWrite(store, key, val) {
	const mark = inputMark();
	const node = storeLand(store, key, val);
	inputCount(mark);
	return node;
}

function storeLand(store, key, val) {
	const st = Instance.stateOf(store);
	key = canonKey(key);
	let depthOverride = null, pace = 0;
	if (isKeyable(val) && typeof val[PACE] === 'number') { pace = val[PACE]; val = val.value; }
	if (isKeyable(val) && typeof val[LAYER] === 'number') { depthOverride = val[LAYER]; val = val.value; }
	if (isKeyable(val) && typeof val[PACE] === 'number') { pace = val[PACE]; val = val.value; }
	let node = Signal.deref(st.dict.get(key));
	const cBand = depthOverride !== null ? (depthOverride > 1 ? 1 : depthOverride === 1 ? -1 : 0) : null;

	if (node) {
		const nv = _trits[node[PTR]];
		if (nv >= -40 && nv <= 40) throw new TypeError(`❄️ Frozen key cannot be set: "${key}".`);
		const setter = _accessorSet.get(node[PTR]);
		if (setter) return setter.call(node, val), node;
		if (cBand !== null) { _trits[node[PTR]] = c_axis(_trits[node[PTR]], cBand); _layer[node[PTR]] = (depthOverride !== Infinity) ? depthOverride : 0; }
		if (pace !== 0) _speed[node[PTR]] = pace;
		if (isRunnable(node[PTR]) && !retypeConstant(node[PTR])) return node;
		if (_predicates[node[PTR]] !== undefined && typeof _values[node[PTR]] !== 'function') { predicatedWrite(node[PTR], val); return node; }
		const oldV = _values[node[PTR]];
		if (is(oldV, val)) { st.proxies.delete(key); return node; }
		_values[node[PTR]] = val;
		if (typeof key === 'string' && key.indexOf('.') > 0) { settleDotted(store, st, key, node, oldV, val); return node; }
		settle(node[PTR], oldV, val, true);
		reconcileSubtree(store, key, oldV, val);
		st.proxies.delete(key);
		cleanupAtRest();
		return node;
	}

	if (val === undefined && typeof key === 'string' && key.indexOf('.') > 0) val = resolveSlice(store, key);
	node = mintField(val);
	if (pace !== 0) _speed[node[PTR]] = pace;
	const meta = parse(key);
	if (meta) {
		if (cBand !== null) { _trits[node[PTR]] = c_axis(_trits[node[PTR]], cBand); _layer[node[PTR]] = (depthOverride !== Infinity) ? depthOverride : 0; }
		else if (meta.depth > 0) _trits[node[PTR]] = c_axis(_trits[node[PTR]], meta.depth === Infinity ? 1 : -1);
		if (meta.depth >= 1 && meta.type !== 'atomic') _trits[node[PTR]] = a_axis(_trits[node[PTR]], meta.type === 'union' ? 1 : -1);
	}
	_owner[node[PTR]] = store;
	Instance._ownBy(store, node[PTR]);
	if (_classOf[node[PTR]] === 0) _classOf[node[PTR]] = _classOf[Instance.ptrOf(store)];
	if (_tier[node[PTR]] === 0) _tier[node[PTR]] = _tier[Instance.ptrOf(store)];
	adopt(root()[PTR], node[PTR]);
	if (val !== undefined) _slotFlags[node[PTR]] |= S_DURABLE;
	st.dict.set(key, node.ref);
	_nodeHome.set(node[PTR], { store, key });
	st.proxies.delete(key);
	if (st.cascade !== false && !_inCascade && val !== undefined && typeof key === 'string' && key.indexOf('.') > 0) {
		writeThrough(store, key, val);
		cascadeUp(store, key);
	}
	return node;
}

function storeRead(store, key) {
	const st = Instance.stateOf(store);
	key = canonKey(key);
	const node = Signal.deref(st.dict.get(key)) ?? storeLand(store, key, undefined);
	if (isFrozen(node[PTR])) return get(node[PTR], false);
	const obj = _values[node[PTR]];
	if (obj === null || typeof obj !== 'object') return get(node[PTR]);
	const meta0 = parse(key), stamped = _layer[node[PTR]] || 0, optDepth = st.effectiveDepth || 0;
	if ((!meta0 || meta0.depth === 0) && stamped <= 0 && optDepth <= 0) return track(node[PTR]), obj;
	const meta = meta0 || { prefix: '', depth: 0, type: st.family === 1 ? 'union' : 'consensus' };
	meta.depth = stamped || meta.depth || optDepth;
	const px = st.proxies.getOrInsertComputed(key, () => reactive(obj, { isRoot: false, meta, store, ownerPtr: node[PTR], ownerGen: node[GEN], key, _layer }));
	if (meta.depth > 1) track(node[PTR]);
	return px;
}

function storeDelete(store, key) {
	key = canonKey(key);
	const st = Instance.stateOf(store), ref = st.dict.get(key);
	if (ref == null) return false;
	const node = Signal.deref(ref);
	purgeQuorumChild(store, key);
	st.dict.delete(key); st.proxies.delete(key);
	if (node) {
		const ptr = node[PTR], prev = _values[ptr];
		_values[ptr] = undefined;
		if (prev !== undefined) fireAndWithdraw(ptr);
		if (!Instance.dead(node)) disposeByHand(ptr);
	}
	cleanupAtRest();
	return true;
}

function _looksLikeURL(k) { return typeof k === 'string' && /^(?:https?:\/\/|\/\/|\.{0,2}\/)/.test(k); }

function _http(method, url, data, opts, want) {
	if (typeof GLOBAL.fetch !== 'function' && _nativeFetch === null) return Promise.reject(new Error('[Instance] ' + (method || 'fetch').toLowerCase() + '(url): no fetch in this environment'));
	const init = { ...opts };
	if (method) init.method = method;
	if (data != null && method === 'GET') {
		const q = (data instanceof URLSearchParams ? data : new URLSearchParams(entries(data).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)]))).toString();
		const cut = url.indexOf('#'), path = cut < 0 ? url : url.slice(0, cut);
		if (q) url = path + (path.includes('?') ? '&' : '?') + q + (cut < 0 ? '' : url.slice(cut));
	} else if (data != null) {
		if (typeof data === 'string' || data instanceof URLSearchParams || data instanceof ArrayBuffer || ArrayBuffer.isView(data) ||
			(typeof FormData === 'function' && data instanceof FormData) || (typeof Blob === 'function' && data instanceof Blob)) init.body = data;
		else {
			init.body = JSON.stringify(data);
			const h = init.headers;
			if (h && typeof h.has === 'function') { if (!h.has('content-type')) h.set('content-type', 'application/json'); }
			else if (!h || !keys(h).some(k => k.toLowerCase() === 'content-type')) init.headers = { ...h, 'content-type': 'application/json' };
		}
	}
	const sent = Promise.resolve(netFetch(url, init, true));
	return want === 'raw' ? sent : sent.then(r => {
		if (!r.ok) { const e = new Error(init.method + ' ' + url + ' → ' + r.status + (r.statusText ? ' ' + r.statusText : '')); e.status = r.status; e.response = r; throw e; }
		const json = want !== 'text' && ((r.headers && r.headers.get && r.headers.get('content-type')) || '').includes('json');
		return r.text().then(t => json ? (t ? JSON.parse(t) : undefined) : t);
	});
}

class Abstract extends null {
	constructor(host) {
		if (new.target === Abstract) throw new TypeError('[Chimera] Abstract is abstract base — construct through Signal');
		if (host !== undefined) return host;
		const handle = function ƒ(...args) { return handle[CALL](...args); };
		setPrototypeOf(handle, new.target.prototype);
		return handle;
	}
}

function Signal(a, b, c, d) {
	const newt = new.target;
	if (newt === Signal && arguments.length === 0) return new Signal.Store();

	if (newt === void 0) {
		if (!(a > 0 && a < MAX_NODES) || _trits[a] === 0) {
			const dead = Reflect.construct(Instance, [a, -1n, undefined], Signal);
			Instance.mark(dead); return dead;
		}
		if (_slotFlags[a] & S_PARKED) Instance._wakeSlot(a);
		const hit = _handles[a];
		if (hit !== void 0 && Instance.genOf(hit) === _nodeGen[a]) return hit;
		if ((_slotFlags[a] & S_TARGET) !== 0) return targetOf(a);
		return (_handles[a] = Reflect.construct(Instance, [a, _nodeGen[a], undefined], Signal));
	}

	if (newt === Signal.Store || (newt && Signal.Store && Signal.Store.isPrototypeOf(newt))) {
		const host = (a !== null && (typeof a === 'object' || typeof a === 'function')) ? a : undefined;
		const ptr  = allocNode();
		_trits[ptr] = TRIT_STATE;

		const ownedFx = _ownedFx; _ownedFx = false;
		if (_activePtr !== 0 && ((_ownElements && host !== undefined) || (!ownedFx && (newt === Signal.Effect || Signal.Effect.isPrototypeOf(newt))))) adopt(_activePtr, ptr);
		const made = (_handles[ptr] = Reflect.construct(Instance, [ptr, _nodeGen[ptr], host], newt));
		markCleanup(ptr, newt);
		return made;
	}

	if (newt === Signal || newt === Signal.State) {
		let scope = null, key = null, value = void 0, opts = {};
		switch (arguments.length) {
			case 0: throw new TypeError('Signal requires an argument');
			case 1: {
				if (isDescriptor(a)) {
					const o = a.options || {}, hasGet = 'get' in a, hasSet = 'set' in a;
					if (o.capture !== undefined) throw new TypeError(STALE_CAPTURE);
					if ('value' in a && (hasGet || hasSet))
						throw new TypeError('Invalid Signal descriptor: value and accessor cannot coexist');
					const dv = hasGet ? a.get : a.value, fn = typeof dv === 'function';
					scope = a.scope ?? null; key = typeof a.key === 'string' ? a.key : null; value = dv;
					opts = {
						_trit: o.trit ?? encode(
							POLE.R[o.return?.toUpperCase()] ?? (fn ? -1 : 1),
							POLE.E[o.effect?.toUpperCase()] ?? (fn ? (hasGet ? -1 : 1) : 0),
							POLE.A[o.affect?.toUpperCase()] ?? (fn ? (POLE.E[o.effect?.toUpperCase()] === 1 ? -1 : POLE.E[o.effect?.toUpperCase()] === -1 ? 1 : 0) : 0),
							POLE.C[o.cursor?.toUpperCase()] ?? 0,
							POLE.T[o.threshold?.toUpperCase()] ?? (hasGet ? 1 : -1)
						),
						free:    o.free ?? ((POLE.E[o.effect?.toUpperCase()] ?? (fn ? (hasGet ? -1 : 1) : 0)) === 1 ? -1 : 0),
						_setter: hasSet ? a.set : void 0,
						_gate:   POLE.A[o.affect?.toUpperCase()] === -1 && (POLE.E[o.effect?.toUpperCase()] ?? (fn ? (hasGet ? -1 : 1) : 0)) === 1,
					};
					if (o.entropy !== undefined) opts.entropy = o.entropy;
					if (o.speed !== undefined) opts.speed = o.speed;
					if (o.tier !== undefined) opts.tier = o.tier;
				} else value = a;
				break;
			}
			case 2: if (isScope(a)) { scope = a; value = b; } else { value = a; opts = b || {}; } break;
			case 3:
				if (isScope(a)) { scope = a; value = b; key = (typeof c === 'string') ? c : null; if (typeof c !== 'string') opts = c || {}; }
				else { value = a; key = (typeof b === 'string') ? b : null; opts = c || {}; }
				break;
			default: scope = a; value = b; key = c; opts = d || {}; break;
		}
		if (newt === Signal.State) { opts._trit ??= TRIT_STATE; opts.free ??= 0; }
		let trit = opts._trit, free = opts.free ?? 0;
		if (trit === undefined) {
			const isFn = typeof value === 'function', isGen = isFn && /GeneratorFunction/.test(value.constructor?.name || ''), isEffect = isFn && !opts.computed && !opts.defer;
			trit = encode(
				isFn ? -1 : 1,
				isEffect ? 1 : isFn ? -1 : 0,
				opts.union || opts.interrupt ? 1 : isFn ? (isEffect ? -1 : 1) : 0,
				opts.deep ? 1 : opts.shallow ? -1 : 0,
				opts.volatile ? 1 : opts.untracked ? 0 : -1
			);
			free = opts.free ?? (isGen ? 1 : isEffect ? -1 : 0);
		}

		let entropy = 1;
		if (opts.entropy !== undefined) {
			const w = String(opts.entropy).toUpperCase();
			if (!(w in POLE.S)) throw new TypeError(`[Chimera] entropy: 'latched', 'stream' or 'pulse', not '${opts.entropy}'`);
			entropy = POLE.S[w];
			if (entropy === -1) {
				if (typeof value === 'function') throw new TypeError('[Chimera] a pulse holds a value, not a body');
				if (opts.untracked || t_axis(trit) === 0) throw new TypeError('[Chimera] a pulse tells its readers: it cannot be untracked');
				trit = t_axis(trit, 1);
			} else if (entropy === 0 && free <= 0) throw new TypeError('[Chimera] a stream is a generator: give it one');
		}
		const handle = _wire(trit, value, free, newt, entropy);
		if (Instance.dead(handle)) return handle;
		const ptr = Instance.ptrOf(handle);
		if (opts.speed !== undefined) _speed[ptr] = speedByte(opts.speed);
		if (opts.tier !== undefined) _tier[ptr] = tierByte(opts.tier);
		if (opts._setter) _accessorSet.set(ptr, opts._setter);
		if (opts._gate === true) _slotFlags[ptr] |= S_GATE;
		if (scope && scope[REACTIVE_STORE] && typeof key === 'string') {
			Instance.stateOf(scope[REACTIVE_STORE]).dict.set(key, handle.ref);
			_nodeHome.set(ptr, { store: scope[REACTIVE_STORE], key });
			Instance._ownBy(scope[REACTIVE_STORE], ptr);
		}
		return handle;
	}
	return Instance._initSubclass(newt, arguments);
}

class ProxyTraps {
	#isRoot; #store; #handle; #key; #meta; #prefix; #owner; #ownerPtr; #ownerGen; #declared; #isUnion; #layer; #layerDepth; #bound; #values;
	constructor(ctx) {
		this.#isRoot     = ctx.isRoot ?? false;
		this.#store      = ctx.store;
		this.#handle     = Instance.hasFlag(ctx.store, F_HANDLE);
		this.#key        = ctx.key;
		this.#meta       = ctx.meta;
		this.#prefix     = ctx.prefix;
		this.#owner      = ctx.owner;
		this.#ownerPtr   = ctx.ownerPtr;
		this.#ownerGen   = ctx.ownerGen !== undefined ? ctx.ownerGen : typeof ctx.ownerPtr === 'number' && ctx.ownerPtr > 0 ? _nodeGen[ctx.ownerPtr] : undefined;
		this.#declared   = ctx.declared;
		this.#isUnion    = ctx.isUnion ?? false;
		this.#layer      = ctx._layer;
		this.#layerDepth = ctx._layerDepth ?? 0;
		this.#values     = ctx.values === true;
	}

	#wake()          { const s = this.#store; if (s != null && (typeof s === 'object' || typeof s === 'function')) Instance.unpark(s); }
	get #gone()      { const p = this.#ownerPtr; return p > 0 && !isLive(p, this.#ownerGen); }
	isGone()         { return this.#gone; }
	get #storeGone() { const s = this.#store; return this.#isRoot && s != null && (typeof s === 'object' || typeof s === 'function') && Instance.dead(s); }
	#refuse(what) {
		const s = this.#store, n = typeof s === 'function' ? (s.name || 'class') : (s && s.constructor && s.constructor.name) || 'store';
		throw new ReferenceError(`Cannot ${what} through a door of a disposed ${n}: dispose() ran on it, and its state is gone. Make a new one.`);
	}
	get #frozen() {
		const ptr = this.#ownerPtr;
		return (ptr <= 0 || isLive(ptr, this.#ownerGen)) && _trits[ptr] >= -40 && _trits[ptr] <= 40 && _trits[ptr] !== 0;
	}

	#storedKey(k) {
		k = String(k).replace(SIGIL_STRIP_RE, '');
		const p = this.#prefix || '', sp = (this.#meta && this.#meta.depth === 0) ? '' : p, cand = sp + k;
		const dict = Instance.stateOf(this.#store).dict;
		if (dict.has(cand)) return cand;
		if (k.indexOf('.') > 0) {
			const cut = k.indexOf('.'), rootCand = sp + k.slice(0, cut);
			if (dict.has(rootCand)) {
				const branch = rootCand + k.slice(cut);
				if (dict.has(branch)) return branch;
			}
			if (dict.has(k)) return k;
		}
		return cand;
	}

	#getChildNode(name, val, meta, t, ownerPtr) {
		const dict = Instance.stateOf(this.#store).dict, storedRef = dict.get(name);
		let node = storedRef != null ? Signal.deref(storedRef) : null;
		if (node) return node;
		let back = null;
		if (isKeyable(val) && val === t) back = ownerPtr;
		else if (isKeyable(val)) {
			for (let anc = this.#key || name.slice(0, name.lastIndexOf('.')); anc; anc = anc.slice(0, anc.lastIndexOf('.'))) {
				const anRef = dict.get(anc), an = anRef != null ? Signal.deref(anRef) : null;
				if (an && _values[an[PTR]] === val) { back = an[PTR]; break; }
			}
		}
		if (back !== null) { dict.set(name, refOf(back)); return Signal(back); }
		const fresh = mintField(val), childMeta = parse(name);
		if (childMeta && childMeta.depth === Infinity) _trits[fresh[PTR]] = a_axis(_trits[fresh[PTR]], childMeta.type === 'union' ? 1 : -1);
		dict.set(name, refOf(fresh[PTR]));
		adopt(ownerPtr, fresh[PTR]);
		return fresh;
	}

	#applyDepthOverride(nodePtr) {
		if (this.#layer && this.#layerDepth != null) this.#layer[nodePtr] = this.#layerDepth !== Infinity ? this.#layerDepth : 0;
	}

	#handleReactivity(t, k, name, meta) {
		const raw = t[k];
		if (this.#gone) return raw;
		const n = this.#getChildNode(name, raw, meta, t, this.#ownerPtr), val = get(n[PTR], true);
		if (meta.depth > 1 && isKeyable(val) && !isOpaqueValue(val)) {
			return reactive(val, {
				isRoot: false, nested: true, store: this.#store, key: name,
				meta: { ...meta, depth: meta.depth === Infinity ? Infinity : meta.depth - 1 },
				ownerPtr: n[PTR], ownerGen: n[GEN], _layer: this.#layer,
			});
		}
		return val;
	}

	#mutateField(t, k, name, v, meta, mirror = true) {
		const mark = inputMark();
		const r = this.#land(t, k, name, v, meta, mirror);
		inputCount(mark);
		return r;
	}

	#land(t, k, name, v, meta, mirror = true) {
		if (this.#frozen) throw new TypeError(`❄️ Cannot assign to frozen property "${name}".`);
		const st = Instance.stateOf(this.#store), dict = st.dict;
		let node = Signal.deref(dict.get(name)), layerDepth = null, pace = 0;
		if (isKeyable(v) && typeof v[PACE] === 'number') { pace = v[PACE]; v = v.value; }
		if (isKeyable(v) && typeof v[LAYER] === 'number') { layerDepth = v[LAYER]; v = v.value; }
		if (isKeyable(v) && typeof v[PACE] === 'number') { pace = v[PACE]; v = v.value; }
		const cBand = layerDepth != null ? (layerDepth >= 3 || layerDepth === Infinity ? 1 : layerDepth === 1 ? -1 : 0) : null;

		if (node) {
			const setter = _accessorSet.get(node[PTR]);
			if (setter) return setter.call(node, v), node;
			if (cBand != null) { _trits[node[PTR]] = c_axis(_trits[node[PTR]], cBand); this.#applyDepthOverride(node[PTR]); }
			if (pace !== 0) _speed[node[PTR]] = pace;
			if (isRunnable(node[PTR]) && !retypeConstant(node[PTR])) return;
			const oldV = _values[node[PTR]];
			if (is(oldV, v)) { st.proxies.delete(name); return; }
			_values[node[PTR]] = v;
			if (mirror) Reflect.set(t, k, v);
			if (Instance.dead(node)) return;
			settle(node[PTR], oldV, v, true);
			reconcileSubtree(this.#store, name, oldV, v);
			st.proxies.delete(name);
			if (st.cascade !== false) cascadeUp(this.#store, name);
			cleanupAtRest();
			return;
		}
		node = mintField(v);
		if (pace !== 0) _speed[node[PTR]] = pace;
		const freshMeta = parse(name);
		if (freshMeta) {
			if (cBand != null) { _trits[node[PTR]] = c_axis(_trits[node[PTR]], cBand); this.#applyDepthOverride(node[PTR]); }
			if (freshMeta.depth === Infinity) _trits[node[PTR]] = a_axis(_trits[node[PTR]], freshMeta.type === 'union' ? 1 : -1);
		}
		dict.set(name, refOf(node[PTR]));
		if (_classOf[node[PTR]] === 0) _classOf[node[PTR]] = _classOf[Instance.ptrOf(this.#store)];
		if (_tier[node[PTR]] === 0) _tier[node[PTR]] = _tier[Instance.ptrOf(this.#store)];
		if (!this.#gone) adopt(this.#ownerPtr, node[PTR]);
		if (mirror) Reflect.set(t, k, v);
		if (st.cascade !== false) cascadeUp(this.#store, name);
	}

	#api(t, k, r) {
		const s = this.#store;
		if (this.#isRoot && s != null && (s === t || !this.#handle) && k !== 'constructor' && k in Instance.prototype) {
			if (!this.#handle && (k === 'get' || k === 'set' || k === 'clear' || k === 'delete' || k === 'has')) {
				const b = (this.#bound ??= new Map());
				return b.getOrInsertComputed(k, () =>
					k === 'get'    ? (...a) => Instance.prototype._storeGet.apply(s, a) :
					k === 'set'    ? (...a) => Instance.prototype._storeSet.apply(s, a) :
					k === 'clear'  ? ()     => Instance.prototype.clear.call(s, true) :
					k === 'delete' ? (...a) => Instance.prototype.delete.apply(s, a) :
					                 (...a) => Instance.prototype._storeHas.apply(s, a)
				);
			}
			const v = this.#handle ? Reflect.get(s, k, s) : (typeof k === 'string' && DOOR_KEYS.has(k) ? Instance.door(s, k) : Reflect.get(Instance.prototype, k, s));
			if (typeof v !== 'function' || (typeof k === 'string' && DOOR_KEYS.has(k))) return v;
			return (this.#bound ??= new Map()).getOrInsertComputed(v, () => v.bind(s));
		}
		return Reflect.get(t, k, r);
	}

	#call(args) {
		const s = this.#store;
		return this.#handle ? s[CALL](...args) : Instance.prototype[CALL].call(s, ...args);
	}

	get(t, k, r) {
		if (_parkedHosts !== 0) this.#wake();
		if (k === 'then') return Reflect.get(t, k, r);
		if (typeof k === 'symbol') return this.#api(t, k, r);
		if (this.#storeGone && typeof k === 'string' && !(k in Instance.prototype)) return undefined;
		if (this.#frozen || this.#gone) return this.#api(t, k, r);
		if (this.#isRoot) {
			if (this.#declared?.has(k)) return Reflect.get(t, k, r);
			if (this.#prefix) {
				if (RESERVED.has(k)) return this.#api(t, k, r);

				if (this.#values) {
					const s = this.#store, sk = this.#storedKey(k);
					let v = unpend(Instance.read(s, sk));
					if (v === undefined && !this.#handle && typeof s === 'function')
						for (let C = getPrototypeOf(s); v === undefined && typeof C === 'function'; C = getPrototypeOf(C)) if (storeOf(C)) v = unpend(Instance.read(C, sk));
					return v;
				}
				const st = Instance.stateOf(this.#store), sk = this.#storedKey(k), ref = st.dict.get(sk);
				let node = ref != null ? Signal.deref(ref) : null;
				if (!node && k.indexOf('.') > 0) {
					const cut = k.indexOf('.'), rootSk = this.#storedKey(k.slice(0, cut));
					if (st.dict.has(rootSk)) {
						const branchSk = rootSk + k.slice(cut);
						if (!st.dict.has(branchSk)) {
							let view = Instance.read(this.#store, rootSk);
							for (const seg of k.slice(cut + 1).split('.')) { if (view == null) break; view = view[seg]; }
						}
						const r2 = st.dict.get(branchSk);
						node = r2 != null ? Signal.deref(r2) : null;
					}
				}
				/* A CLASS READS A KEY IT LACKS FROM THE CLASSES ABOVE (C-VALUES): `Fancy.$.theme` is Card's node until Fancy
				 * writes its own, as an inherited static is read; the door's set lands on the class it is written through. */
				if (!node && !this.#handle && typeof this.#store === 'function')
					for (let C = getPrototypeOf(this.#store); !node && typeof C === 'function'; C = getPrototypeOf(C)) {
						const up = storeOf(C) ? Instance.stateOf(C).dict.get(sk) : undefined;
						if (up != null) node = Signal.deref(up);
					}
				if (!node) node = storeLand(this.#store, sk, undefined);
				if (node) { try { track(node[PTR]); } catch (e) {} return bareHandle(node); }
				return node;
			}
			const meta = parse(k);
			if (meta) return this.#handleReactivity(t, k, k, meta);
			if (this.#handle && plainKeyOf(this, k) && (Instance.stateOf(this.#store).dict.has(k) || (_armingRuns !== 0 && _activePtr !== 0 && !(k in t)))) return this.#handleReactivity(t, k, k, plainMeta(k));   /* doc:C-SIGNALPROXY */
			return this.#api(t, k, r);
		}
		return this.#handleReactivity(t, k, `${this.#key}.${canonKey(k)}`, this.#meta);
	}

	set(t, k, v, r) {
		if (_parkedHosts !== 0) this.#wake();
		if (typeof k === 'symbol') return Reflect.set(t, k, v, r);
		if (this.#gone) return Reflect.set(t, k, v);
		if (this.#storeGone) this.#refuse(`write '${String(k)}'`);
		if (this.#frozen) throw new TypeError(`❄️ Cannot assign to frozen property "${k}".`);
		if (this.#isRoot && this.#prefix != null && typeof k === 'string' && !RESERVED.has(k) && !parse(k)) {
			const sk = this.#storedKey(k);
			Signal.batch(() => this.#mutateField(t, k, sk, v, this.#meta, false));
			return true;
		}
		if (this.#isRoot) {
			const meta = parse(k);
			if (meta) { Signal.batch(() => this.#mutateField(t, k, k, v, meta)); return true; }
			if (this.#handle && plainKeyOf(this, k) && !hasSetterAbove(t, k)) { Signal.batch(() => this.#mutateField(t, k, k, v, plainMeta(k))); return true; }   /* doc:C-SIGNALPROXY */
			return Reflect.set(t, k, v, r);
		}
		Signal.batch(() => this.#mutateField(t, k, `${this.#key}.${canonKey(k)}`, v, this.#meta));
		return true;
	}

	has(t, k) {
		if (_parkedHosts !== 0) this.#wake();
		return (this.#isRoot && Instance.stateOf(this.#store).dict.has(k)) || Reflect.has(t, k) || (this.#isRoot && this.#store !== t && k in Instance.prototype);
	}
	ownKeys(t) {
		if (_parkedHosts !== 0) this.#wake();
		return this.#isRoot ? [...new Set([...Reflect.ownKeys(t), ...Instance.stateOf(this.#store).dict.keys()])] : Reflect.ownKeys(t);
	}
	getOwnPropertyDescriptor(t, k) {
		if (_parkedHosts !== 0) this.#wake();
		if (this.#isRoot && !this.#declared?.has(k) && Instance.stateOf(this.#store).dict.has(k))
			return { enumerable: true, configurable: true, writable: true };
		return Reflect.getOwnPropertyDescriptor(t, k);
	}

	deleteProperty(t, k) {
		if (_parkedHosts !== 0) this.#wake();
		if (typeof k === 'symbol' || this.#gone) return Reflect.deleteProperty(t, k);
		if (this.#storeGone) return true;
		if (this.#frozen) throw new TypeError(`❄️ Cannot delete frozen property "${k}".`);
		if (this.#isRoot && this.#prefix != null && this.#store && typeof k === 'string') {
			const sk = this.#storedKey(k);
			return Instance.stateOf(this.#store).dict.has(sk) ? Instance.remove(this.#store, sk) : true;
		}
		if (this.#isRoot && this.#handle && plainKeyOf(this, k) && Instance.stateOf(this.#store).dict.has(k)) { Reflect.deleteProperty(t, k); return Instance.remove(this.#store, k); }   /* doc:C-SIGNALPROXY */
		const meta = this.#isRoot ? parse(k) : this.#meta, name = this.#isRoot ? k : `${this.#key}.${canonKey(k)}`, oldV = t[k];
		const ok   = Reflect.deleteProperty(t, k);
		if (ok && meta && this.#store && !(k in t)) {
			const st = Instance.stateOf(this.#store), ref = st.dict.get(name), n = ref != null ? Signal.deref(ref) : null;
			if (n) {
				if (this.#isRoot && !this.#declared?.has(k)) {
					e_axis(_trits[n[PTR]]) >= 0 ? n.detach() : n.dispose();
				} else {
					_values[n[PTR]] = undefined;
					settle(n[PTR], oldV, undefined, true);
					purgeQuorumChild(this.#store, name);
					if (meta.depth > 1 && (st.cascade ?? meta.type !== 'union')) cascadeUp(this.#store, name);
				}
			}
		}
		return ok;
	}

	defineProperty(t, k, desc) {
		if (_parkedHosts !== 0) this.#wake();
		if (this.#gone) return Reflect.defineProperty(t, k, desc);
		if (this.#storeGone) this.#refuse(`define '${String(k)}'`);
		if (this.#frozen) throw new TypeError(`❄️ Cannot define property "${k}" on a frozen signal.`);
		const ok = Reflect.defineProperty(t, k, desc);
		if (ok && typeof k !== 'symbol' && 'value' in desc) this.set(t, k, desc.value, t);
		return ok;
	}

	construct(t, args, nt) {
		if (_parkedHosts !== 0) this.#wake();
		if (this.#isRoot && this.#prefix != null && this.#store) {
			const p = this.#prefix, sp = (this.#meta && this.#meta.depth === 0) ? '' : p;
			const dict = Instance.stateOf(this.#store).dict, out = {};
			for (const key of dict.keys()) {
				if (key.indexOf('.') !== -1) continue;
				const m = parse(key);
				if (sp === '' ? m !== null : (!m || m.mode !== 'prefix' || canonOf(m) !== sp)) continue;
				const n = Signal.deref(dict.get(key));
				if (n) out[sp === '' ? key : m.name] = get(n[PTR], false);
			}
			return out;
		}
		return Reflect.construct(t, args, nt);
	}

	apply(t, thisArg, args) {
		if (_parkedHosts !== 0) this.#wake();
		const [arg1, arg2, arg3] = args;
		if (args.length === 0) return this.#isRoot ? (this.#owner ?? this.#store ?? t) : Reflect.apply(t, thisArg, args);
		if (this.#storeGone) {
			if (typeof arg1 === 'string' && arg2 === undefined) return undefined;
			this.#refuse(typeof arg1 === 'function' ? 'start an effect' : typeof arg1 === 'string' ? `write '${arg1}'` : 'write');
		}
		if (this.#isRoot && this.#store) {
			const prefix = this.#prefix || '', meta = this.#meta || parse(prefix || '$') || sigilMeta(prefix || '$');
			const dict   = Instance.stateOf(this.#store).dict;
			if (typeof arg1 === 'string') {
				const sk = this.#storedKey(arg1);
				if (arg2 === undefined) { const ref = dict.get(sk); return ref != null ? Signal.deref(ref) : undefined; }
				if (arg3 !== false) {
					const ref = dict.get(sk);
					if (ref == null) { this.#mutateField(t, sk, sk, arg2, meta); return this[PROXY_REF]; }
					const node = Signal.deref(ref);
					if (node && !isFrozen(node[PTR])) { silentSet(node[PTR], arg2); return this[PROXY_REF]; }
				}
				this.#mutateField(t, sk, sk, arg2, meta);
				return this[PROXY_REF];
			}
			if (typeof arg1 === 'function') {
				const { affect, cursor } = poleOf(meta), door = this[PROXY_REF], owner = this.#owner ?? undefined, home = this.#store;
				const body = function () {
					if (_activePtr !== 0 && _values[_activePtr] === body) _owner[_activePtr] = home;
					return arg1.call(owner ?? this, door);
				};
				const mint    = () => new Signal({ value: body, options: { cursor, affect, effect: arg2 ? 'pull' : 'push' } });
				const ambient = Signal.activeOwner();
				const minted  = (ambient !== undefined && ambient !== home) ? Signal.untrack(mint) : mint();
				if (!Instance.dead(minted)) { if (Instance.stateOf(home)?.refs) Instance._ownBy(home, minted[PTR]); else doorOwn(Instance.ptrOf(home), minted[PTR]); }
				return minted;
			}
			if (isKeyable(arg1) && !Array.isArray(arg1)) {
				const put = () => {
					for (const k of objKeys(arg1)) {
						const cleanKey = this.#storedKey(k.replace(SIGIL_STRIP_RE, ''));
						this.#mutateField(t, cleanKey, cleanKey, arg1[k], meta);
					}
				};
				this.#isUnion ? put() : Signal.batch(put);
				return this[PROXY_REF];
			}
		}
		if (this.#isRoot && this.#store) return this.#call(args);
		return t[CALL] ? t[CALL](...args) : Reflect.apply(t, thisArg, args);
	}
}

function resultProxy(value, depth, ownerPtr, ownerGen = _nodeGen[ownerPtr]) {
	if (!isKeyable(value) || depth <= 0 || isOpaqueValue(value)) return value;
	const band = _RESULT_PROXIES.get(value);
	if (band && band.ptr === ownerPtr && band.gen === ownerGen && band.depth === depth) return band.proxy;
	const proxy = new Proxy(value, {
		get(t, k, r) {
			const v = Reflect.get(t, k, r);
			return (depth > 1 && typeof k === 'string' && isKeyable(v) && !isOpaqueValue(v)) ? resultProxy(v, depth - 1, ownerPtr, ownerGen) : v;
		},
		set(t, k, v) {
			const ok = Reflect.set(t, k, v);
			if (ok && typeof k === 'string' && isLive(ownerPtr, ownerGen)) trigger(ownerPtr);
			return ok;
		},
		deleteProperty(t, k) {
			const ok = Reflect.deleteProperty(t, k);
			if (ok && typeof k === 'string' && isLive(ownerPtr, ownerGen)) trigger(ownerPtr);
			return ok;
		}
	});
	_RESULT_PROXIES.set(value, { ptr: ownerPtr, gen: ownerGen, depth, proxy });
	return proxy;
}

function reactive(target, ctx) {
	if (isKeyable(target) && (isExoticOpaque(target) || (!ctx.isRoot && ctx.store && isOpaqueValue(target)))) return target;
	if (!ctx.isRoot) {
		if (_proxySet.has(target)) return target;
		if (!ctx.store) { if (_deepCache.has(target)) return _deepCache.get(target); }
		else if (ctx.nested) {
			const hit = _storeNested.get(ctx.store)?.get(target);
			if (hit && !hit.isGone()) return hit[PROXY_REF];
		}
	}
	const traps = new ProxyTraps(ctx), proxy = new Proxy(target, traps);
	traps[PROXY_REF] = proxy;
	if (!ctx.isRoot) {
		if (!ctx.store) { _deepCache.set(target, proxy); _proxySet.add(proxy); }
		else if (ctx.nested) {
			_storeNested.getOrInsertComputed(ctx.store, () => new WeakMap()).set(target, traps);
			_proxySet.add(proxy);
		}
	}
	return proxy;
}

const layer = (depth, value) => ({ [LAYER]: depth, value });

const pace = (speed, value) => ({ [PACE]: speedByte(speed), value });

const REGISTRY = ø();
let _lateCompiler;

const storeOf = host => (host !== null && (typeof host === 'object' || typeof host === 'function') && host[REACTIVE_STORE] === host) ? host : undefined;

function markFreezable(host) {
	try {
		if (!$ownDesc(host, FREEZE_PROBE))
			defineProperty(host, FREEZE_PROBE, { value: 0, writable: true, enumerable: false, configurable: true });
	} catch (e) {}
}
function isReallyFrozen(host) {
	if (Reflect.isExtensible(host)) return false;
	const p = $ownDesc(host, FREEZE_PROBE);
	return p ? !p.writable : Object.isFrozen(host);
}

function adoptClass(C) {
	if (Instance.isSignal(C) || !Reflect.isExtensible(C)) return;
	Instance.adopt(C); markFreezable(C);
	if (storeOf(C)) _classOf[Instance.ptrOf(C)] = classId(C);
}

const _parkQueue = new Map();
let _parkTimer   = 0;
function _hasDisposeHook(K) { return !!(K && K.prototype) && handlersOf(K.prototype, '@dispose').length > 0; }

const CLEANUP_WARNED = new WeakSet();
function warnCleanup(K) {
	const who = typeof K === 'function' ? K : warnCleanup;
	if (CLEANUP_WARNED.has(who)) return;
	CLEANUP_WARNED.add(who);
	console.warn(`[Instance] ${typeof K === 'function' && K.name ? K.name + ': ' : ''}'@cleanup' is '@void' now, and still runs. Rename it: ['@void'](e) {}, or on('@void', fn).`);
}

function hasCleanupHook(K) { return !!(K && K.prototype) && handlersOf(K.prototype, '@void').length > 0; }

function fireCleanup(K, listeners, how, ref) {
	const ptr = Number(ref % ID_MULTIPLIER_BIGINT), gen = ref / ID_MULTIPLIER_BIGINT, vals = [how, ref, ptr, gen, K];
	const run = (f, what) => {
		try {
			const r = f.call(undefined, lifeEvent(null, '@void', '@void', null, vals));
			if (r && typeof r.then === 'function') r.then(null, e => console.warn('[Instance] @void' + what + ' rejected:', e));
		} catch (e) {
			console.warn('[Instance] @void' + what + ' error:', e);
		}
	};
	if (K && K.prototype) for (const f of handlersOf(K.prototype, '@void')) run(f, '()');
	if (listeners) for (const f of [...listeners]) run(f, ' listener');
}
function _parkSoon(el, sleep) {
	_parkQueue.set(el, _parkQueue.get(el) === true || sleep === true);
	if (_parkTimer === 0) _parkTimer = setTimeout(_parkNow, 0);
}
function _parkNow() {
	_parkTimer = 0;
	const els = [..._parkQueue];
	_parkQueue.clear();
	for (const [el, sleep] of els) {
		if (!el.isConnected) {
			try { if (Instance.park(el, sleep) && hasCleanupHook(el.constructor)) Instance.farewell(el, el.constructor); } catch (e) {}
		}
	}
}

_collectedHook = (K, epoch, ref) => {
	if (!K || !K.prototype) return;
	fireCleanup(K, null, 'collected', ref);
};

_unparkHook = el => {
	if (el === null || typeof el !== 'object') return;
	if (el.nodeType === 1 ? !el.isConnected : isTarget(el)) _parkSoon(el, false);
};

const disposedWrite = (el, name) => {
	const K = MINTED.get(el), n = K && K.name ? K.name : (el.localName || 'the element');
	throw new ReferenceError(`Cannot write '${String(name)}' on a disposed ${n}: dispose() ran on it, or on an element containing it, and its state is gone. Make a new one.`);
};

const DESCRIPTORS = JSDOM.DESCRIPTORS, BARE_ROW = JSDOM.BARE_ROW;
const [LANES, DESC, MEMO, WFALL, EMITS, IFACES, PRIVATE_CELLS, CONTRACTS] = Array.from({ length: 8 }, () => new WeakMap());
const toPropertyKey = k => Reflect.ownKeys({ [k]: 0 })[0];

function laneRun(host, name, policy, rest) {
	const byName = LANES.getOrInsertComputed(host, () => new Map());
	const st     = byName.getOrInsertComputed(name, () => ({ busy: null, queue: [], pending: null, has: false }));
	if (policy === 'async') { Promise.resolve(rest()).catch(() => {}); return; }
	if (st.busy) {
		if (policy === 'sync') st.queue.push(rest); else { st.pending = rest; st.has = true; }
		return;
	}
	const go = fn => {
		st.busy = Promise.resolve(fn()).catch(() => {}).then(() => {
			st.busy = null;
			if (policy === 'sync' && st.queue.length) return go(st.queue.shift());
			if (st.has) { st.has = false; return go(st.pending); }
		});
	};
	go(rest);
}

function _descEntry(host, name)      { return DESC.getOrInsertComputed(host, () => new Map()).getOrInsertComputed(name, () => ({ f: 0 })); }
function _hasDescBit(host, name, b)  { const r = DESC.get(host)?.get(name); return r !== undefined && (r.f & b) !== 0; }
function _setDescBit(host, name, b)  { _descEntry(host, name).f |= b; }
function _clrDescBit(host, name, b)  { const r = DESC.get(host)?.get(name); if (r) r.f &= ~b; }
function isSeeded(host, name)        { return _hasDescBit(host, name, F_SEEDED); }

function fieldFlags(host, name) {
	for (let o = host; o; o = getPrototypeOf(o)) {
		const r = DESC.get(o)?.get(name);
		if (r && r.w !== undefined) return r;
	}
	return null;
}
function seedKey(host, name) {
	defineProperty(host, name, bareDescriptor(name, false, true, host));
	_setDescBit(host, name, F_SEEDED);
}
function defineKey(host, name) {
	_clrDescBit(host, name, F_SEEDED);
	const row = fieldFlags(host, name) || BARE_ROW;
	const e = row.e != null ? row.e : typeof host === 'function', c = row.c != null ? row.c : true, d = $ownDesc(host, name);
	if (d && d.configurable && (d.enumerable !== e || !c)) defineProperty(host, name, bareDescriptor(name, e, c, host));
}
function describeHost(host, names, row) {
	const m = DESC.getOrInsertComputed(host, () => new Map());
	for (const n of names) {
		const prev = m.get(n);
		m.set(n, prev ? Object.assign(prev, row) : Object.assign({ f: 0 }, row));
		if (typeof host === 'function' || isSeeded(host, n)) continue;
		const d = $ownDesc(host, n);
		if (d && d.get && d.configurable && ((row.e != null && d.enumerable !== row.e) || row.c === false))
			try { defineProperty(host, n, bareDescriptor(n, row.e != null ? row.e : d.enumerable, row.c != null ? row.c : true, host)); } catch (e) {}
	}
	return host;
}

function tuneCell(host, ss, name) {
	const f = fieldFlags(host, name);
	if (!f || (f.t !== 0 && f.tier === undefined)) return;
	const h = Signal.deref(Instance.dictOf(ss)?.get(name));
	if (!h) return;
	if (f.t === 0) Signal.untracked(h);
	if (f.tier !== undefined) _tier[Instance.ptrOf(h)] = f.tier;
}
function forgetField(host, key) {
	if (typeof key !== 'string') return;
	const ss = storeOf(host), _dk = ss && Instance.dictOf(ss);
	if (!_dk || !_dk.has(key)) return;
	_clrDescBit(host, key, F_SEALED);
	try { Instance.write(ss, key, undefined); } catch (e) {}
}

function emitQueue(el) {
	if (el === null || (typeof el !== 'object' && typeof el !== 'function')) return { buf: [], waiters: [], done: true };
	return EMITS.getOrInsertComputed(el, () => ({ buf: [], waiters: [], done: false }));
}
function closeEmits(el) {
	const q = emitQueue(el);
	if (!q || q.done) return;
	q.done = true;
	while (q.waiters.length) q.waiters.shift()({ value: undefined, done: true });
}

const IFACE_TYPES = new Map([
	[Number, { t: 'number' }], [String, { t: 'string' }], [Boolean, { t: 'boolean' }],
	[Symbol, { t: 'symbol' }], [BigInt, { t: 'bigint' }], [Function, { t: 'function' }],
	[Object, { g: '[object Object]' }], [Array, { g: '[object Array]' }],
	[Date, { g: '[object Date]' }], [Map, { g: '[object Map]' }], [Set, { g: '[object Set]' }],
	[Promise, { g: '[object Promise]' }], [RegExp, { g: '[object RegExp]' }],
]);

const IFACE_NAMES = new Map([['null', null], ['undefined', undefined], ['object', Object]]);
for (const [C, r] of IFACE_TYPES) { IFACE_NAMES.set(C.name, C); if (r.t) IFACE_NAMES.set(r.t, C); }

function tokensOf(spec, where) {
	const list = [];
	for (const t of Array.isArray(spec) ? spec : [spec]) {
		let tok = t;
		if (typeof t === 'string') {
			if (!IFACE_NAMES.has(t)) throw new InstanceError(`${where} — '${t}' is not a known type token.`);
			tok = IFACE_NAMES.get(t);
		}
		if (!list.includes(tok)) list.push(tok);
	}
	return list.length === 1 ? list[0] : list;
}

const RE_DOCTAG = /^@(\w+)\s*([\s\S]*)$/, RE_IDENT = /^[\p{ID_Start}$_][\p{ID_Continue}$\u200c\u200d]*$/u;
function docShape(text) {
	const sections = [];
	let cur = null;
	const open = (s) => { sections.push(s); cur = s; return s; };
	const section = (cls, typedef, below) => ({ cls, typedef, below, props: [], implements: [], params: [], returns: undefined });
	const here = () => cur || open(section(null, null, true));
	const ident = (w) => RE_IDENT.test(w) ? w : null;

	const docType = (src, optional) => {
		let s = src.trim(), nullable = false;
		if (s.endsWith('=')) { optional = true; s = s.slice(0, -1).trim(); }
		if (s[0] === '?' && s.length > 1) { nullable = true; s = s.slice(1).trim(); }
		if (s[0] === '(' && s.endsWith(')')) s = s.slice(1, -1).trim();
		if (s === '' || s === '*' || s === 'any' || s === '?') return null;
		const out = [], parts = [];
		for (let i = 0, depth = 0, from = 0; i <= s.length; i++) {
			const ch = s[i];
			if (ch === '<' || ch === '(' || ch === '{' || ch === '[') depth++;
			else if (ch === '>' || ch === ')' || ch === '}' || ch === ']') depth--;
			else if ((ch === '|' && depth === 0) || i === s.length) { parts.push(s.slice(from, i)); from = i + 1; }
		}
		for (let part of parts) {
			part = part.trim();
			if (part[0] === '?') { nullable = true; part = part.slice(1).trim(); }
			else if (part[0] === '!') part = part.slice(1).trim();
			if (part === '') continue;
			if (part.endsWith('[]')) part = 'Array';
			else if (/^function\s*\(/.test(part)) part = 'Function';
			else if (part[0] === '{') part = 'Object';
			else if (part === 'void') part = 'undefined';
			else { const g = /^([\w$]+)\s*\.?\s*</.exec(part); if (g) part = g[1]; }
			if (!out.includes(part)) out.push(part);
		}
		if (nullable && !out.includes('null')) out.push('null');
		if (optional && !out.includes('undefined')) out.push('undefined');
		return out.length ? out : null;
	};
	for (const raw of text.replace(/^\/\*\*/, '').replace(/\*\/$/, '').split(/\r?\n/)) {
		const line = raw.replace(/^\s*\*+\s?/, '').trim();
		if (line[0] !== '@') continue;
		const m = RE_DOCTAG.exec(line), tag = m[1];
		let rest = m[2], type = null;
		if (rest[0] === '{') {
			let depth = 0, c = 0;
			for (; c < rest.length; c++) { if (rest[c] === '{') depth++; else if (rest[c] === '}' && --depth === 0) break; }
			type = rest.slice(1, c).trim(); rest = rest.slice(c + 1).trim();
		}
		const word = (/^(\[[^\]]*\]|[^\s]+)/.exec(rest) || ['', ''])[1];
		if (tag === 'class' || tag === 'constructor') { const nm = ident(word); if (nm) open(section(nm, null, false)); else cur = sections.find(x => x.below) || open(section(null, null, true)); }
		else if (tag === 'typedef') { const nm = ident(word); if (nm) open(section(null, nm, false)); }
		else if (tag === 'implements') { const nm = ident(type !== null ? type : word); if (nm) here().implements.push(nm); }
		else if (tag === 'property' || tag === 'prop' || tag === 'param' || tag === 'arg' || tag === 'argument') {
			let name = word, optional = false;
			if (name[0] === '[') { optional = true; name = name.slice(1, -1).split('=')[0].trim(); }
			if (!ident(name)) continue;
			const rest = type !== null && type.startsWith('...'), words = type === null ? null : docType(rest ? type.slice(3) : type, optional);
			if (tag === 'property' || tag === 'prop') here().props.push([name, words]);
			else here().params.push([name, words, rest]);
		}
		else if (tag === 'returns' || tag === 'return') here().returns = type === null ? null : docType(type, false);
	}
	return sections;
}

const DOC_SHAPES = new Map(), DOC_TYPEDEFS = new Map(), AMBIGUOUS = Symbol('ambiguous');
const RE_CLASS_BELOW = /^\s*(?:export\s+(?:default\s+)?)?(?:[a-z]+\s+)*?class\s+([\p{ID_Start}$_][\p{ID_Continue}$\u200c\u200d]*)/u;

const RE_MARKER = /\uE000(\d+)\uE001/g;
const RE_SCRIPT_TYPE = /^(?:module|(?:text|application)\/(?:x-)?(?:java|ecma)script)$/;
const DOC_SEEN = new WeakSet();
function docNote(map, name, entry) {
	const key = JSON.stringify([entry.props, entry.implements]), prior = map.get(name);
	if (prior === undefined) map.set(name, { key, props: entry.props, implements: entry.implements });
	else if (prior !== AMBIGUOUS && prior.key !== key) map.set(name, AMBIGUOUS);
}
function docContract(C) {
	const name = C.name;
	if (!name || !doc || !doc.scripts) return undefined;
	for (const sc of doc.scripts) {
		if (DOC_SEEN.has(sc)) continue;
		DOC_SEEN.add(sc);
		const type = (sc.type || '').trim().toLowerCase(), text = sc.text;
		if ((type && !RE_SCRIPT_TYPE.test(type)) || !text || text.indexOf('/**') < 0) continue;
		const C = Instance.Compiler, strip = C && C.stripComments;
		if (typeof strip !== 'function') continue;
		const { code, comments } = strip(text);
		for (const m of code.matchAll(RE_MARKER)) {
			const block = comments[Number(m[1])];
			if (!block.startsWith('/**') || block[3] === '/') continue;
			for (const sec of docShape(block)) {
				if (sec.typedef) docNote(DOC_TYPEDEFS, sec.typedef, sec);
				else if (sec.cls) docNote(DOC_SHAPES, sec.cls, sec);
				else { const b = RE_CLASS_BELOW.exec(code.slice(m.index + m[0].length)); if (b) docNote(DOC_SHAPES, b[1], sec); }
			}
		}
	}

	if (doc.createTreeWalker) {
		const walk = doc.createTreeWalker(doc, 128 );
		for (let node; (node = walk.nextNode());) {
			if (DOC_SEEN.has(node)) continue;
			DOC_SEEN.add(node);
			if (node.data.indexOf('@') < 0) continue;
			for (const sec of docShape(node.data)) {
				if (sec.typedef) docNote(DOC_TYPEDEFS, sec.typedef, sec);
				else if (sec.cls) docNote(DOC_SHAPES, sec.cls, sec);
			}
		}
	}
	const hit = DOC_SHAPES.get(name);
	if (hit === undefined) return undefined;
	if (hit === AMBIGUOUS) throw new InstanceError(`class ${name} — two doc blocks describe a class of this name and differ, and the kernel knows an uncompiled class by its name alone. Rename one, or compile the page.`);
	const inst = {};
	const take = (props, from) => {
		for (const [prop, words] of props) if (words !== null)
			inst[prop] = tokensOf(words.map(w => DOC_TYPEDEFS.has(w) ? 'Object' : w), `class ${name} — @property {${words.join('|')}} ${prop}${from}`);
	};
	for (const td of hit.implements) {
		const t = DOC_TYPEDEFS.get(td);
		if (t === undefined) throw new InstanceError(`class ${name} — @implements {${td}}: no @typedef of that name in the page's scripts.`);
		if (t === AMBIGUOUS) throw new InstanceError(`class ${name} — @implements {${td}}: two typedefs of that name differ.`);
		take(t.props, ` (@typedef ${td})`);
	}
	take(hit.props, '');
	return { inst, stat: {} };
}

let CONTRACT_GEN = 0;
function contractOf(C) {
	if (!C) return null;
	const hit = CONTRACTS.get(C);
	if (hit !== undefined && hit.gen === CONTRACT_GEN) return hit.c;
	const p = getPrototypeOf(C), base = p && p !== Function.prototype ? contractOf(p) : null;
	let own = IFACES.get(C);
	if (own === undefined && C.prototype && !Instance.hasFlag(C.prototype, F_LEVEL)) own = docContract(C);
	const c = own && base ? { inst: Object.assign({}, base.inst, own.inst), stat: Object.assign({}, base.stat, own.stat) } : (own || base || null);
	CONTRACTS.set(C, { gen: CONTRACT_GEN, c });
	return c;
}
function ifaceSnapshot(I) {
	const inst = {}, stat = {};
	try { Object.assign(inst, new I()); } catch (e) {}
	for (let C = I; C && C !== Function.prototype; C = getPrototypeOf(C))
		for (const [k, d] of entries(Object.getOwnPropertyDescriptors(C)))
			if (d.enumerable && !(k in stat)) stat[k] = d.value;
	return { inst, stat };
}

const _ohi = Function.prototype[Symbol.hasInstance];
function typeOk(v, token) {
	if (token === null || token === undefined) return v === token;
	const r = IFACE_TYPES.get(token);
	return !r ? (typeof token === 'function' ? _ohi.call(token, v) : true) : (r.t ? typeof v === r.t : _ots.call(v) === r.g);
}

function typeOkAny(v, want) {
	if (!Array.isArray(want)) return typeOk(v, want);
	for (let i = 0; i < want.length; i++) if (typeOk(v, want[i])) return true;
	return false;
}
const tokenWords = (want) => (Array.isArray(want) ? want : [want]).map(k => (k && k.name) || String(k)).join(' | ');
const valueKind = (v) => v === null ? 'null' : typeof v === 'object' ? _ots.call(v).slice(8, -1) : typeof v;
function ifaceGuard(receiver, prop, value) {
	const onClass  = typeof receiver === 'function';
	const contract = contractOf(onClass ? receiver : (receiver && receiver.constructor));
	if (!contract) return;
	const want = (onClass ? contract.stat : contract.inst)[prop];
	if (want === undefined || value === PENDING || value === POISONED || value === BLANK) return;
	if (typeOkAny(value, want)) return;
	throw new TypeError(`${(receiver.constructor && receiver.constructor.name) || 'class'}.${prop} expects ${tokenWords(want)}, got ${valueKind(value)}`);
}

const SIGNATURES = new WeakMap();

const tdz = (prop, C) => {
	throw new ReferenceError(`Cannot access static '${String(prop)}' of ${C.name || 'the class'} before it settles: a blocking async above it in the class body has not resolved. Write \`await ${C.name || 'the class'}\` first.`);
};
const unpend = (v, prop, receiver) => {
	if (v === BLANK) return undefined;
	if (v !== PENDING) return v;
	if (typeof receiver === 'function' && prop !== undefined) tdz(prop, receiver);
	return undefined;
};

const BARE_CACHE     = [new Map(), new Map(), new Map(), new Map()];
const DERIVED        = new WeakMap();
const ACCESSOR_NAMES = new Map();
const INTRINSIC_CLASS_KEYS = new Set(['prototype', 'name', 'length', 'constructor', 'fields', 'transitions', 'shadow', 'manifest']);

function bareDescriptor(name, enumerable, configurable, host) {
	const owner  = typeof host === 'function' ? host : undefined;
	const _cache = owner === undefined ? BARE_CACHE[(enumerable ? 2 : 0) + (configurable ? 1 : 0)] : undefined;
	let d = _cache && _cache.get(name);
	if (d) return d;

	d = {
		get() {
			const ss = storeOf(owner !== undefined ? owner : this);
			if (!ss) return undefined;
			const _dr = DERIVED.get(this);
			if (_dr && _dr.has(name)) return unpend(_dr.get(name).get.call(this), name, this);
			const _ref = Instance.dictOf(ss)?.get(name);
			if (typeof _ref === 'bigint') {
				const ptr = Number(_ref % ID_MULTIPLIER_BIGINT), gen = _ref / ID_MULTIPLIER_BIGINT;
				if (ptr > 0 && ptr < MAX_NODES && _nodeGen[ptr] === gen && _trits[ptr] !== 0) {
					const ao = _activePtr !== 0 ? _owner[_activePtr] : undefined;
					return unpend(get(ptr, ao === undefined || ao === ss), name, this);
				}
			}
			return undefined;
		},
		set(value) {
			if (typeof this === 'function' && this !== owner) {
				const row = fieldFlags(this, name) || BARE_ROW;
				if (!row.w && !row.c && !row.s)
					throw new TypeError("Assignment to constant field '" + name + "': one value for the hierarchy. Declare it `set` for one per class.");
				if (!storeOf(this)) adoptClass(this);
				_clrDescBit(this, name, F_SEALED);
				if (value === PENDING) seedKey(this, name);
				else defineProperty(this, name, bareDescriptor(name, row.e != null ? row.e : true, row.c != null ? row.c : true, this));
				this[name] = value;
				return;
			}
			if (_hasDescBit(this, name, F_SEALED)) throw new TypeError("Assignment to constant field '" + name + "'.");
			ifaceGuard(this, name, value);
			if (value !== PENDING && value !== POISONED && value !== BLANK && fieldFlags(this, name)?.w === false)
				_setDescBit(this, name, F_SEALED);
			const defining = value !== PENDING && value !== POISONED && isSeeded(this, name);
			if (defining) defineKey(this, name);
			const ss = storeOf(this);
			if (!ss && Instance.hasFlag(this, F_RELEASED)) disposedWrite(this, name);
			if (!ss) { defineProperty(this, name, { value, writable: true, enumerable: true, configurable: true }); return; }
			const _own = $ownDesc(this, name);
			if (_own && !_own.configurable && isReallyFrozen(this))
				throw new TypeError("Cannot assign to read only property '" + name + "': the object is frozen");
			const _dr = DERIVED.get(this);
			if (_dr && _dr.has(name)) {
				const dd = _dr.get(name);
				if (dd.node) { dd.node.set(value); return; }
				if (dd.set)  { dd.set.call(this, value); return; }
				throw new TypeError(`Cannot write derived field "${name}"`);
			}
			const _dw = Instance.dictOf(ss), fresh = !(_dw && _dw.has(name));
			Instance.write(ss, name, value);
			if (fresh || defining) tuneCell(this, ss, name);
		},
		enumerable: !!enumerable,
		configurable: !!configurable
	};
	if (_cache) _cache.set(name, d);
	return d;
}

const _ENGINE     = { on: false, treeBase: null, hp: null, ctors: new Map(), pairs: [] };
const _TAG_IFACES = new Map(), _IFACES = [];
const _EVT_PUMPS  = new WeakMap(), _EVT_SUBS = new WeakMap();
const _EVT_IFACE  = t =>
	/^mouse|^click$|^dblclick$|^contextmenu$/.test(t) ? 'MouseEvent' :
	/^key/.test(t) ? 'KeyboardEvent' : /^pointer/.test(t) ? 'PointerEvent' : /^touch/.test(t) ? 'TouchEvent' :
	/^focus/.test(t) ? 'FocusEvent' : /^drag|^drop$/.test(t) ? 'DragEvent' : /^transition/.test(t) ? 'TransitionEvent' :
	/^animation/.test(t) ? 'AnimationEvent' : t === 'wheel' ? 'WheelEvent' : t === 'input' ? 'InputEvent' :
	t === 'submit' ? 'SubmitEvent' : t === 'storage' ? 'StorageEvent' : t === 'hashchange' ? 'HashChangeEvent' :
	t === 'popstate' ? 'PopStateEvent' : 'Event';

const newPulse = () => new Signal(undefined, { entropy: 'pulse' });
const NO_HOOK  = () => {};

function _evtPump(target, evType) {
	const pumps = _EVT_PUMPS.getOrInsertComputed(target, () => new Map());
	let p = pumps.get(evType);

	if (p !== undefined && Instance.dead(p.node)) {
		p.retire();
		p = undefined;
	}
	if (p !== undefined) return p;

	const node = Signal.untrack(newPulse);
	const listener = e => {
		seeEvent(e, target);
		node.set(e);
	};

	p = { node, retire: null };
	p.retire = () => {
		try {
			removeListener(target, evType, listener);
		} catch (e) {}

		_EVT_PUMPS.get(target)?.delete(evType);
		if (_reaper !== null) _reaper.unregister(node);
		if (!Instance.dead(node)) node.dispose();
	};

	bindStream(node, target, { kind: 'leaf', type: evType });
	readerHooks(Instance.ptrOf(node), NO_HOOK, pumpLast(new WeakRef(target), evType, node));
	if (_reaper !== null) _reaper.register(target, { variant: refOf(Instance.ptrOf(node)), arena: _arenaSerial }, node);

	addListener(target, evType, listener);
	pumps.set(evType, p);
	return p;
}

function pumpLast(ref, evType, node) {
	return () => {
		const target = ref.deref();
		const pump = target === undefined ? undefined : _EVT_PUMPS.get(target)?.get(evType);

		if (pump !== undefined && pump.node === node) pump.retire();
		else if (!Instance.dead(node)) node.dispose();
	};
}

function _evtSubscribe(target, evType, fn) {
	const listener = function (e) { seeEvent(e, target); return fn.call(target, e, target); };
	addListener(target, evType, listener);
	let dead = false;
	const disposer = () => {
		if (dead) return; dead = true;
		removeListener(target, evType, listener);
		_EVT_SUBS.get(target)?.delete(disposer);
	};
	if (target && target.nodeType === 1) _EVT_SUBS.getOrInsertComputed(target, () => new Set()).add(disposer);
	return disposer;
}

const _specOf = x => x && x[EVT_HANDLE] ? x[EVT_HANDLE]
	: (typeof x === 'function' && typeof x[EVT_TYPE] === 'string') ? { kind: 'leaf', type: x[EVT_TYPE] } : null;

function _hSubscribe(spec, target, cb) {
	switch (spec.kind) {
		case 'leaf': {
			const cfg = spec.config;
			const fn  = !cfg ? cb : (e, t) => {
				for (const k in cfg) {
					if (k === 'target' || k === 'bubbles' || k === 'cancelable' || k === 'composed') continue;
					if (e[k] !== cfg[k]) return;
				}
				cb(e, t);
			};
			return _evtSubscribe(target, spec.type, fn);
		}
		case 'map':   { let i = 0; return _hSubscribe(spec.src, target, (v, t) => cb(spec.fn(v, i++), t)); }
		case 'sleep': {
			const ids = new Set();
			const off = _hSubscribe(spec.src, target, (v, t) => {
				const id = setTimeout(() => { ids.delete(id); cb(v, t); }, spec.ms);
				ids.add(id);
			});
			return () => { off(); for (const id of ids) clearTimeout(id); ids.clear(); };
		}
		case 'combine': {
			let a, b;
			const off1 = _hSubscribe(spec.src,   target, v => { a = v; cb(spec.fn(a, b), target); });
			const off2 = _hSubscribe(spec.other, target, v => { b = v; cb(spec.fn(a, b), target); });
			return () => { off1(); off2(); };
		}
		case 'chain': {
			let pend = null, has = false;
			const off1 = _hSubscribe(spec.src,   target, v => { pend = v; has = true; });
			const off2 = _hSubscribe(spec.other, target, v => {
				if (has) { const a = pend; has = false; pend = null; cb(spec.fn ? spec.fn(a, v) : [a, v], target); }
			});
			return () => { off1(); off2(); };
		}
	}
}

const _EVT_NODES = new WeakMap();

function _evtNode(target, spec) {
	if (spec.kind === 'leaf' && !spec.config) return _evtPump(target, spec.type).node;

	let byTarget = _EVT_NODES.get(spec);
	if (byTarget === undefined) {
		byTarget = new WeakMap();
		_EVT_NODES.set(spec, byTarget);
	}

	let node = byTarget.get(target);
	if (node !== undefined && !Instance.dead(node)) return node;

	node = Signal.untrack(newPulse);
	byTarget.set(target, node);

	bindStream(node, target, spec);
	nodeHooks(new WeakRef(target), spec, node, byTarget);
	if (_reaper !== null) _reaper.register(target, { variant: refOf(Instance.ptrOf(node)), arena: _arenaSerial }, node);
	return node;
}

function nodeHooks(ref, spec, node, byTarget) {
	const out = Instance.ptrOf(node);
	let parts = null;

	const first = () => {
		if (parts !== null) return;

		const target = ref.deref();
		if (target !== undefined) parts = Signal.untrack(() => _evtWire(target, spec, node, out));
	};

	const last = () => {
		const p = parts;
		parts = null;

		if (p !== null) {
			for (const stop of p) {
				try {
					stop();
				} catch (e) {}
			}
		}

		const target = ref.deref();
		if (target !== undefined) byTarget.delete(target);
		if (_reaper !== null) _reaper.unregister(node);
		if (!Instance.dead(node)) node.dispose();
	};

	readerHooks(out, first, last);
}

function _evtWire(target, spec, node, out) {
	const stops = [];

	const fx = fn => {
		_ownedFx = true;
		try { var e = new Signal.Effect(fn); } finally { _ownedFx = false; }
		adopt(out, Instance.ptrOf(e));
		stops.push(() => e.dispose());
	};

	switch (spec.kind) {

		case 'leaf': {
			const s = _evtNode(target, { kind: 'leaf', type: spec.type });
			const cfg = spec.config;

			fx(() => {
				const e = s.get();
				if (e === undefined) return;

				for (const k in cfg) {
					if (k === 'target' || k === 'bubbles' || k === 'cancelable' || k === 'composed') continue;
					if (e[k] !== cfg[k]) return;
				}
				node.set(e);
			});
			break;
		}

		case 'map': {
			const s = _evtNode(target, spec.src);

			fx(() => {
				const v = s.get();
				if (v !== undefined) node.set(spec.fn(v, _fires[out]));
			});
			break;
		}

		case 'sleep': {
			const s = _evtNode(target, spec.src);
			const ids = new Set();

			fx(() => {
				const v = s.get();
				if (v === undefined) return;

				const id = setTimeout(() => {
					ids.delete(id);
					if (!Instance.dead(node)) node.set(v);
				}, spec.ms);
				ids.add(id);
			});
			stops.push(() => {
				for (const id of ids) clearTimeout(id);
				ids.clear();
			});
			break;
		}

		case 'combine': {
			const a = _evtNode(target, spec.src);
			const b = _evtNode(target, spec.other);
			const mem = new Signal([undefined, undefined]);
			const fn = spec.fn || ((x, y) => [x, y]);

			adopt(out, Instance.ptrOf(mem));
			fx(() => {
				const va = a.get();
				const vb = b.get();
				if (va === undefined && vb === undefined) return;

				const m = Signal.untrack(() => mem.get());
				if (va !== undefined) m[0] = va;
				if (vb !== undefined) m[1] = vb;
				node.set(fn(m[0], m[1]));
			});
			stops.push(() => mem.dispose());
			break;
		}

		case 'chain': {
			const a = _evtNode(target, spec.src);
			const b = _evtNode(target, spec.other);
			const ap = Instance.ptrOf(a);
			const mem = new Signal(undefined);
			const fn = spec.fn || ((x, y) => [x, y]);

			adopt(out, Instance.ptrOf(mem));
			fx(() => {
				const va = a.get();
				const vb = b.get();

				if (va !== undefined) Signal.untrack(() => mem.set(va));
				if (vb !== undefined && _firedAt[ap] > _firedAt[out]) node.set(fn(Signal.untrack(() => mem.get()), vb));
			});
			stops.push(() => mem.dispose());
			break;
		}
	}

	return stops;
}

const EVT_TARGET = Symbol('Instance.event.target');
const _STREAM_VERBS = ø({
	map(fn)   { return streamOf(this, { kind: 'map',   src: this[EVT_HANDLE], fn }); },
	sleep(ms) { return streamOf(this, { kind: 'sleep', src: this[EVT_HANDLE], ms }); },

	combine(other, fn) {
		const o = otherSpec(this, other);
		return o === null ? this : streamOf(this, { kind: 'combine', src: this[EVT_HANDLE], other: o, fn });
	},

	chain(other, fn) {
		const o = otherSpec(this, other);
		return o === null ? this : streamOf(this, { kind: 'chain', src: this[EVT_HANDLE], other: o, fn });
	},
});

function bindStream(node, target, spec) {
	defineProperty(node, EVT_HANDLE, { value: spec, configurable: true });
	defineProperty(node, EVT_TARGET, { value: new WeakRef(target), configurable: true });

	for (const verb of ['map', 'sleep', 'combine', 'chain']) {
		defineProperty(node, verb, { value: _STREAM_VERBS[verb], writable: true, configurable: true, enumerable: false });
	}
	return node;
}

function streamOf(node, spec) {
	const target = node[EVT_TARGET].deref();
	if (target !== undefined) return _evtNode(target, spec);

	const gone = Signal.untrack(newPulse);
	gone.dispose();
	return gone;
}

function otherSpec(node, other) {
	const spec = _specOf(other);
	if (spec === null) return null;

	const ref = other[EVT_TARGET];
	if (ref !== undefined && ref.deref() !== node[EVT_TARGET].deref()) {
		throw new InstanceError('A stream combines with an event of its own target. To join two targets, read both streams in one effect.');
	}
	return spec;
}

const SIGNALS     = new WeakMap();
const SIGNAL_MARK = Symbol.for('Instance.signal');

function scopedSignal(target, value, key, options) {

	if (typeof value === 'string' && typeof key !== 'string' && claimTarget(key)) {
		const name = value;

		value = key;
		key = name;
	}

	if (typeof key !== 'string') {
		return new Signal.State(value);
	}

	const scope = kernelHost(target);

	if (!Instance.isSignal(scope)) {
		claimTarget(scope);
	}
	if (!Instance.isSignal(scope) || Instance.dead(scope)) {
		throw new InstanceError(
			`signal(value, '${key}'): a key files the signal under its scope, and this scope is no live node of the arena ` +
			`(the window, the document, an object the platform handed out without \`new\`, or one that is disposed). ` +
			`Without a key it is a cell of nobody's.`
		);
	}

	Instance.dictOf(scope);

	const made = new Signal.State(scope, value, key, options ?? {});

	if (claimTarget(value)) {
		Instance.own(scope, value);
	}

	return made;
}

function signalOf(target) {
	let own = SIGNALS.get(target);
	if (own !== undefined) return own;

	const cell = (value, key, options) => scopedSignal(target, value, key, options);

	own = new Proxy(cell, {
		get(fn, type) {
			if (typeof type !== 'string' || type === 'then' || type in fn) return Reflect.get(fn, type);
			return _evtPump(target, type).node;
		},

		has(fn, type) {
			return typeof type === 'string' ? type !== 'then' : type in fn;
		}
	});

	SIGNALS.set(target, own);
	return own;
}

function signalGet() {
	return signalOf(this);
}

function signalSet(v) {
	defineProperty(this, 'signal', { value: v, writable: true, configurable: true, enumerable: true });
}
signalGet[SIGNAL_MARK] = true;

if (typeof GLOBAL.EventTarget === 'function') {
	const proto = GLOBAL.EventTarget.prototype;
	const there = $ownDesc(proto, 'signal');

	if (there === undefined || (typeof there.get === 'function' && there.get[SIGNAL_MARK] === true)) {
		defineProperty(proto, 'signal', { get: signalGet, set: signalSet, enumerable: false, configurable: true });
	} else {
		console.warn("[Instance] EventTarget.prototype already has a 'signal' that is not Instance's, so target.signal is left as it is here. Click.on(target) is the same stream.");
	}
}

const TARGET_MARK = Symbol.for('Instance.target');

function targetDispose() {
	disposeTarget(this, 'manual');
}

function targetDisposeAsync() {
	return disposeTargetAsync(this);
}

function targetHook(gen) {
	return dataHook(this, gen);
}

function targetClassHook(gen) {
	return Instance[INSTANCE].call(this, gen);
}
targetDispose[TARGET_MARK] = targetDisposeAsync[TARGET_MARK] = targetHook[TARGET_MARK] = targetClassHook[TARGET_MARK] = true;

if (typeof GLOBAL.EventTarget === 'function') {
	const proto = GLOBAL.EventTarget.prototype;
	const verbs = [
		['dispose', targetDispose],
		['disposeAsync', targetDisposeAsync],
		[Symbol.dispose ?? Symbol.for('Instance.dispose.shim'), targetDispose],
		[Symbol.asyncDispose ?? Symbol.for('Instance.asyncDispose.shim'), targetDisposeAsync],
		[Symbol.for('Instance'), targetHook]
	];

	for (const [name, verb] of verbs) {
		const there = $ownDesc(proto, name);

		if (there === undefined || (typeof there.value === 'function' && there.value[TARGET_MARK] === true)) {
			defineProperty(proto, name, { value: verb, writable: true, configurable: true, enumerable: false });
		} else {
			console.warn(`[Instance] EventTarget.prototype already has a '${String(name)}' that is not Instance's, so a target's is left as it is here. Instance.dispose(target) is the same way out.`);
		}
	}

	const there = $ownDesc(GLOBAL.EventTarget, Symbol.for('Instance'));

	if (there === undefined || (typeof there.value === 'function' && there.value[TARGET_MARK] === true)) {
		defineProperty(GLOBAL.EventTarget, Symbol.for('Instance'), { value: targetClassHook, writable: true, configurable: true, enumerable: false });
	}
}

const _HANDLE_VERBS = ø({
	on(target, cb)     { return cb === undefined ? _evtNode(target, this[EVT_HANDLE]) : _hSubscribe(this[EVT_HANDLE], target, cb); },
	map(fn)            { return _mkHandle({ kind: 'map',     src: this[EVT_HANDLE], fn }); },
	combine(other, fn) { const o = _specOf(other); return o ? _mkHandle({ kind: 'combine', src: this[EVT_HANDLE], other: o, fn }) : this; },
	sleep(ms)          { return _mkHandle({ kind: 'sleep',   src: this[EVT_HANDLE], ms }); },
	chain(other, fn)   { const o = _specOf(other); return o ? _mkHandle({ kind: 'chain',   src: this[EVT_HANDLE], other: o, fn }) : this; },
});

function _mkHandle(spec, carrier) {
	const h = carrier || ø({});
	defineProperty(h, EVT_HANDLE, { value: spec, configurable: true });
	for (const k of ['on', 'map', 'combine', 'sleep', 'chain'])
		if (!(k in h) || carrier) defineProperty(h, k, { value: _HANDLE_VERBS[k], writable: true, configurable: true, enumerable: false });
	return h;
}

const KERNEL_LISTENERS = new WeakMap(), REMOVAL_WIRED = new WeakSet();
let kernelTarget = null;
const reportListenerError = typeof GLOBAL.reportError === 'function' ? err => GLOBAL.reportError(err) : err => console.error('[Instance] a listener threw:', err);

function kernelHost(target) {
	const node = target[REACTIVE_STORE];

	return node !== undefined && node !== null ? node : target;
}
function addListener(target, type, listener) {
	if (typeof target.addEventListener === 'function') { target.addEventListener(type, listener); return; }
	const list = KERNEL_LISTENERS.getOrInsertComputed(kernelHost(target), () => new Map()).getOrInsertComputed(type, () => []);
	if (!list.includes(listener)) list.push(listener);
}
function removeListener(target, type, listener) {
	if (typeof target.removeEventListener === 'function') { target.removeEventListener(type, listener); return; }
	const list = KERNEL_LISTENERS.get(kernelHost(target))?.get(type), at = list ? list.indexOf(listener) : -1;
	if (at >= 0) list.splice(at, 1);
}
function kernelDispatch(target, ev) {
	const list = KERNEL_LISTENERS.get(kernelHost(target))?.get(ev.type);
	if (list === undefined || list.length === 0) return !ev.defaultPrevented;
	const prev = kernelTarget;
	kernelTarget = target;
	try {
		for (const f of [...list]) {
			try { if (typeof f === 'function') f.call(target, ev); else if (f !== null && typeof f === 'object' && typeof f.handleEvent === 'function') f.handleEvent(ev); }
			catch (err) { reportListenerError(err); }
		}
	} finally { kernelTarget = prev; }
	return !ev.defaultPrevented;
}

const EVENT_BY_TYPE = new Map(), EVENT_HANDLERS = new WeakMap(), EVENT_SPECS = new WeakMap(), EVENT_ATTACHED = new WeakMap(), MINTED_EVENTS = new WeakSet();

const EVENT_OF_DISPOSER = new WeakMap();

function isEventNode(x) { return x !== null && typeof x === 'object' && MINTED_EVENTS.has(x); }

function eventClassOf(x) {
	const K = MINTED.get(x);
	if (K !== undefined) return K;
	if (typeof GLOBAL.Event !== 'function' || !(x instanceof GLOBAL.Event) || !Instance.isSignal(x)) return undefined;
	return EVENT_BY_TYPE.get(x.type) ?? Instance;
}

function brandEvent(ev, K, own) {
	const ptr = allocNode();
	_trits[ptr] = TRIT_STATE;
	Reflect.construct(Instance, [ptr, _nodeGen[ptr], ev], Signal);
	if (own) { setPrototypeOf(ev, K.prototype); MINTED_EVENTS.add(ev); MINTED.set(ev, K); }
	if (_reaper !== null) {
		const ref = refOf(ptr), farewell = K !== undefined && hasCleanupHook(K) ? K : undefined;
		_reaper.register(ev, farewell === undefined
			? { variant: ref, arena: _arenaSerial }
			: { refs: [ref], id: ref, leftAt: 0n, farewell, arena: _arenaSerial, event: true }, ev);
	}
	return ev;
}

function mintTarget(host, K) {
	const ptr = allocNode();

	_trits[ptr] = TRIT_STATE;
	_slotFlags[ptr] |= S_TARGET;
	Reflect.construct(Instance, [ptr, _nodeGen[ptr], host], Signal);
	_targets.set(ptr, new WeakRef(host));

	if (_reaper !== null) {
		const ref = refOf(ptr);
		const farewell = K !== undefined && hasCleanupHook(K) ? K : undefined;

		_reaper.register(host, farewell === undefined
			? { variant: ref, arena: _arenaSerial }
			: { refs: [ref], id: ref, leftAt: 0n, farewell, arena: _arenaSerial, event: true }, host);
	}

	return host;
}

function isTarget(x) {
	return Instance.isSignal(x) && !Instance.isZombie(x) && (_slotFlags[Instance.ptrOf(x)] & S_TARGET) !== 0;
}

function claimTarget(x) {
	if (x === null || typeof x !== 'object') {
		return false;
	}
	if (Instance.isSignal(x)) {
		return isTarget(x);
	}

	let made;

	try {
		made = getPrototypeOf(x)?.constructor;
	} catch (e) {
		return false;
	}
	if (typeof made !== 'function' || !TARGET_TRAPS.has(made)) {
		return false;
	}

	try {
		bornTarget(x, []);
	} catch (e) {
		console.warn('[Instance] a target was not made a node:', e);
		return false;
	}
	return isTarget(x);
}

function disposeTarget(host, how) {

	if (!claimTarget(host)) {
		return;
	}

	const proto = getPrototypeOf(host);
	const K = proto.constructor;
	const ref = Instance.refOf(host);
	const f = handlersOf(proto, '@dispose')[0];

	if (f !== undefined) {
		lifeOne(host, f, '@dispose', [how, ref, ø({ class: K, epoch: Instance.epoch })]);
	}
	disposeOwned(host);

	if (!isTarget(host)) {
		return;
	}

	unhearPlane(host, proto);
	endTarget(host);

	if (_reaper !== null) {
		_reaper.unregister(host);
	}
	Instance.release(host);
	fireCleanup(K, null, how, ref);
}

async function disposeTargetAsync(host) {
	if (!claimTarget(host)) {
		return;
	}

	const f = handlersOf(getPrototypeOf(host), '@disposeAsync')[0];

	if (f !== undefined) {
		await lifeOne(host, f, '@disposeAsync', []);
	}
	disposeTarget(host, 'async');
}

function endTarget(host) {
	const end = typeof host.close === 'function' ? host.close
		: typeof host.terminate === 'function' ? host.terminate
		: typeof host.abort === 'function' ? host.abort
		: null;

	if (end === null) {
		return;
	}
	try {
		const r = end.call(host);

		if (r && typeof r.then === 'function') {
			r.then(null, NO_HOOK);
		}
	} catch (e) {}
}

const OWNED_TARGETS = new WeakMap();
let _ownedTargets = 0;

function ownTarget(owner, target) {
	OWNED_TARGETS.getOrInsertComputed(owner, () => new Set()).add(target);
	_ownedTargets++;
}

function disposeOwned(owner) {
	if (_ownedTargets === 0) {
		return;
	}

	const owned = OWNED_TARGETS.get(owner);

	if (owned === undefined) {
		return;
	}
	OWNED_TARGETS.delete(owner);

	for (const target of owned) {
		try {
			disposeTarget(target, 'owner');
		} catch (e) {
			console.warn('[Instance] a target was not disposed with its owner:', e);
		}
	}
}

let _premortemHeard = 0;

function premortem(h, how) {
	const proto = getPrototypeOf(h);
	const declared = proto !== Instance.prototype && proto['@dispose'] !== Instance.prototype['@dispose'];

	if (!declared && _premortemHeard === 0) {
		return;
	}

	const self = PLANE_SELVES.get(h) ?? h;
	const vals = [how, Instance.refOf(h), ø({ class: h.constructor, epoch: Instance.epoch })];
	const f = declared ? handlersOf(proto, '@dispose')[0] : undefined;

	if (f !== undefined) {
		lifeOne(self, f, '@dispose', vals);
	}
	if (_premortemHeard === 0) {
		return;
	}

	const listeners = LC_LISTENERS.get(h)?.get('@dispose');

	if (listeners !== undefined) {
		for (const fn of [...listeners]) lifeOne(self, fn, '@dispose', vals);
	}
}

async function premortemAsync(h) {
	const proto = getPrototypeOf(h);
	const self = PLANE_SELVES.get(h) ?? h;

	if (proto !== Instance.prototype && proto['@disposeAsync'] !== Instance.prototype['@disposeAsync']) {
		const f = handlersOf(proto, '@disposeAsync')[0];

		if (f !== undefined) {
			await lifeOne(self, f, '@disposeAsync', []);
		}
	}
	if (_premortemHeard === 0) {
		return;
	}

	const listeners = LC_LISTENERS.get(h)?.get('@disposeAsync');

	if (listeners !== undefined) {
		for (const fn of [...listeners]) await lifeOne(self, fn, '@disposeAsync', []);
	}
}

function seeEvent(e, target) {
	if (e === null || typeof e !== 'object') return;
	if (!Instance.isSignal(e)) brandEvent(e, EVENT_BY_TYPE.get(e.type), false);
	mountEvent(e, target);
}

function mountEvent(ev, target) {
	if (Instance.hasFlag(ev, F_MOUNTED)) return;
	Instance.setFlag(ev, F_MOUNTED);
	const K = eventClassOf(ev);

	if (K !== undefined && K.prototype) {
		const f = handlersOf(K.prototype, '@mount')[0];
		if (f !== undefined) lifeOne(ev, f, '@mount', [target]);
	}
}

function eventMatches(e, cfg) {
	for (const k in cfg) {
		if (k === 'target' || k === 'bubbles' || k === 'cancelable' || k === 'composed') continue;
		if (e[k] !== cfg[k]) return false;
	}
	return true;
}

function isDataNode(x) {
	const node = x[REACTIVE_STORE] ?? x;

	return Instance.isSignal(node) && Instance.hasFlag(node, F_HANDLE);
}

function eventArgs(name, args) {
	let route = null, init = null, handler = null;
	const targets = [];
	for (const a of args) {
		if (typeof a === 'string') {
			if (route === null && DSL.isDirective(a)) { route = a; continue; }
			throw new TypeError(`[Instance] ${name}: an event takes a route ('@#target'), an init object, a target and a handler — not the string '${a}'.`);
		}
		if (typeof a === 'function') {

			if (isDataNode(a)) targets.push(a);
			else handler = a;
			continue;
		}
		if (a !== null && typeof a === 'object') {
			if (typeof a.dispatchEvent === 'function' || typeof a.addEventListener === 'function' || (typeof Node !== 'undefined' && a instanceof Node)) targets.push(a);
			else if (init === null) init = a;
		}
	}
	return { route, init, handler, targets };
}

function mintEvent(K, evType, Iface, args) {
	const { route, init, handler, targets } = eventArgs(K.name, args);
	const { target, ...rest } = init || {};
	const ev = new Iface(evType, { bubbles: true, cancelable: true, composed: true, ...rest });
	brandEvent(ev, K, true);
	if (handler !== null) EVENT_HANDLERS.set(ev, handler);
	EVENT_SPECS.set(ev, ø({ kind: 'leaf', type: evType, config: init }));
	const f = handlersOf(K.prototype, '@new')[0];
	if (f !== undefined) lifeOne(ev, f, '@new', [[init]]);
	return { ev, route, init, targets };
}

function defaultEventTarget(evType) { return doc ? (JSDOM.EVENTS.scope.has(evType) ? GLOBAL : doc) : GLOBAL; }

function dispatchTo(target, ev) {
	mountEvent(ev, target);
	return typeof target.dispatchEvent === 'function' ? target.dispatchEvent(ev) : kernelDispatch(target, ev);
}

function triggerEvent(ev, evType, route, init, targets) {
	const list = targets.slice();
	if (init && init.target != null) list.push(init.target);
	if (route !== null && doc) list.push(...DSL.targets(DSL.parse(route), doc));
	const named = route !== null || targets.length > 0 || (init != null && init.target != null);
	if (!named) list.push(defaultEventTarget(evType));
	for (const t of list) dispatchTo(t, ev);
}

function attachEvent(target, ev) {
	if (Instance.dead(ev)) throw new ReferenceError(`[Instance] ${(MINTED.get(ev) || {}).name || 'an event'}: this event was disposed; a disposed event cannot be attached (C-DISPOSE: its state is not there)`);
	const type = ev.type;
	let set = EVENT_ATTACHED.get(ev);
	if (set === undefined) EVENT_ATTACHED.set(ev, set = new Set());
	for (const a of set) if (a.target === target && a.type === type) return a.disposer;
	const a = { target, type, disposer: null };
	a.disposer = () => removeEventFrom(ev, target, type);
	EVENT_OF_DISPOSER.set(a.disposer, ev);
	set.add(a);
	if (typeof target.addEventListener === 'function') { wireRemoval(target); target.addEventListener(type, ev); }
	else addListener(target, type, ev);
	if (target.nodeType === 1) _EVT_SUBS.getOrInsertComputed(target, () => new Set()).add(a.disposer);
	return a.disposer;
}

function removeEventFrom(ev, target, type) {
	if (typeof target.removeEventListener === 'function') target.removeEventListener(type, ev);
	else { removeListener(target, type, ev); eventRemoved(ev, target, type); }
}

function eventRemoved(ev, target, type) {
	const set = EVENT_ATTACHED.get(ev);
	if (set === undefined) return;
	for (const a of set) {
		if (a.target !== target || a.type !== type) continue;
		set.delete(a);
		if (target.nodeType === 1) _EVT_SUBS.get(target)?.delete(a.disposer);
		const K = MINTED.get(ev);

		if (K !== undefined && K.prototype) {
			const f = handlersOf(K.prototype, '@unmount')[0];
			if (f !== undefined) lifeOne(ev, f, '@unmount', [target]);
		}
		return;
	}
}

function wireRemoval(target) {
	if (REMOVAL_WIRED.has(target)) return;
	REMOVAL_WIRED.add(target);
	const remove = target.removeEventListener;
	try {
		defineProperty(target, 'removeEventListener', { configurable: true, writable: true, enumerable: false, value: function (type, listener, options) {
			const r = remove.call(this, type, listener, options);
			const capture = typeof options === 'boolean' ? options : !!(options && options.capture);
			if (!capture && listener !== null && typeof listener === 'object' && EVENT_ATTACHED.has(listener)) eventRemoved(listener, this, type);
			return r;
		} });
	} catch (e) {}
}

function disposeEvent(ev, how) {
	if (!Instance.isSignal(ev) || Instance.dead(ev)) return;
	const K = MINTED.get(ev), ref = Instance.refOf(ev), set = EVENT_ATTACHED.get(ev);
	if (set !== undefined) for (const a of [...set]) removeEventFrom(ev, a.target, a.type);
	if (K !== undefined && K.prototype) {
		const f = handlersOf(K.prototype, '@dispose')[0];
		if (f !== undefined) lifeOne(ev, f, '@dispose', [how, ref, ø({ class: K, epoch: Instance.epoch })]);
	}
	if (_reaper !== null) _reaper.unregister(ev);
	tagForDisposal(Instance.ptrOf(ev)); Instance.mark(ev);
	fireCleanup(K, null, how, ref);
}

function eventClass(name, evType, CTX, Iface = CTX[_EVT_IFACE(evType)] || CTX.Event) {
	const proto = $create(Iface.prototype);
	for (const key of ['ref', 'ptr']) defineProperty(proto, key, $ownDesc(Instance.prototype, key));
	defineProperties(proto, {
		[EVT_HANDLE]: { get() { return EVENT_SPECS.get(this) ?? ø({ kind: 'leaf', type: this.type, config: null }); }, configurable: true },
		on:      { value: _HANDLE_VERBS.on,      writable: true, configurable: true },
		map:     { value: _HANDLE_VERBS.map,     writable: true, configurable: true },
		combine: { value: _HANDLE_VERBS.combine, writable: true, configurable: true },
		sleep:   { value: _HANDLE_VERBS.sleep,   writable: true, configurable: true },
		chain:   { value: _HANDLE_VERBS.chain,   writable: true, configurable: true },

		handleEvent: { value: function handleEvent(e) {
			const target = e.currentTarget ?? kernelTarget;
			seeEvent(e, target);
			mountEvent(this, target);
			const spec = EVENT_SPECS.get(this);
			if (spec !== undefined && spec.config !== null && spec.config !== undefined && !eventMatches(e, spec.config)) return;
			const fn = EVENT_HANDLERS.get(this);
			if (fn !== undefined) return fn.call(target, e, target);
		}, writable: true, configurable: true },
		[Symbol.for('Instance')]: { value: targetHook, writable: true, configurable: true },
		dispose:      { value: function dispose() { disposeEvent(this, 'manual'); }, writable: true, configurable: true },
		disposeAsync: { value: async function disposeAsync() {
			if (!Instance.isSignal(this) || Instance.dead(this)) return;
			const K = MINTED.get(this);
			if (K !== undefined && K.prototype) {
				const f = handlersOf(K.prototype, '@disposeAsync')[0];
				if (f !== undefined) await lifeOne(this, f, '@disposeAsync', []);
			}
			disposeEvent(this, 'async');
		}, writable: true, configurable: true },
		[Symbol.dispose ?? Symbol.for('Instance.dispose.shim')]:           { value: function () { this.dispose(); }, writable: true, configurable: true },
		[Symbol.asyncDispose ?? Symbol.for('Instance.asyncDispose.shim')]: { value: function () { return this.disposeAsync(); }, writable: true, configurable: true },
	});
	const Klass = function (...args) {

		if (typeof args[0] === 'string' && !DSL.isDirective(args[0])) return new Iface(args[0], args[1]);
		const own = new.target === undefined ? Klass : new.target;
		const made = mintEvent(own, evType, Iface, args);
		if (new.target !== undefined) triggerEvent(made.ev, evType, made.route, made.init, made.targets);
		return made.ev;
	};
	defineProperty(Klass, 'name', { value: name, configurable: true });
	defineProperty(Klass, 'prototype', { value: proto, writable: false, configurable: false, enumerable: false });
	defineProperty(proto, 'constructor', { value: Klass, writable: true, configurable: true, enumerable: false });
	setPrototypeOf(Klass, Instance);
	const leaf = ø({ kind: 'leaf', type: evType });
	defineProperties(Klass, {
		type:        { value: evType, configurable: true },
		[EVT_TYPE]:  { value: evType, configurable: true },
		[EVT_HANDLE]: { value: leaf, configurable: true },
		on:      { value: function on(target, fn) { return fn === undefined ? _evtPump(target, evType).node : _evtSubscribe(target, evType, fn); }, writable: true, configurable: true },

		of:      { value: function of(...args) { return mintEvent(this, evType, Iface, args).ev; }, writable: true, configurable: true },
		map:     { value: _HANDLE_VERBS.map.bind({ [EVT_HANDLE]: leaf }),     writable: true, configurable: true },
		combine: { value: _HANDLE_VERBS.combine.bind({ [EVT_HANDLE]: leaf }), writable: true, configurable: true },
		sleep:   { value: _HANDLE_VERBS.sleep.bind({ [EVT_HANDLE]: leaf }),   writable: true, configurable: true },
		chain:   { value: _HANDLE_VERBS.chain.bind({ [EVT_HANDLE]: leaf }),   writable: true, configurable: true },
		[Symbol.hasInstance]: { value: function (x) {
			if (x === null || typeof x !== 'object') return false;
			const C = MINTED.get(x);
			if (C !== undefined && MINTED_EVENTS.has(x)) { for (let c = C; c && c !== Function.prototype; c = getPrototypeOf(c)) if (c === this) return true; return false; }
			return this === Klass && x.type === evType && x instanceof Iface;
		}, configurable: true },
	});
	if (!EVENT_BY_TYPE.has(evType)) EVENT_BY_TYPE.set(evType, Klass);
	return Klass;
}

const _SUPER          = { on: false }, _NAMESPACES = new Map();
let _I18N             = null, _fxSeq = 0, _inOn = false, _ADOPT = null, _UPGRADE = null, _upgradeSel = null, COLLECTION_STATIC;
const _MINTED_GLOBALS = new Set(), APPS = new Map(), CUSTOM_TAGS = new Map();
/* The statics the kernel reads as plain data on a class (C-DEFINITION's #adoptStatics leaves them alone): the tag,
 * the sheet, the namespace, the app's global flag. */
const KERNEL_STATICS = new Set(['id', 'style', 'css', 'namespace', 'global', 'length', 'name', 'prototype']);

const CORE_TAGS       = new Set(['async', 'sync', 'static', 'email', 'tel', 'website', 'mailto', 'logout', 'reset', 'portal', 'intl', 'router', 'route', 'outlet']);
const _ARRAY_MUTATORS = new Set(['push', 'pop', 'shift', 'unshift', 'splice', 'sort', 'reverse', 'fill', 'copyWithin']);

const _IDX_GET = [], _NEG_GET = [];

const collGet = $ownDesc(WellKnownSymbols.prototype, ELEMENTS).get, collSet = $ownDesc(WellKnownSymbols.prototype, ELEMENTS).set;
function collOf(x) { const a = collGet.call(x); return Array.isArray(a) ? a : undefined; }
function indexGetter(i) { return _IDX_GET[i] || (_IDX_GET[i] = function () { const a = collOf(this); return a === undefined ? undefined : a[i]; }); }
function negGetter(i)   { return _NEG_GET[i] || (_NEG_GET[i] = function () { const a = collOf(this); return a === undefined ? undefined : a[a.length - i]; }); }

function layIndices(el) {
	const a = collOf(el), n = a === undefined ? 1 : a.length;
	try {
		for (let i = 1; i < n; i++) { const k = String(i); if (!hasOwn(el, k)) defineProperty(el, k, { get: indexGetter(i), configurable: true, enumerable: false }); }
		for (let i = 2; i <= n; i++) { const k = String(-i); if (!hasOwn(el, k)) defineProperty(el, k, { get: negGetter(i), configurable: true, enumerable: false }); }
		for (let i = Math.max(n, 1); hasOwn(el, String(i)); i++) delete el[String(i)];
		for (let i = Math.max(n + 1, 2); hasOwn(el, String(-i)); i++) delete el[String(-i)];
	} catch (e) {}
}

function setCollection(el, items) {
	collSet.call(el, items);
	layIndices(el);
}

function listOf(x) { const a = collOf(x); return a === undefined ? [x] : a.slice(); }

function gatherHolder(h) {
	const items = [];
	for (let i = 0; ; i++) { const k = String(i), d = $ownDesc(h, k); if (d === undefined || !('value' in d)) break; items.push(d.value); delete h[k]; }
	setCollection(h, items);
	return h;
}

let _holding = false;
const PLATFORM_LIST = new Set();
function isPlatformList(K) { for (let C = K; typeof C === 'function'; C = getPrototypeOf(C)) if (PLATFORM_LIST.has(C)) return true; return false; }
class SpeciesOf {
	#el; #method;
	constructor(el, method) { this.#el = el; this.#method = method; }
	get [Symbol.species]() {
		const el = this.#el, K = MINTED.get(el) ?? (el.nodeType === 1 ? _TAG_CLASS.get(el.localName) : undefined) ?? el.constructor;
		wksTell(el, '@@species', this.#method);
		const sp = K == null ? undefined : K[Symbol.species];
		return (sp === K && isPlatformList(K)) ? Collection : sp;
	}
}
const _ARRAY_VERBS    = new Map(
	getOwnPropertyNames(Array.prototype)
		.filter(n => typeof Array.prototype[n] === 'function' && n !== 'constructor' && n !== 'toString' && n !== 'toLocaleString' && !_ARRAY_MUTATORS.has(n))
		.map(n => [n, function (...a) {
			if (Instance.hasFlag(this, F_HANDLE)) throw new TypeError('[Instance] ' + n + '() is a collection\'s method: a handle is not a collection');
			const list = listOf(this);
			defineProperty(list, 'constructor', { value: new SpeciesOf(this, n), writable: true, configurable: true });
			_holding = true;
			try { var out = Array.prototype[n].apply(list, a); } finally { _holding = false; }
			return (out !== null && typeof out === 'object' && !Array.isArray(out) && out.nodeType === 1) ? gatherHolder(out) : out;
		}])
);
const _TAG_CLASS = new Map();

const _UNIQUE_IFACE = new Set(['a', 'caption', 'datalist', 'dl', 'fieldset', 'html', 'img', 'ol', 'optgroup', 'p', 'textarea', 'tr', 'ul']);
const _surface = (typeof GLOBAL.reportError === 'function') ? (err => GLOBAL.reportError(err)) : (err => setTimeout(() => { throw err; }, 0));

const XMLNS     = JSDOM.XMLNSW3C;
const CAMEL_SVG = JSDOM.ELEMENTS.svg.all.reduce((map, tag) => (/[A-Z]/.test(tag) && (map[tag.toLowerCase()] = tag), map), ø());

function createElement(tag, context) {
	if (!doc) return {};
	tag = context === 'svg' ? (CAMEL_SVG[tag.toLowerCase()] || tag) : tag.toLowerCase();
	return (!context || context === 'html') ? doc.createElement(tag) : doc.createElementNS(XMLNS[context] || XMLNS.html, tag);
}

function nativeField(host, names, what) {

	const off = typeof host === 'function' ? isDataNode(host) : host.nodeType !== 1;

	if (off) {
		const K = getPrototypeOf(host)?.constructor;

		throw new InstanceError(
			`class ${(typeof K === 'function' && K.name) || '(anonymous)'}: ${what} on '${String(names[0])}' is not built for a class whose objects never enter the document. ` +
			`There a field is JavaScript's own, and a sigiled one on a reactive class is its key: write it bare.`
		);
	}
	if (typeof host === 'function') return;
	for (const name of names) {
		if (INTRINSIC(host, name)) {
			const K = MINTED.get(host);
			throw new InstanceError(
				`class ${(K && K.name) || '(anonymous)'}: '${name}' is the element's own member, so ${what} ` +
				`cannot land there; it would go through the platform's setter, and the field would never be state. Rename the field (C-NATIVENAME).`
			);
		}
	}
}

const isAcc       = p => typeof p === 'string' && /^(?:\${1,2}|Δ{1,2}|Σ{1,2}|Φ{1,2}|@|ψ)$/.test(p);   /* `ø` retired 30 Nov 2026 */
const isRK        = p => typeof p === 'string' && /^[$ΔΣ@Φ]/.test(p) && !isAcc(p);
const HANDLE_LANE = /^(\$\$?|ΣΣ|ΔΔ|ΦΦ|[ΣΔΦ]|)\./;
const doorOf      = (ss, pfx) => Instance.door(ss, (pfx === '' || pfx === 'Φ') ? '$' : pfx === 'ΦΦ' ? '$$' : pfx);

const _PRISTINE = new WeakMap();
function registerPristine(element, tagProto, tagParent) { _PRISTINE.set(element, { proto: tagProto, parent: tagParent, cache: null }); }
function INTRINSIC(element, name) {
	const p = _PRISTINE.get(element);
	if (!p) return name in element;
	const c = p.cache || (p.cache = new Map());
	let hit = c.get(name);
	if (hit === undefined) {
		hit = !!$ownDesc(p.proto, name);
		if (!hit) { for (let q = p.parent; q && !hit; q = getPrototypeOf(q)) hit = !!$ownDesc(q, name); }
		c.set(name, hit);
	}
	return hit;
}

const BINDINGS = new WeakMap();
function bindNative(element, prop, handle, iface) {
	const reg  = BINDINGS.getOrInsertComputed(element, () => new Map());
	const prev = reg.get(prop);
	if (prev) { try { prev.dispose(); } catch (e) {} }
	_ownedFx = true;
	try { var eff = new Signal.Effect(() => {
		try { var v = handle.get(); } catch (e) { return; }
		Reflect.set(iface, prop, v, element);
	}); } finally { _ownedFx = false; }
	reg.set(prop, eff);
	return true;
}

const [LEVELS_OF, HOOKS_RUN, ROLES, OVERRIDES, METHOD_ROWS, FIELD_OVERRIDES, HANDLER_LISTS] = Array.from({ length: 7 }, () => new WeakMap());
const ASYNC_UNMOUNT_WARNED = new WeakSet();
function levelsOf(leaf) {
	return LEVELS_OF.getOrInsertComputed(leaf, () => {
		const lv = [];
		for (let p = leaf && leaf.prototype; p && p !== Object.prototype; p = getPrototypeOf(p))
			if (Instance.hasFlag(p, F_LEVEL)) lv.unshift(p);
		return lv;
	});
}
function sigilParseSafe(name) { try { return parse(name); } catch (e) { return null; } }
function depthOf(cursor)      { return cursor === 'deep' ? Infinity : cursor === 'shallow' ? 1 : 0; }
function roleOf(proto, name)  { return ROLES.get(proto)?.get(name); }
function overrides(proto, nm) { const s = OVERRIDES.get(proto); return s !== undefined && s.has(nm); }

function memberRow(p, n, d) {
	return METHOD_ROWS.get(p)?.get(n) ?? { kind: null, row: { c: !!d.configurable, w: 'value' in d ? !!d.writable : typeof d.set === 'function' } };
}
function checkFieldOverrides(element, proto) {
	const names = FIELD_OVERRIDES.get(proto);
	FIELD_OVERRIDES.delete(proto);
	for (const n of names) {
		if (!(n in element)) {
			const K = proto.constructor;
			throw new InstanceError(`class ${(K && K.name) || '(anonymous)'}: \`@override ${String(n)}\` overrides nothing: no class above it declares '${String(n)}'.`);
		}
	}
}

const SUPER_WARNED = new WeakSet();
function handlersOf(proto, key) {
	const lists = HANDLER_LISTS.getOrInsertComputed(proto, () => new Map());

	return lists.getOrInsertComputed(key, () => {
		const base = Instance.prototype[key];

		for (let p = proto; p && p !== Object.prototype; p = getPrototypeOf(p)) {
			let d = $ownDesc(p, key);

			if (key === '@void' && !d && (d = $ownDesc(p, '@cleanup')) && typeof d.value === 'function') warnCleanup(p.constructor);

			if (d && typeof d.value === 'function' && !d.value.__lcFan && d.value !== base) {
				if (!SUPER_WARNED.has(d.value) && !overrides(p, key)) superWarn(p, key, d.value, base);
				return [d.value];
			}

			if (overrides(p, key) || (key === '@void' && overrides(p, '@cleanup'))) break;
		}

		return [];
	});
}

function superWarn(p, key, fn, base) {
	SUPER_WARNED.add(fn);

	for (let q = getPrototypeOf(p); q && q !== Object.prototype && q !== Instance.prototype; q = getPrototypeOf(q)) {
		const d = $ownDesc(q, key);
		if (!d || typeof d.value !== 'function' || d.value.__lcFan || d.value === base) continue;

		let text = '';
		try {
			text = Function.prototype.toString.call(fn);
		} catch (e) {
			return;
		}
		if (/\bsuper\b/.test(text)) return;

		const K = p.constructor;
		const Q = q.constructor;
		const k = String(key);
		console.warn(`[Instance] ${(K && K.name) || 'a class'}: ['${k}'] replaces ${(Q && Q.name) || 'its parent'}'s and never calls super[e](e), so ${(Q && Q.name) || 'the parent'}'s no longer runs. Call it, or write @override before the member to drop it on purpose.`);
		return;
	}
}

function cancelEvent(e) {
	if (e !== null && typeof e === 'object' && typeof e.preventDefault === 'function') e.preventDefault();
}

let _momentHost = null;

let settleRecords = () => {};
function runHandlers(self, list, key, args) {
	const host = _momentHost;
	_momentHost = self;
	try {
		if (list.length === 1) {
			try {
				const r = list[0].call(self, ...args);
				if (r === false) cancelEvent(args[0]);
				return r;
			} catch (e) {
				console.warn(`[Instance] ${key}() error:`, e);
				return;
			}
		}
		const waits = [];
		for (const f of list) {
			try {
				const r = f.call(self, ...args);
				if (r === false) cancelEvent(args[0]);
				else if (r && typeof r.then === 'function') waits.push(r);
			} catch (e) {
				console.warn(`[Instance] ${key}() error:`, e);
			}
		}
		if (waits.length) return Promise.allSettled(waits).then(rs => {
			for (const r of rs) if (r.status === 'rejected') console.warn('[Instance] ' + key + ' rejected:', r.reason);
		});
	} finally { _momentHost = host; }
}

const LifeBase = typeof GLOBAL.Event === 'function' ? GLOBAL.Event : class { constructor(type) {} };

function _atPrimitive(hint) {
	if (hint === 'number') return NaN;
	const at = this.at;
	return typeof at === 'string' ? at : Object.prototype.toString.call(this);
}
const LIFE_INIT  = Object.freeze({ bubbles: false, cancelable: false, composed: false });
const ROUTE_INIT = Object.freeze({ bubbles: false, cancelable: true,  composed: false });
class LifecycleEvent extends LifeBase {
	#type;
	#target;
	#current;

	constructor(type, target, current, init = LIFE_INIT) {
		super(type, init);
		this.#type = type;
		this.#target = target;
		this.#current = current;
	}

	get type()          { return this.#type; }
	set type(v)         { this.#type = String(v); }
	get target()        { return this.#target; }
	get currentTarget() { return this.#current; }
	get srcElement()    { return this.#target; }
	[Symbol.toPrimitive](hint) { return _atPrimitive.call(this, hint); }
}

class RouteEvent extends LifecycleEvent {
	#controller = null;
	#unhook = null;

	constructor(type, target, current) {
		super(type, target, current, ROUTE_INIT);
	}

	get signal() {
		if (this.#controller === null) {
			this.#controller = new AbortController();
			this.#unhook = routeAbortOn(this.#controller, this.currentTarget, this.to);
		}

		return this.#controller.signal;
	}

	settled() {
		if (this.#unhook !== null) {
			this.#unhook();
			this.#unhook = null;
		}
	}
}

function routeAbortOn(controller, el, to) {
	const abort = () => controller.abort();
	const hooked = [];

	for (const x of [el, to]) {
		if (x === null || typeof x !== 'object' || !MINTED.has(x)) continue;

		if (Instance.hasFlag(x, F_RELEASED)) {
			abort();
			continue;
		}

		x.on('@dispose', abort);
		hooked.push(x);
	}

	return () => {
		for (const x of hooked) {
			try {
				x.off('@dispose', abort);
			} catch (e) {}
		}
	};
}

const LIFE = new Map([
	['@new',              { type: 'new',              names: ['args'],                              up: false }],
	['@insertion',        { type: 'insertion',        names: ['to', 'from', 'count'],               up: true }],
	['@mount',            { type: 'mount',            names: ['to'],                                up: true }],
	['@move',             { type: 'move',             names: ['from', 'to'],                        up: true }],
	['@adopted',          { type: 'adopted',          names: ['from', 'to'],                        up: false }],
	['@rendered',         { type: 'rendered',         names: [],                                    up: true }],
	['@attributeChanged', { type: 'attributeChanged', names: ['name', 'oldValue', 'newValue'],      up: false }],
	['@removal',          { type: 'removal',          names: ['from'],                              up: true }],
	['@unmount',          { type: 'unmount',          names: ['from'],                              up: false }],
	['@disposeAsync',     { type: 'disposeAsync',     names: [],                                    up: false }],
	['@dispose',          { type: 'dispose',          names: ['how', 'ref', 'context'],             up: false }],
	['@void',             { type: 'void',             names: ['how', 'ref', 'ptr', 'gen', 'klass'], up: false }],

	['@@iterator',           { type: '@iterator',           names: [],                       up: false }],
	['@@asyncIterator',      { type: '@asyncIterator',      names: [],                       up: false }],
	['@@hasInstance',        { type: '@hasInstance',        names: ['value', 'result'],      up: false }],
	['@@toPrimitive',        { type: '@toPrimitive',        names: ['hint'],                 up: false }],
	['@@toStringTag',        { type: '@toStringTag',        names: [],                       up: false }],
	['@@isConcatSpreadable', { type: '@isConcatSpreadable', names: [],                       up: false }],
	['@@unscopables',        { type: '@unscopables',        names: [],                       up: false }],
	['@@species',            { type: '@species',            names: ['method'],               up: false }],
	['@@search',             { type: '@search',             names: ['query'],                up: false }],
	['@@match',              { type: '@match',              names: ['query'],                up: false }],
	['@@matchAll',           { type: '@matchAll',           names: ['query'],                up: false }],
	['@@replace',            { type: '@replace',            names: ['query', 'replacement'], up: false }],
	['@@split',              { type: '@split',              names: ['query'],                up: false }],
	['@@dispose',            { type: '@dispose',            names: [],                       up: false }],
	['@@asyncDispose',       { type: '@asyncDispose',       names: [],                       up: false }],
]);

const W3C = new Map([
	['@insertion',        { name: 'connectedCallback',        args: false }],
	['@removal',          { name: 'disconnectedCallback',     args: false }],
	['@move',             { name: 'connectedMoveCallback',    args: false }],
	['@adopted',          { name: 'adoptedCallback',          args: true }],
	['@attributeChanged', { name: 'attributeChangedCallback', args: true }],
]);

function lifeEvent(current, key, at, about, vals) {
	const life = LIFE.get(key);
	const ev = new LifecycleEvent(life.type, about ?? null, current ?? null);

	brandEvent(ev, undefined, false);
	ev.at = at;

	for (let i = 0; i < life.names.length; i++) {
		const v = vals[i];
		ev[life.names[i]] = v === undefined ? null : v;
	}

	return ev;
}

function lifeCall(fn, self, key, at, about, vals, match, waits, what) {
	try {
		const e = lifeEvent(self, key, at, about, vals);
		let r;

		if (key === '@new') r = fn.call(self, e, ...vals[0]);
		else if (match !== undefined) r = fn.call(self, e, match);
		else r = fn.call(self, e);

		if (r && typeof r.then === 'function') waits.push(r);
	} catch (err) {
		console.warn(`[Instance] ${key}${what} error:`, err);
	}
}

function lifeDone(waits, key) {
	if (waits.length < 2) return waits[0];

	return Promise.allSettled(waits).then(rs => {
		for (const r of rs) {
			if (r.status === 'rejected') console.warn('[Instance] ' + key + ' rejected:', r.reason);
		}
	});
}

function lifeOne(self, fn, key, vals) {
	const waits = [];
	const host = _momentHost;

	_momentHost = self;
	try {
		lifeCall(fn, self, key, key, self, vals, undefined, waits, '()');
	} finally {
		_momentHost = host;
	}

	return waits[0];
}

function lifeClass(el, proto, key, vals, waits, own) {
	const first = own ?? handlersOf(proto, key)[0];
	const plane = planeOf(proto);

	if (first !== undefined) lifeCall(first, el, key, key, el, vals, undefined, waits, '()');
	if (plane === NO_PLANE) return;

	const ks = plane.life === null ? undefined : plane.life.get(key);
	if (ks !== undefined) {
		const was = key === '@removal' ? vals[0] : undefined;

		for (let i = 0; i < ks.length; i++) {
			if (!DSL.holds(el, ks[i].pk, was)) continue;

			const f = ownHandler(el, ks[i].key) ?? handlersOf(proto, ks[i].key)[0];
			if (f !== undefined) lifeCall(f, el, key, ks[i].key, el, vals, undefined, waits, '()');
		}
	}

	const f = plane.w3c === null ? undefined : plane.w3c.get(key);
	if (f !== undefined) {
		try {
			const r = W3C.get(key).args ? f.apply(el, vals) : f.call(el);
			if (r && typeof r.then === 'function') waits.push(r);
		} catch (err) {
			console.warn(`[Instance] ${W3C.get(key).name}() error:`, err);
		}
	}
}

const LIFE_UP = new Set(), LC_UP = new WeakMap();

function lifeMatch(a, node, pk, was) {
	if (was === undefined) return DSL.matches(a, node, pk);

	const d = pk.deleg;
	return d.index === null && d.simple && (!d.child || was === a) && node.matches(d.sel);
}

function lifeUp(el, key, vals) {
	const was = key === '@removal' ? vals[0] : undefined;
	const host = _momentHost;
	let waits = null;

	for (let a = was !== undefined ? was : el.parentElement; a !== null && a !== undefined && a.nodeType === 1; a = a.parentElement) {
		const ls = LC_UP.get(a)?.get(key);
		let ks;

		if (MINTED.has(a)) {
			const up = planeOf(getPrototypeOf(a)).up;
			ks = up === null ? undefined : up.get(key);
		}
		if (ks === undefined && ls === undefined) continue;

		_momentHost = a;
		try {

			if (ks !== undefined) {
				for (let i = 0; i < ks.length; i++) {
					if (!lifeMatch(a, el, ks[i].pk, was) || !DSL.holds(a, ks[i].pk)) continue;

					const f = ownHandler(a, ks[i].key) ?? handlersOf(getPrototypeOf(a), ks[i].key)[0];
					if (f !== undefined) lifeCall(f, a, key, ks[i].key, el, vals, el, waits ??= [], '()');
				}
			}

			if (ls !== undefined) {
				for (const r of [...ls]) {
					if (lifeMatch(a, el, r.pk, was) && DSL.holds(a, r.pk)) lifeCall(r.fn, a, key, r.at, el, vals, el, waits ??= [], ' listener');
				}
			}
		} finally {
			_momentHost = host;
		}
	}

	if (waits !== null) {
		for (const w of waits) w.then(null, err => console.warn('[Instance] ' + key + ' rejected:', err));
	}
}

function rowOfName(name) {
	const m = sigilParseSafe(name);
	return m !== null && m.mode === 'prefix' ? { canon: m.canonKey, affect: m.affect, cursor: m.cursor } : { canon: name, affect: 'union', cursor: 'atomic' };
}
function _mintMemo(host, ss, name, fn, row, slotRow, volatile) {
	const handle = new Signal.Computed(function (lens, ...args) { return fn.apply(host, args); },
		{ union: row.affect === 'union', depth: depthOf(row.cursor), volatile: !!volatile });
	Instance.own(host, handle);
	if (ss) adopt(Instance.ptrOf(host), Instance.ptrOf(handle));   /* doc:C-OWNER — the memo's owner is its host */
	if (ss) Instance.dictOf(ss).set(row.canon, handle.ref);
	defineProperty(host, name, {
		value: handle,
		enumerable: slotRow && slotRow.e != null ? slotRow.e : false,
		configurable: slotRow && slotRow.c != null ? slotRow.c : true,
		writable: slotRow && slotRow.w != null ? slotRow.w : true
	});
	return handle;
}

function accessorsOf(leafClass) {
	let list = ACCESSOR_NAMES.get(leafClass);
	if (list) return list;
	const protos = [], seen = new Set(['constructor']);
	for (let proto = leafClass.prototype; proto && proto !== Object.prototype; proto = getPrototypeOf(proto)) protos.unshift(proto);
	list = [];
	for (const proto of protos) {
		for (const name of getOwnPropertyNames(proto)) {
			if (seen.has(name)) continue;
			const d = $ownDesc(proto, name);
			if (!d) continue;
			const declared = roleOf(proto, name);
			if (declared !== undefined && declared.role === 'computed' && typeof d.value === 'function') {
				seen.add(name);
				const row = rowOfName(name);
				list.push({ name, kind: 'memo', canon: row.canon, affect: row.affect, cursor: row.cursor, volatile: !!declared.volatile, row: declared.row, fn: d.value });
				continue;
			}
			if (typeof d.get !== 'function') continue;
			seen.add(name);
			const m = sigilParseSafe(name);
			if (m && m.mode === 'prefix') list.push({ name, kind: 'computed', canon: m.canonKey, affect: m.affect, cursor: m.cursor, get: d.get, set: d.set || null });
			else if (typeof d.set === 'function') list.push({ name, kind: 'pair', get: d.get, set: d.set });
		}
	}
	ACCESSOR_NAMES.set(leafClass, list);
	return list;
}

function armDerived(element) {
	const specs = accessorsOf(element[LEAF]);
	if (!specs.length) return;
	const ss  = storeOf(element);
	const reg = DERIVED.getOrInsertComputed(element, () => new Map());
	for (const spec of specs) {
		if (reg.has(spec.name)) continue;
		if (spec.kind === 'computed') {
			const handle = new Signal.Computed(() => spec.get.call(element), { union: spec.affect === 'union', depth: depthOf(spec.cursor) });
			if (ss) { Instance.own(element, handle); adopt(Instance.ptrOf(element), Instance.ptrOf(handle)); }   /* doc:C-OWNER */
			if (ss) Instance.dictOf(ss).set(spec.canon, handle.ref);
			reg.set(spec.name, { get: spec.get, set: spec.set, handle });
		} else if (spec.kind === 'memo') {
			const handle = _mintMemo(element, ss, spec.name, spec.fn, spec, spec.row, spec.volatile);
			reg.set(spec.name, { fn: spec.fn, handle });
		} else if (!INTRINSIC(element, spec.name)) {
			const node = new Signal({ get: () => spec.get.call(element), set: v => spec.set.call(element, v) });
			if (ss) Instance.dictOf(ss).set(spec.name, node.ref);
			defineProperty(element, spec.name, { get: () => spec.get.call(element), set: v => node.set(v), configurable: true, enumerable: false });
			reg.set(spec.name, { get: spec.get, set: spec.set, node });
		}
	}
}

function effectsOf(leafClass) {
	let list = EFFECT_NAMES.get(leafClass);
	if (list) return list;
	const levels = [], cut = new Set();
	for (let proto = leafClass.prototype; proto && proto !== Object.prototype; proto = getPrototypeOf(proto)) {
		const own = [];
		for (const name of getOwnPropertyNames(proto)) {
			if (name === 'constructor' || cut.has(name)) continue;
			const d = $ownDesc(proto, name);
			if (!d || typeof d.value !== 'function') continue;
			const declared = roleOf(proto, name);
			if (declared !== undefined) {
				if (declared.role !== 'effect') continue;
				const row = rowOfName(name);
				own.push({ name, method: d.value, union: row.affect === 'union', affect: row.affect, cursor: row.cursor, volatile: !!declared.volatile, klass: proto.constructor });
				continue;
			}
			const m = sigilParseSafe(name);
			if (m && m.mode === 'suffix') own.push({ name, method: d.value, union: m.affect === 'union', affect: m.affect, cursor: m.cursor, klass: proto.constructor });
		}
		levels.push(own);
		const o = OVERRIDES.get(proto);
		if (o !== undefined) for (const n of o) cut.add(n);
	}
	list = [];
	const count = new Map();
	for (let i = levels.length - 1; i >= 0; i--) {
		for (const e of levels[i]) {
			const k = count.get(e.name) || 0;
			count.set(e.name, k + 1);
			e.key = k === 0 ? e.name : e.name + ':' + k;
			list.push(e);
		}
	}
	EFFECT_NAMES.set(leafClass, list);
	return list;
}

function effectDescriptors(element) {
	return effectsOf(element[LEAF]).map(({ name, key, method, union, affect, cursor, volatile, klass }) => ({
		at: 'new', name, key, method, union, affect, cursor, volatile, klass
	}));
}

/* A METHOD'S NODE (C-OWNER). Every method that runs by itself — an effect by its suffix sigil or role word, a memo by its
 * prefix sigil or role word — has one node per defining class, a state node holding the function, owned by the class's
 * node. It is the thing a class can act on: Card.dispose() reaches every run of every method through it, and later a
 * method can be frozen or replaced across all instances by its node. Made at the class's registration (methodNodesOf)
 * or at the first run that needs it (methodNodeOf), whichever comes first; a run is adopted under it at its mint. The
 * memo of an instance keeps the element as its tree parent (C-VARIANT's eviction reads the parent as the reader that
 * is not external), so for now only effects hang under their method; a memo's method node exists all the same. */
const METHOD_NODES = new WeakMap();
/* The elements a class owns, read from the tree (C-OWNER): the class node's children whose handle is a minted element.
 * Collected before anything is disposed, since disposal relinks the sibling list under the walk. */
function ownedElements(Klass) {
	const out = [];
	if (!storeOf(Klass)) return out;
	const cp = Instance.ptrOf(Klass);
	if (_trits[cp] === 0) return out;
	for (let c = _nodeTree[(cp * 3) + TREE_CHILD]; c !== 0; c = _nodeTree[(c * 3) + TREE_SIB]) {
		const h = _handles[c];
		if (h !== undefined && typeof h === 'object' && MINTED.has(h)) out.push(h);
	}
	return out;
}
function methodNodeOf(Klass, name, fn) {
	if (typeof Klass !== 'function') return null;
	let m = METHOD_NODES.get(Klass);
	if (m === undefined) METHOD_NODES.set(Klass, m = new Map());
	const ref = m.get(name);
	if (ref !== undefined) { const h = SignalDeref(ref); if (h !== null && !Instance.dead(h)) return h; }
	if (!storeOf(Klass)) adoptClass(Klass);
	if (!storeOf(Klass)) return null;
	const prev = _crediting; _crediting = classId(Klass);
	try { var node = new Signal.State(fn); } finally { _crediting = prev; }
	Instance.own(Klass, node);
	adopt(Instance.ptrOf(Klass), Instance.ptrOf(node));   /* the tree edge; own() keeps the class's refs for release */
	m.set(name, node.ref);
	return node;
}
function methodNodesOf(Klass) {
	if (typeof Klass !== 'function' || !Klass.prototype) return;
	const proto = Klass.prototype;
	for (const name of getOwnPropertyNames(proto)) {
		if (name === 'constructor') continue;
		const d = $ownDesc(proto, name);
		if (!d) continue;
		const declared = roleOf(proto, name);
		if (typeof d.value === 'function') {
			if (declared !== undefined ? (declared.role === 'effect' || declared.role === 'computed') : (() => { const m = sigilParseSafe(name); return m !== null && m.mode === 'suffix'; })())
				methodNodeOf(Klass, name, d.value);
		} else if (typeof d.get === 'function' && declared === undefined) {
			const m = sigilParseSafe(name);
			if (m !== null && m.mode === 'prefix') methodNodeOf(Klass, name, d.get);
		}
	}
}

function mintEffect(element, d, i) {
	const store = storeOf(element);
	const body  = typeof d.method === 'function' ? () => d.method.call(element)
		: typeof d.fn === 'function' ? () => d.fn.call(element, element) : () => element[d.name]();
	const union = d.affect !== undefined ? d.affect === 'union' : !!d.union;

	const prevCrediting = _crediting;
	_crediting = typeof d.klass === 'function' ? classId(d.klass) : _classOf[Instance.ptrOf(element)];
	_ownedFx = true;
	try { var effectNode = new Signal.Effect(body, { union, depth: depthOf(d.cursor), volatile: !!d.volatile }); }
	finally { _crediting = prevCrediting; _ownedFx = false; }
	Instance.dictOf(store).set(`${d.key ?? d.name ?? d.at + ':' + i}$$effect`, effectNode.ref);
	/* the run under its method's node (C-OWNER): the defining class's, or the class itself for a static effect */
	if (typeof d.name === 'string') {
		const _K = typeof d.klass === 'function' ? d.klass : typeof element === 'function' ? element : element[LEAF];
		const _mn = methodNodeOf(_K, d.name, d.method);
		if (_mn !== null) adopt(Instance.ptrOf(_mn), Instance.ptrOf(effectNode));
	}
}

function armClassRoles(Klass) {
	const table = ROLES.get(Klass);
	if (table === undefined || table.size === 0 || Instance.hasFlag(Klass, F_ARMED)) return Klass;
	if (!storeOf(Klass)) adoptClass(Klass);
	if (!storeOf(Klass)) return Klass;
	Instance.setFlag(Klass, F_ARMED);
	let i = 0;
	for (const [name, declared] of table) {
		const d = $ownDesc(Klass, name);
		if (!d || typeof d.value !== 'function') continue;
		const row = rowOfName(name);
		if (declared.role === 'effect')
			mintEffect(Klass, { at: 'new', name, affect: row.affect, cursor: row.cursor, volatile: declared.volatile }, i++);
		else
			_mintMemo(Klass, storeOf(Klass), name, d.value, row, declared.row, declared.volatile);
	}
	return Klass;
}

const NEW_ARGS = new WeakMap();

const INIT_ARGS = new WeakMap();
function applyInit(element, init) { Signal.untrack(() => element.set(init)); }
function fireNew(element, args) {
	const f = handlersOf(getPrototypeOf(element), '@new')[0];
	if (f !== undefined) Signal.untrack(() => lifeOne(element, f, '@new', [args]));
}

function armEffects(element) {
	if (Instance.hasFlag(element, F_ARMED)) return element;
	Instance.setFlag(element, F_ARMED);
	const list = typeof element[EFFECTS] === 'function' ? element[EFFECTS]() : element[EFFECTS];
	if (!Array.isArray(list)) return element;
	list.forEach((d, i) => {
		if (!d || (typeof d.method !== 'function' && typeof d.fn !== 'function' && typeof element[d.name] !== 'function')) return;
		const at = d.at ?? 'new';
		if (at === 'new') return mintEffect(element, d, i);
		let done = false;
		const arm = () => { if (done) return; done = true; mintEffect(element, d, i); };
		const lc  = at[0] === '@' ? at : (at === 'mount' || at === 'unmount' || at === 'reattach' || at === 'removal' ? '@' + at : null);
		arm.__bare = true;
		if (lc) _lcAdd(element, lc, arm);
		else element.addEventListener(_normEvent(at), arm, { once: true });
	});
	return element;
}

class Settling {
	constructor(chain) {
		this.chain = chain; this.ctl = null; this.levels = []; this.inflight = null; this.failed = null; this.rejected = false;
	}
}

let _seeding = null;
const _DEBUG = { session: null, armed: new Set(), hold: 0 }, RESOLVED = Promise.resolve(), DETACH = DETACH_TOKEN;
const SignalDeref = ref => { try { return Signal.deref(ref); } catch (e) { return null; } };
const rawOf       = h => (h && typeof h.raw === 'function') ? h.raw() : (h && typeof h.peek === 'function') ? h.peek() : undefined;

function poisonPending(host, names) {
	const ss = storeOf(host);
	if (names === null) {
		if (ss) {
			for (const [, ref] of Instance.dictOf(ss)) {
				const h = SignalDeref(ref);
				if (!h) continue;
				try { var v = rawOf(h); } catch (e) { continue; }
				if (v === PENDING) { try { h.set(POISONED); } catch (e) {} }
			}
		} else {
			for (const key of getOwnPropertyNames(host)) { try { if (host[key] === PENDING) host[key] = POISONED; } catch (e) {} }
		}
		return;
	}
	for (const n of names) {
		try {
			if (ss && Instance.hasKey(ss, n)) { if (Instance.read(ss, n) === PENDING) Instance.write(ss, n, POISONED); }
			else if (host[n] === PENDING) host[n] = POISONED;
		} catch (e) {}
	}
}

function _seq(el, work) {
	const r = recordOf(el), prev = (r && r.chain) || RESOLVED;
	bindChain(el, prev.then(() => work).catch(() => {}));
	return Instance.makeChainable(work.then(() => el));
}

function recordOf(host) {
	const r = storeOf(host) ? Instance.rawOf(host) : undefined;
	return r instanceof Settling ? r : undefined;
}
function nodeFor(host) {
	if (!storeOf(host) && typeof host === 'function' && Object.isExtensible(host)) adoptClass(host);
	return storeOf(host);
}
function recordFor(host, chain) {
	let r = recordOf(host);
	if (r !== undefined || !nodeFor(host)) return r;
	Instance.head(host, r = new Settling(chain));
	return r;
}
function seedBlank(host, names) {
	const ss = nodeFor(host);
	if (!ss) return;
	for (const n of names) {
		if (typeof n !== 'string' || /^[#$\u0394\u03a3\u03a6\u00f8]/.test(n) || isSeeded(host, n) || hasOwn(host, n)) continue;
		seedKey(host, n); Instance.write(ss, n, BLANK);
	}
}
function isSettling(host) {
	const r = storeOf(host) ? Instance.head(host) : null;
	return (r instanceof Settling) && !r.rejected && r.levels.some(c => !c.done);
}
const ctlOf = host => recordOf(host)?.ctl;

function bindChain(host, chain) {
	let r = recordOf(host);
	if (r === undefined) r = recordFor(host, chain);
	else { r.chain = chain; r.rejected = false; }
	if (r === undefined) return;
	chain.then(() => {
		if (recordOf(host) !== r || r.chain !== chain) return;
		if ((r.inflight && r.inflight.size) || (r.failed && r.failed.length)) {
			const k = new Settling(null); k.inflight = r.inflight; k.failed = r.failed;
			Instance.head(host, k);
		} else Instance.head(host, undefined);
	}, () => {
		if (recordOf(host) !== r || r.chain !== chain) return;
		const f = new Settling(chain);
		f.rejected = true; f.inflight = r.inflight; f.failed = r.failed; f.ctl = r.ctl; f.levels = r.levels;
		Instance.head(host, f);
	});
}

function thenFor(host) {
	const r = recordOf(host);
	if (r === undefined || r.chain === null) return undefined;
	r.asked = true;
	const chain = r.chain;
	return (onFulfilled, onRejected) => chain.then(
		() => host,
		error => {
			const now = recordOf(host);
			if (now !== undefined && now.rejected && now.chain === chain) Instance.head(host, undefined);
			throw error;
		}
	).then(onFulfilled, onRejected);
}

function abandon(c) {
	if (!c || c.done) return;
	c.seq++; c.done = true; c.parked = false; c.pending = null;
	try { c.it.return(); } catch (e) {}
	if (c.wake) { const w = c.wake; c.wake = null; w(); }
	c.finish?.();
}

function _toAwait(c) {
	for (;;) {
		if (c.done) return false;
		if (c.parked) return true;
		c.seq++;
		try { var r = c.it.next(c.first ? c.superInput : c.send); }
		catch (e) { c.done = true; c.wake?.(); closeEmits(c.el); throw e; }
		c.first = false; c.send = undefined;
		if (r.done) { c.done = true; c.wake?.(); closeEmits(c.el); return false; }
		const v = r.value;
		if (v === c.superInput) continue;
		c.parked = true; c.pending = v; c.at = null;
		return true;
	}
}

function dataHook(host, gen) {
	const leaf = getPrototypeOf(host).constructor;
	const levels = levelsOf(leaf);
	let level = 1;

	if (levels.length > 1) {
		level = (HOOKS_RUN.get(host) || 0) + 1;

		if (level < levels.length) HOOKS_RUN.set(host, level);
		else HOOKS_RUN.delete(host);
	}

	if (typeof gen === 'function') {
		const steps = gen.call(host);
		let step = steps.next();

		while (!step.done && typeof step.value === 'string') {
			step = steps.next();
		}

		if (!step.done) {
			try {
				steps.return();
			} catch (e) {}
			throw new InstanceError(`${(typeof leaf === 'function' && leaf.name) || 'a class'}: a field with a lane (await, async, defer) is not built for a class whose objects never enter the document. Its fields and its constructor run as JavaScript runs them: do the wait in ['@new'] or in a method.`);
		}
	}

	if (levels.length > 1 && level < levels.length) {
		return;
	}

	const args = NEW_ARGS.get(host);

	if (args !== undefined) {
		NEW_ARGS.delete(host);
		fireNew(host, args);
	}
}

function instanceHook(element, gen) {
	if (Instance.hasFlag(element, F_HANDLE)) return dataHook(PLANE_SELVES.get(element) ?? element, gen);
	for (const n of getOwnPropertyNames(element)) {
		const od = $ownDesc(element, n);
		if (od && 'value' in od && od.configurable && od.enumerable) {
			const v = od.value;
			try { delete element[n]; element[n] = v; } catch (_) {}
		}
	}
	const _lv = levelsOf(element[LEAF]);
	let _k = 1;
	if (_lv.length > 1) {
		_k = (HOOKS_RUN.get(element) || 0) + 1;
		if (_k < _lv.length) HOOKS_RUN.set(element, _k); else HOOKS_RUN.delete(element);
	}
	const _last = _lv.length <= 1 || _k >= _lv.length;
	if (_lv.length && FIELD_OVERRIDES.has(_lv[_k - 1])) checkFieldOverrides(element, _lv[_k - 1]);

	const _rec = recordOf(element), parentChain = _rec && _rec.chain ? _rec.chain : RESOLVED;
	let _it = null, _prefixDone = true, _stopped = null, _seeded = null;
	if (typeof gen === 'function') {
		_it = gen.call(element);
		if (_DEBUG.session) {
			_DEBUG.session.levels.push({ Level: element.constructor, it: _it, element, done: false });
			_prefixDone = false;
		} else {
			const _outer = _seeding, _mh = _momentHost;
			_seeding = _seeded = []; _momentHost = element;
			try {
				let r = _it.next();
				while (!r.done && typeof r.value === 'string') r = _it.next();
				_stopped = r; _prefixDone = r.done;
			} finally { _seeding = _outer; _momentHost = _mh; }
		}
	}

	let _armed = !_last;
	const _arm = () => {
		if (_armed) return;
		_armed = true;
		const _init = INIT_ARGS.get(element);
		if (_init !== undefined) { INIT_ARGS.delete(element); applyInit(element, _init); }
		armDerived(element);
		const _newArgs = NEW_ARGS.get(element);
		if (_newArgs !== undefined) { NEW_ARGS.delete(element); fireNew(element, _newArgs); }
		const _route = ROUTE_PENDING.get(element);
		if (_route !== undefined) {
			ROUTE_PENDING.delete(element);
			Signal.untrack(() => routeOne(element, _route.key, _route.plan, _route.targets[0], 0, true));
		}
		armEffects(element);

		if (_route !== undefined && _route.targets.length > 1) Signal.untrack(() => routeAll(element, _route.key, _route.plan, _route.targets, true, 1));
		if (ROUTED.has(element) && doc.contains(element)) { ROUTED.delete(element); settleRecords(); }
	};

	const superMode  = _prefixDone ? 'cap' : (_stopped && _stopped.value === element) ? 'sync' : (_stopped && _stopped.value === DETACH) ? 'async' : 'mixed';
	const superInput = _prefixDone ? RESOLVED : (superMode === 'sync' ? parentChain : RESOLVED);

	let ownSettle = RESOLVED;
	if (!_prefixDone) {
		let armed = _DEBUG.hold > 0;
		if (!armed && _DEBUG.armed.size) {
			for (let C = element.constructor; typeof C === 'function'; C = getPrototypeOf(C))
				if (_DEBUG.armed.has(C)) { armed = true; break; }
		}
		const ctl = {
			it: _it, superInput, first: true, done: false,
			paused: armed, wake: null, send: undefined, raising: false, at: null,
			Level: element.constructor, seq: 0, parked: false, pending: null, err: null, finish: null, el: element
		};

		if (superMode === 'mixed' && _stopped && !_stopped.done && _stopped.value !== undefined) {
			const v0 = _stopped.value; ctl.first = false;
			if (v0 != null && typeof v0.then === 'function') { ctl.parked = true; ctl.pending = v0; } else ctl.send = v0;
		}
		{
			const r = recordFor(element, parentChain === RESOLVED ? null : parentChain);
			if (r) { if (superMode === 'async') r.levels = []; r.levels.push(ctl); r.ctl = ctl; }
		}
		_arm();
		const step = (raise, x) => {
			const mh = _momentHost; _momentHost = element;
			try { return Signal.untrack(() => Signal.batch(() => raise ? ctl.it.throw(x) : ctl.it.next(x))); } finally { _momentHost = mh; }
		};
		const auto = async () => {
			for (;;) {
				if (ctl.err) { const e = ctl.err; ctl.err = null; ctl.done = true; throw e; }
				if (ctl.done) return;
				if (ctl.paused) { await new Promise(r => { ctl.wake = r; }); continue; }
				if (ctl.parked) {
					const pSeq = ctl.seq;
					try { var pv = await ctl.pending; }
					catch (e) {
						if (ctl.seq !== pSeq || ctl.done) continue;
						ctl.parked = false; ctl.pending = null; ctl.raising = true; ctl.send = e; continue;
					}
					if (ctl.seq !== pSeq || ctl.done) continue;
					ctl.parked = false; ctl.pending = null; ctl.send = pv; continue;
				}
				const raise = ctl.raising;
				ctl.raising = false;
				try { var r = step(raise, raise ? ctl.send : ctl.first ? ctl.superInput : ctl.send); }
				catch (e) { ctl.done = true; throw e; }
				ctl.first = false; ctl.send = undefined;
				if (r.done) { ctl.done = true; return; }
				ctl.at = null;
				const mySeq = ctl.seq;
				try { var v = await r.value; }
				catch (e) {
					if (ctl.seq !== mySeq || ctl.done) continue;
					ctl.raising = true; ctl.send = e; continue;
				}
				if (ctl.seq !== mySeq || ctl.done) continue;
				ctl.send = v;
			}
		};
		ownSettle = new Promise((res, rej) => {
			ctl.finish = res;
			(_stopped ? auto() : Promise.resolve().then(auto)).then(res, rej);
		}).catch(error => { poisonPending(element, _seeded); throw error; });
		ctl.settled = ownSettle;
	}
	_arm();

	const chain = _prefixDone ? parentChain
		: superMode === 'mixed' ? Promise.all([ownSettle, parentChain]).then(() => {})
		: ownSettle;
	if (chain !== RESOLVED && chain !== parentChain) { chain.catch(() => {}); bindChain(element, chain); }
	return element;
}

const THIS_SCRIPT = (doc && doc.currentScript) || null;
const DEFAULT_SET = { core: new Set(JSDOM.ELEMENTS.core.stable), math: new Set(), svg: new Set() };
const TAG_NAMES   = new Set(values(JSDOM.ELEMENTS).flatMap(ns => ns.all).map(t => t.toLowerCase()));

const _plat        = () => BROKER.provides('platform') || null;
const _router      = () => _plat()?.Router || null;
const _TRANSITIONS = Symbol.for('Instance.Transitions');
const _tr          = () => BROKER.provides('transitions') || GLOBAL[_TRANSITIONS] || null;
const _RT = {
	config:    { base: '', history: 'push', scroll: true },
	tables:    new Map(),
	guards:    [],
	listeners: { navigate: new Set(), error: new Set() },
	current:   { path: '/', query: {}, hash: '', params: {} },
	path:      null,
	wired:     false
};

const RESUME_SNAP = new WeakMap(), RESUME_NAMES = new WeakMap();
const NOT_DATA    = Symbol('Instance:not-data');
let RESUME_NEXT   = null;

function plainData(v, seen) {
	if (v === null || v === undefined || typeof v === 'string' || typeof v === 'boolean') return v;
	if (typeof v === 'number') return Number.isFinite(v) ? v : NOT_DATA;
	if (typeof v !== 'object' || seen.has(v)) return NOT_DATA;
	seen.add(v);
	try {
		if (Array.isArray(v)) {
			const a = [];
			for (const x of v) { const d = plainData(x, seen); if (d === NOT_DATA) return NOT_DATA; a.push(d); }
			return a;
		}
		const proto = getPrototypeOf(v);
		if (proto !== null && proto !== Object.prototype) return NOT_DATA;
		const o = {};
		for (const k of objKeys(v)) { const d = plainData(v[k], seen); if (d === NOT_DATA) return NOT_DATA; o[k] = d; }
		return o;
	} finally { seen.delete(v); }
}

const _callableIface = (iface, onApply) => {
	const p = new Proxy(function () {}, {
		apply(_, __, args) { return onApply(p, ...args); },
		get(_, prop) { return iface[prop]; }
	});
	return p;
};

function _instEffect(element, fn) {
	const store = storeOf(element);
	_ownedFx = true;
	try { var node = new Signal.Effect(fn); } finally { _ownedFx = false; }
	if (store) Instance.dictOf(store).set('$$fx:' + (_fxSeq++), node.ref);
	return () => node.dispose && node.dispose();
}
function _evStore(el)   { return _EV.getOrInsertComputed(el, () => []); }
function _isThenable(v) { return v != null && typeof v.then === 'function'; }

function _withAfter(target, e, delegateTarget, handler, afterFn, ctr) {
	const time = Date.now(), count = ++ctr.n;
	let value, errH;
	try { value = handler.call(target, e, delegateTarget); } catch (err) { errH = err; }
	const after = (val, error) => {
		let errA, ret;
		try { ret = afterFn.call(target, val, { e, time, count, error }); } catch (err) { errA = err; }
		if (error) _surface(error);
		if (errA)  _surface(errA);
		if (_isThenable(ret)) ret.then(undefined, _surface);
	};
	if (_isThenable(value)) value.then(v => after(v, undefined), err => after(undefined, err));
	else after(errH ? undefined : value, errH);
}

class Instance extends Abstract {
	#ptr; #gen; #flags = 0; #store = null;

	get #zombie()  { return (this.#flags & F_DEAD) !== 0 || _trits[this.#ptr] === 0; }
	set #zombie(v) { if (v === true) { this.#flags |= F_DEAD; this.#gen = -1n; } }
	[MARK]()       { this.#zombie = true; }

	static hasFlag(h, bit)   { return (typeof h === 'object' || typeof h === 'function') && h !== null && (#flags in h ? (h.#flags & bit) !== 0 : ((_FLAGS.get(h) || 0) & bit) !== 0); }
	static setFlag(h, bit)   { if ((typeof h === 'object' || typeof h === 'function') && h !== null) { if (#flags in h) h.#flags |= bit; else _FLAGS.set(h, (_FLAGS.get(h) || 0) | bit); } }
	static clearFlag(h, bit) { if ((typeof h === 'object' || typeof h === 'function') && h !== null) { if (#flags in h) h.#flags &= ~bit; else if (_FLAGS.has(h)) _FLAGS.set(h, _FLAGS.get(h) & ~bit); } }
	static takeFlag(h, bit)  { if (!Instance.hasFlag(h, bit)) return false; Instance.clearFlag(h, bit); return true; }

	static ptrOf(h)    { return h.#ptr; }
	static genOf(h)    { return h.#gen; }
	static dead(h)     { return (h.#flags & F_DEAD) !== 0 || _trits[h.#ptr] === 0; }
	/* THE OWNER (C-OWNER; the owner's "canonical #owner field"): a node's one owner is its tree parent, TREE_PARENT —
	 * a field's host, an element's class, a method's class, an effect's method — read here as a live handle or null.
	 * The column holds a slot number, so the read proves the slot still names a node (C-NODESYNC: _trits, then the
	 * handle the slot keeps) before handing anything back; there is no second copy of the number anywhere. */
	static ownerOf(h) {
		if (h === null || (typeof h !== 'object' && typeof h !== 'function')) return null;
		if (!(#ptr in h)) { h = kernelHost(h); if (h === null || typeof h !== 'object' && typeof h !== 'function' || !(#ptr in h)) return null; }   /* a reactive class's proxy: its handle */
		if ((h.#flags & F_DEAD) !== 0) return null;
		const host = _owner[h.#ptr];
		if (host !== undefined && host !== null) return host;   /* a field's node: its host, element or class */
		const p = _nodeTree[(h.#ptr * 3) + TREE_PARENT];
		if (p === 0 || _trits[p] === 0) return null;
		const o = _handles[p];
		return o !== undefined ? o : Signal(p);
	}
	static stateOf(h)  { return h.#store ?? Instance.ensureState(h); }
	static mark(h)     { h.#zombie = true; }
	static rebind(h, ptr, gen) { h.#ptr = ptr; h.#gen = gen; h.#flags &= ~F_DEAD; if (!isLive(ptr, gen)) h.#zombie = true; }
	get [PTR]()        { return this.#ptr; }
	get [GEN]()        { return this.#gen; }
	static isZombie(h) { return !((typeof h === 'function' || (typeof h === 'object' && h !== null)) && #gen in h) || (h.#flags & F_DEAD) !== 0 || _trits[h.#ptr] === 0 || _nodeGen[h.#ptr] !== h.#gen; }
	static isSignal(o) { return (typeof o === 'function' || (typeof o === 'object' && o !== null)) && #gen in o; }

	static ensureState(h) {
		if (h.#store !== null) return h.#store;
		if (Object.isExtensible(h) && !(REACTIVE_STORE in h))
			defineProperty(h, REACTIVE_STORE, { value: h, configurable: !Instance.hasFlag(h, F_HANDLE) });
		h.#store = {
			dict: new Map(), proxies: new Map(), quorums: new Map(), cascade: undefined, engine: root(),
			effectiveDepth: 0, union: false, family: -1, isEffect: false, factory: null,
			trieRoot: null, leafQueue: null, maxSize: 0, sigOf: null, liveCount: 0, leafTrit: 0,
			parked: null, asleep: null, refs: null, held: null
		};
		if ((_slotFlags[h.#ptr] & S_TARGET) !== 0 && (h.#flags & F_DEAD) === 0) Instance.#stateful(h);
		return h.#store;
	}

	static #stateful(h) {
		if (_reaper !== null) _reaper.unregister(h);
		Instance.#registerHost(h);
		if (_unparkHook !== null) { try { _unparkHook(h); } catch (e) {} }
	}

	static #trieNode(parent = null, key = null, bucket = null) {
		return ø({ children: null, weak: null, node: null, val: undefined, parent, key, bucket, refs: 0 });
	}
	static #trieWalk(rootNode, args, mutating = false) {
		let i = 0, cur = rootNode;
		do {
			if (mutating) cur.refs++;
			if (i === args.length) break;
			const arg = args[i++], isSig = Instance.hasFlag(arg, F_HANDLE), weak = !isSig && isKeyable(arg), key = isSig ? arg.ref : arg;
			const bucket = weak ? (mutating ? (cur.weak ??= new WeakMap()) : cur.weak) : (mutating ? (cur.children ??= new Map()) : cur.children);
			if (!mutating && !bucket?.has(key)) return null;
			cur = mutating ? bucket.getOrInsertComputed(key, () => Instance.#trieNode(cur, weak ? new HeldArg(key) : key, bucket)) : bucket.get(key);
		} while (true);
		return cur;
	}
	static #triePrune(leaf) {
		leaf.node = null; leaf.val = undefined;
		for (let curr = leaf; curr; curr = curr.parent) {
			if (--curr.refs === 0 && curr.parent) {
				if (curr.key instanceof HeldArg) { const k = curr.key.ref.deref(); if (k !== undefined) curr.bucket.delete(k); }
				else curr.bucket.delete(curr.key);
				if (curr.bucket instanceof Map && curr.bucket.size === 0) curr.parent.children = null;
			}
		}
	}
	static #armHead(self, bag, leaf, trit) {
		const ptr = self.#ptr;
		_trits[ptr] = trit;
		if (bag.quorum) _slotFlags[ptr] |= S_GATE;
		_values[ptr] = () => bag.factory.call(self, self);
		_ctx[ptr] = undefined; leaf.node = self; bag.liveCount++;
		return ptr;
	}

	static #retypeInert(ptr) {
		const prev = _ctx[ptr];
		if (!closeStream(ptr)) { cleanupAtRest(); return; }
		cleanupDeps(ptr);
		if (_nodeTree[(ptr * 3) + TREE_CHILD] !== 0) disposeChildren(ptr);
		_slotFlags[ptr] &= ~S_GATE; _parkedTrit[ptr] = 0;
		_predicates[ptr] = _ctx[ptr] = _values[ptr] = undefined;
		_trits[ptr] = TRIT_STATE;
		if (prev !== undefined) trigger(ptr);
		cleanupAtRest();
	}
	static #clearKeys(st) {
		sweepBegin();
		try {
			for (const ref of st.dict.values()) { const node = Signal.deref(ref); if (node) withdrawKey(node); }
			st.dict.clear(); st.proxies.clear(); st.quorums.clear();
		} finally { sweepEnd(); }
	}
	static #clearLeaves(st) {
		sweepBegin();
		try {
			for (const e of st.leafQueue) if (isLive(e[PTR], e[GEN])) tagForDisposal(e[PTR]);
			st.trieRoot = Instance.#trieNode(); st.leafQueue = []; st.liveCount = 0;
		} finally { sweepEnd(); }
	}

	#computeMemo(args) {
		const bag = this.#store, sig = bag.sigOf(args), leaf = Instance.#trieWalk(bag.trieRoot, sig, true), cached = leaf.node;
		if (cached && _nodeGen[cached[PTR]] === cached[GEN]) {
			if (_trits[cached[PTR]] !== 0) return get(cached[PTR]);
			const qi = bag.leafQueue.findIndex(e => e[PTR] === cached[PTR] && e[GEN] === cached[GEN]);
			if (qi >= 0) bag.leafQueue.splice(qi, 1);
		}
		if (sig.length === 0) {
			if ((this.#flags & F_DEAD) !== 0 || _trits[this.#ptr] === 0) return undefined;
			const ptr = Instance.#armHead(this, bag, leaf, bag.leafTrit), gen = _nodeGen[ptr];
			runNode(ptr);
			return isLive(ptr, gen) ? get(ptr) : undefined;
		}
		const leafPtr = allocNode();
		_trits[leafPtr] = bag.leafTrit;
		if (bag.quorum) _slotFlags[leafPtr] |= S_GATE;
		adopt(bag.engine[PTR], leafPtr);
		const leafRef = refOf(leafPtr);

		let held = null;
		for (let i = 0; i < args.length; i++) {
			const a = args[i];
			if (isKeyable(a) && !Instance.hasFlag(a, F_HANDLE)) {
				(held ??= args.slice())[i] = new HeldArg(a);
				if (_reaper !== null) _reaper.register(a, { variant: leafRef, arena: _arenaSerial });
			}
		}
		bag.leafQueue.push(ø({ [PTR]: leafPtr, [GEN]: _nodeGen[leafPtr], trieNode: leaf }));
		bag.liveCount++;

		if (bag.leafQueue.length > bag.maxSize) {
			let scan = bag.leafQueue.length;
			while (bag.leafQueue.length > bag.maxSize && scan-- > 0) {
				const old = bag.leafQueue.shift();
				if (!old) break;
				const _p = old[PTR], live = isLive(_p, old[GEN]) && old.trieNode?.node?.[PTR] === _p;
				if (live && (_sigHead[_p] !== 0 || e_axis(_trits[_p]) === 1)) { bag.leafQueue.push(old); continue; }
				if (live) { Instance.#triePrune(old.trieNode); tagForDisposal(_p); bag.liveCount--; }
				else if (old.trieNode?.node?.[PTR] === _p && Instance.isZombie(old.trieNode.node)) Instance.#triePrune(old.trieNode);
			}
		}
		const self = this;
		if (held === null) {
			const a = args;
			_values[leafPtr] = () => bag.factory.call(self, self, ...a);
		} else {
			args = null;
			_values[leafPtr] = held.length === 1
				? () => { const o = held[0].ref.deref(); return o === undefined ? undefined : bag.factory.call(self, self, o); }
				: () => {
					const a = new Array(held.length);
					for (let i = 0; i < held.length; i++) {
						const v = held[i];
						if (v instanceof HeldArg) { const o = v.ref.deref(); if (o === undefined) return undefined; a[i] = o; }
						else a[i] = v;
					}
					return bag.factory.call(self, self, ...a);
				};
		}
		leaf.node = Signal(leafPtr);
		const leafGen = _nodeGen[leafPtr];
		runNode(leafPtr);
		return isLive(leafPtr, leafGen) ? get(leafPtr) : undefined;
	}

	static _ownBy(host, ptr, gen) {
		if (host === null || (typeof host !== 'object' && typeof host !== 'function') || !(#store in host)) return;
		const s = host.#store?.refs;
		if (s) {
			if (gen === undefined) s.add(refOf(ptr));
			else if (isLive(ptr, gen)) s.add(gen * ID_MULTIPLIER_BIGINT + BigInt(ptr));
		}
	}
	static _wakeSlot(ptr) {
		const h = _parkedBy.get(ptr)?.deref();
		if (h !== undefined) Instance.unpark(h);
		return (_slotFlags[ptr] & S_PARKED) === 0;
	}
	static _deathOfParked(ptr) {
		_slotFlags[ptr] &= ~S_PARKED;
		const by = _parkedBy.get(ptr);
		_parkedBy.delete(ptr);
		_values[ptr] = _predicates[ptr] = undefined;
		const wr = _parkedHandles.get(ptr);
		if (wr !== undefined) { _parkedHandles.delete(ptr); const hh = wr.deref(); if (hh !== undefined) _handles[ptr] = hh; }
		else if (by !== undefined) { const host = by.deref(); if (host !== undefined && host.#ptr === ptr) _handles[ptr] = host; }
	}
	static #parkedStub(ptr) {
		const gen  = _nodeGen[ptr];
		const stub = function () {
			if (!isLive(ptr, gen) || ((_slotFlags[ptr] & S_PARKED) && !Instance._wakeSlot(ptr))) return undefined;
			const f = _values[ptr];
			return (typeof f === 'function' && f !== stub) ? f.apply(this, arguments) : undefined;
		};
		return stub;
	}
	static #triad(instance, prefix, isUnion, owner, values = false) {
		prefix = canonSigil(prefix);
		return TRIADS.getOrInsertComputed(instance, () => new Map()).getOrInsertComputed(`${prefix}|${isUnion}|${owner == null ? '' : owner}${values ? '|v' : ''}`, () => {
			Instance.ensureState(instance);
			return reactive(Instance.hasFlag(instance, F_HANDLE) ? instance : function door() {}, {
				isRoot: true, store: instance, prefix, meta: sigilMeta(prefix), owner, isUnion, values
			});
		});
	}

	static #app = null;
	static #appSerial = -1;
	static get $() {
		if (this !== Instance && this !== Signal) {
			if (nodeFor(this)) return Instance.door(this, '$');   /* doc:C-VALUES — the door, as the element's */
			throw new InstanceError(`${this.name || 'This class'}.$: this class keeps no state of its own (a tag's own class never does, and a class that is not extensible cannot). Extend it — class Card extends ${this.name || 'Div'} — and use Card.$, or Instance.$ for the application's.`);
		}
		if (Instance.#app === null || Instance.#appSerial !== _arenaSerial || Instance.dead(Instance.#app)) { Instance.#app = new Signal.Store(); Instance.#appSerial = _arenaSerial; }
		return Instance.door(Instance.#app, '$');   /* doc:C-VALUES */
	}

	static effect(fn) {
		const host = _momentHost;
		_ownedFx = host !== null;
		try { var node = new Signal.Effect(fn); } finally { _ownedFx = false; }
		if (host !== null && host.nodeType === 1 && storeOf(host) && !Instance.dead(node)) Instance.dictOf(storeOf(host)).set('$$fx:' + (_fxSeq++), node.ref);
		return node;
	}

	static _initSubclass(newt, args) {
		const ptr = allocNode(), ownGen = _nodeGen[ptr];
		_trits[ptr] = TRIT_STORE;
		const handle = (_handles[ptr] = Reflect.construct(Instance, [ptr, ownGen, undefined], newt || Signal));
		markCleanup(ptr, newt);
		const st     = Instance.ensureState(handle);
		const declaredMembers = new Set(), effects = [], self = { proxy: null }, enginePtr = st.engine[PTR], seen = new Set(['constructor']);

		for (let proto = getPrototypeOf(handle), level = 0; proto && proto !== Instance.prototype && proto !== Object.prototype && proto !== Function.prototype; proto = getPrototypeOf(proto), level++) {
			const names = getOwnPropertyNames(proto);
			for (let at = 0; at < names.length; at++) {
				const key = names[at];
				if (key === 'constructor') continue;
				const meta = parse(key);
				if (meta && meta.mode === 'suffix') {
					const d = $ownDesc(proto, key), fn = d && (typeof d.value === 'function' ? d.value : typeof d.get === 'function' ? d.get : null);
					if (fn) effects.push({ key, name: meta.name, method: fn, deep: meta.depth > 1, union: meta.type === 'union', level, at });
					continue;
				}
				if (seen.has(key)) continue;
				seen.add(key);
				if (!meta) continue;
				const desc = $ownDesc(proto, key);
				if (!desc) continue;
				const isGetter = typeof desc.get === 'function', isMethod = typeof desc.value === 'function';
				if (!isGetter && !isMethod) continue;

				const mPtr = allocNode(), mGen = _nodeGen[mPtr];
				_trits[mPtr] = encode(isGetter ? -1 : 1, -1, meta.type === 'union' ? 1 : -1, meta.depth > 1 ? 1 : -1, -1);
				_slotFlags[mPtr] |= S_DURABLE;
				adopt(enginePtr, mPtr);
				if (isGetter) {
					const g = desc.get;
					_values[mPtr] = function () { return g.call(self.proxy); };
					_ctx[mPtr] = undefined;
					defineProperty(handle, key, {
						configurable: true, enumerable: true,
						get: () => {
							if (!isLive(mPtr, mGen)) return undefined;
							const val = get(mPtr);
							return meta.depth > 0 && isLive(mPtr, mGen) ? reactive(val, { isRoot: false, store: handle, key: meta.key, meta, ownerPtr: mPtr, ownerGen: mGen, _layer }) : val;
						}
					});
				} else {
					defineProperty(handle, key, {
						configurable: true, enumerable: true, writable: true,
						value: new Signal.Store(desc.value, { union: meta.type === 'union', deep: meta.depth === Infinity })
					});
				}
				declaredMembers.add(key);
				st.dict.set(key, refOf(mPtr));
				_nodeHome.set(mPtr, { store: handle, key });
			}
		}
		const proxy = (self.proxy = reactive(handle, { isRoot: true, store: handle, ownerPtr: ptr, ownerGen: ownGen, declared: declaredMembers, _layer }));
		if (effects.length !== 0) {
			if (effects.length > 1) effects.sort((a, b) => b.level - a.level || a.at - b.at);
			const count = new Map();
			_armingRuns++;   /* the first runs may seed the plain fields JavaScript defines right after super() (C-SIGNALPROXY) */
			try {
				for (const e of effects) {
					const k = count.get(e.key) || 0;
					count.set(e.key, k + 1);
					const slotKey = k === 0 ? e.key : e.key + ':' + k;
					const c = new Signal(e.method.bind(proxy), { _trit: encode(-1, 1, e.union ? 1 : -1, e.deep ? 1 : -1, -1) });
					if (Instance.dead(c)) continue;
					adopt(enginePtr, c[PTR]);
					st.dict.set(slotKey, c.ref);
					_nodeHome.set(c[PTR], { store: handle, key: slotKey });
				}
			} finally { _armingRuns--; }
		}

		const klass = getPrototypeOf(handle);

		hearPlane(proxy, klass, handle);
		if (handlersOf(klass, '@new').length !== 0) {
			const given = args === undefined ? [] : Array.from(args);

			if (levelsOf(newt).length !== 0) NEW_ARGS.set(proxy, given);
			else fireNew(proxy, given);
		}

		return proxy;
	}

	static {
		Signal.prototype = this.prototype;
		setPrototypeOf(Signal, this);
	}

	static #ref  = null;
	static State = class State extends Signal {};
	static Store = class Store extends Signal {
		constructor(data, options = {}, host) {
			super(host);
			defineProperty(this, REACTIVE_STORE, { value: this, configurable: host !== undefined });
			const obj = data !== null && typeof data === 'object';
			const isEngine = obj && typeof data[PTR] === 'number' && typeof data.get === 'function';
			const factory  = typeof data === 'function' ? data : typeof options.factory === 'function' ? options.factory : null;
			const seed     = obj && !isEngine && !Array.isArray(data) ? data : null;
			const effectiveDepth = options.depth ?? (options.deep ? Infinity : 0);
			const union = !!options.union, quorum = options.union === false, isEffect = !!options.effect;
			const cAxis = effectiveDepth > 1 ? 1 : effectiveDepth === 1 ? -1 : 0;
			const tAxis = options.volatile ? 1 : options.untracked ? 0 : -1;
			const engine = isEngine ? data : root(), cascade = options.cascade, family = union ? 1 : -1;
			if (options.tier !== undefined) _tier[this.#ptr] = tierByte(options.tier);

			this.#store = {
				dict: new Map(), proxies: new Map(), quorums: new Map(), cascade, engine,
				effectiveDepth, union, family, isEffect: factory ? isEffect : false, factory,
				trieRoot: factory ? Instance.#trieNode() : null, leafQueue: factory ? [] : null,
				maxSize: factory ? (options.maxSize ?? 10000) : 0,
				sigOf: factory ? (typeof options.key === 'function' ? args => [options.key.apply(null, args)] : args => args) : null,
				liveCount: 0, quorum, leafTrit: factory ? encode(-1, 1, family, cAxis, tAxis) : 0,
				parked: null, asleep: null, refs: null, held: null
			};
			if (seed) { assertDisciplines(seed); for (const k of objKeys(seed)) storeWrite(this, k, seed[k]); }
		}
	};
	static Computed = class Computed extends Instance.Store {
		constructor(fn, opts) {
			if (typeof fn !== 'function') throw new TypeError('Computed expects a function');
			super(fn, opts);
			const bag = this.#store;
			Instance.#armHead(this, bag, Instance.#trieWalk(bag.trieRoot, NO_OPERANDS, true), e_axis(bag.leafTrit, -1));
		}
	};
	static Effect = class Effect extends Instance.Store {
		constructor(fn, opts) {
			if (typeof fn !== 'function') throw new TypeError('Effect expects a function');

			if (Object.prototype.toString.call(fn) === '[object AsyncFunction]')
				throw new TypeError('[Chimera] an effect takes a function or a generator function, not an async function: its body would run untracked past its first await and could not be cancelled. Write function* () { … } and yield what you would await.');
			super(fn, { ...(opts || {}), effect: true });

			Signal.untrack(() => this());
		}
	};

	static {
		Signal.State    = this.State;
		Signal.Store    = this.Store;
		Signal.Computed = this.Computed;
		Signal.Effect   = this.Effect;
	}

	static deref(ref) {
		if (typeof ref !== 'bigint') return;
		const ptr = Number(ref % ID_MULTIPLIER_BIGINT), gen = ref / ID_MULTIPLIER_BIGINT;
		if (ptr > 0 && ptr < MAX_NODES && _nodeGen[ptr] === gen && _trits[ptr] !== 0) return Signal(ptr);
	}
	static init(size = 'L3') {
		void init(resolveSize(size));
		const rootPtr = allocNode();
		_trits[rootPtr] = ROOT_MOUNT;
		return (Instance.#ref = Signal(rootPtr));
	}
	static root()      { return root(); }
	static get()       { return Instance.#ref ?? new Substrate('L3'); }
	static wipe()      {}
	static batch(fn)   { const outer = openWave(); _batchDepth++; try { return fn(); } finally { if (--_batchDepth === 0) flushQueue(); if (outer) fallingEdge(); } }
	static untrack(fn) { const prev = _activePtr, prevGen = _activeGen; _activePtr = 0; if (prev !== 0) _untracking++; try { return fn(); } finally { if (prev !== 0) _untracking--; restoreActive(prev, prevGen); } }

	static subscribe(c, s) {
		if ((typeof c !== 'number' && (!c || Instance.dead(c))) || (typeof s !== 'number' && (!s || Instance.dead(s)))) return false;
		return subscribe(typeof c === 'number' ? c : c.#ptr, typeof s === 'number' ? s : s.#ptr);
	}
	static unsubscribe(c, s) {
		if ((typeof c !== 'number' && (!c || Instance.dead(c))) || (typeof s !== 'number' && (!s || Instance.dead(s)))) return false;
		return unsubscribe(typeof c === 'number' ? c : c.#ptr, typeof s === 'number' ? s : s.#ptr);
	}
	static find(scope, key, query = 'value') {
		const store = scope?.[REACTIVE_STORE];
		if (!store || typeof key !== 'string') return;
		const cleanKey = key.endsWith('()') ? key.slice(0, -2) : key;
		try { canonKey(cleanKey); } catch (e) { return undefined; }
		const ref = Instance.stateOf(store).dict.get(cleanKey);
		return query === 'id' ? (ref != null ? Number(ref / ID_MULTIPLIER_BIGINT) : undefined)
			: (query === 'node' || key.endsWith('()')) ? (ref != null ? Signal.deref(ref) : undefined)
			: storeRead(store, cleanKey);
	}

	static #registerHost(host) {
		const st   = host.#store ?? Instance.ensureState(host);
		const own  = host.#gen * ID_MULTIPLIER_BIGINT + BigInt(host.#ptr);
		const refs = (st.refs ??= new Set());
		refs.add(own);
		const held = (st.held = { refs, id: own, leftAt: 0n, farewell: undefined, arena: _arenaSerial });
		if (_reaper !== null) _reaper.register(host, held, host);
		return host;
	}
	static adopt(host, data, options) {
		if (host === null || (typeof host !== 'object' && typeof host !== 'function')) throw new TypeError('[Chimera] adopt: the host must be an object');
		if (#gen in host) throw new TypeError('[Chimera] adopt: the host already carries a node');
		if (!Object.isExtensible(host)) throw new TypeError('[Chimera] adopt: the host is not extensible');
		const h = new Signal.Store(data, options, host);
		if (h !== host) throw new TypeError('[Chimera] adopt: construction did not return the host');
		return Instance.#registerHost(host);
	}

	static release(h) {
		Instance.unpark(h);
		const b = h.#store, refs = b?.refs;
		sweepBegin();
		try {
			if (refs) {
				if (_reaper !== null) _reaper.unregister(h);
				b.refs = b.held = null;
				const own = h.#ptr, ownGen = h.#gen;
				for (const ref of refs) {
					const p = Number(ref % ID_MULTIPLIER_BIGINT), g = ref / ID_MULTIPLIER_BIGINT;
					if (!(p === own && g === ownGen) && p > 0 && p < MAX_NODES && _nodeGen[p] === g && _trits[p] !== 0) tagForDisposal(p);
				}
			}
			if (!h.#zombie) {
				if (b !== null) {
					if (b.factory != null) {
						Instance.#clearLeaves(b);
						const e = b.engine;
						if (e !== undefined && e[PTR] !== _rootPtr && !Instance.dead(e)) tagForDisposal(e[PTR]);
					} else Instance.#clearKeys(b);
				}
				if (!h.#zombie) disposeByHand(h.#ptr);
			}
			if (!Instance.hasFlag(h, F_HANDLE)) { try { delete h[REACTIVE_STORE]; } catch (e) {} }
		} finally { sweepEnd(); }
	}

	static park(h, sleep = true) {
		const b = h.#store, refs = b?.refs;
		if (!refs || b.parked !== null || (h.#flags & F_DEAD) !== 0) return false;
		for (const ref of b.dict.values()) if (typeof ref === 'bigint') refs.add(ref);
		const own = new Set(), ptrs = [];
		const take = p => { if (p > 0 && p !== _rootPtr && !own.has(p) && _trits[p] !== 0 && !(_slotFlags[p] & S_PARKED)) { own.add(p); ptrs.push(p); } };
		for (const ref of refs) {
			const p = Number(ref % ID_MULTIPLIER_BIGINT);
			if (_nodeGen[p] === ref / ID_MULTIPLIER_BIGINT && _trits[p] !== 0) take(p); else refs.delete(ref);
		}
		for (let i = 0; i < ptrs.length; i++)
			for (let c = _nodeTree[ptrs[i] * 3 + TREE_CHILD]; c !== 0; c = _nodeTree[c * 3 + TREE_SIB]) take(c);
		for (const p of ptrs) for (let e = _sigHead[p]; e !== 0; e = _edges[e + EDGE_NEXT]) {
			const c = _edges[e + EDGE_TARGET] & EDGE_TARGET_MASK;
			if (c !== 0 && _trits[c] !== 0 && !own.has(c)) return false;
		}
		for (const p of ptrs) refs.add(refOf(p));
		let asleep = b.asleep;
		if (sleep !== false) for (const p of ptrs) if (e_axis(_trits[p]) === 1 && _parkedTrit[p] === 0) {
			detach(p);
			if (_parkedTrit[p] !== 0) (asleep ??= []).push(refOf(p));
		}
		b.asleep = asleep;
		const n = ptrs.length, rec = {
			ptrs, gens: new Array(n), handles: new Array(n), owner: new Array(n), values: new Array(n),
			ctx: new Array(n), predicates: new Array(n), home: new Array(n), setter: new Array(n), recipe: new Array(n)
		};
		const wr = new WeakRef(h);
		for (let i = 0; i < n; i++) {
			const p = ptrs[i];
			rec.gens[i] = _nodeGen[p];
			const hd = (rec.handles[i] = _handles[p]);
			if (hd !== undefined) { _handles[p] = undefined; if (hd !== h) _parkedHandles.set(p, new WeakRef(hd)); }
			rec.owner[i] = _owner[p]; _owner[p] = undefined;
			const v = (rec.values[i] = _values[p]);
			_values[p] = typeof v === 'function' ? Instance.#parkedStub(p) : PARKED_SLOT;
			rec.ctx[i] = _ctx[p]; _ctx[p] = null;
			const pr = (rec.predicates[i] = _predicates[p]);
			if (pr !== undefined) _predicates[p] = PARKED_STACK;
			const home   = _nodeHome.get(p);    if (home !== undefined)   { rec.home[i]   = home;   _nodeHome.delete(p); }
			const setter = _accessorSet.get(p); if (setter !== undefined) { rec.setter[i] = setter; _accessorSet.delete(p); }
			const recipe = _recipes.get(p);     if (recipe !== undefined) { rec.recipe[i] = recipe; _recipes.delete(p); }
			_slotFlags[p] |= S_PARKED; _parkedBy.set(p, wr);
		}
		b.parked = rec; _parkedHosts++;
		if (b.held) b.held.leftAt = _traceEpoch;
		return true;
	}

	static unpark(h) {
		if (h === null || (typeof h !== 'object' && typeof h !== 'function') || !(#gen in h)) return false;
		const b = h.#store, rec = b !== null ? b.parked : null;
		if (rec === null) return false;
		b.parked = null;
		if (_parkedHosts > 0) _parkedHosts--;
		const { ptrs } = rec;
		for (let i = 0; i < ptrs.length; i++) {
			const p = ptrs[i];
			if (!(_slotFlags[p] & S_PARKED) || _nodeGen[p] !== rec.gens[i] || _trits[p] === 0) continue;
			_parkedBy.delete(p); _slotFlags[p] &= ~S_PARKED;
			if (rec.handles[i] !== undefined) _handles[p] = rec.handles[i];
			_parkedHandles.delete(p);
			_owner[p] = rec.owner[i]; _values[p] = rec.values[i]; _ctx[p] = rec.ctx[i]; _predicates[p] = rec.predicates[i];
			if (rec.home[i] !== undefined)   _nodeHome.set(p, rec.home[i]);
			if (rec.setter[i] !== undefined) _accessorSet.set(p, rec.setter[i]);
			if (rec.recipe[i] !== undefined) _recipes.set(p, rec.recipe[i]);
		}
		if (_unparkHook !== null) { try { _unparkHook(h); } catch (e) {} }
		return true;
	}

	static wake(h) {
		if (h === null || (typeof h !== 'object' && typeof h !== 'function') || !(#gen in h) || h.#store === null) return false;
		const b = h.#store, asleep = b.asleep;
		b.asleep = null;
		Instance.unpark(h);
		if (asleep === null) return false;
		for (const ref of asleep) {
			const p = Number(ref % ID_MULTIPLIER_BIGINT);
			if (_nodeGen[p] === ref / ID_MULTIPLIER_BIGINT && _trits[p] !== 0 && _parkedTrit[p] !== 0) attach(p);
		}
		return true;
	}

	static own(h, node) {

		if (claimTarget(node)) {
			const owner = kernelHost(h);

			if (Instance.isSignal(owner)) {
				if (_classOf[node.#ptr] === 0) _classOf[node.#ptr] = _classOf[owner.#ptr];
				if (_tier[node.#ptr] === 0) _tier[node.#ptr] = _tier[owner.#ptr];
			}
			ownTarget(owner, node);
			return node;
		}
		if (Instance.isSignal(node) && (node.#flags & F_DEAD) === 0 && _trits[node.#ptr] !== 0) {
			const s = h.#store?.refs;
			if (s && (h.#flags & F_DEAD) === 0) {
				s.add(node.#gen * ID_MULTIPLIER_BIGINT + BigInt(node.#ptr));
				if (_classOf[node.#ptr] === 0) _classOf[node.#ptr] = _classOf[h.#ptr];
				if (_tier[node.#ptr] === 0) _tier[node.#ptr] = _tier[h.#ptr];
				const b = node.#store;
				if (b !== null && b.factory !== null && b.engine[PTR] === _rootPtr) {
					const ep = allocNode();
					_trits[ep] = ROOT_MOUNT; _slotFlags[ep] |= S_DURABLE;
					b.engine = (_handles[ep] = Reflect.construct(Instance, [ep, _nodeGen[ep], undefined], Signal));
					s.add(refOf(ep));
				}
			}
		}
		return node;
	}

	static parked(h)          { return h !== null && (typeof h === 'object' || typeof h === 'function') && #gen in h && h.#store !== null && h.#store.parked !== null; }
	static farewell(h, val)   { const held = (h !== null && (typeof h === 'object' || typeof h === 'function') && #store in h) ? h.#store?.held : null; if (!held || val === h) return false; held.farewell = val; return true; }
	static set onCollected(f) { _collectedHook = typeof f === 'function' ? f : null; }
	static get onCollected()  { return _collectedHook; }
	static get epoch()        { return _traceEpoch; }

	static get clock()        { return Math.floor(_ticks16 / 16); }
	static get wave()         { return _wave; }

	static get credits() {

		const ids = [];
		if (_byTouchedFull) { for (let c = 1; c < _classRefs.length; c++) if (_runsBy[c] !== 0) ids.push(c); }
		else { for (let i = 0; i < _byTouchedN; i++) ids.push(_byTouched[i]); ids.sort((x, y) => x - y); }
		return { wave: _creditsWave, runs: _waveRuns, edges: _waveEdges, writes: _waveWrites,
		         credits: _waveRuns * _weightRuns + _waveEdges * _weightEdges + _waveWrites * _weightWrites,
		         byClass: ids.map(c => [_classRefs[c].deref() ?? null, _runsBy[c]]) };
	}
	static get weights()      { return { runs: _weightRuns, edges: _weightEdges, writes: _weightWrites }; }
	static set weights(w) {
		const take = (name, cur) => {
			if (w == null || w[name] === undefined) return cur;
			const n = Number(w[name]);
			if (!Number.isFinite(n) || n < 0) throw new RangeError('[Chimera] weights.' + name + ': a finite number, 0 or more, not ' + String(w[name]));
			return n;
		};
		_weightRuns = take('runs', _weightRuns); _weightEdges = take('edges', _weightEdges); _weightWrites = take('writes', _weightWrites);
	}
	static get speed()        { return _speed16 / 16; }

	static tier(h)            { return (h == null || Instance.dead(h)) ? undefined : TIERS[_tier[Instance.ptrOf(h)]]; }
	static set speed(v)       { const s = speedByte(v); if (s === _speed16) return; _speedLog.push({ wave: _wave, ticks16: _ticks16, speed16: s }); _speed16 = s; }
	static entropy(h) {
		const H2 = p => (p <= 0 || p >= 1) ? 0 : -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
		const ageOf = p => Math.floor((_speed[p] !== 0 ? (_wave - _bornAt[p]) * _speed[p] : _ticks16 - ticksAt(_bornAt[p])) / 16);
		if (h !== undefined) {
			if (Instance.dead(h)) return undefined;
			const p = Instance.ptrOf(h), s = _temporalEntropy[p], waves = _wave - _bornAt[p];
			const rate = waves > 0 ? _fires[p] / waves : 0;
			return { axis: s === 1 ? 'latched' : s === 0 ? 'stream' : 'pulse', tier: TIERS[_tier[p]], clock: Math.floor(_ticks16 / 16), wave: _wave, born: _bornAt[p], firedAt: _firedAt[p], fires: _fires[p], age: ageOf(p), waves, speed: _speed[p] / 16, rate, bits: H2(rate) };
		}
		let total = 0, live = 0; const hot = [], kinds = { latched: 0, stream: 0, pulse: 0 }, bins = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
		for (let p = 1; p < _nodePtr; p++) if (_trits[p] !== 0) {
			live++; total += _fires[p]; if (_fires[p] !== 0) hot.push(p);
			kinds[_temporalEntropy[p] === 1 ? 'latched' : _temporalEntropy[p] === 0 ? 'stream' : 'pulse']++;
			const waves = _wave - _bornAt[p]; bins[waves > 0 ? Math.min(9, Math.floor(10 * _fires[p] / waves)) : 0]++;
		}
		let bits = 0;
		if (total > 0) for (const p of hot) { const q = _fires[p] / total; bits -= q * Math.log2(q); }
		hot.sort((a, b) => _fires[b] - _fires[a]);
		return { clock: Math.floor(_ticks16 / 16), wave: _wave, speed: _speed16 / 16, live, fires: total, active: hot.length, bits, normalised: live > 1 ? bits / Math.log2(live) : 0, kinds, bins,
			hottest: hot.slice(0, 8).map(p => ({ slot: p, fires: _fires[p], axis: _temporalEntropy[p] === 1 ? 'latched' : _temporalEntropy[p] === 0 ? 'stream' : 'pulse', value: typeof _values[p] === 'function' ? 'ƒ' : _values[p] })) };
	}

	static eventClass(type, name) {
		type = String(type);
		const known = EVENT_BY_TYPE.get(type);
		if (known !== undefined) return known;
		CUSTOM_EVENTS.add(type); PLANES = new WeakMap();
		return eventClass(name ?? type[0].toUpperCase() + type.slice(1), type, GLOBAL, GLOBAL.CustomEvent || GLOBAL.Event);
	}
	static get capacity()     { return MAX_NODES; }
	static get live()         { return _liveNodes; }
	static grow()             { return grow(); }
	static idOf(h)            { return (h !== null && (typeof h === 'object' || typeof h === 'function') && #store in h) ? h.#store?.held?.id : undefined; }
	static refOf(h)           { return h !== null && (typeof h === 'object' || typeof h === 'function') && #gen in h ? h.#gen * ID_MULTIPLIER_BIGINT + BigInt(h.#ptr) : undefined; }
	static set onUnpark(fn)   { _unparkHook = typeof fn === 'function' ? fn : null; }
	static get onUnpark()     { return _unparkHook; }
	static get ownElements()  { return _ownElements; }
	static set ownElements(v) { _ownElements = v === true; }
	static dictOf(h)          { return (h.#store ?? Instance.ensureState(h)).dict; }
	static rawOf(h)           { if ((h.#flags & F_DEAD) !== 0 || _trits[h.#ptr] === 0) return undefined; if (_parkedHosts !== 0) Instance.unpark(h); return _values[h.#ptr]; }
	static head(h, ...v) {
		if ((h.#flags & F_DEAD) !== 0 || h.#zombie || _trits[h.#ptr] === 0) return undefined;
		if (_slotFlags[h.#ptr] & S_PARKED) Instance._wakeSlot(h.#ptr);
		return v.length === 0 ? get(h.#ptr) : (set(h.#ptr, v[0]), h);
	}
	static read(h, key) {
		if ((h.#flags & F_DEAD) !== 0 || _trits[h.#ptr] === 0) return undefined;
		if (_parkedHosts !== 0) Instance.unpark(h);
		if (h.#store === null) Instance.ensureState(h);
		return storeRead(h, key);
	}
	static write(h, key, val) {
		if ((h.#flags & F_DEAD) !== 0 || _trits[h.#ptr] === 0) return h;
		if (_parkedHosts !== 0) Instance.unpark(h);
		if (h.#store === null) Instance.ensureState(h);
		storeWrite(h, key, val); return h;
	}
	static hasKey(h, key) {
		if ((h.#flags & F_DEAD) !== 0 || _trits[h.#ptr] === 0 || h.#store === null) return false;
		const r = h.#store.dict.get(canonKey(key));
		return r != null && !!Signal.deref(r);
	}
	static remove(h, key) {
		if ((h.#flags & F_DEAD) !== 0 || _trits[h.#ptr] === 0 || h.#store === null) return false;
		if (_parkedHosts !== 0) Instance.unpark(h);
		return storeDelete(h, key);
	}
	static has(h, key) { return this.hasKey(h, key); }
	static door(h, name, owner) {
		if (name === 'ψ') return Instance.#triad(h, 'Δ', true, owner === undefined ? h : owner);
		return (typeof name === 'string' && DOOR_KEYS.has(name)) ? Instance.#triad(h, name, sigilMeta(name).type === 'union', null) : undefined;
	}

	static subtle = {
		Watcher: class Watcher {
			constructor(notifyFn) {
				if (typeof notifyFn !== 'function') throw new TypeError('Watcher expects a callback');
				this._notify = notifyFn;
				this._node   = _wire(encode(-1, -1, -1, 0, -1), () => this._notify(), 0);
			}

			watch(...signals) {
				if (Instance.dead(this._node)) return;
				const prev = _activePtr, prevGen = _activeGen;
				_activePtr = this._node[PTR]; _activeGen = Instance.genOf(this._node);
				for (const sig of signals) if (Instance.isSignal(sig) && !Instance.dead(sig)) track(Instance.ptrOf(sig));
				restoreActive(prev, prevGen);
				if (Instance.dead(this._node)) return;
				const v = _trits[this._node[PTR]];
				if (e_axis(v) === -1) _trits[this._node[PTR]] = v + SETTLE_DELTA;
			}
			unwatch() { if (!Instance.dead(this._node)) cleanupDeps(this._node[PTR]); }
		}
	};

	static get this() {
		if (this === Instance) return GLOBAL;
		if (Instance.#isMeta(this)) return Instance;
		const up = getPrototypeOf(this);
		return Instance.#isMeta(up) && CUSTOM_TAGS.get(String(up.id).toLowerCase()) === this ? Instance : up;
	}
	static get native() {
		for (let C = this; typeof C === 'function'; C = getPrototypeOf(C)) if (Instance.#isMeta(C)) return Instance.#nativeOf(C, this.prototype);
		return GLOBAL.HTMLElement;
	}
	static #nativeOf(Meta, from) {
		const minted = Meta.prototype;
		for (let p = from; p && p !== Meta; p = getPrototypeOf(p)) if (p === minted) return minted.constructor;
		const rec = Instance.tagOf.get($ownDesc(Meta, 'name')?.value);
		return rec && rec.proto ? rec.proto.constructor : minted.constructor;
	}
	static DISPOSE       = DISPOSE;
	static ASYNC_DISPOSE = ASYNC_DISPOSE;
	static Events        = ø({});

	static #finishGlobalTeardown(unmint) {
		try { init(L1); Instance.#ref = null; } catch (e) {}
		if (unmint) {
			for (const k of _MINTED_GLOBALS) { try { delete GLOBAL[k]; } catch (e) {} }
			_MINTED_GLOBALS.clear();
			for (const k of ['Instance', 'InstanceReady']) { try { delete GLOBAL[k]; } catch (e) {} }
		}
		return true;
	}
	static [DISPOSE](unmint = false) {
		if (this === Instance) {
			if (doc && doc.documentElement) for (const el of [...doc.querySelectorAll('*')]) { try { if (el[LEAF]) el.remove(true); } catch (e) {} }
			return Instance.#finishGlobalTeardown(unmint);
		}
		if (Instance.hasFlag(this, F_HANDLE)) { this.dispose(); return; }
		/* the instances first, as elements (their hooks, their place on the page), through the tree (C-OWNER): every
		 * element the class owns, whether or not the lifecycle batch has put it in the collection yet; then the
		 * collection for anything the tree does not hold (an older emit's instances); then the class's own node, whose
		 * release takes the method nodes and, through them, every run that was still alive */
		for (const el of ownedElements(this)) { try { el.remove(true); } catch (e) {} }
		for (const el of [...(this[ELEMENTS] ?? [])]) { try { el.remove(true); } catch (e) {} }
		Instance.#reclaim(this);
	}
	static async [ASYNC_DISPOSE](unmint = false) {
		if (this === Instance) {
			if (doc && doc.documentElement) for (const el of [...doc.querySelectorAll('*')]) { try { if (el[LEAF]) await this.disposeAsync(el); } catch (e) {} }
			return Instance.#finishGlobalTeardown(unmint);
		}
		if (Instance.hasFlag(this, F_HANDLE)) { this[DISPOSE](); return; }
		for (const el of ownedElements(this)) { try { await this.disposeAsync(el); } catch (e) {} }   /* doc:C-OWNER */
		for (const el of [...(this[ELEMENTS] ?? [])]) { try { await this.disposeAsync(el); } catch (e) {} }
		Instance.#reclaim(this);
	}
	static teardown(unmint)      { return (this === Signal || this === undefined) ? (init(L1), Instance.#ref = null, true) : this[DISPOSE](unmint); }
	static teardownAsync(unmint) { return this[ASYNC_DISPOSE](unmint); }
	static extend(K)             { return K; }

	static initEvents(CTX = GLOBAL) {
		if (this.Events.__minted) return this.Events;
		const pas = x => JSDOM.EVENTS.case[x] || (x ? x[0].toUpperCase() + x.slice(1) : '');
		for (const [prefix, alts] of entries(JSDOM.EVENTS.grammar)) {
			for (const alt of alts.split('|')) {
				if (prefix === '' && alt === '') continue;
				const evType = prefix + alt;
				let name = prefix === '' ? pas(evType) : pas(prefix) + pas(alt);
				if (REGISTRY[name] || CORE_TAGS.has(name.toLowerCase()) || _MINTED_GLOBALS.has(name) || name in CTX) name += 'Event';
				const Klass = eventClass(name, evType, CTX);
				defineProperty(this.Events, name, { value: Klass, enumerable: true, configurable: true });
				ifndef(CTX, name, () => {
					_MINTED_GLOBALS.add(name);
					return Reflect.defineProperty(CTX, name, { value: Klass, writable: true, configurable: true, enumerable: false });
				});
			}
		}
		defineProperty(this.Events, '__minted', { value: true, configurable: true });
		return this.Events;
	}

	static mergeJQuery(jq = GLOBAL.jQuery) {
		if (!jq || !jq.fn) return Instance;
		const probe = doc ? doc.createElement('div') : {};
		for (const name of getOwnPropertyNames(jq.fn)) {
			if (name === 'constructor' || name === 'init' || name === 'jquery' || name === 'length' || typeof jq.fn[name] !== 'function') continue;
			if (name in Instance.prototype || name in probe) continue;
			const fn = function (...args) {
				const wrapped = jq(this), out = wrapped[name](...args);
				return (out === wrapped || (out instanceof jq && out.length === 1 && out[0] === this)) ? this : out;
			};
			try { defineProperty(fn, 'name', { value: name, configurable: true }); } catch (e) {}
			const desc = { value: fn, configurable: true, enumerable: false, writable: true };
			defineProperty(Instance.prototype, name, desc);
			for (const f of _IFACES) if (!(name in f)) defineProperty(f, name, desc);
		}
		return Instance;
	}

	static get router()              { return _router(); }
	static get _builtinTransitions() { return _tr()?.presets || {}; }
	static app(name)                 { return APPS.get(name); }

	static plane(x) {
		const K = typeof x === 'function' ? x : null, proto = K !== null ? K.prototype : x;
		const kind = planeKind(proto);
		const mine = kind === 'dom' ? m => m !== '@cleanup' && m.charCodeAt(1) !== 64 : kind === 'event' ? m => EVENT_MOMENTS.test(m) : m => DATA_MOMENTS.test(m);
		const moments = [...MOMENTS].filter(mine);

		const symbols = kind === 'dom' ? [...MOMENTS].filter(m => m.charCodeAt(1) === 64) : [];
		const events = [];

		if (kind !== 'event') {

			const tagless = kind === 'dom' && !(typeof Node !== 'undefined' && proto instanceof Node);
			const from = tagless ? GLOBAL.HTMLElement?.prototype : K !== null ? proto : getPrototypeOf(proto);

			events.push(...nativeEvents(from));
			for (const t of CUSTOM_EVENTS) {
				if (!events.includes(t)) events.push(t);
			}
		}
		return { kind, moments, events, symbols };
	}

	static [INSTANCE](gen) {
		const Klass = this;
		let _it = null, _stopped = null, _seeded = null;
		if (typeof gen === 'function') {
			_it = gen.call(Klass);
			const _outer = _seeding;
			_seeding = _seeded = [];
			try {
				let r = _it.next();
				while (!r.done && typeof r.value === 'string') r = _it.next();
				_stopped = r;
			} finally { _seeding = _outer; }
		}
		armClassRoles(Klass);
		Instance.setFlag(Klass, F_LEVEL);
		const _parent   = getPrototypeOf(Klass);
		const _takes    = _stopped && !_stopped.done && _stopped.value === Klass;
		const _detaches = _stopped && !_stopped.done && _stopped.value === DETACH;
		const _superIn  = _takes && _parent && typeof _parent.then === 'function' ? _parent : RESOLVED;
		const drive = async (it, sup) => {
			let r = it.next(sup);
			while (!r.done) {
				try { var v = await r.value; } catch (e) { r = it.throw(e); continue; }
				r = it.next(v);
			}
		};
		if (_stopped && !_stopped.done) {
			const settled = RESOLVED.then(() => drive(_it, _superIn)).catch(error => { poisonPending(Klass, _seeded); throw error; });
			settled.catch(() => {});
			const _chain = (!_takes && !_detaches && _parent && typeof _parent.then === 'function') ? Promise.all([settled, _parent]).then(function () {}) : settled;
			_chain.catch(function () {});
			bindChain(Klass, _chain);
			if (typeof Klass.then !== 'function')
				defineProperty(Klass, 'then', { configurable: true, enumerable: false, get() { return thenFor(this); } });
		}
		return Klass;
	}

	static get _i18n() { return _I18N; }
	static i18n(translations) {
		_I18N = translations || null;
		if (doc) {
			const __intl = _plat()?.applyIntl;
			doc.querySelectorAll('intl[key]').forEach(el => { this.upgrade(el); if (__intl) __intl(el); });
		}
		return Instance;
	}

	static upgrade(node) {
		const el = Instance.#mintInPlace(node);
		if (el && doc && doc.contains(el)) this.enter(el);
		return el;
	}
	static #mintInPlace(node) {
		if (!node || node.nodeType !== 1) return null;
		if (MINTED.has(node)) return node;
		const Klass = CUSTOM_TAGS.get(node.localName);
		if (!Klass) return null;
		_UPGRADE = node;
		try { return new Klass(); } finally { _UPGRADE = null; }
	}
	static #upgradeIn(rootNode) {
		const sel = _upgradeSelector();
		if (!sel || !rootNode.querySelectorAll) return;
		if (rootNode.localName === 'template') { if (rootNode.hasAttribute('app')) initTemplateApp(rootNode); return; }
		try { var found = rootNode.querySelectorAll(sel); } catch (e) { return; }
		if (rootNode.matches && rootNode.matches(sel)) Instance.#mintInPlace(rootNode);
		for (const el of found) { if (el.localName === 'template') initTemplateApp(el); else Instance.#mintInPlace(el); }
	}

	static superup() {
		if (_SUPER.on) return Instance;
		this.powerup(); _SUPER.on = true; _upgradeSel = null;
		if (doc) _superSweep(doc);
		this.debug('info', '[Instance] ⚡⚡ super mode — declarative custom elements live');
		return Instance;
	}
	static superdown() {
		if (!_SUPER.on) return Instance;
		_SUPER.on = false; _upgradeSel = null;
		this.debug('info', '[Instance] ⚡⚡ super mode off — existing instances stay live');
		return Instance;
	}
	static powerup() {
		if (_ENGINE.on) return Instance;
		_ENGINE.on = true; _installTree();
		for (const pair of _ENGINE.pairs) pair[2] ? pair[2](true) : _engineSwapCtor(pair[0], pair[1]);
		this.debug('info', '[Instance] ⚡ engine powered up — live tree + native constructors redirected');
		return Instance;
	}
	static powerdown() {
		if (_SUPER.on) this.superdown();
		_ENGINE.ctors.forEach((original, proto) => { if (original) defineProperty(proto, 'constructor', original); else delete proto.constructor; });
		_ENGINE.ctors.clear(); _uninstallTree(); _ENGINE.on = false;
		this.debug('info', '[Instance] ⚡ engine powered down — native constructors restored');
		return Instance;
	}

	static #once; static #boot; static #debugger;
	static debug(...args)       { if (Instance.#debugger) console.warn(...args); else return null; }
	static debugMode(on = true) { Instance.#debugger = !!on; return Instance.#debugger; }
	static #warn(...args)       { console.warn(...args); }

	static {
		defineProperties(this, {

			[Symbol.species]: { get() { wksTell(this, '@@species'); return this; }, configurable: false },
			mode: { value: 'strict' },
			id: {
				get()  { return 'INSTANCE'; },
				set(v) { if (this !== Instance) defineProperty(this, 'id', { value: v, writable: true, configurable: true, enumerable: true }); },
				configurable: true
			},
			style:   { get() { return Instance.#liveStyle(this); }, set(v) { Instance.#setStyle(this, v); }, configurable: true },
			expando: { value: ('Instance' + (+new Date() + Math.random())).replace(/\./g, '') },
			UID:     { writable: true, configurable: true, value(key = '') { return Symbol(String(key)); } },
			debugConstruct: {
				writable: true, configurable: true,
				value(fn) {
					const levelName = (rec, all) => {
						const mine = all.filter(l => l.element === rec.element), k = mine.indexOf(rec), chain = [];
						for (let C = rec.element && rec.element.constructor; typeof C === 'function' && chain.length < 64; C = getPrototypeOf(C)) chain.push(C);
						const C = k > -1 ? chain[mine.length - 1 - k] : null;
						return String((C && C.name) || (rec.Level && rec.Level.name) || rec.Level);
					};
					const session = (_DEBUG.session = { levels: [], log: [] });
					try { var element = fn(); } finally { _DEBUG.session = null; }
					let li = 0, pending = null;
					return {
						element,
						levels: session.levels.map(l => levelName(l, session.levels)),
						log: session.log,
						step() {
							while (li < session.levels.length) {
								const lv = session.levels[li], r = lv.it.next(pending);
								pending = undefined;
								if (r.done) { lv.done = true; li++; continue; }
								const entry = typeof r.value === 'string'
									? { name: r.value, level: levelName(lv, session.levels) }
									: (li++, { kind: 'partition', level: levelName(lv, session.levels) });
								session.log.push(entry);
								return { done: false, at: entry, element };
							}
							return { done: true, element };
						},
						runToEnd() { while (!this.step().done); return element; }
					};
				}
			},
			tagOf: { writable: false, configurable: true, value: new Map() },
			isIntrinsic: {
				writable: true, configurable: true,
				value(className, field) {
					const rec = Instance.tagOf.get(String(className)) ?? (className === 'Instance' && typeof HTMLElement === 'function' ? { proto: null, parent: HTMLElement.prototype } : null);
					if (!rec) return undefined;
					const cache = (Instance.isIntrinsic._c ??= new Map());
					const kinds = cache.getOrInsertComputed(className, () => {
						const m = new Map();
						const add = p => {
							for (const n of getOwnPropertyNames(p)) {
								if (n === 'constructor' || m.has(n)) continue;
								const d = $ownDesc(p, n);
								m.set(n, typeof d.value === 'function' ? 'method' : d.get ? (d.set ? 'property' : 'readonly') : d.writable ? 'property' : 'readonly');
							}
						};
						if (rec.proto) add(rec.proto);
						for (let p = rec.parent; p && p !== Object.prototype; p = getPrototypeOf(p)) add(p);
						return m;
					});
					return kinds.get(String(field)) || false;
				}
			},
			UNS: { writable: true, configurable: true, value(prefix) { const ns = Instance.UUID(prefix); return key => Symbol.for(Symbol.keyFor(ns) + '/' + key); } }
		});
	}

	constructor(...args) {
		if (typeof args[0] === 'number' && typeof args[1] === 'bigint') {
			const host = args[2];
			super(host);
			this.#ptr = args[0]; this.#gen = args[1];
			this.#flags = host === undefined ? F_HANDLE : (_FLAGS.get(host) || 0);
			if (args[1] === -1n) this.#flags |= F_DEAD;
			return this;
		}
		const target = new.target;
		if (target === Instance) {
			if (!Instance.#boot) {
				let p;
				try { if (!Instance.#once) Instance.#initialize(args[0]); p = Promise.resolve(Instance); }
				catch (e) { p = Promise.reject(e); p.catch(function () {}); }
				Instance.#boot = p;
			}
			return super(Instance.#boot.then(v => v));
		}

		if (_holding) { _holding = false; if (args.length === 1 && typeof args[0] === 'number') args = []; }
		const adopted = Instance.#element(target);
		const element = adopted || createElement(target.id || 'div', target.ns || 'html');
		if (!_PRISTINE.has(element)) { const np = getPrototypeOf(element); registerPristine(element, np, getPrototypeOf(np)); }
		setPrototypeOf(element, target.prototype);
		{ const _m = Instance.#chain(target).marker; if (_m) element.setAttribute('data-is', _m); }
		if (!adopted && _ADOPT) _ADOPT.appendChild(element);

		const { route, selectors, content: contentItems, events, init } = DSL.split(args);
		defineProperty(element, MADE_WITH, { value: args, configurable: true });
		if (selectors) for (const sel of selectors) DSL.applySelector(element, sel);
		const frag = DSL.content(contentItems, doc);
		if (frag) element.appendChild(frag);

		const ptr = allocNode();
		_trits[ptr] = TRIT_STATE;
		_classOf[ptr] = classId(target);
		/* AN ELEMENT IS ITS CLASS'S CHILD (C-OWNER, ruled 2 Dec 2026: "The same way elements are child objects of their
		 * constructor, methods are child objects of their class."). The class's node exists by now (#element registered
		 * the class, C-DEFINITION), so the element's node is adopted under it at birth: Card.dispose() reaches every
		 * instance through the tree, and ownerOf(el) is Card. C-OWNERELEMENT stands — the running effect never owns an
		 * element — except under _ownElements, the explicit mode, which keeps the last word below. */
		{ const _cp = storeOf(target) !== undefined && storeOf(target) !== null ? Instance.ptrOf(target) : 0; if (_cp !== 0 && _trits[_cp] !== 0) adopt(_cp, ptr); }
		if (_ownElements && _activePtr !== 0) adopt(_activePtr, ptr);
		super(element);
		this.#ptr = ptr; this.#gen = _nodeGen[ptr];
		this.#flags = _FLAGS.get(element) || 0;
		_handles[ptr] = element;
		defineProperty(element, REACTIVE_STORE, { value: element, configurable: true });
		Instance.#registerHost(element);

		element[LEAF] = target;
		MINTED.set(element, target);
		if (element.isConnected) Instance.register(element); else _parkSoon(element, false);
		for (const ev of events) attachEvent(element, ev);
		{
			const plane = planeOf(target.prototype);
			if (plane !== NO_PLANE) {
				for (let i = 0; i < plane.types.length; i++) element.addEventListener(plane.types[i], PLANE_LISTENER);
				if (plane.attributes) Instance.#hearAttributes(element);
			}
		}
		if (init !== null) { if (levelsOf(target).length) INIT_ARGS.set(element, init); else applyInit(element, init); }
		if (route !== null && doc) routeNew(element, route, target);
		if (handlersOf(target.prototype, '@new').length) {
			if (levelsOf(target).length) NEW_ARGS.set(element, args); else fireNew(element, args);
		}
		/* ARMED AT NEW WITHOUT A HOOK (ruled 3 Dec 2026: "The effect scan is a weakmap, new checks it. If its the same,
		 * proceed as normal." — "don't use the compiler where the browser suffices"). A chain with no level mark — a
		 * hand-written class, an older emit — has no hook to arm at, so the mint arms it here: the getters' memos and
		 * the effects, from the same scans (EFFECT_NAMES, a WeakMap by leaf class) a compiled class is armed from at
		 * its last hook. The constructor's own writes come after super() returns, so the first runs seed what they
		 * read (_armingRuns, as a reactive class's do under C-SIGNALPROXY) and run again when those writes land. */
		if (typeof element === 'object' && levelsOf(target).length === 0) { _armingRuns++; try { armDerived(element); armEffects(element); } finally { _armingRuns--; } }
		return element;
	}

	appendTo(targetOrSelector) {
		const parent = targetOrSelector === 'body' ? doc.body : typeof targetOrSelector === 'string' ? doc.querySelector(targetOrSelector) : targetOrSelector;
		if (parent) Instance.reattach(this, parent, null);
		return this;
	}

	get worker() {
		return this[PROXIES]('worker', function () {
			const el = this, kept = new Map();
			let calls = 0, last = null;
			const spawn = fn => {
				const url = URL.createObjectURL(new Blob([`const f = (${fn.toString()}); self.onmessage = e => { const m = e.data; if (m === null || typeof m !== 'object' || m.__call === undefined) return self.postMessage(f(m)); Promise.resolve().then(() => f(m.data)).then(value => self.postMessage({ __call: m.__call, value }), error => self.postMessage({ __call: m.__call, error: String((error && error.message) || error) })); };`], { type: 'application/javascript' }));
				const k = { w: new Worker(url), waiting: new Map(), end() { k.w.terminate(); URL.revokeObjectURL(url); for (const p of k.waiting.values()) p.reject(new Error('the worker ended')); k.waiting.clear(); } };
				k.w.addEventListener('message', e => {
					const m = e.data, p = m !== null && typeof m === 'object' && m.__call !== undefined ? k.waiting.get(m.__call) : undefined;
					if (p === undefined) return;
					k.waiting.delete(m.__call);
					if ('error' in m) p.reject(new Error(m.error)); else p.resolve(m.value);
				});
				k.w.addEventListener('error', e => { for (const p of k.waiting.values()) p.reject(e); k.waiting.clear(); });
				return k;
			};
			const ask = (k, data) => new Promise((resolve, reject) => { const id = ++calls; k.waiting.set(id, { resolve, reject }); k.w.postMessage({ __call: id, data }); });
			const iface = {
				run(fn, data)  { return Instance.makeChainable(ask(last = kept.getOrInsertComputed(fn, () => spawn(fn)), data)); },
				post(data)     { last?.w.postMessage(data); return p; },
				on(event, cb)  { last?.w.addEventListener(event, cb); return p; },
				off(event, cb) { last?.w.removeEventListener(event, cb); return p; },
				remove()       { for (const k of kept.values()) k.end(); kept.clear(); last = null; return el; }
			};
			const p = _callableIface(iface, (_, fn, data) => { const k = spawn(fn); return Instance.makeChainable(ask(k, data).finally(() => k.end())); });
			return p;
		});
	}
	get socket() {
		return this[PROXIES]('socket', function () {
			const el = this;
			let _socket = null;
			const iface = {
				send(data)     { _socket?.send(typeof data === 'string' ? data : JSON.stringify(data)); return p; },
				on(event, cb)  { _socket?.addEventListener(event, cb); return p; },
				off(event, cb) { _socket?.removeEventListener(event, cb); return p; },
				close()        { _socket?.close(); _socket = null; return el; },
				remove()       { this.close(); return el; }
			};
			const p = _callableIface(iface, (_, url, protocols) => { _socket?.close(); _socket = protocols ? new WebSocket(url, protocols) : new WebSocket(url); return p; });
			return p;
		});
	}
	get listen() {
		return this[PROXIES]('listen', function () {

			const el = this, channels = new Map();
			const dispatch = e => {
				if (el.contentWindow && e.source !== el.contentWindow) return;
				const { channel, data } = e.data ?? {};
				if (channel) channels.get(channel)?.forEach(cb => cb(data, e));
			};
			const iface = {
				off(channel, cb) { channels.get(channel)?.delete(cb); return p; },
				post(channel, data, origin = '*') { (el.contentWindow ?? (window.parent !== window ? window.parent : window)).postMessage({ channel, data }, origin); return p; },
				remove() { window.removeEventListener('message', dispatch); channels.clear(); return el; }
			};
			const p = _callableIface(iface, (_, channel, cb) => {
				if (!channels.size) window.addEventListener('message', dispatch);
				channels.getOrInsertComputed(channel, () => new Set()).add(cb);
				return p;
			});
			return p;
		});
	}

	get ref()   { return this.#gen * ID_MULTIPLIER_BIGINT + BigInt(this.#ptr); }
	get ptr()   { return this.#ptr; }
	get instance() {
		for (let p = getPrototypeOf(this); p; p = getPrototypeOf(p)) if (typeof p === 'function') return Instance.#nativeOf(p, this);
		return undefined;
	}
	/* `$` IS THE DOOR (C-VALUES, re-ruled 30 Nov 2026): `el.$` and `el.Φ` are one object, so `el.$.count` is the field's
	 * handle — written to an intrinsic it binds (`el.textContent = el.$.count`), and it stands for its value everywhere a
	 * value is wanted (HANDLE_MISS, below the class). From 13 to 30 Nov `$` handed values (`#triad(…, true)`); the owner
	 * ruled it back: "#2 and put back Symbol.iterator on the proxy … Φ === $". The values door stays as a seam. */
	get $()     { return Instance.door(this, '$'); }   /* doc:C-VALUES */
	get $$()    { return Instance.door(this, '$$'); }
	get Δ()     { return Instance.door(this, 'Δ');  }
	get ΔΔ()    { return Instance.door(this, 'ΔΔ'); }
	get Σ()     { return Instance.door(this, 'Σ');  }
	get ΣΣ()    { return Instance.door(this, 'ΣΣ'); }
	get Φ()     { return Instance.door(this, 'Φ');  }
	get ΦΦ()    { return Instance.door(this, 'ΦΦ'); }
	get ψ()     { return Instance.door(this, 'ψ', this); }
	ψFor(owner) { return Instance.door(this, 'ψ', owner); }

	[CALL](...args) {
		if ((this.#flags & F_DEAD) !== 0) {
			if (args.length === 0 || (typeof args[0] === 'function' && !Instance.hasFlag(args[0], F_HANDLE))) return undefined;
			const b = this.#store;
			return b !== null && b.factory !== null ? undefined : this;
		}
		if (_slotFlags[this.#ptr] & S_PARKED) Instance._wakeSlot(this.#ptr);
		if (this.#store !== null && this.#store.factory !== null) return this.#computeMemo(args);
		if (args.length === 0) {
			const home = _nodeHome.get(this.#ptr);
			return home !== void 0 ? Instance.read(home.store, home.key) : get(this.#ptr);
		}
		if (typeof args[0] === 'function' && !Instance.hasFlag(args[0], F_HANDLE)) { installRecipe(this.#ptr, args[0], args[1]); return this; }
		const acc = _accessorSet.size !== 0 ? _accessorSet.get(this.#ptr) : undefined;
		if (acc !== undefined) {
			acc.call(this, args[0]);
			if (!this.#zombie && t_axis(_trits[this.#ptr]) !== 0) trigger(this.#ptr);
			return this;
		}
		if (isRunnable(this.#ptr)) {
			if (bindOperands(this.#ptr, args)) return this;
			installConstant(this.#ptr, args[0]); return this;
		}
		if (_temporalEntropy[this.#ptr] === 0) { installConstant(this.#ptr, args[0]); return this; }
		set(this.#ptr, args[0]); return this;
	}

	_storeGet(...args) {
		if (this.#zombie) return void 0;
		if (_slotFlags[this.#ptr] & S_PARKED) Instance._wakeSlot(this.#ptr);
		const st = this.#store;
		if (st !== null && st.factory !== null) return this.#computeMemo(args);
		if (args.length === 0) return get(this.#ptr);
		if (st === null) Instance.ensureState(this);
		return storeRead(this, args[0]);
	}
	peek() { return this.#zombie ? void 0 : get(this.#ptr, false); }

	_storeSet(...args) {
		if (this.#zombie) return this;
		if (_slotFlags[this.#ptr] & S_PARKED) Instance._wakeSlot(this.#ptr);
		const st = this.#store;
		if (st !== null && st.factory !== null)
			throw new Error('[Chimera] Store(factory): set() unavailable — values are computed; use get(...args)');
		if (args.length === 0) return this;
		if (args.length === 1) {
			const p = this.#ptr, s = _accessorSet.size !== 0 ? _accessorSet.get(p) : undefined;
			if (s !== undefined) { s.call(this, args[0]); if (!this.#zombie && t_axis(_trits[p]) !== 0) trigger(p); }
			else if ((isRunnable(p) || _temporalEntropy[p] === 0) && !isFrozen(p)) installConstant(p, args[0]);
			else set(p, args[0]);
			return this;
		}
		if (st === null) Instance.ensureState(this);
		if (args[2] === true) {
			const ref = this.#store.dict.get(canonKey(args[0]));
			if (ref != null) { const node = Signal.deref(ref); if (node && !isFrozen(node[PTR])) silentSet(node[PTR], args[1]); }
			return this;
		}
		storeWrite(this, args[0], args[1]);
		return this;
	}

	delete(...args) {
		if (this.#zombie) return false;
		if (_slotFlags[this.#ptr] & S_PARKED) Instance._wakeSlot(this.#ptr);
		const bag = this.#store;
		if (bag !== null && bag.factory !== null) {
			const sig = bag.sigOf(args);
			if (this.#zombie) return false;
			const leaf = Instance.#trieWalk(bag.trieRoot, sig, false);
			if (!leaf?.node) return false;
			const { [PTR]: ptr, [GEN]: gen } = leaf.node;
			Instance.#triePrune(leaf); bag.liveCount--;
			if (ptr === this.#ptr) { Instance.#retypeInert(ptr); return true; }
			const qi = bag.leafQueue.findIndex(e => e[PTR] === ptr && e[GEN] === gen);
			if (qi >= 0) bag.leafQueue.splice(qi, 1);
			if (isLive(ptr, gen)) { disposeByHand(ptr); cleanupAtRest(); }
			return true;
		}
		if (args.length === 0) { this.dispose(); return true; }
		return bag === null ? false : storeDelete(this, args[0]);
	}

	clear(storeOnly) {
		if (!this.#zombie) {
			if (_slotFlags[this.#ptr] & S_PARKED) Instance._wakeSlot(this.#ptr);
			const st = this.#store;
			if (st !== null) {
				if (st.factory !== null) {
					Instance.#clearLeaves(st);
					if (!this.#zombie && (isRunnable(this.#ptr) || _temporalEntropy[this.#ptr] === 0)) Instance.#retypeInert(this.#ptr);
					return this;
				}
				Instance.#clearKeys(st);
			}
			if (!this.#zombie) {
				const p = this.#ptr;
				if ((isRunnable(p) || _temporalEntropy[p] === 0) && !isFrozen(p)) installConstant(p, undefined); else set(p, undefined);
			}
		}
		if (!storeOnly && this.nodeType === 1) this.textContent = '';
		return this;
	}

	_storeHas(...args) {
		if (this.#zombie) return args.length === 0 ? 0 : false;
		const st = this.#store;
		if (st === null) return args.length === 0 ? 0 : false;
		if (args.length === 0) {
			if (st.factory !== null) {
				let n = isRunnable(this.#ptr) ? 1 : 0;
				for (const e of st.leafQueue) if (isLive(e[PTR], e[GEN])) n++;
				return n;
			}
			let n = 0;
			for (const ref of st.dict.values()) { const node = Signal.deref(ref); if (node && _trits[node[PTR]] > 40) n++; }
			return n;
		}
		if (st.factory !== null) {
			const leaf = Instance.#trieWalk(st.trieRoot, st.sigOf(args), false);
			return !!(leaf?.node && _nodeGen[leaf.node[PTR]] === leaf.node[GEN] && _trits[leaf.node[PTR]] > 40);
		}
		const r = st.dict.get(canonKey(args[0]));
		return r != null && !!Signal.deref(r);
	}

	update(key, fn) {
		if (this.#zombie) throw new TypeError('Store has been disposed');
		if (typeof key === 'function' && fn === undefined) { this._storeSet(key(get(this.#ptr, false))); return true; }
		if (this.#store === null) Instance.ensureState(this);
		Instance.write(this, key, typeof fn === 'function' ? fn(storeRead(this, key)) : fn);
		return true;
	}
	poke(v) { const st = this.#store; if (st !== null && st.factory !== null) noStore('poke'); if (!this.#zombie) rawset(this.#ptr, v); return this; }
	attach(sign) {
		if (this.#zombie) throw new TypeError('Disposed');
		attach(this.#ptr, sign === undefined ? undefined : (sign === -1 || sign === false) ? -1 : 1);
		return this;
	}
	freeze() {
		if (this.#zombie) return this;
		const st = this.#store;
		if (st !== null) {
			for (const ref of st.dict.values()) { const node = Signal.deref(ref); if (node && !isFrozen(node[PTR])) freeze(node[PTR], true); }
			if (st.factory !== null) return this;
		}
		freeze(this.#ptr); return this;
	}
	thaw() {
		if (this.#zombie) return this;
		thaw(this.#ptr);
		const st = this.#store;
		if (st !== null) for (const ref of st.dict.values()) { const node = Signal.deref(ref); if (node && isFrozen(node[PTR])) thaw(node[PTR]); }
		return this;
	}
	keep() { if (!this.#zombie) adopt(root()[PTR], this.#ptr); return this; }

	raw() {
		if (this.#zombie) return undefined;
		if (_slotFlags[this.#ptr] & S_PARKED) Instance._wakeSlot(this.#ptr);
		return _values[this.#ptr];
	}
	compose(...args) {
		if (this.#zombie) return undefined;
		if (_slotFlags[this.#ptr] & S_PARKED) Instance._wakeSlot(this.#ptr);
		const ptr = this.#ptr, gen = this.#gen, isState = !isRunnable(ptr);
		if (args.length === 0) {
			const s = _predicates[ptr];
			return s === undefined ? [] : s.map(e => e.name !== undefined ? [e.name, e.args] : ['(anonymous)']);
		}
		if (args[0] === null) {
			if (_predicates[ptr] === undefined) return this;
			_predicates[ptr] = undefined;
			if (isState) {
				const prev = _ctx[ptr]; _ctx[ptr] = undefined; cleanupDeps(ptr);
				if (!is(prev, _values[ptr]) && t_axis(_trits[ptr]) !== 0) trigger(ptr);
			} else { _trits[ptr] = r_axis(_trits[ptr], -1); trigger(ptr); }
			return this;
		}
		let entry;
		if (typeof args[0] === 'function') entry = ø({ fn: args[0] });
		else {
			const name = String(args[0]), reg = _composers.get(name);
			if (!reg) throw new TypeError('[Chimera] compose: no composer named "' + name + '" — Signal.compose(name, factory) first');
			const gArgs = args.slice(1);
			entry = ø({ name, args: gArgs, fn: reg(...gArgs) });
			if (!isLive(ptr, gen)) return undefined;
		}
		if (typeof entry.fn !== 'function') throw new TypeError('[Chimera] compose: the factory must return a gate function');
		(_predicates[ptr] ??= []).push(entry);
		if (isState) {
			if (e_axis(_trits[ptr]) === 0 && _parkedTrit[ptr] === 0) _trits[ptr] = e_axis(_trits[ptr], -1);
			cleanupDeps(ptr);
			const prev = _ctx[ptr], out = runMembrane(ptr, _values[ptr]);
			if (out !== VETO && isLive(ptr, gen)) { _ctx[ptr] = out; if (!is(prev, out) && t_axis(_trits[ptr]) !== 0) trigger(ptr); }
		} else { _trits[ptr] = r_axis(_trits[ptr], -1); trigger(ptr); }
		let dead = false;
		return function off() {
			if (dead) return; dead = true;
			if (!isLive(ptr, gen)) return;
			if (_slotFlags[ptr] & S_PARKED) Instance._wakeSlot(ptr);
			const s = _predicates[ptr]; if (!s) return;
			const i = s.indexOf(entry); if (i >= 0) s.splice(i, 1);
			if (s.length === 0) _predicates[ptr] = undefined;
			if (!isRunnable(ptr)) {
				cleanupDeps(ptr);
				const prev = _ctx[ptr], out = runMembrane(ptr, _values[ptr]);
				if (!isLive(ptr, gen)) return;
				const pub = out === VETO ? prev : out;
				_ctx[ptr] = _predicates[ptr] === undefined ? undefined : pub;
				if (!is(prev, pub) && t_axis(_trits[ptr]) !== 0) trigger(ptr);
			} else { _trits[ptr] = r_axis(_trits[ptr], -1); trigger(ptr); }
		};
	}

	map(fn) {
		if (!Instance.hasFlag(this, F_HANDLE)) return _ARRAY_VERBS.get('map').apply(this, arguments);
		return _wire(TRIT_COMPUTED, () => this.#zombie ? null : fn(this.get()), 0);
	}
	filter(pred) {
		if (!Instance.hasFlag(this, F_HANDLE)) return _ARRAY_VERBS.get('filter').apply(this, arguments);
		let last = this.peek();
		return _wire(TRIT_COMPUTED, () => { if (this.#zombie) return (last = undefined); const v = this.get(); if (pred(v)) last = v; return last; }, 0);
	}
	combine(o, fn) {
		return _wire(TRIT_COMPUTED, () => {
			const oSig = o && typeof o.get === 'function';
			return (this.#zombie || (oSig && Instance.isZombie(o))) ? undefined : fn(this.get(), oSig ? o.get() : o);
		}, 0);
	}

	trigger(event, detail = null, options = {}) {
		const evType = _normEvent(event);
		const native = typeof window !== 'undefined' && ('on' + evType) in window;
		const evt    = native
			? new Event(evType, { bubbles: true, cancelable: true, ...options })
			: new CustomEvent(evType, { bubbles: true, composed: true, cancelable: false, detail: detail ?? {}, ...options });
		this.dispatchEvent(evt); return this;
	}
	emit(...a) { return this.trigger(...a); }

	notify(...args) {
		const subs = _SUBS.get(this);
		if (subs) for (const cb of [...subs]) { try { cb.apply(this, args); } catch (e) { console.warn('[Instance] notify subscriber error:', e); } }
		if (typeof args[0] === 'string' && typeof args[1] === 'function')
			this.emit(':'.repeat(typeof args[2] === 'number' ? args[2] : 1) + 'addition', { type: args[0], listener: args[1] });
		return this;
	}

	subscribe(a, b, c) {
		if (Instance.hasFlag(this, F_HANDLE) || (arguments.length === 1 && Instance.isSignal(a))) {
			if (!Instance.isSignal(a)) throw new TypeError('Expected a Signal');
			if (this.#zombie || Instance.isZombie(a)) throw new TypeError('Cannot subscribe to/from a disposed signal');
			const consumerPtr = this.#ptr, sourcePtr = a.#ptr;
			if (t_axis(_trits[consumerPtr]) === 0) throw new TypeError('An untracked signal cannot subscribe');
			if (t_axis(_trits[sourcePtr]) === 0) throw new TypeError('Cannot subscribe to an untracked signal');
			return subscribe(consumerPtr, sourcePtr);
		}
		if (typeof a === 'function' && typeof c === 'function' && (typeof b === 'function' || (typeof b === 'string' && (b[0] === '$' || b[0] === 'Δ')))) {
			const read = typeof b === 'function' ? b : () => a[b];
			let first = true;
			return _instEffect(this, () => { const v = read.call(this); if (first) { first = false; return; } c.call(this, v, this); });
		}
		if (typeof a !== 'function') return this;
		const set = _SUBS.getOrInsertComputed(this, () => new Set());
		set.add(a);
		return () => set.delete(a);
	}
	unsubscribe(cb) {
		if (Instance.hasFlag(this, F_HANDLE) || Instance.isSignal(cb)) {
			if (!Instance.isSignal(cb)) throw new TypeError('Expected a Signal');
			return (this.#zombie || Instance.isZombie(cb)) ? false : unsubscribe(this.#ptr, cb.#ptr);
		}
		const set = _SUBS.get(this);
		if (set) { if (cb) set.delete(cb); else set.clear(); }
		return this;
	}

	_wireStandardInterceptors() {
		if (Instance.hasFlag(this, F_WIRED)) return this;
		Instance.setFlag(this, F_WIRED);
		const add = this.addEventListener.bind(this), rem = this.removeEventListener.bind(this);
		defineProperty(this, 'addEventListener',    { configurable: true, writable: true, value: (t, l, o) => { add(t, l, o); if (!_inOn) this.emit(':addition', { type: t, listener: l, options: o }); } });
		defineProperty(this, 'removeEventListener', { configurable: true, writable: true, value: (t, l, o) => { rem(t, l, o); this.emit(':removal',  { type: t, listener: l, options: o }); } });
		return this;
	}

	effect(fn) {
		if (Instance.hasFlag(this, F_HANDLE)) {
			if (this.#zombie) return;
			const c = _wire(TRIT_EFFECT, fn, -1);
			if (Instance.dead(c)) return c;
			if (this.#zombie) { c.dispose(); return c; }
			adopt(this.#ptr, c[PTR]); return c;
		}
		_instEffect(this, fn); return this;
	}

	once(typeOrConds, selOrFn, fnArg) {
		let sel = null, cb = selOrFn;
		if (typeof selOrFn === 'string') { sel = selOrFn; cb = fnArg; }
		if (typeof cb !== 'function') return this;
		if (typeOrConds !== null && typeof typeOrConds === 'object') {
			let done = false, disp;
			disp = this.on(typeOrConds, (...args) => {
				if (done) return; done = true;
				try { return cb.apply(this, args); } finally { if (typeof disp === 'function') disp(); }
			});
			return disp;
		}
		const el = this, t = String(typeOrConds);
		if (t[0] !== '@' && !sel) return this.on(t, cb, { once: true });
		let done = false;
		const wrapper = function (...a) {
			if (done) return; done = true;
			const r = cb.apply(this, a);
			if (t[0] !== '@') el.off(t, wrapper);
			return r;
		};
		wrapper._original = cb;
		return sel ? this.on(t, sel, wrapper) : this.on(t, wrapper);
	}

	bind(first, second, third) {
		if (typeof first === 'string' && typeof second === 'string' && typeof third === 'function')
			return this.on(first, e => { const r = third.call(this, this.$, this, e); if (r !== undefined) this.set(second, r); });
		if (typeof first === 'string' && typeof second === 'function') return this.bind({ [first]: second });
		if (first !== null && typeof first === 'object') {
			const pairs = entries(first);
			this.ψ(() => { for (const [k, fn] of pairs) { const r = fn.call(this, this.$, this); if (r !== undefined) this.set(k, r); } });
		}
		return this;
	}

	callbind() {
		const el = this, chain = name => (...a) => (el[name](...a), el), pass = name => (...a) => el[name](...a);
		return Object.freeze({
			el, $: el.$, $$: el.$$, '@': el['@'], ψ: el.ψ,
			set: chain('set'), add: chain('add'), emit: chain('emit'), trigger: chain('trigger'),
			on: chain('on'), off: chain('off'), once: chain('once'), bind: chain('bind'),
			find: pass('find'), findAll: pass('findAll'), peek: k => el.$(k),
			effect: (fn, key, opts) => (el.ψ(fn, key, opts), el), batch: fn => Signal.batch(fn), untrack: fn => Signal.untrack(fn),
			signal: v => el.signal(v), computed: fn => el.computed(fn), watch: (src, fn) => el.watch(src, fn),
			readonly: sig => el.readonly(sig), resource: fn => el.resource(fn), inherit: (k, src) => (el.inherit(k, src), el),
			clone: deep => el.clone(deep), remove: t => (el.remove(t), el), get: (k, o) => el.get(k, o), has: t => el.has(t),
			inspect: () => el.inspect(), subscribe: cb => el.subscribe(cb), unsubscribe: cb => (el.unsubscribe(cb), el),
			notify: (...a) => (el.notify(...a), el), post: (u, b, o) => (el.post(u, b, o), el),
		});
	}

	get(key, opts) {
		if (Instance.hasFlag(this, F_HANDLE)) return this._storeGet(...arguments);
		if (arguments.length === 0) return Instance.head(this);
		if (key == null) return undefined;
		const k = String(key);
		if (_looksLikeURL(k)) return _http('GET', k, opts, arguments[2]);
		if (/^[$ΔΣ@Φ]/.test(k)) return this[k];
		if (k[0] === '.') return this.classList.contains(k.slice(1));
		if (k in this) return this[k];
		if (k === 'text') return this.textContent;
		return (this.hasAttribute && this.hasAttribute(k)) ? this.getAttribute(k) : undefined;
	}

	has(target) {
		if (Instance.hasFlag(this, F_HANDLE) || arguments.length !== 1) return this._storeHas(...arguments);
		if (typeof Node !== 'undefined' && target instanceof Node) return this.contains(target);
		const k = String(target);
		if (/^[$ΔΣ@Φ]/.test(k)) { const ss = this[REACTIVE_STORE]; return !!(ss && Instance.hasKey(ss, k)); }
		if (k[0] === '.') return this.classList.contains(k.slice(1));
		return (k in this) || (this.hasAttribute ? this.hasAttribute(k) : false);
	}

	remove(target) {
		if (target === undefined) return Instance.detach(this);
		if (target === true)      return Instance.dispose(this);
		if (typeof Node !== 'undefined' && target instanceof Node) {
			if (target.parentNode === this) this.removeChild(target);
			return this;
		}
		const k = String(target);
		if (k[0] === '@' || (k[0] === ':' && k[1] === ':')) { this.off(k); return this; }
		if (/^[$ΔΣΦ]/.test(k)) { const ss = this[REACTIVE_STORE]; if (ss) Instance.remove(ss, k); return this; }
		if (k[0] === '.') { this.classList.remove(k.slice(1)); return this; }
		this.removeAttribute(k); return this;
	}

	batch(a) {
		if (typeof a === 'function') return Signal.batch(a);
		if (a !== null && typeof a === 'object') { Signal.batch(() => { for (const k of objKeys(a)) this.set(k, a[k]); }); return this; }
		return this;
	}
	untrack(fn) { return Signal.untrack(fn); }

	inspect() {
		const ss = this[REACTIVE_STORE], store = {};
		if (ss) for (const k of Instance.dictOf(ss).keys()) if (!String(k).endsWith('$$effect')) store[k] = Signal.untrack(() => this[k]);
		return {
			tag: this.localName, id: this.id || null, classes: [...this.classList],
			attributes: this.attributes ? this.attributes.length : 0, children: this.children.length, store
		};
	}

	post(url, body, opts) {
		if (opts && opts.message) { console.warn('[Instance] post(): message-channel interop is stubbed'); return this; }
		return _http('POST', String(url), body, opts);
	}
	query(url, data, opts) {
		const flat = data == null || data instanceof URLSearchParams || (typeof data === 'object' && getPrototypeOf(data) === Object.prototype && !values(data).some(v => v !== null && typeof v === 'object'));
		return _http(flat ? 'GET' : 'POST', String(url), data, opts);
	}
	fetch(url, opts) { return _http('', String(url), undefined, opts, 'raw'); }
	load(url, params, opts) {
		return _seq(this, _http('GET', String(url), params, opts, 'text').then(markup => { if (!Instance.hasFlag(this, F_RELEASED)) this.innerHTML = markup; }));
	}
	lazyLoad(url, params, opts) {
		const el = this;
		return Instance.makeChainable(new Promise((resolve, reject) => {
			const go = () => el.load(url, params, opts).then(resolve, reject);
			if (typeof IntersectionObserver !== 'function') return go();
			const seen = new IntersectionObserver(list => { if (list.some(x => x.isIntersecting)) { seen.disconnect(); go(); } });
			seen.observe(el);
		}));
	}

	addClass(...names)    { for (const n of names) _valued(this, n, x => { for (const c of String(x).split(/\s+/)) if (c) this.classList.add(c); }, this.className); return this; }
	removeClass(...names) { if (names.length === 0) this.removeAttribute('class'); for (const n of names) _valued(this, n, x => { for (const c of String(x).split(/\s+/)) if (c) this.classList.remove(c); }, this.className); return this; }
	toggleClass(name, on) { _valued(this, name, x => { for (const c of String(x).split(/\s+/)) if (c) this.classList.toggle(c, on); }, this.className); return this; }
	hasClass(name)        { return this.classList.contains(String(name)); }
	attr(name, value) {
		if (name !== null && typeof name === 'object') { for (const [k, v] of entries(name)) this.attr(k, v); return this; }
		if (arguments.length < 2) { const v = this.getAttribute(name); return v === null ? undefined : v; }
		_valued(this, value, v => {
			if (v === null) this.removeAttribute(name);
			else if (v !== undefined) this.setAttribute(name, v === true ? '' : String(v));
		}, this.getAttribute(name) ?? undefined);
		return this;
	}
	setText(text) { return this.set('text', text); }

	transition(nameOrConfig) {
		const el = this, TR = _tr();
		if (!TR) return Promise.resolve(el);
		const config = TR.resolve(el, nameOrConfig);
		if (!config) return Promise.resolve(el);
		const target  = config.el || el;
		const name    = config._name || (typeof nameOrConfig === 'string' ? nameOrConfig : 'inline');
		const scope   = config._scope || 'local';
		const fullKey = (scope === 'shadow' ? '::' : '') + name;
		const active  = ACTIVE_TR.getOrInsertComputed(el, () => new Set());
		if (active.has(fullKey)) return Promise.resolve(el);
		active.add(fullKey);
		_nsFire(el, '@transition', { name: fullKey, phase: 'start', duration: config.duration, scope });
		return TR.run(target, config).then(() => {
			active.delete(fullKey);
			_nsFire(el, '@transition', { name: fullKey, phase: 'end', duration: config.duration, scope });
			return el;
		});
	}
	['::transition'](context) {
		const to = context?.detail?.to;
		return to ? this.transition(to) : Promise.resolve(this);
	}

	get signal()  { return signalOf(this); }
	set signal(v) { signalSet.call(this, v); }

	computed(fn) { return new Signal.Computed(fn); }
	readonly(sig) {
		return Object.freeze({
			get: () => sig.get(), peek: () => sig.peek(),
			[Symbol.toPrimitive]() { return sig.get(); },
			toString() { const v = sig.get(); return v == null ? '' : String(v); }
		});
	}

	watch(source, fn) {
		/* a selector that answers a handle (`$ => $.count`: `$` is the door, C-VALUES) watches the handle's value, read through it */
		const $ = this.$, unhandle = v => Instance.hasFlag(v, F_HANDLE) ? unpend(v.get()) : v;
		const getter = typeof source === 'function' ? () => unhandle(source($)) : () => source.get();
		let oldValue = Signal.untrack(getter);
		_ownedFx = true;
		try { var node = new Signal.Effect(() => {
			const newValue = getter();
			if (newValue !== oldValue) {
				const prev = oldValue; oldValue = newValue;
				let result;
				Signal.untrack(() => { result = fn.call(this, newValue, prev, $); });
				if (result !== null && typeof result === 'object' && !Array.isArray(result)) this.ψ(result);
			}
		}); } finally { _ownedFx = false; }
		return () => { try { node.dispose && node.dispose(); } catch (e) {} };
	}

	resource(asyncFn) {
		const data = new Signal.State(undefined), loading = new Signal.State(false), error = new Signal.State(null);
		this.effect(async () => {
			loading.set(true); error.set(null);
			try { data.set(await asyncFn.call(this, this.$)); }
			catch (e) { error.set(e); }
			finally { loading.set(false); }
		});
		return Object.freeze({ data, loading, error });
	}

	inherit(key, source) {
		const k = /^[$ΔΣ@Φ]/.test(key) ? key : 'Δ' + key;
		const m = k.match(/^([$ΔΣ@Φ]{1,3})(.*)$/), sigil = m[1], bare = m[2];
		let node = null;
		if (source && typeof source.get === 'function' && typeof source.ptr === 'number') node = source;
		else if (source) {
			const tier = sigil === '@' ? source['@'] : sigil.length === 2 ? source.$$ : source.Φ;
			if (typeof tier === 'function') node = tier[bare];
		}
		if (!node) throw new Error('[Instance] inherit() — unrecognised source');
		const store = storeOf(this);
		if (store) Instance.dictOf(store).set(k, node.ref);
		return this;
	}

	get metadata() { return Instance.hasFlag(this, F_HANDLE) || typeof this === 'function' ? undefined : metadataOf(this); }
	clone(deep = true) {
		if (!Instance.hasFlag(this, F_HANDLE)) return MINTED.has(this) ? cloneElement(this, deep) : this.cloneNode(deep);
		if (this.#zombie) throw new TypeError('Cannot clone a disposed Signal');
		return Signal.untrack(() => {
			if (this.#store !== null) {
				const newStore = new Signal.Store();
				for (const key of this.#store.dict.keys()) {
					const node = Signal.deref(this.#store.dict.get(key));
					if (node) storeWrite(newStore, key, get(node[PTR], false));
				}
				return newStore;
			}
			return new Signal.State(get(this.#ptr, false));
		});
	}

	route(routeMap, options) {
		_router()._register(this, routeMap, options);
		if (!options || options.immediate !== false) {
			const loc = _RT.config.history === 'hash'
				? ((typeof location !== 'undefined' && location.hash && location.hash.slice(1)) || '/')
				: (typeof location !== 'undefined' ? location.pathname + location.search + location.hash : '/');
			_router()._navigate(loc, true);
		}
		return this;
	}

	static #onKey(el, pk, cb, options) {
		if (typeof cb !== 'function') return el;

		if (pk.error !== null || pk.arg !== null) {
			throw new InstanceError(`on('${pk.key}'): ${pk.error ?? 'a CSS at-rule is heard by a class\'s key; on() does not take one yet'}.`);
		}

		const key = '@' + pk.type;
		const life = MOMENTS.has(key);

		if (!life && !hearsEvent(el, pk.type)) {
			throw new InstanceError(`on('${pk.key}'): '${pk.type}' is not an event this element hears.`);
		}
		if (life && pk.deleg !== null && !LIFE.get(key)?.up) {
			throw new InstanceError(`on('${pk.key}'): '${key}' does not happen inside another element, so no key delegates it.`);
		}

		if (pk.name !== null) el.off((life ? key : pk.type) + '##' + pk.name);

		if (life && pk.deleg !== null) {
			const rec = { pk, fn: cb, at: pk.key };
			const set = LC_UP.getOrInsertComputed(el, () => new Map()).getOrInsertComputed(key, () => new Set());
			const dispose = () => { set.delete(rec); };

			set.add(rec);
			LIFE_UP.add(key);
			_evStore(el).push({ type: key, key: pk.canon, wrapped: cb, id: pk.name, scoped: pk.name !== null, dispose });
			el.emit(':::addition', { type: key, listener: cb });
			return dispose;
		}

		if (life) {
			const wrapped = function (e) { return cb.call(this, e); };
			wrapped._original = cb;
			wrapped.__pk = pk;
			wrapped.__at = pk.key;

			const dispose = _lcAdd(el, key, wrapped);
			if (key === '@attributeChanged') Instance.#hearAttributes(el);

			_evStore(el).push({ type: key, key: pk.canon, wrapped, id: pk.name, scoped: pk.name !== null, dispose });
			el.emit(':::addition', { type: key, listener: wrapped });
			return dispose;
		}

		let wrapped;

		if (pk.deleg === null) {
			wrapped = e => {
				seeEvent(e, el);
				if (DSL.holds(el, pk)) return cb.call(el, e);
			};
		} else {
			wrapped = e => {
				seeEvent(e, el);
				const was = e.cancelBubble;

				for (let node = e.target; node && node !== el; node = node.parentNode) {
					if (node.nodeType !== 1 || !DSL.matches(el, node, pk) || !DSL.holds(el, pk)) continue;
					cb.call(el, e, node);
					if (!was && e.cancelBubble) return;
				}
			};
		}
		wrapped._original = cb;

		const nativeOpts = {};
		if (options && typeof options === 'object') {
			for (const o of ['capture', 'once', 'passive', 'signal']) {
				if (o in options) nativeOpts[o] = options[o];
			}
		}

		_inOn = true;
		el.addEventListener(pk.type, wrapped, nativeOpts);
		_inOn = false;

		const capture = nativeOpts.capture === true;

		_evStore(el).push({ type: pk.type, key: pk.canon, wrapped, id: pk.name, scoped: pk.name !== null, dispose: () => el.removeEventListener(pk.type, wrapped, capture) });
		el.emit(':addition', { type: pk.type, listener: wrapped });
		return el;
	}

	static #onData(host, key, cb, id, scoped) {
		const type = key.slice(1);
		const self = PLANE_SELVES.get(host) ?? host;

		const wrapped = e => {
			if (Instance.isSignal(host) && Instance.isZombie(host)) {
				return;
			}
			seeEvent(e, self);
			return cb.call(self, e);
		};

		wrapped._original = cb;
		addListener(host, type, wrapped);
		_evStore(host).push({ type: key, wrapped, id, scoped, dispose: () => removeListener(host, type, wrapped), listens: true });
		return self;
	}

	on(typeOrConds, selOrFn, fnArg, a3, a4) {
		if (selOrFn === undefined && isEventNode(typeOrConds)) return attachEvent(this, typeOrConds);
		if (typeOrConds && (typeof typeOrConds === 'object' || typeof typeOrConds === 'function') && typeOrConds[EVT_HANDLE] && typeof selOrFn === 'function') {
			const d = _hSubscribe(typeOrConds[EVT_HANDLE], this, selOrFn);
			if (this.nodeType === 1) _EVT_SUBS.getOrInsertComputed(this, () => new Set()).add(d);
			return d;
		}
		if (typeOrConds !== null && typeof typeOrConds === 'object' && !(typeof Node !== 'undefined' && typeOrConds instanceof Node) && !typeOrConds[EVT_HANDLE]) {
			const cb = selOrFn; if (typeof cb !== 'function') return this;

			const conds = entries(typeOrConds);
			return _instEffect(this, () => {
				let all = true;
				for (const [k, want] of conds) if (this[k] !== want) all = false;
				if (all) cb.call(this, this);
			});
		}
		const t0 = String(typeOrConds).trim();
		if (/^(:{3}|:)(?!:)/.test(t0) && !/^:{1,3}(addition|removal)$/.test(t0)) {
			const cb = typeof selOrFn === 'function' ? selOrFn : fnArg;
			if (typeof cb !== 'function') return this;
			const name = t0.replace(/^:+/, ''), depth = t0.length - name.length;
			if (depth === 1) this._wireStandardInterceptors();
			const nn = depth === 1 ? _normEvent(name) : name;
			return this.on(':'.repeat(depth) + 'addition', e => {
				const d = e.detail || {};
				if (depth === 3 ? (d.type === nn || d.type === '@' + nn || d.type === '::' + nn) : d.type === nn)
					cb.call(this, d.listener, nn, e);
			});
		}
		if (typeof typeOrConds === 'function' && typeof typeOrConds[EVT_TYPE] === 'string' && typeof selOrFn === 'function')
			return _evtSubscribe(this, typeOrConds[EVT_TYPE], selOrFn);
		if (t0 === '@change' && typeof fnArg === 'function' && (typeof selOrFn === 'function' || (typeof selOrFn === 'string' && (selOrFn[0] === '$' || selOrFn[0] === 'Δ')))) {
			const read = typeof selOrFn === 'function' ? selOrFn : () => this.constructor[selOrFn];
			let first = true;
			return _instEffect(this, () => { const v = read.call(this); if (first) { first = false; return; } fnArg.call(this, v, this); });
		}
		if (t0.charCodeAt(0) === 64 && this.nodeType === 1) {
			const pk = DSL.key(t0);
			if (pk !== null && !pk.plain) return Instance.#onKey(this, pk, typeof selOrFn === 'function' ? selOrFn : fnArg, typeof selOrFn === 'function' ? fnArg : a3);
		}

		if (t0.charCodeAt(0) === 64 && typeof this.addEventListener === 'function' && !MOMENTS.has(t0.split('#')[0]) && hearsEvent(this, t0.slice(1).split('#')[0])) return this.on(t0.slice(1), selOrFn, fnArg, a3, a4);
		if (t0[0] === '@' || (t0[0] === ':' && t0[1] === ':' && t0[2] !== ':')) {
			const cb = typeof selOrFn === 'function' ? selOrFn : fnArg;
			if (typeof cb !== 'function') return this;
			let key = t0, id = null, scoped = false;
			const hh = key.indexOf('##');
			if (hh !== -1) { id = key.slice(hh + 2); key = key.slice(0, hh); scoped = true; }
			else { const h = key.indexOf('#'); if (h !== -1) { id = key.slice(h + 1); key = key.slice(0, h); } }
			if (key === '@cleanup') { key = '@void'; warnCleanup(); }
			if (id) this.off(scoped ? key + '##' + id : '#' + id);

			if (key.charCodeAt(0) === 64 && typeof this.addEventListener !== 'function' && !MOMENTS.has(key) && CUSTOM_EVENTS.has(key.slice(1))) return Instance.#onData(this, key, cb, id, scoped);
			const disp = _lcAdd(this, key, cb);
			if ((key === '@dispose' || key === '@disposeAsync') && Instance.hasFlag(this, F_HANDLE)) _premortemHeard++;
			if (key === '@attributeChanged' && this.nodeType === 1) Instance.#hearAttributes(this);
			_evStore(this).push({ type: key, wrapped: cb, id, scoped, dispose: disp });
			if (key === '@void' && Instance.hasFlag(this, F_HANDLE) && !Instance.dead(this)) hearCleanup(Instance.ptrOf(this), this.constructor);
			if (typeof this.dispatchEvent === 'function') this.emit(':::addition', { type: key, listener: cb });
			return disp;
		}
		let evType = t0, selector = null, cb, rest;
		if (typeof selOrFn === 'string') { selector = selOrFn; cb = fnArg; rest = [a3, a4]; }
		else { cb = selOrFn; rest = [fnArg, a3]; }
		if (typeof cb !== 'function') return this;
		let options = null, afterFn = null;
		for (const r of rest) {
			if (typeof r === 'function') { if (!afterFn) afterFn = r; }
			else if (r && typeof r === 'object') { if (!options) options = r; }
		}
		let id = null, scoped = false;
		const hh = evType.indexOf('##');
		if (hh !== -1) { id = evType.slice(hh + 2); evType = evType.slice(0, hh); scoped = true; }
		else { const h = evType.indexOf('#'); if (h !== -1) { id = evType.slice(h + 1); evType = evType.slice(0, h); } }
		evType = _normEvent(evType);
		if (id) this.off(scoped ? evType + '##' + id : '#' + id);
		const self = this, ctr = { n: 0 };

		const asSelf = f => { const h = _momentHost; _momentHost = self; try { return f(); } finally { _momentHost = h; } };

		const wrapped = afterFn
			? (selector
				? e => { seeEvent(e, self); const tgt = e.target && e.target.closest(selector); if (tgt && self.contains(tgt)) asSelf(() => _withAfter(tgt, e, tgt, cb, afterFn, ctr)); }
				: e => { seeEvent(e, self); asSelf(() => _withAfter(self, e, undefined, cb, afterFn, ctr)); })
			: (selector
				? e => { seeEvent(e, self); const tgt = e.target && e.target.closest(selector); if (tgt && self.contains(tgt)) asSelf(() => cb.call(tgt, e, tgt)); }
				: e => { seeEvent(e, self); return asSelf(() => cb.call(self, e)); });
		const nativeOpts = {};
		if (options && typeof options === 'object') {
			for (const f of ['capture', 'once', 'passive', 'signal']) if (f in options) nativeOpts[f] = options[f];
		}
		_inOn = true;
		this.addEventListener(evType, wrapped, nativeOpts);
		_inOn = false;

		const capture = nativeOpts.capture === true;

		_evStore(this).push({ type: evType, wrapped, id, scoped, selector, fn: cb, after: afterFn, options, dispose: () => self.removeEventListener(evType, wrapped, capture) });
		this.emit(':addition', { type: evType, listener: wrapped });
		return this;
	}

	off(target, cbArg) {
		if (isEventNode(target)) {
			const set = EVENT_ATTACHED.get(target);
			if (set !== undefined) for (const a of [...set]) if (a.target === this) removeEventFrom(target, this, a.type);
			return this;
		}
		const store = _EV.get(this);

		if (store && typeof target === 'string' && target.charCodeAt(0) === 64) {
			const pk = DSL.key(target);

			if (pk !== null && !pk.plain && pk.error === null) {
				const type = MOMENTS.has('@' + pk.type) ? '@' + pk.type : pk.type;

				for (let i = store.length; i--; ) {
					const e = store[i];
					const named = pk.name !== null;

					if (named ? !(e.scoped && e.id === pk.name && e.type === type) : e.key !== pk.canon) continue;
					if (cbArg && e.wrapped !== cbArg && e.wrapped._original !== cbArg) continue;

					if (e.dispose) e.dispose();
					else this.removeEventListener(e.type, e.wrapped);
					store.splice(i, 1);
				}

				return this;
			}
		}

		if (typeof target === 'string' && target.charCodeAt(0) === 64 && typeof this.removeEventListener === 'function' && !MOMENTS.has(target.split('#')[0]) && hearsEvent(this, target.slice(1).split('#')[0])) return this.off(target.slice(1), cbArg);
		if (typeof target === 'string' && (target[0] === '@' || (target[0] === ':' && target[1] === ':' && target[2] !== ':'))) {
			if (target === '@cleanup') target = '@void';
			const m = LC_LISTENERS.get(this), setr = m && m.get(target);
			if (setr) {
				if (typeof cbArg === 'function') {
					for (const f of setr) if (f === cbArg || f._original === cbArg) { setr.delete(f); this.emit(':::removal', { type: target, listener: f }); break; }
				} else { setr.clear(); this.emit(':::removal', { type: target, listener: null }); }
			}
			if (store) for (let i = store.length; i--; ) {
				if (store[i].type === target && (!cbArg || store[i].wrapped === cbArg || store[i].wrapped._original === cbArg)) {
					if (store[i].listens === true) store[i].dispose();
					store.splice(i, 1);
				}
			}
			return this;
		}
		if (!store) return this;
		if (typeof target === 'string' && target.includes('##')) {
			const j = target.indexOf('##'), t = target.slice(0, j), id = target.slice(j + 2);
			for (let i = store.length; i--; ) {
				const e = store[i];
				if (e.scoped && e.id === id && e.type === t) { e.dispose ? e.dispose() : this.removeEventListener(e.type, e.wrapped); store.splice(i, 1); }
			}
			return this;
		}
		if (typeof target === 'string' && target[0] === '#') {
			const id = target.slice(1);
			for (let i = store.length; i--; ) {
				const e = store[i];
				if (e.id === id && !e.scoped) { e.dispose ? e.dispose() : this.removeEventListener(e.type, e.wrapped); store.splice(i, 1); }
			}
			return this;
		}
		const evType = target ? _normEvent(target) : null;
		for (let i = store.length; i--; ) {
			const e = store[i];
			if (!evType || e.type === evType) { e.dispose ? e.dispose() : this.removeEventListener(e.type, e.wrapped); store.splice(i, 1); }
		}
		return this;
	}

	_isTag(args) { return Array.isArray(args[0]) && args[0].raw !== undefined; }
	_tag(strings, vals, callback) {
		const isRx = vals.some(v => v && typeof v === 'object' && !Array.isArray(v) && !(typeof Node !== 'undefined' && v instanceof Node));
		if (!isRx) { callback(strings.reduce((acc, s, i) => acc + s + (vals[i] ?? ''), '')); return this; }
		this.effect(() => {
			const out = strings.reduce((acc, s, i) => {
				const v = vals[i];
				if (v == null) return acc + s;
				if (v && typeof v.get === 'function') return acc + s + String(v);
				if (typeof v === 'object' && !Array.isArray(v) && !(typeof Node !== 'undefined' && v instanceof Node)) {
					const parts = entries(v).map(([key, defVal]) => {
						const sk = /^[$ΔΣ]/.test(key) ? key : 'Δ' + key;
						if (!(this[REACTIVE_STORE] && Instance.hasKey(this[REACTIVE_STORE], sk))) this[sk] = defVal;
						return String(this[sk]);
					});
					return acc + s + parts.join('');
				}
				return acc + s + String(v);
			}, '');
			callback(out);
		});
		return this;
	}

	set(...args) {
		if (Instance.hasFlag(this, F_HANDLE)) return this._storeSet(...args);
		if (this._isTag(args)) { const [strings, ...vals] = args; return this._tag(strings, vals, v => { this.textContent = v; }); }
		const [key, value, silent] = args;
		if (silent === true) return this._storeSet(key, value, true);
		if (key && typeof key === 'object') { Signal.batch(() => { for (const [k, v] of entries(key)) this.set(k, v); }); return this; }
		const k = String(key);
		if (args.length === 1 && k[0] !== '.' && k[0] !== '$' && k[0] !== '@') { this.textContent = k; return this; }
		if (k[0] === '.') { this.classList.toggle(k.slice(1), value === undefined ? true : !!value); return this; }
		if (k[0] === '$' || k[0] === 'Δ' || k[0] === 'Σ' || k[0] === 'Φ') { this[k] = value; return this; }
		if (k[0] === '@') { this.on(k, value); return this; }
		/* AN on* KEY HOLDING A FUNCTION IS A LISTENER (ruled 4 Dec 2026: "functions auto register"). set('onclick', fn) is
		 * set('@click', fn): the function goes through the element's own on(), so it is in the element's records (disposed
		 * with it), it adds rather than replaces, and a name the platform has no IDL attribute for (onfoo) names the event
		 * foo instead of being written into an attribute as source text. The event's name is the key after on, as written:
		 * custom events are case-sensitive. The receiver is the element, as it is for every listener here and for the
		 * platform's own; a method of another class passed bare (onclick: this.add) runs with the button as this, as it
		 * would anywhere in JavaScript — an arrow keeps the author's receiver. This is why button({ onclick: fn }) works
		 * from a tag function: the object argument is applied through set, one key at a time. */
		if (typeof value === 'function' && k.length > 2 && k[0] === 'o' && k[1] === 'n' && !Instance.hasFlag(value, F_HANDLE)) { this.on('@' + k.slice(2), value); return this; }   /* doc:C-ONKEY */
		if (typeof value === 'function' && !Instance.hasFlag(value, F_HANDLE) && !(k.length > 2 && k[0] === 'o' && k[1] === 'n') && !(k in this && typeof this[k] === 'function')) {
			_valued(this, value, v => { this.set(k, v); }, k in this ? this[k] : (k === 'text' ? this.textContent : (this.getAttribute(k) ?? undefined)));
			return this;
		}
		if (k in this && (typeof this[k] !== 'function' || typeof value === 'function')) { this[k] = value; return this; }
		if (k === 'text') { this.textContent = value; return this; }
		this.setAttribute(k, value === true ? '' : String(value ?? ''));
		return this;
	}

	add(...args) {
		if (this._isTag(args)) {
			const [strings, ...vals] = args, t = doc.createTextNode('');
			this.appendChild(t);
			return this._tag(strings, vals, v => { t.data = v; });
		}
		if (args.length > 1 && !(typeof args[0] === 'string' && args[0].trim()[0] === '@' && typeof args[1] === 'function')) { for (const a of args) this.add(a); return this; }
		const [thing, fn] = args;
		if (typeof thing === 'function') { const r = DSL.make(thing); if (typeof Node !== 'undefined' && r instanceof Node) this.appendChild(r); return this; }
		if (typeof Node !== 'undefined' && thing instanceof Node) { this.appendChild(thing); return this; }
		if (Array.isArray(thing)) { const f = DSL.content(thing, doc); if (f) this.appendChild(f); return this; }
		if (typeof thing === 'string') {
			const t = thing.trim();
			if (typeof fn === 'function' && t[0] === '@') { this.on(t, fn); return this; }
			if (DSL.isSelector(t)) { DSL.applySelector(this, t); return this; }
			if (t[0] === '.') { this.classList.add(t.slice(1)); return this; }
			this.appendChild(doc.createTextNode(thing));
			return this;
		}
		return this;
	}

	find(selector)    { return Collection.from(this.querySelectorAll(String(selector))); }
	findAll(selector) { return this.find(selector); }

	get length()  {
		if (Instance.hasFlag(this, F_HANDLE)) return handleMiss(this, 'length');   /* doc:C-VALUES — a handle's length is its value's */
		const a = collOf(this); return a === undefined ? 1 : a.length;
	}
	set length(n) { const a = collOf(this); if (a !== undefined && typeof n === 'number' && n >= 0) { a.length = n; layIndices(this); } }
	get 0()       { const a = collOf(this); return a === undefined ? (typeof this === 'function' ? undefined : this) : a[0]; }
	get ['-1']()  { const a = collOf(this); return a === undefined ? (typeof this === 'function' ? undefined : this) : a[a.length - 1]; }
	first()       { const a = collOf(this); return a === undefined ? (typeof this === 'function' ? null : this) : (a.length ? a[0] : null); }
	last()        { const a = collOf(this); return a === undefined ? (typeof this === 'function' ? null : this) : (a.length ? a[a.length - 1] : null); }
	each(fn)      { return _each(this, listOf(this), fn); }
	static {

		for (const [n, f] of _ARRAY_VERBS) if (!hasOwn(this.prototype, n)) defineProperty(this.prototype, n, { value: f, writable: true, configurable: true, enumerable: false });
	}
	sleep(ms, callback) {
		const el   = this;
		const work = new Promise(resolve => setTimeout(async () => { try { if (callback) await callback(el); } finally { resolve(); } }, ms));
		return _seq(el, work);
	}
	init(...behaviors) {
		const el = this;

		const runOne = b => {
			if (typeof b === 'function') return b.call(el, el);
			if (b && typeof b === 'object') {
				if (typeof b.attach === 'function') return b.attach(el);
				for (const [ev, handler] of entries(b)) el.on(ev, handler);
			}
		};
		for (let i = 0; i < behaviors.length; i++) {
			const r = runOne(behaviors[i]);
			if (r && typeof r.then === 'function') {
				const work = (async () => {
					await r;
					for (let j = i + 1; j < behaviors.length; j++) {
						if (Instance.hasFlag(el, F_RELEASED)) return;
						const n = runOne(behaviors[j]);
						if (n && typeof n.then === 'function') await n;
					}
				})();
				return _seq(el, work);
			}
		}
		return this;
	}
	async(...behaviors) {
		const el = this;
		const ps = behaviors.map(b => {
			if (typeof b === 'function') {
				const r = b.call(el, el);
				return r && typeof r.then === 'function' ? r : Promise.resolve(r);
			}
			return (b && typeof b.then === 'function') ? b : Promise.resolve(b);
		});
		return _seq(el, Promise.all(ps).then(() => {}));
	}

	static #metaclass(lexeme, namespace) {
		const className   = String(lexeme), tagId = lexeme.id, ns = namespace || 'html';
		const nativeProto = getPrototypeOf(createElement(tagId, ns));
		try { this.tagOf.set(className, { tag: tagId, ns, proto: nativeProto, parent: getPrototypeOf(nativeProto) }); } catch (e) {}
		const IFACE_NAME  = 'HTML' + className.replace(/Element$/, '') + 'Element';
		let tagProto = nativeProto;
		{
			const nCtor = nativeProto && nativeProto.constructor;
			if ((!nCtor || nCtor.name !== IFACE_NAME) && !(ns === 'html' && _UNIQUE_IFACE.has(String(tagId).toLowerCase()))) {
				const cached = _TAG_IFACES.get(IFACE_NAME);
				if (cached) tagProto = cached.prototype;
				else {
					const IfaceCtor = function () { throw new TypeError('Illegal constructor'); };
					defineProperty(IfaceCtor, 'name', { value: IFACE_NAME, configurable: true });
					tagProto = $create(nativeProto);
					defineProperty(tagProto, 'constructor', { value: IfaceCtor, writable: true, configurable: true, enumerable: false });
					defineProperty(tagProto, Symbol.toStringTag, { value: IFACE_NAME, configurable: true });
					defineProperty(IfaceCtor, 'prototype', { value: tagProto, writable: false, enumerable: false, configurable: false });
					if (typeof nCtor === 'function') setPrototypeOf(IfaceCtor, nCtor);
					ifndef(GLOBAL, IFACE_NAME, () => {
						_MINTED_GLOBALS.add(IFACE_NAME);
						return Reflect.defineProperty(GLOBAL, IFACE_NAME, { value: IfaceCtor, writable: true, configurable: true, enumerable: false });
					});
					_TAG_IFACES.set(IFACE_NAME, IfaceCtor);
				}
			}
		}
		const tagParent = getPrototypeOf(tagProto);
		const BaseCtor  = function () { return Reflect.construct(Instance, arguments, new.target || Meta); };
		defineProperties(BaseCtor, {
			name: { value: className, configurable: true },
			id:   { value: tagId, configurable: true, writable: false, enumerable: false },
			ns:   { value: ns, configurable: true }
		});

		const iface = $create(tagProto);
		_IFACES.push(iface);
		const platformList = 'length' in tagProto;
		for (const key of Reflect.ownKeys(Instance.prototype)) {
			if (key === 'constructor') continue;
			if (platformList && (key === 'length' || key === '0' || key === '-1' || (key === Symbol.iterator && Symbol.iterator in tagProto))) continue;
			defineProperty(iface, key, $ownDesc(Instance.prototype, key));
		}
		for (const k of Object.getOwnPropertySymbols(Instance))
			if (k !== Symbol.species) defineProperty(BaseCtor, k, $ownDesc(Instance, k));

		for (const k of [Symbol.iterator, Symbol.asyncIterator, Symbol.toPrimitive, Symbol.toStringTag,
			Symbol.dispose ?? Symbol.for('Instance.dispose.shim'), Symbol.asyncDispose ?? Symbol.for('Instance.asyncDispose.shim'),
			Symbol.search, Symbol.match, Symbol.matchAll, Symbol.replace, Symbol.split, 'flags', 'global']) {
			const d = $ownDesc(WellKnownSymbols.prototype, k);
			if (d) defineProperty(BaseCtor, k, d);
		}

		const readStatic = (prop, receiver) => {
			if (prop === 'this') return $ownDesc(Instance, 'this').get.call(receiver);
			if (typeof prop === 'string' && prop.length && ((prop.charCodeAt(0) >= 48 && prop.charCodeAt(0) <= 57 && /^\d+$/.test(prop)) || (prop.charCodeAt(0) === 45 && /^-\d+$/.test(prop)))) {
				try { var _r = receiver[ELEMENTS]; } catch (e) { _r = null; }
				return Array.isArray(_r) ? _r.at(+prop) : undefined;
			}
			const desc = $ownDesc(BaseCtor, prop);
			if (desc) return desc.get ? desc.get.call(receiver) : desc.value;
			if (prop === 'teardown')      return function (u) { return this[DISPOSE](u); }.bind(receiver);
			if (prop === 'teardownAsync') return function (u) { return this[ASYNC_DISPOSE](u); }.bind(receiver);
			const _cm = COLLECTION_STATIC && COLLECTION_STATIC.get(prop);
			if (_cm) return _cm.bind(receiver);
			const _st = $ownDesc(Instance, prop);
			if (_st) {
				if (_st.get) return _st.get.call(receiver);
				const v = _st.value;
				return typeof v === 'function' ? v.bind(receiver) : v;
			}
			return Reflect.get(BaseCtor, prop, receiver);
		};

		const PRISTINE_PARENT = getPrototypeOf(tagProto);
		const Meta = new Proxy(BaseCtor, {
			construct(target, args, newTarget) {
				const el = Signal.untrack(() => Reflect.construct(target, args, newTarget));
				try { if (el && typeof el === 'object') registerPristine(el, tagProto, PRISTINE_PARENT); } catch (e) {}
				return el;
			},
			has(target, prop) {
				if (typeof prop === 'string' && prop.length > 1 && HANDLE_LANE.test(prop)) return true;
				if (Reflect.has(iface, prop)) return true;
				const d = Reflect.getOwnPropertyDescriptor(target, prop);
				return !!(d && !d.configurable);
			},
			get(target, prop, receiver) {
				if (prop === REACTIVE_STORE) return undefined;
				if (typeof receiver === 'function') {
					if (prop === 'then') return thenFor(receiver);
					let _cs = null;
					if (typeof prop === 'string' && !isAcc(prop)) {
						for (let _C = receiver; _C; _C = getPrototypeOf(_C)) {
							const _s = storeOf(_C);
							/* a key the face holds, or nothing: a read never grows a class's bag (C-DEFINITION — the class's
							 * node exists from its declaration now, and the kernel's own reads of css, id and ns went in) */
							if (_s && Instance.hasKey(_s, prop) && Instance.read(_s, prop) !== undefined) { _cs = _s; break; }
						}
					}
					if (_cs) {
						const _raw = Instance.read(_cs, prop);
						if (_raw === PENDING) tdz(prop, receiver);
						const _cv = unpend(_raw);
						if (_cv !== undefined) return _cv;
					}
					return readStatic(prop, receiver);
				}

				const ss = storeOf(receiver);
				if (ss) {
					if (isAcc(prop))
						return prop === 'ψ' ? Instance.door(ss, 'ψ', receiver)
							: Instance.door(ss, prop === 'Φ' ? '$' : prop === 'ΦΦ' ? '$$' : prop);   /* doc:C-VALUES — `$` is the same door; `ø` retired 30 Nov */
					if (typeof prop === 'string' && prop.length > 1) {
						const hm = HANDLE_LANE.exec(prop);
						if (hm && prop.slice(hm[0].length).length) {
							const h = doorOf(ss, hm[1])[prop.slice(hm[0].length)];
							if (h) { try { Signal.track(h); } catch (e) {} }
							return h;
						}
					}
					if (typeof prop === 'string' && Instance.hasKey(ss, prop)) {
						if (isRK(prop)) {
							const __ao = Signal.activeOwner();
							if (__ao !== undefined && __ao !== ss) {
								const __p = Signal.pauseTracking();
								try { return unpend(Instance.read(ss, prop), prop, receiver); }
								finally { Signal.resumeTracking(__p); }
							}
							return unpend(Instance.read(ss, prop), prop, receiver);
						}
						const _dr = DERIVED.get(receiver);
						if (_dr && _dr.has(prop)) return unpend(_dr.get(prop).get.call(receiver), prop, receiver);
						const _ref = Instance.dictOf(ss).get(prop), _h = _ref != null ? Signal.deref(_ref) : null;
						if (_h && typeof _h.get === 'function') {
							try {
								const __ao2 = Signal.activeOwner();
								return unpend((__ao2 !== undefined && __ao2 !== ss) ? _h.peek() : _h.get());
							} catch (e) {}
						}
						return unpend(Instance.read(ss, prop), prop, receiver);
					}
				}

				if (prop === 'this') return MINTED.get(receiver) ?? receiver.constructor;
				if (prop === 'then') return thenFor(receiver);
				const _v = Reflect.get(iface, prop, receiver);
				if (_v !== undefined) return _v;
				try { var __ln = receiver.localName; } catch (e) { __ln = void 0; }
				if (prop === __ln && _NAMESPACES.has(prop)) return _nsFacade(receiver);
				if (_ENGINE.on && !_inDispatch && typeof prop === 'string' && __ln !== undefined) { const _ch = chainOf(receiver, prop); if (_ch !== undefined) return _ch; }

				if (typeof prop === 'string' && prop.length > 1 && prop.charCodeAt(0) === 64 && DSL.key(prop) === null) return routeBase(prop) ?? _v;
				/* a run armed at new without a hook reads a field its constructor has not written yet (C-DEFINITION,
				 * 3 Dec): the key is seeded, pending, and the read tracks it, so the run re-runs when the write comes */
				if (_v === undefined && _armingRuns !== 0 && _activePtr !== 0 && typeof receiver === 'object' && ss && typeof prop === 'string' && prop.length !== 0 && !isAcc(prop) && !RESERVED.has(prop) && prop.charCodeAt(0) !== 64) {
					receiver[prop] = PENDING;
					return unpend(Instance.read(ss, prop), prop, receiver);
				}
				return _v;
			},
			set(target, prop, value, receiver) {
				if (typeof receiver === 'function' && prop === 'id')
					return defineProperty(receiver, 'id', { value, writable: true, configurable: true, enumerable: true }), true;
				if (typeof receiver === 'function' && prop === 'style')
					return Instance.#setStyle(receiver, value), true;
				if (typeof receiver === 'object' && Instance.hasFlag(receiver, F_RELEASED) && typeof prop === 'string' && !isAcc(prop) && !INTRINSIC(receiver, prop))
					disposedWrite(receiver, prop);
				if (typeof receiver === 'function' && typeof prop === 'string' && !isAcc(prop) && !INTRINSIC_CLASS_KEYS.has(prop) && !storeOf(receiver))
					adoptClass(receiver);
				if (typeof receiver === 'function' && !storeOf(receiver))
					return Reflect.set(target, prop, value, receiver);
				if (prop === 'length' && typeof receiver === 'object') return Reflect.set(iface, prop, value, receiver);

				const ss = storeOf(receiver);
				if (ss && typeof prop === 'string' && !isAcc(prop)) {
					const _dr = DERIVED.get(receiver);
					if (_dr && _dr.has(prop)) {
						const d = _dr.get(prop);
						if (d.node) { d.node.set(value); return true; }
						if (d.set)  { d.set.call(receiver, value); return true; }
						throw new TypeError(`Cannot write derived field "${prop}": it is computed from other state. Give it a setter to make it writable.`);
					}
					if (INTRINSIC(receiver, prop) && Instance.hasFlag(value, F_HANDLE))
						return bindNative(receiver, prop, value, iface);
					ifaceGuard(receiver, prop, value);
					if (!INTRINSIC(receiver, prop)) {
						if (/[$\u03a3\u0394\u03a6\u00f8]/.test(prop)) {
							{ const _dg = Instance.dictOf(ss); if (!(_dg && _dg.has(prop)) && !Reflect.isExtensible(receiver)) return false; }
							Instance.write(ss, prop, value);
							return true;
						}
						markFreezable(receiver);
						const _row = fieldFlags(receiver, prop) || BARE_ROW;
						const _e = _row.e != null ? _row.e : typeof receiver === 'function', _c = _row.c != null ? _row.c : true;
						_clrDescBit(receiver, prop, F_SEALED);
						try {
							if (value === PENDING) seedKey(receiver, prop);
							else defineProperty(receiver, prop, bareDescriptor(prop, _e, _c, receiver));
						} catch (_) { return false; }
						return Reflect.set(receiver, prop, value);
					}
					if (value === PENDING || value === BLANK || value === POISONED)
						nativeField(receiver, [prop], value === BLANK ? 'a blank declaration' : value === PENDING ? 'a lane' : 'a fan');
				}
				return Reflect.set(iface, prop, value, receiver);
			}
		});

		Meta.prototype = Meta;
		setPrototypeOf(Meta, tagProto);
		try { Meta.prototype = tagProto; } catch (e) {}
		setPrototypeOf(Meta, tagParent);
		setPrototypeOf(tagProto, Meta);
		setPrototypeOf(iface, tagParent);
		_ENGINE.pairs.push([tagProto, Meta, null]);
		if (_ENGINE.on) _engineSwapCtor(tagProto, Meta);
		defineProperty(Meta, 'constructor', { value: Meta, configurable: true, writable: true });
		if (ns === 'html') _TAG_CLASS.set(String(tagId).toLowerCase(), Meta);
		if (platformList) PLATFORM_LIST.add(Meta);
		return Meta;
	}

	static #customMetas = new Map();
	static #chains      = new WeakMap();
	static #styles      = new WeakMap();
	static #cssDone     = new WeakSet();

	static #isMeta(K) { return !!K && (K.prototype === K || (typeof K === 'function' && !!K.prototype && getPrototypeOf(K.prototype) === K)); }
	static #checkName(K) {
		for (let C = K; typeof C === 'function' && C !== Instance && !Instance.#isMeta(C) && !Instance.hasFlag(C, F_NAMED); C = getPrototypeOf(C)) {
			if (C.name && TAG_NAMES.has(C.name.toLowerCase()))
				throw new InstanceError(`class ${C.name} is named like the element class of <${C.name.toLowerCase()}>, and a class is never named like an element class, in any casing. Rename it; a tag of its own is static id (C-NATIVENAME).`);
			Instance.setFlag(C, F_NAMED);
		}
	}
	static #ownTag(K) { return String(($ownDesc(K, 'id') && K.id) || K.name).toLowerCase(); }

	static #chain(K) {
		let r = Instance.#chains.get(K);
		if (r) return r;
		const names = []; let tag = null;
		for (let C = K; typeof C === 'function'; C = getPrototypeOf(C)) {
			if (Instance.#isMeta(C)) { tag = String(C.id).toLowerCase(); break; }
			if (C === Instance) break;
			if (getPrototypeOf(C) === Instance || CUSTOM_TAGS.get(Instance.#ownTag(C)) === C) { tag = Instance.#ownTag(C); break; }
			if (C.name) names.push(C.name.toLowerCase());
		}
		r = { tag, names, marker: names.join(' ') };
		if (tag) Instance.#chains.set(K, r);
		return r;
	}
	static #selector(K) {
		const { tag, names } = Instance.#chain(K);
		return !tag ? null : names.length ? `${tag}[data-is~="${names[0]}"]` : tag;
	}
	static get selector() { return Instance.#selector(this); }

	static #leafSelector(K) {
		const { tag, names } = Instance.#chain(K);

		if (!tag) return null;
		return names.length ? `${tag}[data-is="${names.join(' ')}"]` : `${tag}:not([data-is])`;
	}

	static #setCss(K) {
		const value = K.css;
		const parts = [];

		if (value == null || typeof value === 'function') return;

		const flat = v => {
			if (v == null || v === false) return;

			if (Array.isArray(v)) {
				for (const x of v) flat(x);
				return;
			}
			if (typeof v === 'string') {
				parts.push(v);
				return;
			}
			if (typeof v === 'object') {
				parts.push(_cssOf(v));
				return;
			}

			throw new InstanceError(`${K.name}.css: a class's css is a CSS string, an object of declarations, or a list of them, not ${typeof v}.`);
		};
		flat(value);

		const sel = Instance.#leafSelector(K);
		if (parts.length === 0 || !sel || typeof CSSStyleSheet !== 'function' || !doc || !doc.adoptedStyleSheets) return;

		const { nested, lifted } = liftAtRules(parts.join(';\n'));
		const text = (lifted.length ? lifted.join('\n') + '\n' : '') + sel + ' {\n' + nested + '\n}';
		let sheet;

		try {
			sheet = new CSSStyleSheet();
			sheet.replaceSync(text);
		} catch (e) {
			throw new InstanceError(`${K.name}.css: the CSS did not parse — ${e.message}`);
		}

		const sheets = [...doc.adoptedStyleSheets];
		const own = Instance.#styles.get(K);
		const at = own ? sheets.indexOf(own.sheet) : -1;

		if (at === -1) sheets.push(sheet);
		else sheets.splice(at, 0, sheet);
		doc.adoptedStyleSheets = sheets;
	}

	static #styleOf(K) {
		let r = Instance.#styles.get(K);
		if (r) return r;
		const sel = Instance.#selector(K);
		if (!sel || typeof CSSStyleSheet !== 'function' || !doc || !doc.adoptedStyleSheets) return null;
		try { var sheet = new CSSStyleSheet(); sheet.replaceSync(sel + ' {}'); } catch (e) { return null; }
		try { doc.adoptedStyleSheets.push(sheet); } catch (e) { doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet]; }
		Instance.#styles.set(K, r = { sheet, live: sheet.cssRules[0], block: false });
		return r;
	}
	static #liveStyle(K) {
		const r = Instance.#styleOf(K);
		if (r) return r.live.style;
		if (K === Instance) return undefined;
		const d = $ownDesc(K, 'style');
		if (d && 'value' in d) return d.value;
		const o = {};
		try { defineProperty(K, 'style', { value: o, writable: true, configurable: true }); } catch (e) {}
		return o;
	}
	static #blockByDefault(K, tag) {
		const r = Instance.#styleOf(K);
		if (!r || r.defaulted) return;
		r.defaulted = true;
		try { r.sheet.insertRule(':where(' + tag + ') { display: block }', 0); } catch (e) {}
	}
	static #setStyle(K, value) {
		if (K === Instance) throw new InstanceError('Instance.style: a static style belongs to a class of your own.');
		Instance.setFlag(K, F_STYLED);
		if (value == null) return;
		const css = typeof value === 'string' ? value : typeof value === 'object' ? _cssOf(value) : null;
		if (css === null) throw new InstanceError(`${K.name}.style: a static style is a CSS string or an object of declarations and nested rules, not ${typeof value}.`);
		styleWarn(K);
		const r = Instance.#styleOf(K);
		if (!r) { try { defineProperty(K, 'style', { value, writable: true, configurable: true, enumerable: true }); } catch (e) {} return; }
		if (r.block) throw new InstanceError(`${K.name}.style was already given, and its rules are live: write ${K.name}.style.color = … to change one, or replaceSync on ${K.name}.style.parentRule.parentStyleSheet to replace them all.`);
		r.block = true;
		try { r.sheet.insertRule(Instance.#selector(K) + ' {\n' + css + '\n}', 0); }
		catch (e) { r.block = false; throw new InstanceError(`${K.name}.style: the CSS did not parse — ${e.message}`); }
		const d = $ownDesc(K, 'style');
		if (d && 'value' in d && d.configurable) delete K.style;
	}

	/* THE OWN-TAG SPLICE. An own-tag class (a direct child of Instance) gets the tag's Meta put under it: the Meta is
	 * the proxy whose set trap turns a static write on the class into a class-face field, and whose prototype gives the
	 * elements their tag's interface. Until 2 Dec 2026 this ran at the first `new` (#element); C-DEFINITION runs it at
	 * the class's definition (#known), so `Card.theme = 'dark'` on the line after the class already reaches the face.
	 * `from` is the class the namespace is searched from — the leaf being minted, or the class itself at definition. */
	static #splice(top, from) {
		const tag = Instance.#ownTag(top), name = top.name || 'Anonymous';
		let ns = 'html';
		for (let p = from; p !== Instance; p = getPrototypeOf(p)) {
			const d = $ownDesc(p, 'namespace');
			if (d && typeof d.value === 'string') { ns = d.value; break; }
		}
		let M = Instance.#customMetas.get(tag);
		if (!M) {
			M = Instance.#metaclass({ id: tag, toString() { return top.name || name; } }, ns);
			Instance.#customMetas.set(tag, M);
		}
		if (!Reflect.isExtensible(top.prototype))
			throw new InstanceError(`class ${top.name || name}: its prototype was sealed before its first instance, and Instance puts the tag's Meta under it at that first new. Seal it after the first instance, or extend a tag class (\`extends Div\`), which needs nothing put under it.`);
		setPrototypeOf(top, M); setPrototypeOf(top.prototype, M); Instance.setFlag(top, F_SPLICED);
		CUSTOM_TAGS.set(tag, top); _upgradeSel = null;
		if (ns === 'html' && !CORE_TAGS.has(tag)) Instance.#blockByDefault(top, tag);
	}

	/* STATICS INTO THE CLASS FACE. A static written past the Meta's trap is a plain data property on the class: the
	 * `static x = 0` of an uncompiled class (JavaScript defines it, no [[Set]] runs), or a sigiled static of any class.
	 * This moves each such value into the class's node and leaves an accessor in its place, so reads track and writes
	 * run readers from then on. `all` takes every own enumerable data static (C-DEFINITION, at registration); without
	 * it only the sigiled ones go (what #element did at the first `new` since C-ADOPT). The kernel's own static names
	 * stay plain whatever the mode: id (the tag), style and css (the sheet), namespace, global. */
	static #adoptStatics(NT, all) {
		if (!Object.isExtensible(NT)) return;
		for (const __k of getOwnPropertyNames(NT)) {
			if (KERNEL_STATICS.has(__k)) continue;
			const __d = $ownDesc(NT, __k);
			if (!__d || !('value' in __d) || typeof __d.value === 'function' || !__d.configurable) continue;
			const sigiled = /^[$ΔΣ]/.test(__k) && __k.length >= 2;
			if (!sigiled && !(all && __d.enumerable)) continue;
			if (!storeOf(NT)) adoptClass(NT);
			if (!storeOf(NT)) return;
			if (sigiled) {
				Instance.write(NT, __k, __d.value);
				const __key = __k;
				defineProperty(NT, __key, { get() { return Instance.read(NT, __key); }, set(v) { Instance.write(NT, __key, v); }, configurable: true, enumerable: !!__d.enumerable });
				continue;
			}
			/* the Meta's set trap's own installer: the row the compiler described (a const stays a const), the accessor
			 * over the class's node, then the value written through it — the same three steps a trapped write takes */
			const __v = __d.value;
			delete NT[__k];
			markFreezable(NT);
			const _row = fieldFlags(NT, __k) || BARE_ROW;
			_clrDescBit(NT, __k, F_SEALED);
			try { defineProperty(NT, __k, bareDescriptor(__k, _row.e != null ? _row.e : true, _row.c != null ? _row.c : true, NT)); } catch (e) { continue; }
			NT[__k] = __v;
		}
	}

	/* An Instance class: one whose constructor chain reaches Instance or a tag's Meta (`extends Div`). The prototype
	 * chain is not the test — a Meta sits in it as a proxy, and Instance's own chain has no Object.prototype. */
	static #derives(K) {
		for (let C = getPrototypeOf(K); typeof C === 'function'; C = getPrototypeOf(C)) if (C === Instance || Instance.#isMeta(C)) return true;
		return false;
	}

	/* REGISTERED AT DEFINITION (C-DEFINITION; ruled 2 Dec 2026: "Sweep upgrade should be synchronous. No excuses."
	 * "The element name is the class name, to lowercase. No hyphen."). A class is known when its statement ends, not
	 * at its first `new`. The compiler's last static block calls ø.declare(this); an author's hand-written class says
	 * Instance.define(K); the first `new` asks too (#element) and finds the work done. It runs AFTER the class's statics
	 * — the compiled face's block, or JavaScript's own `static x = 0` — because it reads them: `static id` names the
	 * tag, and every other own static is about to move. Four things, in this order, each read by the next: (1) an
	 * own-tag class — a direct child of Instance; its tag the class name lowercased, or `static id` — gets its Meta
	 * spliced under it and its tag registered (#splice), so from here a static write reaches the class face through
	 * the Meta's trap; (2) the class's node is born (adoptClass): the face exists, and C-OWNER has a parent for the
	 * class's elements and method nodes; (3) the class's own enumerable statics, written past any trap, move into the
	 * face (#adoptStatics); (4) under super mode, the markup already in the document with the class's tag is upgraded
	 * NOW, synchronously: `document.querySelector('scrollbar') instanceof Scrollbar` holds on the line after the
	 * class. Markup parsed later is the observer's, as before. A class that does not derive from Instance is left
	 * alone. `ownTag` is Instance.define(K)'s: it makes a subclass of an own-tag class an element kind of its own
	 * (Instance.define(Big) → <big>), as define always did; registration at definition leaves a subclass on its
	 * parent's tag with its data-is marker (C-STYLE). */
	static #known(Klass, ownTag, sweep = true) {
		if (typeof Klass !== 'function' || !Klass.prototype || Klass === Instance || Instance.#isMeta(Klass)) return Klass;
		if (!Instance.#derives(Klass)) return Klass;
		if (Instance.hasFlag(Klass, F_REGISTERED) && !ownTag) return Klass;
		Instance.#checkName(Klass);
		let top = Klass, q;
		while ((q = getPrototypeOf(top)) && q !== Instance && !Instance.#isMeta(q)) top = q;
		const direct = q === Instance && top === Klass;
		if (direct && !Instance.hasFlag(Klass, F_SPLICED)) Instance.#splice(Klass, Klass);
		else if (ownTag && !direct && CUSTOM_TAGS.get(Instance.#ownTag(Klass)) !== Klass) { CUSTOM_TAGS.set(Instance.#ownTag(Klass), Klass); _upgradeSel = null; }
		if (direct || ownTag) REGISTRY[Klass.name] ??= Klass;
		if (!storeOf(Klass)) adoptClass(Klass);
		Instance.setFlag(Klass, F_REGISTERED);
		Instance.#adoptStatics(Klass, true);
		methodNodesOf(Klass);   /* doc:C-OWNER — the class's own runs get their nodes under it now */
		const tag = sweep && (direct || ownTag) ? Instance.#ownTag(Klass) : null;
		if (tag !== null && doc && CUSTOM_TAGS.get(tag) === Klass) {
			if (!_SUPER.on && THIS_SCRIPT && JSDOM.hasAttr(THIS_SCRIPT, '⚡⚡', 'super')) Instance.superup();
			if (_SUPER.on) { try { var found = doc.querySelectorAll(tag); } catch (e) { found = []; } for (const el of found) if (!MINTED.has(el)) Instance.upgrade(el); }
		}
		return Klass;
	}

	/* What the compiler's last static block calls: the class's own registration, in full (C-DEFINITION). */
	static declare(Klass) { return Instance.#known(Klass, false); }

	static #element(NT) {
		if (!NT || Instance.#isMeta(NT)) return _adoptClaim(null);
		/* the first `new` of a class nobody declared (a hand-written class, an older emit): registered here, without
		 * the sweep — a sweep in the middle of an author's `new` would mint other elements under it (C-DEFINITION) */
		if (!Instance.hasFlag(NT, F_REGISTERED)) Instance.#known(NT, false, false);
		Instance.#checkName(NT);
		const name = NT.name || 'Anonymous';
		let top = NT, q;
		while ((q = getPrototypeOf(top)) && q !== Instance && !Instance.#isMeta(q)) top = q;
		const own = q === Instance;
		if (own && !Instance.hasFlag(top, F_SPLICED)) Instance.#splice(top, NT);
		for (let C = NT; typeof C === 'function' && C !== Instance && !Instance.#isMeta(C); C = getPrototypeOf(C)) {
			if (Instance.hasFlag(C, F_STYLED)) continue;
			const d = $ownDesc(C, 'style');
			if (d && 'value' in d && d.value != null && typeof d.value !== 'function') Instance.#setStyle(C, d.value);
			else Instance.setFlag(C, F_STYLED);
		}

		if (!Instance.#cssDone.has(NT)) {
			Instance.#cssDone.add(NT);
			Instance.#setCss(NT);
		}
		Instance.#adoptStatics(NT, false);
		if (!$ownDesc(NT.prototype, Symbol.toStringTag) && Object.isExtensible(NT.prototype))
			defineProperty(NT.prototype, Symbol.toStringTag, { get() { wksTell(this, '@@toStringTag'); return name; }, configurable: true });
		return _adoptClaim(own ? String(NT.id).toLowerCase() : null);
	}

	static #proxify(Metaclass) {
		return new Proxy(Metaclass, {
			apply(_, __, args) { return new Metaclass(...args); },
			construct(_, args) { return new Metaclass(...args); },
			get(_, prop)       { return prop === INSTANCE ? Metaclass : Metaclass[prop]; }
		});
	}

	static resume(snapshot, ...args) {
		const prev = RESUME_NEXT, p = RESUME_NEXT = { klass: this, snapshot: Object(snapshot), claimed: false };
		try { var el = new this(...args); } finally { RESUME_NEXT = prev; }
		if (!p.claimed) throw new InstanceError(`${this.name}.resume: nothing claimed the snapshot — compile ${this.name} with { resume: true }, so its steps can be skipped.`);
		return el;
	}

	static snapshot(element, only) {
		const declared = RESUME_NAMES.get(element.constructor);
		if (!declared) throw new InstanceError("Instance.snapshot: this element's class was not compiled with { resume: true }, so its members are not known by name.");
		const ss = storeOf(element), raw = new Map();
		if (ss) for (const [k, ref] of Instance.dictOf(ss)) { const h = SignalDeref(ref); if (h) try { raw.set(k, rawOf(h)); } catch (e) {} }
		const out = {};
		for (const n of only || declared) {
			if (!declared.has(n)) continue;
			const r = raw.has(n) ? raw.get(n) : undefined;
			if (r === PENDING || r === BLANK || r === POISONED) continue;
			try { var v = element[n]; } catch (e) { continue; }
			if (v === PENDING || v === BLANK || v === POISONED) continue;
			const d = plainData(v, new Set());
			if (d !== NOT_DATA) out[n] = d;
		}
		return out;
	}

	static define(tag, ns = 'html', convention = 'pascalite') {
		if (typeof tag === 'function' && tag.prototype !== tag) return Instance.#known(tag, true);
		const lexeme = new Lexeme(tag, convention), className = String(lexeme);
		if (REGISTRY[className]) return REGISTRY[className];
		const ElementClass = (REGISTRY[className] = Instance.#metaclass(lexeme, ns));
		if (!JSDOM.ISBADDIE.test(className) && !(className in GLOBAL && JSDOM.ISBADDIE.test(className))) GLOBAL[className] = ElementClass;
		return ElementClass;
	}

	static defineAll(nameSets, convention) {
		for (const ns of ['core', 'math', 'svg'])
			for (const tag of nameSets[ns] || []) this.define(tag, ns === 'core' ? 'html' : ns, convention);
	}

	static #initialize(CTX) {
		if (this.#once) return;
		this.#once = true;
		Instance.#debugger = JSDOM.hasAttr(THIS_SCRIPT, 'debug');
		if (JSDOM.hasAttr(THIS_SCRIPT, '⚡', 'engine')) this.powerup();
		if (JSDOM.hasAttr(THIS_SCRIPT, '⚡⚡', 'super'))  this.superup();

		const NAMESPACES  = (THIS_SCRIPT && JSDOM.autoclass(THIS_SCRIPT)) || DEFAULT_SET;
		const typesetList = (THIS_SCRIPT && JSDOM.typeset(THIS_SCRIPT)) || [{ key: 'pascalite', value: null }];
		const [{ key: convention, value: prefix }, ...ALIASES] = typesetList;
		const MODE = this.mode === 'flexible' ? { writable: true, configurable: true, enumerable: false }
			: this.mode === 'strictest' ? { writable: false, configurable: false, enumerable: false }
			: { writable: false, configurable: true, enumerable: false };

		for (const NAMESPACE of getOwnPropertyNames(NAMESPACES)) {
			const ns = NAMESPACE === 'core' ? 'html' : NAMESPACE;
			for (const TAG of NAMESPACES[NAMESPACE]) {
				const LEXEME = new Lexeme(TAG, convention).prefix(prefix).suffixize(JSDOM.ISBADDIE, 'Element'), className = String(LEXEME);
				ifndef(CTX, LEXEME,
					() => {
						const Metaclass = (REGISTRY[className] ??= Instance.#metaclass(LEXEME, ns));
						Reflect.defineProperty(CTX, LEXEME, Object.assign({ value: Metaclass }, MODE));
						_MINTED_GLOBALS.add(className);
						const lower = LEXEME.toLowerCase();
						ifndef(CTX, lower, () =>
							_MINTED_GLOBALS.add(lower) && Reflect.defineProperty(CTX, lower, {
								get: () => Instance.#proxify(Metaclass), configurable: true, enumerable: false
							})
						);
						ALIASES.forEach(({ key: conv, value: pref }) => {
							const ALT = LEXEME.alias(conv).prefix(pref).suffixize(JSDOM.ISBADDIE, 'Element');
							ifndef(CTX, ALT,
								() => { _MINTED_GLOBALS.add(String(ALT)); return Reflect.defineProperty(CTX, ALT, Object.assign({ value: Metaclass }, MODE)); },
								() => this.debug(`@${conv} [${ALT}]: alias overlaps an existing property. Skipping.`)
							);
						});
					},
					() => Instance.#warn(`Class [${className}] could not be defined. Skipping.`)
				);
			}
		}
	}

	static #observer = null;
	static { settleRecords = () => Instance.#settle(); }
	static #renderQ  = null;
	static #regIdx   = new WeakMap();
	static #entered  = new WeakMap();
	static #raf      = GLOBAL.requestAnimationFrame?.bind(GLOBAL) ?? (fn => setTimeout(fn, 16));

	static #settle() {
		if (!Instance.#observer) return;
		for (let rs = Instance.#observer.takeRecords(); rs.length; rs = Instance.#observer.takeRecords()) Instance.#onMutations(rs);
	}
	static #claim() { Instance.#observer?.takeRecords(); }

	static #place(el, parent, before = null) {
		Instance.#settle();
		const wasIn = !!doc?.contains(el), from = wasIn ? el.parentElement : null;
		if (parent) {
			let moved = false;
			if (wasIn && doc.contains(parent) && typeof parent.moveBefore === 'function') {
				try { parent.moveBefore(el, before); moved = true; } catch (e) {}
			}
			if (!moved) parent.insertBefore(el, before);
		} else if (wasIn) el.parentNode.removeChild(el);
		else return el;
		Instance.#claim();
		if (wasIn) Instance.#sweep(el, e => Instance.#onExit(e, e === el ? from : e.parentElement));
		if (parent && el.parentNode === parent && doc.contains(el)) {
			Instance.#upgradeIn(el);
			Instance.#sweep(el, e => Instance.#onEnter(e, e.parentElement, e === el ? from : null));
		}
		return el;
	}

	static detach(el) { return Instance.#place(el, null); }

	static #sweep(node, visit) {
		if (!node) return;
		const all = MINTED.has(node) ? [node] : [];
		if (doc && doc.createTreeWalker) {
			const walker = doc.createTreeWalker(node, 0x1);
			for (let el = walker.nextNode(); el; el = walker.nextNode()) if (MINTED.has(el)) all.push(el);
		}
		for (const el of all) visit(el);
	}

	static #registryOf(el) {
		let C = MINTED.get(el);
		if (typeof C !== 'function') { try { C = el.constructor; } catch (e) { C = null; } }
		if (typeof C !== 'function') return null;
		try { var reg = C[ELEMENTS]; } catch (e) { reg = null; }
		if (!Array.isArray(reg)) { reg = []; try { C[ELEMENTS] = reg; } catch (e) { return null; } }
		return reg;
	}
	static register(el) {
		const reg = Instance.#registryOf(el);
		if (!reg || reg.indexOf(el) !== -1) return;
		const at = Instance.#regIdx.get(el);
		if (at !== undefined) { Instance.#regIdx.delete(el); reg.splice(Math.min(at, reg.length), 0, el); }
		else reg.push(el);
	}
	static deregister(el, forget) {
		const reg = Instance.#registryOf(el);
		if (reg) {
			const idx = reg.indexOf(el);
			if (idx !== -1) { reg.splice(idx, 1); if (!forget) Instance.#regIdx.set(el, idx); }
		}
		if (forget) Instance.#regIdx.delete(el);
	}

	static #onExit(el, ctx) {
		this.deregister(el);

		const at = planeOf(getPrototypeOf(el)).at;
		if (at !== null) atHear(el, at, false);
		Instance.#fire(el, '@removal', ctx);
		Instance.setFlag(el, F_DETACHED);

		if (el.ownerDocument !== doc && el.ownerDocument) {
			if (!ABROAD.has(el)) Instance.#abroad++;
			ABROAD.set(el, el.ownerDocument);
			Instance.#fire(el, '@adopted', doc, el.ownerDocument);
		}
		_parkSoon(el, true);
	}

	static #abroad = 0;
	static { lifeFire = (el, key, a, b) => Instance.#fire(el, key, a, b); }
	static #fire(el, key, ...vals) {
		const d = $ownDesc(el, key);
		const own = d !== undefined && typeof d.value === 'function' ? d.value : null;
		let r;

		if (own !== null && own.__lcFan) {

			r = own.call(el, ...vals);
		} else {
			const waits = [];
			const host = _momentHost;

			_momentHost = el;
			try {
				lifeClass(el, getPrototypeOf(el), key, vals, waits, own);
			} finally {
				_momentHost = host;
			}
			r = lifeDone(waits, key);
		}

		if (LIFE_UP.has(key)) lifeUp(el, key, vals);
		return r;
	}

	static reattach(el, parent, before = null) { return parent ? Instance.#place(el, parent, before) : el; }
	static move(el, parent, before = null)     { return parent ? Instance.#place(el, parent, before) : el; }

	static #onEnter(el, ctx, from) {
		if (storeOf(el) === el) Instance.wake(el);
		Instance.clearFlag(el, F_DETACHED);
		this.register(el);

		const at = planeOf(getPrototypeOf(el)).at;
		if (at !== null) atHear(el, at, true);

		const count = (Instance.#entered.get(el) || 0) + 1;
		Instance.#entered.set(el, count);

		if (Instance.#abroad !== 0 && ABROAD.has(el)) {
			const was = ABROAD.get(el);
			ABROAD.delete(el);
			Instance.#abroad--;
			Instance.#fire(el, '@adopted', was, doc);
		}
		Instance.#fire(el, '@insertion', ctx, from ?? null, count);
		if (from) Instance.#fire(el, '@move', from, ctx);
		if (Instance.hasFlag(el, F_MOUNTED)) return;
		Instance.setFlag(el, F_MOUNTED);
		Instance.#fire(el, '@mount', ctx);
		Instance.#rendered(el);
	}
	static #rendered(el) {
		if (Instance.#renderQ === null) {
			Instance.#renderQ = [];
			Instance.#raf(() => {
				const q = Instance.#renderQ; Instance.#renderQ = null;
				for (const e of q) if (doc.contains(e)) Instance.#fire(e, '@rendered');
			});
		}
		Instance.#renderQ.push(el);
	}
	static enter(el) { Instance.#sweep(el, e => Instance.#onEnter(e, e.parentElement)); return el; }

	static #teardownNode(e) {
		this.deregister(e, true);
		try { e[PROXIES]?.(DISPOSE); } catch (err) {}
		{ const plane = PLANES.get(getPrototypeOf(e)); if (plane !== undefined) for (const t of plane.types) e.removeEventListener(t, PLANE_LISTENER); }
		const _es = _EVT_SUBS.get(e);
		if (_es) for (const d of [..._es]) {
			try { d(); } catch (err) {}
			const ev = EVENT_OF_DISPOSER.get(d);
			if (ev !== undefined && !(EVENT_ATTACHED.get(ev)?.size)) { try { disposeEvent(ev, 'owner'); } catch (err) {} }
		}
		disposeOwned(e);
		Instance.clearFlag(e, F_DETACHED);
	}

	static dispose(el) {
		if (el === undefined && typeof this === 'function' && this !== Instance) { this[DISPOSE](); return; }
		if (claimTarget(el)) { disposeTarget(el, 'manual'); return; }
		if (doc?.contains(el)) this.detach(el);
		const gone = Instance.#letGo(el);
		Instance.#sweep(el, e => {
			abandon(ctlOf(e));
			if (Instance.takeFlag(e, F_MOUNTED)) {
				const hr = Instance.#fire(e, '@unmount');
				if (hr && typeof hr.then === 'function') {
					hr.then(null, err => console.warn('[Instance] @unmount() rejected:', err));
					const K = e.constructor;
					if (!ASYNC_UNMOUNT_WARNED.has(K)) {
						ASYNC_UNMOUNT_WARNED.add(K);
						console.warn(`[Instance] ${(K && K.name) || 'an element'}: dispose() is synchronous (TC39's \`using\`) and did not wait for @unmount's promise; the element was released at once. disposeAsync() and \`await using\` wait for it.`);
					}
				}
			}
			Instance.#teardownNode(e);
		});
		Instance.#predispose(gone, 'manual');
		Instance.#sweep(el, e => Instance.#reclaim(e));
		Instance.#tombstone(gone, 'manual');
	}

	static #letGo(rootNode) {
		const epoch = Instance.epoch, list = [];
		Instance.#sweep(rootNode, e => {
			if (Instance.hasFlag(e, F_DISPOSED)) return;
			const ls = LC_LISTENERS.get(e), heard = key => !!(ls && ls.get(key) && ls.get(key).size);
			const K = e.constructor, dispose = heard('@dispose') || _hasDisposeHook(K), cleanup = heard('@void') || hasCleanupHook(K);
			if (!dispose && !cleanup) return;
			list.push({ e, ref: Instance.refOf(e), klass: K, context: Object.freeze({ class: K, epoch }), dispose, cleanup, skip: false });
		});
		return { list };
	}

	static #predispose({ list }, how) {
		for (const g of list) {
			if (Instance.hasFlag(g.e, F_DISPOSED)) { g.skip = true; continue; }
			Instance.setFlag(g.e, F_DISPOSED);
			if (!g.dispose) continue;
			const r = Instance.#fire(g.e, '@dispose', how, g.ref, g.context);
			if (r && typeof r.then === 'function') r.then(null, err => console.warn('[Instance] @dispose() error:', err));
		}
	}

	static #tombstone({ list }, how) {
		for (const g of list) {
			if (g.skip || !g.cleanup) continue;
			fireCleanup(g.klass, LC_LISTENERS.get(g.e)?.get('@void'), how, g.ref);
		}
	}
	static #reclaim(el) {
		if (storeOf(el) === el) {
			try { Instance.release(el); } catch (e) {}
			if (typeof el === 'object') Instance.setFlag(el, F_RELEASED);
		}
	}

	static async detachAsync(el) {
		if (!doc?.contains(el)) return el;
		await Instance.#awaitHooks(el, '@removal', e => e.parentElement);
		Instance.#settle();
		if (!doc.contains(el)) return el;
		el.parentNode.removeChild(el);
		Instance.#claim();
		Instance.#sweep(el, e => {
			Instance.deregister(e);
			Instance.setFlag(e, F_DETACHED);

			const at = planeOf(getPrototypeOf(e)).at;
			if (at !== null) atHear(e, at, false);
			_parkSoon(e, true);
		});
		return el;
	}
	static async #awaitHooks(rootNode, key, ctxOf, mountedOnly = false) {
		const pending = [];
		Instance.#sweep(rootNode, e => {
			if (mountedOnly && !Instance.hasFlag(e, F_MOUNTED)) return;
			const result = Instance.#fire(e, key, ctxOf(e));
			if (result && typeof result.then === 'function') pending.push(result);
		});
		if (pending.length) await Promise.allSettled(pending);
	}

	static async disposeAsync(el) {
		if (el === undefined && typeof this === 'function' && this !== Instance) { await this[ASYNC_DISPOSE](); return; }
		if (claimTarget(el)) { await disposeTargetAsync(el); return; }
		if (doc?.contains(el)) await this.detachAsync(el);
		const gone = Instance.#letGo(el);
		Instance.#sweep(el, e => abandon(ctlOf(e)));
		await Instance.#awaitHooks(el, '@unmount', () => undefined, true);
		await Instance.#awaitHooks(el, '@disposeAsync', () => undefined);
		Instance.#sweep(el, e => { Instance.clearFlag(e, F_MOUNTED); Instance.#teardownNode(e); });
		Instance.#predispose(gone, 'async');
		Instance.#sweep(el, e => Instance.#reclaim(e));
		Instance.#tombstone(gone, 'async');
	}

	static start(rootNode) {
		rootNode ??= doc?.documentElement;
		if (Instance.#observer || !rootNode || typeof MutationObserver === 'undefined') return;
		Instance.#observer = new MutationObserver(Instance.#onMutations);
		Instance.#observer.observe(rootNode, { childList: true, subtree: true });
	}
	static #onMutations(records) {
		const was = new Map();
		for (const rec of records) {
			for (const n of rec.removedNodes) if (n.nodeType === 1 && !was.has(n)) was.set(n, rec.target);
			for (const n of rec.addedNodes)   if (n.nodeType === 1 && !was.has(n)) was.set(n, null);
		}
		const exited = new Set(), entered = new Set();
		for (const [node, from] of was) {
			if (from) Instance.#sweep(node, e => {
				if (exited.has(e)) return;
				exited.add(e); Instance.#onExit(e, e === node ? from : e.parentElement);
			});
			if (doc.contains(node)) {
				Instance.#upgradeIn(node);
				Instance.#sweep(node, e => {
					if (entered.has(e)) return;
					entered.add(e); Instance.#onEnter(e, e.parentElement, e === node ? from : null);
				});
			}
		}
	}
	static stop() { Instance.#observer?.disconnect(); Instance.#observer = null; }

	static #attrObserver = null;
	static #hearAttributes(el) {
		if (typeof MutationObserver === 'undefined') return;
		(Instance.#attrObserver ??= new MutationObserver(Instance.#onAttributes)).observe(el, { attributes: true, attributeOldValue: true });
	}
	static #onAttributes(records) {
		for (let i = 0; i < records.length; i++) {
			const el = records[i].target, name = records[i].attributeName, oldValue = records[i].oldValue;
			if (Instance.hasFlag(el, F_RELEASED)) continue;
			let newValue = el.getAttribute(name);
			for (let j = i + 1; j < records.length; j++) if (records[j].target === el && records[j].attributeName === name) { newValue = records[j].oldValue; break; }
			if (newValue !== oldValue) Instance.#fire(el, '@attributeChanged', name, oldValue, newValue);
		}
	}

	['@new'](e, ...args)   {}
	['@insertion'](e)      {}
	['@mount'](e)          {}
	['@move'](e)           {}
	['@adopted'](e)        {}
	['@rendered'](e)       {}
	['@attributeChanged'](e) {}
	['@removal'](e)        {}
	['@unmount'](e)        {}
	['@disposeAsync'](e)   {}
	['@dispose'](e)        {}
	['@void'](e)           {}

	['@@iterator'](e)           {}
	['@@asyncIterator'](e)      {}
	['@@hasInstance'](e)        {}
	['@@toPrimitive'](e)        {}
	['@@toStringTag'](e)        {}
	['@@isConcatSpreadable'](e) {}
	['@@unscopables'](e)        {}
	['@@species'](e)            {}
	['@@search'](e)             {}
	['@@match'](e)              {}
	['@@matchAll'](e)           {}
	['@@replace'](e)            {}
	['@@split'](e)              {}
	['@@dispose'](e)            {}
	['@@asyncDispose'](e)       {}

	detach() {
		if (Instance.hasFlag(this, F_HANDLE)) {
			if (this.#zombie) throw new TypeError('Disposed');
			if (isFrozen(this.#ptr)) throw new TypeError('Frozen signal cannot detach');
			detach(this.#ptr); return this;
		}
		return Instance.detach(this);
	}
	reattach(parent, before) { return Instance.hasFlag(this, F_HANDLE) ? this.attach(parent) : Instance.reattach(this, parent, before); }
	move(parent, before)     { return Instance.move(this, parent, before); }

	dispose() {
		if (!Instance.hasFlag(this, F_HANDLE)) return Instance.dispose(this);
		Instance.#disposeHandle(this, 'manual');
	}
	static #disposeHandle(h, how) {
		if (h.#zombie) return;

		premortem(h, how);
		disposeOwned(h);
		if (h.#zombie) return;

		const st = h.#store;
		sweepBegin();
		try {
			if (st !== null) {
				if (st.factory != null) {
					Instance.#clearLeaves(st);
					const e = st.engine;
					if (e !== undefined && e[PTR] !== _rootPtr && !Instance.dead(e)) tagForDisposal(e[PTR]);
				} else Instance.#clearKeys(st);
			}
			disposeByHand(h.#ptr, how === 'async');
		} finally { sweepEnd(); }
	}
	static async #disposeHandleAsync(h) {
		if (h.#zombie) return;
		await premortemAsync(h);
		Instance.#disposeHandle(h, 'async');
	}
	unmount()      { return Instance.dispose(this); }
	detachAsync()  { return Instance.detachAsync(this); }
	disposeAsync() { return Instance.hasFlag(this, F_HANDLE) ? Instance.#disposeHandleAsync(this) : Instance.disposeAsync(this); }
	unmountAsync() { return Instance.disposeAsync(this); }
}

void new WellKnownSymbols({ target: Instance, 'static=>static': true, 'proto=>proto': true });

/* A HANDLE STANDS FOR ITS VALUE (C-VALUES, 30 Nov 2026). A handle is a function with the Instance prototype, so a member
 * the prototype lacks was a miss: `el.$.user.name` read the function's own `name` ('ƒ'), `el.$.points.length` its arity,
 * `.push` nothing — the three readings that moved `$` to values on 13 Nov. Now the chain ends in one proxy, as the
 * element's does in engine mode (`_installTree`): a string key the prototype lacks, read on a handle, is read on the
 * handle's value — a member of an object through the node's result proxy, so `el.$.list.push(3)` tells the node's
 * readers; a method bound to the value; `toJSON` the value itself; nothing where the value is null or undefined. A
 * write of such a key lands on the value when it is an object, and on the handle otherwise, as it did. `then` never
 * falls through, so a handle is not a thenable because its value is. Symbols, `constructor` and `prototype` miss as
 * before. `bareHandle` removes a function's own `length` and `name` from a handle the first time a door hands it out
 * (a flag remembers), so those two reach the value too; the removal costs about 650 ns once per handle, measured, and
 * a handle never reached through a door keeps them. Elements and classes are not on this chain. */
const F_BARE = 1 << 22;
/* REGISTERED (C-DEFINITION): set on a class by #known once its definition has been taken — tag, Meta, node, statics,
 * sweep. Registration is idempotent through it: the compiler's final static block, a hand-written Instance.define(K)
 * and the first `new` may each ask, and only the first does the work. */
const F_REGISTERED = 1 << 23;
function bareHandle(h) {
	if (!Instance.hasFlag(h, F_BARE)) { try { delete h.length; delete h.name; } catch (e) {} Instance.setFlag(h, F_BARE); }
	return h;
}
function handleMiss(h, k) {
	if (k === 'then' || k === 'constructor' || k === 'prototype') return undefined;
	const v = unpend(h.get());
	if (k === 'toJSON') return () => v;
	if (v == null) return undefined;
	if (!isKeyable(v)) { const m = Reflect.get(Object(v), k); return typeof m === 'function' ? m.bind(v) : m; }
	const view = resultProxy(v, 1, Instance.ptrOf(h)), m = Reflect.get(view, k, view);
	return (typeof m === 'function' && !Instance.hasFlag(m, F_HANDLE)) ? m.bind(view) : m;
}
const HANDLE_MISS = new Proxy($create(null), {
	get(t, k, receiver) { return (typeof k === 'string' && Instance.hasFlag(receiver, F_HANDLE)) ? handleMiss(receiver, k) : undefined; },
	set(t, k, v, receiver) {
		if (typeof k === 'string' && Instance.hasFlag(receiver, F_HANDLE)) {
			const cur = unpend(receiver.peek());
			if (isKeyable(cur)) { resultProxy(cur, 1, Instance.ptrOf(receiver))[k] = v; return true; }
		}
		return Reflect.set(t, k, v, receiver);
	}
});

const MOMENTS = new Set(getOwnPropertyNames(Instance.prototype).filter(n => n.charCodeAt(0) === 64).concat('@cleanup'));
const CUSTOM_EVENTS = new Set(), NO_PLANE = Object.freeze({ types: Object.freeze([]), attributes: false, keys: null, life: null, up: null, w3c: null, routes: null, at: null, data: false });
const EVENT_MOMENTS = /^@(?:new|mount|unmount|disposeAsync|dispose|void)$/, DATA_MOMENTS = /^@(?:new|disposeAsync|dispose|void)$/;

function planeKind(proto) {
	if (proto === null || (typeof proto !== 'object' && typeof proto !== 'function')) return 'data';
	if (typeof GLOBAL.Event === 'function' && proto instanceof GLOBAL.Event) return 'event';
	if (typeof Node !== 'undefined' && proto instanceof Node) return 'dom';

	for (let C = proto.constructor; typeof C === 'function' && C !== Signal; C = getPrototypeOf(C)) {
		if (C === Instance) return 'dom';
	}
	return 'data';
}

const NATIVE_EVENTS = new WeakMap(), NO_EVENTS = Object.freeze([]);
function nativeEvents(proto) {
	if (proto === null || proto === undefined || (typeof proto !== 'object' && typeof proto !== 'function')) return NO_EVENTS;

	let list = NATIVE_EVENTS.get(proto);
	if (list !== undefined) return list;

	list = [];
	for (let p = proto; p && p !== Object.prototype; p = getPrototypeOf(p)) {
		if (typeof p !== 'object') continue;

		for (const k of getOwnPropertyNames(p)) {
			if (k.length < 3 || k.charCodeAt(0) !== 111 || k.charCodeAt(1) !== 110 || list.includes(k.slice(2))) continue;

			const d = $ownDesc(p, k);
			if (d && typeof d.set === 'function') list.push(k.slice(2));
		}
	}

	list.sort();
	NATIVE_EVENTS.set(proto, Object.freeze(list));
	return list;
}
const ABROAD = new WeakMap();
let PLANES = new WeakMap();
const hearsEvent = (x, name) => ('on' + name) in x || CUSTOM_EVENTS.has(name);

const EVENT_PROTO = typeof GLOBAL.HTMLElement === 'function' ? GLOBAL.HTMLElement.prototype : null;
const isEventWord = word => (EVENT_PROTO !== null && ('on' + word) in EVENT_PROTO) || CUSTOM_EVENTS.has(word);

const SPREAD = new WeakSet();
function spreadKeys(P) {
	if (SPREAD.has(P)) return;
	SPREAD.add(P);

	const names = getOwnPropertyNames(P);

	for (let i = 0; i < names.length; i++) {
		const list = DSL.keys(names[i]);
		if (list === null) continue;

		const d = $ownDesc(P, names[i]);
		if (!d || typeof d.value !== 'function') continue;

		if (!Object.isExtensible(P)) {
			keyWarn(P, names[i], 'its class takes no new member, so the list cannot be read as its keys');
			continue;
		}

		for (const key of list) {

			if (names.indexOf(key) > i) continue;

			defineProperty(P, key, { value: d.value, writable: true, configurable: true, enumerable: false });
		}
	}
}

function writtenKeys(P) {
	const names = [];

	for (const name of getOwnPropertyNames(P)) {
		for (const key of DSL.keys(name) ?? [name]) {
			if (!names.includes(key)) names.push(key);
		}
	}

	return names;
}
function planeOf(proto) {
	let plane = PLANES.get(proto);
	if (plane !== undefined) return plane;
	const types = [], chain = [];
	for (let p = proto; p !== null && typeof p === 'object' && p !== Object.prototype && p !== Instance.prototype; p = getPrototypeOf(p)) chain.push(p);
	for (let c = chain.length; c--; ) spreadKeys(chain[c]);
	lockCheck(chain);
	const dom = planeKind(proto) === 'dom';

	let byType = null;
	let life = null;
	let up = null;
	let w3c = null;
	let routes = null;
	let at = null;

	const file = (type, name, pk) => {
		if (!types.includes(type)) types.push(type);
		const list = (byType ??= new Map()).getOrInsertComputed(type, () => []);
		if (!list.some(k => k.key === name)) list.push({ key: name, pk });
	};

	for (let c = chain.length; c--; ) {
		const P = chain[c];

		for (const name of writtenKeys(P)) {
			if (name.charCodeAt(0) !== 64 || name.length === 1) continue;
			if (MOMENTS.has(name)) {

				if (name.charCodeAt(1) === 64) WKS_HEARD.add(name);
				continue;
			}

			const d = $ownDesc(P, name);
			if (!d || typeof d.value !== 'function') continue;

			const heard = hearsEvent(proto, name.slice(1));
			const pk = heard ? null : DSL.key(name);

			if (!dom && !heard) {
				if (pk === null || !pk.plain) keyWarn(proto, name, 'an object of this class never enters the document: it hears its events by their plain word, and has no place and nothing inside it to name');
				continue;
			}

			if (!heard && pk === null) {
				const body = d.value.__route ?? d.value;
				let plan = null;

				try {
					plan = routePlan(name);
				} catch (e) {
					keyWarn(proto, name, 'it is neither an event\'s key nor a route');
				}
				if (plan === null) continue;

				(routes ??= new Map()).set(plan.canon, name);
				if (d.value.__route !== undefined) continue;

				if (d.writable || d.configurable) {
					const wrapped = routeWrap(name, body);

					if (overrides(P, name)) wrapped.__alone = true;
					defineProperty(P, name, { value: wrapped, writable: !!d.writable, configurable: !!d.configurable, enumerable: !!d.enumerable });
				}
				continue;
			}

			if (pk !== null && AT_RULES[pk.type] !== undefined) {
				const rule = AT_RULES[pk.type];

				if (pk.error !== null) {
					keyWarn(proto, name, pk.error);
					continue;
				}
				if (pk.deleg !== null) {
					keyWarn(proto, name, `'@${pk.type}' names no element inside THIS`);
					continue;
				}

				if (rule.page) {
					if (!(at ??= []).some(k => k.key === name)) at.push({ key: name, pk, rule });
					continue;
				}
				for (const t of rule.types) file(t, name, pk);
				continue;
			}

			if (pk === null) {
				file(name.slice(1), name, null);
				continue;
			}

			if (pk.plain) continue;

			if (pk.error !== null || pk.arg !== null) {
				keyWarn(proto, name, pk.error ?? `'@${pk.type}(…)' has no event: the at-rules a key hears are @media, @keyframes, @font-face and @page`);
				continue;
			}

			if (MOMENTS.has('@' + pk.type)) {
				const key = '@' + pk.type;

				if (key.charCodeAt(1) === 64) WKS_HEARD.add(key);
				if (pk.deleg !== null && !LIFE.get(key)?.up) {
					keyWarn(proto, name, `'@${pk.type}' does not happen inside another element, so no key delegates it`);
					continue;
				}
				if (pk.deleg !== null) LIFE_UP.add(key);

				const list = (pk.deleg !== null ? (up ??= new Map()) : (life ??= new Map())).getOrInsertComputed(key, () => []);
				if (!list.some(k => k.key === name)) list.push({ key: name, pk });
				continue;
			}

			if (!hearsEvent(proto, pk.type)) {
				keyWarn(proto, name, `'${pk.type}' is not an event its elements hear`);
				continue;
			}
			file(pk.type, name, pk);
		}
	}

	let keys = null;
	if (byType !== null) {
		for (const [type, list] of byType) {
			if (!list.some(k => k.pk !== null)) continue;

			const own = list.filter(k => k.pk === null || k.pk.deleg === null);
			const deleg = list.filter(k => k.pk !== null && k.pk.deleg !== null);
			(keys ??= new Map()).set(type, { own, deleg, n: list.length });
		}
	}

	for (const [key, alias] of W3C) {
		const f = handlersOf(proto, alias.name)[0];
		if (f !== undefined) (w3c ??= new Map()).set(key, f);
	}

	const attributes = handlersOf(proto, '@attributeChanged').length !== 0
		|| (life !== null && life.has('@attributeChanged'))
		|| (w3c !== null && w3c.has('@attributeChanged'));
	const any = types.length !== 0 || attributes || life !== null || up !== null || w3c !== null || routes !== null || at !== null;

	plane = any ? { types, attributes, keys, life, up, w3c, routes, at, data: !dom } : NO_PLANE;
	PLANES.set(proto, plane);
	return plane;
}

const LOCK_CHECKED = new WeakSet();
function lockCheck(chain) {
	if (chain.length < 2 || LOCK_CHECKED.has(chain[0])) return;
	for (let c = 0; c < chain.length - 1; c++) {
		for (const n of getOwnPropertyNames(chain[c])) {
			if (n === 'constructor') continue;
			for (let a = c + 1; a < chain.length; a++) {
				if (!$ownDesc(chain[a], n)) continue;
				const decl = METHOD_ROWS.get(chain[a])?.get(n);
				if (decl !== undefined && !decl.row.w && !decl.row.c && !decl.row.s && roleOf(chain[c], n) === undefined && roleOf(chain[a], n) === undefined) {
					const K = chain[c].constructor, A = chain[a].constructor;
					throw new InstanceError(`class ${(K && K.name) || '(anonymous)'}: '${n}' is ${decl.kind || 'const'} in ${(A && A.name) || 'a class above'}: one for the hierarchy, so a subclass may not replace it.`);
				}
				break;
			}
		}
	}
	LOCK_CHECKED.add(chain[0]);
}

function ownHandler(el, key) {
	const d = $ownDesc(el, key);
	return d !== undefined && typeof d.value === 'function' && !d.value.__lcFan ? d.value : null;
}

const KEY_WARNED = new Set(), IMMEDIATE = new WeakSet();

function keyWarn(proto, key, why) {
	const K = proto && proto.constructor, id = ((typeof K === 'function' && K.name) || '') + '\n' + key;
	if (KEY_WARNED.has(id)) return;
	KEY_WARNED.add(id);
	console.warn(`[Instance] ${(typeof K === 'function' && K.name) || 'a class'}: ['${key}'] is not heard: ${why}.`);
}

function runKeys(el, e, proto, ks) {
	const was = e.cancelBubble;

	if (ks.n > 1 && $ownDesc(e, 'stopImmediatePropagation') === undefined) {
		const native = e.stopImmediatePropagation;
		const stop = function () {
			IMMEDIATE.add(this);
			return native.call(this);
		};
		defineProperty(e, 'stopImmediatePropagation', { value: stop, configurable: true, writable: true, enumerable: false });
	}

	if (ks.deleg.length !== 0) {
		for (let node = e.target; node && node !== el; node = node.parentNode) {
			if (node.nodeType !== 1) continue;
			let ran = false;

			for (let i = 0; i < ks.deleg.length; i++) {
				const k = ks.deleg[i];
				if (!DSL.matches(el, node, k.pk) || !DSL.holds(el, k.pk)) continue;

				const list = handlersOf(proto, k.key);
				if (list.length === 0) continue;

				atKey(e, k.key);
				runHandlers(el, list, k.key, [e, node]);
				ran = true;
				if (IMMEDIATE.has(e)) return;
			}

			if (ran && !was && e.cancelBubble) return;
		}
	}

	for (let i = 0; i < ks.own.length; i++) {
		const k = ks.own[i];

		if (k.pk !== null) {
			if (!DSL.holds(el, k.pk)) continue;

			const rule = AT_RULES[k.pk.type];
			if (rule !== undefined && !rule.test(e, k.pk.arg)) continue;
		}

		const own = ownHandler(el, k.key);
		const list = own !== null ? [own] : handlersOf(proto, k.key);
		if (list.length === 0) continue;

		atKey(e, k.key);
		runHandlers(el, list, k.key, [e]);
		if (IMMEDIATE.has(e)) return;
	}
}

function atKey(e, key) {
	try {
		e.at = key;

		if (e[Symbol.toPrimitive] !== _atPrimitive) defineProperty(e, Symbol.toPrimitive, { value: _atPrimitive, writable: true, configurable: true });
	} catch (err) {}
}

const AT_RULES = ø({
	media:       { page: true,  types: ['change'], source: q => typeof GLOBAL.matchMedia === 'function' ? GLOBAL.matchMedia(q) : null, test: () => true },
	'font-face': { page: true,  types: ['loadingdone', 'loadingerror'], source: () => (doc && doc.fonts) || null,
	               test: (e, name) => name === null || [...(e.fontfaces || [])].some(f => String(f.family).replace(/^["']|["']$/g, '') === name) },
	page:        { page: true,  types: ['beforeprint', 'afterprint'], source: () => GLOBAL, test: () => true },
	keyframes:   { page: false, types: ['animationstart', 'animationiteration', 'animationend', 'animationcancel'], test: (e, name) => name === null || e.animationName === name },
});
const AT_SOURCES = new Map();
function atHear(el, list, on) {
	for (let i = 0; i < list.length; i++) {
		const { pk, rule } = list[i];
		const query = pk.type === 'media' ? pk.arg : null;
		const id = query === null ? pk.type : 'media ' + query;
		let rec = AT_SOURCES.get(id);

		if (!on) {
			if (rec !== undefined) rec.els.delete(el);
			continue;
		}

		if (rec === undefined) {
			let src = null;
			try {
				src = rule.source(pk.arg);
			} catch (e) {}

			if (src === null || typeof src.addEventListener !== 'function') continue;

			const els = new Set();
			rec = { els };
			AT_SOURCES.set(id, rec);

			const hear = e => {
				for (const x of [...els]) atRun(x, e, pk.type, query, rule);
			};
			for (const t of rule.types) src.addEventListener(t, hear);
		}

		rec.els.add(el);
	}
}

function atRun(el, e, type, query, rule) {
	const proto = getPrototypeOf(el);
	const list = planeOf(proto).at;

	if (list === null || Instance.hasFlag(el, F_RELEASED)) return;
	seeEvent(e, el);

	for (let i = 0; i < list.length; i++) {
		const key = list[i];

		if (key.pk.type !== type) continue;
		if (query !== null && key.pk.arg !== query) continue;
		if (!rule.test(e, key.pk.arg) || !DSL.holds(el, key.pk)) continue;

		const own = ownHandler(el, key.key);
		const hs = own !== null ? [own] : handlersOf(proto, key.key);
		if (hs.length === 0) continue;

		atKey(e, key.key);
		runHandlers(el, hs, key.key, [e]);
	}
}

function liftAtRules(css) {
	const LIFT = /^\s*@(?:-\w+-)?(?:keyframes|font-face|property|counter-style|font-feature-values|font-palette-values|position-try|view-transition)\b/i;
	const lifted = [];
	let nested = '';
	let start = 0;
	let depth = 0;
	let quote = 0;

	const cut = end => {
		const part = css.slice(start, end);
		start = end;

		if (LIFT.test(part) && part.includes('{')) lifted.push(part.trim());
		else nested += part;
	};

	for (let i = 0; i < css.length; i++) {
		const c = css.charCodeAt(i);

		if (quote !== 0) {
			if (c === 92) i++;
			else if (c === quote) quote = 0;
			continue;
		}
		if (c === 34 || c === 39) {
			quote = c;
			continue;
		}

		if (c === 47 && css.charCodeAt(i + 1) === 42) {
			const end = css.indexOf('*/', i + 2);
			i = end === -1 ? css.length : end + 1;
			continue;
		}

		if (c === 123) {
			depth++;
		} else if (c === 125) {
			if (--depth === 0) cut(i + 1);
		} else if (c === 59 && depth === 0) {
			cut(i + 1);
		}
	}

	cut(css.length);
	return { nested, lifted };
}
const STYLE_WARNED = new WeakSet();
function styleWarn(K) {
	if (STYLE_WARNED.has(K)) return;
	STYLE_WARNED.add(K);
	console.warn(`[Instance] ${(K && K.name) || 'a class'}: \`static style\` is \`static css\` now, and still works. The canonical form is \`static get css() { return [super.css, '…']; }\`: a class's css styles its own elements, and super.css is how it takes its parent's.`);
}

const ROUTE_PLANS = new Map(), ROUTE_BASES = new Map(), ROUTES = new WeakMap(), ROUTE_RUNS = new WeakMap(), ROUTE_PENDING = new WeakMap(), ROUTED = new WeakSet();
const ROUTE_VERB  = ø({ append: 'append', lastchild: 'append', firstchild: 'prepend', before: 'before', after: 'after', replace: 'replace', wrap: 'wrap', nth: 'slot', slot: 'slot' });
const ROUTE_PLACE = ø({ append: 'append', prepend: 'firstchild', before: 'before', after: 'after', replace: 'replace', wrap: 'wrap' });
class RouteTo { constructor(plan, to, index, sel, raw) { this.plan = plan; this.to = to; this.index = index; this.sel = sel; this.raw = raw; } }
let _routeWarned = false;
function routeWarn(raw) {
	if (_routeWarned) return;
	_routeWarned = true;
	console.warn(`[Instance] '@@' before a route ('${raw}') is read as the route alone. A route names every match by itself — write '@…', or '@each …' — and '@@route' is the watcher's now: a class's ['@@#sidebar'] is ['@insertion @#sidebar'].`);
}

function routeCanon(ast) {
	return JSON.stringify(ast, (name, v) => {
		if (name === 'raw' || name === 'singular') return undefined;
		if (name === 'placement') return ROUTE_VERB[v] ?? v;
		return v;
	});
}
function routePlan(str) {
	let plan = ROUTE_PLANS.get(str);
	if (plan !== undefined) return plan;

	if (ROUTE_PLANS.size > 4096) ROUTE_PLANS.clear();
	const ast = DSL.parse(str);
	const canon = routeCanon(ast);

	const last = /^@+\s*(?:(?:every|each|any)\s+)?(?:the\s+)?last(?:\s*child)?\s+of\b/i.test(str);

	plan = { ast, canon, verb: ROUTE_VERB[ast.placement] ?? 'append', last };
	ROUTE_PLANS.set(str, plan);
	return plan;
}

function routeIndex(first, list) {
	try { setCollection(first, list.slice()); } catch (e) {}
}

let _cloning = 0;
const ROUTE_AT = new WeakMap(), LATE_INIT = new WeakMap(), ROUTE_LATE = [];
let _routeTimer = 0;
function routeAll(el, key, plan, targets, quiet, from = 0) {
	const list = [el];

	for (let i = 1; i < targets.length; i++) {
		const c = typeof el.clone === 'function' ? el.clone() : el.cloneNode(true);
		ROUTE_AT.set(c, i);
		list.push(c);
	}
	routeIndex(el, list);

	for (let i = from; i < list.length; i++) routeOne(list[i], key, plan, targets[i], i, quiet);
	return el;
}

function lateInit(K) {
	let late = LATE_INIT.get(K);
	if (late !== undefined) return late;

	const WRITES_ONE = /(?:^|[\s;{}])constructor\s*\(/;
	const PASS_THROUGH = /(?:^|[\s;{}])constructor\s*\(\s*\.\.\.\s*(\w+)\s*\)\s*\{\s*super\s*\(\s*\.\.\.\s*\1\s*\)\s*;?\s*(?:\}|this\[Symbol\.new\]\()/;
	late = false;

	for (let C = K; typeof C === 'function' && C !== Instance; C = getPrototypeOf(C)) {
		let text = '';
		try {
			text = Function.prototype.toString.call(C);
		} catch (e) {
			break;
		}
		if (!/^class\b/.test(text)) break;

		if (WRITES_ONE.test(text) && !PASS_THROUGH.test(text)) {
			late = true;
			break;
		}
	}

	LATE_INIT.set(K, late);
	return late;
}
function routeLater(el, key, plan, targets, from) {
	ROUTE_LATE.push({ el, key, plan, targets, from });
	if (_routeTimer === 0) _routeTimer = setTimeout(routeFlush, 0);
}
function routeFlush() {
	_routeTimer = 0;

	for (const r of ROUTE_LATE.splice(0)) {

		if (Instance.hasFlag(r.el, F_RELEASED)) continue;

		try {
			routeAll(r.el, r.key, r.plan, r.targets, true, r.from);
		} catch (e) {
			console.warn(`[Instance] ${r.key}:`, e);
		}
	}
}

function routeMatch(K, plan, nodes) {
	const routes = planeOf(K.prototype).routes;
	if (routes === null || routes === undefined) return undefined;
	for (const name of routes.values()) {
		const p = routePlan(name), c = p.ast.container;
		if (p.verb !== plan.verb || c.type !== 'selector' || c.index !== undefined || c.target !== undefined) continue;
		let all = true;
		for (const n of nodes) if (n.nodeType !== 1 || !n.matches(c.selector)) { all = false; break; }
		if (all) return name;
	}
	return undefined;
}
function routeNew(el, route, K) {
	if (_cloning !== 0) return;

	const made = route instanceof RouteTo;
	const plan = made ? route.plan : routePlan(route);
	const targets = made ? route.to : DSL.targets(plan.ast, doc);
	const own = made ? routeMatch(K, plan, targets) : planeOf(K.prototype).routes?.get(plan.canon);
	const key = own ?? (made ? route.raw : route);

	if (lateInit(K)) {
		if (own !== undefined) {
			routeLater(el, key, plan, targets, 0);
			return;
		}

		routeOne(el, key, plan, targets[0], 0, true);
		if (targets.length > 1) routeLater(el, key, plan, targets, 1);
		return;
	}

	if ((targets.length > 1 || own !== undefined) && levelsOf(K).length) { ROUTED.add(el); ROUTE_PENDING.set(el, { key, plan, targets }); }
	else {
		routeAll(el, key, plan, targets, true);

		if (levelsOf(K).length) ROUTED.add(el);
	}
}
function routeStart(el, key) {
	const plan = routePlan(key);
	return routeAll(el, key, plan, DSL.targets(plan.ast, doc), false);
}

function routeOne(el, key, plan, to, index, quiet) {
	const own = MINTED.has(el) ? planeOf(getPrototypeOf(el)).routes?.get(plan.canon) ?? key : key;
	const body = el[own];

	if (typeof body !== 'function' || body.__routeBase === true) {
		DSL.place(plan.ast, el, to);
		return el;
	}

	const e = new RouteEvent(plan.verb, el, el);
	brandEvent(e, undefined, false);
	e.at = own;
	e.to = to;
	e.index = index;
	const rec = { plan, placed: false };
	ROUTES.set(e, rec);

	const runs = ROUTE_RUNS.getOrInsertComputed(el, () => new Map());
	const before = runs.get(plan.canon);
	const host = _momentHost;
	runs.set(plan.canon, e);
	_momentHost = el;

	try {

		const r = (body.__route ?? body).call(el, e);

		if (r !== null && typeof r === 'object' && typeof r.then === 'function') {
			r.then(
				v => routeSettle(el, e, rec, own, body, v),
				err => {
					e.settled();
					if (!(err && err.name === 'AbortError')) console.warn(`[Instance] ${own}() rejected:`, err);
				}
			);
		} else {
			routeSettle(el, e, rec, own, body, r);
		}
	} catch (err) {
		if (!quiet) throw err;
		console.warn(`[Instance] ${own}() error:`, err);
	} finally {
		_momentHost = host;
		if (before === undefined) runs.delete(plan.canon);
		else runs.set(plan.canon, before);
	}

	return el;
}

function routeSettle(el, e, rec, key, body, r) {
	e.settled();

	if (r === false) e.preventDefault();
	if (e.defaultPrevented === true || body.__alone === true) return;

	if (Instance.hasFlag(el, F_RELEASED)) return;
	if (e.to !== null && typeof e.to === 'object' && MINTED.has(e.to) && Instance.hasFlag(e.to, F_RELEASED)) return;

	routePlace(el, e, rec, key);
}

function routePlace(el, e, rec, key) {
	if (rec.placed) return el;

	const to = e.to;
	const verb = String(e.type);
	if (to === null || typeof to !== 'object' || to.nodeType !== 1) {
		throw new InstanceError(`${key}: e.to is not an element, so the route has nowhere to put this one.`);
	}

	let ast = rec.plan.ast;
	if (verb !== rec.plan.verb) {
		if (ROUTE_PLACE[verb] === undefined) {
			throw new InstanceError(`${key}: '${verb}' is not a route's verb (append, prepend, before, after, replace, wrap).`);
		}
		ast = { ...ast, placement: ROUTE_PLACE[verb] };
	}

	rec.placed = true;
	DSL.place(ast, el, to);
	return el;
}
function routeBase(key) {
	let base = ROUTE_BASES.get(key);
	if (base !== undefined) return base;
	if (ROUTE_BASES.size > 4096) ROUTE_BASES.clear();

	let plan;
	try {
		plan = routePlan(key);
	} catch (e) {
		ROUTE_BASES.set(key, null);
		return null;
	}

	base = function (e) {
		const rec = e !== null && typeof e === 'object' ? ROUTES.get(e) : undefined;

		if (rec === undefined) {
			const live = ROUTE_RUNS.get(this)?.get(plan.canon);
			return live !== undefined ? base.call(this, live) : routeStart(this, key);
		}

		return routePlace(this, e, rec, key);
	};
	base.__routeBase = true;
	ROUTE_BASES.set(key, base);
	return base;
}
function routeWrap(key, body) {
	const wrapped = function (e) {

		if (e !== null && typeof e === 'object' && ROUTES.has(e)) return body.apply(this, arguments);

		const live = ROUTE_RUNS.get(this)?.get(routePlan(key).canon);
		return live !== undefined ? body.call(this, live) : routeStart(this, key);
	};

	wrapped.__route = body;
	return wrapped;
}

const MADE_WITH = Symbol('Instance.madeWith');
function metadataOf(el) {

	const kept = $ownDesc(el, METADATA);
	const made = $ownDesc(el, MADE_WITH);

	if (kept !== undefined && kept.value != null) return kept.value;
	if (made === undefined) return undefined;

	const args = made.value;
	const md = ø();
	let route = null;
	let plan = null;
	let index = 0;

	for (let i = 0; i < args.length; i++) {
		const a = args[i];

		if (a instanceof RouteTo) {
			md[i] = a.raw;
			if (plan === null) {
				plan = a.plan;
				route = a.plan.ast.raw;
				index = a.index;
			}
			continue;
		}

		md[i] = a;
		if (plan === null && DSL.isDirective(a)) {
			route = DSL.cut(a)[0];
			try {
				plan = routePlan(route);
			} catch (e) {
				plan = null;
			}
		}
	}

	const at = plan !== null ? plan.ast.container : null;
	md.route = route;
	md.selector = at !== null && at.type === 'selector' ? at.selector : null;
	md.verb = plan !== null ? plan.verb : null;
	md.index = route !== null ? ROUTE_AT.get(el) ?? index : null;
	defineProperty(md, 'length', { value: args.length });

	defineProperty(el, METADATA, { value: Object.freeze(md), configurable: true, writable: true, enumerable: false });
	return md;
}
const CLONE_WARNED = new WeakSet();
function cloneWarn(K, plain, err) {
	if (CLONE_WARNED.has(K)) return;
	CLONE_WARNED.add(K);
	console.warn(`[Instance] ${(K && K.name) || 'a class'}: a clone's constructor could not run with what the tag was handed (${plain.map(a => JSON.stringify(a)).join(', ') || 'nothing'}): ${err && err.message}. The clone was made without it and given the original's state; what that constructor alone set up is missing. A constructor that can run with those arguments, or the work in ['@new'](e, ...args), avoids this.`);
}

function cloneElement(src, deep) {
	const K = MINTED.get(src);
	const made = $ownDesc(src, MADE_WITH);
	const given = made === undefined ? [] : made.value;
	const plain = given.filter(a => (typeof a === 'string' && !DSL.isDirective(a)) || typeof a === 'number' || typeof a === 'boolean');
	let c;

	_cloning++;
	try {
		try {
			c = Signal.untrack(() => Reflect.construct(K, plain));
		} catch (err) {

			cloneWarn(K, plain, err);

			let B = K;
			while (typeof B === 'function' && B !== Instance && !(B.prototype === B || (B.prototype && getPrototypeOf(B.prototype) === B))) {
				B = getPrototypeOf(B);
			}
			c = Signal.untrack(() => Reflect.construct(B, plain, K));
		}
	} finally {
		_cloning--;
	}

	if (made !== undefined) defineProperty(c, MADE_WITH, { value: given, configurable: true });

	for (const a of src.attributes) c.setAttribute(a.name, a.value);

	for (const n of getOwnPropertyNames(src)) {
		const d = $ownDesc(src, n);
		if (!d || !('value' in d) || typeof d.value === 'function' || !d.enumerable || n.charCodeAt(0) === 64 || INTRINSIC(src, n)) continue;

		try {
			c[n] = d.value;
		} catch (e) {}
	}

	const from = storeOf(src);
	const into = storeOf(c);

	if (from !== undefined && into !== undefined) {
		const have = Instance.dictOf(into);
		const derived = DERIVED.get(c);

		for (const [name, ref] of Instance.dictOf(from)) {
			const node = Signal.deref(ref);
			if (!node || node instanceof Signal.Computed || node instanceof Signal.Effect) continue;
			if (derived !== undefined && derived.has(name)) continue;

			const v = Signal.untrack(() => Instance.read(from, name));
			if (v === PENDING || v === BLANK || v === POISONED) continue;

			try {
				if (have.has(name)) Instance.write(into, name, v);
				else c[name] = v;
			} catch (e) {}
		}
	}

	const store = _EV.get(src);
	const mine = new Map();
	const sign = l => l.type + '\n' + (l.key ?? l.selector ?? '') + '\n' + (l.id ?? '') + '\n' + String(l.fn ?? l.wrapped._original ?? l.wrapped);

	for (const l of _EV.get(c) ?? []) mine.set(sign(l), (mine.get(sign(l)) || 0) + 1);

	if (store !== undefined) {
		for (const l of store.slice()) {
			const fn = l.fn ?? l.wrapped._original ?? l.wrapped;
			const name = l.id ? (l.scoped ? '##' : '#') + l.id : '';
			const has = mine.get(sign(l)) || 0;

			if (has > 0) {
				mine.set(sign(l), has - 1);
				continue;
			}

			const rest = [...(l.after ? [l.after] : []), ...(l.options ? [l.options] : [])];
			try {
				if (l.key !== undefined) c.on(l.key + (l.id ? ' ##' + l.id : ''), fn);
				else if (l.selector) c.on(l.type + name, l.selector, fn, ...rest);
				else c.on(l.type + name, fn, ...rest);
			} catch (e) {}
		}
	}

	const subs = _EVT_SUBS.get(src);
	if (subs !== undefined) {
		for (const d of [...subs]) {
			const ev = EVENT_OF_DISPOSER.get(d);
			if (ev === undefined) continue;

			try {
				c.on(ev);
			} catch (e) {}
		}
	}

	c.replaceChildren();
	if (deep) {
		const copy = n => {
			if (n.nodeType !== 1) return n.cloneNode(true);
			if (MINTED.has(n)) return cloneElement(n, true);

			const shell = n.cloneNode(false);
			for (const ch of n.childNodes) shell.appendChild(copy(ch));
			return shell;
		};
		for (const ch of src.childNodes) c.appendChild(copy(ch));
	}

	try {
		if (typeof src.value === 'string' && c.value !== src.value) c.value = src.value;
		if (typeof src.checked === 'boolean') c.checked = src.checked;
	} catch (e) {}

	return c;
}

const PLANE_SELVES = new WeakMap();

function hearPlane(host, proto, node) {
	const plane = planeOf(proto);

	if (node !== host) {
		PLANE_SELVES.set(node, host);
	}
	if (plane === NO_PLANE) {
		return;
	}
	for (let i = 0; i < plane.types.length; i++) {
		addListener(node, plane.types[i], PLANE_LISTENER);
	}
}

function unhearPlane(node, proto) {
	const plane = PLANES.get(proto);

	if (plane === undefined) {
		return;
	}
	for (const type of plane.types) {
		removeListener(node, type, PLANE_LISTENER);
	}
}

const PLANE_LISTENER = { handleEvent(e) {
	const host = e.currentTarget ?? kernelTarget, key = '@' + e.type;
	const proto = getPrototypeOf(host), plane = planeOf(proto);
	let el = host;

	if (plane.data === true) {
		const node = kernelHost(host);

		if (Instance.isSignal(node) && Instance.isZombie(node)) return;
		el = PLANE_SELVES.get(node) ?? host;
	}

	seeEvent(e, el);
	const keys = plane.keys, ks = keys === null ? undefined : keys.get(e.type);
	if (ks !== undefined) return runKeys(el, e, proto, ks);
	const own = ownHandler(el, key);
	const list = own !== null ? [own] : handlersOf(proto, key);
	if (list.length !== 0) { atKey(e, key); runHandlers(el, list, key, [e]); }
} };

const TARGET_TRAPS = new WeakSet(), TRAPPED = Symbol.for('Instance.targets');
const TARGET_HANDLER = {
	construct(Native, args, newTarget) {

		if (TARGET_TRAPS.has(newTarget)) {
			const bare = Reflect.construct(Native, args, Native);

			if (_ENGINE.on) {
				try {
					bornTarget(bare, args);
				} catch (e) {
					console.warn('[Instance] a target was not made a node:', e);
				}
			}
			return bare;
		}

		const host = Reflect.construct(Native, args, newTarget);

		try {
			bornTarget(host, args);
		} catch (e) {
			console.warn('[Instance] a target was not made a node:', e);
		}
		return host;
	}
};

function bornTarget(host, args) {
	if (host === null || typeof host !== 'object' || Instance.isSignal(host)) {
		return;
	}

	const proto = getPrototypeOf(host);

	mintTarget(host, proto.constructor);
	hearPlane(host, proto, host);

	if (handlersOf(proto, '@new').length !== 0) {

		if (levelsOf(proto.constructor).length !== 0) NEW_ARGS.set(host, args);
		else fireNew(host, args);
	}
}

const FUNCTION_TEXT = Function.prototype.toString;
function constructible(K) {
	const text = FUNCTION_TEXT.call(K);

	if (!/^class\b/.test(text) && !/\[native code\]/.test(text)) {
		return false;
	}
	try {
		K();
	} catch (e) {
		return !/Illegal constructor/i.test(String(e && e.message));
	}
	return false;
}

function isPlatformTarget(K, ET, NodeProto) {
	const proto = K.prototype;

	if (proto === null || typeof proto !== 'object') return false;
	if (K !== ET && !ET.prototype.isPrototypeOf(proto)) return false;
	if (NodeProto !== null && (proto === NodeProto || NodeProto.isPrototypeOf(proto))) return false;
	if ($ownDesc(proto, Symbol.toStringTag)?.value !== K.name) return false;

	return constructible(K);
}

function trapTargets(G) {
	const ET = G.EventTarget;

	if (typeof ET !== 'function' || typeof Proxy !== 'function' || G[TRAPPED] !== undefined) {
		return 0;
	}

	const NodeProto = typeof G.Node === 'function' ? G.Node.prototype : null;
	const traps = new Map();

	for (const name of getOwnPropertyNames(G)) {
		const d = $ownDesc(G, name);

		if (d === undefined || typeof d.value !== 'function' || d.writable !== true || d.configurable !== true) continue;

		const K = d.value;
		let trap = traps.get(K);

		if (trap === undefined) {
			if (!isPlatformTarget(K, ET, NodeProto)) continue;

			trap = new Proxy(K, TARGET_HANDLER);
			traps.set(K, trap);
			TARGET_TRAPS.add(trap);

			const made = $ownDesc(K.prototype, 'constructor');

			if (made !== undefined && made.value === K && made.writable === true) {
				defineProperty(K.prototype, 'constructor', { value: trap, writable: true, configurable: made.configurable, enumerable: made.enumerable });
			}
		}
		defineProperty(G, name, { value: trap, writable: true, configurable: true, enumerable: d.enumerable });
	}

	defineProperty(G, TRAPPED, { value: traps.size, configurable: true, enumerable: false });
	return traps.size;
}

class Substrate extends Signal {
	constructor(config = {}) {
		if (typeof config === 'string') config = { size: config };
		const size = config.size ?? 'L3';
		if (config.multithreaded || config.wasm || config.__wasmMemory)
			throw new Error('Chimera: multithreaded/wasm arenas are stripped in this unified build');
		const rootNode = Instance.init(size);
		for (const key of Reflect.ownKeys(Substrate.prototype))
			if (key !== 'constructor') defineProperty(rootNode, key, $ownDesc(Substrate.prototype, key));
		console.log(TEXT_SYNC, 'color: #f59e0b;');
		return rootNode;
	}
	static wipe() {}
	get activeNodes() { return _liveNodes; }
	get loadFactor()  { return _liveNodes / (MAX_NODES || 1); }
	get density()     { return _nodePtr / (MAX_NODES || 1); }
	get paused()      { return _isPaused === 1; }
	pause()           { _isPaused = 1; }
	resume()          { _isPaused = 0; flushQueue(); }
	signal(key, value, opts = {}) {
		let depth = 0, raw = value;
		if (raw !== null && typeof raw === 'object' && raw[LAYER] !== void 0) { depth = raw[LAYER]; raw = raw.value; }
		else if (typeof opts.layer === 'number') depth = opts.layer;
		else if (opts.deep) depth = Infinity;
		let trit = opts._trit ?? encode(1, 1, 1, -1, -1);
		if (depth > 0) trit = a_axis(trit, depth === 1 ? -1 : 1);
		return _wire(trit, raw, opts.free | 0);
	}
}

class Collection extends Array {
	first()         { return this.length ? this[0] : null; }
	last()          { return this.length ? this[this.length - 1] : null; }
	each(fn)        { return _each(this, this.slice(), fn); }
	within(sel)     { const c = typeof sel === 'string' ? (doc && doc.querySelector(sel)) : sel; return c ? this.filter(el => c.contains(el)) : Collection.from([]); }
	after(el)       { const i = this.indexOf(el); return i === -1 ? Collection.from([]) : this.slice(i + 1); }
	before(el)      { const i = this.indexOf(el); return i === -1 ? Collection.from([]) : this.slice(0, i); }
	firstChildren() { return this.filter(el => { const p = el.previousElementSibling; return !p || !p[METADATA]; }); }
	lastChildren()  { return this.filter(el => { const n = el.nextElementSibling; return !n || !n[METADATA]; }); }
	orphaned()      { return this.filter(el => !(doc && doc.contains(el))); }
	byDocument()    { return this.slice().sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1); }
}

COLLECTION_STATIC = new Map(
	['all', 'first', 'last', 'each', 'within', 'after', 'before', 'firstChildren', 'lastChildren', 'orphaned', 'byDocument', ..._ARRAY_VERBS.keys()]
		.filter(k => k !== 'find')
		.map(k => [k, k === 'all' ? function () { return Collection.from(this[ELEMENTS] ?? []); }
			: k === 'each' ? function (fn) { return _each(this, Array.from(this[ELEMENTS] ?? []), fn); }
			: function (...a) { return Collection.prototype[k].apply(Collection.from(this[ELEMENTS] ?? []), a); }])
);

function _join(host, work) {
	const r0 = recordOf(host), prev = (r0 && r0.chain) || RESOLVED;
	bindChain(host, prev.then(() => work));
	work.then(undefined, e => { const r = recordOf(host); if (!(r && r.asked)) console.error('[Instance] each: a callback failed, and nothing awaits what it ran on:', e); });
}
function _each(host, list, fn) {
	if (typeof fn !== 'function') throw new TypeError('[Instance] each(fn) takes a function');
	const gone = () => typeof host === 'object' && !Array.isArray(host) && Instance.hasFlag(host, F_RELEASED);
	for (let i = 0; i < list.length; i++) {
		if (gone()) return host;
		const r = fn.call(list[i], list[i], i);
		if (r === false) return host;
		if (r !== null && typeof r === 'object' && typeof r.then === 'function') {
			const work = (async () => {
				if (await r === false) return;
				for (let j = i + 1; j < list.length; j++) { if (gone()) return; if (await fn.call(list[j], list[j], j) === false) return; }
			})();
			if (Array.isArray(host)) work.then(undefined, e => console.error('[Instance] each: a callback failed:', e)); else _join(host, work);
			return host;
		}
	}
	return host;
}

function _valued(el, v, apply, current) {
	if (typeof v === 'function' && !Instance.hasFlag(v, F_HANDLE)) {
		const r = v.call(el, el, 0, current);
		if (r !== null && typeof r === 'object' && typeof r.then === 'function') { _join(el, r.then(x => { if (!Instance.hasFlag(el, F_RELEASED)) apply(x); })); return; }
		apply(r); return;
	}
	apply(v);
}

function _lcAdd(el, key, fn) {
	const s = LC_LISTENERS.getOrInsertComputed(el, () => new Map()).getOrInsertComputed(key, () => new Set());
	s.add(fn);
	const d = $ownDesc(el, key);
	if (!d || !d.value || !d.value.__lcFan) {
		const own = d && typeof d.value === 'function' ? d.value : null;
		const fan = function (...args) {
			const waits = [], host = _momentHost, life = LIFE.has(key);
			const call  = (f, what) => {
				try { const r = f.call(this, ...args); if (r && typeof r.then === 'function') waits.push(r); }
				catch (e) { console.warn('[Instance] ' + key + what + ' error:', e); }
			};
			_momentHost = this;
			try {

				if (life) lifeClass(this, getPrototypeOf(this), key, args, waits, own);
				else if (own) call(own, '()');
				else for (const h of handlersOf(getPrototypeOf(this), key)) call(h, '()');
				const ls = LC_LISTENERS.get(this)?.get(key);
				if (ls) for (const f of [...ls]) {
					if (!life || f.__bare === true) { call(f, ' listener'); continue; }
					if (f.__pk !== undefined && !DSL.holds(this, f.__pk, key === '@removal' ? args[0] : undefined)) continue;
					lifeCall(f, this, key, f.__at ?? key, this, args, undefined, waits, ' listener');
				}
			} finally { _momentHost = host; }
			if (waits.length) return Promise.allSettled(waits).then(rs => {
				for (const r of rs) if (r.status === 'rejected') console.warn('[Instance] ' + key + ' rejected:', r.reason);
			});
		};
		fan.__lcFan = true;
		defineProperty(el, key, { value: fan, configurable: true, writable: true, enumerable: false });
	}
	return () => s.delete(fn);
}

function _normEvent(name) { return String(name).replace(/_/g, '-').replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase(); }

function chainOf(el, prop) {
	let tag = prop, K = _TAG_CLASS.get(tag) ?? CUSTOM_TAGS.get(tag);
	if (K === undefined && prop.length > 7 && prop.endsWith('Element')) { tag = prop.slice(0, -7); K = _TAG_CLASS.get(tag) ?? CUSTOM_TAGS.get(tag); }
	if (K === undefined) return undefined;
	const list = listOf(el), kept = [];
	for (let i = 0; i < list.length; i++) { const c = list[i].children; if (c) for (let j = 0; j < c.length; j++) if (c[j].localName === tag) kept.push(c[j]); }
	if (kept.length === 0) return undefined;
	if (isPlatformList(K)) return Collection.from(kept);
	{
		const c0 = MINTED.get(kept[0]);
		if (c0 !== undefined && c0 !== K) { let same = true; for (let i = 1; i < kept.length; i++) if (MINTED.get(kept[i]) !== c0) { same = false; break; } if (same && !isPlatformList(c0)) K = c0; }
	}
	const h = new K();
	setCollection(h, kept);
	return h;
}
function _ITER_SHIM() { return listOf(this)[Symbol.iterator](); }
let _inDispatch = false;

function _installTree() {
	if (typeof HTMLElement === 'undefined' || _ENGINE.treeBase) return;
	const hp = HTMLElement.prototype, base = getPrototypeOf(hp);
	_ENGINE.hp = hp; _ENGINE.treeBase = base;
	const carrier = $create(base);
	defineProperty(carrier, '__instanceTree', { value: true });

	setPrototypeOf(hp, new Proxy(carrier, {
		get(t, prop, receiver) {
			const v = Reflect.get(t, prop, receiver);
			if (v !== undefined) return v;
			try { var __nt = receiver && receiver.nodeType; } catch (e) { __nt = 0; }
			if (__nt !== 1) return v;
			if (MINTED.has(receiver)) return v;
			if (!_inDispatch) {
				const M = _TAG_CLASS.get(receiver.localName);
				if (M !== undefined) {
					_inDispatch = true;
					try { var mv = Reflect.get(M, prop, receiver); } finally { _inDispatch = false; }
					if (mv !== undefined) return mv;
				}
			}
			if (prop === Symbol.iterator) return _ITER_SHIM;
			if (typeof prop !== 'string') return v;
			const av = _ARRAY_VERBS.get(prop);
			if (av) return av;
			if (prop === 'length') return listOf(receiver).length;
			if (/^-?\d+$/.test(prop)) return listOf(receiver).at(+prop);
			if (prop === 'at') return Instance.prototype.at;
			if (prop === receiver.localName && _NAMESPACES.has(prop)) {
				const nf = _nsFacade(receiver);
				if (nf !== undefined) return nf;
			}
			return chainOf(receiver, prop);
		}
	}));
}
function _uninstallTree() {
	if (_ENGINE.treeBase && _ENGINE.hp) setPrototypeOf(_ENGINE.hp, _ENGINE.treeBase);
	_ENGINE.treeBase = _ENGINE.hp = null;
}
function _engineSwapCtor(nativeProto, MetaCtor) {
	if (!_ENGINE.ctors.has(nativeProto)) _ENGINE.ctors.set(nativeProto, $ownDesc(nativeProto, 'constructor'));
	defineProperty(nativeProto, 'constructor', { value: MetaCtor, configurable: true, enumerable: false, writable: true });
}

function _nsCleanup(el, fn)    { _NS_CLEAN.getOrInsertComputed(el, () => new Set()).add(fn); }
function _nsFire(el, key, ctx) { const fan = el[key]; if (typeof fan === 'function') fan.call(el, ctx); }
function _nsSig(v)             { return new Signal.State(v); }
function _nsRAF(fn)            { return typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : setTimeout(fn, 0); }
function _nsFacade(el) {
	if (_NS_CACHE.has(el)) return _NS_CACHE.get(el);
	const initFn = _NAMESPACES.get(el.localName);
	if (!initFn) return undefined;
	const f = initFn(el);
	_NS_CACHE.set(el, f);
	const tidy = () => {
		const set = _NS_CLEAN.get(el);
		if (set) { set.forEach(fn => { try { fn(); } catch (e) {} }); _NS_CLEAN.delete(el); }
		_NS_CACHE.delete(el);
	};
	tidy.__bare = true;
	_lcAdd(el, '@unmount', tidy);
	return f;
}
BROKER.domain('namespaces', { _NAMESPACES, _nsCleanup, _nsFire, _nsSig, _nsRAF });

function _superSweep(rootNode) {
	const sel = (rootNode && rootNode.querySelectorAll) ? _upgradeSelector() : null;
	if (!sel) return;
	try { var found = rootNode.querySelectorAll(sel); } catch (e) { return; }
	for (const el of found) if (el.localName !== 'template') Instance.upgrade(el);
}
function _upgradeSelector() {
	if (_upgradeSel !== null) return _upgradeSel;
	const tags = [];
	for (const tag of CUSTOM_TAGS.keys())
		if ((_SUPER.on || CORE_TAGS.has(tag)) && /^[a-z][a-z0-9-]*$/.test(tag)) tags.push(tag);
	tags.push('template[app]');
	return (_upgradeSel = tags.join(','));
}

function _cssOf(o, pad = '\t') {
	let out = '';
	for (const k of objKeys(o)) {
		const v = o[k];
		if (v == null || v === false) continue;
		if (typeof v === 'object' && !Array.isArray(v)) {
			out += pad + (k[0] === ':' ? '&' + k : k) + ' {\n' + _cssOf(v, pad + '\t') + pad + '}\n';
			continue;
		}
		const name = k.startsWith('--') ? k : k.replace(/[A-Z]/g, m => '-' + m.toLowerCase()).replace(/^(webkit|moz|ms)-/, '-$1-');
		for (const one of Array.isArray(v) ? v : [v]) out += pad + name + ': ' + one + ';\n';
	}
	return out;
}

function _adoptClaim(selector) {
	if (_UPGRADE) { const n = _UPGRADE; _UPGRADE = null; Instance.setFlag(n, F_CLAIMED); return n; }
	if (!_ADOPT || !selector) return null;
	try { var nodes = _ADOPT.querySelectorAll(selector); } catch (e) { return null; }
	for (const n of nodes) if (!Instance.hasFlag(n, F_CLAIMED)) { Instance.setFlag(n, F_CLAIMED); return n; }
	return null;
}
function _pascal(n) { return String(n).split(/[-_\s]+/).map(w => w ? w[0].toUpperCase() + w.slice(1) : '').join(''); }

function initTemplateApp(el) {
	if (!el.hasAttribute || !el.hasAttribute('app') || Instance.hasFlag(el, F_BOOTED)) return;
	Instance.setFlag(el, F_BOOTED);
	const name = el.getAttribute('app');
	if (!name) return;
	if (!GLOBAL.Div) {
		Instance.clearFlag(el, F_BOOTED);
		Promise.resolve(GLOBAL.InstanceReady).then(() => initTemplateApp(el));
		return;
	}
	const host = doc.createElement('div');
	host.setAttribute('app', name);
	const shadow  = host.attachShadow({ mode: 'open' });
	const frag    = doc.importNode(el.content, true);
	const scripts = [...frag.querySelectorAll('script')];
	scripts.forEach(sc => sc.remove());
	shadow.appendChild(frag);
	el.replaceWith(host);
	const ident = /^[A-Za-z_$][\w$]*$/.test(name) ? name : _pascal(name);
	const prevAdopt = _ADOPT; _ADOPT = shadow;
	let Klass;
	for (const sc of scripts) {
		let code = sc.textContent || '';
		if (Instance.Compiler) code = Instance.Compiler.compile(code).code;
		const fn = new Function('app', 'host', 'shadow', 'Instance',
			'"use strict";\n' + code +
			'\n;return (typeof ' + ident + " !== 'undefined') ? " + ident + ' : undefined;' +
			'\n//# sourceURL=' + ident + '.js');
		const K = fn.call(host, host, host, shadow, Instance);
		if (typeof K === 'function') Klass = K;
	}
	_ADOPT = prevAdopt;
	if (Klass) {
		APPS.set(name, Klass);
		if (Klass.global === true) {
			if (!(name in GLOBAL)) GLOBAL[name] = Klass;
			else console.warn('[Instance] app class name taken — registry-only: ' + name);
		}
	}
}

function _elementBoot() {
	/* THE ENGINE WRITES NO <style> ELEMENT (4 Dec 2026): under a page's style-src nonce a <style> the kernel appends is refused
	 * and logged on every load, and the page's policy cannot be made to know it. <intl>'s default display goes into an adopted
	 * sheet, as a class's own sheet does (C-STYLE); a CSSStyleSheet is CSSOM, which no policy governs. The element is the
	 * fallback where adopted sheets do not exist. Measured on a PHP page with a per-request nonce: the violation was the only
	 * console error the page had. */
	try {
		if (doc.adoptedStyleSheets && typeof CSSStyleSheet === 'function') { const s = new CSSStyleSheet(); s.replaceSync('intl{display:inline}'); doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, s]; }
		else if (doc.head) doc.head.appendChild(Object.assign(doc.createElement('style'), { textContent: 'intl{display:inline}' }));
	} catch (e) {}
	doc.querySelectorAll('router').forEach(el => Instance.upgrade(el));
	doc.querySelectorAll('outlet').forEach(el => Instance.upgrade(el));
	for (const tag of CORE_TAGS) if (tag !== 'router' && tag !== 'outlet') doc.querySelectorAll(tag).forEach(el => Instance.upgrade(el));
	doc.querySelectorAll('template[app]').forEach(initTemplateApp);
}
if (doc) {
	if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', _elementBoot, { once: true });
	else _elementBoot();
}

/* THE CHAIN ENDS IN THE HANDLE'S FALL-THROUGH (C-VALUES): HANDLE_MISS stands where null stood — its target has no
 * prototype, so Object.prototype is still not on a handle's chain, and a miss on a handle reads the handle's value. */
setPrototypeOf(Instance.prototype, HANDLE_MISS);
Signal.prototype['$#£@'] = null;
Signal.activeOwner    = () => _activePtr !== 0 ? _owner[_activePtr] : undefined;
Signal.pauseTracking  = function () { const p = _activePtr; _pausedGens.push(_activeGen); _activePtr = 0; if (p !== 0) _untracking++; return p; };
Signal.resumeTracking = function (p) { const g = _pausedGens.pop(); if (typeof p === 'number' && p > 0 && _untracking !== 0) _untracking--; _activePtr = (typeof p === 'number' && p > 0 && _nodeGen[p] === g && _trits[p] !== 0) ? p : 0; _activeGen = g; };
Signal.compose        = function (name, factory) {
	if (typeof factory !== 'function') throw new TypeError('[Chimera] Signal.compose(name, factory)');
	_composers.set(String(name), new Signal.Store(factory, { depth: 0 }));
	return Signal;
};
Signal.MT = {
	active: false,
	_mintA: () => LUT_A[TRIT_EFFECT + Z],
	_mintC: () => LUT_A[TRIT_COMPUTED + Z],
	_peekTrit: p => _trits[p],
	_pokeTrit: (p, v) => { _trits[p] = v; },
};
Signal.silentSet = (h, v) => { if (!Instance.dead(h)) silentSet(Instance.ptrOf(h), v); };
Signal.track     = h => { if (h != null && !Instance.dead(h)) track(Instance.ptrOf(h)); return h; };
Signal.untracked = h => { if (h != null && !Instance.dead(h)) { const p = Instance.ptrOf(h); _trits[p] = t_axis(_trits[p], 0); } return h; };
Signal.parse     = parse;
Signal.sigil     = sigilOf;
Signal.canonKey  = canonKey;
Signal.SIGILS    = SIGILS;

if (!$ownDesc(Signal.Store.prototype, 'dict'))
	defineProperty(Signal.Store.prototype, 'dict', { get() { return Instance.dictOf(this); }, configurable: true });
if (!Signal.Store.prototype.write)
	Signal.Store.prototype.write = function (k, v) { this._storeSet(k, v); return true; };
if (!Signal.Store.prototype.read) {
	Signal.Store.prototype.read = function (k) {
		const dict = Instance.dictOf(this), ref = dict.get(canonKey(k)) ?? dict.get(k);
		const h    = ref != null ? Signal.deref(ref) : null;
		if (h) {
			try { Signal.track(h); } catch (e) {}
			if (typeof h.get === 'function' && dict.get(canonKey(k)) === ref) {
				const v = this._storeGet(k);
				return v !== undefined ? v : h.get();
			}
		}
		return this._storeGet(k);
	};
}

const CHIMERA_API = {
	Signal, Substrate, reactive, layer,
	REACTIVE_STORE, CHIMERA_LAYER: LAYER,
	SYMBOLS: { DICTIONARY, REACTIVE_STORE, LAYER, DEEP_PROXIES, QUORUM, CASCADE, CALL, PTR, GEN }
};
try { defineProperty(GLOBAL, CHIMERA, { value: () => CHIMERA_API, writable: false, enumerable: false, configurable: true }); } catch (e) {}
GLOBAL.Chimera = CHIMERA_API;
BROKER.provide({ module: 'chimera', value: CHIMERA_API, from: '0.89.c', to: '0.92.z' });

void new Substrate((() => {
	try { return doc?.querySelector('script[arena]')?.getAttribute('arena') || 'L3'; }
	catch (e) { return 'L3'; }
})());

defineProperty(Instance, 'makeChainable', {
	value(promise) {
		return new Proxy(promise, {
			get(target, prop) {
				if (prop in target) { const v = target[prop]; return typeof v === 'function' ? v.bind(target) : v; }
				return (...args) => Instance.makeChainable(target.then(r => {
					if (typeof r[prop] !== 'function') throw new TypeError("Method '" + String(prop) + "' does not exist on the resolved element.");
					return r[prop](...args);
				}));
			}
		});
	}, configurable: true
});

const SLEEP_MAX = 2147483647;

class Sleep extends Promise {
	static get [Symbol.species]() { return Promise; }

	constructor(ms) {
		if (typeof ms === 'function') {
			super(ms);
			return;
		}

		const wait = ms > 0 ? Math.min(ms, SLEEP_MAX) : 0;

		super(resolve => { setTimeout(resolve, wait); });
	}
}

defineProperty(Instance, 'Sleep', { value: Sleep, configurable: true });
if (!('Sleep' in GLOBAL)) defineProperty(GLOBAL, 'Sleep', { value: Sleep, configurable: true, writable: true });

defineProperty(Instance, 'from',       { value(items) { return Collection.from(items ?? []); }, configurable: true });
defineProperty(Instance, 'Collection', { value: Collection, configurable: true });

if (doc) {
	const $sel  = sel => typeof sel === 'string' ? doc.querySelector(sel) : sel;
	const $$sel = sel => Collection.from(typeof sel === 'string' ? doc.querySelectorAll(sel) : (sel ?? []));
	if (!('this' in GLOBAL)) defineProperty(GLOBAL, 'this', { get() { return GLOBAL; }, configurable: true });
	if (!('$' in GLOBAL))  defineProperty(GLOBAL, '$',  { value: $sel,  configurable: true, writable: true });
	if (!('$$' in GLOBAL)) defineProperty(GLOBAL, '$$', { value: $$sel, configurable: true, writable: true });
}

new Instance(GLOBAL);
if (doc) Instance.start();

const INSTANCE_TYPES = new Set(['text/instance', 'application/instance', 'instance', 'text/is', '.is', 'data:text/javascript,']);
function isInstanceScript(script) {
	if (script.hasAttribute('bypass') || script.hasAttribute('data-bypass')) return false;
	const t = (script.getAttribute('type') || '').toLowerCase();
	return INSTANCE_TYPES.has(t) || /\.is(\?|$)/.test(script.getAttribute('src') || '');
}
async function fetchText(url) {
	const response = await fetch(url);
	if (!response.ok) throw new Error('fetch ' + url + ' → ' + response.status);
	return response.text();
}
async function bootScript(script) {
	if (Instance.hasFlag(script, F_BOOTED)) return;
	Instance.setFlag(script, F_BOOTED);
	if (script.hasAttribute('module')) return;
	try {
		const s = script.src;
		const source = (s === 'data:text/javascript,' || !s) ? script.textContent : await fetchText(s);
		if (source && source.trim()) run(source, { async: script.hasAttribute('sandbox') });
	} catch (error) {
		(console.error || console.log)('[Instance] script failed:', (error && error.message) || error);
	}
}
async function bootstrap() {
	if (!doc) return;
	for (const script of [...doc.scripts].filter(isInstanceScript)) await bootScript(script);
}
if (doc) {
	if (doc.readyState === 'loading' || doc.readyState === 'interactive')
		doc.addEventListener('DOMContentLoaded', bootstrap, { once: true });
	else bootstrap();
}

const fanFailed = (host, names, error) => { const r = recordFor(host, null); if (r) (r.failed ??= []).push({ names, error }); };
const ROWS = new Map();
function rowOf(kind) {
	if (typeof kind !== 'string') return kind;
	return ROWS.getOrInsertComputed(kind, () => {
		if (kind[0] === '{') return Object.freeze(JSON.parse(kind));

		const words = kind.split(' ').filter(Boolean), base = words.find(w => DESCRIPTORS[w]);
		if (!base && !words.every(w => w === 'untracked' || TIERS.includes(w))) throw new TypeError('Superset.describe: unknown descriptor ' + kind);
		const row = Object.assign({}, base ? DESCRIPTORS[base] : BARE_ROW);
		for (const w of words) {
			if (w === 'untracked') row.t = 0;
			else if (TIERS.includes(w)) {
				if (row.tier !== undefined) throw new TypeError('Superset.describe: one tier word on a member, not `' + kind + '`');
				row.tier = TIERS.indexOf(w);
			}
		}
		return Object.freeze(row);
	});
}

class Superset {
	static describe(host, rows) { for (const k in rows) describeHost(host, rows[k], rowOf(k)); return host; }
	static redescribe(target, rows) {
		const roles = ROLES.get(target);
		const kept  = METHOD_ROWS.getOrInsertComputed(target, () => new Map());
		for (const k in rows) {
			const row = rowOf(k);
			for (const n of rows[k]) {
				kept.set(n, { kind: k, row });
				const declared = roles !== undefined ? roles.get(n) : undefined;
				if (declared !== undefined && declared.role === 'computed') { roles.set(n, Object.freeze({ ...declared, row })); continue; }
				const d = $ownDesc(target, n);
				if (!d || !d.configurable) continue;
				const nextDesc = { enumerable: row.e != null ? row.e : false, configurable: row.c != null ? row.c : true };
				if ('value' in d) { nextDesc.value = d.value; nextDesc.writable = row.w != null ? row.w : true; }
				else { nextDesc.get = d.get; nextDesc.set = d.set; }
				try { defineProperty(target, n, nextDesc); } catch (e) {}
			}
		}
		return target;
	}
	/* THE LAST STATIC BLOCK (C-DEFINITION): the compiler ends every class that extends an element class with
	 * `static { ø.declare(this); }`, after the class face's own block, so the class is registered — tag, node,
	 * statics, the markup already on the page — the moment its statement ends. ø.level (below) is the C-LANEAWAIT
	 * mark and stays where it was, before the statics; it registers the tag and the node early and leaves the rest
	 * to this call. */
	static declare(Klass) { return Instance.declare(Klass); }
	static level(Klass) {
		if (typeof Klass === 'function' && Klass.prototype) {
			Instance.setFlag(Klass.prototype, F_LEVEL);

			const chain = [];
			for (let p = Klass.prototype; p !== null && typeof p === 'object' && p !== Object.prototype && p !== Instance.prototype; p = getPrototypeOf(p)) chain.push(p);
			lockCheck(chain);
		}
		return Klass;
	}
	static override(target, names) {
		if (target === null || typeof target !== 'object' || !Array.isArray(names)) return target;
		const K = target.constructor, cls = (K && K.name) || '(anonymous)';
		const set = OVERRIDES.getOrInsertComputed(target, () => new Set());

		const each = names.flatMap(n => (typeof n === 'string' ? DSL.keys(n) : null) ?? [n]);
		for (const n of each) {
			const label = String(typeof n === 'symbol' ? `[${String(n)}]` : n);

			const twin = n === '@void' ? '@cleanup' : n === '@cleanup' ? '@void' : null;
			let found = null;
			for (let p = getPrototypeOf(target); p && p !== Object.prototype && p !== Instance.prototype; p = getPrototypeOf(p)) {
				spreadKeys(p);
				let as = n, d = $ownDesc(p, n);
				if (!d && twin !== null && (d = $ownDesc(p, twin))) as = twin;
				if (!d) continue;
				if (found === null) found = p;
				const { kind, row } = memberRow(p, as, d);
				if (!row.w && !row.c && !row.s) {
					const at = (p.constructor && p.constructor.name) || 'a class above';
					throw new InstanceError(`class ${cls}: \`@override ${label}\` — '${label}' is ${kind || 'locked'} in ${at}: one for the hierarchy, so a subclass may not replace it.`);
				}
			}
			if (found === null && typeof n === 'string' && n[0] === '@' && n.length > 1 && DSL.key(n) === null && routeBase(n) !== null) { set.add(n); continue; }
			if (found === null && typeof n === 'string' && n[0] === '@')
				throw new InstanceError(`class ${cls}: \`@override ${label}\` overrides nothing: no class above it has a ${label} handler.`);
			if (found === null && $ownDesc(target, n) && typeof $ownDesc(target, n).value === 'function')
				throw new InstanceError(`class ${cls}: \`@override ${label}\` overrides nothing: no class above it declares '${label}'.`);
			set.add(n);
			if (found === null) {
				FIELD_OVERRIDES.getOrInsertComputed(target, () => new Set()).add(n);
				continue;
			}
			const own = $ownDesc(target, n);
			if (own && typeof own.value === 'function' && roleOf(target, n) === undefined) {
				for (let p = found; p && p !== Object.prototype; p = getPrototypeOf(p)) {
					const r = roleOf(p, n);
					if (r === undefined) continue;
					ROLES.getOrInsertComputed(target, () => new Map()).set(n, Object.freeze({ role: r.role, volatile: r.volatile }));
					break;
				}
			}
		}
		return target;
	}
	static roles(target, rows) {
		if (target === null || (typeof target !== 'object' && typeof target !== 'function')) return target;

		if (typeof target === 'object' && typeof GLOBAL.EventTarget === 'function' && GLOBAL.EventTarget.prototype.isPrototypeOf(target) && planeKind(target) === 'data') {
			const K = target.constructor, name = Object.keys(rows)[0];

			throw new InstanceError(
				`class ${(typeof K === 'function' && K.name) || '(anonymous)'}: '${name}' is declared ${String(rows[name]).includes('computed') ? 'passive' : 'active'}, ` +
				`and a role is not built for a class whose objects never enter the document: nothing would arm it.`
			);
		}
		const t = ROLES.getOrInsertComputed(target, () => new Map());
		for (const name in rows) {
			const words = String(rows[name]).split(' '), role = words.find(w => w === 'effect' || w === 'computed');
			if (role) t.set(name, Object.freeze({ role, volatile: words.includes('volatile') }));
		}
		return target;
	}
	static define(host, kind, name, v) {
		nativeField(host, Array.isArray(name) ? name : [name], 'a descriptor');
		if (Array.isArray(name)) { describeHost(host, name, rowOf(kind)); return host; }
		describeHost(host, [name], rowOf(kind));
		host[name] = arguments.length > 3 ? v : BLANK;
		return v;
	}
	static pending(host, ...names) {
		const fans = Array.isArray(names[names.length - 1]) ? names.pop() : null;
		nativeField(host, names, 'a lane');
		if (_seeding !== null) _seeding.push(...names);
		for (const n of names) host[n] = PENDING;
		if (fans) { nativeField(host, fans, 'a fan'); seedBlank(host, fans); }
		return host;
	}

	static signature(fn, where, params, returns) {
		if (typeof fn !== 'function') throw new InstanceError('Superset.signature: the first argument is the function.');
		if (where === undefined) return SIGNATURES.get(fn);
		const list = [];
		for (const key of Object.keys(params || {})) {
			const rest = key.startsWith('...'), name = rest ? key.slice(3) : key;
			list.push([name, tokensOf(params[key], `${where}(${key})`), rest]);
		}
		SIGNATURES.set(fn, { where, params: list, returns: returns === undefined ? undefined : tokensOf(returns, `${where} returns`) });
		return fn;
	}
	static param(fn, args) {
		const sig = SIGNATURES.get(fn);
		if (sig === undefined) return;
		for (let i = 0; i < sig.params.length; i++) {
			const [name, want, rest] = sig.params[i];
			if (!Object.hasOwn(args, name)) continue;
			const v = args[name];
			if (rest) {
				if (!Array.isArray(v)) continue;
				for (let j = 0; j < v.length; j++) if (!typeOkAny(v[j], want)) throw new TypeError(`${sig.where}(...${name}) expects ${tokenWords(want)}, got ${valueKind(v[j])} at ${j}`);
			} else if (!typeOkAny(v, want)) throw new TypeError(`${sig.where}(${name}) expects ${tokenWords(want)}, got ${valueKind(v)}`);
		}
	}
	static return(fn, v) {
		const sig = SIGNATURES.get(fn);
		if (sig !== undefined && sig.returns !== undefined && !typeOkAny(v, sig.returns)) throw new TypeError(`${sig.where} returns ${tokenWords(sig.returns)}, got ${valueKind(v)}`);
		return v;
	}
	static implement(C, I) {
		if (typeof C !== 'function') throw new InstanceError('Superset.implement: the first argument is the class.');
		let add;
		if (typeof I === 'function') add = ifaceSnapshot(I);
		else if (I && typeof I === 'object') { add = { inst: {}, stat: {} }; for (const k of Object.keys(I)) add.inst[k] = tokensOf(I[k], `class ${C.name || '(anonymous)'} — ${k}`); }
		else throw new InstanceError('Superset.implement: the contract is an interface class or an object of type tokens.');
		const own = IFACES.get(C);
		IFACES.set(C, own ? { inst: Object.assign(own.inst, add.inst), stat: Object.assign(own.stat, add.stat) } : add);
		CONTRACT_GEN++;
		return C;
	}
	static mixin(C, P) {
		const chain = [];
		for (let p = P; p && p !== Function.prototype && p.prototype; p = getPrototypeOf(p)) chain.unshift(p);
		for (const link of chain) for (const k of Reflect.ownKeys(link.prototype)) {
			if (k === 'constructor' || hasOwn(C.prototype, k)) continue;
			defineProperty(C.prototype, k, $ownDesc(link.prototype, k));
		}
		return C;
	}
	static lane(host, name, policy, rest) { return laneRun(host, name, policy, rest); }
	static memo(host, lane, p, ok, bad) {
		const q = MEMO.getOrInsertComputed(host, () => new Map()).getOrInsertComputed(lane, () => ({ next: 0, count: 0, slots: [] }));
		const i = q.count++;
		const land = write => {
			q.slots[i] = write;
			while (q.slots[q.next]) { const w = q.slots[q.next]; q.slots[q.next] = null; q.next++; w(); }
		};
		Promise.resolve(p).then(v => land(() => ok(v)), e => land(() => bad(e)));
		return p;
	}
	static fan(host, name, p, mode, land) {
		if (typeof mode === 'function') { land = mode; mode = undefined; }
		const names = Array.isArray(name) ? name : [name];
		nativeField(host, names, 'a fan');
		seedBlank(host, names);
		const words = String(mode || ''), soft = /\btry\b/.test(words);
		const route = /\bindexed\b/.test(words) ? 'indexed' : /\bdelay\b/.test(words) ? 'delay' : '';
		const ok    = land || (v => { host[name] = v; });
		const bad   = soft ? () => { ok(undefined); } : e => { for (const n of names) host[n] = POISONED; fanFailed(host, names, e); };
		const pr    = route === 'indexed' ? Superset.memo(host, 'async', p, ok, bad)
		            : route === 'delay'   ? Superset.waterfall(host, 'async layer', p, ok, bad)
		            : Promise.resolve(p).then(ok, bad);
		return Superset.inflight(host, pr);
	}
	static inflight(host, p) {
		if (!p || typeof p.then !== 'function') return p;
		const r = recordFor(host, null);
		if (!r) return p;
		const set = (r.inflight ??= new Set());
		set.add(p);
		const done = () => set.delete(p);
		p.then(done, done);
		return p;
	}
	static landed(host, soft) {
		const r0 = recordOf(host), set = r0 && r0.inflight;
		return Promise.allSettled(set ? [...set] : []).then(() => {
			const r = recordOf(host), failed = r && r.failed;
			if (!failed || !failed.length) return undefined;
			r.failed = null;
			if (!soft) throw failed[0].error;
			return undefined;
		});
	}
	static resumable(host, names) {
		const p = RESUME_NEXT, k = host.constructor;
		if (p && !p.claimed && k === p.klass) { RESUME_SNAP.set(host, p.snapshot); p.claimed = true; }
		const s = RESUME_NAMES.getOrInsertComputed(k, () => new Set());
		for (const n of names) s.add(n);
		return host;
	}
	static resumes(host, names) {
		const s = RESUME_SNAP.get(host);
		if (!s) return false;
		const own = n => hasOwn(s, n);
		return Array.isArray(names) ? names.every(own) : own(names);
	}
	static resumed(host, name) { return RESUME_SNAP.get(host)[name]; }
	static waterfall(host, lane, thunk, ok, bad) {
		const lanes = WFALL.getOrInsertComputed(host, () => new Map());
		const prev  = lanes.get(lane) || RESOLVED;
		const next  = prev.then(() => thunk()).then(ok, bad);
		lanes.set(lane, next.then(() => {}, () => {}));
		return next;
	}
	static batch(host, ...members) {
		return Promise.all(members.map(([name, p, words = '']) => {
			const soft = /\btry\b/.test(words), indexed = /\bindexed\b/.test(words), pr = Promise.resolve(p);
			const ok = v => { host[name] = v; }, bad = soft ? () => { host[name] = undefined; } : () => {};
			if (indexed) Superset.memo(host, 'batch', pr, ok, bad); else pr.then(ok, bad);
			return pr.then(v => v, e => { if (!soft) throw e; });
		}));
	}
	static *drain(srcIter, into = []) {
		const it   = srcIter[Symbol.asyncIterator] ? srcIter[Symbol.asyncIterator]() : srcIter[Symbol.iterator]();
		const take = typeof into === 'function' ? into : Array.isArray(into) ? v => { into.push(v); } : v => { into[v[0]] = v[1]; };
		let r;
		while (!(r = yield it.next()).done) take(r.value);
		return into;
	}
	static soft(fn) {
		try {
			const r = fn();
			return (r && typeof r.then === 'function') ? r.then(v => v, () => undefined) : r;
		} catch (e) { return undefined; }
	}
	static untrack(fn) { return Signal.untrack(fn); }
	static emit(host, v) {
		const q = emitQueue(host);
		if (q.waiters.length) q.waiters.shift()({ value: v, done: false });
		else q.buf.push(v);
		return v;
	}
	static cell(host, key, tier) {
		if (typeof key !== 'symbol') return undefined;
		return PRIVATE_CELLS.getOrInsertComputed(host, () => new Map()).getOrInsertComputed(key, () => {
			const T = tier != null ? sigilOf(tier) : null;
			let h;
			try { h = T ? new Signal({ value: undefined, options: { cursor: T.cursor, affect: T.affect } }) : new Signal(undefined); }
			catch (e) { h = new Signal(undefined); }
			return Instance.own(host, h);
		});
	}
	static delete(o, k, strict, optional) {
		if (optional) { if (o == null) return true; k = k(); }
		if (o == null) throw new TypeError('Cannot convert undefined or null to object');
		const obj = Object(o), key = toPropertyKey(k);
		if (typeof obj === 'function' && isSeeded(obj, key)) tdz(key, obj);
		if (!Reflect.deleteProperty(obj, key)) {
			if (strict) throw new TypeError("Cannot delete property '" + String(key) + "' of " + _ots.call(obj));
			return false;
		}
		forgetField(obj, key);
		return true;
	}
	static reflectDelete(o, k) {
		if (o === null || (typeof o !== 'object' && typeof o !== 'function'))
			throw new TypeError('Reflect.deleteProperty called on non-object');
		const key = toPropertyKey(k);
		if (typeof o === 'function' && isSeeded(o, key)) tdz(key, o);
		const ok = Reflect.deleteProperty(o, key);
		if (ok) forgetField(o, key);
		return ok;
	}
	static del(o, k, opt) { return Superset.delete(o, opt ? () => k : k, false, !!opt); }
}

for (const kind of objKeys(DESCRIPTORS)) {
	defineProperty(Superset, kind, {
		configurable: true, writable: true,
		value: { [kind](host, name, v) { return arguments.length > 2 ? Superset.define(host, kind, name, v) : Superset.define(host, kind, name); } }[kind]
	});
}

{
	const d = $ownDesc(GLOBAL, 'Superset'), prior = d && d.value;
	if (typeof prior === 'function' && typeof prior.compile === 'function') setPrototypeOf(prior, Superset);
	else defineProperty(GLOBAL, 'Superset', { value: Superset, writable: true, configurable: true, enumerable: false });
}
if (!$ownDesc(GLOBAL, 'InstanceError'))
	defineProperty(GLOBAL, 'InstanceError', { value: InstanceError, writable: true, configurable: true, enumerable: false });
if (!$ownDesc(GLOBAL, 'ø'))
	defineProperty(GLOBAL, 'ø', { get: () => GLOBAL.Superset, configurable: true, enumerable: false });

function compile(source) {
	const C = Instance.Compiler;
	if (!C) throw new Error('[Instance] InstanceCompiler is not loaded — cannot compile .is source');
	const { code, diagnostics } = C.compile(source);
	if (diagnostics) for (const d of diagnostics) if (d && d.level === 'warn') Instance.debug('[Instance]', d.message);
	return code;
}

function run(source, { compiled = false, async = true } = {}) {
	const js   = compiled ? source : compile(source);
	const body = async ? '(async()=>{\n' + js + '\n})()' : js;
	return (0, eval)(body);
}

defineProperties(Instance, {
	version:     { value: VERSION, enumerable: true },
	elements:    { value: REGISTRY, enumerable: false },
	parseKey:    { value: DSL.key, enumerable: false },
	routeCount:  { value: ROUTE_COUNT, enumerable: false },
	LifecycleEvent: { value: LifecycleEvent, enumerable: false },
	Compiler: {
		get() {
			if (_lateCompiler !== undefined) return _lateCompiler;
			let v = BROKER.provides('compiler') ?? GLOBAL[Symbol.for('Instance.Compiler')];
			if (typeof v === 'function' && typeof v.compile !== 'function') {
				try { v = v(GLOBAL); } catch (e) { v = undefined; }
			}
			return (_lateCompiler = v);
		}
	},
	Superset:    { get() { return Instance.Compiler; } },
	DESCRIPTORS: { value: DESCRIPTORS },
	Chimera:     { get() { return CHIMERA_API; } },
	Signal:      { value: Signal },
	Substrate:   { value: Substrate },
	layer:       { value: layer },
	pace:        { value: pace },
	Interface:   { value: Interface },
	DSL:         { value: DSL },
	JSDOM:       { value: JSDOM },
	Lexeme:      { value: Lexeme },
	PENDING:     { value: PENDING, enumerable: true },
	POISONED:    { value: POISONED, enumerable: true },
	BLANK:       { value: BLANK, enumerable: true },
	compile:     { value: compile },
	run:         { value: run },
	UUID: {
		value: key => {
			if (typeof key !== 'string' || !key) throw new Error('Instance.UUID expects a non-empty key');
			return Symbol.for(key);
		}
	}
});

BROKER.domain('platformkit', { CORE_TAGS, MINTED, Signal, _I18N, _RT, _httpGET: (url, opts) => _http('GET', url, undefined, opts), _looksLikeURL, _nsFire, createElement, Instance });
BROKER.register(Instance.version || VERSION, Instance);
Reflect.defineProperty(GLOBAL, 'Instance', { value: Instance, configurable: true });
try { if (GLOBAL.jQuery && GLOBAL.jQuery.fn) Instance.mergeJQuery(GLOBAL.jQuery); } catch (e) {}
try { Instance.initEvents(GLOBAL); } catch (e) {}
try { trapTargets(GLOBAL); } catch (e) { console.warn('[Instance] the platform\'s constructors were left as they are:', e); }

if (_nativeFetch !== null) { try { defineProperty(netFetch, 'name', { value: 'fetch', configurable: true }); Reflect.defineProperty(GLOBAL, 'fetch', { value: netFetch, writable: true, configurable: true, enumerable: false }); } catch (e) {} }

if (typeof GLOBAL.XMLHttpRequest === 'function') {
	try {
		const XP = GLOBAL.XMLHttpRequest.prototype, d = $ownDesc(XP, 'send');
		if (d !== undefined && typeof d.value === 'function' && d.writable === true && d.configurable === true) {
			const send0 = d.value;
			const send = function send(body) {
				const r = reqRecord();
				if (r !== null) {
					const sig = r.ctl.signal, stop = () => { try { this.abort(); } catch (e) {} };
					sig.addEventListener('abort', stop, { once: true });
					this.addEventListener('loadend', () => sig.removeEventListener('abort', stop), { once: true });
				}
				return send0.call(this, body);
			};
			defineProperty(XP, 'send', { value: send, writable: true, configurable: true, enumerable: d.enumerable });
		}
	} catch (e) {}
}
if (typeof define === 'function' && define.amd) define([], () => Instance);
if (typeof module === 'object' && typeof module.exports === 'object') module.exports = Instance;

GLOBAL.InstanceReady = BROKER.ready().then(function (Inst) {
	if (!doc) return Inst;
	return new Inst(GLOBAL).then(
		function ()  { return Inst; }, function (e) { console.error('[Instance bundle] boot failed:', e); return Inst; }
	);
});
})();
