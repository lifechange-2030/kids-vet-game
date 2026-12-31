// 고고학자 게임의 규칙 (비밀 통로, 탐지기, 모래 털기, 체질, 조각 붙이기)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { brush: [60, 120, 200], radar: [60, 120, 200], glue: [60, 120] }, CHEER = '대발견이에요!';
// care: 이 유적에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람
const ROUNDS = {
  axe: { say: '강가에 돌 도구가 묻혀 있대요', e: '⛏️', name: '주먹도끼', look: 0, bg: '#d3f0cf', care: ['radar', 'sift'], main: 'radar' }, pot: { say: '신석기 토기가 조각났어요', e: '🏺', name: '빗살무늬 토기', look: 1, bg: '#ffe3b0', care: ['brush', 'sift', 'join'], main: 'join' },
  crown: { say: '무덤에서 반짝이는 게 보여요!', e: '👑', name: '신라 금관', look: 2, bg: '#ffe58a', care: ['radar', 'brush', 'join'], main: 'brush' }, celadon: { say: '옛 가마터에서 청자를 찾아요', e: '🏺', name: '고려청자', look: 3, bg: '#c9f0e2', care: ['sift', 'join'], main: 'join' },
  egypt: { say: '피라미드 안에 길이 있어요!', e: '🔺', name: '피라미드', look: 4, bg: '#ffdcc2', care: ['trap', 'brush', 'join'], main: 'trap' }, rome: { say: '화산재에 덮인 도시를 털어 내요', e: '🌋', name: '폼페이', look: 5, bg: '#ffd0d0', care: ['radar', 'brush', 'sift'], main: 'brush' },
  sword: { say: '청동검이 이 근처에 있을 거예요', e: '🔎', name: '비파형 동검', look: 1, bg: '#cfe6ff', care: ['trap', 'radar', 'brush'], main: 'radar' }, beads: { say: '작은 구슬이 흙에 섞였어요', e: '📿', name: '유리구슬', look: 3, bg: '#e5dcff', care: ['brush', 'sift'], main: 'sift' }
};
const DAYS = [
  { name: '첫 발굴', time: 115, need: 4, v: 1, list: [['axe', 'radar'], ['beads', 'sift']], hint: '삐삐 소리가 빨라지면 가까워요' },
  { name: '토기 조각', time: 115, need: 4, v: 1.1, list: [['pot', 'join'], ['rome', 'brush']], hint: '딱 맞을 때 톡!' },
  { name: '피라미드', time: 130, need: 4, v: 1.2, list: [['egypt', 'trap', 'join'], ['axe', 'radar']], hint: '벽의 그림과 같은 돌을 밟아요' },
  { name: '금관의 주인', time: 140, need: 4, v: 1.3, list: [['crown', 'radar', 'brush'], ['celadon', 'join']], hint: '바람이 불면 꾹 눌러 막아요' },
  { name: '가마터', time: 195, need: 6, v: 1.42, list: [['celadon', 'sift', 'join'], ['egypt', 'trap'], ['sword', 'radar', 'brush']], hint: '전갈을 조심해요!' },
  { name: '화산재 도시', time: 195, need: 6, v: 1.55, list: [['rome', 'radar', 'brush'], ['beads', 'sift'], ['pot', 'sift', 'join']], hint: '바람이 자주 불어요' },
  { name: '숨은 통로', time: 200, need: 6, v: 1.68, list: [['egypt', 'trap', 'brush'], ['axe', 'radar', 'sift'], ['celadon', 'join']], hint: '벽 그림이 자주 바뀌어요' },
  { name: '청동검의 비밀', time: 210, need: 6, v: 1.8, list: [['sword', 'trap', 'radar'], ['crown', 'brush', 'join'], ['beads', 'sift']], hint: '조각이 빙글빙글!' },
  { name: '세계 유적', time: 220, need: 6, v: 1.9, list: [['egypt', 'trap', 'join'], ['rome', 'brush', 'sift'], ['axe', 'radar']], hint: '모두 빨라졌어요' },
  { name: '위대한 발견', time: 270, need: 7, v: 2, list: [['egypt', 'trap', 'brush', 'join'], ['sword', 'radar'], ['pot', 'brush', 'sift', 'join']], hint: '박물관이 기다려요!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const COLS = 14, RWS = 7, CELL = 66, CX0 = -13 * 33, CY0 = -170, LANES = [-270, 0, 270];
const PLAYS = {
  trap: { icon: '🗿', tell: '벽의 그림과 같은 돌만 밟아요!',
    open(s, p) { p.n = 22; p.i = 0; p.hit = 0; p.u = 0; p.gap = 0; p.x = 0; p.life = 3.5 - s.cfg.v * .68 + s.up.radar * .1; p.cl = []; for (let i = 0, c = 0; i < p.n + 6; i++) { if (i % (s.cfg.v > 1.5 ? 3 : 5) === 0) c = (c + 1 + Math.floor(s.rng() * 4)) % 5; p.cl.push(c); } p.clue = p.cl[0]; p.rows = []; while (p.rows.length < 4) this.add(s, p); },
    add(s, p) { const o = shuffle(s.rng, [0, 1, 2, 3, 4]).slice(0, 3), c = p.cl[p.i + p.rows.length]; if (!o.includes(c)) o[Math.floor(s.rng() * 3)] = c; p.rows.push(o); },
    next(s, p, l, good) { if (good) p.hit++; p.x = l; p.good = good; p.i++; p.u = 0; p.gap = .24; p.rows.shift(); this.add(s, p); if (p.clue !== p.cl[p.i]) { p.clue = p.cl[p.i]; s.ev.push({ k: 'ask' }); } },
    down(s, p, x, y) { if (p.gap > 0 || p.i >= p.n || y < -190) return; const l = LANES.findIndex(a => Math.abs(a - x) < 135); if (l < 0) return; const good = p.rows[0][l] === p.clue; good ? ok(s, LANES[l], 70) : no(s, LANES[l], 70, '돌이 무너져요!'); this.next(s, p, l, good); },
    step(s, p, dt) { if (p.gap > 0) { if ((p.gap -= dt) <= 0 && p.i >= p.n) G.done(s, p.hit / p.n * 1.08); return; } if ((p.u += dt) > p.life) { no(s, 0, 120, '바위가 굴러와요!'); this.next(s, p, p.x, false); } } },
  radar: { icon: '📡', tell: '꾹 누른 채 움직여요. 삐삐 소리가 빨라지는 곳을 찾아요!',
    open(s, p) { p.n = 6; p.i = 0; p.got = []; p.bt = 0; p.dig = 0; p.x = 0; p.y = 60; this.set(s, p); }, set(s, p) { let q; do q = [-480 + s.rng() * 960, -170 + s.rng() * 420]; while (dist(...q, p.x, p.y) < 330); p.a = q; p.dig = 0; },
    near: (s, p) => clamp(1 - dist(p.x, p.y, ...p.a) / (900 - s.cfg.v * 90 + s.up.radar * 60), 0, 1),
    step(s, p, dt) { if (s.hold) { p.x = s.hold.x; p.y = s.hold.y; } const d = dist(p.x, p.y, ...p.a), u = this.near(s, p); p.u = u; if (s.hold) { if ((p.bt -= dt) <= 0) { p.bt = .09 + (1 - u) ** 1.3 * .8; s.ev.push({ k: 'tick', up: u > .82 }); } if (d < 66 + s.up.radar * 5) { p.dig += dt / .55; if (p.dig >= 1) { p.got.push(p.a); p.i++; ok(s, ...p.a, '찾았다!'); if (p.i >= p.n) { G.done(s, 1.06 - slow(p.t, 25 - s.cfg.v * 2, 34)); return; } this.set(s, p); } } else p.dig = Math.max(0, p.dig - dt * 2); } if (p.t > 55) G.done(s, p.i / p.n * .55); } },
  brush: { icon: '🖌️', tell: '쓱쓱 모래를 털어요. 바람이 불면 꾹 눌러 막아요!',
    open(s, p) { p.g = Array(COLS * RWS).fill(1); p.left = p.g.length; p.next = 3.4; p.warn = 0; p.blow = 0; p.hits = 0; p.safe = 0; p.still = 0; p.it = Math.floor(s.rng() * 3); }, at: i => [CX0 + i % COLS * CELL, CY0 + Math.floor(i / COLS) * CELL],
    rub(s, p, x, y) { let n = 0; const R = 60 + s.up.brush * 8; for (let i = 0; i < p.g.length; i++) if (p.g[i] && dist(...this.at(i), x, y) < R) { p.g[i] = 0; p.left--; n++; } if (n) s.ev.push({ k: 'dab', x, y }); },
    down(s, p, x, y) { p.lx = x; p.ly = y; this.rub(s, p, x, y); }, move(s, p, x, y) { if (p.lx === undefined) return; const d = dist(x, y, p.lx, p.ly), m = Math.ceil(d / 40); for (let i = 1; i <= m; i++) this.rub(s, p, p.lx + (x - p.lx) * i / m, p.ly + (y - p.ly) * i / m); p.lx = x; p.ly = y; },
    step(s, p, dt) { if (p.blow > 0) { p.blow -= dt; if (!s.hold) p.open = 1; if (p.blow <= 0) { if (p.open) { p.hits++; const c = Math.floor(s.rng() * COLS); let n = 0; for (let k = 0; k < p.g.length * 3 && n < 17 + s.cfg.v * 4; k++) { const i = Math.floor(s.rng() * p.g.length); if (!p.g[i] && Math.abs(i % COLS - c) < 5) { p.g[i] = 1; p.left++; n++; } } no(s, 0, -60, '모래가 다시 덮였어요'); } else { p.safe++; ok(s, 0, -60, '잘 막았어요!'); } p.next = 4.4 - s.cfg.v * .6; } } else if (p.warn > 0) { if ((p.warn -= dt) <= 0) { p.blow = .7; p.open = 0; s.ev.push({ k: 'whoosh' }); } } else if ((p.next -= dt) <= 0) { p.warn = 1.7 - s.cfg.v * .22; s.ev.push({ k: 'ask' }); } if (p.left <= 1 && p.blow <= 0) G.done(s, 1.05 - p.hits * .09 - slow(p.t, 24, 36)); else if (p.t > 50) G.done(s, .5 * (1 - p.left / p.g.length)); } },
  sift: { icon: '⏳', tell: '튀어 오르는 유물만 쓱 낚아채요. 전갈은 피해요!',
    open(s, p) { p.n = 11; p.i = 0; p.b = []; p.next = .3; p.hit = 0; p.tot = 0; p.wrong = 0; p.tr = []; },
    down(s, p, x, y) { p.tr = [[x, y]]; this.move(s, p, x, y); }, up(s, p) { p.tr = []; },
    move(s, p, x, y) { const L = p.tr[p.tr.length - 1] || [x, y]; p.tr.push([x, y]); if (p.tr.length > 9) p.tr.shift(); for (const b of p.b) { if (b.off) continue; const dx = x - L[0], dy = y - L[1], q = dx * dx + dy * dy, t = q ? clamp(((b.x - L[0]) * dx + (b.y - L[1]) * dy) / q, 0, 1) : 0; if (dist(b.x, b.y, L[0] + dx * t, L[1] + dy * t) > (b.bad ? 40 : 58 + s.up.glue * 4)) continue; b.off = .01; b.got = 1; if (b.bad) { p.wrong++; no(s, b.x, b.y, '앗, 전갈!'); } else { p.hit++; ok(s, b.x, b.y); } } },
    step(s, p, dt) { const v = s.cfg.v, g = 300 + v * 80; if (s.hold) this.move(s, p, s.hold.x, s.hold.y); if ((p.next -= dt) <= 0 && p.i < p.n) { p.i++; p.next = 2.9 - v * .52; const k = 1 + Math.floor(s.rng() * (1.2 + v * .9)); for (let j = 0; j < k; j++) { const x = -380 + s.rng() * 760; p.tot++; p.b.push({ x, y: 330 + j * 50, vx: -x * .2 + (s.rng() - .5) * 90, vy: -Math.sqrt(2 * g * (400 + s.rng() * 110 + j * 50)), r: 0, off: 0 }); } if (p.i > 1 && s.rng() < .35 + v * .16) { const x = -400 + s.rng() * 800; p.b.push({ x, y: 330, vx: -x * .2, vy: -Math.sqrt(2 * g * (400 + s.rng() * 110)), bad: 1, r: 0, off: 0 }); } }
      for (const b of p.b) { if (b.off) { b.off += dt; continue; } b.vy += g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += dt; if (b.y > 350 && b.vy > 0) { b.off = .4; if (!b.bad) no(s, b.x, 240, '놓쳤어요'); } } p.b = p.b.filter(b => b.off < .4); if (p.i >= p.n && !p.b.length) G.done(s, p.hit / p.tot * 1.08 - p.wrong * .07); } },
  join: { icon: '🧩', tell: '빙글빙글 조각이 빈자리에 딱 맞을 때 톡!',
    open(s, p) { p.n = 9; p.i = 0; p.miss = 0; p.q = shuffle(s.rng, [0, 1, 2, 3, 4, 5, 6, 7, 8]); p.gap = 0; p.bad = 0; this.set(s, p); }, set(s, p) { p.d = s.rng() < .5 ? 1 : -1; p.a = (1.6 + s.rng() * 2.6) * -p.d; p.V = 1.25 + s.cfg.v * .62 + s.rng() * .4; },
    off: p => Math.abs(Math.atan2(Math.sin(p.a), Math.cos(p.a))), down(s, p) { if (p.gap > 0 || p.i >= p.n) return; const e = this.off(p); if (e < .42 + s.up.glue * .05) { p.i++; p.a = 0; p.gap = .4; ok(s, -60, 0, e < .16 ? '딱 맞아요!' : ''); } else { p.miss++; p.gap = .3; p.shake = .3; no(s, -60, 0, '아직 안 맞아요'); } },
    step(s, p, dt) { p.shake = Math.max(0, (p.shake || 0) - dt); if (p.gap > 0) { p.gap -= dt; if (p.gap <= 0) { if (p.i >= p.n) { G.done(s, 1.05 - p.miss * .075 - slow(p.t, 26, 40)); return; } if (!p.a) this.set(s, p); } return; } p.a += p.d * p.V * (s.cfg.v > 1.6 ? 1 + Math.sin(p.t * 2.4) * .45 : 1) * dt; if (p.t > 50) G.done(s, p.i / p.n * .5); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 발굴', moreTime: 240, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, LANES };
