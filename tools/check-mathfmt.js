#!/usr/bin/env node
/* Thermochemistry: OpenStax-style equations check (v36).
   Usage: ~/.local/node/bin/node tools/check-mathfmt.js [questionsPerTopic]   (default 120)
   Runs the page's own script in Node (no browser), generates questions in every topic for CHEM 3A and CHEM 1A, and puts every
   student-facing text through the same chain the page uses: notationHTML() first, then mT (titles, stories, prompts, labels,
   options, hints, solution map, directions) or mD (worked steps, feedback and the reaction boxes). Fails if ddMath.verify()
   says the wording changed, if a centered equation is empty or inside a button, if a fraction has an empty part, or if a phase
   label, a unit after a number, an element in a formula (P₄, C₂H₆, C(s)) or a non-variable is italic. Also checks that every
   stand-alone reaction box is centered. Needs ../games (the games repo clone) next to this repo. Exit code 1 on any failure. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), BRAND = path.join(ROOT, '..', 'games', 'brand');
const N = +process.argv[2] || 120;

/* ---- load the page's inline scripts with a do-nothing DOM ---- */
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
if (/\(\?<[=!]/.test(html)) { console.log('FAIL index.html has a regex lookbehind: iOS Safari before 16.4 cannot parse it and the whole script fails'); process.exit(1); }
const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const stub = () => { const f = function () { return p }; const p = new Proxy(f, { get(t, k) { if (k === Symbol.toPrimitive) return () => ''; if (k === 'length') return 0; if (k === Symbol.iterator) return function* () {}; if (k === 'then') return undefined; return p }, set() { return true }, apply() { return p }, construct() { return p }, has() { return true } }); return p };
const D = stub(), store = {};
const ctx = { console: { log() {}, warn() {}, error() {}, info() {} }, Math, Number, String, Object, Array, Set, Map, WeakMap, JSON, Date, RegExp, Symbol, Promise, Error, TypeError, structuredClone, isNaN, isFinite, parseFloat, parseInt, Intl, URLSearchParams, encodeURIComponent, decodeURIComponent,
  document: D, navigator: { userAgent: 'node', maxTouchPoints: 0 }, location: { search: '', hash: '', href: 'file:///x', pathname: '/x' }, history: D,
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => store[k] = String(v), removeItem: k => delete store[k] }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }), setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0, cancelAnimationFrame() {},
  addEventListener() {}, removeEventListener() {}, getComputedStyle: () => D, innerWidth: 375, innerHeight: 812, devicePixelRatio: 1, performance: { now: () => Date.now() },
  CSS: { escape: s => s }, IntersectionObserver: function () { return D }, ResizeObserver: function () { return D }, MutationObserver: function () { return D }, Image: function () { return D }, Audio: function () { return D }, fetch: () => new Promise(() => {}), scrollTo() {}, alert() {}, confirm: () => false };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx; ctx.parent = ctx; ctx.top = ctx;
vm.createContext(ctx);
for (const f of ['chemparse.v2.js', 'mathfmt.v1.js']) { const p = path.join(BRAND, f); if (!fs.existsSync(p)) { console.log('FAIL  ' + p + ' not found (clone the games repo next to this one)'); process.exit(1); } vm.runInContext(fs.readFileSync(p, 'utf8'), ctx); }
scripts.forEach((s, i) => { try { vm.runInContext(s, ctx, { filename: 'script' + i }) } catch (e) { /* page wiring that needs a real DOM */ } });
const R = s => vm.runInContext(s, ctx), dd = ctx.ddMath;

/* ---- the checks ---- */
let checks = 0, fails = 0; const seen = new Set();
function ok(c, m) { checks++; if (!c) { fails++; const k = m.slice(0, 70); if (!seen.has(k) && seen.size < 40) { seen.add(k); console.log('FAIL  ' + m.slice(0, 320)); } } }
/* each centered equation, from its opening tag to the matching </span> */
function eqSpans(h) { const out = []; let i = -1; while ((i = h.indexOf('<span class="dd-eq">', i + 1)) >= 0) { let d = 0, j = i; const re = /<(\/?)span\b[^>]*>/g; re.lastIndex = i; let m; while ((m = re.exec(h))) { d += m[1] ? -1 : 1; if (!d) { j = re.lastIndex; break; } } out.push(h.slice(i, j)); } return out; }
function test(before, after, where) {
  if (typeof before !== 'string' || !before) return;
  /* a bare '<' (P<sub>real</sub> < P<sub>ideal</sub>) shows as text; ddMath escapes it, so compare against the escaped source */
  /* verify()'s own "block content" test misfires when the text starts with a <div> (it cuts everything after the first div);
     the same thing is checked properly below by walking each centered equation to its closing tag */
  for (const p of dd.verify(before.replace(/<(?![a-zA-Z\/!])/g, '&lt;'), after)) if (!/empty or block content/.test(p)) ok(false, `${where}: ${p} :: ${before.slice(0, 140)}`);
  for (const eq of eqSpans(after)) ok(!/<(div|table|br|p)\b/.test(eq), `${where}: block content inside an equation :: ${before.slice(0, 140)}`);
  checks++;
  for (const seg of after.split('<span class="dd-eq">').slice(1)) ok(seg.split('</span>')[0] !== '' && seg.replace(/<[^>]+>/g, '').trim().length > 0, `${where}: empty equation :: ${before.slice(0, 140)}`);
  for (const m of after.matchAll(/<i class="dd-v">([^<]*)<\/i>/g)) {
    const pre = after.slice(0, m.index), post = after.slice(m.index + m[0].length, m.index + m[0].length + 12);
    ok(VARS.includes(m[1]), `${where}: italic "${m[1]}" is not a variable :: ${before.slice(0, 160)}`);
    ok(!(/\($/.test(pre) && /^\)/.test(post) && /^(s|l|g|aq)$/.test(m[1])), `${where}: phase label in italic :: ${before.slice(0, 140)}`);
    ok(!/\d[  ]$/.test(pre.replace(/<[^>]*>/g, '')) || COEF.includes(m[1]), `${where}: unit after a number in italic "${m[1]}" :: ${before.slice(0, 160)}`);
    ok(!/<span class="formula">(?:(?!<\/span>)[\s\S])*$/.test(pre) && !/<small>$/.test(pre), `${where}: italic inside a formula or label :: ${before.slice(0, 140)}`);
  }
  for (const m of after.matchAll(/<span class="dd-fr"><span>([\s\S]*?)<\/span><span>([\s\S]*?)<\/span><\/span>/g)) ok(m[1].replace(/<[^>]*>/g, '').trim() && m[2].replace(/<[^>]*>/g, '').trim(), `${where}: empty fraction part :: ${before.slice(0, 140)}`);
  ok(!/<button[^>]*>(?:(?!<\/button>)[\s\S])*dd-eq/.test(after), `${where}: centered equation inside a button`);
}

const VARS = ['q', 'm', 'c', 'w', 'n', 'x', 'T', 'H', 'U', 'V', 'E', 'P', 'C', 'mc'];
const COEF = ['x', 'n'];
const T = (x, w) => { const a = R('mT')(x); test(x, a, w); formulaCheck(a, x, w); }, Dp = (x, w) => { const a = R('mD')(x); test(x, a, w); formulaCheck(a, x, w); return a; };
/* an element symbol in a formula is never italic: no italic capital right before a subscript number or a phase label */
function formulaCheck(a, before, w) { ok(!/<i class="dd-v">[A-Z]<\/i>(?:<sub>\d|\((?:s|l|g|aq)\))/.test(a), `${w}: italic element in a formula :: ${before.slice(0, 140)}`); }
const nh = R('notationHTML'), esc = R('esc');
let made = 0, rxn = 0;
for (const course of ['3A', '1A']) {
  const src = course === '1A' ? 'GEN1A' : 'generators';
  for (const t of Object.keys(R(src))) {
    for (let i = 0; i < N; i++) {
      R('ddK=[]'); const q = R(`prepareQuestion(${src}['${t}']())`); made++; const w = `${course} ${t}`;
      T(nh(esc(q.title)), w + '.title'); T(nh(esc(q.story)), w + '.story');
      if (q.visual) { const a = Dp(nh(q.visual), w + '.visual');
        for (const m of a.matchAll(/<div class="math">([\s\S]*?)<\/div>/g)) { const p = m[1].replace(/<[^>]*>/g, '').trim(); if (/ → /.test(p) && !/[=:;]/.test(p)) { rxn++; ok(/^<span class="dd-eq">/.test(m[1]), `${w}: reaction box not centered :: ${p}`); } } }
      for (const r of q.route || []) T(nh(esc(r)), w + '.route');
      T(nh(esc(R('DIRECTIONS')[q.topic] || '')), w + '.directions');
      q.steps.forEach((s, k) => {
        T(nh(esc(s.title)), w + '.stepTitle'); T(nh(esc(s.prompt)), w + '.prompt'); Dp(nh(s.explain), w + '.explain');
        for (const f of s.fields) { T(nh(esc(f.label)), w + '.label'); for (const o of f.options || []) T(R('optionDisplay')(o), w + '.option'); }
        try { for (const h of R('helpSteps')(q, s, k)) T(nh(esc(h)), w + '.hint'); } catch (e) {}
      });
      for (const [label] of q.dataRows || []) T(nh(esc(label).replace(/\bc(ice|liquid|steam)\b/g, 'c<sub>$1</sub>')), w + '.data');
    }
  }
}
/* Reference sheet boxes (the page runs mT on each .formula once) */
for (const m of html.matchAll(/<div class="formula">([\s\S]*?)<\/div>/g)) T(m[1], 'Reference');
ok(R('mD')('<div class="math">ΔT = q/(mc)</div>').includes('<i class="dd-v">m</i><i class="dd-v">c</i>'), 'q/(mc): m and c not italic');
ok(/<i class="dd-v">q<\/i><sub>1<\/sub>/.test(R('mD')(R('notationHTML')('<div class="math">q1 = 5.0 kJ</div>'))) && /<i class="dd-v">T<\/i><sub>f<\/sub>/.test(R('mT')(R('notationHTML')('Find Tf − Ti.'))), 'q₁ / T_f: the variable before a subscript is not italic');
console.log(`${made} questions (3A + 1A, every topic), ${rxn} reaction boxes: ${checks} checks, ${fails} failed`);
process.exit(fails ? 1 : 0);
