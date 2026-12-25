// 의사 게임의 모든 그림 (캔버스에 그린다)
const INK = '#103f4c', TAU = Math.PI * 2, CX = 600, CY = 412;
const LOOKS = [['#ffd9b5', '#5a3b2e', '#ff8a5c'], ['#f2c39a', '#2f2a3a', '#5cb8f0'], ['#ffd9b5', '#d98f45', '#a98bf0'], ['#d8a078', '#3a2a28', '#ffc531'], ['#f6cda6', '#8a4a32', '#59c98d'], ['#ffd9b5', '#2f2a3a', '#ff7eb0']]; // 피부, 머리, 옷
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



const line = (p, c, w, dash) => { g.setLineDash(dash || []); g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.strokeStyle = c; g.lineWidth = w; g.stroke(); g.setLineDash([]); };
const limb = (p, c, w) => { line(p, INK, w + 12); line(p, c, w); };
function heartPath(z) { g.beginPath(); g.moveTo(0, 62 * z); g.bezierCurveTo(-120 * z, -14 * z, -62 * z, -98 * z, 0, -36 * z); g.bezierCurveTo(62 * z, -98 * z, 120 * z, -14 * z, 0, 62 * z); }
function heart(x, y, z, on) { at(x, y, 1, () => { heartPath(z); shape(on ? '#ff5470' : '#2f6b78', 4); }); }
// ── 환자. mood: sick, happy ──
function patient(look, mood, t, spot) {
  const [skin, hair, shirt] = LOOKS[look], up = mood === 'happy';
  limb([[-36, 112], [-36, 232]], skin, 40); limb([[36, 112], [36, 232]], skin, 40); for (const d of [-1, 1]) oval(d * 44, 254, 38, 20, '#fff');
  if (up) { limb([[-70, -50], [-128, -120]], skin, 32); limb([[70, -50], [128, -120]], skin, 32); } else { limb([[-72, -48], [-106, 62]], skin, 32); limb([[72, -48], [106, 62]], skin, 32); }
  box(-76, -78, 152, 210, 40, shirt); box(-72, 104, 68, 72, 14, '#4f6fb5', 6); box(4, 104, 68, 72, 14, '#4f6fb5', 6); box(-76, 98, 152, 34, 14, '#4f6fb5', 6); box(-24, -96, 48, 32, 10, skin, 0);
  if (look % 2 === 0) for (const d of [-1, 1]) ball(d * 92, -178, 34, hair);
  oval(0, -178, 100, 92, hair); for (const d of [-1, 1]) oval(d * 88, -166, 15, 20, skin); oval(0, -162, 84, 76, skin);
  g.beginPath(); g.moveTo(-84, -170); g.quadraticCurveTo(-70, -252, 0, -252); g.quadraticCurveTo(70, -252, 84, -170); g.quadraticCurveTo(40, -190, 16, -218); g.quadraticCurveTo(-20, -186, -84, -170); shape(hair, 5);
  for (const d of [-32, 32]) { if (up) { g.beginPath(); g.arc(d, -156, 11, Math.PI, 0); shape(null, 6); } else { if (t % 3.2 < .12) line([[d - 9, -160], [d + 9, -160]], INK, 6); else ball(d, -160, 8, INK, 0); line([[d - 11, d < 0 ? -176 : -184], [d + 11, d < 0 ? -184 : -176]], INK, 5); } ball(d * 1.6, -138, 11, 'rgba(255,100,120,.45)', 0); }
  g.beginPath(); if (up) { g.arc(0, -138, 17, 0, Math.PI); g.closePath(); shape('#e0475f', 5); } else { g.arc(0, -116, 13, Math.PI + .3, -.3); shape(null, 5); }
  if (spot && !up) { const k = (t * 1.4) % 1; g.beginPath(); g.arc(spot[0], spot[1], 16 + k * 26, 0, TAU); g.lineWidth = 7; g.strokeStyle = `rgba(255,60,80,${1 - k})`; g.stroke(); }
}
// ── 세균 ──
function bug(i, z, t, spikes, mad = true) {
  const c = BUGS[i][1], n = [8, 7, 9, 10, 12, 10, 8, 14][i], len = spikes ? 21 : i > 2 ? 9 : 5; g.save(); g.scale(z, z);
  for (let k = 0; k < n; k++) { const a = k * TAU / n + Math.sin(t * 3) * .1, r = 27 + len; line([[Math.cos(a) * 22, Math.sin(a) * 22], [Math.cos(a) * r, Math.sin(a) * r]], INK, spikes ? 12 : 11); if (spikes) line([[Math.cos(a) * 22, Math.sin(a) * 22], [Math.cos(a) * r, Math.sin(a) * r]], '#fff', 4); else ball(Math.cos(a) * r, Math.sin(a) * r, i > 2 ? 7 : 6, c, 4); }
  oval(0, 0, 29, 27 + Math.sin(t * 5) * 1.5, spikes ? '#ff4a4a' : c, 5); for (const d of [-10, 10]) { ball(d, -3, 7, '#fff', 0); ball(d + Math.sin(t * 2) * 2, -2, 3.6, INK, 0); if (mad) line([[d - 7, d < 0 ? -14 : -9], [d + 7, d < 0 ? -9 : -14]], INK, 4); }
  g.beginPath(); g.arc(0, 11, 7, 0, Math.PI); g.closePath(); shape('#fff', 3); if (i === 7) { g.beginPath(); g.moveTo(-22, -24); g.lineTo(-25, -47); g.lineTo(-10, -35); g.lineTo(0, -52); g.lineTo(10, -35); g.lineTo(25, -47); g.lineTo(22, -24); g.closePath(); shape('#ffc531', 4); } g.restore();
}
function cellMan(x, y, r, t, dizzy, happy) { at(x, y, r / 36, () => { g.beginPath(); for (let k = 0; k <= 24; k++) { const a = k * TAU / 24, q = 36 + Math.sin(a * 5 + t * 6) * 2.4; g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); shape('#fff', 5); g.beginPath(); g.arc(0, -10, 36, Math.PI + .15, -.15); g.quadraticCurveTo(0, -24, -35, -15); shape('#3f8fe8', 4); ball(0, -32, 6, '#ffd43b', 3); for (const d of [-12, 12]) { if (dizzy) { line([[d - 5, -3], [d + 5, 7]], INK, 4); line([[d + 5, -3], [d - 5, 7]], INK, 4); } else ball(d, 2, 5, INK, 0); } g.beginPath(); g.arc(0, 12, happy ? 10 : 7, 0, Math.PI); g.closePath(); shape('#ff7a8a', 3); }); }
function antibody(x, y, z = 1) { at(x, y, z, () => { const p = [[[0, 18], [0, 0], [-12, -16]], [[0, 0], [12, -16]]]; p.forEach(q => line(q, INK, 13)); p.forEach(q => line(q, '#ffe25a', 6)); }); }
// ── 뼈 ──
function boneShape([k, , , L, W], ghost) {
  const c = ghost ? '#1d5668' : '#f4fbff', o = ghost ? 5 : 5, S = f => { if (ghost) g.setLineDash([10, 8]); f(); g.setLineDash([]); }, st = () => { g.fillStyle = c; g.fill(); g.lineWidth = o; g.strokeStyle = ghost ? '#8fd0e0' : INK; g.stroke(); };
  S(() => {
    if (k === 'long') { const h = L / 2, w = W / 2, e = w * 1.15; g.beginPath(); g.moveTo(-w * .7, -h + e); g.lineTo(-w * .7, h - e); g.arc(-e * .8, h - e * .6, e * .8, -Math.PI / 2, Math.PI / 2, true); g.arc(e * .8, h - e * .6, e * .8, Math.PI / 2, -Math.PI / 2, true); g.lineTo(w * .7, -h + e); g.arc(e * .8, -h + e * .6, e * .8, Math.PI / 2, -Math.PI / 2, true); g.arc(-e * .8, -h + e * .6, e * .8, -Math.PI / 2, Math.PI / 2, true); g.closePath(); st(); }
    if (k === 'cap') { g.beginPath(); g.ellipse(0, 0, 25, 27, 0, 0, TAU); st(); }
    if (k === 'hand') { for (let i = 0; i < 5; i++) { g.save(); g.rotate((2 - i) * .3); g.beginPath(); g.roundRect(-8, 4, 16, i === 0 || i === 4 ? 46 : 62, 8); st(); g.restore(); } g.beginPath(); g.roundRect(-32, -46, 64, 56, 20); st(); }
    if (k === 'foot') { g.beginPath(); g.moveTo(-42, -28); g.lineTo(-2, -28); g.quadraticCurveTo(20, -4, 60, 4); g.quadraticCurveTo(70, 28, 48, 30); g.lineTo(-40, 30); g.quadraticCurveTo(-58, 4, -42, -28); g.closePath(); st(); if (!ghost) for (const x of [16, 34, 50]) line([[x, 12], [x, 27]], INK, 4); }
    if (k === 'skull') { g.beginPath(); g.moveTo(-26, 52); g.lineTo(-28, 32); g.bezierCurveTo(-78, 10, -58, -56, 0, -56); g.bezierCurveTo(58, -56, 78, 10, 28, 32); g.lineTo(26, 52); g.closePath(); st(); if (!ghost) { for (const d of [-22, 22]) ball(d, -2, 13, INK, 0); g.beginPath(); g.moveTo(0, 14); g.lineTo(-6, 25); g.lineTo(6, 25); g.closePath(); g.fillStyle = INK; g.fill(); for (const x of [-11, 0, 11]) line([[x, 38], [x, 50]], INK, 3); } }
    if (k === 'ribs' || k === 'ribs2') { const d = k === 'ribs' ? -1 : 1; for (let i = 0; i < 4; i++) { const y = -58 + i * 36, w = [44, 54, 56, 46][i]; const q = () => { g.beginPath(); g.moveTo(-d * 40, y); g.bezierCurveTo(d * w, y - 20, d * w, y + 26, -d * 26, y + 26); }; q(); g.lineWidth = 17; g.strokeStyle = ghost ? '#8fd0e0' : INK; g.stroke(); q(); g.lineWidth = 9; g.strokeStyle = c; g.stroke(); } }
    if (k === 'spine') for (let i = 0; i < 8; i++) { g.beginPath(); g.roundRect(-17, -122 + i * 31, 34, 25, 8); st(); }
    if (k === 'pelvis') { g.beginPath(); g.moveTo(0, -20); g.bezierCurveTo(-30, -56, -92, -48, -84, -8); g.bezierCurveTo(-74, 30, -40, 46, 0, 24); g.bezierCurveTo(40, 46, 74, 30, 84, -8); g.bezierCurveTo(92, -48, 30, -56, 0, -20); st(); if (!ghost) for (const d of [-34, 34]) ball(d, 8, 10, INK, 0); }
  });
}
function clinic(t) { g.fillStyle = '#9fe0d6'; g.fillRect(-20, -20, 1240, 790); g.fillStyle = '#aee8df'; for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) g.fillRect(i * 100, 50 + j * 100, 100, 100); }
function toolIcon(k) {
  if (k === 'find') { line([[-24, -40], [-24, -8], [0, 12], [24, -8], [24, -40]], INK, 15); line([[-24, -40], [-24, -8], [0, 12], [24, -8], [24, -40]], '#5b6f8c', 6); line([[0, 12], [0, 26]], INK, 12); ball(0, 34, 17, '#d8e4ee', 6); ball(0, 34, 7, '#ff5470', 0); }
  if (k === 'germ') cellMan(0, 2, 38, 1); if (k === 'beat') at(0, 8, .5, () => { heartPath(1); shape('#ff5470', 10); });
  if (k === 'bone') { g.save(); g.rotate(.7); boneShape(['long', 0, 0, 92, 24]); g.restore(); } if (k === 'shoot') antibody(0, 4, 2);
}
const TELL = { find: '아픈 곳을 찾아요', germ: '끌어서 세균을 냠냠!', beat: '박자에 맞춰 톡!', bone: '뼈를 끌어 맞춰요', shoot: '좌우로 밀어 쏴요', none: '다 나았어요!' };
function topBar(s) {
  g.fillStyle = INK; g.fillRect(-20, -20, 1240, 80); text(s.cfg.name, 600, 41, 30, '#fff', 0);
  const L = Math.max(0, Math.ceil(s.left)), c = L < 11 ? '#ff9aa8' : '#fff', n = s.cfg.list.length; ball(36, 30, 21, c, 0); at(36, 30, 1, () => { g.beginPath(); g.moveTo(0, -11); g.lineTo(0, 0); g.lineTo(8, 5); shape(null, 4); }); text(`${L}초`, 68, 41, 32, c, 0, 'left'); text(`환자 ${Math.min(n, s.served + (s.phase === 'bye' ? 0 : 1))}/${n}`, 190, 40, 25, '#fff', 0, 'left');
  for (let i = 0; i < n * 3; i++) heart(806 + i * 33 + (i >= s.cfg.need ? 14 : 0), 32, .21, i < s.hearts);
}
function sideCards(s, t) {
  const p = s.now, bye = s.phase === 'bye';
  box(18, 74, 282, 380, 22, '#fff', 6); box(32, 88, 254, 230, 14, '#d9f5f0', 4); g.save(); g.beginPath(); g.roundRect(34, 90, 250, 226, 12); g.clip(); at(159, 296, .72, () => patient(s.look, bye ? 'happy' : 'sick', t)); g.restore();
  text(bye ? '고맙습니다!' : s.cfg.tell ? s.sick.say : '으앙, 아야야…', 159, 362, 27, INK, 0); const n = s.steps.length; s.steps.forEach((k, i) => { const x = 159 + (i - (n - 1) / 2) * 76, on = i === s.si && !bye; ball(x, 412, on ? 32 : 28, i < s.si || bye ? '#8ee0a8' : on ? '#ffe37a' : '#e2eef0', on ? 6 : 4); at(x, 412, .42, () => toolIcon(k)); });
  box(900, 74, 290, 250, 22, '#fff', 6); if (p.k !== 'none') at(1045, 168, 1.5, () => toolIcon(p.k)); else heart(1045, 178, 1, true); text(TELL[p.k], 1045, 296, 29, INK, 0);
  const v = { find: () => p.charge, germ: () => 1 - p.germs.length / p.total, beat: () => p.i / p.n, bone: () => p.put.filter(Boolean).length / p.put.length, shoot: () => p.boss ? 1 - p.boss.hp / p.boss.max : (p.made - p.virus.length) / p.total, none: () => 1 }[p.k](), c = { germ: () => `${p.germs.length}마리 남음`, beat: () => `${p.i} / ${p.n}번`, bone: () => `${p.put.filter(Boolean).length} / ${p.put.length}개`, shoot: () => p.boss ? '대왕의 힘' : `${p.total - p.made + p.virus.length}마리 남음` }[p.k];
  if (c) { box(900, 340, 290, 114, 22, '#fff', 6); text(c(), 1045, 382, 28, INK, 0); const q = p.k === 'shoot' && p.boss ? 1 - v : v; box(918, 402, 254, 30, 15, '#dff0f2', 4); if (q > .03) { g.fillStyle = p.boss ? '#7d5be0' : '#46c98a'; g.beginPath(); g.roundRect(921, 405, 248 * q, 24, 12); g.fill(); } }
}
function hospital(s, t) {
  clinic(t); const p = s.now, bye = s.phase === 'bye', X = 318, Y = 74, W = 564, H = 676; g.save(); g.beginPath(); g.roundRect(X, Y, W, H + 40, 36); g.clip(); g.translate(CX, CY);
  if (p.k === 'find' || bye) {
    g.fillStyle = bye ? '#fff3c9' : '#e9fbf8'; g.fillRect(-290, -345, 580, 700); if (bye) { g.save(); g.rotate(t * .3); g.fillStyle = '#ffe48f'; for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); g.beginPath(); g.moveTo(0, 0); g.lineTo(-70, -620); g.lineTo(70, -620); g.fill(); } g.restore(); } else { g.fillStyle = '#c9ece6'; g.fillRect(-290, 266, 580, 100); }
    at(0, bye ? -Math.abs(Math.sin(t * 8)) * 26 : 0, 1, () => patient(s.look, bye ? 'happy' : 'sick', t, s.cfg.tell && p.t > 2.5 ? s.sick.spot : null));
    if (!bye) { const c = p.heat > .86 ? '#ff4a5e' : p.heat > .6 ? '#ff9a3d' : '#5cb8f0', k = t * (1.2 + p.heat * 4) % 1; if (p.heat) { g.beginPath(); g.arc(p.x, p.y, 34 + k * 40, 0, TAU); g.lineWidth = 8; g.strokeStyle = c; g.globalAlpha = 1 - k; g.stroke(); g.globalAlpha = 1; } line([[p.x, p.y], [p.x + 40, p.y + 90], [290, 330]], INK, 15); line([[p.x, p.y], [p.x + 40, p.y + 90], [290, 330]], '#5b6f8c', 6); ball(p.x, p.y, 34, '#d8e4ee', 7); ball(p.x, p.y, 20, c, 0); if (p.charge > 0) { g.beginPath(); g.arc(p.x, p.y, 46, -TAU / 4, -TAU / 4 + TAU * Math.min(1, p.charge)); g.lineWidth = 12; g.strokeStyle = '#46c98a'; g.stroke(); } }
  } else if (p.k === 'germ') {
    g.fillStyle = '#ff9d9d'; g.fillRect(-290, -345, 580, 700); g.fillStyle = '#ffb3ae'; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(Math.sin(i * 2.3) * 230, -300 + i * 47, 62, 40, i, 0, TAU); g.fill(); } for (let i = 0; i < 7; i++) { const x = (i * 97 + t * 26) % 640 - 320, y = Math.sin(i * 1.9 + t * .5) * 250; oval(x, y, 23, 17, 'rgba(226,64,84,.55)', 0); oval(x, y, 11, 7, 'rgba(255,150,150,.6)', 0); }
    p.germs.forEach(q => at(q.x, q.y, 1, () => bug(q.spiky ? 5 : s.sick.bug, q.r / 26, t + q.ph, spikesOut(q, p.t)))); cellMan(p.cell.x + (p.stun ? Math.sin(t * 50) * 4 : 0), p.cell.y, p.cell.r, t, p.stun > 0, p.stun === 0);
  } else if (p.k === 'beat') {
    g.fillStyle = '#7a2342'; g.fillRect(-290, -345, 580, 700); const u = (p.t - p.t0) / p.P, near = u - Math.round(u), puls = Math.exp(-Math.abs(near) * 9) * .13; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 0, 190 + i * 70, 0, TAU); g.lineWidth = 3; g.strokeStyle = 'rgba(255,140,160,.25)'; g.stroke(); }
    for (const d of [-1, 1]) limb([[d * 30, -80], [d * 44, -200], [d * 130, -290]], d < 0 ? '#5aa9f0' : '#ff6a80', 34); at(0, 0, 1.75 + puls, () => { heartPath(1); shape('#ff5470', 6); oval(-42, -36, 14, 20, 'rgba(255,255,255,.45)', 0); for (const d of [-17, 17]) ball(d, -8, 5, INK, 0); g.beginPath(); g.arc(0, 6, 9, 0, Math.PI); shape(null, 4); });
    g.beginPath(); g.arc(0, 0, 158, 0, TAU); g.lineWidth = 9; g.strokeStyle = '#fff'; g.setLineDash([16, 12]); g.stroke(); g.setLineDash([]);
    for (let i = p.i; i < Math.min(p.n, p.i + 2); i++) { const e = p.t0 + i * p.P - p.t; if (e < p.P * 1.5 && e > -.36) { g.beginPath(); g.arc(0, 0, Math.max(120, 158 + e * 170), 0, TAU); g.lineWidth = 15; g.strokeStyle = Math.abs(e) < .13 ? '#8effb0' : i === p.i ? '#ffd43b' : 'rgba(255,212,59,.35)'; g.stroke(); } } if (p.t < p.t0 - .3) text('준비…', 0, 262, 50, '#fff', 11);
  } else if (p.k === 'bone') {
    g.fillStyle = '#123f52'; g.fillRect(-290, -345, 580, 700); g.fillStyle = 'rgba(120,210,235,.1)'; g.fillRect(-120, -345, 240, 700); for (let i = -5; i < 6; i++) line([[-290, i * 60], [290, i * 60]], 'rgba(120,210,235,.12)', 2);
    p.slots.forEach((b, i) => { if (!p.put[i]) at(b[1], b[2], 1, () => boneShape(b, true)); }); p.pieces.forEach(b => { if (b.on >= 0 || !(s.hold && s.hold.b === b)) at(b.x, b.y, b.on >= 0 ? 1 : p.slots[b.i][3] > 180 ? .8 : .88, () => boneShape(p.slots[b.i])); }); if (s.hold && s.hold.b) at(s.hold.b.x, s.hold.b.y, 1, () => boneShape(p.slots[s.hold.b.i]));
  } else if (p.k === 'shoot') {
    g.fillStyle = '#b63a56'; g.fillRect(-290, -345, 580, 700); g.fillStyle = '#c64a64'; for (let i = 0; i < 9; i++) { const y = (i * 90 + t * 60) % 800 - 390; g.beginPath(); g.ellipse(Math.sin(i * 2.1) * 200, y, 46, 30, i, 0, TAU); g.fill(); } g.fillStyle = '#ff9fae'; g.fillRect(-290, 262, 580, 90); line([[-290, 262], [290, 262]], INK, 6);
    p.shots.forEach(q => antibody(q.x, q.y)); p.virus.forEach(q => at(q.x, q.y, 1, () => bug(p.boss ? 4 : s.sick.bug, 1.05, t + q.ph))); if (p.boss && p.boss.hp > 0) at(p.boss.x, p.boss.y, 1, () => bug(7, 2.5 + Math.sin(t * 6) * .06, t)); cellMan(p.x, 246, 40, t, false, true); antibody(p.x, 196, 1.2);
  }
  g.restore(); g.beginPath(); g.roundRect(X, Y, W, H + 40, 36); shape(null, 7); sideCards(s, t); topBar(s);
}
