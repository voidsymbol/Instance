/* THE SITE'S SHELL, IN INSTANCE — a step after `node docs/build-site.js <dir>`: rewrites <dir>/index.html and
 * <dir>/de.html around docs-shell.js (beside this file). The engine loads at the top of the page in super mode; the
 * sidebar, its scrollbar, the comparison blocks and the hero carry their classes' tags in the markup; the plain scripts
 * that drove the page (the hero's loader, the scroll-spy, the modal, the tabs, the run box) give way to one
 * <script superset>; the suite mode and the highlighter stay plain. Exact-match edits: a passage that differs stops
 * the run and names itself, so a change to the page's markup is noticed here rather than on the site.
 *   node docs/site-shell.js <dir>         (writes the two pages in place) */
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('node site-shell.js <built site dir>'); process.exit(1); }
const shell = fs.readFileSync(path.join(__dirname, 'docs-shell.js'), 'utf8');
if (/<\/script/i.test(shell.replace(/<\\\/script/g, ''))) throw new Error('docs-shell.js: a </script> would end the inline script');

for (const page of ['index.html', 'de.html']) {
	const file = path.join(dir, page);
	let s = fs.readFileSync(file, 'utf8');
	const one = (a, b, what) => {
		const n = s.split(a).length - 1;
		if (n !== 1) throw new Error(page + ' · ' + what + ': not applied (' + n + ' matches): ' + JSON.stringify(a.slice(0, 80)));
		s = s.replace(a, () => b);
	};
	/* the engine at the top, in super mode, compiling only what says superset */
	one('</title>', '</title>\n  <script src="Instance-0.92.h.js" sandbox ⚡⚡></script>', 'engine');
	/* the sidebar: <contents id="side"> holding a <scrollbar vertical> that moves the panel's content */
	one('<div id="side" aria-label="Contents">\n    <button id="close"', '<contents id="side" aria-label="Contents">\n    <button id="close"', 'contents open');
	one('    <h1>Instance</h1>\n    <div class="v">', '    <scrollbar vertical><div class="side-in">\n    <h1>Instance</h1>\n    <div class="v">', 'scrollbar open');
	one('    </nav>\n  </div>\n\n  <main>', '    </nav>\n    </div></scrollbar>\n  </contents>\n\n  <main>', 'contents close');
	/* the comparison blocks: <versus class="vs"> … </versus>, found by a tag stack that steps over <pre> contents */
	let vs = 0;
	{
		const parts = []; let i = 0;
		for (;;) {
			const j = s.indexOf('<div class="vs">', i);
			if (j < 0) { parts.push(s.slice(i)); break; }
			parts.push(s.slice(i, j), '<versus class="vs">');
			let k = j + '<div class="vs">'.length, depth = 1;
			const tag = /<(\/?)(div|pre)\b[^>]*>/g;
			while (depth) {
				tag.lastIndex = k;
				const m = tag.exec(s);
				if (!m) throw new Error(page + ': a vs block without an end');
				if (m[2] === 'pre' && !m[1]) { k = s.indexOf('</pre>', m.index + m[0].length) + '</pre>'.length; continue; }
				if (m[2] === 'div') depth += m[1] ? -1 : 1;
				k = m.index + m[0].length;
			}
			parts.push(s.slice(j + '<div class="vs">'.length, k - '</div>'.length), '</versus>');
			i = k; vs++;
		}
		s = parts.join('');
	}
	if (vs !== 6) throw new Error(page + ': expected 6 comparison blocks, converted ' + vs);
	/* the hero: <bh-sim> */
	one('<div id="bh-sim" class="bh-sim">', '<bh-sim id="bh-sim" class="bh-sim">', 'hero open');
	one('    <div id="bh-cacheOverlay" style="display:none"><span id="bh-closeOverlayBtn"></span></div>\n  </div>\n  </div>',
		'    <div id="bh-cacheOverlay" style="display:none"><span id="bh-closeOverlayBtn"></span></div>\n  </div>\n  </bh-sim>', 'hero close');
	/* the scripts: the hero's loader and the run box go; the sidebar script keeps only its highlighter */
	const scripts = [...s.matchAll(/\n  <script>([\s\S]*?)<\/script>/g)];
	const drop = (marker, what) => {
		const hits = scripts.filter(m => m[1].includes(marker));
		if (hits.length !== 1) throw new Error(page + ' · ' + what + ': ' + hits.length + ' scripts hold ' + JSON.stringify(marker));
		s = s.replace(hits[0][0], '');
	};
	drop("var ROOT = document.getElementById('bh-sim')", 'hero script');
	drop('THE RUN BOX', 'run box script');
	const side = scripts.filter(m => m[1].includes('sidebar: highlight the section in view'));
	if (side.length !== 1) throw new Error(page + ': the sidebar script was not found once');
	const body = side[0][1], a = body.indexOf('  /* sidebar: highlight the section in view */'), b = body.indexOf("  /* THE PAGE'S HIGHLIGHTER"), c = body.indexOf('  /* a narrow screen: the contents are a modal');
	if (!(a >= 0 && a < b && b < c)) throw new Error(page + ': the sidebar script has an unexpected shape');
	s = s.replace(side[0][0], () => '\n  <script>' + body.slice(0, a) + body.slice(b, c) + '</script>');
	/* the JSON the shell reads, then the shell, where the engine's list stood */
	one('<script type="application/json" id="site-engine">', '<script superset>\n' + shell + '\n</script>\n\n  <script type="application/json" id="site-engine">', 'shell');
	for (const id of ['site-runs', 'site-runner', 'site-engine']) {
		const m = new RegExp('\\n  <script type="application/json" id="' + id + '">[\\s\\S]*?</script>').exec(s);
		if (!m) throw new Error(page + ': no ' + id);
		s = s.replace(m[0], '');
		one('\n  <script superset>', m[0] + '\n  <script superset>', 'json ' + id);
	}
	/* the stylesheet: the scrollbar's look, the marked link, the hero's tag as a block */
	one('    #side { position: fixed; top: 0; left: 0; bottom: 0; width: 268px; overflow-y: auto;\n            background: var(--panel); border-right: 1px solid var(--line); padding: 22px 18px 60px; }',
		'    #side { position: fixed; top: 0; left: 0; bottom: 0; width: 268px; overflow: hidden;\n            background: var(--panel); border-right: 1px solid var(--line); }\n' +
		'    /* THE SIDEBAR SCROLLS BY ITS OWN SCROLLBAR (docs-shell: Scrollbar). The content is moved by a transform the\n' +
		'     * transition glides; the track is a 10px strip at the edge, the thumb a 1px sliver that widens on hover. */\n' +
		'    scrollbar { display: block; position: relative; height: 100%; overflow: hidden; }\n' +
		'    scrollbar > .side-in { padding: 22px 18px 60px; transition: transform .5s cubic-bezier(.165, .7, .25, 1); will-change: transform; }\n' +
		'    scrollbar > .track { display: none; position: absolute; z-index: 100; pointer-events: none; background: transparent; }\n' +
		'    scrollbar > .track[vertical] { right: 0; top: 0; height: 100%; width: 10px; }\n' +
		'    scrollbar > .track[vertical] [thumb] { position: absolute; top: 0; right: 0; display: inline-block; width: 100%; cursor: pointer;\n' +
		'            border-radius: 5px; pointer-events: initial; z-index: 1; }\n' +
		"    scrollbar > .track[vertical] [thumb]::before { content: ''; position: absolute; top: 0; right: 0; height: 100%; width: 1px;\n" +
		'            border-radius: inherit; background: linear-gradient(#778, #556, #778); transition: width .15s linear; }\n' +
		'    scrollbar > .track[vertical] [thumb].active::before { width: 100%; background: linear-gradient(45deg, #889, #445, #889);\n' +
		'            box-shadow: 0 0 1px 1px #000; }\n' +
		'    #side nav a.current { color: var(--accent); }', 'side css');
	one('      #side { display: none; right: 0; width: auto; border-right: 0; padding: 18px 18px 80px; z-index: 20; }',
		'      #side { display: none; right: 0; width: auto; border-right: 0; z-index: 20; }\n      scrollbar > .side-in { padding: 18px 18px 80px; }', 'side css narrow');
	one('    .bh-sim { position: relative; width: 100%; height: 560px;', '    .bh-sim { display: block; position: relative; width: 100%; height: 560px;', 'hero css');
	fs.writeFileSync(file, s);
	console.log(page + ': the shell is in; ' + vs + ' comparison blocks, ' + s.length + ' chars');
}
