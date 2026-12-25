// 분장 게임의 모든 그림 (캔버스에 그린다)
const INK = '#43182f', TAU = Math.PI * 2, CX = 600, CY = 412;
const SKIN = ['#ffdcbc', '#f3c7a0', '#d9a57e'], HAIR = ['#4a3440', '#9a623e', '#d98f45', '#6b4a8a'], ROBE = '#7fd4e8';
const PAINT = ['#ec3a3e', '#ffd530', '#3070e2', '#ffffff'], PNAME = ['빨강', '노랑', '파랑', '하양'];
const TUBES = [0, 1, 2, 3].map(i => ({ i, x: 972 + i % 2 * 146, y: 150 + (i >> 1) * 128 })), WASH = { x: 1045, y: 676 }, trayAt = i => ({ x: 1045, y: 190 + i * 185 });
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



const path = (p, c, w, dash) => { g.setLineDash(dash || []); g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.strokeStyle = c; g.lineWidth = w; g.stroke(); g.setLineDash([]); };
// ── 소품 (d: 왼쪽 -1, 오른쪽 1) ──
const PART = {
  ear: d => { g.beginPath(); g.moveTo(-46, 40); g.quadraticCurveTo(-30, -30, d * 14, -58); g.quadraticCurveTo(38, -20, 46, 40); g.closePath(); shape('#ff9d4d'); g.beginPath(); g.moveTo(-22, 32); g.lineTo(d * 9, -26); g.lineTo(24, 32); g.closePath(); shape('#ffd0d8', 0); },
  bunny: d => { g.rotate(d * .12); oval(0, 0, 30, 76, '#fff'); oval(0, 8, 14, 52, '#ffb3c6', 0); },
  gem: () => { g.beginPath(); g.moveTo(0, -30); g.lineTo(20, 0); g.lineTo(0, 30); g.lineTo(-20, 0); g.closePath(); shape('#45d0f2', 5); ball(-5, -8, 5, '#fff', 0); },
  nose: () => { ball(0, 0, 27, '#ff3b4e'); ball(-9, -9, 7, '#fff', 0); },
  hat: () => { g.beginPath(); g.moveTo(-62, 52); g.lineTo(0, -72); g.lineTo(62, 52); g.closePath(); shape('#45b4f2'); for (const [x, y] of [[-20, 26], [18, 6], [30, 38]]) ball(x, y, 10, '#ffd43b', 0); ball(0, -72, 17, '#ff6fa8', 5); },
  antenna: () => { path([[0, 50], [0, -30]], INK, 14); path([[0, 48], [0, -30]], '#c9d3e6', 5); ball(0, -40, 19, '#ff4f6d', 5); ball(-6, -46, 5, '#fff', 0); },
  bolt: d => { box(d < 0 ? -12 : -22, -15, 34, 30, 5, '#aeb9cf', 5); box(d < 0 ? -34 : 10, -25, 24, 50, 7, '#d8dfee', 5); },
  horn: d => { g.beginPath(); g.moveTo(-32, 50); g.quadraticCurveTo(-30, -20, d * 34, -62); g.quadraticCurveTo(d * 14 + 26, -10, 32, 50); g.closePath(); shape('#ffe08a'); path([[-24, 22], [25, 22]], INK, 5); path([[-15, -6], [23, -6]], INK, 5); },
  crown: () => { g.beginPath(); g.moveTo(-84, 40); g.lineTo(-92, -30); g.lineTo(-46, 0); g.lineTo(0, -62); g.lineTo(46, 0); g.lineTo(92, -30); g.lineTo(84, 40); g.closePath(); shape('#bdeeff'); for (const x of [-46, 0, 46]) ball(x, 18, 9, '#fff', 4); },
  patch: () => { path([[-210, -62], [92, 16]], INK, 9); oval(0, 0, 40, 36, INK, 0); oval(-8, -10, 14, 8, 'rgba(255,255,255,.22)', 0); },
  pirate: () => { g.beginPath(); g.moveTo(-150, 46); g.quadraticCurveTo(-110, -70, 0, -72); g.quadraticCurveTo(110, -70, 150, 46); g.quadraticCurveTo(0, 6, -150, 46); shape('#3a3048'); ball(0, -26, 18, '#fff', 0); box(-10, -14, 20, 14, 4, '#fff', 0); for (const x of [-7, 7]) ball(x, -27, 5, '#3a3048', 0); },
  wreath: () => { path([[-120, 44], [-70, 4], [0, -10], [70, 4], [120, 44]], INK, 18); path([[-120, 44], [-70, 4], [0, -10], [70, 4], [120, 44]], '#58b368', 9); [[-108, 32, '#ff8fb8'], [-56, 0, '#ffd43b'], [0, -12, '#ff6fa8'], [56, 0, '#a98bf0'], [108, 32, '#ff8fb8']].forEach(([x, y, c]) => { for (let i = 0; i < 5; i++) ball(x + Math.cos(i * TAU / 5) * 15, y + Math.sin(i * TAU / 5) * 15, 11, c, 3); ball(x, y, 8, '#fff6c9', 3); }); }
};
const KINDS = Object.keys(PART);
const part = ([k, x, y, d], z = 1) => at(x, y, z, () => PART[k](d));
// ── 얼굴. mood: calm, happy, tickle(재채기 직전), achoo ──
function strokes(paint) { // 같은 붓질끼리 한 번에 그린다
  for (let i = 0; i < paint.length;) { const [, , , , r, c, id] = paint[i]; g.beginPath(); g.moveTo(paint[i][0], paint[i][1]); let k = i; while (k < paint.length && paint[k][6] === id && paint[k][5] === c) { const q = paint[k], b = paint[k - 1]; if (k > i && (Math.abs(b[2] - q[0]) > 1 || Math.abs(b[3] - q[1]) > 1)) g.moveTo(q[0], q[1]); g.lineTo(q[2], q[3]); k++; } g.lineWidth = r; g.strokeStyle = c; g.stroke(); i = k; }
}
function actor(a, mood, t, over) { // a: { skin, hair, paint, worn, area, color }
  g.beginPath(); g.moveTo(-300, 420); g.bezierCurveTo(-290, 250, -180, 214, -60, 196); g.lineTo(60, 196); g.bezierCurveTo(180, 214, 290, 250, 300, 420); g.closePath(); shape(ROBE, 6);
  box(-46, 130, 92, 92, 18, SKIN[a.skin]); box(-76, 190, 152, 30, 15, '#fff', 5);
  oval(0, -16, 166, 186, HAIR[a.hair]); for (const d of [-1, 1]) oval(d * 152, 8, 20, 32, SKIN[a.skin]);
  g.beginPath(); g.ellipse(0, 0, 150, 175, 0, 0, TAU); g.fillStyle = SKIN[a.skin]; g.fill();
  g.save(); g.clip(); if (a.area) a.area.forEach(([x, y, w, h]) => { g.beginPath(); g.ellipse(x, y, w, h, 0, 0, TAU); g.fillStyle = a.color; g.fill(); }); strokes(a.paint); g.restore();
  g.beginPath(); g.ellipse(0, 0, 150, 175, 0, 0, TAU); shape(null, 6);
  const shut = mood === 'tickle' || mood === 'achoo' || t % 3.6 < .12;
  for (const d of [-58, 58]) { if (mood === 'happy') { g.beginPath(); g.arc(d, -12, 17, Math.PI, 0); shape(null, 8); } else if (shut) { g.beginPath(); if (mood === 'calm') { g.moveTo(d - 15, -20); g.quadraticCurveTo(d, -10, d + 15, -20); } else { const k = Math.sign(d); g.moveTo(d + k * 14, -32); g.lineTo(d - k * 12, -20); g.lineTo(d + k * 14, -8); } shape(null, 7); } else { ball(d, -20, 18, '#fff', 0); ball(d, -20, 14, INK, 0); ball(d + 5, -26, 5, '#fff', 0); } }
  g.beginPath(); g.moveTo(-6, 34); g.quadraticCurveTo(4, 43, 10, 33); shape(null, 5);
  if (mood === 'happy') { g.beginPath(); g.arc(0, 98, 24, 0, Math.PI); g.closePath(); shape('#e0475f', 5); } else if (mood === 'tickle') oval(0, 108, 15, 11 + Math.sin(t * 30) * 4, '#a83248', 5); else if (mood === 'achoo') oval(0, 108, 30, 24, '#a83248', 5); else { g.beginPath(); g.moveTo(-14, 106); g.quadraticCurveTo(0, 114, 14, 106); shape(null, 6); }
  a.worn.forEach(w => part(w)); if (over) over();
}
// 완성된 모습 (사진 카드, 도감)
const ideal = ch => { const s = { sid: 0, paint: [] }; ch.lines.map(smooth).forEach(l => stroke(s, l, 8, INKC)); ch.sym.map(smooth).forEach(l => { stroke(s, l, 8, INKC); stroke(s, flip(l), 8, INKC); }); return { skin: 0, hair: 1, paint: s.paint, area: ch.area, color: mixColor(ch.mix), worn: ch.parts.map(([k, x, y]) => [k, x, y, x < 0 ? -1 : 1]) }; };
const IDEAL = CHARS.map(ideal);

function room(t) { // 분장실: 거울과 전구
  g.fillStyle = '#ff9b8e'; g.fillRect(-20, -20, 1240, 790); g.fillStyle = '#ff8b80'; for (let i = 0; i < 13; i++) g.fillRect(i * 100 - 10, 0, 50, 750);
  box(318, 76, 564, 760, 40, '#ffe9b8', 7); box(362, 112, 476, 760, 26, '#dff3f7', 6);
  for (let i = 0; i < 7; i++) for (const x of [340, 860]) ball(x, 130 + i * 96, 13, (i + Math.floor(t * 2)) % 3 ? '#fff3a8' : '#ffd43b', 4);
  for (let i = 0; i < 5; i++) ball(430 + i * 85, 94, 11, (i + Math.floor(t * 2)) % 3 ? '#fff3a8' : '#ffd43b', 4);
}
function theatre(t) { // 무대
  g.fillStyle = '#5b2140'; g.fillRect(-20, -20, 1240, 790); g.fillStyle = 'rgba(255,240,170,.28)'; g.beginPath(); g.moveTo(560, 0); g.lineTo(640, 0); g.lineTo(980, 750); g.lineTo(220, 750); g.fill();
  for (let i = 0; i < 4; i++) for (const d of [0, 1]) { const x = d ? 1200 - i * 62 : i * 62; g.fillStyle = i % 2 ? '#e8415c' : '#cf2f4c'; g.fillRect(d ? x - 62 : x, 0, 62, 750); } for (let i = 0; i < 12; i++) ball(50 + i * 100, 742, 44, '#38122a', 0);
}
function toolIcon(k, c) {
  if (k === 'fill') { box(-40, -26, 80, 52, 22, '#ffe08a'); g.save(); g.beginPath(); g.roundRect(-40, -26, 80, 52, 22); g.clip(); g.fillStyle = c; g.fillRect(-40, 2, 80, 30); g.restore(); g.beginPath(); g.roundRect(-40, -26, 80, 52, 22); shape(null, 6); }
  else if (k === 'mix') { box(-34, -20, 68, 44, 12, '#fff'); g.fillStyle = c; g.beginPath(); g.roundRect(-28, -4, 56, 22, 8); g.fill(); }
  else if (k === 'parts') { g.save(); g.scale(.62, .62); PART.crown(); g.restore(); }
  else { g.save(); g.rotate(.7); box(-7, -14, 14, 62, 7, '#f2c078', 5); box(-9, -22, 18, 14, 3, '#cfd5e4', 4); g.beginPath(); g.moveTo(-9, -22); g.quadraticCurveTo(-11, -40, 0, -52); g.quadraticCurveTo(11, -40, 9, -22); g.closePath(); shape(INK, 3); g.restore(); if (k === 'mirror') { path([[-34, -36], [-34, 40]], '#ff5a7a', 5, [9, 8]); } }
}
const TELL = { mix: '물감을 섞어요', fill: '빈틈없이 칠해요', trace: '점선을 따라 그려요', mirror: '반대쪽도 똑같이!', parts: '끌어다 붙여요', none: '' };
function clapIcon(x, y, z, on) { at(x, y, z, () => { g.beginPath(); for (let i = 0; i < 10; i++) { const q = i * TAU / 10 - TAU / 4, r = i % 2 ? 8 : 18; g.lineTo(Math.cos(q) * r, Math.sin(q) * r); } g.closePath(); shape(on ? '#ffd43b' : '#7a3f58', 4); }); }
function bar(s) {
  g.fillStyle = INK; g.fillRect(-20, -20, 1240, 80); text(s.cfg.name, 600, 41, 30, '#fff', 0); if (s.free) return;
  const L = Math.max(0, Math.ceil(s.left)), c = L < 11 ? '#ff8a9a' : '#fff'; ball(36, 30, 21, c, 0); at(36, 30, 1, () => { g.beginPath(); g.moveTo(0, -11); g.lineTo(0, 0); g.lineTo(8, 5); shape(null, 4); }); text(`${L}초`, 68, 41, 32, c, 0, 'left'); text(`배우 ${Math.min(s.cfg.n, s.served + (s.phase === 'show' ? 0 : 1))}/${s.cfg.n}`, 190, 40, 25, '#fff', 0, 'left');
  const w = s.cfg.n > 3 ? 27 : 32; for (let i = 0; i < s.cfg.n * 3; i++) clapIcon(788 + i * w + (i >= s.cfg.need ? 12 : 0), 30, s.cfg.n > 3 ? .72 : .85, i < s.claps);
}
function card(s) { // 왼쪽: 분장 도안과 지금 할 일
  box(18, 74, 282, 346, 22, '#fff', 6); box(32, 88, 254, 276, 14, '#fff1c9', 4); g.save(); g.beginPath(); g.roundRect(34, 90, 250, 272, 12); g.clip(); at(159, 252, .54, () => actor(IDEAL[CHARS.indexOf(s.ch)], 'calm', 1)); g.restore(); text(s.ch.name, 159, 402, 32, INK, 0);
  box(18, 434, 282, 146, 22, '#fff', 6); const n = s.steps.length, w = 252 / n; s.steps.forEach((q, i) => { const x = 33 + w * (i + .5), on = i === s.si && s.phase === 'work'; ball(x, 482, on ? 27 : 23, i < s.si ? ['#cfd5e4', '#ffb36b', '#ffd43b'][grade(s.marks[i]) - 1] : on ? '#ffe37a' : '#f6dfe2', on ? 6 : 4); at(x, 482, .4, () => toolIcon(q.k, s.color)); }); text(TELL[s.now.k], 159, 556, 30, INK, 0);
}
function tools(s, t) { // 오른쪽: 지금 놀이에 쓰는 도구
  const p = s.now;
  if (p.k === 'mix') {
    TUBES.forEach(q => { box(q.x - 64, q.y - 56, 128, 114, 22, '#fff', 6); box(q.x - 28, q.y - 42, 56, 56, 10, PAINT[q.i], 5); box(q.x - 13, q.y - 54, 26, 14, 4, '#cfd5e4', 4); text(PNAME[q.i], q.x, q.y + 44, 24, INK, 0); });
    box(900, 352, 290, 270, 24, '#fff', 6); text('만들 색', 972, 390, 23, INK, 0); ball(972, 446, 42, s.color, 6); text('내 물감', 1118, 390, 23, INK, 0); ball(1118, 446, 42, mixColor(p.cup), 6);
    if (s.cfg.mix === 1) { const l = s.ch.mix.flatMap((v, i) => Array(v).fill(i)); l.forEach((v, i) => ball(972 + (i - (l.length - 1) / 2) * 27, 516, 11, PAINT[v], 4)); }
    const m = p.cup.flatMap((v, i) => Array(v).fill(i)); m.forEach((v, i) => ball(1118 + (i % 3 - 1) * 27, 516 + (i > 2) * 28, 11, PAINT[v], 4)); text('여섯 방울까지 넣을 수 있어요', 1045, 600, 20, INK, 0);
    box(WASH.x - 145, WASH.y - 34, 290, 72, 22, '#9fe3f2', 6); text('물에 헹구기', WASH.x, WASH.y + 13, 32, INK, 0);
  } else if (p.k === 'parts') s.ch.parts.forEach(([k, x], i) => { const q = trayAt(i); box(q.x - 135, q.y - 84, 270, 170, 24, p.put[i] ? '#ffc9cf' : '#fff', 6); if (!p.put[i] && !(s.hold && s.hold.part === i)) part([k, q.x, q.y + (k === 'bunny' ? 2 : 6), x < 0 ? -1 : 1], k === 'patch' ? 1 : .86); });
  else if (p.k !== 'none') { box(900, 90, 290, 190, 24, '#fff', 6); at(1045, 170, 1.4, () => toolIcon(p.k, s.color)); text({ fill: '스펀지', trace: '가는 붓', mirror: '가는 붓' }[p.k], 1045, 262, 28, INK, 0); if (p.k === 'fill') { box(900, 296, 290, 66, 20, '#fff', 6); const v = Math.min(1, p.done / p.cells.length / .96); if (v > .04) { g.fillStyle = s.color; g.beginPath(); g.roundRect(912, 308, 266 * v, 42, 13); g.fill(); } text(`${Math.round(v * 100)}%`, 1045, 341, 29, INK, 0); } }
}
function marksOn(s, t) { // 얼굴 위의 안내
  const p = s.now;
  if (p.k === 'fill') { g.save(); g.beginPath(); g.ellipse(0, 0, 150, 175, 0, 0, TAU); g.clip(); s.ch.area.forEach(([x, y, a, b]) => { const e = a > 149 ? 5 : 0; g.setLineDash([]); g.beginPath(); g.ellipse(x, y, a - e, b - e, 0, 0, TAU); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); g.setLineDash([13, 11]); g.lineWidth = 5; g.strokeStyle = '#ff3d6e'; g.stroke(); g.setLineDash([]); }); g.restore(); }
  if (p.k === 'trace') p.lines.slice(p.li).forEach((l, i) => { path(l, i ? 'rgba(255,255,255,.5)' : '#fff', 13); path(l, i ? 'rgba(255,61,110,.45)' : '#ff3d6e', 5, [11, 10]); if (!i && !s.hold) { const e = l[p.i]; ball(e[0], e[1], 13 + Math.sin(t * 7) * 3, '#ffd43b', 5); } });
  if (p.k === 'mirror') { path([[0, -172], [0, 172]], '#fff', 9); path([[0, -172], [0, 172]], '#ff3d6e', 4, [13, 11]); if (p.peek > 0) { g.globalAlpha = Math.min(1, p.peek); p.left.forEach(i => { path(p.lines[i], '#fff', 13); path(p.lines[i], '#ff3d6e', 5, [11, 10]); }); g.globalAlpha = 1; } }
  if (p.k === 'parts' && (s.cfg.guide === 2 || p.t < 1.2 || p.peek > 0)) s.ch.parts.forEach(([, x, y], i) => { if (p.put[i]) return; g.setLineDash([10, 9]); ball(x, y, 40 + Math.sin(t * 6) * 3, 'rgba(255,255,255,.5)', 5); g.setLineDash([]); });
}
function dressing(s, t) {
  const show = s.phase === 'show', p = s.now;
  if (show) { theatre(t); at(CX, CY + 20 - Math.abs(Math.sin(t * 7)) * 20, 1.08, () => actor({ ...s, area: s.ch.area }, 'happy', t)); bar(s); return; }
  room(t); const mood = s.sneeze > .45 ? 'tickle' : s.sneeze > 0 ? 'achoo' : 'calm', filled = s.steps.slice(0, s.si).some(q => q.k === 'fill');
  g.save(); g.beginPath(); g.rect(321, 60, 558, 700); g.clip(); at(CX + s.off.x, CY + s.off.y, 1, () => actor({ ...s, area: filled ? s.ch.area : null }, mood, t, () => marksOn(s, t))); g.restore();
  if (mood === 'tickle') { text('에… 에…', 740, 190, 44, '#fff', 11); if (s.hold && s.hold.part === undefined || Math.sin(t * 16) > -.4) text('손을 떼요!', CX, 676, 52, '#ffd43b', 12); } if (mood === 'achoo') text('에취!', 740, 190, 76, '#fff', 14);
  card(s); tools(s, t); bar(s); const h = s.hold; if (!h) return;
  if (h.part !== undefined) part([s.ch.parts[h.part][0], h.x + CX, h.y + CY, s.ch.parts[h.part][1] < 0 ? -1 : 1]);
  else if (p.k === 'fill') at(h.x + CX, h.y + CY, spongeOf(s) / 34, () => { g.globalAlpha = .85; toolIcon('fill', s.color); g.globalAlpha = 1; }); else at(h.x + CX + 32, h.y + CY + 38, 1, () => toolIcon('trace'));
}
// ── 자유 분장실 ──
const COLORS = ['#ec3a3e', '#ff8c24', '#ffd530', '#3ab054', '#3070e2', '#8c4ac8', '#ff8fb8', '#ffffff', '#33233f', '#7a4e30'];
const SWATCH = COLORS.map((c, i) => ({ c, x: 934 + i % 4 * 74, y: 114 + (i / 4 | 0) * 74 })), SIZES = [10, 26, 60].map((r, i) => ({ r, x: 955 + i * 90, y: 338 })), FBTN = [['sym', '좌우 같이'], ['undo', '되돌리기'], ['snap', '찰칵!'], ['next', '새 얼굴']].map(([k, n], i) => ({ k, n, x: 159, y: 420 + i * 82 }));
const SHELF = KINDS.map((k, i) => ({ k, x: 940 + i % 3 * 105, y: 452 + (i / 3 | 0) * 82 }));
function studio(s, t, album) {
  room(t); g.save(); g.beginPath(); g.rect(321, 60, 558, 700); g.clip(); at(CX, CY, 1, () => actor(s, 'calm', t, s.sym ? () => path([[0, -172], [0, 172]], 'rgba(255,61,110,.6)', 4, [13, 11]) : null)); g.restore();
  box(18, 74, 282, 290, 22, '#fff', 6); text('내 작품', 159, 114, 28, INK, 0); album.slice(0, 2).forEach((a, i) => { box(32 + i * 130, 130, 124, 170, 12, '#fff1c9', 4); g.save(); g.beginPath(); g.roundRect(34 + i * 130, 132, 120, 166, 10); g.clip(); at(94 + i * 130, 224, .29, () => actor(a, 'happy', 1)); g.restore(); }); text(album.length ? '최근 작품이 여기 남아요' : '찰칵 누르면 여기에!', 159, 340, 22, INK, 0);
  FBTN.forEach(b => { box(18, b.y - 35, 282, 70, 22, b.k === 'snap' ? '#7fe0cf' : b.k === 'next' ? '#ffc531' : b.k === 'sym' && s.sym ? '#ffe37a' : '#fff', 6); text(b.n, b.x, b.y + 12, 32, INK, 0); });
  box(892, 70, 300, 312, 22, '#fff', 6); SWATCH.forEach(q => { if (s.color === q.c) ball(q.x, q.y, 34, '#ffe37a', 5); ball(q.x, q.y, 26, q.c, 5); }); SIZES.forEach(q => { if (s.size === q.r) ball(q.x, q.y, 38, '#ffe37a', 5); ball(q.x, q.y, 5 + q.r * .38, INK, 0); });
  box(892, 396, 300, 344, 22, '#fff', 6); SHELF.forEach(q => { const z = { pirate: .3, wreath: .27, crown: .36, bunny: .42, patch: .55 }[q.k] || .5; if (q.k === 'patch') oval(q.x, q.y, 24, 21, INK, 0); else part([q.k, q.x, q.y, 1], z); });
  bar(s); if (s.drag) part([s.drag.k, s.drag.x, s.drag.y, s.drag.x < CX ? -1 : 1]);
}
