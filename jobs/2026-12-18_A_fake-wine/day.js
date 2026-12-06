// SIGNAL "day" engine (Dec 2026, the 60 daily videos). Full-height cream canvas, 1080x1920:
//   top band: the spoken words typed on as they're said (key words big, danger words red)
//   stage:    big cartoon props that pop in on their word and move by keyframes; phone screens drawn in code
//   corner:   the Red Flag counter.  No film strip, no bottom captions, no end card.
// Inputs: words.js (WORDS [w,line,s,e], DUR), cfg.js (CFG {emph, red, flags:[t], hits:[t], scenes:[{t, end?, sp:[obj]}]})
//   obj = {a:'png name', t:in time, x,y,w, rot?, flip?, k:[[t,{x,y,w,rot,a}],...] keyframes, ui:[{k:'sms'|'form'|'page'|'order'|'lock', t, end?, ...}], scr:[x0,y0,x1,y1] screen box (fractions), ghost:t, shake:[t]}
const W = 1080, H = 1920, TXY = 330, BAND = 520;   // text lives in 160..BAND; graphics are pushed below BAND
const BG = '#F4F0E8', INK = '#16161A', RED = '#E8202A', SOFT = '#E4DED2', GREY = '#9A958C';
const WORDS = window.WORDS, DUR = window.DUR, CFG = window.CFG;
await Promise.all(['124px AXC', '66px ITB', '30px JBM'].map(f => document.fonts.load(f)));
await document.fonts.ready;
const load = u => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = u; });
const TOON = {};
await Promise.all([...new Set(CFG.scenes.flatMap(s => s.sp.map(p => p.a)).filter(Boolean)), 'red_flag', CFG.phone?.a, CFG.arm?.a, ...(CFG.phone?.ui || []).flatMap(u => (u.items || []).map(i => i.a))].filter(Boolean).map(async a => TOON[a] = await load('toons/' + a + '.png')));
const cv = document.getElementById('ov'), g = cv.getContext('2d');
const clamp = x => Math.max(0, Math.min(1, x)), seg = (t, a, b) => clamp((t - a) / (b - a)), lerp = (a, b, u) => a + (b - a) * u;
const eo = x => 1 - Math.pow(1 - clamp(x), 3), eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const back = x => { x = clamp(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const norm = s => s.replace(/[.,!?;:"]+$/g, '').replace(/^["]+/, '').toLowerCase();

// ———— kinetic type
const EMPH = new Set(CFG.emph.map(norm)), REDW = new Set(CFG.red.map(norm));
const PH = []; let cur = null;
WORDS.forEach(([w, line, s, e], i) => {
  const prev = WORDS[i - 1], n = cur ? cur.words.length : 0, brk = cur && cur.line === line && prev && ((/[.?!:]$/.test(prev[0]) && n >= 2) || n >= 8);
  if (!cur || cur.line !== line || brk) { cur = { line, words: [], s }; PH.push(cur); }
  cur.words.push({ w: w.replace(/^"|"$/g, ''), s, e, emph: EMPH.has(norm(w)) || /\d/.test(w), red: REDW.has(norm(w)) });
});
PH.forEach((p, i) => { p.end = i + 1 < PH.length ? PH[i + 1].s - .16 : DUR; });
const font = wd => wd.emph ? '132px AXC' : '72px ITB', GAP = 22, MAXW = 960;
for (const p of PH) {
  const rows = [[]]; let ws = 0;
  for (const wd of p.words) { g.font = font(wd); wd.w0 = g.measureText(wd.w).width;
    if (ws + wd.w0 > MAXW && rows.at(-1).length) { rows.push([]); ws = 0; } rows.at(-1).push(wd); ws += wd.w0 + GAP; }
  let y = 0; p.rows = rows.map(r => { const h = Math.max(...r.map(wd => wd.emph ? 132 : 72)); y += h; const row = { r, base: y, wid: r.reduce((a, wd) => a + wd.w0, 0) + GAP * (r.length - 1) }; y += 14; return row; });
  p.h = y; p.k = Math.min(1, 300 / p.h);
}
function type(t) {
  for (const p of PH) {
    if (t < p.s - .04 || t > p.end + .12) continue;
    const out = seg(t, p.end, p.end + .12);
    g.save(); g.translate(W / 2, TXY + 5 * Math.sin(t * 1.3) - 60 * eio(out)); g.scale(p.k, p.k); g.translate(0, -p.h / 2);
    for (const row of p.rows) {
      let x = -row.wid / 2;
      for (const wd of row.r) {
        const u = seg(t, wd.s - .04, wd.s + .16); if (u <= 0) { x += wd.w0 + GAP; continue; }
        const a = clamp(u * 1.6) * (1 - out), dy = (1 - back(u)) * 46, sc = wd.emph ? lerp(1.35, 1, back(u)) : 1;
        g.save(); g.globalAlpha = a; g.translate(x + wd.w0 / 2, row.base + dy); g.scale(sc, sc);
        g.font = font(wd); g.textAlign = 'center'; g.fillStyle = wd.red ? RED : INK; g.fillText(wd.w, 0, 0);
        if (wd.emph && !wd.red) { const k = eo(seg(t, wd.s + .1, wd.s + .4)); g.fillStyle = RED; g.fillRect(-wd.w0 / 2, 14, wd.w0 * k, 8); }
        g.restore(); x += wd.w0 + GAP;
      }
    }
    g.restore();
  }
}

// ———— phone screens, drawn in code (never baked into art)
function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function txt(s, x, y, size, col = INK, f = 'ITB', al = 'left') { g.font = `${size}px ${f}`; g.fillStyle = col; g.textAlign = al; g.fillText(s, x, y); }
function wrap(s, x, y, maxw, size, col, f = 'ITB', lh = 1.25) { g.font = `${size}px ${f}`; const ws = s.split(' '); let line = '', yy = y;
  for (const w of ws) { const tst = line ? line + ' ' + w : w; if (g.measureText(tst).width > maxw && line) { txt(line, x, yy, size, col, f); line = w; yy += size * lh; } else line = tst; }
  if (line) txt(line, x, yy, size, col, f); return yy; }
const mmss = v => { v = Math.max(0, Math.ceil(v)); return String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0'); };
function item(it, t, sw, sh, y) {    // one row of a generic app screen; returns its height
  const P = sw * .07, IW = sw - 2 * P, ap = eo(seg(t, it.t, it.t + .25)); if (ap <= 0) return 0;
  const hl = it.hl != null ? eo(seg(t, it.hl, it.hl + .3)) : 0; let h = 0;
  g.save(); g.globalAlpha *= ap; g.translate(0, (1 - ap) * 30);
  const fs = sw * (it.size ?? .055);
  switch (it.k) {
    case 'text': h = fs * 1.5; wrap(it.s, P, y + fs, IW, fs, it.col === 'red' ? RED : it.col === 'grey' ? GREY : INK, it.bold ? 'AXC' : 'ITB'); h = fs * 1.35 * Math.max(1, Math.ceil(g.measureText(it.s).width / IW)) + fs * .3; break;
    case 'title': h = sw * .12; txt(it.s, P, y + sw * .08, sw * .085, INK, 'AXC'); break;
    case 'img': { const im = TOON[it.a]; const ih = sw * (it.h ?? .35); if (im) { const iw = Math.min(IW, ih * im.width / im.height); g.drawImage(im, sw / 2 - iw / 2, y, iw, ih); } h = ih + sw * .03; break; }
    case 'field': h = sw * .2; txt(it.label || '', P, y + sw * .05, sw * .042, GREY, 'ITB'); rr(P, y + sw * .07, IW, sw * .11, 14); g.lineWidth = 4; g.strokeStyle = hl ? RED : INK; g.stroke();
      if (it.v) { const n = it.vt != null ? Math.floor(it.v.length * seg(t, it.vt, it.vt + it.v.length * .04)) : it.v.length; txt(it.v.slice(0, n), P + 20, y + sw * .145, sw * .05, INK, 'ITB'); } break;
    case 'row': h = sw * .11; txt(it.l, P, y + sw * .07, sw * .048, GREY, 'ITB'); txt(it.r, sw - P, y + sw * .07, sw * .05, hl ? RED : INK, 'ITB', 'right');
      g.fillStyle = SOFT; g.fillRect(P, y + sw * .1, IW, 3); break;
    case 'button': { h = sw * .17; const pr = it.press != null && t > it.press ? Math.exp(-(t - it.press) * 10) : 0, sc = 1 - .06 * Math.sin(Math.min(1, (t - (it.press ?? 1e9)) * 8) * Math.PI) * (t > (it.press ?? 1e9) ? 1 : 0);
      g.save(); g.translate(sw / 2, y + sw * .07); g.scale(sc, sc); rr(-IW / 2, -sw * .06, IW, sw * .12, 22); g.fillStyle = it.col === 'green' ? '#1F8A4C' : it.col === 'ink' ? INK : RED; g.fill();
      txt(it.s, 0, sw * .025, sw * .06, '#FFFFFF', 'AXC', 'center'); g.restore(); break; }
    case 'check': { h = sw * .14; const on = it.flip != null && t > it.flip ? !it.on : it.on, b = sw * .08;
      rr(P, y + sw * .03, b, b, 10); g.lineWidth = 5; g.strokeStyle = hl ? RED : INK; g.stroke();
      if (hl) { g.save(); g.globalAlpha *= .25 * hl * (.6 + .4 * Math.sin(t * 9)); g.fillStyle = RED; rr(P - 10, y + sw * .03 - 10, b + 20, b + 20, 14); g.fill(); g.restore(); }
      if (on) { g.lineWidth = 7; g.strokeStyle = hl ? RED : INK; g.beginPath(); g.moveTo(P + b * .2, y + sw * .03 + b * .5); g.lineTo(P + b * .42, y + sw * .03 + b * .75); g.lineTo(P + b * .82, y + sw * .03 + b * .22); g.stroke(); }
      txt(it.s, P + b + 24, y + sw * .095, sw * .048, INK, 'ITB'); if (it.r) txt(it.r, sw - P, y + sw * .095, sw * .05, hl ? RED : INK, 'ITB', 'right'); break; }
    case 'price': { h = sw * .16; const sw2 = it.at != null ? eo(seg(t, it.at, it.at + .3)) : 0; txt(it.l || 'Total', P, y + sw * .1, sw * .055, GREY, 'ITB');
      g.save(); g.globalAlpha *= 1 - sw2; txt(it.s0, sw - P, y + sw * .1, sw * .08, INK, 'AXC', 'right'); g.restore();
      if (sw2) { g.save(); g.globalAlpha *= sw2; g.translate(0, (1 - sw2) * -30); txt(it.s1, sw - P, y + sw * .1, sw * .08, RED, 'AXC', 'right'); g.restore(); } break; }
    case 'timer': { h = sw * .42; let v = (it.v0 ?? 600) - (t - it.t) * (it.speed ?? 1); if (it.reset != null && t > it.reset) v = (it.v1 ?? 600) - (t - it.reset) * (it.speed ?? 1);
      if (it.zero != null && t > it.zero && (it.reset == null || t < it.reset)) v = 0;
      const pulse = it.reset != null ? Math.exp(-Math.max(0, t - it.reset) * 6) * (t > it.reset ? 1 : 0) : 0;
      g.save(); g.translate(sw / 2, y + sw * .2); g.scale(1 + .12 * pulse, 1 + .12 * pulse); txt(mmss(v), 0, sw * .1, sw * .3, RED, 'AXC', 'center'); g.restore(); break; }
    case 'bar': { h = sw * .1; const f = it.at != null ? lerp(it.f0 ?? .2, it.f1 ?? .8, eo(seg(t, it.at, it.at + .5))) : (it.f0 ?? .5);
      g.fillStyle = SOFT; g.fillRect(P, y + sw * .04, IW, 14); g.fillStyle = it.col === 'green' ? '#1F8A4C' : RED; g.fillRect(P, y + sw * .04, IW * f, 14); break; }
    case 'gap': h = sw * (it.h ?? .05); break;
  }
  if (hl && it.k !== 'check' && it.k !== 'field') { g.save(); g.globalAlpha *= hl; rr(P - 12, y - 6, IW + 24, h + 6, 16); g.lineWidth = 6; g.strokeStyle = RED; g.stroke(); g.restore(); }
  g.restore(); return h;
}
const UI = {
  app(u, t, sw, sh) {          // generic screen: optional address bar (u.url, red after u.bad), then items stacked top-down
    let y = 0;
    if (u.url != null) { g.fillStyle = '#ECE8E0'; g.fillRect(0, 0, sw, sw * .14); const bad = u.bad != null ? eo(seg(t, u.bad, u.bad + .3)) : 0;
      rr(sw * .05, sw * .035, sw * .9, sw * .075, 18); g.fillStyle = '#FFFFFF'; g.fill(); if (bad) { g.lineWidth = 5; g.strokeStyle = RED; g.stroke(); }
      txt(u.url, sw * .09, sw * .088, sw * .042, bad ? RED : GREY, 'JBM'); y = sw * .16; }
    if (u.head) { g.fillStyle = u.headCol || INK; g.fillRect(0, y, sw, sw * .14); txt(u.head, sw * .07, y + sw * .095, sw * .06, '#FFFFFF', 'AXC'); y += sw * .17; }
    const sc = u.scroll != null ? eio(seg(t, u.scroll, u.scroll + .6)) * (u.by ?? sh * .3) : 0; g.save(); g.translate(0, -sc);
    for (const it of (u.items || [])) y += item({ ...it, t: it.t ?? u.t }, t, sw, sh, y);
    g.restore();
  },
  call(u, t, sw, sh) {         // incoming / ongoing call: caller name, timer, red + green buttons
    g.fillStyle = '#1E1E24'; g.fillRect(0, 0, sw, sh);
    g.fillStyle = '#3A3A44'; g.beginPath(); g.arc(sw / 2, sh * .25, sw * .16, 0, 7); g.fill();
    txt(u.name || 'Unknown', sw / 2, sh * .45, sw * .085, '#FFFFFF', 'AXC', 'center');
    txt(u.ans != null && t > u.ans ? mmss(t - u.ans) : (u.sub || 'incoming call…'), sw / 2, sh * .5, sw * .05, '#B8B4AC', 'ITB', 'center');
    const ring = u.ans == null || t < u.ans ? .5 + .5 * Math.sin(t * 10) : 0;
    g.fillStyle = RED; g.beginPath(); g.arc(sw * .28, sh * .82, sw * .1, 0, 7); g.fill();
    g.fillStyle = '#1F8A4C'; g.beginPath(); g.arc(sw * .72, sh * .82, sw * (.1 + .015 * ring), 0, 7); g.fill();
  },
  sms(u, t, sw, sh) {          // a text message bubble; u.link underlines in red at u.hl
    const k = back(seg(t, u.t, u.t + .3)), bw = sw * .84, x = sw * .08, y = sh * (u.y ?? .2);
    g.save(); g.translate(x, y + (1 - k) * 40); g.globalAlpha *= clamp(k * 1.5);
    txt(u.from || 'Unknown sender', 0, -18, sw * .06, GREY, 'ITB');
    rr(0, 0, bw, sh * .42, 34); g.fillStyle = '#E9E5DC'; g.fill();
    const end = wrap(u.text, 30, sw * .14, bw - 60, sw * .085, INK);
    if (u.link) { const hl = u.hl != null ? eo(seg(t, u.hl, u.hl + .35)) : 0; const ly = end + sw * .11;
      txt(u.link, 30, ly, sw * .07, hl ? RED : '#2A5BD7'); g.font = `${sw * .07}px ITB`; const lw = g.measureText(u.link).width;
      g.fillStyle = hl ? RED : '#2A5BD7'; g.fillRect(30, ly + 10, lw * (hl ? hl : 1), hl ? 8 : 3); }
    g.restore();
  },
  lock(u, t, sw, sh) {         // a lock-screen notification sliding down
    const k = back(seg(t, u.t, u.t + .3));
    txt('9:41', sw / 2, sh * .16, sw * .2, INK, 'AXC', 'center');
    g.save(); g.translate(sw * .06, sh * .27 - (1 - k) * 120); g.globalAlpha *= clamp(k * 1.5);
    rr(0, 0, sw * .88, sh * .2, 30); g.fillStyle = '#FFFFFF'; g.fill(); g.lineWidth = 3; g.strokeStyle = SOFT; g.stroke();
    txt('MESSAGES · now', 28, sw * .1, sw * .042, GREY, 'JBM');
    wrap(u.text, 28, sw * .2, sw * .78, sw * .08, INK);
    if (u.fee != null) { const f = eo(seg(t, u.fee, u.fee + .3)); g.globalAlpha *= f; txt(u.feeText || 'Fee required', 28, sh * .16, sw * .075, RED, 'ITB'); }
    g.restore();
  },
  page(u, t, sw, sh) {         // a lookalike delivery page: plain header, truck, tracking line
    const k = eo(seg(t, u.t, u.t + .35)); g.save(); g.globalAlpha *= k; g.translate(0, (1 - k) * 60);
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, sw, sh);
    g.fillStyle = u.col || '#5B3A1E'; g.fillRect(0, 0, sw, sh * .12);
    g.fillStyle = '#F2C230'; g.fillRect(sw * .07, sh * .035, sw * .22, sh * .05);   // blank "brand" block, no logo
    txt('Track your parcel', sw * .07, sh * .22, sw * .07, INK, 'AXC');
    g.fillStyle = SOFT; g.fillRect(sw * .07, sh * .27, sw * .86, 10); g.fillStyle = RED; g.fillRect(sw * .07, sh * .27, sw * .86 * .62, 10);
    txt('On hold: unpaid fee', sw * .07, sh * .33, sw * .055, RED, 'ITB');
    g.restore();
  },
  form(u, t, sw, sh) {         // card details form with a PAY button; u.trap turns it into a slot
    const k = back(seg(t, u.t, u.t + .35)); g.save(); g.globalAlpha *= clamp(k * 1.4);
    g.fillStyle = '#FFFFFF'; g.fillRect(0, sh * .4 * (1 - k), sw, sh);
    txt('Card details', sw * .07, sh * .1, sw * .075, INK, 'AXC');
    ['Card number', 'Expiry   CVV', 'Name on card'].forEach((lb, i) => {
      const y = sh * (.16 + i * .12), f = eo(seg(t, u.t + .15 + i * .12, u.t + .45 + i * .12));
      txt(lb, sw * .07, y, sw * .042, GREY, 'ITB'); rr(sw * .07, y + 14, sw * .86 * f, sh * .065, 14); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); });
    const pk = u.pay != null ? Math.abs(Math.sin((t - u.pay) * 8)) * (t > u.pay ? 1 : 0) : 0;
    rr(sw * .07, sh * .56, sw * .86, sh * .09, 22); g.fillStyle = RED; g.fill();
    txt('PAY FEE', sw / 2, sh * .62, sw * .07, '#FFFFFF', 'AXC', 'center');
    if (u.trap != null) { const s = eio(seg(t, u.trap, u.trap + .5)); g.fillStyle = `rgba(22,22,26,${.85 * s})`; g.fillRect(0, 0, sw, sh);
      rr(sw * .2, sh * .45, sw * .6, sh * .05 * s, 12); g.fillStyle = `rgba(0,0,0,${s})`; g.fill(); }
    g.restore();
  },
  order(u, t, sw, sh) {        // your real order in the store app: tracking with a green check
    const k = eo(seg(t, u.t, u.t + .35)); g.save(); g.globalAlpha *= k; g.translate((1 - k) * sw * .3, 0);
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, sw, sh);
    txt('Your orders', sw * .07, sh * .1, sw * .075, INK, 'AXC');
    rr(sw * .07, sh * .15, sw * .86, sh * .22, 24); g.fillStyle = '#F4F0E8'; g.fill();
    g.fillStyle = '#C8A06A'; g.fillRect(sw * .13, sh * .19, sw * .2, sw * .2);
    txt('Gift order', sw * .4, sh * .22, sw * .055, INK, 'ITB'); txt('On the way', sw * .4, sh * .28, sw * .05, '#1F8A4C', 'ITB');
    const c = u.check != null ? eo(seg(t, u.check, u.check + .4)) : 0;
    g.fillStyle = SOFT; g.fillRect(sw * .07, sh * .42, sw * .86, 12); g.fillStyle = '#1F8A4C'; g.fillRect(sw * .07, sh * .42, sw * .86 * (.3 + .4 * c), 12);
    if (c) { g.save(); g.globalAlpha *= c; rr(sw * .07, sh * .47, sw * .86, sh * .09, 20); g.lineWidth = 6; g.strokeStyle = '#1F8A4C'; g.stroke();
      txt('✓ Tracking: no fee', sw / 2, sh * .53, sw * .06, '#1F8A4C', 'ITB', 'center'); g.restore(); }
    g.restore();
  },
};
function drawUIs(p, t, sw, sh) {
  p.ui.forEach((u, i) => { if (t < u.t - .02 || (u.end != null && t > u.end + .25)) return;
    if (p.ui.some((v, j) => j > i && v.bg !== false && t > v.t + .35 && (v.end == null || t < v.end))) return;   // fully covered by a later screen
    const out = u.end != null ? eio(seg(t, u.end - .03, u.end + .25)) : 0, inn = i && u.slide !== false ? 1 - eo(seg(t, u.t, u.t + .32)) : 0;
    g.save(); g.globalAlpha = 1 - (u.swipe ? 0 : out); g.translate(-out * sw * (u.swipe ? 1.1 : 0), inn * sh);
    if (u.bg !== false) { g.fillStyle = u.k === 'sms' || u.k === 'lock' ? '#F7F4EE' : '#FFFFFF'; g.fillRect(0, 0, sw, sh); }
    UI[u.k](u, t, sw, sh); g.restore(); });
}
function screen(p, t, im, w, h) {     // draws p.ui into the phone's screen box (image-local coords); ripples from taps; magnifier
  if (!p.ui) return; const [x0, y0, x1, y1] = p.scr || [.1, .1, .9, .9];
  const sx = -w / 2 + x0 * w, sy = -h / 2 + y0 * h, sw = (x1 - x0) * w, sh = (y1 - y0) * h;
  g.save(); rr(sx, sy, sw, sh, sw * .07); g.clip(); g.translate(sx, sy);
  g.fillStyle = '#F7F4EE'; g.fillRect(0, 0, sw, sh);
  drawUIs(p, t, sw, sh);
  for (const tp of (p === CFG.phone ? CFG.taps || [] : [])) { const v = t - tp.t; if (v < 0 || v > .45) continue;   // touch ripple
    const u = v / .45; g.save(); g.globalAlpha = .35 * (1 - u); g.fillStyle = RED; g.beginPath(); g.arc(tp.at[0] * sw, tp.at[1] * sh, 20 + u * sw * .35, 0, 7); g.fill(); g.restore(); }
  const m = p.mag; if (m && t > m.t - .05 && t < (m.end ?? 1e9) + .3) {                                             // magnifier over a detail
    const k = back(seg(t, m.t, m.t + .4)) * (1 - eio(seg(t, m.end ?? 1e9, (m.end ?? 1e9) + .3))), mx = m.at[0] * sw, my = m.at[1] * sh + 6 * Math.sin(t * 3), r = sw * .3 * k;
    if (r > 2) { g.save(); g.beginPath(); g.arc(mx, my, r, 0, 7); g.clip(); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, sw, sh);
      g.translate(mx, my); g.scale(1.9, 1.9); g.translate(-mx, -my); drawUIs(p, t, sw, sh); g.restore();
      g.save(); g.lineWidth = 12; g.strokeStyle = INK; g.beginPath(); g.arc(mx, my, r, 0, 7); g.stroke(); g.lineWidth = 22; g.lineCap = 'round';
      g.beginPath(); g.moveTo(mx + r * .72, my + r * .72); g.lineTo(mx + r * 1.25, my + r * 1.25); g.stroke(); g.restore(); }
  }
  const gl = g.createLinearGradient(0, 0, sw, sh); gl.addColorStop(0, 'rgba(255,255,255,.10)'); gl.addColorStop(.45, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(0, 0, sw, sh);
  g.restore();
}

// ———— the phone rig (one phone for the whole video) + the POV arm that taps it
function rig(p, t) {                  // keyframed pose + recoil from taps
  const s = at(p, t); let dy = 0, dr = 0;
  for (const tp of (CFG.taps || [])) { const v = t - tp.t; if (v > 0 && v < .5) { const k = Math.exp(-v * 9) * Math.sin(v * 26); dy += 9 * k; dr += .012 * k; } }
  const intro = p.rise ? 1 - eo(seg(t, 0, .55)) : 0;
  return { ...s, y: s.y + dy + intro * 260 + 6 * Math.sin(t * 1.4), rot: s.rot + dr + .006 * Math.sin(t * 1.1) };
}
function screenPt(p, s, fx, fy) {     // screen fraction -> canvas point
  const im = TOON[p.a], h = s.w * im.height / im.width, [x0, y0, x1, y1] = p.scr;
  const lx = -s.w / 2 + (x0 + fx * (x1 - x0)) * s.w, ly = -h / 2 + (y0 + fy * (y1 - y0)) * h, c = Math.cos(s.rot), sn = Math.sin(s.rot);
  return [s.x + lx * c - ly * sn, s.y + lx * sn + ly * c];
}
function drawPhone(t) {
  const p = CFG.phone; if (!p) return; const im = TOON[p.a]; if (!im) return;
  const s = rig(p, t); if (s.a <= 0.01) return; const h = s.w * im.height / im.width; s.y = Math.max(s.y, BAND + 40 + h / 2 - (p.topPad ?? 0) * h);
  g.save(); g.globalAlpha = s.a; g.translate(s.x, s.y); g.rotate(s.rot);
  g.save(); g.shadowColor = 'rgba(22,22,26,.18)'; g.shadowBlur = 40; g.shadowOffsetY = 24; g.drawImage(im, -s.w / 2, -h / 2, s.w, h); g.restore();
  screen(p, t, im, s.w, h); g.restore();
}
const REST = [W + 420, H + 620];
function tipAt(tp, t, target) {        // where the fingertip is, and how pressed (0..1)
  const a0 = tp.t - (tp.lead ?? .42), a1 = tp.t, p1 = tp.t + (tp.hold ?? .14) + (tp.swipe ? .28 : 0), p2 = p1 + (tp.back ?? .5);
  if (t < a0 || t > p2) return null;
  const sw = tp.swipe ? tp.swipe * eio(seg(t, tp.t + .06, p1)) : 0, T = [target[0] + sw, target[1]];
  if (t < a1) { const u = eio(seg(t, a0, a1)), c = [T[0] + 260, T[1] + 40];     // curved approach (quadratic arc)
    const x = (1 - u) ** 2 * REST[0] + 2 * (1 - u) * u * c[0] + u * u * T[0], y = (1 - u) ** 2 * REST[1] + 2 * (1 - u) * u * c[1] + u * u * T[1];
    return { x, y, press: seg(t, a1 - .08, a1), near: u }; }
  if (t < p1) return { x: T[0], y: T[1], press: 1, near: 1 };
  const u = eio(seg(t, p1, p2)), c = [T[0] + 120, T[1] + 260];
  return { x: (1 - u) ** 2 * T[0] + 2 * (1 - u) * u * c[0] + u * u * REST[0], y: (1 - u) ** 2 * T[1] + 2 * (1 - u) * u * c[1] + u * u * REST[1], press: 1 - seg(t, p1, p1 + .08), near: 1 - u };
}
function cursor(x, y, press) { g.save(); g.translate(x, y); g.scale(1 - .12 * press, 1 - .12 * press); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 64); g.lineTo(16, 50); g.lineTo(28, 76); g.lineTo(40, 70); g.lineTo(28, 46); g.lineTo(48, 44); g.closePath();
  g.fillStyle = '#FFFFFF'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.restore(); }
function drawArm(t) {
  const A = CFG.arm, P = CFG.phone; if (!P) return; const im = A ? TOON[A.a] : null;
  for (const tp of (CFG.taps || [])) {
    if (tp.mode === 'cursor' || !im) { const target = screenPt(P, rig(P, t), ...tp.at), f = tipAt({ ...tp, lead: tp.lead ?? .55 }, t, target); if (!f) continue;
      const v = t - tp.t; if (v > 0 && v < .4) { g.save(); g.globalAlpha = .5 * (1 - v / .4); g.lineWidth = 6; g.strokeStyle = RED; g.beginPath(); g.arc(target[0], target[1], 14 + v * 120, 0, 7); g.stroke(); g.restore(); }
      cursor(f.x, f.y, f.press); continue; }
    const target = screenPt(P, rig(P, t), ...tp.at), f = tipAt(tp, t, target); if (!f) continue;
    const w = A.w ?? 900, h = w * im.height / im.width, [tx, ty] = A.tip ?? [.15, .15];
    const draw = (q, alpha) => { const sq = 1 - .05 * q.press, rot = -.10 * (1 - q.near) + .03 * q.press;
      g.save(); g.globalAlpha = alpha; g.translate(q.x, q.y); g.rotate(rot); g.scale(sq, sq); g.drawImage(im, -tx * w, -ty * h, w, h); g.restore(); };
    const sh = clamp(f.near) * (1 - .5 * f.press);                                          // finger shadow on the glass
    g.save(); g.globalAlpha = .22 * clamp(f.near); g.fillStyle = INK; g.filter = 'blur(10px)'; g.beginPath();
    g.ellipse(f.x + 30 * sh + 8, f.y + 40 * sh + 10, 34 - 14 * f.press, 22 - 8 * f.press, .5, 0, 7); g.fill(); g.restore();
    const p1 = tipAt(tp, t - 1 / 48, target), p2 = tipAt(tp, t - 1 / 24, target);          // motion blur on fast travel only
    if (p2 && Math.hypot(f.x - p2.x, f.y - p2.y) > 25) { draw(p2, .18); if (p1) draw(p1, .28); }
    draw(f, 1);
  }
}

// ———— props
function at(p, t) {               // keyframed position, eased between keys
  let s = { x: p.x ?? 540, y: p.y ?? 1180, w: p.w ?? 620, rot: p.rot ?? 0, a: 1 };
  for (const [kt, v] of (p.k || [])) { const u = eio(seg(t, kt, kt + (v.d ?? .45))); if (u <= 0) break;
    const n = { ...s }; for (const key of ['x', 'y', 'w', 'rot', 'a']) if (v[key] != null) n[key] = lerp(s[key], v[key], u); s = n; }
  return s;
}
function shade(x, y, w, a) { g.save(); g.globalAlpha *= a; g.fillStyle = 'rgba(22,22,26,.10)'; g.beginPath(); g.ellipse(x, y, w / 2, w / 12, 0, 0, 7); g.fill(); g.restore(); }
CFG.scenes.forEach((sc, i) => { sc.end = sc.end ?? (i + 1 < CFG.scenes.length ? CFG.scenes[i + 1].t : DUR + 1); });
function props(t, layer) {
  CFG.scenes.forEach((sc, si) => {
    if (t < sc.t - .1 || t > sc.end + .3) return;
    const out = eio(seg(t, sc.end - .05, sc.end + .25));
    sc.sp.forEach((p, k) => {
      if ((p.front ? 'front' : 'back') !== layer) return;
      const t0 = p.t ?? sc.t, u = back(seg(t, t0 - .06, t0 + .3)); if (u <= 0) return;
      const im = TOON[p.a]; if (!im) return;
      if (im.height / im.width > 1.4) {                 // a tall set plate is never a boxed picture: full-bleed, soft, behind everything
        const a = (1 - out) * eo(seg(t, t0 - .1, t0 + .4)), cz = Math.max(W / im.width, H / im.height) * (1.04 + .03 * seg(t, sc.t, sc.end));
        g.save(); g.globalAlpha = a * (p.bgA ?? .55); g.drawImage(im, W / 2 - im.width * cz / 2, H / 2 - im.height * cz / 2, im.width * cz, im.height * cz);
        const fd = g.createLinearGradient(0, 0, 0, H); fd.addColorStop(0, 'rgba(244,240,232,1)'); fd.addColorStop(.32, 'rgba(244,240,232,.85)'); fd.addColorStop(.6, 'rgba(244,240,232,.25)'); fd.addColorStop(1, 'rgba(244,240,232,.4)');
        g.globalAlpha = a; g.fillStyle = fd; g.fillRect(0, 0, W, H); g.restore(); return; }
      const s = at(p, t), ph = k * 1.7 + si, fl = p.still ? 0 : 1;
      let dx = 0; for (const st of (p.shake || [])) { const v = t - st; if (v > 0 && v < .45) dx += 16 * (1 - v / .45) * Math.sin(v * 70); }
      const hit = t > t0 ? Math.max(0, 1 - (t - t0) / .25) : 0, sq = 1 + .06 * hit * Math.sin((t - t0) * 60);
      const ghost = p.ghost != null ? eo(seg(t, p.ghost, p.ghost + .5)) : 0;
      const w = s.w * u * (1 - .35 * out), h = w * im.height / im.width;
      const yMin = BAND + 30 + h * (.5 - (p.topPad ?? .08));
      const x = s.x + dx + out * (k % 2 ? 1 : -1) * 140, y = Math.max(yMin, s.y) + fl * 9 * Math.sin(t * 2 + ph) - out * 50;
      const a = (1 - out) * s.a;
      if (!p.noShade) shade(x, y + h * .47, w * .75, a * (1 - ghost));
      g.save(); g.globalAlpha = a * (1 - .8 * ghost); g.translate(x, y); g.rotate(s.rot + fl * .03 * Math.sin(t * 1.5 + ph) + (1 - u) * .2 * (k % 2 ? 1 : -1));
      g.scale((p.flip ? -1 : 1) * sq, 2 - sq); g.drawImage(im, -w / 2, -h / 2, w, h);
      if (p.flip) g.scale(-1, 1);
      screen(p, t, im, w, h);
      g.restore();
      if (ghost) { g.save(); g.globalAlpha = ghost * (1 - out); g.setLineDash([22, 16]); g.lineWidth = 7; g.strokeStyle = INK; rr(x - w * .4, y - h * .35, w * .8, h * .7, 30); g.stroke(); g.restore(); }
    });
  });
}

// ———— paper, brand bug, red flag counter
function paper(t) {
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  g.fillStyle = SOFT; const off = (t * 14) % 60;
  for (let y = -60; y < H + 60; y += 60) for (let x = -60; x < W + 60; x += 60) { g.beginPath(); g.arc(x + off, y + off * .5, 2.2, 0, 7); g.fill(); }
  const vg = g.createRadialGradient(W / 2, H * .55, H * .25, W / 2, H * .55, H * .8); vg.addColorStop(0, 'rgba(244,240,232,0)'); vg.addColorStop(1, 'rgba(214,206,190,.55)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
}
function brand() { g.lineWidth = 4; g.strokeStyle = RED; g.lineJoin = g.lineCap = 'round'; g.beginPath();
  g.moveTo(60, 110); g.lineTo(80, 110); g.lineTo(90, 90); g.lineTo(100, 128); g.lineTo(110, 110); g.lineTo(122, 110); g.stroke();
  g.font = '34px AXC'; g.fillStyle = INK; g.textAlign = 'left'; g.fillText('SIGNAL', 134, 122);
  if (CFG.slug && CFG.slugT) { const a = seg(DUR, 0, 1) * eo(seg(window.__t, CFG.slugT[0], CFG.slugT[0] + .3)) * (1 - seg(window.__t, CFG.slugT[1], CFG.slugT[1] + .3));
    if (a > 0) { g.save(); g.globalAlpha = a; g.font = '30px JBM'; g.fillStyle = GREY; g.fillText(CFG.slug, 62, 166); g.restore(); } }
  if (CFG.label) { g.font = '26px JBM'; g.fillStyle = GREY; g.textAlign = 'right'; g.fillText(CFG.label, W - 50, H - 70); }
}
function flags(t) {
  const F = CFG.flags || []; const n = F.filter(f => t >= f).length; if (!n) return;
  const last = F[n - 1], u = back(seg(t, last, last + .35)), im = TOON.red_flag;
  g.save(); g.translate(W - 150, 140);
  if (im) { const w = 120 * (n === 1 ? u : 1); g.drawImage(im, -w / 2, -w / 2 - 10, w, w); }
  g.font = '64px AXC'; g.fillStyle = RED; g.textAlign = 'left'; g.globalAlpha = clamp(u * 1.5); g.fillText('×' + n, 52, 36);
  g.restore();
  const big = seg(t, last, last + 1.2); if (big > 0 && big < 1 && im) {   // the big flag drop in the middle on each new flag
    const d = eo(seg(t, last, last + .3)), f = 1 - seg(t, last + .85, last + 1.2);
    g.save(); g.globalAlpha = f; g.translate(540, lerp(700, 1100, d)); const w = 460 * back(seg(t, last, last + .35)); g.drawImage(im, -w / 2, -w / 2, w, w); g.restore(); }
}

const HITS = CFG.hits || [];
const GR = []; for (let k = 0; k < 6; k++) { const c = document.createElement('canvas'); c.width = 540; c.height = 960; const cg = c.getContext('2d'), id = cg.createImageData(540, 960); let seed = 1234 + k * 999;
  for (let q = 0; q < id.data.length; q += 4) { seed = (seed * 16807) % 2147483647; const v = 128 + ((seed / 2147483647) - .5) * 60; id.data[q] = id.data[q + 1] = id.data[q + 2] = v; id.data[q + 3] = 255; }
  cg.putImageData(id, 0, 0); GR.push(c); }
// ———— key-term takeover: a red disc bursts from the centre, the term's letters drop in on springs, a one-line meaning types under it
const TERMS = (CFG.terms || []).map(m => ({ ...m, d: m.d ?? 1.9, W: m.w.toUpperCase() }));
const inTerm = t => TERMS.find(m => t > m.t - .05 && t < m.t + m.d + .35);
function term(t) {
  const m = inTerm(t); if (!m) return; const v = t - m.t, out = eio(seg(t, m.t + m.d, m.t + m.d + .35));
  const R = Math.hypot(W, H) * .62 * eo(seg(v, 0, .38)) * (1 - out);
  g.save(); g.fillStyle = RED; g.beginPath(); g.arc(W / 2, H * .5, R, 0, 7); g.fill();
  g.globalAlpha = (1 - out) * .25; g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.setLineDash([30, 26]); g.lineDashOffset = -v * 120;
  g.beginPath(); g.arc(W / 2, H * .5, 380 + 20 * Math.sin(v * 3), 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  let fs = 240; g.font = fs + 'px AXC'; while (g.measureText(m.W).width > 960 && fs > 90) { fs -= 8; g.font = fs + 'px AXC'; }
  const tw = g.measureText(m.W).width; let x = W / 2 - tw / 2;
  [...m.W].forEach((ch, i) => { const cw = g.measureText(ch).width, u = back(seg(v, .18 + i * .045, .5 + i * .045));
    if (u > 0) { g.save(); g.globalAlpha = clamp(u * 2) * (1 - out); g.translate(x + cw / 2, H * .5 + 60 - (1 - u) * 260 - out * 120); g.rotate((1 - u) * (i % 2 ? .3 : -.3));
      g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.fillText(ch, 0, 0); g.restore(); }
    x += cw; });
  const land = .5 + m.W.length * .045, b = seg(v, land, land + .3);                    // underline swipe + spark lines when the last letter lands
  g.globalAlpha = 1 - out; g.fillStyle = INK; g.fillRect(W / 2 - tw / 2, H * .5 + 95, tw * eo(b), 16);
  if (b > 0 && b < 1) { g.strokeStyle = '#FFFFFF'; g.lineWidth = 8; g.lineCap = 'round';
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, r0 = 300 + 260 * eo(b), r1 = r0 + 80 * (1 - b);
      g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * r0 * 1.4, H * .5 + Math.sin(a) * r0); g.lineTo(W / 2 + Math.cos(a) * r1 * 1.4, H * .5 + Math.sin(a) * r1); g.stroke(); } }
  if (m.sub) { const n = Math.floor(m.sub.length * seg(v, land + .1, land + .1 + m.sub.length * .025));
    g.font = '58px ITB'; g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.fillText(m.sub.slice(0, n), W / 2, H * .5 + 210); }
  g.restore();
}
// ———— the Signal brand sting (same in every video, ~0.9 s, synced to library/brand/signal_sting.wav)
function sting(t) {
  if (CFG.brand == null) return; const v = t - CFG.brand; if (v < 0 || v > .95) return;
  const Y = H * .5, band = 340 * eio(seg(v, 0, .18)) * (1 - eio(seg(v, .7, .92)));
  g.save(); g.fillStyle = INK; g.globalAlpha = .94; g.fillRect(0, Y - band / 2, W, band); g.globalAlpha = 1;   // ink band opens across the middle
  const head = W * 1.15 * eo(seg(v, .05, .55)), pts = [[0, 0], [380, 0], [430, 0], [470, -110], [520, 120], [560, -40], [600, 0], [W, 0]];
  g.beginPath(); g.rect(0, Y - band / 2, Math.min(head, W), band); g.clip();
  g.lineWidth = 12; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = RED; g.shadowColor = RED; g.shadowBlur = 30;   // the heartbeat line draws itself
  g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, Y + y) : g.moveTo(x, Y + y)); g.stroke(); g.shadowBlur = 0;
  const wm = back(seg(v, .3, .55)) * (1 - eio(seg(v, .7, .9)));                                                       // wordmark pops on the beat
  if (wm > 0) { g.globalAlpha = clamp(wm * 1.5); g.font = '120px AXC'; g.textAlign = 'center'; g.fillStyle = '#FFFFFF';
    g.save(); g.translate(W / 2 + 170, Y + 44); g.scale(.7 + .3 * wm, .7 + .3 * wm); g.fillText('SIGNAL', 0, 0); g.restore(); }
  g.restore();
}
function finish(t) {
  const vg = g.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .75); vg.addColorStop(0, 'rgba(22,22,26,0)'); vg.addColorStop(1, 'rgba(22,22,26,.16)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  for (const [a, b] of (CFG.tint || [])) { const k = seg(t, a, a + .25) * (1 - seg(t, b, b + .4)); if (k > 0) { g.fillStyle = `rgba(232,32,42,${.07 * k})`; g.fillRect(0, 0, W, H); } }
  g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .07; g.drawImage(GR[Math.floor(t * 12) % GR.length], 0, 0, W, H); g.restore();
}
function camera(t) { let dx = 4 * Math.sin(t * .9), dy = 3 * Math.sin(t * 1.3), z = 1 + .045 * eio(t / DUR) + .008 * Math.sin(t * .45);
  for (const h of HITS) { const u = t - h; if (u > 0 && u < .6) z += .018 * Math.sin(Math.PI * Math.min(1, u / .6)) * (1 - u / .6 * .5); }
  for (const h of HITS) { const u = t - h; if (u > 0 && u < .28) { const k = 1 - u / .28; dx += 7 * k * Math.sin(u * 70); dy += 5 * k * Math.cos(u * 63); } }
  return { dx, dy, z }; }
window.DUR = DUR;
window.render = t => {
  window.__t = t; const c = camera(t);
  g.save(); g.translate(W / 2 + c.dx, H / 2 + c.dy); g.scale(c.z, c.z); g.translate(-W / 2, -H / 2);
  paper(t); props(t, 'back'); drawPhone(t); props(t, 'front'); drawArm(t); g.restore();
  if (!inTerm(t)) type(t); term(t); flags(t); sting(t); finish(t); brand();
};
window.TEXTS = t => { window.render(t); return []; };
window.EV = [];
window.render(0);
window.READY = true;
