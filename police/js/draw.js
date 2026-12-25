// 경찰 게임의 모든 그림 (캔버스에 그린다)
const INK = '#1b2450', TAU = Math.PI * 2;
const PAINT = ['#ff8fb0', '#ffd23e', '#5fb7f0', '#6fcf8e', '#c39bf0', '#ff9d5c'], SHIRT = ['#ef4b4b', '#ffd23e', '#4f8df0', '#4fbf78', '#a06be0'], HAIR = ['#2e2a33', '#6b4028', '#c98a3a', '#8d8d99'], SKIN = ['#ffd9b5', '#f0c096', '#d99e70'];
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

// ── 차 (위에서 본 모습) ──
function roofMark(r) { // 지붕 무늬: 줄무늬, 별, 없음
  if (r === 0) for (const y of [-5, 5]) { g.fillStyle = '#fff'; g.fillRect(-15, y - 2, 25, 4); }
  if (r === 1) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10, q = i % 2 ? 4 : 10; g.lineTo(-2 + Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); shape('#fff', 2.5); }
}
function car(x, y, rot, paint, opt = {}) {
  at(x, y, opt.s || 1, () => {
    for (const a of [-15, 13]) for (const b of [-16, 16]) box(a - 6, b - 4, 12, 8, 3, INK, 0);
    box(-27, -15, 54, 30, 10, paint, 4); box(8, -11, 9, 22, 4, '#cfeeff', 3); box(-22, -10, 6, 20, 3, '#cfeeff', 3);
    if (opt.roof !== undefined) roofMark(opt.roof);
    if (opt.police) { box(-13, -11, 19, 22, 4, '#fff', 3); const f = opt.on ? Math.floor(opt.t * 10) % 2 : 0; box(-8, -10, 9, 9, 3, f ? '#fff' : '#ff4b4b', 2.5); box(-8, 1, 9, 9, 3, f || !opt.on ? '#3f8cff' : '#fff', 2.5); }
    if (opt.mask) { box(-14, -11, 20, 22, 5, '#2d2f42', 3); for (const b of [-5, 5]) ball(0, b, 3.5, '#fff', 0); }
    if (opt.sack) { ball(-23, 0, 11, '#e9c98f', 3.5); text('₩', -23, 6, 15, INK, 0); }
  }, rot);
}
function truck(x, y, rot, hp, t) {
  at(x, y, 1, () => { for (const a of [-28, 0, 24]) for (const b of [-22, 22]) box(a - 7, b - 5, 14, 10, 3, INK, 0); box(-44, -21, 64, 42, 7, '#7a4fc4', 5); box(20, -17, 24, 34, 8, '#a57cf0', 5); box(30, -12, 8, 24, 3, '#cfeeff', 3); g.beginPath(); g.moveTo(-26, 9); g.lineTo(-30, -9); g.lineTo(-19, -1); g.lineTo(-12, -13); g.lineTo(-5, -1); g.lineTo(6, -9); g.lineTo(2, 9); g.closePath(); shape('#ffd23e', 3.5); }, rot);
  for (let i = 0; i < hp; i++) ball(x - (hp - 1) * 8 + i * 16, y - 38, 6, '#ff4b6b', 3);
}
const ROT = d => [0, Math.PI / 2, Math.PI, -Math.PI / 2][d < 0 ? 0 : d];

// ── 도시 (판마다 한 번만 그려 둔다) ──
let townCv = null, townKey = '';
function town(s) {
  const key = s.n + ':' + cv.ratio; if (key === townKey) return townCv; townKey = key;
  townCv = document.createElement('canvas'); townCv.width = cv.width; townCv.height = cv.height; const keep = g; g = townCv.getContext('2d'); g.setTransform(cv.ratio, 0, 0, cv.ratio, 0, 0); g.lineJoin = g.lineCap = 'round';
  const r = seeded(s.n * 31 + 7); g.fillStyle = '#9ddb9a'; g.fillRect(0, 0, 1200, 750);
  const line = (w, c, dash) => { g.lineWidth = w; g.strokeStyle = c; g.setLineDash(dash || []); s.city.edges.forEach(e => { g.beginPath(); g.moveTo(nodeX(e.a), nodeY(e.a)); g.lineTo(nodeX(e.b), nodeY(e.b)); g.stroke(); }); g.setLineDash([]); };
  line(70, INK); line(62, '#f1e6d2'); line(50, '#6e78a3'); g.lineCap = 'butt'; line(4, '#ffe9a6', [14, 14]); g.lineCap = 'round';
  s.city.adj.forEach((_, n) => ball(nodeX(n), nodeY(n), 23, '#6e78a3', 0));
  const tree = (x, y) => { ball(x, y, 15, '#4fae6a', 4); ball(x - 4, y - 5, 5, '#8ed99c', 0); };
  s.city.adj.forEach((a, n) => { // 없앤 길에는 나무를 심는다
    if (n % COLS < COLS - 1 && a[0] < 0) for (const k of [58, 85, 112]) tree(nodeX(n) + k, nodeY(n)); if (n + COLS < s.city.adj.length && a[1] < 0) for (const k of [44, 72]) tree(nodeX(n), nodeY(n) + k);
  });
  const ROOF = ['#ff9f8a', '#ffd27a', '#8fc7f5', '#c9b0f2', '#f7b3cf', '#8fdccb'], SHOP = ['빵집', '은행', '학교', '꽃집', '서점', '병원', '카페', '시장'];
  for (let j = 0; j < ROWS - 1; j++) for (let i = 0; i < COLS - 1; i++) {
    const x = 90 + 170 * i + 40, y = 128 + 116 * j + 38, k = r();
    if (k < .16) { box(x + 2, y, 86, 40, 14, '#7ecbf0', 4); tree(x + 8, y + 36); tree(x + 82, y + 4); } // 연못
    else if (k < .55) { for (const q of [0, 46]) { const c = ROOF[Math.floor(r() * 6)]; box(x + q, y - 1, 42, 42, 6, c, 4); g.beginPath(); g.moveTo(x + q, y + 20); g.lineTo(x + q + 42, y + 20); shape(null, 3); box(x + q + 27, y + 5, 8, 8, 2, '#fff', 3); } }
    else { box(x, y - 1, 90, 42, 7, ROOF[Math.floor(r() * 6)], 4); box(x + 14, y + 8, 62, 24, 6, '#fff', 3); text(SHOP[Math.floor(r() * 8)], x + 45, y + 27, 18, INK, 0); }
  }
  g = keep; return townCv;
}
const SIREN = { x: 116, y: 696 }, darkCv = document.createElement('canvas');
function topBar(name, left) {
  g.fillStyle = INK; g.fillRect(-20, -20, 1240, 80); const L = Math.max(0, Math.ceil(left)), c = L < 11 ? '#ff8a7a' : '#fff';
  ball(36, 30, 21, c, 0); at(36, 30, 1, () => { g.beginPath(); g.moveTo(0, -11); g.lineTo(0, 0); g.lineTo(8, 5); shape(null, 4); }); text(`${L}초`, 68, 41, 32, c, 0, 'left'); text(name, 600, 41, 30, '#fff', 0);
}
function gem(x, y, s) { at(x, y, s, () => { g.beginPath(); g.moveTo(-12, -4); g.lineTo(-6, -11); g.lineTo(6, -11); g.lineTo(12, -4); g.lineTo(0, 12); g.closePath(); shape('#6ff0e0', 3.5); }); }
function drawChase(s, t) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(town(s), 0, 0); g.restore();
  const c = s.me, p = posOf(c), flash = s.cfg.night && t % 3 < .7;
  s.oils.forEach(o => { oval(o.x, o.y, 23, 17, '#2c2740', 0); oval(o.x - 6, o.y - 5, 7, 4, '#7d6fb0', 0); });
  s.gems.forEach(o => { if (o.t > 2 || Math.floor(o.t * 8) % 2) gem(o.x, o.y + Math.sin(t * 6 + o.x) * 3, 1); });
  s.blocks.forEach(b => at(b.x, b.y, 1, () => { if (b.t < 1.5 && Math.floor(b.t * 8) % 2) g.globalAlpha = .4; box(-34, -9, 68, 18, 5, '#fff', 4); g.fillStyle = '#ff6a4d'; for (const k of [-28, -8, 12]) g.fillRect(k, -7, 11, 14); for (const k of [-34, 34]) ball(k, 0, 7, '#ffd23e', 3); }, b.d % 2 ? 0 : Math.PI / 2));
  s.cars.forEach(k => { const q = posOf(k), v = k.d < 0 ? 0 : k.d % 2; car(q.x + (v ? 1 : 0) * k.aside * 26, q.y + (v ? 0 : 1) * k.aside * 26, ROT(k.d), PAINT[k.color], { roof: k.roof, s: .9 }); });
  const thief = k => { const q = posOf(k); if (k.kind === 'boss') truck(q.x, q.y, ROT(k.d), k.hp, t); else if (k.kind === 'hide') { car(q.x, q.y, ROT(k.d), PAINT[s.target.color], { roof: s.target.roof, s: .9, sack: k.run }); } else car(q.x, q.y, ROT(k.d), ['#3b3f63', '#7b3b63', '#2f6b6b'][k.look], { mask: true, sack: true }); if (k.run && gap(k, c) < 150) text('!', q.x, q.y - 26, 30, '#ffd23e', 7); };
  s.thieves.forEach(thief);
  const spin = c.spin > 0 ? c.spin * 14 : 0;
  if (s.sirenT > 0) { ball(p.x, p.y, 44 + Math.sin(t * 20) * 5, Math.floor(t * 10) % 2 ? 'rgba(255,75,75,.35)' : 'rgba(63,140,255,.35)', 0); }
  car(p.x, p.y, ROT(c.face) + spin, '#fff', { police: true, on: s.sirenT > 0 || t % 1 < .5, t, s: 1.12 });
  if (c.want >= 0) at(p.x + DX[c.want] * 48, p.y + DY[c.want] * 48, 1, () => { g.beginPath(); g.moveTo(-7, -11); g.lineTo(9, 0); g.lineTo(-7, 11); g.closePath(); shape('#ffd23e', 4); }, ROT(c.want));
  if (s.cfg.night) {
    if (darkCv.width !== cv.width || darkCv.height !== cv.height) { darkCv.width = cv.width; darkCv.height = cv.height; }
    const d = darkCv.getContext('2d'); d.setTransform(cv.ratio, 0, 0, cv.ratio, 0, 0); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, 1200, 750); d.fillStyle = 'rgba(14,18,52,.93)'; d.fillRect(0, 60, 1200, 580);
    d.globalCompositeOperation = 'destination-out'; const lamp = (x, y, r) => { const q = d.createRadialGradient(x, y, r * .45, x, y, r); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = q; d.beginPath(); d.arc(x, y, r, 0, TAU); d.fill(); };
    lamp(p.x, p.y, 175); lamp(p.x + DX[c.face] * 120, p.y + DY[c.face] * 120, 150); s.blocks.forEach(b => lamp(b.x, b.y, 80)); if (flash) s.thieves.forEach(k => { const q = posOf(k); lamp(q.x, q.y, 70); });
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(darkCv, 0, 0); g.restore();
  }
  // 아래 조작판
  g.fillStyle = INK; g.fillRect(-20, 640, 1240, 130);
  const full = s.siren >= 100, on = s.sirenT > 0, k = full && !on ? 1 + Math.sin(t * 9) * .04 : 1;
  at(SIREN.x, SIREN.y, k, () => { box(-98, -40, 196, 80, 24, '#5a6596', 5); const u = on ? s.sirenT / (3.4 + s.up.siren * .7) : s.siren / 100; if (u > .1) { g.beginPath(); g.roundRect(-95, -37, 190 * u, 74, 21); g.fillStyle = on ? (Math.floor(t * 10) % 2 ? '#ff5a5a' : '#3f8cff') : full ? '#ff5a5a' : '#8d99cc'; g.fill(); } text('사이렌', 0, 12, 34, '#fff', full ? 8 : 0); });
  if (s.cfg.hide) { text('이 차예요', 330, 706, 26, '#fff', 0); box(396, 652, 130, 86, 18, '#fff'); car(461, 695, 0, PAINT[s.target.color], { roof: s.target.roof, s: 1.6 }); }
  const x0 = s.cfg.hide ? 570 : 270; for (let i = 0; i < s.cfg.need; i++) { const x = x0 + i * 52, ok = i < s.caught; at(x, 694, 1, () => { g.globalAlpha = ok ? 1 : .55; ball(0, 0, 21, ok ? '#46bd86' : '#8d99cc', 4); if (ok) { g.beginPath(); g.moveTo(-9, 0); g.lineTo(-2, 8); g.lineTo(10, -8); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(); } else { box(-14, -7, 28, 12, 6, INK, 0); ball(-6, -1, 3, '#fff', 0); ball(6, -1, 3, '#fff', 0); } }); }
  text('길을 톡', 960, 704, 24, '#fff', 0, 'right');
  for (let i = 0; i < 2 + s.up.block; i++) at(1008 + i * 50 - s.up.block * 6, 694, .62, () => { g.globalAlpha = i < s.stock ? 1 : .28; box(-32, -13, 64, 26, 6, '#fff', 5); g.fillStyle = '#ff6a4d'; for (const q of [-26, -6, 14]) g.fillRect(q, -10, 11, 20); });
  topBar(s.cfg.name, s.left); gem(1000, 30, 1.1); text(s.gem, 1022, 41, 28, '#fff', 0, 'left');
  if (s.combo > 1) text(`${s.combo}연속 검거`, 830, 40, 26, '#ffd23e', 0);
}

// ── 사람 얼굴 ──
function person(x, y, p, s = 1, step = 0) {
  at(x, y + Math.abs(Math.sin(step)) * -5 * s, s, () => {
    g.beginPath(); g.moveTo(-42, 66); g.bezierCurveTo(-44, 14, 44, 14, 42, 66); g.closePath(); shape(SHIRT[p.shirt]);
    ball(0, -8, 34, HAIR[p.hair], 4); ball(0, -4, 29, SKIN[p.skin]); g.beginPath(); g.arc(0, -8, 30, Math.PI, 0); g.quadraticCurveTo(0, -22, -30, -8); shape(HAIR[p.hair], 4);
    for (const d of [-11, 11]) ball(d, -1, 4, INK, 0);
    if (p.glass === 1) { for (const d of [-12, 12]) ball(d, -1, 10, 'rgba(255,255,255,.55)', 4); g.beginPath(); g.moveTo(-3, -1); g.lineTo(3, -1); shape(null, 4); }
    if (p.glass === 2) { box(-25, -9, 22, 15, 6, INK, 0); box(3, -9, 22, 15, 6, INK, 0); g.fillStyle = INK; g.fillRect(-4, -6, 8, 4); }
    g.beginPath(); g.arc(0, 10, 7, .2, Math.PI - .2); shape(null, 4);
    if (p.mus) { g.beginPath(); g.moveTo(0, 11); g.bezierCurveTo(-8, 5, -19, 10, -23, 19); g.bezierCurveTo(-12, 22, -4, 20, 0, 16); g.bezierCurveTo(4, 20, 12, 22, 23, 19); g.bezierCurveTo(19, 10, 8, 5, 0, 11); shape('#e07b39', 3); }
    if (p.hat === 1) { g.beginPath(); g.moveTo(-31, -16); g.bezierCurveTo(-32, -54, 32, -54, 31, -16); g.closePath(); shape('#3f8cff'); box(4, -22, 46, 10, 5, '#2b62c0', 4); }
    if (p.hat === 2) { g.beginPath(); g.moveTo(-31, -18); g.bezierCurveTo(-30, -58, 30, -58, 31, -18); g.closePath(); shape('#ff7eb0'); box(-35, -24, 70, 14, 7, '#fff', 4); ball(0, -50, 10, '#fff', 4); }
    if (p.hat === 3) { oval(0, -20, 52, 11, '#f2cf7a'); g.beginPath(); g.moveTo(-26, -22); g.bezierCurveTo(-24, -54, 24, -54, 26, -22); g.closePath(); shape('#f2cf7a'); g.fillStyle = '#ef4b4b'; g.fillRect(-24, -30, 48, 8); }
  });
}
function drawLine(s, t) {
  g.fillStyle = '#bfe3f7'; g.fillRect(0, 0, 1200, 750); g.fillStyle = '#e9dcc6'; g.fillRect(0, 236, 1200, 514); g.fillStyle = '#d9c9ae'; for (let j = 0; j < 4; j++) g.fillRect(0, 236 + j * 160, 1200, 5);
  const show = s.phase === 'show', gapOn = s.phase === 'gap';
  if (!show) s.crowd.forEach(p => { const q = placeOf(s, p); g.save(); if (p.off || gapOn && !p.me) g.globalAlpha = .22; if (gapOn && p.me) ball(q.x, q.y, 76, '#ffef9e', 6); for (const w of s.cfg.move && q.x < 70 ? [0, 1200] : s.cfg.move && q.x > 1130 ? [0, -1200] : [0]) person(q.x + w, q.y - 4, p, .98, s.cfg.move ? t * 6 + p.slot : 0); g.restore(); });
  topBar(`${s.cfg.name}  ${Math.min(s.round + 1, s.cfg.rounds)} / ${s.cfg.rounds}`, s.left);
  for (let i = 0; i < s.lives; i++) at(990 + i * 42, 32, 1, () => { g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-28, -6, -12, -22, 0, -8); g.bezierCurveTo(12, -22, 28, -6, 0, 14); shape('#ff5a7a', 0); });
  if (s.clues.length) { const n = s.clues.length, w = 1150 / n; s.clues.forEach((c, i) => { box(25 + i * w + 6, 84, w - 12, 118, 22, c.no ? '#ffe3e3' : '#fff'); text('목격자 ' + (i + 1), 25 + (i + .5) * w, 120, 20, '#6a76a8', 0); text(SAY[c.key][c.v][c.no ? 1 : 0], 25 + (i + .5) * w, 166, n > 3 ? 27 : 32, INK, 0); }); }
  else if (show) { box(410, 150, 380, 440, 26, '#fff', 7); text('이 사람을 찾아요', 600, 212, 38, INK, 0); person(600, 385, s.who, 2.3); box(450, 548, 300, 18, 9, '#dbe2f5', 0); g.fillStyle = '#ff5a5a'; g.beginPath(); g.roundRect(450, 548, Math.max(18, 300 * Math.min(1, s.pt / 2.8)), 18, 9); g.fill(); }
  else { box(330, 96, 540, 84, 24, '#fff'); text(gapOn ? '검거 완료!' : '아까 본 사람은 누구?', 600, 151, 38, INK, 0); }
}
