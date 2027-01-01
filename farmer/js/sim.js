// 농부 게임의 규칙 (씨 뿌리기, 두더지 쫓기, 밀 거두기, 물 주기, 과일 따기)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { glove: [60, 120, 200], can: [60, 120, 200], wheel: [60, 120] }, CHEER = '농사의 달인!';
// care: 이 부탁에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람
const ROUNDS = {
  corn: { say: '옥수수 씨를 뿌려 주세요!', e: '🌽', name: '옥수수밭', look: 0, bg: '#ffeab0', care: ['seed', 'mole'], main: 'seed' }, apple: { say: '사과가 빨갛게 익었어요!', e: '🍎', name: '사과밭', look: 2, bg: '#ffd6cf', care: ['water', 'fruit'], main: 'fruit' },
  mole: { say: '두더지가 밭을 파헤쳐요!', e: '🥕', name: '당근밭', look: 1, bg: '#ffdcb8', care: ['seed', 'mole'], main: 'mole' }, salad: { say: '상추 싹이 시들시들해요', e: '🥬', name: '상추밭', look: 5, bg: '#d3f2c8', care: ['mole', 'water'], main: 'water' },
  bread: { say: '빵을 만들 밀이 필요해요', e: '🍞', name: '밀밭', look: 4, bg: '#f7e2bb', care: ['mole', 'wheat'], main: 'wheat' }, flower: { say: '해바라기밭을 만들고 싶어요', e: '🌻', name: '해바라기밭', look: 0, bg: '#cfeaff', care: ['seed', 'water'], main: 'seed' },
  juice: { say: '사과 주스를 만들고 싶어요', e: '🧃', name: '주스 가게', look: 3, bg: '#ffe0ea', care: ['mole', 'fruit'], main: 'fruit' }, feast: { say: '잔치에 쓸 밀과 사과가 필요해요', e: '🎉', name: '마을 잔치', look: 4, bg: '#e6dcff', care: ['wheat', 'fruit'], main: 'wheat' }
};
const DAYS = [
  { name: '첫 농사', time: 95, need: 4, v: 1, list: [['corn', 'seed'], ['apple', 'fruit']], hint: '구멍 위에 올 때 톡!' },
  { name: '두더지 소동', time: 100, need: 4, v: 1.1, list: [['mole', 'mole'], ['salad', 'water']], hint: '지렁이는 우리 친구예요' },
  { name: '밀 거두기', time: 120, need: 4, v: 1.2, list: [['bread', 'wheat'], ['flower', 'seed', 'water']], hint: '지나간 길은 느려져요' },
  { name: '사과 따는 날', time: 125, need: 4, v: 1.3, list: [['apple', 'water', 'fruit'], ['mole', 'mole']], hint: '빨갛게 익은 것만 똑!' },
  { name: '오리 가족', time: 170, need: 6, v: 1.42, list: [['bread', 'mole', 'wheat'], ['corn', 'seed'], ['juice', 'fruit']], hint: '오리 가족이 지나가요' },
  { name: '뜨거운 여름', time: 170, need: 6, v: 1.55, list: [['salad', 'water'], ['mole', 'seed', 'mole'], ['apple', 'fruit']], hint: '해님이 비추면 금방 말라요' },
  { name: '안전모 두더지', time: 180, need: 6, v: 1.68, list: [['mole', 'mole'], ['flower', 'seed', 'water'], ['bread', 'wheat']], hint: '안전모를 쓰면 톡톡 두 번!' },
  { name: '까치가 왔어요', time: 185, need: 6, v: 1.8, list: [['juice', 'mole', 'fruit'], ['corn', 'seed'], ['salad', 'water']], hint: '까치보다 먼저 따요' },
  { name: '바쁜 가을', time: 210, need: 6, v: 1.9, list: [['feast', 'wheat', 'fruit'], ['mole', 'seed', 'mole'], ['salad', 'water']], hint: '모두 빨라졌어요' },
  { name: '마을 잔치', time: 240, need: 6, v: 2, list: [['feast', 'wheat', 'fruit'], ['corn', 'seed', 'mole'], ['flower', 'seed', 'water']], hint: '온 마을이 기다려요!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const LANE = [[], [170], [95, 235], [50, 160, 270]], HILL = Array.from({ length: 12 }, (_, i) => [-405 + (i % 4) * 270, -95 + Math.floor(i / 4) * 160]), POT = n => n < 5 ? [[-250, -10], [250, -10], [-250, 215], [250, 215]] : [[-380, -10], [0, -10], [380, -10], [-380, 215], [0, 215], [380, 215]].slice(0, n), TWIG = [[-440, -130], [-235, -175], [0, -140], [235, -175], [440, -130], [-345, 25], [-120, 10], [120, 10], [345, 25]];
const COLS = 9, ROWS = 4, WX = c => -448 + c * 112, WY = r => -130 + r * 112, CELL = (x, y) => [Math.round((x + 448) / 112), Math.round((y + 130) / 112)], LOW = .24, HIGH = .82;
// 돌을 피해 a칸에서 b칸까지 가는 길. 아직 안 벤 밀 쪽을 먼저 고른다
function trail(F, a, b) { const key = (c, r) => r * COLS + c, D = Array(COLS * ROWS).fill(1e9), P = {}, q = [[0, a[0], a[1]]]; D[key(...a)] = 0; while (q.length) { q.sort((x, y) => x[0] - y[0]); const [d, c, r] = q.shift(); if (c === b[0] && r === b[1]) { const w = []; let k = key(c, r); while (k !== key(...a)) { w.unshift([k % COLS, Math.floor(k / COLS)]); k = P[k]; } return w; } if (d > D[key(c, r)]) continue; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const C = c + dc, R = r + dr, k = key(C, R); if (C < 0 || R < 0 || C >= COLS || R >= ROWS || F[k] === 2) continue; const e = d + (F[k] ? 1 : 1.7); if (e < D[k]) { D[k] = e; P[k] = key(c, r); q.push([e, C, R]); } } } return null; }
const PLAYS = {
  seed: { icon: '🌱', tell: '씨앗 통이 구멍 위에 올 때 톡! 씨를 쏙 넣어요',
    open(s, p, v) { p.R = v < 1.4 ? 6 : 7; p.r = 0; p.hit = 0; p.n = 0; p.waste = 0; p.rock = 0; this.field(s, p); },
    speed: s => 245 + s.cfg.v * 64,
    field(s, p) { const v = s.cfg.v, r = p.r; p.L = v < 1.15 ? r < 4 ? 1 : 2 : v < 1.5 ? r < 2 ? 1 : 2 : v < 1.8 ? r < 1 ? 1 : 2 : r < 4 ? 2 : 3; p.x = -740; p.a = []; for (let x = -430 + s.rng() * 60; x < 500; x += 138 + s.rng() * 105) { const stone = v > 1.38 && s.rng() < .2; p.a.push({ x, l: Math.floor(s.rng() * p.L), stone, st: 0 }); if (!stone) p.n++; } },
    lane: (p, y) => LANE[p.L].reduce((b, q, i) => Math.abs(q - y) < Math.abs(LANE[p.L][b] - y) ? i : b, 0),
    down(s, p, x, y) { if (p.x < -540 || p.x > 560) return; const l = this.lane(p, y), Y = LANE[p.L][l], h = p.a.filter(h => h.l === l && !h.st && Math.abs(h.x - p.x) < 58 + s.up.wheel * 4)[0]; p.drop = { l, t: p.t }; if (!h) { p.waste++; no(s, p.x, Y, '빈 땅이에요'); return; } if (h.stone) { h.st = 3; p.rock++; no(s, h.x, Y, '돌이 있어요'); return; } h.st = 1; h.t = p.t; p.hit++; ok(s, h.x, Y, '쏙!'); },
    step(s, p, dt) { p.x += this.speed(s) * dt; for (const h of p.a) if (!h.st && p.x - h.x > 66) { h.st = 2; if (!h.stone) s.combo = 0; } if (p.x > 740) { if (++p.r >= p.R) return G.done(s, .05 + p.hit / p.n - p.waste * .025 - p.rock * .04); this.field(s, p); } } },
  mole: { icon: '🔨', tell: '두더지만 톡! 지렁이와 강아지는 그냥 두어요',
    open(s, p, v) { p.n = 22; p.out = 0; p.hit = 0; p.wrong = 0; p.a = []; p.next = .7; p.last = -1; },
    life: s => 2.25 - s.cfg.v * .31 + s.up.glove * .05,
    down(s, p, x, y) { const c = p.a.filter(m => !m.off && m.u > -.12).map(m => [m, dist(x, y, HILL[m.i][0], HILL[m.i][1] - 20)]).filter(q => q[1] < 112).sort((a, b) => a[1] - b[1])[0]; if (!c) return; const m = c[0], [X, Y] = HILL[m.i]; if (m.k !== 'mole') { m.off = .01; p.wrong++; no(s, X, Y - 30, m.k === 'worm' ? '지렁이는 친구예요' : '멍! 강아지예요'); return; } if (--m.hp > 0) { m.u = Math.min(m.u, .2); m.hat = p.t; s.ev.push({ k: 'plus', x: X, y: Y - 60, s: '한 번 더!' }); return; } m.off = .01; p.hit++; ok(s, X, Y - 30, '깜짝이야!'); },
    step(s, p, dt) { const v = s.cfg.v, L = this.life(s); for (const m of p.a) { if (m.off) { m.off += dt; continue; } m.u += dt; if (m.u > L * (m.k === 'mole' ? m.hard ? 1.25 : 1 : .8)) { m.off = .01; if (m.k === 'mole') { s.combo = 0; m.win = 1; } } } p.a = p.a.filter(m => m.off < .35); if ((p.next -= dt) <= 0 && p.out < p.n) { const free = HILL.map((_, i) => i).filter(i => i !== p.last && !p.a.some(m => m.i === i)), i = pick(s.rng, free), q = s.rng(), k = q < .72 ? 'mole' : q < .87 ? 'worm' : 'dog', hard = k === 'mole' && v > 1.38 && s.rng() < .32; p.last = i; p.next = 1.14 - v * .2; if (k === 'mole') p.out++; p.a.push({ i, k, hard, hp: hard ? 2 : 1, u: -.35, off: 0 }); } if (p.out >= p.n && !p.a.length) G.done(s, .05 + p.hit / p.n * 1.02 - p.wrong * .05); } },
  wheat: { icon: '🌾', tell: '꾹 누른 채 콤바인을 이끌어 밀을 모두 베어요',
    open(s, p) { p.R = 2; p.r = 0; p.oops = 0; p.cut = 0; p.total = 0; this.field(s, p); },
    field(s, p) { const v = s.cfg.v, n = 4 + Math.floor(v * 1.6); do { p.F = Array(COLS * ROWS).fill(1); p.F[2 * COLS] = 0; for (let i = 0; i < n;) { const k = Math.floor(s.rng() * COLS * ROWS), c = k % COLS, r = Math.floor(k / COLS); if (p.F[k] !== 1 || c < 2 && r === 2) continue; p.F[k] = 2; i++; } } while (p.F.some((f, k) => f === 1 && !trail(p.F, [0, 2], [k % COLS, Math.floor(k / COLS)]))); p.left = p.F.filter(f => f === 1).length; p.total += p.left; p.c = p.pc = [0, 2]; p.u = 1; p.q = []; p.face = 0; p.gap = 0; p.duck = null; p.next = 3; p.stall = 0; },
    fast: s => .29 - s.cfg.v * .03 - s.up.wheel * .012,
    down(s, p) { p.q = []; },
    move(s, p, x, y) { if (p.gap > 0) return; const c = CELL(x, y); if (c[0] < 0 || c[1] < 0 || c[0] >= COLS || c[1] >= ROWS || p.F[c[1] * COLS + c[0]] === 2) return; const same = a => a[0] === c[0] && a[1] === c[1], i = p.q.findIndex(same); if (i >= 0) { p.q.length = i + 1; return; } if (same(p.c)) { p.q = []; return; } const end = p.q[p.q.length - 1] || p.c, w = trail(p.F, end, c); if (w) p.q.push(...w); },
    up(s, p) { p.q = []; },
    at: p => [WX(p.pc[0]) + (WX(p.c[0]) - WX(p.pc[0])) * Math.min(1, p.u), WY(p.pc[1]) + (WY(p.c[1]) - WY(p.pc[1])) * Math.min(1, p.u)],
    step(s, p, dt) { if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, 1.06 - p.oops * .07 - slow(p.t, 33 - s.cfg.v * 2, 40)); this.field(s, p); } return; } if (p.t > 58) return G.done(s, p.cut / p.total / (p.r ? 1 : 2) * .8);
      if (s.cfg.v > 1.38) { if (!p.duck && (p.next -= dt) <= 0) { const d = s.rng() < .5 ? 1 : -1; p.duck = { r: Math.floor(s.rng() * ROWS), d, x: -d * 700 }; s.ev.push({ k: 'ask' }); } if (p.duck) { const D = p.duck, [X, Y] = this.at(p); D.x += D.d * (120 + s.cfg.v * 20) * dt; if (!D.hit && Math.abs(WY(D.r) - Y) < 70 && Math.abs(D.x - D.d * 50 - X) < 120) { D.hit = 1; p.oops++; p.stall = 1.1; p.q = []; no(s, X, Y, '꽥! 오리 가족 먼저!'); } if (Math.abs(D.x) > 820) { p.duck = null; p.next = 3.4; } } }
      if (p.stall > 0) { p.stall -= dt; return; }
      if (p.u < 1) { p.u += dt / (this.fast(s) * (p.rough ? 2 : 1)); if (p.u < 1) return; const k = p.c[1] * COLS + p.c[0]; if (p.F[k] === 1) { p.F[k] = 0; p.left--; p.cut++; s.ev.push({ k: 'dab', x: WX(p.c[0]), y: WY(p.c[1]) }); if (p.cut % 8 === 0) ok(s, WX(p.c[0]), WY(p.c[1]), '싹둑!'); if (!p.left) { p.gap = 1.2; p.q = []; s.ev.push({ k: 'boom', x: 0, y: -40, s: '다 베었어요!' }); return; } } }
      const n = p.q.shift(); if (!n) { p.pc = p.c; return; } p.pc = p.c; p.c = n; p.u = 0; p.rough = p.F[n[1] * COLS + n[0]] === 0; if (n[0] !== p.pc[0]) p.face = n[0] > p.pc[0] ? 0 : 2; else p.face = n[1] > p.pc[1] ? 1 : 3; } },
  water: { icon: '💧', tell: '시든 싹을 꾹! 물이 초록 칸까지 차면 손을 떼요',
    open(s, p, v) { p.n = v < 1.15 ? 4 : v < 1.75 ? 5 : 6; p.a = POT(p.n).map(([x, y], i) => ({ x, y, w: .3 + s.rng() * .35, g: 0, dry: .8 + s.rng() * .4 })); p.oops = 0; p.on = -1; p.sun = -1; p.st = 3; },
    step(s, p, dt) { const v = s.cfg.v, h = s.hold; p.on = h ? p.a.findIndex(a => !a.done && dist(h.x, h.y, a.x, a.y - 10) < 125) : -1;
      if (v > 1.38 && (p.st -= dt) <= 0) { const live = p.a.map((a, i) => a.done ? -1 : i).filter(i => i >= 0); p.sun = p.sun < 0 && live.length ? pick(s.rng, live) : -1; p.st = p.sun < 0 ? 1.6 : 3.2; if (p.sun >= 0) s.ev.push({ k: 'ask' }); }
      p.a.forEach((a, i) => { if (a.done) return; if (i === p.on) { a.w += dt * .7; s.ev.push({ k: 'dab', x: a.x, y: a.y - 40 }); } else a.w -= dt * (.036 + v * .011 - s.up.can * .005) * a.dry * (i === p.sun ? 2 : 1); if (a.w > 1 && !a.wet) { a.wet = 1; p.oops++; s.hold = null; no(s, a.x, a.y - 60, '물이 너무 많아요!'); } if (a.w < HIGH) a.wet = 0; a.w = clamp(a.w, 0, 1.05); if (!a.w && !a.sad) { a.sad = 1; p.oops++; no(s, a.x, a.y - 60, '목말라요!'); } if (a.w > LOW) a.sad = 0; if (a.w > LOW && a.w < HIGH + .04) a.g += dt / (11.5 + v * 1.5); if (a.g >= 1) { a.done = p.t; if (i === p.sun) { p.sun = -1; p.st = 1.6; } ok(s, a.x, a.y - 60, '활짝!'); } });
      if (p.a.every(a => a.done)) { if (!p.end) { p.end = p.t; s.ev.push({ k: 'boom', x: 0, y: -40, s: '모두 자랐어요!' }); } if (p.t - p.end > .9) G.done(s, 1.06 - p.oops * .07 - slow(p.t, 21 + v * 2, 30)); } else if (p.t > 52) G.done(s, p.a.reduce((q, a) => q + Math.min(1, a.g), 0) / p.n * .75); } },
  fruit: { icon: '🍎', tell: '빨갛게 익은 사과만 잡고 빙글빙글 비틀어 똑!',
    open(s, p) { p.n = 16; p.out = 0; p.got = 0; p.wrong = 0; p.a = []; p.next = .2; p.g = null; p.fly = []; },
    life: s => 7 - s.cfg.v * 1.28, ripe: f => f.k === 'red' && f.u > 1.1,
    down(s, p, x, y) { const f = p.a.filter(f => !f.off && f.u > .5 && dist(x, y, TWIG[f.i][0], TWIG[f.i][1] + 52) < 86 + s.up.glove * 4).sort((a, b) => dist(x, y, ...TWIG[a.i]) - dist(x, y, ...TWIG[b.i]))[0]; if (!f) return; p.g = f; p.lx = x; p.ly = y; f.bird = 0; s.ev.push({ k: 'grab' }); },
    move(s, p, x, y) { const f = p.g; if (!f) return; const [X, Y] = TWIG[f.i]; if (dist(x, y, X, Y + 52) > 175) { p.g = null; f.tw = 0; s.hold = null; s.ev.push({ k: 'plus', x: X, y: Y, s: '당기지 말고 비틀어요' }); return; } f.tw = (f.tw || 0) + dist(x, y, p.lx, p.ly); p.lx = x; p.ly = y; if (f.tw < 330) return; p.g = null; s.hold = null; f.off = .01; if (this.ripe(f)) { p.got++; f.win = 1; ok(s, X, Y + 50, '똑!'); } else { p.wrong++; no(s, X, Y + 50, f.k === 'bug' ? '벌레 먹었어요' : '아직 안 익었어요'); } },
    up(s, p) { p.g = null; },
    step(s, p, dt) { const v = s.cfg.v, L = this.life(s); if (p.g && !s.hold) p.g = null; for (const f of p.a) { if (f.off) { f.off += dt; continue; } if (f === p.g) continue; f.u += dt; if (f.tw) f.tw = Math.max(0, f.tw - dt * 120); if (f.k === 'red' && v > 1.5 && !f.seen && f.u > 2) { f.seen = 1; if (s.rng() < .35) { f.bird = 1; f.u = Math.max(f.u, 1.1 + L - 2.5); s.ev.push({ k: 'ask' }); } } if (f.u > 1.1 + L * (f.k === 'red' ? 1 : .75)) { f.off = .01; if (f.k === 'red') { f.fall = 1; no(s, TWIG[f.i][0], TWIG[f.i][1] + 60, f.bird ? '까치가 먹었어요' : '툭! 떨어졌어요'); } } } p.a = p.a.filter(f => f.off < .8);
      if ((p.next -= dt) <= 0 && p.out < p.n) { const free = TWIG.map((_, i) => i).filter(i => !p.a.some(f => f.i === i)); p.next = .2; if (free.length) { const q = s.rng(), k = q < .64 ? 'red' : q < .82 ? 'green' : v > 1.38 && q > .91 ? 'half' : 'bug'; if (k === 'red') p.out++; p.a.push({ i: pick(s.rng, free), k, u: 0, off: 0 }); p.next = 1.42 - v * .3; } } if (p.out >= p.n && !p.a.some(f => f.k === 'red')) G.done(s, .05 + p.got / p.n * 1.02 - p.wrong * .06); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 농장', moreTime: 240, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, LANE, HILL, TWIG, COLS, ROWS, WX, WY, CELL, trail, LOW, HIGH };
