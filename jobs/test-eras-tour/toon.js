// SIGNAL "toon split" engine (Nov 21, Muhammad: "show graphics and texts with the voice … like the gym membership video").
// TOP (0..TOPH): the gym reel's look — cream paper, every spoken word typed on as it's said (key words big/red),
//                cartoon objects that act out each phrase and pop in on their word.
// BOTTOM:        the same cinematic film (same shots, same moves), same voice + music mix.
// Inputs: words.js (WORDS [w,line,s,e], DUR), shots.js (SHOTS), cfg.js (CFG {emph, red, scenes:[{t, sp:[{a,t}]}], hits}).
const W = 1080, H = 1920, TOPH = 1040, FH = H - TOPH, CROPY = 470;
const BG = '#F4F0E8', INK = '#16161A', RED = '#E8202A', SOFT = '#E4DED2';
const WORDS = window.WORDS, DUR = window.DUR, SHOTS = window.SHOTS, CFG = window.CFG;
await Promise.all(['124px AXC', '66px ITB', '30px JBM'].map(f => document.fonts.load(f)));
await document.fonts.ready;
const load = u => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = u; });
const IMG = {}, TOON = {};
await Promise.all([...new Set(SHOTS.map(s => s.img))].map(async u => IMG[u] = await load(u)));
await Promise.all([...new Set(CFG.scenes.flatMap(s => s.sp.map(p => p.a)))].map(async a => TOON[a] = await load('toons/' + a + '.png')));
const cv = document.getElementById('ov'), g = cv.getContext('2d');
document.getElementById('stage')?.remove();
const OFF = document.createElement('canvas'); OFF.width = W; OFF.height = H; const o = OFF.getContext('2d');
const clamp = x => Math.max(0, Math.min(1, x)), seg = (t, a, b) => clamp((t - a) / (b - a)), lerp = (a, b, u) => a + (b - a) * u;
const eo = x => 1 - Math.pow(1 - clamp(x), 3), eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const back = x => { x = clamp(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const norm = s => s.replace(/[.,!?;:"]+$/g, '').replace(/^["]+/, '').toLowerCase();

// ———— kinetic type (gym / McDonald's look), phrases broken at sentence ends
const EMPH = new Set(CFG.emph.map(norm)), REDW = new Set(CFG.red.map(norm));
const PH = []; let cur = null;
WORDS.forEach(([w, line, s, e], i) => {
  const prev = WORDS[i - 1], n = cur ? cur.words.length : 0, brk = cur && cur.line === line && prev && ((/[.?!:]$/.test(prev[0]) && n >= 3) || (/,$/.test(prev[0]) && n >= 5) || n >= 9);
  if (!cur || cur.line !== line || brk) { cur = { line, words: [], s }; PH.push(cur); }
  cur.words.push({ w, s, e, emph: EMPH.has(norm(w)) || /\d/.test(w), red: REDW.has(norm(w)) });
});
PH.forEach((p, i) => { p.end = i + 1 < PH.length ? PH[i + 1].s - .05 : DUR; });
const font = wd => wd.emph ? '124px AXC' : '66px ITB', GAP = 20, MAXW = 960;
for (const p of PH) {
  const rows = [[]]; let ws = 0;
  for (const wd of p.words) { g.font = font(wd); wd.w0 = g.measureText(wd.w).width;
    if (ws + wd.w0 > MAXW && rows.at(-1).length) { rows.push([]); ws = 0; } rows.at(-1).push(wd); ws += wd.w0 + GAP; }
  let y = 0; p.rows = rows.map(r => { const h = Math.max(...r.map(wd => wd.emph ? 124 : 66)); y += h * 1.0; const row = { r, base: y, wid: r.reduce((a, wd) => a + wd.w0, 0) + GAP * (r.length - 1) }; y += 12; return row; });
  p.h = y; p.k = Math.min(1, 330 / p.h);                                   // a long phrase shrinks to fit the text band
}
function type(t) {
  for (const p of PH) {
    if (t < p.s - .05 || t > p.end + .3) continue;
    const out = seg(t, p.end, p.end + .3);
    g.save(); g.translate(W / 2, 290 + 6 * Math.sin(t * 1.3) - 70 * eio(out)); g.scale(p.k, p.k); g.translate(0, -p.h / 2);
    for (const row of p.rows) {
      let x = -row.wid / 2;
      for (const wd of row.r) {
        const u = seg(t, wd.s - .04, wd.s + .18); if (u <= 0) { x += wd.w0 + GAP; continue; }
        const a = clamp(u * 1.6) * (1 - out), dy = (1 - back(u)) * 50, sc = wd.emph ? lerp(1.35, 1, back(u)) : 1;
        g.save(); g.globalAlpha = a; g.translate(x + wd.w0 / 2, row.base + dy); g.scale(sc, sc);
        g.font = font(wd); g.textAlign = 'center'; g.fillStyle = wd.red ? RED : INK; g.fillText(wd.w, 0, 0);
        if (wd.emph && !wd.red) { const k = eo(seg(t, wd.s + .1, wd.s + .4)); g.fillStyle = RED; g.fillRect(-wd.w0 / 2, 12, wd.w0 * k, 7); }
        g.restore(); x += wd.w0 + GAP;
      }
    }
    g.restore();
  }
}

// ———— cartoon objects: each scene owns 1-4 objects; each pops in on its word, floats, and leaves when the next scene comes
const LAY = { 1: [[540, 740, 600]], 2: [[300, 750, 500], [790, 735, 500]], 3: [[205, 770, 400], [540, 715, 420], [875, 770, 400]],
  4: [[300, 600, 300], [780, 600, 300], [300, 845, 300], [780, 845, 300]] };
CFG.scenes.forEach((sc, i) => { sc.end = i + 1 < CFG.scenes.length ? CFG.scenes[i + 1].t : DUR + 1; const L = LAY[Math.min(4, sc.sp.length)]; sc.sp.forEach((p, k) => p.pos = L[k]); });
function spr(im, x, y, w, rot, a, sx = 1, sy = 1) { if (!im || a <= 0 || w <= 1) return; const h = w * im.height / im.width;
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot); g.scale(sx, sy); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); }
function shadow(x, y, w, a) { g.save(); g.globalAlpha *= a; g.fillStyle = 'rgba(22,22,26,.10)'; g.beginPath(); g.ellipse(x, y, w / 2, w / 11, 0, 0, 7); g.fill(); g.restore(); }
function objects(t) {
  CFG.scenes.forEach((sc, si) => {
    if (t < sc.t - .1 || t > sc.end + .35) return;
    const out = eio(seg(t, sc.end - .05, sc.end + .3));
    sc.sp.forEach((p, k) => {
      const at = p.t ?? sc.t, u = back(seg(t, at - .08, at + .32)); if (u <= 0) return;
      const [x, y, w] = p.pos, ph = k * 1.7 + si;
      const fy = 10 * Math.sin(t * 2.2 + ph), rot = .045 * Math.sin(t * 1.6 + ph) + (1 - u) * .25 * (k % 2 ? 1 : -1);
      const hit = Math.max(0, 1 - (t - at) / .25) * (t > at ? 1 : 0), sq = 1 + .07 * hit * Math.sin((t - at) * 60);
      shadow(x, y + w * .46, w * .8 * u, (1 - out));
      spr(TOON[p.a], x + (out * (k % 2 ? 1 : -1) * 120), y + fy - out * 60, w * u * (1 - .4 * out), rot, 1 - out, sq, 2 - sq);
    });
  });
}

// ———— top panel paper + brand bug
function paper(t) {
  g.fillStyle = BG; g.fillRect(0, 0, W, TOPH);
  g.fillStyle = SOFT; const off = (t * 14) % 60;
  for (let y = -60; y < TOPH + 60; y += 60) for (let x = -60; x < W + 60; x += 60) { g.beginPath(); g.arc(x + off, y + off * .5, 2.2, 0, 7); g.fill(); }
  const vg = g.createRadialGradient(W / 2, TOPH * .5, TOPH * .3, W / 2, TOPH * .5, TOPH * .95); vg.addColorStop(0, 'rgba(244,240,232,0)'); vg.addColorStop(1, 'rgba(214,206,190,.5)');
  g.fillStyle = vg; g.fillRect(0, 0, W, TOPH);
}
function brand() { g.lineWidth = 4; g.strokeStyle = RED; g.lineJoin = g.lineCap = 'round'; g.beginPath();
  g.moveTo(60, 100); g.lineTo(80, 100); g.lineTo(90, 80); g.lineTo(100, 118); g.lineTo(110, 100); g.lineTo(122, 100); g.stroke();
  g.font = '34px AXC'; g.fillStyle = INK; g.textAlign = 'left'; g.fillText('SIGNAL', 134, 112); }

// ———— bottom: the cinematic film
const MOVES = { in: [1.04, 1.16, 0, 0, 0, -.1], out: [1.18, 1.05, 0, 0, -.1, 0], left: [1.1, 1.12, .8, -.8, 0, 0], right: [1.1, 1.12, -.8, .8, 0, 0],
  up: [1.12, 1.14, 0, 0, .7, -.7], down: [1.12, 1.14, 0, 0, -.7, .7], inL: [1.05, 1.18, .4, -.3, 0, 0], inR: [1.05, 1.18, -.4, .3, 0, 0] };
function drawShot(s, t, extraZ = 0, alpha = 1) {
  const im = IMG[s.img]; if (!im || alpha <= 0) return;
  const m = MOVES[s.mv] || MOVES.in, u = eio(seg(t, s.s - .3, s.e + .3));
  const cover = Math.max(W / im.width, H / im.height), z = cover * (lerp(m[0], m[1], u) + extraZ);
  const iw = im.width * z, ih = im.height * z, rx = (iw - W) / 2, ry = (ih - H) / 2;
  const fx = 4 * Math.sin(t * .9 + s.n) + 2 * Math.sin(t * 2.1), fy = 3 * Math.sin(t * .7 + s.n * 2);
  o.save(); o.globalAlpha = alpha; o.drawImage(im, (W - iw) / 2 + rx * lerp(m[2], m[3], u) + fx, (H - ih) / 2 + ry * lerp(m[4], m[5], u) + fy, iw, ih); o.restore();
}
function film(t) {
  o.fillStyle = '#000'; o.fillRect(0, 0, W, H);
  let i = SHOTS.findIndex(s => t >= s.s && t < s.e); if (i < 0) i = t < SHOTS[0].s ? 0 : SHOTS.length - 1;
  const s = SHOTS[i], nx = SHOTS[i + 1];
  if (nx && nx.line !== s.line && t > s.e - .22) { const u = seg(t, s.e - .22, s.e); drawShot(s, t, .12 * eio(u)); drawShot(nx, t, .08 * (1 - eio(u)), eio(u)); } else drawShot(s, t);
  g.drawImage(OFF, 0, CROPY, W, FH, 0, TOPH, W, FH);
  const vg = g.createRadialGradient(W / 2, TOPH + FH / 2, FH * .3, W / 2, TOPH + FH / 2, FH * .9); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)');
  g.fillStyle = vg; g.fillRect(0, TOPH, W, FH);
  const sh = g.createLinearGradient(0, TOPH, 0, TOPH + 40); sh.addColorStop(0, 'rgba(0,0,0,.35)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(0, TOPH, W, 40);
  g.fillStyle = RED; g.fillRect(0, TOPH - 3, W, 6);
}
const GR = []; for (let k = 0; k < 6; k++) { const c = document.createElement('canvas'); c.width = 540; c.height = 440; const cg = c.getContext('2d'), id = cg.createImageData(540, 440); let seed = 1234 + k * 999;
  for (let p = 0; p < id.data.length; p += 4) { seed = (seed * 16807) % 2147483647; const v = 128 + ((seed / 2147483647) - .5) * 70; id.data[p] = id.data[p + 1] = id.data[p + 2] = v; id.data[p + 3] = 255; }
  cg.putImageData(id, 0, 0); GR.push(c); }
const grain = t => { g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .13; g.drawImage(GR[Math.floor(t * 24) % GR.length], 0, TOPH, W, FH); g.restore(); };

const HITS = CFG.hits || [];
function camera(t) { let dx = 5 * Math.sin(t * .9), dy = 4 * Math.sin(t * 1.3), z = 1 + .015 * Math.sin(t * .45);
  for (const h of HITS) { const u = t - h; if (u > 0 && u < .3) { const k = 1 - u / .3; dx += 8 * k * Math.sin(u * 70); dy += 6 * k * Math.cos(u * 63); } }
  return { dx, dy, z }; }
window.DUR = DUR;
window.render = t => {
  const c = camera(t);
  g.save(); g.beginPath(); g.rect(0, 0, W, TOPH); g.clip();
  g.translate(W / 2 + c.dx, TOPH / 2 + c.dy); g.scale(c.z, c.z); g.translate(-W / 2, -TOPH / 2);
  paper(t); objects(t); type(t); g.restore(); brand();
  film(t); grain(t);
};
window.TEXTS = t => { window.render(t); return []; };
window.EV = [];
window.render(0);
window.READY = true;
