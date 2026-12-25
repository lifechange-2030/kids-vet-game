// 빵집 게임의 모든 그림 (캔버스에 그린다)
const INK = '#4a2432', TAU = Math.PI * 2;
const CREAMS = ['#fff6dc', '#ff9fb8', '#8a5636'], CREAM_NAME = ['바닐라', '딸기', '초코'], TOPS = ['딸기', '초코볼', '블루베리', '별사탕'];
const PEOPLE = [['#ffd9b5', '#4a332a', '#7cc6bd'], ['#f4c9a0', '#2e2a33', '#ffc531'], ['#ffe0c2', '#c96f2b', '#6cb8ee'], ['#e8b88c', '#2e2a33', '#c4a3ec'], ['#ffdcb8', '#9a9aa5', '#8fd48a'], ['#ffe0c2', '#5b3a29', '#ff9f6b']];
// 화면에서 물건이 놓인 자리
const SEAT = [152, 432, 712, 992].map(x => ({ x, y: 66, w: 264, h: 214 })), PLATE = [150, 390, 630].map(x => ({ x, y: 412 }));
const TUBE = [800, 896, 992].map(x => ({ x, y: 350 })), JAR = [800, 896, 992, 1088].map(x => ({ x, y: 454 })), BIN = { x: 1112, y: 348 };
const TRAY = [76, 190, 304, 418].map(x => ({ x, y: 632 })), OVEN = [580, 746, 912, 1078].map(x => ({ x, y: 628 }));
let g;

function shape(fill, w = 5) { if (fill) { g.fillStyle = fill; g.fill(); } if (w) { g.lineWidth = w; g.strokeStyle = INK; g.stroke(); } }
function box(x, y, w, h, r, fill, line) { g.beginPath(); g.roundRect(x, y, w, h, r); shape(fill, line); }
function ball(x, y, r, fill, line) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); shape(fill, line); }
function oval(x, y, a, b, fill, line) { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); shape(fill, line); }
function text(s, x, y, size, fill = '#fff', line = 8, align = 'center') {
  g.font = `900 ${size}px "Apple SD Gothic Neo","Pretendard","Noto Sans KR","Malgun Gothic",sans-serif`; g.textAlign = align; g.lineJoin = 'round';
  if (line) { g.lineWidth = line; g.strokeStyle = INK; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y);
}
function at(x, y, s, fn, rot = 0) { g.save(); g.translate(x, y); g.scale(s, s); if (rot) g.rotate(rot); g.lineJoin = g.lineCap = 'round'; fn(); g.restore(); }
function crust(r) { // 구워진 정도에 따라 색이 바뀐다
  const stops = [[0, 252, 236, 203], [.8, 244, 208, 138], [1, 232, 160, 66], [1.3, 150, 88, 44], [1.5, 58, 42, 40]];
  let i = 1; while (i < stops.length - 1 && r > stops[i][0]) i++;
  const a = stops[i - 1], b = stops[i], u = Math.max(0, Math.min(1, (r - a[0]) / (b[0] - a[0])));
  return `rgb(${[1, 2, 3].map(k => Math.round(a[k] + (b[k] - a[k]) * u)).join()})`;
}
const BAKED = { ok: .84, gold: 1, dark: 1.27 };

function topping(k, x, y, s = 1) {
  at(x, y, s, () => {
    if (k === 0) { g.beginPath(); g.moveTo(0, 15); g.bezierCurveTo(-20, 2, -15, -13, 0, -9); g.bezierCurveTo(15, -13, 20, 2, 0, 15); shape('#ef4b4b', 4); g.beginPath(); g.moveTo(-9, -9); g.lineTo(0, -17); g.lineTo(9, -9); shape('#5bb381', 3); }
    if (k === 1) { ball(0, 0, 12, '#5a3222', 4); ball(-4, -4, 3, '#c08a6a', 0); }
    if (k === 2) { ball(0, 0, 12, '#5a6fd0', 4); ball(0, -3, 4, '#33417f', 0); }
    if (k === 3) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - TAU / 4, r = i % 2 ? 7 : 16; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); shape('#ffd23e', 4); }
  });
}
// 빵 하나. r: 구운 정도, d: 크림과 토핑
function pastry(x, y, s, base, r, d) {
  at(x, y, s, () => {
    const c = crust(r); let top = -34;
    if (base === 0) { g.beginPath(); g.moveTo(-56, 24); g.bezierCurveTo(-66, -46, 66, -46, 56, 24); g.quadraticCurveTo(0, 38, -56, 24); shape(c); g.beginPath(); g.moveTo(-26, -8); g.quadraticCurveTo(-16, -20, 0, -20); g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.6)'; g.stroke(); top = -28; }
    if (base === 1) { oval(0, 4, 60, 33, c); oval(0, -2, 18, 8, '#fff3e4', 4); top = -22; }
    if (base === 2) { g.beginPath(); g.moveTo(-40, -4); g.lineTo(40, -4); g.lineTo(28, 38); g.lineTo(-28, 38); g.closePath(); shape('#8fd3e8'); for (const k of [-16, 0, 16]) { g.beginPath(); g.moveTo(k * 1.15, 0); g.lineTo(k * .85, 34); shape(null, 3); } g.beginPath(); g.moveTo(-48, 0); g.bezierCurveTo(-54, -36, 54, -36, 48, 0); g.closePath(); shape(c); top = -22; }
    if (base === 3) { g.beginPath(); g.moveTo(-64, 24); g.bezierCurveTo(-58, -44, 58, -44, 64, 24); g.bezierCurveTo(38, 6, -38, 6, -64, 24); shape(c); for (const k of [-34, -12, 12, 34]) { g.beginPath(); g.moveTo(k * .9, -26 + Math.abs(k) * .3); g.lineTo(k * 1.15, 10); shape(null, 4); } top = -24; }
    if (!d) return;
    if (d.cream >= 0 && d.level > 0) {
      const n = Math.max(1, Math.ceil(d.level * 4)), w0 = 46;
      for (let i = 0; i < n; i++) { const u = Math.min(1, d.level * 4 - i), w = (w0 - i * 9) * (.6 + .4 * u); oval(0, top - i * 14 + 4, w, 12, CREAMS[d.cream], 4); top = i === n - 1 ? top - i * 14 - 6 : top; }
    }
    let k = 0; const all = d.tops.flatMap((v, t) => Array(v).fill(t)), m = all.length;
    all.forEach(t => { const dx = (k - (m - 1) / 2) * 25; topping(t, dx, top - 5 + Math.abs(dx) * .22, .95); k++; });
  });
}
function gauge(x, y, h, level, cream, marks, w = 20) { // 크림 눈금
  box(x - w / 2, y, w, h, 8, '#fff', 4);
  for (const [v, on] of marks) if (on) { g.fillStyle = '#a9ecc4'; const top = Math.min(1, v + .1); g.fillRect(x - w / 2 + 3, y + h - 3 - top * (h - 6), w - 6, (top - v + .1) * (h - 6)); } // 초록 칸 안에서 떼면 완벽
  if (level > 0) { const q = Math.min(1, level) * (h - 6); g.fillStyle = CREAMS[cream]; g.fillRect(x - w / 2 + 3, y + h - 3 - q, w - 6, q); }
  for (const [v, on] of marks) { g.beginPath(); g.moveTo(x - w / 2 - (on ? 9 : 2), y + h - 3 - v * (h - 6)); g.lineTo(x + w / 2 + (on ? 9 : 2), y + h - 3 - v * (h - 6)); g.lineWidth = on ? 6 : 3; g.strokeStyle = on ? '#e8433a' : '#cfa9b2'; g.stroke(); }
}

function person(x, y, c, t, s = 1) {
  const [skin, hair, shirt] = PEOPLE[c.look], mad = c.left / c.wait < .3, critic = c.type === 'critic', rush = c.type === 'rush';
  at(x + (mad && !c.happy ? Math.sin(t * 40) * 2 : 0), y - (c.happy ? Math.abs(Math.sin(t * 14)) * 14 : 0), s, () => {
    if (!critic) ball(0, -22, 33, hair, 4);
    g.beginPath(); g.moveTo(-40, 66); g.bezierCurveTo(-42, 8, 42, 8, 40, 66); g.closePath(); shape(critic ? '#4b4f7a' : rush ? '#e8433a' : shirt);
    ball(0, -14, 29, mad && !c.happy ? '#ff9b84' : skin); g.beginPath(); g.arc(0, -18, 30, Math.PI, 0); g.quadraticCurveTo(0, -34, -30, -18); shape(hair, 4);
    if (critic) { oval(4, -46, 34, 12, '#c4384f'); for (const d of [-12, 12]) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - TAU / 4, r = i % 2 ? 6 : 12; g.lineTo(d + Math.cos(a) * r, -12 + Math.sin(a) * r); } g.closePath(); shape('#ffd23e', 3); } }
    else for (const d of [-11, 11]) { if (c.happy) { g.beginPath(); g.arc(d, -10, 6, Math.PI, 0); shape(null, 4); } else ball(d, -12, 4, INK, 0); }
    g.beginPath(); if (c.happy) { g.arc(0, -2, 9, 0, Math.PI); g.closePath(); shape('#c4384f', 3); } else if (mad) { g.arc(0, 6, 7, Math.PI, 0); shape(null, 4); } else { g.arc(0, -4, 7, .2, Math.PI - .2); shape(null, 4); }
    if (rush && !c.happy) { g.beginPath(); g.moveTo(34, -34); g.quadraticCurveTo(44, -18, 34, -16); g.quadraticCurveTo(24, -18, 34, -34); shape('#8fd3ff', 3); }
  });
}
function cat(x, y, t, run) {
  at(x, y, 1, () => {
    g.beginPath(); g.moveTo(44, 6); g.quadraticCurveTo(84, 0, 74, -40 + Math.sin(t * 10) * 8); g.lineWidth = 17; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = '#6b6f86'; g.stroke();
    oval(16, 10, 46, 30, '#6b6f86'); for (const k of [-14, 6, 28, 46]) box(k - 7, 26 + Math.sin(t * 18 + k) * 4, 15, 20, 7, '#6b6f86', 4);
    for (const d of [-1, 1]) { g.beginPath(); g.moveTo(-34 + d * 26, -28); g.lineTo(-34 + d * 25, -56); g.lineTo(-34 + d * 6, -40); g.closePath(); shape('#6b6f86', 4); }
    ball(-34, -16, 29, '#6b6f86'); box(-60, -27, 52, 17, 8, '#2d2f42', 3); for (const d of [-11, 11]) { ball(-34 + d, -18, 7, '#fff6b8', 0); ball(-34 + d - (run ? -2 : 2), -18, 3, INK, 0); }
    g.beginPath(); g.moveTo(-41, -1); g.quadraticCurveTo(-37, 5, -34, -1); g.quadraticCurveTo(-31, 5, -27, -1); shape(null, 3);
  });
}

function shopBg() {
  g.fillStyle = '#ffd3dc'; g.fillRect(0, 0, 1200, 750);
  g.fillStyle = '#ffc3d0'; for (let i = 0; i < 12; i++) g.fillRect(i * 100, 0, 50, 300);
}
function drawShop(s, t) {
  shopBg(); const hot = s.feverT > 0;
  if (hot) { g.fillStyle = `hsl(${t * 200 % 360} 90% 84%)`; g.fillRect(0, 0, 1200, 300); }
  // 손님
  s.seats.forEach((c, i) => {
    const q = SEAT[i]; if (!c) return;
    const dy = (1 - c.in) * 220 + (c.gone && !c.happy ? (0.7 - c.gone) * 330 : 0);
    g.save(); g.beginPath(); g.rect(q.x - 150, 58, 290, 232); g.clip();
    person(q.x - 72, 212 + dy, c, t, 1.12);
    if (c.in === 1 && c.orders[0] && !c.gone) {
      const o = c.orders[0], bx = q.x - 22, by = 70;
      box(bx, by, 150, 152, 20, '#fff', c.type === 'critic' ? 7 : 5); g.beginPath(); g.moveTo(bx + 4, by + 98); g.lineTo(bx - 16, by + 108); g.lineTo(bx + 4, by + 120); shape('#fff', 5); g.fillStyle = '#fff'; g.fillRect(bx + 3, by + 100, 8, 18);
      pastry(bx + (o.cream >= 0 ? 60 : 75), by + 98, .88, o.base, 1, { cream: o.cream, level: o.target, tops: o.tops });
      if (o.cream >= 0) gauge(bx + 130, by + 26, 100, o.target, o.cream, [[o.target, true]], 18);
      if (c.orders.length > 1) { ball(bx + 8, by + 10, 21, '#ffc531', 4); text('×2', bx + 8, by + 18, 21, INK, 0); }
      const u = Math.max(0, c.left / c.wait); box(q.x - 126, 246, 254, 22, 11, '#fff', 5); g.fillStyle = hot ? '#ffc531' : u > .5 ? '#46bd86' : u > .3 ? '#ffb400' : '#e8433a'; g.beginPath(); g.roundRect(q.x - 122, 250, Math.max(10, 246 * u), 14, 7); g.fill();
    }
    g.restore();
  });
  // 진열대
  g.fillStyle = '#d9925c'; g.fillRect(0, 286, 1200, 224); g.fillStyle = '#f0b37c'; g.fillRect(0, 286, 1200, 200); g.fillStyle = INK; g.fillRect(0, 283, 1200, 6);
  g.fillStyle = '#e8a56c'; for (let i = 0; i < 5; i++) g.fillRect(0, 316 + i * 38, 1200, 4);
  s.plates.forEach((d, i) => {
    const q = PLATE[i], on = s.sel === i && d;
    if (on) { oval(q.x - 14, q.y + 30, 104, 48, '#ffef9e', 0); }
    oval(q.x - 14, q.y + 30, 90, 38, '#fff', on ? 8 : 5); oval(q.x - 14, q.y + 28, 64, 24, '#f3e8ee', 0);
    if (!d) return;
    pastry(q.x - 14, q.y + 14, 1.22, d.base, BAKED[d.bake], d);
    if (d.bake === 'gold') text('★', q.x - 92, q.y - 52, 30, '#ffd23e', 7);
    const wants = s.seats.filter(c => c && !c.gone && c.orders[0].base === d.base && c.orders[0].cream >= 0 && (d.cream < 0 || c.orders[0].cream === d.cream)).map(c => c.orders[0].target);
    gauge(q.x + 96, q.y - 98, 146, d.level, Math.max(0, d.cream), [.35, .6, .85].map(v => [v, wants.includes(v)]), 24);
  });
  TUBE.forEach((q, i) => {
    const on = i < s.cfg.creams, press = s.piping === i; if (!on) return;
    at(q.x, q.y + (press ? 6 : 0), press ? .94 : 1, () => { box(-42, -48, 84, 88, 18, press ? '#ffef9e' : '#fff'); g.beginPath(); g.moveTo(-26, -38); g.lineTo(26, -38); g.lineTo(7, 0); g.lineTo(-7, 0); g.closePath(); shape(CREAMS[i], 4); box(-7, -2, 14, 10, 2, '#cfd5e4', 3); text(CREAM_NAME[i], 0, 32, 17, INK, 0); });
  });
  JAR.forEach((q, i) => { if (i >= s.cfg.tops) return; box(q.x - 42, q.y - 38, 84, 76, 18, '#fff'); topping(i, q.x, q.y - 8, 1.45); text(TOPS[i], q.x, q.y + 31, 16, INK, 0); });
  box(BIN.x - 34, BIN.y - 28, 68, 66, 10, '#a9b3c6'); box(BIN.x - 42, BIN.y - 42, 84, 16, 7, '#cfd5e4'); text('버리기', BIN.x, BIN.y + 12, 18, INK, 0);
  // 주방
  g.fillStyle = '#8fc9c4'; g.fillRect(0, 510, 1200, 240); g.fillStyle = '#a5d8d3'; for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) g.fillRect(i * 100, 510 + j * 80, 100, 80); g.fillStyle = INK; g.fillRect(0, 507, 1200, 6);
  TRAY.forEach((q, i) => { const on = i < s.cfg.bases; if (!on) return; box(q.x - 52, q.y - 82, 104, 168, 18, '#fff'); pastry(q.x, q.y - 14, .74, i, .1); text(BASES[i].name, q.x, q.y + 44, 18, INK, 0); g.fillStyle = '#e9c9a0'; for (let k = 0; k < Math.round(BASES[i].T / 1.7); k++) ball(q.x - 22 + k * 15, q.y + 64, 5, '#ff9f43', 3); });
  const z = zone(s);
  s.ovens.forEach((o, i) => {
    const q = OVEN[i], b = o && bakeOf(s, o), sh = b === 'dark' ? Math.sin(t * 45) * 2 : 0;
    g.save(); g.translate(sh, 0); box(q.x - 76, q.y - 98, 152, 196, 18, b === 'gold' ? '#ffc531' : '#e07a8c'); box(q.x - 60, q.y - 80, 120, 112, 12, o ? '#5a2a26' : '#7b5560');
    if (o) { g.fillStyle = `rgba(255,150,50,${.35 + Math.sin(t * 8 + i) * .1})`; g.fillRect(q.x - 57, q.y - 4, 114, 33); pastry(q.x, q.y - 22, .92, o.base, o.t / BASES[o.base].T); }
    const L = q.x - 62, W = 124, y = q.y + 50, X = r => L + W * Math.min(1, r / 2.8);
    box(L, y, W, 26, 9, '#fff', 4); g.fillStyle = '#f6dfa8'; g.fillRect(X(z.ok), y + 3, X(z.lo) - X(z.ok), 20); g.fillStyle = '#ffb400'; g.fillRect(X(z.lo), y + 3, X(z.hi) - X(z.lo), 20); g.fillStyle = '#a8693e'; g.fillRect(X(z.hi), y + 3, X(z.dark) - X(z.hi), 20); g.fillStyle = '#3a2a28'; g.fillRect(X(z.dark), y + 3, L + W - 3 - X(z.dark), 20);
    if (o) { const x = X(o.t / BASES[o.base].T); g.beginPath(); g.moveTo(x, y + 28); g.lineTo(x - 11, y + 44); g.lineTo(x + 11, y + 44); g.closePath(); shape('#e8433a', 4); g.fillStyle = INK; g.fillRect(x - 2, y, 4, 28); }
    if (b === 'gold') { const k = 1 + Math.sin(t * 14) * .08; at(q.x, q.y - 104, k, () => text('지금!', 0, 6, 34, '#fff', 9)); }
    if (b === 'burnt') text('탔다!', q.x, q.y - 98, 34, '#ff8a7a', 9);
    g.restore();
  });
  if (s.cat) { const c = s.cat, to = PLATE[c.p].x + 66, u = c.t / c.T; const x = c.run ? to + (.8 - c.run) * 1400 : 1260 + (to - 1260) * u; cat(x, 372, t, c.run); if (c.loot && c.run) pastry(x - 34, 372, .7, c.loot.base, 1, c.loot); if (!c.run) text('톡!', x - 20, 300, 34, '#ffd23e', 9); }
  // 위쪽 표시
  g.fillStyle = INK; g.fillRect(0, 0, 1200, 60);
  const L = Math.max(0, Math.ceil(s.left)); ball(36, 30, 21, L < 11 ? '#ff8a7a' : '#fff', 0); at(36, 30, 1, () => { g.beginPath(); g.moveTo(0, -11); g.lineTo(0, 0); g.lineTo(8, 5); shape(null, 4); }); text(`${L}초`, 68, 41, 32, L < 11 ? '#ff8a7a' : '#fff', 0, 'left');
  const goal = s.cfg.goal, max = goal * 2.75, M = v => 190 + 440 * Math.min(1, v / max); box(190, 16, 440, 28, 14, '#fff', 0); g.fillStyle = s.money >= goal ? '#46bd86' : '#ffb400'; if (s.money) { g.beginPath(); g.roundRect(190, 16, Math.max(24, M(s.money) - 190), 28, 14); g.fill(); }
  STAR.forEach(k => text('★', M(goal * k), 42, 34, s.money >= goal * k ? '#ffd23e' : '#dcb9c2', 6)); text(`${s.money}`, 214, 39, 24, INK, 0, 'left');
  text(hot ? '피버! 값 2배' : '피버', hot ? 770 : 690, 40, 26, hot ? '#ffd23e' : '#fff', 0); if (!hot) { box(730, 18, 180, 24, 12, '#7d4a5b', 0); if (s.fever) { g.fillStyle = '#ff7eb0'; g.beginPath(); g.roundRect(730, 18, Math.max(22, 180 * s.fever / 100), 24, 12); g.fill(); } } else { g.fillStyle = '#ffd23e'; g.fillRect(860, 22, 180 * s.feverT / 9, 16); }
  if (s.combo > 1 && !hot) text(`완벽 ${s.combo}연속`, 1020, 41, 28, '#ffd23e', 0);
}

const LAYER = ['#fff6dc', '#ff9fb8', '#8a5636', '#b9e6c4', '#ffd98a'];
function layer(x, y, w, i) { box(x - w / 2, y, w, 46, 10, LAYER[i % 5]); g.fillStyle = 'rgba(255,255,255,.65)'; g.beginPath(); g.roundRect(x - w / 2 + 7, y + 6, Math.max(4, w - 14), 9, 5); g.fill(); }
function drawTower(s, t, cam) {
  const sky = g.createLinearGradient(0, 0, 0, 750); sky.addColorStop(0, '#9fd8f5'); sky.addColorStop(1, '#ffe3ea'); g.fillStyle = sky; g.fillRect(0, 0, 1200, 750);
  g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 7; i++) { const x = (i * 260 + t * 12) % 1500 - 150, y = 90 + i * 113 % 420 + cam * .3; for (const [a, b, r] of [[0, 0, 34], [38, -12, 42], [80, 0, 32]]) ball(x + a, y + b, r, 'rgba(255,255,255,.8)', 0); }
  const y0 = 600 + cam; oval(600, y0 + 52, 270, 32, '#fff'); box(560, y0 + 66, 80, 300, 10, '#cfd5e4');
  s.layers.forEach((l, i) => { if (y0 - i * 46 < 800) layer(l.x, y0 - i * 46, l.w, i); });
  if (!s.end) { const n = s.layers.length, y = y0 - n * 46 - 60, top = s.layers.at(-1); g.setLineDash([10, 10]); g.beginPath(); g.moveTo(top.x - top.w / 2, y + 46); g.lineTo(top.x - top.w / 2, y + 106); g.moveTo(top.x + top.w / 2, y + 46); g.lineTo(top.x + top.w / 2, y + 106); shape(null, 3); g.setLineDash([]);
    g.beginPath(); g.moveTo(s.x, 0); g.lineTo(s.x, y); shape(null, 6); layer(s.x, y, s.w, n); }
  else if (s.end === 'win') { const top = s.layers.at(-1), y = y0 - (s.layers.length - 1) * 46; for (const k of [-24, 0, 24]) { box(top.x + k - 5, y - 38, 10, 38, 4, '#8fd3ff', 4); oval(top.x + k, y - 48 + Math.sin(t * 9 + k) * 2, 6, 10, '#ffb400', 3); } }
  text(s.cfg.name, 28, 50, 34, '#fff', 9, 'left'); text(`${s.layers.length - 1} / ${s.need}단`, 600, 58, 44, '#fff', 10);
  for (let i = 0; i < s.lives; i++) at(950 + i * 42, 36, 1, () => { g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-28, -6, -12, -22, 0, -8); g.bezierCurveTo(12, -22, 28, -6, 0, 14); shape('#ef4b6b', 4); });
}
