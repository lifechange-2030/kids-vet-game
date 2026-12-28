// 미용실 게임의 모든 그림 (캔버스에 그린다)
const INK = '#3b2456', TAU = Math.PI * 2;
const DYE = ['#ff6fa8', '#45b4f2', '#a06bea', '#3fcf9a', '#ffd43b', '#453a52', '#e08a35', '#9a623e', '#c9654a'], SHADE = ['#e04f8b', '#2596d8', '#8450d0', '#27b17f', '#eeb916', '#322a3e', '#c56f1f', '#7e4d2e', '#ac4d35'];
const SKIN = ['#ffd9b5', '#f2c39a', '#d8a078'], CAPE = ['#8fd8f7', '#ffb3c9', '#bfe8a8', '#ffd98a'], ACC = ['리본', '별핀', '왕관'];
const CX = 600, CY = 262, PHOTO = { x: 159, y: 198, s: .56 }, DONE = { x: 159, y: 590 };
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


// ── 머리카락 한 올: 색이 바뀌는 곳마다 나눠 그린다 ──
function strandPath(h, from, to) {
  if (h.curl < .06) { g.moveTo(h.x, from); g.lineTo(h.x, to); return; }
  const a = 8 * h.curl, X = y => h.x + Math.sin((y - h.root) / 9) * a * Math.min(1, (y - h.root) / 60);
  g.moveTo(X(from), from); for (let y = from + 6; y < to; y += 6) g.lineTo(X(y), y); g.lineTo(X(to), to);
}
function strands(list) {
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 21; g.beginPath(); list.forEach(h => { if (h.end > h.root + 2) strandPath(h, h.root + 4, h.end); }); g.stroke();
  list.forEach((h, i) => {
    for (let k = 0; k < h.col.length;) { let e = k + 1; while (e < h.col.length && h.col[e] === h.col[k]) e++; const a = Math.max(h.root + 4, h.root + k * SEG), b = Math.min(h.end, h.root + e * SEG); if (a < b) { g.beginPath(); strandPath(h, a, b); g.lineWidth = 12.5; g.strokeStyle = (i % 3 ? DYE : SHADE)[h.col[k]]; g.lineCap = b === h.end || k === 0 ? 'round' : 'butt'; g.stroke(); } if (h.root + e * SEG > h.end) break; k = e; }
    if (h.heat > .1) { g.beginPath(); strandPath(h, Math.max(h.root, h.end - 150), h.end); g.lineWidth = 6; g.strokeStyle = `rgba(255,${h.heat > 2 ? 60 : 190},60,${Math.min(.75, h.heat * .3)})`; g.stroke(); }
  });
  g.lineCap = 'round';
}
function accessory(a, at0) {
  if (!a) return; const p = at0 || ACC_AT[a.at];
  at(p.x, p.y, 1.25, () => {
    if (a.k === 0) { for (const d of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(d * 34, -19); g.lineTo(d * 34, 19); g.closePath(); shape('#ff4f6d'); } ball(0, 0, 9, '#ff8aa0', 4); }
    if (a.k === 1) { g.beginPath(); for (let i = 0; i < 10; i++) { const q = i * TAU / 10 - TAU / 4, r = i % 2 ? 11 : 25; g.lineTo(Math.cos(q) * r, Math.sin(q) * r); } g.closePath(); shape('#ffd43b'); }
    if (a.k === 2) { g.beginPath(); g.moveTo(-32, 17); g.lineTo(-36, -18); g.lineTo(-15, -2); g.lineTo(0, -26); g.lineTo(15, -2); g.lineTo(36, -18); g.lineTo(32, 17); g.closePath(); shape('#ffc531'); for (const d of [-16, 0, 16]) ball(d, 8, 4, '#ff4f6d', 0); }
  });
}
// ── 얼굴. mood: 0 걱정, 1 보통, 2 웃음, 3 아주 좋음 ──
function face(who, mood, t, sleepy) {
  const skin = who.lion ? '#ffc56b' : SKIN[who.skin];
  if (who.lion) for (const d of [-1, 1]) { ball(d * 112, -96, 30, '#e08a35'); ball(d * 112, -96, 14, '#ffd9a0', 0); } else for (const d of [-1, 1]) oval(d * 106, 28, 15, 23, skin);
  oval(0, 20, 106, 122, skin);
  const blink = sleepy || t % 3.4 < .12;
  for (const d of [-40, 40]) {
    if (mood === 3) { g.beginPath(); g.arc(d, 26, 15, Math.PI, 0); shape(null, 7); } else if (blink) { g.beginPath(); g.moveTo(d - 13, 24); g.quadraticCurveTo(d, 32, d + 13, 24); shape(null, 6); }
    else { ball(d, 22, 12, INK, 0); ball(d + 4, 17, 4.5, '#fff', 0); }
    if (mood === 0 && !blink) { g.beginPath(); g.moveTo(d - 15, d < 0 ? 2 : -7); g.lineTo(d + 15, d < 0 ? -7 : 2); shape(null, 6); }
    ball(d * 1.6, 56, 13, 'rgba(255,110,130,.38)', 0);
  }
  if (who.lion) { oval(0, 66, 42, 30, '#fff3dc', 4); g.beginPath(); g.moveTo(-14, 44); g.lineTo(14, 44); g.lineTo(0, 60); g.closePath(); shape(INK, 3); for (const d of [-1, 1]) for (const k of [-6, 8]) { g.beginPath(); g.moveTo(d * 50, 62 + k); g.lineTo(d * 88, 58 + k * 1.8); shape(null, 4); } } else { g.beginPath(); g.moveTo(-5, 48); g.quadraticCurveTo(4, 56, 9, 47); shape(null, 5); }
  g.beginPath(); if (mood === 0) { g.arc(0, 98, 17, Math.PI + .3, -.3); shape(null, 6); } else if (mood === 1) { g.moveTo(-13, 84); g.lineTo(13, 84); shape(null, 6); } else { g.arc(0, 74, mood === 3 ? 27 : 22, .15, Math.PI - .15); if (mood === 3) { g.closePath(); shape('#d6405c', 5); } else shape(null, 6); }
}
function bust(who, hair, mood, t, sleepy) {
  g.beginPath(); g.moveTo(-235, 520); g.bezierCurveTo(-240, 250, -160, 190, -48, 172); g.lineTo(48, 172); g.bezierCurveTo(160, 190, 240, 250, 235, 520); g.closePath(); shape(CAPE[who.cape], 6);
  box(-36, 118, 72, 70, 14, who.lion ? '#ffc56b' : SKIN[who.skin], 5); box(-58, 164, 116, 26, 13, '#fff', 5);
  strands(hair.back); face(who, mood, t, sleepy); strands(hair.bang); accessory(hair.acc);
}

function guideLines(s) {
  const L = [[s.hair.bang, true], [s.hair.back.filter(h => h.x < -FACE), false], [s.hair.back.filter(h => Math.abs(h.x) <= FACE), false], [s.hair.back.filter(h => h.x > FACE), false]];
  for (const [w, c, d] of [[11, INK, []], [6, '#fff', []], [6, '#ff3d6e', [14, 12]]]) { g.setLineDash(d); g.lineCap = d.length ? 'butt' : 'round'; g.lineWidth = w; g.strokeStyle = c; for (const [a, f] of L) { g.beginPath(); a.forEach((h, i) => { const y = goalEnd(s, h, f), e = i === 0 ? -7 : i === a.length - 1 ? 7 : 0; g[i ? 'lineTo' : 'moveTo'](h.x + e, y); }); g.stroke(); } } g.setLineDash([]);
}
function toolIcon(k, c) {
  if (k === 'cut') { for (const d of [-1, 1]) { g.save(); g.rotate(d * .32); box(-5, -44, 10, 52, 5, '#dfe6f2', 4); g.restore(); } for (const d of [-1, 1]) { ball(d * 14, 22, 12, '#ff6fa8', 5); ball(d * 14, 22, 5, '#fff', 0); } ball(0, 0, 4, INK, 0); }
  if (k === 'fine') { for (const d of [-1, 1]) { g.save(); g.rotate(d * .13); g.beginPath(); g.moveTo(-5, 6); g.lineTo(0, -46); g.lineTo(5, 6); g.closePath(); shape('#eef3fb', 3.5); g.restore(); } for (const d of [-1, 1]) { ball(d * 11, 24, 10, '#36c5b0', 4.5); ball(d * 11, 24, 4, '#fff', 0); } ball(0, 2, 3, INK, 0); }
  if (k === 'grow') { box(-19, -18, 38, 50, 9, '#7fe0a8'); box(-9, -36, 18, 18, 4, '#fff'); g.beginPath(); g.moveTo(0, 24); g.lineTo(0, 0); g.moveTo(-9, 9); g.lineTo(0, -2); g.lineTo(9, 9); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(); }
  if (k === 'curl') { g.save(); g.rotate(.7); box(-7, -48, 14, 58, 7, '#ff9a5a'); box(-10, 8, 20, 38, 8, '#5b4a78'); g.restore(); }
  if (k === 'dye') { g.save(); g.rotate(.5); box(-6, -4, 12, 52, 6, '#f2c078'); box(-15, -14, 30, 14, 4, '#cfd5e4'); g.beginPath(); g.moveTo(-14, -14); g.quadraticCurveTo(-18, -36, 0, -46); g.quadraticCurveTo(18, -36, 14, -14); g.closePath(); shape(DYE[c]); g.restore(); }
}
const TOOLS = [{ k: 'cut', x: 978, y: 136, n: '가위' }, { k: 'grow', x: 1112, y: 136, n: '발모제' }, { k: 'curl', x: 1112, y: 264, n: '고데기' }, { k: 'fine', x: 978, y: 264, n: '세밀 가위' }];
const POTS = [0, 1, 2, 3, 4].map(i => ({ i, x: (i < 3 ? 955 : 1000) + (i < 3 ? i : i - 3) * 90, y: i < 3 ? 388 : 474 })), PINS = [0, 1, 2].map(i => ({ i, x: 955 + i * 90, y: 594 }));
const FREEB = [{ k: 'snap', x: 159, y: 480, n: '찰칵!' }, { k: 'next', x: 159, y: 590, n: '새 손님' }];
function heart(x, y, s, c) { at(x, y, s, () => { g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-28, -6, -12, -22, 0, -8); g.bezierCurveTo(12, -22, 28, -6, 0, 14); shape(c, 3.5); }); }
function room(t) {
  g.fillStyle = '#e5d5ff'; g.fillRect(-20, -20, 1240, 790); g.fillStyle = '#dac6fb'; for (let i = 0; i < 13; i++) g.fillRect(i * 100 - 10, 0, 50, 750);
}
function salon(s, t, album) {
  room(t); box(322, 74, 556, 760, 60, '#fff', 7); box(342, 94, 516, 760, 46, '#d3f1fb', 5); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.moveTo(380, 750); g.lineTo(700, 94); g.lineTo(770, 94); g.lineTo(450, 750); g.fill();
  const v = s.score ? s.score.total : 80, bye = s.phase === 'bye', mood = bye ? 3 : v < 45 ? 0 : v < 70 ? 1 : v < 92 ? 2 : 3, hop = bye ? Math.abs(Math.sin(t * 9)) * -16 : 0, sleepy = s.cfg.move === 'nod' && s.phase === 'work' && s.gt % 4.4 > 2.6;
  g.save(); g.beginPath(); g.rect(325, 60, 550, 700); g.clip(); at(CX + s.off.x, CY + s.off.y + hop, 1, () => { bust(s, s.hair, mood, t, sleepy); if (s.wish && !bye && (s.cfg.guide === 2 || s.cfg.guide === 1 && (s.gt < 6 || s.tool === 'fine'))) guideLines(s); if (s.tool === 'acc' && !bye) ACC_AT.forEach(a => { g.setLineDash([7, 8]); ball(a.x, a.y, 30 + Math.sin(t * 6) * 3, 'rgba(255,255,255,.45)', 4); g.setLineDash([]); }); }); g.restore();
  if (sleepy) text('Zzz', CX + 175, 140 + Math.sin(t * 4) * 8, 44, '#fff', 10);
  // 왼쪽: 손님이 가져온 사진
  if (s.wish) {
    box(18, 74, 282, 350, 22, '#fff', 6); box(32, 88, 254, 284, 14, '#fff1c9', 4); g.save(); g.beginPath(); g.roundRect(34, 90, 250, 280, 12); g.clip(); at(PHOTO.x, PHOTO.y, PHOTO.s, () => bust(s, s.photo, 2, 1, false)); g.restore(); text('이렇게 해 주세요', 159, 406, 27, INK, 0);
    const c = v >= 92 ? '#ff4f8b' : v >= 82 ? '#ff9a3d' : v >= 70 ? '#46bd86' : '#a893c9'; box(18, 438, 282, 96, 22, '#fff', 6); text(`닮음 ${v}%`, 36, 476, 29, INK, 0, 'left'); box(34, 490, 250, 24, 12, '#eadfff', 4); if (v > 5) { g.fillStyle = c; g.beginPath(); g.roundRect(37, 493, 244 * v / 100, 18, 9); g.fill(); } [70, 82, 92].forEach((m, i) => heart(37 + 244 * m / 100, 502, .82, v >= m ? '#ff4f6d' : '#fff'));
    const ok = v >= 70 && !bye; at(DONE.x, DONE.y, ok ? 1 + Math.sin(t * 8) * .025 : 1, () => { box(-141, -40, 282, 86, 26, ok ? '#ffc531' : '#cbbbe2', 6); text(ok ? '완성!' : '70%부터 완성', 0, ok ? 17 : 14, ok ? 44 : 30, INK, 0); });
  } else {
    box(18, 74, 282, 330, 22, '#fff', 6); text('내 작품', 159, 116, 28, INK, 0); album.slice(0, 2).forEach((a, i) => { box(32 + i * 130, 134, 124, 160, 12, '#fff1c9', 4); g.save(); g.beginPath(); g.roundRect(34 + i * 130, 136, 120, 156, 10); g.clip(); at(94 + i * 130, 196, .31, () => bust(a, a.hair, 3, 1, false)); g.restore(); }); text(album.length ? '메뉴에서도 볼 수 있어요' : '찰칵 누르면 여기에!', 159, 350, 23, INK, 0);
    FREEB.forEach(b => { box(18, b.y - 40, 282, 82, 26, b.k === 'snap' ? '#7fe0cf' : '#ffc531', 6); text(b.n, b.x, b.y + 15, 40, INK, 0); });
  }
  // 오른쪽: 도구
  TOOLS.forEach(q => { if (!canUse(s, q.k)) return; const on = s.tool === q.k; box(q.x - 60, q.y - 56, 120, 116, 24, on ? '#ffe37a' : '#fff', on ? 8 : 5); at(q.x, q.y - (q.k === 'fine' ? 7 : 12), q.k === 'fine' ? .8 : .92, () => toolIcon(q.k)); text(q.n, q.x, q.y + 50, 23, INK, 0); if (q.k === 'grow') { box(q.x - 46, q.y - 70, 92, 16, 8, '#fff', 4); if (s.tonic > .08) { g.fillStyle = '#46bd86'; g.beginPath(); g.roundRect(q.x - 43, q.y - 67, 86 * s.tonic, 10, 5); g.fill(); } } });
  if (s.cfg.dye) { box(900, 336, 290, 190, 24, '#fff', 5); POTS.forEach(q => { const on = s.tool === 'dye' && s.color === q.i; if (on) ball(q.x, q.y, 43, '#ffe37a', 5); ball(q.x, q.y, 34, DYE[q.i], 5); g.beginPath(); g.arc(q.x, q.y, 22, 3.6, 4.6); g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.8)'; g.stroke(); }); }
  if (s.cfg.acc) { box(900, 540, 290, 108, 24, '#fff', 5); PINS.forEach(q => { if (s.tool === 'acc' && s.accKind === q.i) ball(q.x, q.y, 43, '#ffe37a', 5); accessory({ k: q.i }, q); }); }
  // 손에 든 도구
  if (s.hold && s.tool === 'fine') { at(s.hold.x + CX, s.hold.y + CY + 46, 1, () => toolIcon('fine')); ball(s.hold.x + CX, s.hold.y + CY, 4, '#ff3d6e', 2); }
  else if (s.hold) { const h = s.hold; at(h.x + CX + (s.tool === 'cut' ? 0 : 14), h.y + CY + (s.tool === 'cut' ? 0 : 8), 1.15, () => { if (s.tool === 'cut') { g.rotate(1.57); g.translate(0, 34); } else if (s.tool === 'dye') g.translate(20, 38); else g.translate(0, 20); toolIcon(s.tool, s.color); }); }
  g.fillStyle = INK; g.fillRect(-20, -20, 1240, 80); text(s.cfg.name, 600, 41, 30, '#fff', 0);
  if (!s.free) { const L = Math.max(0, Math.ceil(s.left)), c = L < 11 ? '#ff8a9a' : '#fff'; ball(36, 30, 21, c, 0); at(36, 30, 1, () => { g.beginPath(); g.moveTo(0, -11); g.lineTo(0, 0); g.lineTo(8, 5); shape(null, 4); }); text(`${L}초`, 68, 41, 32, c, 0, 'left'); text(`손님 ${Math.min(s.cfg.n, s.served + (bye ? 0 : 1))}/${s.cfg.n}`, 190, 40, 25, '#fff', 0, 'left');
    for (let i = 0; i < s.cfg.n * 3; i++) heart(806 + i * 33 + (i >= s.cfg.need ? 14 : 0), 31, .92, i < s.hearts ? '#ff4f6d' : i < s.cfg.need ? '#8a6fb0' : '#5b4379'); }
}
