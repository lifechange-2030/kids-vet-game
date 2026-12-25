// 새 게임 네 편이 함께 쓰는 그림 도구와 사람 그림
let INK = '#1f2850', g; const TAU = Math.PI * 2, CX = 600, CY = 405;
function shape(fill, w = 5) { if (fill) { g.fillStyle = fill; g.fill(); } if (w) { g.lineWidth = w; g.strokeStyle = INK; g.stroke(); } }
function box(x, y, w, h, r, fill, line) { g.beginPath(); g.roundRect(x, y, w, h, r); shape(fill, line); }
function ball(x, y, r, fill, line) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); shape(fill, line); }
function oval(x, y, a, b, fill, line) { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); shape(fill, line); }
function text(s, x, y, size, fill = '#fff', line = 8, align = 'center', max) {
  g.font = `900 ${size}px "Apple SD Gothic Neo","Pretendard","Noto Sans KR","Malgun Gothic",sans-serif`; if (max) { const w = g.measureText(s).width; if (w > max) return text(s, x, y, size * max / w, fill, line, align); } g.textAlign = align; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  if (line) { g.lineWidth = line; g.strokeStyle = INK; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y);
}
function emo(ch, x, y, size) { g.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(ch, x, y + size * .06); g.textBaseline = 'alphabetic'; }
function at(x, y, s, fn, rot = 0) { g.save(); g.translate(x, y); g.scale(s, s); if (rot) g.rotate(rot); g.lineJoin = g.lineCap = 'round'; fn(); g.restore(); }
const line = (p, c, w, dash) => { g.setLineDash(dash || []); g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.strokeStyle = c; g.lineWidth = w; g.stroke(); g.setLineDash([]); };
const limb = (p, c, w) => { line(p, INK, w + 11); line(p, c, w); };
function rays(c, t, n = 12, r = 900) { g.save(); g.rotate(t * .25); g.fillStyle = c; for (let i = 0; i < n; i++) { g.rotate(TAU / n); g.beginPath(); g.moveTo(0, 0); g.lineTo(-r * .13, -r); g.lineTo(r * .13, -r); g.fill(); } g.restore(); }
function star(x, y, r, c, w = 5) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - TAU / 4, q = i % 2 ? r * .48 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); shape(c, w); }
function bubble(x, y, w, h, tx, ty) { const bx = x + w * .44, by = y + h, d = Math.hypot(tx - bx, ty - by) || 1, m = Math.min(d, 85); tx = bx + (tx - bx) / d * m; ty = Math.max(by + 34, by + (ty - by) / d * m); g.beginPath(); g.moveTo(x + w * .36, y + h - 8); g.lineTo(tx, ty); g.lineTo(x + w * .52, y + h - 8); shape('#fff', 6); box(x, y, w, h, 28, '#fff', 6); g.fillStyle = '#fff'; g.fillRect(x + w * .37, y + h - 9, w * .14, 9); }
function gauge(x, y, w, u, c) { box(x, y, w, 30, 15, '#fff', 5); if (u > .02) { g.fillStyle = c; g.beginPath(); g.roundRect(x + 4, y + 4, (w - 8) * Math.min(1, u), 22, 11); g.fill(); } }
const LOOKS = [['#ffd9b5', '#5a3b2e', '#ff8a5c'], ['#f2c39a', '#2f2a3a', '#5cb8f0'], ['#ffd9b5', '#d98f45', '#a98bf0'], ['#d8a078', '#3a2a28', '#ffc531'], ['#f6cda6', '#8a4a32', '#59c98d'], ['#ffd9b5', '#2f2a3a', '#ff7eb0']]; // 피부, 머리, 옷
// 사람. 가운데가 (0,0), 머리 꼭대기 -165, 발 +170
const ARMS = { idle: [[-82, 96], [82, 96]], up: [[-92, -132], [92, -132]], nose: [[-82, 96], [8, -40]], ears: [[-86, -58], [86, -58]], head: [[-42, -140], [42, -140]], clap: [[-12, 52], [12, 52]], foot: [[-112, 20], [112, 20]], eyes: [[-82, 96], [82, 96]], wave: [[-82, 96], [104, -100]] };
function person(look, pose, t, o = {}) { // o: { gear: 'goggles' | 'cap' | 'glasses', coat, mood: 'o' | 'sad' }
  const [skin, hair, shirt] = LOOKS[look % 6], top = o.coat || shirt, A = ARMS[pose] || ARMS.idle, k = pose === 'clap' ? Math.abs(Math.sin(t * 9)) * 16 : pose === 'up' || pose === 'wave' ? Math.sin(t * 7) * 8 : 0, front = pose === 'nose' || pose === 'clap' || pose === 'ears' || pose === 'head';
  const arms = () => { limb([[-50, 30], pose === 'clap' ? [-78, 74] : pose === 'idle' || pose === 'eyes' || pose === 'nose' ? [-78, 62] : [-98, -14], [A[0][0] - k, A[0][1]]], top, 24); limb([[50, 30], pose === 'clap' ? [78, 74] : pose === 'nose' ? [88, 44] : pose === 'idle' || pose === 'eyes' ? [78, 62] : [98, -14], [A[1][0] + k, A[1][1]]], top, 24); ball(A[0][0] - k, A[0][1], 15, skin, 5); ball(A[1][0] + k, A[1][1], 15, skin, 5); };
  limb([[-24, 110], [-24, 156]], '#4f6fb5', 28); if (pose === 'foot') limb([[24, 110], [58, 128], [34, 142]], '#4f6fb5', 26); else limb([[24, 110], [24, 156]], '#4f6fb5', 28); if (pose !== 'foot') oval(30, 166, 24, 12, '#fff'); oval(-30, 166, 24, 12, '#fff'); if (!front) arms();
  box(-52, 8, 104, 112, 30, top); if (o.coat) { line([[0, 40], [0, 118]], INK, 4); g.beginPath(); g.moveTo(-20, 10); g.lineTo(0, 40); g.lineTo(20, 10); shape(shirt, 4); }
  if (look % 2 === 0) for (const d of [-1, 1]) ball(d * 70, -58, 22, hair); oval(0, -72, 78, 74, hair); for (const d of [-1, 1]) oval(d * 70, -60, 11, 15, skin); oval(0, -58, 66, 60, skin);
  g.beginPath(); g.moveTo(-67, -64); g.quadraticCurveTo(-58, -132, 0, -132); g.quadraticCurveTo(58, -132, 67, -64); g.quadraticCurveTo(30, -80, 12, -102); g.quadraticCurveTo(-16, -78, -67, -64); shape(hair, 4);
  for (const d of [-25, 25]) { if (pose === 'eyes' || o.mood === 'happy' || t % 3.4 < .12) { g.beginPath(); g.arc(d, pose === 'eyes' ? -58 : -52, 9, pose === 'eyes' ? 0 : Math.PI, pose === 'eyes' ? Math.PI : 0); shape(null, 5); } else ball(d, -56, 7, INK, 0); ball(d * 1.6, -38, 9, 'rgba(255,100,120,.42)', 0); }
  if (o.gear === 'glasses') { for (const d of [-25, 25]) ball(d, -56, 19, 'rgba(255,255,255,.35)', 5); line([[-6, -56], [6, -56]], INK, 5); } if (o.gear === 'goggles') { box(-54, -80, 108, 46, 22, 'rgba(120,220,255,.6)', 7); } if (o.gear === 'cap') { g.beginPath(); g.arc(0, -90, 66, Math.PI, 0); g.closePath(); shape('#e8433a', 5); box(-10, -100, 96, 18, 9, '#e8433a', 5); }
  g.beginPath(); if (o.mood === 'o') { oval(0, -24, 8, 11, '#c33a52', 4); } else { g.arc(0, -34, 14, .1, Math.PI - .1); g.closePath(); shape('#e0475f', 4); } if (front) arms();
}
