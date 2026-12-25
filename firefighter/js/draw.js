// 소방관 게임의 모든 그림 (캔버스에 그린다)
const INK = '#1d2747', TAU = Math.PI * 2;
const PEOPLE = [['#ffd9b5', '#4a332a', '#36b37e'], ['#f4c9a0', '#2e2a33', '#ffc531'], ['#ffe0c2', '#c96f2b', '#6cc4ff'], ['#e8b88c', '#2e2a33', '#f58bb0'], ['#ffdcb8', '#9a9aa5', '#a58be0']];
const WALLS = ['#f2b48c', '#a9c8e8', '#f5d27a', '#e59a9a', '#b7bccb', '#a9dcc8', '#c4b6ea', '#d8a27c'];
let g; // 지금 그리는 캔버스 문맥

function shape(fill, w = 5) { if (fill) { g.fillStyle = fill; g.fill(); } if (w) { g.lineWidth = w; g.strokeStyle = INK; g.stroke(); } }
function box(x, y, w, h, r, fill, line) { g.beginPath(); g.roundRect(x, y, w, h, r); shape(fill, line); }
function ball(x, y, r, fill, line) { g.beginPath(); g.arc(x, y, r, 0, TAU); shape(fill, line); }
function text(s, x, y, size, fill = '#fff', line = 8, align = 'center') {
  g.font = `900 ${size}px "Apple SD Gothic Neo","Pretendard","Noto Sans KR","Malgun Gothic",sans-serif`;
  g.textAlign = align; g.lineJoin = 'round';
  if (line) { g.lineWidth = line; g.strokeStyle = INK; g.strokeText(s, x, y); }
  g.fillStyle = fill; g.fillText(s, x, y);
}

function city(t, scroll = 0, lift = 0) {
  const sky = g.createLinearGradient(0, 0, 0, 640);
  sky.addColorStop(0, '#2b3f7e'); sky.addColorStop(.6, '#7a6fb5'); sky.addColorStop(1, '#ffb38a');
  g.fillStyle = sky; g.fillRect(0, 0, 1200, 750);
  g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(150, 130, 44, 0, TAU); g.fill();
  for (const [speed, color, base, seed] of [[.12, '#5a5f9e', 500, 7], [.3, '#444a85', 560, 3]]) {
    g.fillStyle = color;
    const off = (scroll * speed) % 120, first = Math.floor(scroll * speed / 120);
    for (let i = -1; i < 12; i++) { const h = 90 + ((i + first + 100) * seed * 37 % 150); g.fillRect(i * 120 - off, base - lift - h * (lift ? .6 : 1), 104, h + 120); }
  }
}

function flame(x, y, f, t, kind = 'normal', hurt = 0) {
  const s = (.42 + f / 100 * .75) * (1 + Math.sin(t * 9 + x) * .04), [out, mid, core] = kind === 'oil' ? ['#ffb400', '#ffd84a', '#fff6c2'] : kind === 'boss' ? ['#d6291f', '#ff6a2b', '#ffc531'] : ['#f0472b', '#ff8a2b', '#ffd84a'];
  g.save(); g.translate(x + (hurt ? Math.sin(t * 70) * 5 : 0), y + 46); g.scale(s, s);
  const w = k => Math.sin(t * 7 + x + k) * 9;
  const layer = (r, h, fill, line) => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-r * 1.35, 0, -r * 1.25, -h * .5, -r * .55 + w(1), -h * .72); g.quadraticCurveTo(-r * .3, -h * .5, -r * .18, -h * .62); g.quadraticCurveTo(0, -h * .85, w(2), -h); g.quadraticCurveTo(r * .35, -h * .72, r * .3, -h * .5); g.quadraticCurveTo(r * .55, -h * .55, r * .7 + w(3), -h * .75); g.bezierCurveTo(r * 1.3, -h * .4, r * 1.3, 0, 0, 0); shape(fill, line); };
  layer(56, 124, out, 5); layer(40, 82, mid, 0); layer(24, 46, core, 0);
  if (f > 22) { // 얼굴: 클수록 심술궂다
    const big = f > 60;
    for (const d of [-1, 1]) {
      ball(d * 17, -42, 10, '#fff', 3); ball(d * 17 + w(4) * .25, -41, 4.5, INK, 0);
      if (big) { g.beginPath(); g.moveTo(d * 29, -61); g.lineTo(d * 8, -51); shape(null, 6); }
    }
    g.beginPath(); if (hurt) g.arc(0, -18, 7, 0, TAU); else if (big) { g.arc(0, -27, 15, .1, Math.PI - .1); g.closePath(); } else g.arc(0, -25, 7, .2, Math.PI - .2); shape(hurt || big ? '#7a1420' : null, 4);
  }
  g.restore();
}

function person(x, y, look, t, wave = true, s = 1) {
  const [skin, hair, shirt] = PEOPLE[look];
  g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round';
  const a = wave ? Math.sin(t * 11) * 9 : 0;
  g.beginPath(); g.moveTo(-18, 14); g.lineTo(-34, -16 + a); g.moveTo(18, 14); g.lineTo(34, -16 - a); g.lineWidth = 15; g.strokeStyle = INK; g.stroke(); g.lineWidth = 8; g.strokeStyle = skin; g.stroke();
  box(-22, 4, 44, 42, 14, shirt, 4); ball(0, -14, 21, skin, 4);
  g.beginPath(); g.arc(0, -17, 22, Math.PI, 0); g.quadraticCurveTo(0, -27, -22, -17); shape(hair, 4);
  ball(-8, -12, 3, INK, 0); ball(8, -12, 3, INK, 0);
  g.beginPath(); if (wave) g.arc(0, -2, 5, 0, TAU); else g.arc(0, -7, 8, .2, Math.PI - .2); shape(wave ? '#7a1420' : null, 3);
  g.restore();
}

// 소방차. (x, y)는 바퀴가 닿는 왼쪽 아래
function truck(x, y, t, aim, water = 100, moving = 0) {
  g.save(); g.translate(x, y + (moving ? Math.sin(t * 30) * 2 : 0)); g.lineJoin = 'round';
  const blink = Math.floor(t * 7) % 2;
  box(0, -104, 172, 82, 10, '#e8433a'); box(168, -118, 82, 96, 16, '#e8433a'); box(186, -104, 50, 38, 8, '#bfe8ff', 4);
  box(-4, -36, 262, 16, 6, '#fff', 4); box(14, -92, 134, 44, 8, '#22315f', 4);
  g.save(); g.beginPath(); g.roundRect(18, -88, 126, 36, 5); g.clip(); g.fillStyle = water < 30 ? '#ff9b6b' : '#6cc4ff'; g.fillRect(18, -88, 126 * water / 100, 36); g.restore();
  text('119', 81, -60, 26, '#fff', 6);
  box(178, -134, 24, 16, 5, blink ? '#ff5a4d' : '#8c1d1d', 4); box(206, -134, 24, 16, 5, blink ? '#23408f' : '#5aa2ff', 4);
  for (const wx of [44, 206]) { ball(wx, -14, 24, '#2a3150', 5); ball(wx, -14, 9, '#cfd5e4', 4); if (moving) { g.save(); g.translate(wx, -14); g.rotate(t * 18); g.beginPath(); g.moveTo(-16, 0); g.lineTo(16, 0); shape(null, 4); g.restore(); } }
  if (aim !== null) { g.save(); g.translate(130, -112); ball(0, 0, 17, '#cfd5e4', 5); g.rotate(aim); box(0, -10, 58, 20, 6, '#ffc531', 5); g.restore(); }
  g.restore();
}

function car(x, y, color, kind, fly = 0) {
  g.save(); g.translate(x, y - fly * 90); g.rotate(fly * 1.2);
  if (kind === 'cone') { g.beginPath(); g.moveTo(-26, 30); g.lineTo(-7, -30); g.lineTo(7, -30); g.lineTo(26, 30); g.closePath(); shape('#ff8a2b'); box(-34, 26, 68, 12, 4, '#ff8a2b', 4); box(-14, -4, 28, 12, 2, '#fff', 0); }
  else { const c = ['#6cc4ff', '#ffc531', '#8fd48a', '#c4a3ec', '#fff'][color]; box(-38, -40, 74, 38, 14, '#bfe8ff'); box(-66, -14, 132, 38, 14, c); ball(-36, 24, 15, '#2a3150', 4); ball(38, 24, 15, '#2a3150', 4); ball(-60, 2, 6, '#ff5a4d', 3); }
  g.restore();
}
function coin(x, y, t) { g.save(); g.translate(x, y); g.scale(Math.cos(t * 4) * .35 + .65, 1); ball(0, 0, 19, '#ffc531', 5); g.restore(); }

function drawDrive(d, t) {
  city(t, d.pos, 270);
  g.fillStyle = '#7e8fb0'; g.fillRect(0, 270, 1200, 28); g.fillStyle = '#4a5273'; g.fillRect(0, 298, 1200, 352); g.fillStyle = '#7e8fb0'; g.fillRect(0, 650, 1200, 100);
  g.fillStyle = '#fff'; for (const y of [408, 528]) for (let i = -1; i < 11; i++) g.fillRect(i * 130 - d.pos % 130, y, 70, 9);
  for (let l = 0; l < 3; l++) {
    for (const o of d.things) { const x = o.x - d.pos; if (o.lane !== l || x < -200 || x > 1350 || o.gone && !o.fly) continue; o.kind === 'coin' ? coin(x, LANES[l], t + o.x) : car(x, LANES[l], o.color, o.kind, o.fly || 0); }
    if (Math.abs(LANES[l] - d.y) <= 60) truck(90, d.y + 42, t, null, 100, 1);
  }
  if (d.speed > 600) { g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 9; i++) g.fillRect((i * 331 - d.pos * 1.7 % 1500 + 1500) % 1500 - 150, 306 + i * 37, 100, 4); }
  box(300, 24, 600, 26, 13, '#fff', 5); g.fillStyle = '#e8433a'; g.beginPath(); g.roundRect(304, 28, Math.max(18, 592 * Math.min(1, d.pos / d.end)), 18, 9); g.fill();
}

function building(s, t) {
  const { x0, roof, cfg } = s, w = cfg.cols * CW, wall = WALLS[(s.n - 1) % WALLS.length];
  box(x0 - 12, roof - 14, w + 24, GROUND - roof + 14, 8, wall, 6); box(x0 - 24, roof - 26, w + 48, 26, 8, '#fff', 6);
  for (const c of s.cells) {
    const x = c.x - 56, y = c.y - 44;
    box(x, y, 112, 88, 8, c.f > 0 ? '#5a2430' : c.wet > 0 ? '#9fd6f2' : '#2f3d6e', 5);
    if (c.f <= 0) { g.beginPath(); g.moveTo(c.x, y); g.lineTo(c.x, y + 88); g.moveTo(x, c.y); g.lineTo(x + 112, c.y); shape(null, 4); }
  }
  for (const c of s.cells) {
    const p = s.people.find(p => p.cell === c && p.state === 'wait');
    if (c.f > 0) flame(c.x + (p ? 24 : 0), c.y, c.f, t, c.kind);
    if (p) {
      person(c.x - (c.f > 0 ? 22 : 0), c.y + 6, p.look, t);
      const ok = c.f <= 25, a = Math.max(0, p.air / 100);
      g.beginPath(); g.arc(c.x + 44, c.y - 36, 17, 0, TAU); shape('#fff', 4); g.beginPath(); g.moveTo(c.x + 44, c.y - 36); g.arc(c.x + 44, c.y - 36, 15, -Math.PI / 2, -Math.PI / 2 + TAU * a); g.fillStyle = a < .35 ? '#e8433a' : '#36b37e'; g.fill();
      if (ok && !s.queue.includes(p) && !(s.ladder && s.ladder.p === p)) { const k = 1 + Math.sin(t * 9) * .09; g.save(); g.translate(c.x, c.y - 62); g.scale(k, k); box(-44, -23, 88, 40, 12, '#ffc531', 4); g.beginPath(); g.moveTo(-9, 17); g.lineTo(0, 30); g.lineTo(9, 17); shape('#ffc531', 4); text('톡!', 0, 7, 25, INK, 0); g.restore(); }
    }
    if (c.kind === 'elec' && s.power && c.f > 0) { g.beginPath(); g.moveTo(c.x + 44, c.y - 34); g.lineTo(c.x + 26, c.y - 4); g.lineTo(c.x + 40, c.y - 4); g.lineTo(c.x + 30, c.y + 24); g.lineTo(c.x + 58, c.y - 12); g.lineTo(c.x + 44, c.y - 12); g.closePath(); shape(Math.floor(t * 8) % 2 ? '#fff' : '#ffe14a', 4); }
  }
}

function drawScene(s, t, input) {
  city(t); g.fillStyle = '#4a5273'; g.fillRect(0, GROUND, 1200, 110); g.fillStyle = '#7e8fb0'; g.fillRect(0, GROUND, 1200, 12);
  building(s, t);
  if (s.breaker) { const b = s.breaker, k = s.power ? 1 + Math.sin(t * 8) * .06 : 1; g.save(); g.translate(b.x, b.y); g.scale(k, k); box(-32, -44, 64, 88, 8, s.power ? '#ffe14a' : '#9aa3bd', 5); box(-9, s.power ? -28 : 2, 18, 28, 5, s.power ? '#e8433a' : '#36b37e', 4); if (s.power) text('톡!', 0, -58, 28, '#ffe14a', 7); g.restore(); }
  for (const q of s.gas) if (!q.gone) {
    const hot = q.heat / 100, sh = hot > .6 ? Math.sin(t * 50) * 4 * hot : 0;
    g.save(); g.translate(q.x + sh, q.y); box(-12, -58, 24, 16, 4, '#cfd5e4', 4); box(-28, -44, 56, 88, 20, `rgb(${120 + 125 * hot},${170 - 110 * hot},${190 - 140 * hot})`, 5);
    g.beginPath(); g.arc(0, 0, 18, 0, TAU); shape('#fff', 4); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 16, -Math.PI / 2, -Math.PI / 2 + TAU * hot); g.fillStyle = hot > .6 ? '#e8433a' : '#ff9b3d'; g.fill(); g.restore();
    if (hot > .6) text('!', q.x, q.y - 70, 44, '#ff5a4d', 8);
  }
  if (s.boss) {
    const b = s.boss; flame(b.x, b.y + 6, 145, t, 'boss', b.hurt);
    const top = b.y - 118; g.beginPath(); g.moveTo(b.x - 34, top + 40); g.lineTo(b.x - 40, top); g.lineTo(b.x - 15, top + 19); g.lineTo(b.x, top - 9); g.lineTo(b.x + 15, top + 19); g.lineTo(b.x + 40, top); g.lineTo(b.x + 34, top + 40); g.closePath(); shape('#ffc531', 5);
    box(s.x0, 78, s.cfg.cols * CW, 24, 12, '#fff', 5); g.fillStyle = '#ff6a2b'; g.beginPath(); g.roundRect(s.x0 + 4, 82, Math.max(12, (s.cfg.cols * CW - 8) * b.hp / b.max), 16, 8); g.fill();
  }
  // 사다리
  if (s.ladder) {
    const l = s.ladder, u = l.t < l.T ? l.t / l.T : 2 - l.t / l.T, ax = 120, ay = 526, tx = l.p.cell.x - 60, ty = l.p.cell.y + 34, len = Math.hypot(tx - ax, ty - ay) * Math.max(.05, u);
    g.save(); g.translate(ax, ay); g.rotate(Math.atan2(ty - ay, tx - ax)); g.beginPath(); g.moveTo(0, -11); g.lineTo(len, -11); g.moveTo(0, 11); g.lineTo(len, 11); for (let i = 16; i < len; i += 26) { g.moveTo(i, -11); g.lineTo(i, 11); } g.lineWidth = 11; g.strokeStyle = INK; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(); g.restore();
    const ex = ax + (tx - ax) * u, ey = ay + (ty - ay) * u; if (l.p.state === 'ride') person(ex + 14, ey - 36, l.p.look, t, false, .85); box(ex - 18, ey - 14, 66, 38, 8, '#ffc531', 5);
  }
  const aim = input.x === undefined ? -.6 : Math.atan2(input.y - 90 - NOZZLE.y, input.x - NOZZLE.x);
  truck(82, GROUND + 14, t, aim, s.water);
  s.people.filter(p => p.state === 'safe' && !p.faint).slice(0, s.saved).forEach((p, i) => person(34 + i * 30, 604, p.look, t + i, false, .62));
  // 물줄기
  g.lineCap = 'round'; g.lineJoin = 'round';
  const path = s.drops.filter(d => d.x);
  if (path.length > 1) for (const [w, c] of [[24, INK], [16, input.tool === 'foam' ? '#fff3cf' : '#4fb4ff'], [6, '#fff']]) {
    g.beginPath(); path.forEach((d, i) => { const q = path[i - 1]; q && Math.hypot(q.x - d.x, q.y - d.y) < 110 ? g.lineTo(d.x, d.y) : g.moveTo(d.x, d.y); });
    if (input.spray && !s.dry) g.lineTo(NOZZLE.x, NOZZLE.y);
    g.lineWidth = w; g.strokeStyle = c; g.stroke();
  }
  for (const d of s.drops) if (d.x) { const u = d.t / d.T; ball(d.x, d.y, (d.tool === 'foam' ? 13 : 9) + u * 5, d.tool === 'foam' ? '#fffbe8' : '#4fb4ff', 0); ball(d.x - 2, d.y - 3, 5, d.tool === 'foam' ? '#ffffff' : '#c8ebff', 0); }
  for (const b of s.balls) { flame(b.x, b.y - 10, 30, t, 'boss'); }
  if (s.heliT > 0) heli(1400 - (2.6 - s.heliT) / 2.6 * 1700, 130, t, s.heliT < 1.9 && s.heliT > .5);
  // 위쪽 표시
  text(s.cfg.name, 28, 52, 34, '#fff', 8, 'left');
  box(420, 22, 360, 34, 17, '#fff', 5); g.fillStyle = s.health > 60 ? '#36b37e' : s.health > 30 ? '#ffb400' : '#e8433a'; if (s.health > 0) { g.beginPath(); g.roundRect(425, 27, Math.max(20, 350 * s.health / 100), 24, 12); g.fill(); }
  text('건물', 600, 48, 22, '#fff', 6);
  const left = s.calls.length + waiting(s).length + (s.ladder ? 1 : 0);
  person(1010, 42, 0, 0, false, .5); text(`${s.saved}명 구조`, 1036, 52, 28, '#fff', 7, 'left');
  if (s.combo > 1) { const k = 1 + Math.max(0, s.comboT - 2.8); g.save(); g.translate(250, 260); g.scale(k, k); g.rotate(-.08); text(`${s.combo}연속!`, 0, 0, 58, '#ffd84a', 12); g.restore(); }
  if (s.dry) text('물 채우는 중', 210, 470, 28, '#6cc4ff', 8);
}
function heli(x, y, t, pour) {
  g.save(); g.translate(x, y); g.lineJoin = 'round';
  if (pour) { g.fillStyle = 'rgba(79,180,255,.75)'; for (let i = 0; i < 46; i++) { const u = (t * 2.4 + i * .137) % 1; g.fillRect(-90 + (i * 53 % 190) + u * 60, 60 + u * 560, 8, 34); } }
  g.beginPath(); g.moveTo(40, -14); g.lineTo(170, -26); g.lineTo(170, -4); g.lineTo(40, 18); shape('#e8433a'); ball(170, -16, 18, '#fff', 4);
  g.beginPath(); g.ellipse(0, 0, 84, 48, 0, 0, TAU); shape('#e8433a'); g.beginPath(); g.ellipse(-42, -6, 34, 28, 0, 0, TAU); shape('#bfe8ff', 4); text('119', 26, 14, 28, '#fff', 6);
  box(-34, 52, 72, 40, 8, '#ffc531'); g.beginPath(); g.ellipse(0, -58, 150 * Math.abs(Math.cos(t * 40)) + 12, 7, 0, 0, TAU); shape('#cfd5e4', 4); g.beginPath(); g.moveTo(0, -52); g.lineTo(0, -44); shape(null, 8); g.restore();
}
