// 미용실 게임의 규칙만 담은 계산부 (그림과 소리 없음, 자동 플레이로 검사할 수 있다)
// 좌표는 머리 가운데가 (0,0). 앞머리는 얼굴 위, 뒷머리는 그 밖에서만 만져진다
const CHIN = 142, FACE = 104, LONG = 350, SEG = 22, PASS = 70, LIFT = 64; // LIFT: 세밀 가위 끝이 손가락보다 위에 있는 높이 (손가락이 머리를 가리지 않게)
const UPGRADES = { snap: [60, 120, 200], brush: [60, 120, 200], iron: [60, 120, 200] };
const freshUp = () => ({ snap: 0, brush: 0, iron: 0 });
const rootY = x => -Math.sqrt(Math.max(0, 168 * 168 - x * x)) * .93;
// n: 손님 수, need: 필요한 하트, guide: 2 늘 보임, 1 처음에만, 0 사진만
const DAYS = [
  { name: '앞머리 싹둑', time: 60, n: 2, need: 3, cut: 1, guide: 2, hint: '점선을 따라 쓱! 잘라요' },
  { name: '둥글게 둥글게', time: 70, n: 3, need: 5, cut: 2, guide: 2, hint: '모양이 어려우면 세밀 가위로 다듬어요' },
  { name: '알록달록 염색', time: 85, n: 3, need: 5, cut: 1, dye: 1, guide: 2, hint: '색을 고르고 문질러요' },
  { name: '꾸벅꾸벅 손님', time: 85, n: 3, need: 5, cut: 2, dye: 1, guide: 1, move: 'nod', hint: '손님이 졸아요! 고개를 조심해요' },
  { name: '뽀글뽀글 파마', time: 95, n: 3, need: 6, cut: 1, curl: 1, guide: 2, hint: '고데기를 대고 있으면 말려요. 오래 대면 타요!' },
  { name: '사자 손님', time: 115, n: 3, need: 6, cut: 2, dye: 1, curl: 1, lion: true, guide: 1, move: 'shake', hint: '어흥! 갈기를 다듬어 주세요' },
  { name: '반반 염색', time: 95, n: 3, need: 7, cut: 2, dye: 2, acc: true, guide: 1, hint: '장식도 사진과 똑같이!' },
  { name: '사진만 보고', time: 100, n: 3, need: 7, cut: 3, dye: 1, acc: true, guide: 0, move: 'nod', hint: '점선이 없어요. 사진을 잘 봐요' },
  { name: '간지럼 대장', time: 115, n: 3, need: 7, cut: 3, dye: 2, curl: 1, guide: 1, move: 'shake', hint: '히히히! 손님이 자꾸 움직여요' },
  { name: '슈퍼스타의 날', time: 125, n: 3, need: 7, cut: 3, dye: 3, curl: 1, acc: true, guide: 0, move: 'dance', hint: '오늘은 최고의 스타가 와요!' }
];
function dayOf(n) {
  if (n <= DAYS.length) return DAYS[n - 1];
  const k = n - DAYS.length;
  return { name: `끝없는 예약 ${k}`, time: Math.max(88, 122 - k * 2), n: 3, need: 7, cut: 3, dye: 1 + k % 3, curl: k % 2, acc: true, guide: k % 3 ? 0 : 1, move: ['nod', 'shake', 'dance'][k % 3], lion: k % 4 === 0, hint: '예약이 끝이 없어요!' };
}
function seeded(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ── 머리카락 ──
const row = (n, w, end, c) => Array.from({ length: n }, (_, i) => { const x = -w + 2 * w * i / (n - 1); return { x, root: rootY(x), end: end(x), curl: 0, heat: 0, col: Array(26).fill(c) }; });
const makeHair = (c, back, bang) => ({ back: row(34, 165, back, c), bang: row(21, 100, bang, c), acc: null });
const segY = (h, k) => h.root + (k + .5) * SEG;
const seen = (h, front, y) => y < h.end && (front || Math.abs(h.x) > FACE || y > CHIN + 6);
const low = (h, front, e) => front || Math.abs(h.x) > FACE ? e : Math.max(e, CHIN + 10); // 얼굴에 가린 뒷머리는 턱까지로 친다

// ── 손님 사진 ──
function makeWish(cfg, base, r) {
  const any = a => a[Math.floor(r() * a.length)], v = 170 + r() * 90, q = x => x / 165;
  const backs = [[() => v], [x => v - 70 * q(x) ** 2, x => v + 45 * q(x), x => v - 45 * q(x), x => v - 60 + 80 * q(x) ** 2], [x => v + 70 - 130 * Math.abs(q(x)), x => Math.abs(x) > 60 ? v + 60 : v - 15, x => x < 0 ? v - 10 : v + 75, x => Math.abs(x) > FACE ? 70 + r2 : v - 10]], r2 = r() * 40;
  const bangs = [[() => -8, () => -28], [x => -22 + 22 * q(x) * 1.6, x => -22 - 22 * q(x) * 1.6, x => -34 + 60 * q(x) ** 2], [x => -66 + Math.abs(x) * .95, x => Math.abs(x) % 50 < 25 ? -34 : 0]];
  const lv = () => cfg.cut === 1 ? 0 : cfg.cut === 2 ? any([0, 1, 1]) : any([1, 2, 2]);
  const w = { back: any(backs[lv()]), bang: any(bangs[lv()]), color: () => base, colors: [], curl: () => 0, acc: null };
  if (cfg.dye) {
    const cs = [0, 1, 2, 3, 4].sort(() => r() - .5), [a, b, c] = cs, ty = 120 + r() * 40;
    const kind = cfg.dye === 1 ? 0 : cfg.dye === 2 ? any([1, 2]) : any([1, 2, 3, 4]);
    w.color = [() => a, x => x < 0 ? a : b, (x, y) => y > ty ? a : base, x => Math.floor((x + 198) / 66) % 2 ? a : b, (x, y) => y < 0 ? a : y < ty ? b : c][kind]; w.colors = [[a], [a, b], [a], [a, b], [a, b, c]][kind];
  }
  if (cfg.curl) w.curl = any([() => 1, (x, front) => front ? 0 : 1, (x, front) => !front && Math.abs(x) > 70 ? 1 : 0]);
  if (cfg.acc) w.acc = { k: Math.floor(r() * 3), at: Math.floor(r() * 3) };
  return w;
}
function wishHair(w, base) { // 사진에 그릴 완성된 머리
  const h = makeHair(base, w.back, w.bang); h.acc = w.acc;
  for (const front of [false, true]) for (const s of front ? h.bang : h.back) { s.curl = w.curl(s.x, front); s.col = s.col.map((_, k) => w.color(s.x, segY(s, k))); }
  return h;
}

function newDay(n, up = freshUp(), rng = Math.random) {
  const cfg = dayOf(n), s = { n, cfg, up, rng, t: 0, left: cfg.time, served: 0, hearts: 0, money: 0, tool: 'cut', color: 0, accKind: 0, tonic: 1, hold: null, calm: 0, off: { x: 0, y: 0 }, ev: [], end: null, free: false };
  newGuest(s); return s;
}
function newFree(rng = Math.random) { const s = newDay(1, freshUp(), rng); s.free = true; s.cfg = { name: '자유 미용실', cut: 1, dye: 1, curl: 1, acc: true, guide: 0 }; newGuest(s); return s; }
function newGuest(s) {
  const r = s.rng, base = 5 + Math.floor(r() * 4), lion = s.free ? r() < .25 : !!s.cfg.lion;
  s.base = lion ? 6 : base; s.skin = Math.floor(r() * 3); s.cape = Math.floor(r() * 4); s.lion = lion;
  s.hair = makeHair(s.base, x => LONG - 25 * (x / 165) ** 2 + r() * 14, () => 62 + r() * 12);
  s.wish = s.free ? null : makeWish(s.cfg, s.base, r); s.photo = s.free ? null : wishHair(s.wish, s.base);
  s.gt = 0; s.phase = 'work'; s.pt = 0; s.hold = null; s.tool = 'cut'; if (s.wish && s.wish.colors.length) s.color = s.wish.colors[0]; s.score = scoreOf(s); s.scoreT = 0;
}

// ── 닮은 정도 ──
function wantColor(w, h, y) { // 경계 가까이는 어느 색이든 봐준다
  const c = w.color(h.x, y); for (const [a, b] of [[14, 0], [-14, 0], [0, 16], [0, -16]]) if (w.color(h.x + a, y + b) !== c) return -1; return c;
}
function each(s, fn) { s.hair.back.forEach(h => fn(h, false)); s.hair.bang.forEach(h => fn(h, true)); }
const goalEnd = (s, h, front) => low(h, front, (front ? s.wish.bang : s.wish.back)(h.x));
function scoreOf(s) {
  const w = s.wish; if (!w) return null;
  const sum = { cut: [0, 0], bang: [0, 0], dye: [0, 0], curl: [0, 0] }, add = (k, v) => { sum[k][0] += v; sum[k][1]++; };
  each(s, (h, front) => {
    add(front ? 'bang' : 'cut', Math.max(0, 1 - Math.max(0, Math.abs(low(h, front, h.end) - goalEnd(s, h, front)) - 9) / 75));
    if (s.cfg.dye) for (let k = 0; k < h.col.length && segY(h, k) < h.end; k++) { const y = segY(h, k); if (!seen(h, front, y)) continue; const c = wantColor(w, h, y); if (c >= 0) add('dye', +(h.col[k] === c)); }
    if (s.cfg.curl) { const g = w.curl(h.x, front); add('curl', g ? Math.min(1, h.curl / .7) : h.curl < .3 ? 1 : .3); }
  });
  const out = {}, parts = []; for (const k in sum) if (sum[k][1]) { out[k] = sum[k][0] / sum[k][1]; parts.push(out[k]); }
  const mean = parts.reduce((a, b) => a + b) / parts.length; let v = mean * .6 + Math.min(...parts) * .4;
  if (w.acc) { out.acc = s.hair.acc && s.hair.acc.k === w.acc.k && s.hair.acc.at === w.acc.at ? 1 : 0; v *= out.acc ? 1 : .88; }
  out.total = Math.round(v * 100); return out;
}
const heartsOf = v => v >= 92 ? 3 : v >= 82 ? 2 : v >= PASS ? 1 : 0;

// ── 손님의 움직임 ──
function offOf(s) {
  const t = s.gt, m = s.cfg.move; if (s.phase !== 'work') return { x: 0, y: 0 };
  if (m === 'nod') { const u = t % 4.4 - 3.2; return { x: 0, y: u > 0 ? Math.sin(u / 1.2 * Math.PI) * 48 : 0 }; }
  if (m === 'shake') { const on = t % 5 > 2.4 ? 1 : .15; return { x: Math.sin(t * 5) * 20 * on, y: 0 }; }
  if (m === 'dance') return { x: Math.sin(t * 2.2) * 30, y: Math.abs(Math.sin(t * 2.2)) * -18 };
  return { x: 0, y: 0 };
}

// ── 도구 ──
const ACC_AT = [{ x: -118, y: -92 }, { x: 0, y: -160 }, { x: 118, y: -92 }];
const canUse = (s, k) => k === 'cut' || k === 'fine' || k === 'grow' || !!s.cfg[k];
function setTool(s, k, arg) { if (!canUse(s, k)) return false; s.tool = k; if (k === 'dye' && arg !== undefined) s.color = arg; if (k === 'acc' && arg !== undefined) s.accKind = arg; s.hold = null; s.ev.push({ k: 'tool', tool: k }); return true; }
const brushOf = s => 38 + s.up.brush * 8;
const inFace = (x, y) => Math.abs(x) <= FACE && y < CHIN;
function down(s, x, y) {
  if (s.tool === 'fine') y -= LIFT;
  if (s.phase !== 'work' || s.end) return; const p = { x: x - s.off.x, y: y - s.off.y };
  if (s.tool === 'acc') {
    const i = ACC_AT.map((a, i) => ({ i, d: Math.hypot(a.x - p.x, a.y - p.y) })).sort((a, b) => a.d - b.d)[0]; if (i.d > 120) return;
    s.hair.acc = s.hair.acc && s.hair.acc.at === i.i && s.hair.acc.k === s.accKind ? null : { k: s.accKind, at: i.i }; s.ev.push({ k: 'acc', ...ACC_AT[i.i] }); return;
  }
  s.hold = { x, y, rx: p.x, ry: p.y }; work(s, 0);
}
function move(s, x, y) { if (!s.hold) return; s.hold.x = x; s.hold.y = s.tool === 'fine' ? y - LIFT : y; if (s.tool === 'cut' || s.tool === 'fine' || s.tool === 'dye') work(s, 0); }
function up(s) { s.hold = null; }
function work(s, dt) { // 손가락이 머리에 닿아 있는 동안. 머리가 움직이면 그만큼 어긋난다
  const p = s.hold; if (!p) return; const x = p.x - s.off.x, y = p.y - s.off.y, ox = p.rx, oy = p.ry; p.rx = x; p.ry = y;
  if (s.tool === 'cut' || s.tool === 'fine') {
    const a = Math.min(ox, x) - 5, b = Math.max(ox, x) + 5; let n = 0;
    each(s, (h, front) => {
      if (h.x < a || h.x > b) return;
      const u = Math.abs(x - ox) < 1 ? 1 : Math.max(0, Math.min(1, (h.x - ox) / (x - ox))); let c = oy + (y - oy) * u;
      if (front !== inFace(h.x, c)) return; c = Math.max(c, front ? -84 : Math.abs(h.x) > FACE ? -10 : CHIN + 8);
      if (s.wish && s.up.snap) { const g = goalEnd(s, h, front); if (Math.abs(c - g) < 8 + s.up.snap * 7) c = g; } // 명품 가위는 가까운 점선에 붙는다
      if (s.wish && s.tool === 'fine') { const g = goalEnd(s, h, front); if (c > g - 45 && c < g + 12) c = g; } // 세밀 가위는 부탁한 길이에서 멈춘다. 크게 벗어나면 그대로 잘린다
      if (c < h.end - 2) { const k = Math.floor((c - h.root) / SEG); if (n++ < 40) s.ev.push({ k: 'snip', x: h.x + s.off.x, y: c + s.off.y, len: h.end - c, c: h.col[Math.max(0, Math.min(25, k))] }); h.end = c; }
    });
  }
  if (s.tool === 'dye') {
    const R = brushOf(s), L = Math.hypot(x - ox, y - oy), m = Math.ceil(L / 14) || 1; let n = 0;
    for (let i = 1; i <= m; i++) { const qx = ox + (x - ox) * i / m, qy = oy + (y - oy) * i / m, f = inFace(qx, qy);
      each(s, (h, front) => { if (front !== f || Math.abs(h.x - qx) > R) return; const dy = Math.sqrt(R * R - (h.x - qx) ** 2) + SEG * .35; for (let k = Math.max(0, Math.floor((qy - dy - h.root) / SEG)); k < h.col.length; k++) { const sy = segY(h, k); if (sy > qy + dy) break; if (sy > qy - dy && h.col[k] !== s.color && sy - SEG / 2 < h.end && !(s.up.brush && s.wish && h.col[k] === s.wish.color(h.x, sy))) { // 강화한 붓은 맞게 칠한 곳을 덮지 않는다
          h.col[k] = s.color; n++; } } }); }
    if (n) s.ev.push({ k: 'dye', x: p.x, y: p.y, c: s.color });
  }
  if (!dt) return; const f = inFace(x, y);
  if (s.tool === 'curl') each(s, (h, front) => {
    if (front !== f || Math.abs(h.x - x) > 28 || y > h.end + 25 || y < h.root - 25 || s.up.iron && s.wish && !s.wish.curl(h.x, front)) return; const was = h.curl, v = dt * (2 + s.up.iron * .6); h.curl = Math.min(1, h.curl + v); h.heat += v;
    if (was < .8 && h.curl >= .8) s.ev.push({ k: 'curled', x: p.x, y: p.y }); if (h.heat > 3 + s.up.iron * 1.2) { h.heat = 0; h.end = Math.max(front ? -84 : CHIN + 8, h.end - 45); s.ev.push({ k: 'burn', x: h.x + s.off.x, y: h.end + s.off.y }); }
  });
  if (s.tool === 'grow' && s.tonic > 0) { let n = 0; each(s, (h, front) => { if (front !== f || Math.abs(h.x - x) > 26) return; const top = front ? 90 : LONG; if (h.end < top) { const k = Math.max(0, Math.floor((h.end - h.root) / SEG)); h.end = Math.min(top, h.end + dt * 170); n++; for (let j = k + 1; j < h.col.length && h.root + j * SEG <= h.end; j++) h.col[j] = h.col[k]; } }); if (n) { if (!s.free) s.tonic -= dt * .33; s.ev.push({ k: 'grow', x: p.x, y: p.y }); if (s.tonic <= 0) s.ev.push({ k: 'dry' }); } }
}
function done(s) {
  if (s.phase !== 'work' || s.end || s.free) return false; s.score = scoreOf(s); const v = s.score.total, h = heartsOf(v);
  if (!h) { s.ev.push({ k: 'notyet' }); return false; }
  s.hearts += h; s.served++; s.money += 10 + h * 8; s.phase = 'bye'; s.pt = 1.7; s.got = h; s.hold = null; s.ev.push({ k: 'happy', h, v }); return true;
}
function step(s, dt) {
  if (s.end) return; s.t += dt; s.gt += dt; if (!s.free) s.left -= dt;
  s.calm = Math.max(0, Math.min(1, s.calm + (s.tool === 'fine' ? 3 : -3) * dt)); s.off = offOf(s); s.off.x *= 1 - s.calm * .8; s.off.y *= 1 - s.calm * .8; // 세밀 가위를 들면 손님도 얌전해진다
  s.tonic = Math.min(1, s.tonic + dt * .05); if (s.phase === 'work') { each(s, h => { if (h.heat > 0) h.heat -= dt; }); work(s, dt); }
  s.scoreT -= dt; if (s.scoreT <= 0 && s.wish && s.phase === 'work') { s.scoreT = .15; const was = heartsOf(s.score.total); s.score = scoreOf(s); const now = heartsOf(s.score.total); if (now > was) s.ev.push({ k: 'level', h: now }); }
  if (s.phase === 'bye') { s.pt -= dt; if (s.pt <= 0) { if (s.served >= s.cfg.n) s.end = s.hearts >= s.cfg.need ? 'win' : 'lose'; else { newGuest(s); s.ev.push({ k: 'enter' }); } } }
  else if (s.left <= 0) s.end = s.hearts >= s.cfg.need ? 'win' : 'lose';
}
const starsOf = s => s.end !== 'win' ? 0 : 1 + (s.hearts >= s.cfg.need + 1 || s.hearts === s.cfg.n * 3) + (s.hearts === s.cfg.n * 3);
const payOf = s => s.money + starsOf(s) * 10 + (s.end === 'win' ? Math.round(Math.max(0, s.left) / 3) : 0);
if (typeof module !== 'undefined') module.exports = { LIFT, CHIN, FACE, LONG, SEG, DAYS, UPGRADES, ACC_AT, freshUp, dayOf, seeded, brushOf, newDay, newFree, newGuest, setTool, down, move, up, done, step, scoreOf, heartsOf, starsOf, payOf, each, goalEnd, wantColor, segY, seen, wishHair };
