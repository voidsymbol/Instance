/* THE DOCS PAGE IS WRITTEN IN INSTANCE. Everything that moves on this page is an element class below, compiled by the
 * engine the page loads at its top (<script src="Instance-0.92.h.js" sandbox ⚡⚡>): the sidebar and its scrollbar, the
 * comparison tabs, the run boxes under the examples, and the hero's simulation. Super mode (⚡⚡) mints the markup:
 * <contents>, <scrollbar> and <versus> are written in the page's HTML and become their classes as the page parses. The
 * prose, the tables and the examples stay HTML; the highlighter and the suite mode stay plain scripts (nothing in them
 * is reactive). One source serves both languages: the strings are in T, chosen by the page's lang. */

const LANG = { de: 'de', tr: 'tr' }[document.documentElement.lang] || 'en';
const T = {
	en: { run: 'Run →', again: 'Run again →', reset: 'Reset', close: 'Close', running: 'running…', yours: 'your version',
	      ok: '✓ prints what the page says', bad: '✗ differs from the page', hint: 'The code above is yours to edit now: change it, and run it again.',
	      before: 'Before it, its set-up from earlier on the page', after: 'After it, the lines that print what it says',
	      line: ' line', lines: ' lines', result: 'Result', printed: 'Printed', nothing: '(nothing)', says: 'the page says: ',
	      slow: 'it did not finish in 10 s', noengine: 'the engine did not load — this copy of the page names files the site no longer has; reload the page' },
	de: { run: 'Ausführen →', again: 'Nochmal ausführen →', reset: 'Zurücksetzen', close: 'Schließen', running: 'läuft…', yours: 'deine Fassung',
	      ok: '✓ gibt aus, was die Seite sagt', bad: '✗ weicht von der Seite ab', hint: 'Der Code oben gehört jetzt dir: ändere ihn, und führe ihn noch einmal aus.',
	      before: 'Davor: sein Aufbau von weiter oben auf der Seite', after: 'Danach: die Zeilen, die ausgeben, was es sagt',
	      line: ' Zeile', lines: ' Zeilen', result: 'Ergebnis', printed: 'Ausgabe', nothing: '(nichts)', says: 'die Seite sagt: ',
	      slow: 'nach 10 s nicht fertig', noengine: 'die Engine hat nicht geladen — diese Kopie der Seite nennt Dateien, die die Site nicht mehr hat; lade die Seite neu' },
	tr: { run: 'Çalıştır →', again: 'Yeniden çalıştır →', reset: 'Sıfırla', close: 'Kapat', running: 'çalışıyor…', yours: 'senin sürümün',
	      ok: '✓ sayfanın söylediğini yazdırıyor', bad: '✗ sayfadan farklı', hint: 'Yukarıdaki kod artık senin: değiştir ve yeniden çalıştır.',
	      before: 'Öncesinde, sayfanın yukarısındaki kurulumu', after: 'Sonrasında, söylediğini yazdıran satırlar',
	      line: ' satır', lines: ' satır', result: 'Sonuç', printed: 'Yazdırılan', nothing: '(hiçbir şey)', says: 'sayfa diyor ki: ',
	      slow: '10 s içinde bitmedi', noengine: 'motor yüklenmedi — sayfanın bu kopyası sitede artık olmayan dosyaları adlandırıyor; sayfayı yeniden yükle' },
}[LANG];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* 1. THE SCROLLBAR. <scrollbar vertical [horizontal] [controls="selector"]> wraps what it scrolls: the content does not
 * scroll, it is MOVED by a transform, which the stylesheet animates, so a wheel notch glides. Ported from the owner's
 * own panel code (motion.js, 7 Nov): the track is a 10px strip at the wrapper's edge, the thumb a 1px sliver that widens
 * to the track on hover or while dragged, a tenth of the track long and never under 24px, hidden when nothing
 * overflows. Here the offset is state (x, y ≤ 0) and the overflow is state too, kept by a ResizeObserver; one effect,
 * place$, moves the content and the thumbs whenever either changes. The wheel, the thumb's drag and a touch pan are
 * keys of the element. The pointer's distance is divided by the scale on screen, so a scaled panel still tracks. */
class Scrollbar extends Instance {
	x = 0; y = 0;              // the content's offset, ≤ 0, in its own pixels
	overX = 0; overY = 0;      // how far the content exceeds the wrapper, per axis
	ready = false;             // the tracks are made (at the mount); the effect waits for it
	#target = null;
	#bars = {};
	#drag = null;

	['@mount']() {
		const sel = this.getAttribute('controls');
		this.#target = sel ? (this.querySelector(sel) || document.querySelector(sel)) : [...this.children].find(c => !c.classList.contains('track'));
		if (!this.#target) return;
		this.style.position = 'relative'; this.style.touchAction = 'none';
		const horizontal = this.hasAttribute('horizontal'), vertical = this.hasAttribute('vertical') || !horizontal;
		const make = (dir) => {
			const track = document.createElement('div'), thumb = document.createElement('span');
			track.className = 'track'; track.setAttribute(dir, ''); thumb.setAttribute('thumb', '');
			track.append(thumb); this.prepend(track);
			return { dir, track, thumb };
		};
		if (vertical) this.#bars.vertical = make('vertical');
		if (horizontal) this.#bars.horizontal = make('horizontal');
		try { const ro = new ResizeObserver(() => this.refresh()); ro.observe(this.#target); ro.observe(this); } catch (e) {}
		this.refresh();
		this.ready = true;
	}

	/* the one effect: the content where x and y say, each thumb where the offset's share of the overflow says */
	place$() {
		const { x, y, overX, overY, ready } = this;   // read first: an effect subscribes to what it reads, even on a run that then returns
		const t = this.#target; if (!ready || !t) return;
		t.style.transform = 'translate(' + x + 'px, ' + y + 'px)';
		for (const bar of Object.values(this.#bars)) {
			const v = bar.dir === 'vertical', over = v ? overY : overX, pos = v ? -y : -x;
			const trackSize = v ? bar.track.clientHeight : bar.track.clientWidth;
			const thumbSize = Math.max(24, Math.round(trackSize * 0.10));
			const offset = over ? Math.round(pos / over * (trackSize - thumbSize)) : 0;
			if (v) { bar.thumb.style.height = thumbSize + 'px'; bar.thumb.style.top = offset + 'px'; }
			else { bar.thumb.style.width = thumbSize + 'px'; bar.thumb.style.left = offset + 'px'; }
			bar.track.style.display = over > 0 ? 'block' : 'none';
		}
	}

	refresh() {
		const t = this.#target; if (!t) return;
		this.overY = this.#bars.vertical ? Math.max(0, t.offsetHeight - this.clientHeight) : 0;
		this.overX = this.#bars.horizontal ? Math.max(0, t.offsetWidth - this.clientWidth) : 0;
		this.scrollTo(this.x, this.y);
	}
	scrollTo(x, y) {
		if (this.#bars.horizontal && x != null) this.x = clamp(x, -this.overX, 0);
		if (this.#bars.vertical && y != null) this.y = clamp(y, -this.overY, 0);
	}
	scrollBy(dx, dy) { this.scrollTo(this.x - (dx || 0), this.y - (dy || 0)); }
	#scale(el) { const r = el.getBoundingClientRect(); return { x: el.offsetWidth ? r.width / el.offsetWidth : 1, y: el.offsetHeight ? r.height / el.offsetHeight : 1 }; }
	instant(on) { if (this.#target) this.#target.style.transition = on ? 'none' : ''; }

	/* the wheel: a notch moves the content; shift turns a vertical notch horizontal where there is a horizontal bar */
	['@wheel'](e) {
		const bars = this.#bars, unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? this.clientHeight : 1;
		let dx = e.deltaX * unit, dy = e.deltaY * unit;
		if (e.shiftKey && !dx && bars.horizontal) { dx = dy; dy = 0; }
		if (!bars.vertical) { dx = dx || dy; dy = 0; }
		const scrolls = (dy && bars.vertical && this.overY) || (dx && bars.horizontal && this.overX);
		if (scrolls) { e.preventDefault(); this.scrollBy(dx, dy); }
	}
	/* the thumb: hover widens it; a drag moves the content by the track's proportion, the transition off while the pointer is down */
	/* over and out, not enter and leave: a key is delegated, and enter and leave do not bubble to the element */
	['@pointerover [thumb]'](e, thumb) { thumb.classList.add('active'); }
	['@pointerout [thumb]'](e, thumb) { if (!this.#drag) thumb.classList.remove('active'); }
	['@pointerdown [thumb]'](e, thumb) {
		if (e.button !== 0 && e.pointerType === 'mouse') return;
		e.preventDefault(); e.stopPropagation();
		const bar = Object.values(this.#bars).find(b => b.thumb === thumb), v = bar.dir === 'vertical';
		thumb.setPointerCapture(e.pointerId);
		thumb.classList.add('active'); thumb.style.cursor = 'grabbing'; this.instant(true);
		const start = v ? e.clientY : e.clientX, startPos = v ? this.y : this.x;
		const scale = v ? this.#scale(bar.track).y : this.#scale(bar.track).x, over = v ? this.overY : this.overX;
		const trackSize = v ? bar.track.clientHeight : bar.track.clientWidth, thumbSize = v ? thumb.offsetHeight : thumb.offsetWidth;
		const spread = Math.max(1, trackSize - thumbSize);
		this.#drag = { id: e.pointerId, thumb, move: (ev) => {
			const d = ((v ? ev.clientY : ev.clientX) - start) / scale, p = clamp(startPos - d / spread * over, -over, 0);
			if (v) this.scrollTo(null, p); else this.scrollTo(p, null);
		} };
	}
	['@pointermove [thumb]'](e) { if (this.#drag && e.pointerId === this.#drag.id) this.#drag.move(e); }
	['@pointerup [thumb]'](e, thumb) { this.#dragEnd(e, thumb); }
	['@pointercancel [thumb]'](e, thumb) { this.#dragEnd(e, thumb); }
	#dragEnd(e, thumb) {
		if (!this.#drag) return;
		this.#drag = null; thumb.classList.remove('active'); thumb.style.cursor = ''; this.instant(false);
		try { thumb.releasePointerCapture(e.pointerId); } catch (x) {}
	}
	/* touch and pen: a pan on the content moves it as a finger would; a mouse never does (it selects and drags) */
	['@pointerdown'](e) {
		if (e.pointerType === 'mouse' || e.defaultPrevented || e.target.closest('.track')) return;
		const id = e.pointerId, s = this.#scale(this);
		let lastX = e.clientX, lastY = e.clientY, moved = false;
		const move = (ev) => {
			if (ev.pointerId !== id) return;
			const dx = ev.clientX - lastX, dy = ev.clientY - lastY; lastX = ev.clientX; lastY = ev.clientY;
			if (!moved && Math.abs(dx) + Math.abs(dy) < 3) return;
			if (!moved) { moved = true; this.instant(true); try { this.setPointerCapture(id); } catch (x) {} }
			this.scrollBy(-dx / s.x, -dy / s.y);
		};
		const up = (ev) => {
			if (ev.pointerId !== id) return;
			this.removeEventListener('pointermove', move); this.removeEventListener('pointerup', up); this.removeEventListener('pointercancel', up);
			if (moved) { this.instant(false); try { this.releasePointerCapture(id); } catch (x) {} }
		};
		this.addEventListener('pointermove', move); this.addEventListener('pointerup', up); this.addEventListener('pointercancel', up);
	}
}

/* 2. THE CONTENTS. <contents id="side"> is the sidebar: its links, the one whose section is in view marked, and on a
 * narrow screen a modal, opened from the bar, closed by a choice, the cross or Escape. Two pieces of state — `current`,
 * the id of the heading in view, written by an IntersectionObserver, and `open` — and two effects that show them. */
class Contents extends Instance {
	current = '';
	open = false;
	#links = new Map();
	#seen = new Set();

	['@mount']() {
		for (const a of this.querySelectorAll('nav a[href^="#"]')) this.#links.set(a.getAttribute('href').slice(1), a);
		const heads = [...document.querySelectorAll('main h2[id], main h3[id]')], order = heads.map(h => h.id);
		if (typeof IntersectionObserver === 'function') {
			/* the heading in view, topmost first where several are: a platform delivery writes the state */
			const io = new IntersectionObserver((entries) => {
				for (const e of entries) e.isIntersecting ? this.#seen.add(e.target.id) : this.#seen.delete(e.target.id);
				this.current = order.find(id => this.#seen.has(id) && this.#links.has(id)) || this.current;
			}, { rootMargin: '-10% 0px -80% 0px' });
			for (const h of heads) io.observe(h);
		}
		document.getElementById('toc-open')?.addEventListener('click', () => { this.open = !this.open; });
		document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.open = false; });
	}

	mark$() { const current = this.current; for (const [id, a] of this.#links) a.classList.toggle('current', id === current); }   /* read first (see Scrollbar.place$) */
	modal$() {
		const open = this.open, menu = document.getElementById('toc-open');
		document.body.classList.toggle('open', open);
		if (menu) menu.setAttribute('aria-expanded', String(open));
		if (open) { this.setAttribute('role', 'dialog'); this.setAttribute('aria-modal', 'true'); }
		else { this.removeAttribute('role'); this.removeAttribute('aria-modal'); }
	}
	['@click nav a']() { this.open = false; }
	['@click #close']() { this.open = false; }
}

/* 3. THE COMPARISONS. Each <versus class="vs"> shows Instance beside one other framework; the tab picks which, for
 * every block at once, so the choice is the CLASS's state — one field on Versus, read by each element's effect — and
 * it is kept for the next visit. The block that was clicked stays where it was on the screen while the others change
 * height: the effects run inside the write, so the page's new height is there to measure before the scroll. */
class Versus extends Instance {
	shown = true;   /* a field, so the class is known by its tag from its definition (a class with none is not, measured 1 Dec) */
	show$() {
		const fw = String(Versus.$.framework);   /* the class's state, through its door: every block's effect reads it */
		for (const t of this.querySelectorAll('.vs-head button[data-fw]')) t.setAttribute('aria-selected', String(t.dataset.fw === fw));
		for (const p of this.querySelectorAll('pre.fw')) p.hidden = p.dataset.fw !== fw;
	}
	['@click .vs-head button[data-fw]'](e, tab) {
		const before = tab.getBoundingClientRect().top;
		Versus.$.framework = tab.dataset.fw;
		window.scrollBy(0, tab.getBoundingClientRect().top - before);
		try { localStorage.setItem('instance-docs-framework', tab.dataset.fw); } catch (x) {}
	}
}
/* the choice, kept from the last visit, is the class's first state */
try { Versus.$.framework = localStorage.getItem('instance-docs-framework') || 'react'; } catch (e) { Versus.$.framework = 'react'; }

/* 4. THE RUN BOX. Run →, at a block's top right, opens a RunBox under the block: the block becomes editable; the box
 * runs the code in a frame of its own — the engine as the suite loads it, the docsuite's runner (DocRun, with its
 * pretend server for /demo/), the block's set-up, the block, its printing lines — and shows what it printed, checked
 * against the page. The frame answers by postMessage: once with what the run printed, then with each line a click in
 * it prints and each change of its height. The box is state — the lines, what the page expects, an error, the frame's
 * height, whether the block is edited — and one effect, out$, draws it; the buttons are keys. */
const RUNS = JSON.parse(document.getElementById('site-runs').textContent);
const RUNNER = JSON.parse(document.getElementById('site-runner').textContent);
const ENGINE = JSON.parse(document.getElementById('site-engine').textContent);
const highlight = s => { try { return window.DocsHighlight ? window.DocsHighlight(s) : esc(s); } catch (e) { return esc(s); } };
const json = s => JSON.stringify(s).replace(/</g, '\\u003c');
/* A FRAME THAT IS NOT PAINTED STILL GETS ITS ANIMATION FRAMES. A browser gives none to a frame it is not drawing (one
 * scrolled out of view on a phone, a tab in the background), and then nothing "after the paint" ever runs: @rendered,
 * a transition's next frame. So in the run frame a frame asked for arrives with the browser's, or after 32 ms by a
 * timer, whichever is first — as the checker's page gives them by timer. Installed before the engine, which keeps the
 * function it finds. */
const FRAMES = '(function () { var raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window), n = 0, live = {};' +
	' window.requestAnimationFrame = function (fn) { var id = ++n, native, timer;' +
	'  var run = function (t) { if (!live[id]) return; live[id](); fn(t === undefined ? performance.now() : t); };' +
	'  live[id] = function () { delete live[id]; clearTimeout(timer); caf(native); };' +
	'  native = raf(run); timer = setTimeout(run, 32); return id; };' +
	' window.cancelAnimationFrame = function (id) { if (live[id]) live[id](); }; })();';
const LIVE = new Map();
let runs = 0;
window.addEventListener('message', (ev) => {
	const d = ev.data, box = d && typeof d.docrun === 'string' && LIVE.get(d.docrun);
	if (box) box.answer(d);
});

class RunBox extends Div {
	status = 'running';       // 'running' · 'ok' · 'bad' · 'edited'
	lines = [];               // what the run printed
	late = [];                // lines a click in the frame printed afterwards
	error = null;
	blank = false;            // the frame drew nothing
	height = 36;
	#spec = null; #pre = null; #code = null; #button = null; #written = ''; #original = ''; #runId = null; #done = null; #timer = 0;

	constructor(spec, pre, code, button, ...rest) {
		super(...rest);
		this.#spec = spec; this.#pre = pre; this.#code = code; this.#button = button;
		this.#original = code.textContent; this.#written = code.innerHTML;
		this.className = 'runbox';
		this.setAttribute('data-run-box', pre.getAttribute('data-run'));
		const n = s => { const c = s.split('\n').length; return c + (c === 1 ? T.line : T.lines); };
		this.innerHTML = '<div class="rb-head"><span class="rb-status">' + T.running + '</span>' +
			'<button type="button" class="rb-reset" hidden>' + T.reset + '</button><button type="button" class="rb-run">' + T.again + '</button>' +
			'<button type="button" class="rb-close" aria-label="' + T.close + '">✕</button></div>' +
			'<div class="rb-hint">' + T.hint + '</div>' +
			(spec.before ? '<details class="rb-more"><summary>' + T.before + ' · ' + n(spec.before) + '</summary><pre><code>' + highlight(spec.before) + '</code></pre></details>' : '') +
			(spec.after ? '<details class="rb-more"><summary>' + T.after + ' · ' + n(spec.after) + '</summary><pre><code>' + highlight(spec.after) + '</code></pre></details>' : '') +
			'<div class="rb-label rb-result">' + T.result + '</div><iframe class="rb-frame" title="' + T.result + '"></iframe>' +
			'<div class="rb-label">' + T.printed + '</div><pre class="rb-out"></pre>';
	}

	/* the effect: the printed lines against the page's, the status, the frame's height */
	out$() {
		const got = this.lines.map(String), want = this.status === 'edited' ? null : this.#spec.expect, late = this.late;
		const ok = this.status === 'ok';
		let html = '';
		if (this.error) html += '<span class="want">' + esc(this.error) + '</span>\n';
		if (want && !ok) {
			for (let i = 0; i < Math.max(got.length, want.length); i++) {
				if (got[i] !== undefined && got[i] === want[i]) html += esc(got[i]) + '\n';
				else {
					if (got[i] !== undefined) html += '<span class="miss">' + esc(got[i]) + '</span>\n';
					if (want[i] !== undefined) html += '<span class="want">' + T.says + esc(want[i]) + '</span>\n';
				}
			}
		} else html += got.map(l => esc(l) + '\n').join('');
		html += late.map(l => '<span class="late">' + esc(l) + '</span>\n').join('');
		this.querySelector('.rb-out').innerHTML = html || '<span class="none">' + T.nothing + '</span>';
		this.classList.toggle('ok', ok); this.classList.toggle('bad', this.status === 'bad'); this.classList.toggle('blank', this.blank);
		this.querySelector('.rb-status').textContent = this.status === 'running' ? T.running : this.status === 'edited' ? T.yours : ok ? T.ok : T.bad;
		this.querySelector('.rb-reset').hidden = this.status !== 'edited';
		this.querySelector('.rb-frame').style.height = this.height + 'px';
	}

	/* the frame's answers: the run's lines once, then late lines and heights */
	answer(d) {
		if (d.height) this.height = Math.max(36, Math.min(420, d.height + 2));
		if (d.late !== undefined) this.late = [...this.late, d.late];
		if (d.lines && this.#done) { const done = this.#done; this.#done = null; clearTimeout(this.#timer); done(d); }
	}

	/* run the text as it stands in the block: the set-up before it, the printing lines after it */
	go(text) {
		const spec = this.#spec, source = [spec.before, text, spec.after].filter(s => s !== '').join('\n') + '\n';
		const edited = text.replace(/\s+$/, '') !== this.#original.replace(/\s+$/, '');
		this.status = 'running'; this.lines = []; this.late = []; this.error = null;
		const id = 'docrun' + (++runs), frame = this.querySelector('.rb-frame');
		this.#runId = id; LIVE.set(id, this);
		new Promise((resolve) => {
			this.#done = resolve;
			this.#timer = setTimeout(() => { if (this.#done) { this.#done = null; resolve({ lines: [], error: T.slow }); } }, 10000);
			const post = 'function (m) { m.docrun = ' + json(id) + '; parent.postMessage(m, "*"); }';
			frame.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><base href="' + esc(document.baseURI) + '">' +
				'<style>:root{color-scheme:dark}body{margin:8px;font:14px/1.5 system-ui,sans-serif;color:#cdd6e0;background:#0c0e12}button,input,textarea{font:inherit}</style>' +
				'<script>' + FRAMES + '<\/script>' +
				ENGINE.map(f => '<script src="' + esc(f) + '"' + (/superset/i.test(f) ? ' nocapture' : '') + '><\/script>').join('') +
				'<script>' + RUNNER.replace(/<\/script/gi, '<\\/script') + '<\/script></head><body><script>' +
				'(function () { document.currentScript.remove(); var post = ' + post + ';' +
				' var height = function () { return document.documentElement.scrollHeight; };' +
				/* a page kept open, or cached, across a release names module files the site no longer has: the frame then has no
				 * engine, and every box would say "X is not defined". Say what happened instead, in one line. */
				' if (typeof Instance === "undefined" || typeof DocRun === "undefined") { post({ lines: [], error: ' + json(T.noengine) + ', height: 40, blank: true }); return; }' +
				' DocRun(' + json(source) + ', ' + json(spec.kind) + ', function (line) { post({ late: line }); }).then(function (r) {' +
				'  var blank = !Array.prototype.some.call(document.body.childNodes, function (n) { return n.nodeType === 1 ? n.localName !== "script" : n.nodeType === 3 && /\\S/.test(n.data); });' +
				'  post({ lines: r.lines, error: r.error || null, height: height(), blank: blank });' +
				'  if (window.ResizeObserver) new ResizeObserver(function () { post({ height: height() }); }).observe(document.body);' +
				' }); })();' +
				'<\/script></body></html>';
		}).then((r) => {
			if (this.#runId !== id) return;
			const got = (r.lines || []).map(String), want = spec.expect;
			this.lines = got; this.error = r.error || null; this.blank = !!r.blank;
			if (r.height) this.height = Math.max(36, Math.min(420, r.height + 2));
			this.status = edited ? 'edited' : (!r.error && got.length === want.length && got.every((l, i) => l === want[i])) ? 'ok' : 'bad';
		});
	}

	/* the block is its own editor while its box is open */
	edit(on) {
		const pre = this.#pre, code = this.#code;
		pre.classList.toggle('run-editing', on);
		code.spellcheck = false;
		if (!on) { code.contentEditable = 'false'; return; }
		try { code.contentEditable = 'plaintext-only'; } catch (e) { code.contentEditable = 'true'; }
		if (code.contentEditable !== 'plaintext-only') code.contentEditable = 'true';
	}
	show(on) {
		this.hidden = !on; this.edit(on); this.#button.setAttribute('aria-expanded', String(on));
		if (on) { this.go(this.#code.textContent); try { this.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} }
	}
	['@click .rb-run']() { const t = this.#code.textContent; this.#code.innerHTML = highlight(t); this.go(t); }
	['@click .rb-reset']() { this.#code.innerHTML = this.#written; this.go(this.#original); }
	['@click .rb-close']() { this.show(false); }

	/* Run → sits in the block's top right corner, after the block's mark (in a comparison, at the right of the strip that
	 * says "In Instance"); its box opens under the block, after the page's own "prints" where there is one */
	static install() {
		for (const pre of document.querySelectorAll('main pre[data-run]')) {
			const key = pre.getAttribute('data-run'), spec = RUNS[key];
			if (!spec) continue;
			const button = document.createElement('button');
			button.type = 'button'; button.className = 'run-open'; button.setAttribute('aria-expanded', 'false'); button.setAttribute('data-run-button', key);
			button.textContent = T.run;
			const head = pre.previousElementSibling, next = pre.nextElementSibling;
			let at = next && next.matches('pre.out') ? next : pre;
			if (head && head.matches('.vs-head')) head.appendChild(button);
			else {
				const wrap = document.createElement('div'); wrap.className = 'run-wrap';
				pre.parentNode.insertBefore(wrap, pre); wrap.appendChild(pre);
				const bar = document.createElement('div'), lang = pre.getAttribute('data-lang'); bar.className = 'run-bar';
				if (lang) { const mark = document.createElement('span'); mark.className = 'lang ' + lang; mark.textContent = '.' + lang; bar.appendChild(mark); }
				bar.appendChild(button); wrap.appendChild(bar);
				if (at === pre) at = wrap;
			}
			let box = null;
			button.addEventListener('click', () => {
				if (!box) { box = new RunBox(spec, pre, pre.querySelector('code'), button); at.after(box); box.show(true); }
				else box.show(box.hidden);
			});
		}
	}
}

/* 5. THE HERO: sixty thousand particles, each a closure-bound effect, drawn to a canvas; a cursor collects them past
 * the horizon until a black hole forms. The physics and the drawing are the owner's (chimericore's substrate demo), as
 * they were; what the panel shows is state on the element — the counts, the timings, the slider values, paused or
 * not — drawn by effects, and the controls are keys. Started by the Run button beside it, never by itself: 60,000
 * effects are a lot to ask of a phone that only came to read.
 * THE PARTICLES LIVE IN THE PAGE'S OWN ARENA, beside the sidebar's state and the run boxes'. The demo used to make a
 * Substrate of its own, but this build has one arena, and `new Substrate` re-initialises it: measured on 1 Dec, the
 * sidebar's `open` and the hero's own fields read undefined the moment the simulation started. So the particles are
 * effects like any other, the arena grows to hold them (C-GROW), a restart disposes them, and a pause skips the frame
 * that would tick them instead of freezing every effect on the page. Slots and density are the arena's.
 * A #NAME IS A CELL: the compiler makes every private field reactive, so the simulation's per-frame numbers are a
 * plain record (see #sim), not private fields — the build of 1 Dec had them as privates and the particles re-ran
 * on every mouse move and tripped the fuse (measured 3 Dec). */
class BlackHoles extends Instance {
	static id = 'bh-sim';
	particles = 60000; threshold = 20; paused = false; running = false; failed = '';
	slots = 0; density = 0; level = 0; logic = 0; fps = 0; horizon = 0; hot = false;
	/* ONE PLAIN RECORD FOR THE SIMULATION'S OWN NUMBERS. A `#name` on an Instance class is a cell — state, tracked where
	 * it is read — and the particle effects read the cursor and count the near ones on every frame. As cells (the
	 * build of 1 Dec), every mouse move re-ran all 60,000 effects, and the count, written by its own readers, re-ran
	 * them until the fuse tripped: "Topology Panic" a few seconds after the cursor entered the field, the page frozen
	 * (measured 3 Dec). So the record is plain JavaScript, made in #setup and read once at the top of each method,
	 * outside any effect; the effects close over it. Only what the panel shows is state on the element. */
	#sim = null;

	get target() { return Math.floor(this.particles * (this.threshold / 100)); }

	panel$() {
		const q = s => this.querySelector(s);
		q('#bh-count').textContent = this.slots.toLocaleString();
		const dens = q('#bh-densDisp'); dens.textContent = (this.density * 100).toFixed(2) + '%'; dens.style.color = this.density > 0.8 ? '#ef4444' : '#38bdf8';
		const lvl = q('#bh-densLabel'); if (lvl) lvl.textContent = lvl.getAttribute('data-label') + ' (L' + this.level + ')';
		const logic = q('#bh-logic'); logic.textContent = this.logic.toFixed(2) + 'ms'; logic.style.color = this.logic > 8 ? '#ef4444' : this.logic > 5 ? '#f59e0b' : '#f8fafc';
		q('#bh-fps').textContent = this.fps;
		q('#bh-pCountLabel').textContent = this.particles; q('#bh-pSlider').value = this.particles;
		q('#bh-threshLabel').textContent = this.threshold + '%'; q('#bh-tSlider').value = this.threshold;
		q('#bh-threshTarget').textContent = this.target;
		const h = q('#bh-horizonCount'); h.textContent = this.horizon; h.style.color = this.hot ? '#ef4444' : 'cyan';
		const pause = q('#bh-pauseBtn'); pause.textContent = this.paused ? 'Resume' : 'Pause'; pause.style.background = this.paused ? '#10b981' : '#f59e0b';
		this.classList.toggle('bh-running', this.running);
		if (this.failed) {
			const note = document.createElement('div');
			note.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#ef4444;font:12px ui-monospace,monospace;text-align:center;padding:20px;z-index:20';
			note.textContent = 'Simulator failed to start: ' + this.failed; this.appendChild(note); this.failed = '';
		}
	}
	['@input #bh-pSlider'](e, slider) { this.particles = parseInt(slider.value); }
	['@input #bh-tSlider'](e, slider) { this.threshold = parseInt(slider.value); }
	['@click #bh-pauseBtn']() { if (this.running) { this.paused = !this.paused; this.#music(false); } }
	/* the dropdown's toggle: closed, the pixels hold (and the song with them); open again, they go on */
	hold(on) { if (this.running && this.paused !== !!on) { this.paused = !!on; this.#music(false); } }
	/* THE REQUIEM: above 200,000 particles the field has a soundtrack (the owner's file in assets/, an .mp3 or the audio
	 * of an .mp4). It plays when the particles move and stops when they pause; Restart starts it over; below the count it
	 * stops. play() needs a gesture, and every call here follows one: Run, Pause, Restart. A missing file fails quietly. */
	#music(restart) {
		const a = this.querySelector('#bh-requiem'); if (!a) return;
		/* THE PLATFORM'S OWN pause() AND paused, NOT THE ELEMENT'S: on a page the engine runs, an <audio> is minted as an
		 * Instance element, and the engine's settlement members pause() and paused shadow the media element's (measured
		 * 3 Dec: a.pause() held the settlement, a.paused read false while the sound was paused). Filed for the owner. */
		const M = HTMLMediaElement.prototype, paused = Object.getOwnPropertyDescriptor(M, 'paused').get.call(a);
		const on = this.running && !this.paused && this.particles > 200000;
		if (!on) { if (!paused) M.pause.call(a); return; }
		if (restart) { try { a.currentTime = 0; } catch (e) {} }
		if (paused) { const p = M.play.call(a); if (p && p.catch) p.catch(() => {}); }
	}
	['@click #bh-restartBtn']() { if (!this.running) return; this.paused = false; this.build(); }
	/* FULL SCREEN IS WHERE THE DEMO WAS WRITTEN (a window-sized canvas, the slider to a million): the element goes full
	 * screen, and on the change the canvas takes the new size and the particles are spawned again across it */
	['@click #bh-fullBtn']() { if (document.fullscreenElement === this) document.exitFullscreen(); else if (this.requestFullscreen) this.requestFullscreen(); }
	/* the cursor is the record's: a plain write, read by the next frame, never a propagation */
	['@mousemove canvas'](e, canvas) { const r = this.#sim; if (!r) return; const b = canvas.getBoundingClientRect(); r.mx = (e.clientX - b.left) * (canvas.width / b.width); r.my = (e.clientY - b.top) * (canvas.height / b.height); }
	['@mouseleave canvas']() { const r = this.#sim; if (r) { r.mx = -1000; r.my = -1000; } }

	/* the Run button beside the field starts it once; Space pauses and resumes */
	start() {
		if (this.running) return;
		this.running = true;
		try { this.#setup(); this.build(); this.#sim.loop(); }
		catch (e) { this.failed = (e && e.message) || String(e); }
	}
	#setup() {
		const canvas = this.querySelector('#bh-view');
		const ctx = canvas.getContext('2d', { alpha: false });
		const width = canvas.width = canvas.clientWidth || 900, height = canvas.height = canvas.clientHeight || 560;
		const img = ctx.createImageData(width, height);
		const off = document.createElement('canvas'); off.width = width; off.height = height;
		const rainbow = new Uint32Array(360);
		for (let i = 0; i < 360; i++) {
			const r = Math.sin(0.0174 * i + 0) * 127 + 128, g = Math.sin(0.0174 * i + 2) * 127 + 128, b = Math.sin(0.0174 * i + 4) * 127 + 128;
			rainbow[i] = (0xFF << 24) | (b << 16) | (g << 8) | r;
		}
		const r = this.#sim = {
			ctx, img, data: new Uint32Array(img.data.buffer), off, offCtx: off.getContext('2d'), w: width, h: height, rainbow,
			frameTrigger: new Instance.Chimera.Signal(undefined), effects: [], holes: [], densityTimer: 0, near: 0, mx: -1000, my: -1000,
			frames: 0, last: 0, history: new Float32Array(60), hi: 0, loop: null
		};
		window.addEventListener('keydown', (e) => { if (e.code === 'Space' && this.running) { e.preventDefault(); this.querySelector('#bh-pauseBtn').click(); } });
		document.addEventListener('fullscreenchange', () => { if (this.running) this.#resize(); });
		r.loop = () => this.#frame();
	}
	/* the backing store follows the box: a new image and data buffer at the new size, then the particles again */
	#resize() {
		const r = this.#sim, canvas = this.querySelector('#bh-view');
		const width = canvas.width = canvas.clientWidth || 900, height = canvas.height = canvas.clientHeight || 560;
		if (width === r.w && height === r.h) return;
		r.w = width; r.h = height; r.img = r.ctx.createImageData(width, height); r.data = new Uint32Array(r.img.data.buffer);
		r.off.width = width; r.off.height = height; r.holes = []; this.build();
	}
	build() {
		const { Signal } = Instance.Chimera;
		const r = this.#sim, count = this.particles, width = r.w, height = r.h, data = r.data, RAINBOW = r.rainbow;
		for (const fx of r.effects) { try { fx.dispose(); } catch (e) {} }
		r.effects = [];
		const frameTrigger = r.frameTrigger, holes = r.holes = [];
		r.densityTimer = 0; r.near = 0;
		for (let i = 0; i < count; i++) {
			let x = Math.random() * width, y = Math.random() * height, vx = (Math.random() - 0.5) * 2, vy = (Math.random() - 0.5) * 2, hue = Math.random() * 360, trapped = false;
			r.effects.push(new Signal(() => {
				frameTrigger.get();
				for (let j = 0; j < holes.length; j++) {
					const bh = holes[j], bdx = bh.x - x, bdy = bh.y - y, bDistSq = bdx * bdx + bdy * bdy;
					if (bDistSq < 1500) trapped = true;
					if (trapped) { vx = bdy * 0.15; vy = -bdx * 0.15; x += (bh.x - x) * 0.05; y += (bh.y - y) * 0.05; hue += 10; break; }
					else { const f = 8000 / (bDistSq + 200); vx += bdx * f * 0.05; vy += bdy * f * 0.05; }
				}
				if (!trapped) {
					const mdx = r.mx - x, mdy = r.my - y, mDistSq = mdx * mdx + mdy * mdy;
					if (mDistSq < 12000) { r.near++; const force = (12000 - mDistSq) / 12000; vx += mdx * force * 0.007; vy += mdy * force * 0.007; vx *= 0.96; vy *= 0.96; }
					vx *= 0.999; vy *= 0.999; x += vx; y += vy;
					hue += 0.3; if (hue >= 360) hue -= 360;
					if (x < 0 || x > width) vx *= -0.5;
					if (y < 0 || y > height) vy *= -0.5;
				} else { x += vx; y += vy; }
				const px = x | 0, py = y | 0;
				if (px >= 0 && px < width && py >= 0 && py < height) data[py * width + px] = trapped ? 0xFFFFFFFF : RAINBOW[hue | 0];
			}));
		}
		this.#stats(); this.#music(true);
	}
	/* the arena's level is its size's name: L3 is 2^18 slots, each level the double (C-GROW), so L = log2(capacity) - 15 */
	#stats() { const S = Instance.Chimera.Signal; this.slots = S.live; this.density = S.capacity ? S.live / S.capacity : 0; this.level = S.capacity ? Math.round(Math.log2(S.capacity)) - 15 : 0; }
	#frame() {
		const r = this.#sim;
		if (this.paused) { requestAnimationFrame(r.loop); return; }
		const ctx = r.ctx, width = r.w, height = r.h, holes = r.holes, mx = r.mx, my = r.my;
		const frameStart = performance.now();
		ctx.fillStyle = 'rgba(2, 6, 23, 0.2)'; ctx.fillRect(0, 0, width, height);
		r.data.fill(0); r.near = 0;
		const kernelStart = performance.now();
		r.frameTrigger.set(frameStart);
		const kernelEnd = performance.now();
		r.offCtx.putImageData(r.img, 0, 0); ctx.drawImage(r.off, 0, 0);
		for (const bh of holes) {
			bh.age++;
			let scale = 1;
			if (bh.age < 30) { const p = bh.age / 30, rad = Math.max(1, 150 * (1 - Math.pow(p, 3))); ctx.beginPath(); ctx.arc(bh.x, bh.y, rad, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill(); scale = 0; }
			else if (bh.age < 60) { const p = (bh.age - 30) / 30; ctx.beginPath(); ctx.arc(bh.x, bh.y, p * Math.max(width, height), 0, Math.PI * 2); ctx.strokeStyle = `rgba(161, 4, 255, ${(1 - Math.pow(p, 2)) * 0.8})`; ctx.lineWidth = 15 * (1 - p); ctx.stroke(); scale = 0; }
			else if (bh.age < 120) { const p = (bh.age - 60) / 60; scale = 1 - Math.pow(1 - p, 4); }
			if (scale > 0) {
				ctx.save(); ctx.translate(bh.x, bh.y); ctx.scale(scale, scale);
				const lens = ctx.createRadialGradient(0, 0, 35, 0, 0, 100);
				lens.addColorStop(0, 'rgba(255, 255, 255, 1)'); lens.addColorStop(0.1, 'rgba(161, 4, 255, 0.9)'); lens.addColorStop(0.5, 'rgba(251, 146, 60, 0.4)'); lens.addColorStop(1, 'rgba(0, 0, 0, 0)');
				ctx.beginPath(); ctx.arc(0, 0, 100, 0, Math.PI * 2); ctx.fillStyle = lens; ctx.fill();
				ctx.rotate((bh.age - 60) * 0.015);
				const disk = ctx.createRadialGradient(0, 0, 35, 0, 0, 120);
				disk.addColorStop(0, 'rgba(161, 4, 255, 0)'); disk.addColorStop(0.3, 'rgba(255, 255, 255, 0.9)'); disk.addColorStop(0.6, 'rgba(251, 146, 60, 0.6)'); disk.addColorStop(1, 'rgba(0, 0, 0, 0)');
				ctx.beginPath(); ctx.ellipse(0, 0, 120, 25, 0, 0, Math.PI * 2); ctx.fillStyle = disk; ctx.fill();
				ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.fillStyle = '#000000'; ctx.fill();
				ctx.restore();
			}
		}
		const near = r.near, target = this.target;
		this.horizon = near; this.hot = near > target;
		if (near > target) { r.densityTimer++; if (r.densityTimer > 216) { holes.push({ x: mx, y: my, age: 0 }); r.densityTimer = 0; r.near = 0; } }
		else r.densityTimer *= 0.90;
		if (r.densityTimer > 1) {
			const progress = r.densityTimer / 216, rad = Math.max(5, Math.sqrt(12000) * (1 - progress));
			ctx.beginPath(); ctx.arc(mx, my, rad, 0, Math.PI * 2); ctx.strokeStyle = `rgba(255, 255, 255, ${0.4 + progress * 0.6})`; ctx.lineWidth = 2 + progress * 4; ctx.stroke();
		}
		r.frames++; r.history[r.hi] = kernelEnd - kernelStart; r.hi = (r.hi + 1) % 60;
		if (frameStart > r.last + 1000) {
			let sum = 0; for (let i = 0; i < 60; i++) sum += r.history[i];
			this.fps = r.frames; this.logic = sum / 60; this.#stats();
			r.frames = 0; r.last = frameStart;
		}
		requestAnimationFrame(r.loop);
	}
}

/* the page's wiring: the hero's tag (a static id is not known from the definition, a class name is), the run buttons
 * under every example, and the hero's Run */
Instance.define(BlackHoles);
RunBox.install();
document.getElementById('bh-run')?.addEventListener('click', () => { const sim = document.getElementById('bh-sim'); if (sim && sim.start) sim.start(); });
document.getElementById('bh-details')?.addEventListener('toggle', (e) => { const sim = document.getElementById('bh-sim'); if (sim && sim.hold) sim.hold(!e.target.open); });
