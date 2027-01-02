// 양궁 선수 게임의 규칙 (활쏘기, 바람 읽기, 숨 고르기, 화살 챙기기, 단체전)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { bow: [60, 120, 200], tab: [60, 120, 200], scope: [60, 120] }, CHEER = '명중 또 명중!';
// care: 이 부탁에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 말하는 사람, ball: 풍선이 나오는 활쏘기
const ROUNDS = {
  first: { say: '오늘은 활쏘기 연습이에요!', e: '🏹', name: '활쏘기 연습', look: 3, bg: '#ffe3b0', care: ['breath', 'shoot', 'pull'], main: 'shoot' }, calm: { say: '가슴이 콩닥콩닥 떨려요', e: '💓', name: '숨 고르기 훈련', look: 2, bg: '#ffd3e2', care: ['breath', 'shoot'], main: 'breath' },
  windy: { say: '깃발이 마구 펄럭여요!', e: '🌬️', name: '바람 부는 날', look: 1, bg: '#cfe9ff', care: ['breath', 'wind'], main: 'wind' }, tidy: { say: '꽂힌 화살을 모두 거둬 줘요', e: '🎯', name: '화살 거두기', look: 4, bg: '#d4f3d0', care: ['shoot', 'pull'], main: 'pull' },
  party: { say: '축제예요! 풍선도 팡 터뜨려요', e: '🎈', name: '풍선 축제', look: 5, bg: '#ffe9b8', care: ['shoot', 'pull'], main: 'shoot', ball: 1 }, team: { say: '우리 셋이 이어서 쏘자!', e: '🤝', name: '단체전', look: 2, bg: '#e5dcff', care: ['wind', 'team'], main: 'team' },
  sea: { say: '바닷가라 바람이 세요!', e: '🌊', name: '바닷가 경기', look: 0, bg: '#c4f0ee', care: ['wind', 'pull'], main: 'wind' }, final: { say: '결승전이야! 마지막 한 발까지!', e: '🏆', name: '단체전 결승', look: 4, bg: '#ffe58a', care: ['breath', 'shoot', 'team'], main: 'team' }
};
const DAYS = [
  { name: '첫 활쏘기', time: 105, need: 4, v: 1, list: [['first', 'shoot'], ['tidy', 'pull']], hint: '뒤로 쭉 당겼다가 놓아요' },
  { name: '깃발 보기', time: 110, need: 4, v: 1.1, list: [['windy', 'wind'], ['calm', 'breath']], hint: '바람이 오는 쪽으로 비켜 쏴요' },
  { name: '우리는 한 팀', time: 130, need: 4, v: 1.2, list: [['team', 'team'], ['first', 'shoot', 'pull']], hint: '셋이 번갈아 쏴요' },
  { name: '바닷가 경기', time: 130, need: 4, v: 1.3, list: [['sea', 'wind', 'pull'], ['calm', 'breath']], hint: '화살은 꽂힌 결대로 쭉!' },
  { name: '풍선 축제', time: 170, need: 6, v: 1.42, list: [['party', 'shoot'], ['windy', 'breath', 'wind'], ['team', 'team']], hint: '바람이 갑자기 바뀌어요' },
  { name: '먼 과녁', time: 170, need: 6, v: 1.55, list: [['first', 'shoot', 'pull'], ['calm', 'breath'], ['team', 'team']], hint: '뒤에 친구가 있으면 기다려요' },
  { name: '예선전', time: 180, need: 6, v: 1.68, list: [['team', 'wind', 'team'], ['tidy', 'pull'], ['calm', 'breath']], hint: '비기면 마지막 한 발!' },
  { name: '함성 속에서', time: 180, need: 6, v: 1.8, list: [['calm', 'breath', 'shoot'], ['sea', 'wind'], ['tidy', 'pull']], hint: '함성에도 흔들리지 마요' },
  { name: '준결승', time: 190, need: 6, v: 1.9, list: [['party', 'shoot', 'pull'], ['team', 'team'], ['windy', 'wind']], hint: '모두 빨라졌어요' },
  { name: '결승전', time: 260, need: 7, v: 2, list: [['final', 'breath', 'shoot', 'team'], ['sea', 'wind'], ['tidy', 'shoot', 'pull']], hint: '금메달까지 한 걸음!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
// 과녁 점수. 안쪽부터 10점, 바깥은 1점, 벗어나면 0점
const points = (d, R) => d >= R ? 0 : 10 - Math.floor(d / R * 10);
const hit = (s, x, y, n) => n >= 9 ? ok(s, x, y, `${n}점!`) : n ? s.ev.push({ k: 'plus', x, y, s: `${n}점` }) : no(s, x, y, '빗나갔어요');
const NOCK = 110, AX = 2, AY = 1.6, TICK = 50, WY = -20, WR = 130, FACE = [0, -45, 205], LEN = 150, BINS = { box: [-455, 120], quiver: [455, 120] }, LINE = [[-460, -95], [-460, 60], [-460, 215]], TEAM = [150, 5, 165];
const PLAYS = {
  shoot: { icon: '🏹', tell: '시위를 뒤로 쭉 당겨 겨누고, 초록빛일 때 손을 놓아요!',
    open(s, p) { p.n = 10; p.i = 0; p.sum = 0; p.old = []; this.set(s, p); },
    set(s, p) { const v = s.cfg.v, r = s.rng; p.st = 'aim'; p.u = 0; p.h = 0; p.d = null; p.ph = r() * 6; p.ball = s.round.ball && p.i % 2 === 1; p.far = !p.ball && v > 1.35 && p.i % 3 === 2; p.R = p.ball ? 66 : (134 - v * 13) * (p.far ? .7 : 1); let x, q = 0; do x = -310 + r() * 620; while (q++ < 20 && Math.abs(x - (p.x || 0)) < 130); p.x = p.x0 = x; p.y = p.far ? -165 : -130 + r() * 50; p.stuck = null; },
    down(s, p, x, y) { if (p.st !== 'aim') return; p.d = [x, Math.min(y, NOCK + 10)]; p.h = 0; p.dx = p.dy = 0; s.ev.push({ k: 'grab' }); },
    move(s, p, x, y) { if (!p.d) return; p.dx = clamp(x - p.d[0], -230, 230); p.dy = clamp(y - p.d[1], 0, 215); },
    calm: p => Math.abs(Math.sin(p.h * 1.7 + p.ph)), // 0이면 숨이 잔잔하다
    sight(s, p) { const A = (20 + s.cfg.v * 15 - s.up.bow * 4) * (.12 + this.calm(p)) + Math.max(0, p.h - 4) * 22; return [-p.dx * AX + Math.sin(p.h * 4.1 + p.ph) * A, 90 - p.dy * AY + Math.cos(p.h * 3.1 + p.ph) * A]; },
    up(s, p) { if (p.st !== 'aim' || !p.d) return; if (p.dy < 45) { p.d = null; if (p.dy > 8 || Math.abs(p.dx) > 8) s.ev.push({ k: 'plus', x: 0, y: 60, s: '더 길게 당겨요' }); return; } [p.ax, p.ay] = this.sight(s, p); p.d = null; p.st = 'fly'; p.u = 0; s.ev.push({ k: 'whoosh' }); },
    step(s, p, dt) { p.u += dt; if (p.ball) p.x = clamp(p.x0 + Math.sin(p.t * 1.1 + p.ph) * 90, -400, 400); if (p.t > 62) return G.done(s, p.sum / p.n / 10 * .8); if (p.d) p.h += dt; if (p.st === 'fly' && p.u > .3) { const d = dist(p.ax, p.ay, p.x, p.y), n = p.ball ? d < p.R + 6 ? 10 : 0 : points(d, p.R); p.sum += n; p.got = n; p.st = 'rest'; p.u = 0; p.stuck = n ? [p.ax - p.x, p.ay - p.y] : null; if (p.ball && n) ok(s, p.x, p.y, '팡!'); else hit(s, p.ax, p.ay, n); } else if (p.st === 'rest' && p.u > .6) { if (++p.i >= p.n) return G.done(s, .1 + p.sum / p.n / 10 * 1.07 - slow(p.t, 42, 60)); this.set(s, p); } } },
  wind: { icon: '🚩', tell: '깃발의 화살표 수만큼, 바람이 오는 쪽 점을 톡!',
    open(s, p) { p.n = 14; p.i = 0; p.sum = 0; p.w = 0; this.set(s, p); },
    blow(s, p) { let w; do w = Math.ceil(s.rng() * 3) * (s.rng() < .5 ? -1 : 1); while (w === p.w); p.w = w; s.ev.push({ k: 'whoosh' }); },
    set(s, p) { const v = s.cfg.v; p.st = 'aim'; p.u = 0; p.x = v > 1.35 ? pick(s.rng, [-250, 0, 250].filter(x => x !== p.x)) : 0; this.blow(s, p); p.L = 4.3 - v * .85 + s.up.scope * .15; p.turn = v > 1.35 && s.rng() < .4 ? .55 + s.rng() * .5 : 0; if (p.turn) p.L += .9; },
    down(s, p, x, y) { s.hold = null; if (p.st !== 'aim' || p.u < .12 || Math.abs(x - p.x) > 250 || Math.abs(y - WY) > 200) return; p.ax = x; p.ay = y; p.lx = x + p.w * TICK; p.st = 'fly'; p.u = 0; s.ev.push({ k: 'pop', n: 0, x, y }); },
    step(s, p, dt) { p.u += dt; if (p.st === 'aim') { if (p.turn && p.u > p.turn) { p.turn = 0; this.blow(s, p); s.ev.push({ k: 'plus', x: p.x, y: -170, s: '바람이 바뀌었다!' }); } if (p.u > p.L) { no(s, p.x, WY, '시간이 지났어요'); p.got = 0; p.st = 'rest'; p.u = 0; p.lx = null; } } else if (p.st === 'fly' && p.u > .42) { const n = points(Math.max(0, dist(p.lx, p.ay, p.x, WY) - 6 - s.up.scope * 3), WR); p.sum += n; p.got = n; p.st = 'rest'; p.u = 0; hit(s, p.lx, p.ay, n); } else if (p.st === 'rest' && p.u > .45) { if (++p.i >= p.n) return G.done(s, .05 + p.sum / p.n / 10 * 1.1); this.set(s, p); } } },
  breath: { icon: '😤', tell: '꾹 누른 채 숨 동그라미를 따라가요. 몸이 기우는 만큼 반대로!',
    open(s, p) { p.T = 24; p.good = 0; p.c = 0; p.lean = 0; p.kick = 0; p.nx = 3; p.ph = s.rng() * 6; p.mx = 0; p.my = 150; p.in = false; this.ring(s, p, 0); },
    ring(s, p, dt) { const v = s.cfg.v; p.c += dt / (5.6 - v * .65); const u = p.c % 1, e = q => q * q * (3 - 2 * q); p.stop = u >= .4 && u < .6; p.y = 30 + (u < .4 ? 120 - 240 * e(u / .4) : u < .6 ? -120 : -120 + 240 * e((u - .6) / .4)); p.x = Math.sin(p.c * 2.4 + p.ph) * 190; p.R = (118 - v * 12 + s.up.tab * 4) * (p.stop && v > 1.35 ? .78 : 1); },
    step(s, p, dt) { const v = s.cfg.v; this.ring(s, p, dt); if (v > 1.6 && (p.nx -= dt) <= 0) { p.nx = 3.6 + s.rng() * 1.6; p.kick = (s.rng() < .5 ? -1 : 1) * .7; s.ev.push({ k: 'plus', x: 0, y: -200, s: '와아아!' }); } p.kick *= Math.pow(.2, dt); p.lean = (Math.sin(p.t * 1.1 + p.ph) * .6 + Math.sin(p.t * 1.9 + p.ph * 2) * .4) * (.3 + v * .2) + p.kick; if (s.hold) { p.mx = s.hold.x + p.lean * 130; p.my = s.hold.y; } p.in = !!s.hold && dist(p.mx, p.my, p.x, p.y) < p.R; if (p.in) { const a = Math.floor(p.good / 2); p.good += dt; if (Math.floor(p.good / 2) > a) ok(s, p.x, p.y - 60, '후우, 좋아요'); } if (p.t >= p.T) G.done(s, .02 + p.good / p.T * 1.16); } },
  pull: { icon: '🎯', tell: '꽂힌 결대로 곧게 쭉! 성한 화살은 화살통, 망가진 것은 수리함',
    open(s, p) { p.n = 12; p.got = 0; p.oops = 0; p.g = null; p.fr = 0; p.fn = 4; this.deal(s, p); },
    deal(s, p) { const r = s.rng, K = shuffle(r, ['good', 'good', r() < .5 ? 'good' : 'bent', r() < .5 ? 'bent' : 'bare']); p.a = []; for (const k of K) { let a, q = 0; do { const w = r() * Math.PI * 2, d = 30 + r() * 120, A = Math.PI * (-.05 + r() * 1.1); a = { k, x: FACE[0] + Math.cos(w) * d, y: FACE[1] + Math.sin(w) * d, a: A, st: 0, o: 0 }; a.tx = a.x + Math.cos(A) * LEN; a.ty = a.y + Math.sin(A) * LEN; } while (q++ < 80 && (p.a.some(b => dist(a.tx, a.ty, b.tx, b.ty) < 125) || a.ty < -190)); p.a.push(a); } },
    grip: a => a.st ? [a.cx, a.cy] : [a.x + Math.cos(a.a) * LEN * .8, a.y + Math.sin(a.a) * LEN * .8],
    back(s, p, w) { const a = p.g; p.oops++; a.o = 0; p.g = null; s.hold = null; no(s, a.tx, a.ty, w); },
    down(s, p, x, y) { const a = p.a.filter(a => dist(...this.grip(a), x, y) < 78).sort((a, b) => dist(...this.grip(a), x, y) - dist(...this.grip(b), x, y))[0]; if (!a) return; p.g = a; if (a.st) { a.cx = x; a.cy = y; } s.ev.push({ k: 'grab' }); },
    move(s, p, x, y) { const a = p.g; if (!a || !s.hold) return; if (a.st) { a.cx = x; a.cy = y; return; } const X = x - s.hold.x0, Y = y - s.hold.y0, c = Math.cos(a.a), q = Math.sin(a.a), L = X * c + Y * q, off = Math.abs(Y * c - X * q); if (p.fr > 0 && L > 18) return this.back(s, p, '잠깐! 뒤에 친구가 있어요'); if (off > 50 - s.cfg.v * 5 + s.up.tab * 4 + Math.max(0, L) * .34 || L < -50) return this.back(s, p, '휘어요! 꽂힌 결대로'); a.o = Math.max(0, L); if (L > 112) { a.st = 1; a.cx = x; a.cy = y; s.ev.push({ k: 'pop', n: 2, x: a.x, y: a.y }); } },
    up(s, p) { const a = p.g; p.g = null; if (!a) return; if (!a.st) { a.o = 0; return; } const b = Object.keys(BINS).find(b => Math.abs(a.cx - BINS[b][0]) < 130 && Math.abs(a.cy - BINS[b][1]) < 165); if (!b) { a.cx = clamp(a.cx, -300, 300); a.cy = clamp(a.cy, -180, 250); return; } p.a = p.a.filter(c => c !== a); p.got++; if (b === (a.k === 'good' ? 'quiver' : 'box')) ok(s, ...BINS[b], '쏙!'); else { p.oops++; no(s, ...BINS[b], a.k === 'good' ? '이건 성한 화살이에요' : a.k === 'bent' ? '휜 화살이에요' : '깃이 빠졌어요'); } if (p.got >= p.n) return G.done(s, 1.06 - p.oops * .045 - slow(p.t, 34 - s.cfg.v * 2, 45)); if (!p.a.length) this.deal(s, p); },
    step(s, p, dt) { if (p.fr > 0) { p.fr -= dt; } else if (s.cfg.v > 1.5 && (p.fn -= dt) <= 0) { p.fn = 4.5 + s.rng() * 2; p.fr = p.fT = 1.7; if (p.g && !p.g.st) { p.g.o = 0; p.g = null; s.hold = null; } s.ev.push({ k: 'ask' }); } if (p.t > 60) G.done(s, p.got / p.n * .8); } },
  team: { icon: '🤝', tell: '빛나는 선수를 톡! 조준점이 금색에 올 때 한 번 더 톡!',
    open(s, p) { p.sets = 2; p.set = 0; p.won = 0; p.lost = 0; p.sum = 0; p.shots = 0; p.who = 2; p.mk = []; this.begin(s, p, 6); },
    begin(s, p, n) { p.n = n; p.i = 0; p.me = 0; p.op = 0; p.mk = []; p.left = p.L = n * (3.5 - s.cfg.v * .45 + s.up.scope * .1); this.next(s, p); },
    next(s, p) { p.st = 'call'; p.u = 0; p.who = s.cfg.v > 1.35 ? pick(s.rng, [0, 1, 2].filter(i => i !== p.who)) : (p.who + 1) % 3; },
    at(s, p) { const w = (1.55 + s.cfg.v * .42 - s.up.bow * .06) * p.u, A = TEAM[2] * .98, [x, y] = TEAM; return p.who === 0 ? [x + Math.cos(w) * A, y + Math.sin(w * 2) * 16] : p.who === 1 ? [x + Math.sin(w * 2) * 16, y - Math.cos(w) * A] : [x + Math.cos(w) * A * .9, y + Math.sin(w * 2) * A * .55]; },
    down(s, p, x, y) { s.hold = null; if (p.st === 'call') { const k = LINE.findIndex(a => dist(x, y, a[0], a[1]) < 80); if (k < 0) return; if (k !== p.who) { p.left -= .5; no(s, ...LINE[k], '아직 차례가 아니에요'); return; } p.st = 'aim'; p.u = 0; s.ev.push({ k: 'grab' }); } else if (p.st === 'aim' && p.u > .15) { [p.ax, p.ay] = this.at(s, p); p.st = 'fly'; p.u = 0; s.ev.push({ k: 'whoosh' }); } },
    score(s, p, n) { p.sum += n; p.shots++; p.me += n; p.got = n; const v = s.cfg.v, o = 6 + Math.floor(s.rng() * 4) + (v > 1.6 && s.rng() < .3 ? 1 : 0); p.op += Math.min(10, o); p.i++; },
    step(s, p, dt) { p.u += dt; if (p.st === 'call' || p.st === 'aim') { if ((p.left -= dt) <= 0) { no(s, TEAM[0], TEAM[1], '시간이 다 됐어요'); while (p.i < p.n) this.score(s, p, 0); p.st = 'rest'; p.u = 0; } } else if (p.st === 'fly' && p.u > .28) { const n = points(Math.max(0, dist(p.ax, p.ay, ...TEAM) - 4 - s.up.scope * 3), TEAM[2]); this.score(s, p, n); p.mk.push([p.ax, p.ay]); hit(s, p.ax, p.ay, n); p.st = 'rest'; p.u = 0; }
      else if (p.st === 'rest' && p.u > .45) { if (p.i < p.n) return this.next(s, p); p.st = 'end'; p.u = 0; p.res = p.me === p.op ? 0 : p.me > p.op ? 1 : -1; if (p.res > 0) p.won++; if (p.res < 0) p.lost++; s.ev.push(p.res > 0 ? { k: 'boom', x: 0, y: -40, s: '우리 팀 승리!' } : { k: 'ask' }); }
      else if (p.st === 'end' && p.u > 1.3) { p.set++; if (p.set < p.sets) this.begin(s, p, 6); else if (!p.off && p.won === p.lost && s.cfg.v > 1.35) { p.off = 1; this.begin(s, p, 3); s.ev.push({ k: 'plus', x: 0, y: -170, s: '비겼다! 마지막 한 발씩!' }); } else { const q = .03 + p.sum / p.shots / 10 + (p.won > p.lost ? .1 : p.won === p.lost ? .04 : 0); G.done(s, p.won < p.lost ? Math.min(.8, q) : q); } } } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '세계 대회', moreTime: 250, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, points, NOCK, AX, AY, TICK, WY, WR, FACE, LEN, BINS, LINE, TEAM };
