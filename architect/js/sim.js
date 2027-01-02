// 건축가 게임의 규칙 (집 그리기, 햇빛 창문, 다리 놓기, 지진 견디기, 비바람 시험)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { rod: [60, 120, 200], desk: [60, 120, 200], putty: [60, 120] }, CHEER = '최고의 건축가!';
// care: 이 부탁에 맞는 놀이와 차례(그리기 → 빛 → 짓기 → 시험), main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람
const ROUNDS = {
  school: { say: '강 건너 학교에 갈 다리가 필요해요!', e: '🏫', name: '학교 가는 다리', look: 0, bg: '#cdebd6', care: ['bridge'], main: 'bridge' },
  home: { say: '식구에게 꼭 맞는 집을 그려 주세요!', e: '🏠', name: '우리 집', look: 1, bg: '#ffe6c0', care: ['rooms', 'sun'], main: 'rooms' },
  tower: { say: '지진에도 끄떡없는 건물이 필요해요!', e: '🏢', name: '튼튼 빌딩', look: 5, bg: '#d6dff7', care: ['rooms', 'quake'], main: 'quake' },
  cat: { say: '방이 어두워요. 햇빛이 들면 좋겠어요!', e: '🐱', name: '햇살 좋은 집', look: 2, bg: '#fff0b8', care: ['rooms', 'sun'], main: 'sun' },
  sea: { say: '바닷가라 비바람이 아주 세요!', e: '🌊', name: '바닷가 집', look: 4, bg: '#c5e7f5', care: ['sun', 'storm'], main: 'storm' },
  library: { say: '밝고 튼튼한 도서관을 지어 주세요!', e: '📚', name: '꼬마 도서관', look: 3, bg: '#e8dcf8', care: ['sun', 'quake'], main: 'sun' },
  island: { say: '섬마을에 집과 다리를 놓아 주세요!', e: '🏝️', name: '섬마을 다리', look: 4, bg: '#c9efe8', care: ['rooms', 'bridge'], main: 'bridge' },
  hall: { say: '크고 튼튼한 마을 회관을 지어 주세요!', e: '🏛️', name: '마을 회관', look: 1, bg: '#ffd9c7', care: ['rooms', 'sun', 'quake', 'storm'], main: 'quake' }
};
const DAYS = [
  { name: '첫 다리', time: 125, need: 4, v: 1, list: [['school', 'bridge'], ['home', 'rooms']], hint: '점과 점을 이어 세모를 만들어요' },
  { name: '흔들흔들', time: 110, need: 4, v: 1.1, list: [['tower', 'quake'], ['cat', 'sun']], hint: '똑바로 설 때 톡!' },
  { name: '바닷가 집', time: 150, need: 4, v: 1.2, list: [['sea', 'storm'], ['home', 'rooms', 'sun']], hint: '선풍기에 불이 켜지면 덧문을!' },
  { name: '섬마을', time: 170, need: 4, v: 1.3, list: [['island', 'rooms', 'bridge'], ['tower', 'quake']], hint: '막대를 아껴 써요' },
  { name: '여름 처마', time: 210, need: 6, v: 1.42, list: [['cat', 'rooms', 'sun'], ['school', 'bridge'], ['sea', 'storm']], hint: '처마로 그늘을 만들어요' },
  { name: '커다란 추', time: 215, need: 6, v: 1.55, list: [['tower', 'rooms', 'quake'], ['library', 'sun'], ['school', 'bridge']], hint: '추는 기우는 반대쪽으로!' },
  { name: '깊은 골짜기', time: 230, need: 6, v: 1.68, list: [['island', 'rooms', 'bridge'], ['sea', 'storm'], ['library', 'sun']], hint: '이번에는 다리 아래를 받쳐요' },
  { name: '여진이 와요', time: 230, need: 6, v: 1.8, list: [['library', 'sun', 'quake'], ['home', 'rooms'], ['sea', 'storm']], hint: '버팀대가 풀리면 다시 톡!' },
  { name: '바쁜 사무소', time: 250, need: 6, v: 1.9, list: [['sea', 'sun', 'storm'], ['tower', 'quake'], ['island', 'rooms', 'bridge']], hint: '모두 빨라졌어요' },
  { name: '마을 회관', time: 295, need: 7, v: 2.04, list: [['hall', 'rooms', 'quake', 'storm'], ['cat', 'sun'], ['island', 'rooms', 'bridge']], hint: '온 마을이 지켜봐요!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };

// ── 집 그리기: 땅(cols × rows)을 방 조각으로 빈틈없이 나눈다. 나무가 있는 칸은 비운다 ──
const CELL = 82, TRAY = [[-430, -95], [430, -95], [-430, 130], [430, 130], [0, 252]], TZ = .62;
const spin = a => { const h = Math.max(...a.map(c => c[1])); return a.map(([x, y]) => [h - y, x]); }; // 오른쪽으로 90도
const flat = a => { const mx = Math.min(...a.map(c => c[0])), my = Math.min(...a.map(c => c[1])); return a.map(([x, y]) => [x - mx, y - my]).sort((p, q) => p[1] - q[1] || p[0] - q[0]); };
const wide = a => [Math.max(...a.map(c => c[0])) + 1, Math.max(...a.map(c => c[1])) + 1];
function plot(rng, W, H, n, trees) {
  for (;;) {
    const own = {}, tree = new Set(); while (tree.size < trees) tree.add(Math.floor(rng() * W) + ',' + Math.floor(rng() * H));
    const free = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !tree.has(x + ',' + y) && own[x + ',' + y] === undefined, all = W * H - trees, room = [];
    for (let i = 0; i < n; i++) {
      const size = Math.floor((all + i) / n); let at0 = null; for (let y = 0; y < H && !at0; y++) for (let x = 0; x < W && !at0; x++) if (free(x, y)) at0 = [x, y]; if (!at0) break;
      const c = [at0]; own[at0.join()] = i; while (c.length < size) { const e = []; c.forEach(([x, y]) => [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([a, b]) => { if (free(x + a, y + b)) e.push([x + a, y + b]); })); if (!e.length) break; const q = pick(rng, e); own[q.join()] = i; c.push(q); } room.push(c);
    }
    if (room.length === n && room.every((c, i) => c.length === Math.floor((all + i) / n) && Math.max(...wide(flat(c))) < 4)) return { W, H, tree, room };
  }
}
// ── 다리: 막대는 용수철처럼 늘고 줄며, 너무 세게 당겨지거나 눌리면 부러진다 ──
const LONG = 236, STIFF = 420, ROLL = 3, SNAP = 4100;
function river(rng, n, flip, extra) {
  const seg = [0, 0, 200, 190, 165][n], H = 135, Y = flip ? -50 : 72, k = flip ? 1 : -1, dots = [];
  for (let i = 0; i <= n; i++) dots.push({ x: (i - n / 2) * seg, y: Y, deck: 1, fix: i === 0, roll: i === n }); for (let i = 0; i < n; i++) dots.push({ x: (i + .5 - n / 2) * seg, y: Y + k * H });
  if (extra) dots.push({ x: (rng() < .5 ? -1 : 1) * seg * (n % 2 ? .5 : n > 2 ? 1 : 0), y: Y + k * (H + 102), far: 1 });
  const want = []; for (let i = 0; i < n; i++) want.push([i, n + 1 + i], [i + 1, n + 1 + i]); for (let i = 0; i < n - 1; i++) want.push([n + 1 + i, n + 2 + i]); return { n, seg, Y, flip, dots, want, half: n / 2 * seg, sag: 30 + n * 7.5 };
}
function frame(b, bars) { return { q: b.dots.map(d => ({ ...d, vx: 0, vy: 0 })), bars: [...Array.from({ length: b.n }, (_, i) => [i, i + 1, 1]), ...bars].map(([a, c, deck]) => ({ a, c, deck, L: dist(b.dots[a].x, b.dots[a].y, b.dots[c].x, b.dots[c].y), F: 0 })) }; }
// 한 순간 힘을 셈한다. x: 차가 있는 곳, W: 차 무게. 부러진 막대를 돌려준다
function press(f, b, x, W, max, dt) {
  const N = 12, h = dt / N, out = [];
  for (let k = 0; k < N; k++) {
    for (const q of f.q) { q.fx = q.roll ? (b.half - q.x) * ROLL : 0; q.fy = 90; }
    for (const e of f.bars) { const A = f.q[e.a], C = f.q[e.c], dx = C.x - A.x, dy = C.y - A.y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, F = STIFF * (l - e.L) + 16 * ((C.vx - A.vx) * ux + (C.vy - A.vy) * uy); e.F += (F - e.F) * .05; A.fx += F * ux; A.fy += F * uy; C.fx -= F * ux; C.fy -= F * uy; }
    if (x > -b.half && x < b.half) { const e = f.bars.find(e => e.deck && f.q[e.a].x <= x && f.q[e.c].x >= x); if (e) { const A = f.q[e.a], C = f.q[e.c], u = (x - A.x) / (C.x - A.x || 1); A.fy += W * (1 - u); C.fy += W * u; } }
    for (const q of f.q) if (!q.fix && !(q.off = !f.bars.some(e => f.q[e.a] === q || f.q[e.c] === q))) { const m = 1.2, d = Math.pow(.12, h); q.vx = (q.vx + q.fx / m * h) * d; q.vy = (q.vy + q.fy / m * h) * d; if (q.roll) { q.y = b.Y; q.vy = 0; } q.x += q.vx * h; q.y += q.vy * h; }
  }
  f.bars = f.bars.filter(e => { if (Math.abs(e.F) < max) return true; out.push(e); return false; }); return out;
}
const deckY = (f, b, x) => { const e = f.bars.find(e => e.deck && f.q[e.a].x <= x && f.q[e.c].x >= x); if (!e) return x <= -b.half || x >= f.q[b.n].x ? b.Y : null; const A = f.q[e.a], C = f.q[e.c]; return A.y + (C.y - A.y) * (x - A.x) / (C.x - A.x || 1); };
// ── 햇빛: 벽은 x = WALL, 바닥은 y = FLOOR. 창 높이 h, 처마 길이 L, 해 높이 a(각도) ──
const WALL = -150, FLOOR = 226, EAVE = -124, PANE = 46;
const beam = (q, a) => { const k = Math.tan(a); return q.k === 'win' ? [WALL + (FLOOR - q.h - PANE) / k, WALL + (FLOOR - q.h + PANE) / k] : [WALL + 16 / k, WALL + (FLOOR - EAVE) / k - q.L]; }; // 바닥에 닿는 빛의 앞뒤 끝
// ── 지진: 층마다 따로 찌그러진다. 세모 버팀대를 똑바로 설 때 끼운다 ──
const BASE = 226, FW = 290, story = n => n > 3 ? 88 : 108;
// ── 비바람: 선풍기 두 대와 천장 물뿌리개 ──
const HATCH = { left: [-262, 62], right: [262, 62], top: [0, -168] }, HOLES = [[-150, -128], [150, -128], [-78, -30], [84, -24], [-120, 150], [120, 150], [0, 70]];

const PLAYS = {
  rooms: { icon: '📐', tell: '방 조각을 땅에 빈틈없이! 톡 치면 돌아가요',
    open(s, p, v) { p.R = 2; p.r = 0; p.miss = 0; p.gap = 0; this.lot(s, p); },
    lot(s, p) { const v = s.cfg.v, big = p.r + (v > 1.25 ? 1 : 0) + (v > 1.75 ? 1 : 0), [W, H, n, t] = [[4, 3, 3, 0], [4, 3, 3, 1], [4, 4, 4, 1], [5, 4, 5, 2]][Math.min(3, v > 1.38 ? big + (p.r ? 0 : 0) : big ? 2 * 1 : 0)]; const q = plot(s.rng, W, H, n, v > 1.38 ? t : 0), slots = shuffle(s.rng, [...Array(n).keys()]); Object.assign(p, q, { X: -W * CELL / 2, Y: -205 + (4 - H) * 30, g: null });
      p.a = q.room.map((c, i) => { let a = flat(c), turn = Math.floor(s.rng() * 4); const goal = [Math.min(...c.map(q => q[0])), Math.min(...c.map(q => q[1]))], fit = a; for (let j = 0; j < turn; j++) a = flat(spin(a)); return { i, c: a, fit, goal, slot: slots[i], on: null, x: TRAY[slots[i]][0], y: TRAY[slots[i]][1], rot: 0 }; }); },
    at(p, a) { const [w, h] = wide(a.c); return a === p.g ? [a.x, a.y, 1] : a.on ? [p.X + (a.on[0] + w / 2) * CELL, p.Y + (a.on[1] + h / 2) * CELL, 1] : [...TRAY[a.slot], TZ]; },
    spot(p, a) { const [w, h] = wide(a.c), ox = Math.round((a.x - w * CELL / 2 - p.X) / CELL), oy = Math.round((a.y - h * CELL / 2 - p.Y) / CELL); return dist(a.x, a.y, p.X + (ox + w / 2) * CELL, p.Y + (oy + h / 2) * CELL) < 62 && this.can(p, a, ox, oy) ? [ox, oy] : null; },
    can(p, a, ox, oy) { const used = new Set(p.tree); for (const b of p.a) if (b !== a && b.on) for (const [x, y] of b.c) used.add(x + b.on[0] + ',' + (y + b.on[1])); return a.c.every(([x, y]) => { const X = x + ox, Y = y + oy; return X >= 0 && Y >= 0 && X < p.W && Y < p.H && !used.has(X + ',' + Y); }); },
    down(s, p, x, y) { if (p.gap > 0) return; let b = null, D = 1e9; for (const a of p.a) { const [X, Y, z] = this.at(p, a), [w, h] = wide(a.c), d = Math.min(...a.c.map(([i, j]) => dist(x, y, X + (i + .5 - w / 2) * CELL * z, Y + (j + .5 - h / 2) * CELL * z))) - (a.on ? 24 : 0); if (d < (a.on ? 24 : 78) && d < D) { D = d; b = a; } } if (!b) return; const [X, Y, z] = this.at(p, b); p.was = b.on; b.on = null; p.g = b; b.ox = (X - x) / z; b.oy = (Y - y) / z; b.x = x + b.ox; b.y = y + b.oy; p.far = 0; s.ev.push({ k: 'grab' }); },
    move(s, p, x, y) { const a = p.g; if (!a) return; p.far = Math.max(p.far, dist(x, y, s.hold.x0, s.hold.y0)); a.x = x + a.ox; a.y = y + a.oy; },
    up(s, p) { const a = p.g; p.g = null; if (!a) return; if (p.far < 16) { if (p.was) return; a.c = flat(spin(a.c)); a.rot = .18; s.ev.push({ k: 'tick', up: 1 }); return; } const q = this.spot(p, a); if (!q) { if (Math.abs(a.x) < 260 && a.y < 190) { p.miss++; no(s, a.x, a.y, '여기에는 안 맞아요'); } return; } a.on = q; ok(s, ...this.at(p, a).slice(0, 2), '쏙!'); if (p.a.every(a => a.on)) { p.gap = 1.2; s.ev.push({ k: 'boom', x: 0, y: -60, s: '집이 완성됐어요!' }); } },
    step(s, p, dt) { for (const a of p.a) a.rot = Math.max(0, a.rot - dt); if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, 1.06 - p.miss * .02 - slow(p.t, 24 + s.up.desk * 2, 62)); this.lot(s, p); } return; } if (p.t > 75) G.done(s, (p.r + p.a.filter(a => a.on).length / p.a.length) / p.R * .8); } },

  sun: { icon: '☀️', tell: '창을 위아래로 옮겨 햇빛을 비춰 줘요',
    open(s, p, v) { p.n = v > 1.38 ? 4 : 3; p.i = -1; p.sum = 0; this.nx(s, p); },
    nx(s, p) { p.i++; p.f = 0; p.u = 0; p.gap = 0; const r = s.rng; p.q = { k: s.cfg.v > 1.38 && p.i % 2 ? 'eave' : 'win', ph: r() * 6, pa: r() * 6, h: 0, L: 0, who: p.i % 4, lit: 0 }; const d = this.best(s, p); if (p.q.k === 'win') p.q.h = d > 20 ? -96 : 136; else p.q.L = d > 130 ? 8 : 262; p.g = 0; },
    sun: (s, p) => { const q = p.q, w = .3 + s.cfg.v * .3; return q.k === 'win' ? .56 + Math.sin(p.u * w + q.ph) * .15 : .83 + Math.sin(p.u * w + q.ph) * .12; },
    // 햇빛이 필요한 친구가 있는 곳(바닥의 x). 처마 때는 화분과 아이스크림 사이의 가운데
    who: (s, p) => { const q = p.q, w = .3 + s.cfg.v * .32; return q.k === 'win' ? WALL + 285 + Math.sin(p.u * w + q.pa) * 95 : WALL + 190 + Math.sin(p.u * w * .8 + q.pa) * 42; },
    best(s, p) { const k = Math.tan(this.sun(s, p)), d = this.who(s, p) - WALL; return p.q.k === 'win' ? clamp(FLOOR - d * k, -110, 150) : clamp((FLOOR - EAVE) / k - d, 0, 270); }, GAP: 62,
    down(s, p, x, y) { p.g = 1; p.q.o = p.q.k === 'win' ? clamp(p.q.h - y, -60, 60) : clamp(WALL - p.q.L - x, -60, 60); },
    move(s, p, x, y) { if (!p.g || p.gap > 0) return; if (p.q.k === 'win') p.q.h = clamp(y + p.q.o, -110, 150); else p.q.L = clamp(WALL - x - p.q.o, 0, 270); }, up(s, p) { p.g = 0; },
    step(s, p, dt) { const q = p.q; if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (p.i + 1 >= p.n) return G.done(s, .06 + p.sum / p.n); this.nx(s, p); } return; } p.u += dt; const [a, b] = beam(q, this.sun(s, p)), x = this.who(s, p), e = s.up.desk * 5 - s.cfg.v * 4; q.lit = q.k === 'win' ? x > a - 8 - e && x < b + 8 + e : x - this.GAP < b + e && x + this.GAP > b - e; q.cold = q.k === 'eave' && x - this.GAP >= b + e; q.hot = q.k === 'eave' && x + this.GAP <= b - e; const N = this.need(s); if (q.lit) { p.f += dt; if (Math.floor(p.f / 1.5) !== Math.floor((p.f - dt) / 1.5)) s.ev.push({ k: 'plus', x, y: 90, s: '♥' }); } else p.f = Math.max(0, p.f - dt * .7);
      const late = p.u > N * 2.9; if (p.f >= N || late) { p.sum += late ? p.f / N * .5 : clamp(1.06 - Math.max(0, p.u - N - 1.8) / (N * 1.5), .4, 1); p.gap = .9; p.g = 0; s.hold = null; if (late) no(s, x, 60, '다음 방으로 가요'); else ok(s, x, 60, q.k === 'win' ? '따뜻해요!' : '시원해요!'); } },
    need: s => 5.2 - (s.cfg.v > 1.38 ? 1 : 0) },

  bridge: { icon: '🌉', tell: '점과 점을 쭉 이어 세모를 만들고, 출발!',
    open(s, p, v) { p.list = v < 1.25 ? [2, 3] : v < 1.6 ? [2, 3, 3] : [3, 3, 4]; p.R = p.list.length; p.r = 0; p.oops = 0; this.site(s, p); },
    site(s, p) { const v = s.cfg.v, n = p.list[p.r]; p.b = river(s.rng, n, v > 1.6 && p.r === 1, v > 1.28 && p.r > 0); p.bars = []; p.st = 'build'; p.stock = p.b.want.length + (v < 1.28 ? 2 : 1) + (s.up.rod > 2 ? 1 : 0); p.wait = 11 + n * 5 - v * 2.4; p.from = null; p.f = null; p.truck = v > 1.38 && p.r === p.R - 1 ? 1 : 0; p.x = -560; },
    weight: p => p.truck ? 2650 : 2300, max: s => SNAP + s.up.rod * 120, GO: [468, 222],
    near: (p, x, y, r) => { let j = -1, D = r; p.b.dots.forEach((d, i) => { const q = dist(x, y, d.x, d.y); if (q < D) { D = q; j = i; } }); return j; },
    has: (p, a, c) => Math.abs(a - c) === 1 && Math.max(a, c) <= p.b.n || p.bars.some(e => e[0] === a && e[1] === c || e[0] === c && e[1] === a),
    down(s, p, x, y) { if (p.st !== 'build') return; if (dist(x, y, ...this.GO) < 80) { s.hold = null; this.go(s, p); return; } const j = this.near(p, x, y, 66); p.from = j < 0 ? null : j; p.fx = x; p.fy = y; if (j >= 0) return s.ev.push({ k: 'grab' }); let b = -1, D = 30; p.bars.forEach((e, i) => { const A = p.b.dots[e[0]], C = p.b.dots[e[1]], L2 = (C.x - A.x) ** 2 + (C.y - A.y) ** 2, u = clamp(((x - A.x) * (C.x - A.x) + (y - A.y) * (C.y - A.y)) / L2, 0, 1), d = dist(x, y, A.x + (C.x - A.x) * u, A.y + (C.y - A.y) * u); if (d < D) { D = d; b = i; } }); if (b >= 0) { p.bars.splice(b, 1); p.stock++; s.ev.push({ k: 'tick' }); } },
    move(s, p, x, y) { if (p.from === null || p.st !== 'build') return; p.fx = x; p.fy = y; const j = this.near(p, x, y, 50); if (j < 0 || j === p.from) return; const A = p.b.dots[p.from], C = p.b.dots[j]; if (dist(A.x, A.y, C.x, C.y) > LONG) { if (p.long !== j) no(s, x, y, '너무 멀어요'); p.long = j; return; } p.long = -1; if (!this.has(p, p.from, j)) { if (p.stock <= 0) { no(s, x, y, '막대가 없어요'); p.from = null; return; } p.bars.push([p.from, j]); p.stock--; ok(s, (A.x + C.x) / 2, (A.y + C.y) / 2, '척!'); } p.from = j; },
    up(s, p) { p.from = null; },
    go(s, p) { p.st = 'run'; p.from = null; p.x = -540; p.u = 0; p.f = frame(p.b, p.bars); s.ev.push({ k: 'whoosh' }); },
    step(s, p, dt) { const v = s.cfg.v; if (p.st === 'build') { if (p.t > 84) return G.done(s, p.r / p.R * .8); if ((p.wait -= dt) <= 0) { s.hold = null; this.go(s, p); } return; } p.u += dt;
      if (p.st === 'run') { p.x += 330 * dt; const cut = press(p.f, p.b, p.x, this.weight(p), this.max(s), dt), y = deckY(p.f, p.b, p.x); if (cut.length && !p.cut) { p.cut = 1; s.ev.push({ k: 'tick' }); } p.y = y; if (y === null || y > p.b.Y + p.b.sag) { p.st = 'fall'; p.u = 0; p.y = y || p.b.Y; p.vy = 0; p.oops++; p.cut = 0; no(s, p.x, p.b.Y - 90, '앗, 세모가 모자라요!'); } else if (p.x > p.b.half + 130) { p.st = 'ok'; p.u = 0; p.cut = 0; s.ev.push({ k: 'boom', x: 0, y: -60, s: '튼튼해요!' }); } }
      else if (p.st === 'fall') { p.vy += 900 * dt; p.y = Math.min(262, p.y + p.vy * dt); press(p.f, p.b, 9999, 0, 1e9, dt); if (p.u > 1.5) { p.st = 'build'; p.f = null; p.wait = 12; if (p.t > 70) G.done(s, p.r / p.R * .8); } }
      else if (p.u > .9) { if (++p.r >= p.R) return G.done(s, 1.06 - p.oops * .13 - slow(p.t, 17 + p.R * 5, 55)); this.site(s, p); } } },

  quake: { icon: '🏢', tell: '찌그러진 층이 똑바로 설 때 톡! 버팀대를 끼워요',
    open(s, p, v) { p.R = 3; p.r = 0; p.wrong = 0; this.tower(s, p); },
    tower(s, p) { const v = s.cfg.v, n = p.r + (v > 1.25 ? 1 : 0) > 1 ? 4 : 3; p.n = n; p.fl = Array.from({ length: n }, (_, i) => ({ on: 0, w: (1.75 + v * .5) * (.85 + s.rng() * .35), ph: s.rng() * 6, off: 0, pop: 0 })); p.st = 'brace'; p.u = 0; p.after = v > 1.72 ? 1 : 0; p.B = 0; p.bx = 0; p.g = 0; },
    fine: p => Math.max(0, p.wrong - 2) * .055, tol: s => 21 - s.cfg.v * 2.4 + s.up.rod * 1.2, skew: (p, f) => f.on ? 0 : Math.sin(p.u * f.w + f.ph) * 46, lean: p => p.st === 'ball' ? Math.sin(p.u * p.w) * p.B : 0,
    floorAt: (p, y) => clamp(Math.floor((BASE - y) / story(p.n)), 0, p.n - 1), top: p => BASE - p.n * story(p.n),
    down(s, p, x, y) { if (p.st === 'ball') { p.g = 1; return; } if (p.st !== 'brace') return; s.hold = null; if (Math.abs(x) > 300 || y > 285 || y < this.top(p) - 50) return; const i = this.floorAt(p, y), f = p.fl[i], Y = BASE - (i + .5) * story(p.n); if (f.on || f.off > 0) return; if (Math.abs(this.skew(p, f)) < this.tol(s)) { f.on = 1; ok(s, 0, Y, '딱!'); } else { f.off = .9; p.wrong++; no(s, 0, Y, '삐뚤어요!'); return; }
      if (p.after && p.fl.filter(f => f.on).length === p.n - 1) { p.after = 0; const a = pick(s.rng, p.fl.filter(g => g.on && g !== f)); a.on = 0; a.ph = 1.6 - p.u * a.w; s.ev.push({ k: 'whoosh' }); s.ev.push({ k: 'plus', x: 0, y: -60, s: '여진이에요! 하나가 풀렸어요' }); }
      if (p.fl.every(f => f.on)) { if (s.cfg.v > 1.5) { p.st = 'ball'; p.u = 0; p.B = 62; p.w = 2.3 + s.cfg.v * .35; p.half = 0; p.bx = 0; s.ev.push({ k: 'ask' }); } else this.calm(s, p); } },
    calm(s, p) { p.st = 'calm'; p.u = 0; s.hold = null; p.g = 0; s.ev.push({ k: 'boom', x: 0, y: -60, s: '끄떡없어요!' }); },
    move(s, p, x) { if (p.st === 'ball' && p.g) p.bx = clamp(x, -170, 170); }, up(s, p) { p.g = 0; },
    step(s, p, dt) { p.u += dt; for (const f of p.fl) f.off = Math.max(0, f.off - dt); if (p.t > 66) return G.done(s, (p.r + p.fl.filter(f => f.on).length / p.n * .8) / p.R * .85 - this.fine(p)); if (p.st === 'calm') { if (p.u > 1) { if (++p.r >= p.R) return G.done(s, 1.06 - this.fine(p) - slow(p.t, 33, 60)); this.tower(s, p); } return; }
      if (p.st === 'ball') { if (!p.g) p.bx *= Math.pow(.05, dt); const h = Math.floor((p.u * p.w - Math.PI / 2) / Math.PI); if (h !== p.half && p.u * p.w > 1.6) { p.half = h; const d = Math.sign(this.lean(p)); if (p.bx * d < -60) { p.B *= .62; ok(s, p.bx, this.top(p) - 60, '쓱!'); if (p.B < 15) this.calm(s, p); } else { p.B = Math.min(66, p.B * 1.06); if (p.bx * d > 40) { p.wrong += .5; no(s, p.bx, this.top(p) - 60, '반대쪽이에요!'); } } } } } },

  storm: { icon: '🌧️', tell: '바람 오는 쪽 덧문을 쭉! 새는 곳은 꾹 눌러 막아요',
    open(s, p, v) { p.n = 8; p.i = 0; p.wet = 0; p.hit = 0; p.shut = { left: 0, right: 0, top: 0 }; p.holes = []; p.st = 'rest'; p.u = 1; p.on = []; p.fix = 0; p.g = null; p.tot = 0; },
    warn: s => 2.7 - s.cfg.v * .45, blow: s => 1.5,
    down(s, p, x, y) { const h = p.holes.find(h => dist(x, y, h.x, h.y) < 72); if (h) { p.g = { h }; return; } const k = Object.keys(HATCH).find(k => dist(x, y, HATCH[k][0], HATCH[k][1] - (k === 'top' ? 0 : 30)) < 100); if (k) p.g = { k }; },
    move(s, p, x, y) { const q = p.g; if (!q || !q.k) return; const d = q.k === 'top' ? Math.abs(x - s.hold.x0) : y - s.hold.y0; if (d > 52) { p.g = null; if (p.shut[q.k] > 0) return; p.shut[q.k] = 2; const want = p.on.includes(q.k); s.ev.push({ k: want ? 'snap' : 'tick', x: HATCH[q.k][0], y: HATCH[q.k][1], s: '철컥!' }); } },
    up(s, p) { p.g = null; },
    leak(s, p) { const c = HOLES.filter(([x, y]) => !p.holes.some(h => h.x === x && h.y === y)); if (!c.length) return; const [x, y] = pick(s.rng, c), big = s.cfg.v > 1.38 && s.rng() < .35; p.holes.push({ x, y, big, u: 0, need: (big ? .95 : .5) - s.up.putty * .08, t: 0 }); p.tot++; s.ev.push({ k: 'ask' }); },
    step(s, p, dt) { const v = s.cfg.v; for (const k in p.shut) if (p.shut[k] > 0 && !(p.st === 'blow' && p.on.includes(k))) p.shut[k] = Math.max(0, p.shut[k] - dt); for (const h of p.holes) { h.t += dt; p.wet += dt * (h.big ? .0085 : .006); } const q = p.g; if (q && q.h) { q.h.u += dt; if (q.h.u >= q.h.need) { p.holes = p.holes.filter(h => h !== q.h); p.fix++; p.g = null; ok(s, q.h.x, q.h.y, '꽉!'); } }
      if ((p.u -= dt) > 0) return; if (p.st === 'rest') { if (p.i >= p.n) { if (p.holes.length && p.late !== 1) { p.late = 1; p.u = 2.5; return; } return G.done(s, 1.04 - p.wet); } const S3 = v > 1.28 ? ['left', 'right', 'top'] : ['left', 'right']; p.on = v > 1.62 && p.i % 3 === 2 ? shuffle(s.rng, S3).slice(0, 2) : [pick(s.rng, S3)]; p.st = 'warn'; p.u = this.warn(s) + (p.on.length - 1) * .75; s.ev.push({ k: 'tick', up: 1 }); }
      else if (p.st === 'warn') { p.st = 'blow'; p.u = this.blow(s); s.ev.push({ k: 'whoosh' }); let bad = 0; for (const k of p.on) if (p.shut[k] <= 0) { bad++; p.wet += .09 / p.on.length; no(s, ...HATCH[k], '비가 들어와요!'); } if (!bad) { p.hit++; s.ev.push({ k: 'plus', x: 0, y: -60, s: '막았다!' }); } if (p.i > 0 || v > 1.3) this.leak(s, p); if (v > 1.38 && p.i % 3 === 1) this.leak(s, p); }
      else { p.st = 'rest'; p.i++; p.on = []; p.u = .75 - v * .2; } } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 사무소', moreTime: 250, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, CELL, TRAY, TZ, spin, flat, wide, plot, river, frame, press, deckY, LONG, SNAP, WALL, FLOOR, EAVE, PANE, beam, BASE, FW, story, HATCH, HOLES };
