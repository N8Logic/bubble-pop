// Headless smoke test: node tools/smoke.js [w h]. Pops bubbles, checks the streak rainbow fires and nothing goes NaN.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
global.window = global;
let _s=+process.env.SEED||1;Math.random=()=>{_s|=0;_s=_s+0x6D2B79F5|0;let t=Math.imul(_s^_s>>>15,1|_s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};  // fixed seed so runs repeat; SEED=n tries another
const ctx = new Proxy({ measureText: s => ({ width: 10 * String(s).length }) }, { get: (t, k) => k in t ? t[k] : String(k).startsWith('create') ? () => ({ addColorStop() {} }) : () => {}, set: (t, k, v) => (t[k] = v, true) });
const H = {}; let raf = null, t = 0;
const canvas = () => ({ width: 0, height: 0, style: {}, getContext: () => ctx });   // the page canvas, and the offscreen ones the art is painted into
global.document = { getElementById: canvas, createElement: canvas };
Object.assign(global, { innerWidth: +process.argv[2] || 390, innerHeight: +process.argv[3] || 844, devicePixelRatio: 1,
  addEventListener: (e, f) => (H[e] = H[e] || []).push(f), requestAnimationFrame: f => { raf = f } });
eval(src + ';globalThis.__api = () => ({ bubbles, parts, rb, bg, get streak() { return streak }, get pops() { return pops }, W, H });');
const fire = (e, o) => (H[e] || []).forEach(f => f({ preventDefault() {}, pointerId: 1, ...o }));
const step = () => { t += 16.7; const f = raf; raf = null; if (!f) throw new Error('loop stopped'); f(t); };
const ok = (c, m) => { if (!c) throw new Error(m); };
step();
const vis = () => __api().bubbles.find(b => b.x > 0 && b.x < innerWidth && b.y > 0 && b.y < innerHeight);
const n0 = __api().bubbles.length; ok(n0 >= 4, 'too few bubbles: ' + n0);
// pop one bubble per ~10 frames, 6 in a row -> rainbow at the 5th
for (let i = 0; i < 6; i++) { const b = vis(); fire('pointerdown', { clientX: b.x, clientY: b.y }); fire('pointerup', {}); for (let j = 0; j < 10; j++) step(); if (i === 4) ok(__api().rb.length === 1, 'no rainbow at streak 5'); }
ok(__api().pops === 6 && __api().streak === 6, 'pops/streak wrong');
// bubbles refill, a long pause resets the streak, a miss does not crash
for (let i = 0; i < 400; i++) step(); ok(__api().bubbles.length >= n0, 'bubbles did not refill');
fire('pointerdown', { clientX: 1, clientY: 1 }); const b = vis(); fire('pointerdown', { clientX: b.x, clientY: b.y }); ok(__api().streak === 1, 'streak did not reset after pause');
// drag through a bubble pops it
fire('pointerdown', { clientX: 0, clientY: -500 }); const c = vis(), before = __api().pops; fire('pointermove', { clientX: c.x, clientY: c.y }); ok(__api().pops === before + 1, 'drag did not pop');
// overlapping bubbles push apart; popping triggers spawns, which come from several edges
{ const [a, c] = __api().bubbles; c.x = a.x + 1; c.y = a.y; a.vx = a.vy = c.vx = c.vy = 0; step(); ok(Math.hypot(c.x - a.x, c.y - a.y) > 1.5, 'no bounce'); }
{ const seen = new Set(); for (let i = 0; i < 3000; i++) { if (i % 15 === 0) { const v = vis(); if (v) fire('pointerdown', { clientX: v.x, clientY: v.y }); } step(); for (const q of __api().bubbles) if (!q.in) seen.add(Math.abs(q.vx) > Math.abs(q.vy) ? (q.vx > 0 ? 'L' : 'R') : (q.vy > 0 ? 'T' : 'B')); } ok(seen.size >= 3, 'entries from too few edges: ' + [...seen]); }
for (let i = 0; i < 300; i++) { step(); const a = __api(); for (const p of a.parts) ok(Number.isFinite(p.x + p.y), 'NaN particle'); for (const q of a.bubbles) ok(Number.isFinite(q.x + q.y), 'NaN bubble'); }
console.log('ok: bubbles, pops, streak rainbow, drag pop');
