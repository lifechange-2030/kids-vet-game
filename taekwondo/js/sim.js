// 태권도 선수 게임의 규칙 (격파, 겨루기, 품새, 돌려차기 미트, 뛰어 옆차기)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { yell: [60, 120, 200], foot: [60, 120, 200], dobok: [60, 120] }, CHEER = '태권도 챔피언!';
// care: 이 부탁에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람
const ROUNDS = {
  demo: { say: '송판 격파를 보여 주세요!', e: '✊', name: '격파 시범', look: 0, bg: '#ffe2b5', care: ['poom', 'break'], main: 'break' }, match: { say: '겨루기 대회에 같이 나가요!', e: '🥋', name: '겨루기 대회', look: 4, bg: '#cfe2ff', care: ['mitt', 'spar'], main: 'spar' },
  form: { say: '품새를 바르게 하고 싶어요', e: '🙇', name: '품새 연습', look: 2, bg: '#d9f2cf', care: ['poom', 'break'], main: 'poom' }, fast: { say: '발차기가 빨라지고 싶어요', e: '🦵', name: '빠른 발차기', look: 1, bg: '#ffd6dd', care: ['mitt', 'fly'], main: 'mitt' },
  high: { say: '높은 송판을 뛰어서 차고 싶어요!', e: '🦅', name: '높이 뛰기', look: 5, bg: '#cdeff5', care: ['mitt', 'fly'], main: 'fly' }, white: { say: '흰 띠 동생에게 품새를 보여 줘요', e: '🐣', name: '흰 띠 동생', look: 0, bg: '#fff0b8', care: ['poom', 'mitt'], main: 'poom' },
  gold: { say: '드디어 겨루기 결승전이에요!', e: '🥇', name: '금메달 결승', look: 4, bg: '#ffdca0', care: ['mitt', 'spar'], main: 'spar' }, show: { say: '태권도 큰 잔치에서 시범을 보여요!', e: '🏆', name: '태권도 잔치', look: 2, bg: '#e2d7ff', care: ['poom', 'break', 'fly'], main: 'fly' }
};
const DAYS = [
  { name: '첫 도복', time: 95, need: 4, v: 1, list: [['demo', 'break'], ['form', 'poom']], hint: '차렷! 경례! 시작해요' },
  { name: '미트 연습', time: 100, need: 4, v: 1.1, list: [['fast', 'mitt'], ['match', 'spar']], hint: '빈 곳이 보이면 얍!' },
  { name: '높이 뛰기', time: 130, need: 4, v: 1.2, list: [['high', 'fly'], ['demo', 'poom', 'break']], hint: '힘을 모았다가 펄쩍!' },
  { name: '흰 띠 동생', time: 130, need: 4, v: 1.3, list: [['white', 'poom', 'mitt'], ['match', 'spar']], hint: '사범님을 잘 봐요' },
  { name: '앞차기 배우기', time: 165, need: 6, v: 1.42, list: [['form', 'poom'], ['demo', 'break'], ['high', 'mitt', 'fly']], hint: '품새에 앞차기가 나와요' },
  { name: '겨루기 대회', time: 165, need: 6, v: 1.55, list: [['match', 'mitt', 'spar'], ['form', 'poom'], ['high', 'fly']], hint: '상대의 속임 동작을 조심!' },
  { name: '띠 시험 날', time: 170, need: 6, v: 1.68, list: [['form', 'poom', 'break'], ['fast', 'mitt'], ['match', 'spar']], hint: '두 동작을 이어서!' },
  { name: '시범단', time: 170, need: 6, v: 1.8, list: [['demo', 'break'], ['high', 'fly'], ['white', 'poom', 'mitt']], hint: '미트와 송판이 움직여요' },
  { name: '바쁜 도장', time: 175, need: 6, v: 1.9, list: [['fast', 'mitt', 'fly'], ['match', 'spar'], ['demo', 'break']], hint: '모두 빨라졌어요' },
  { name: '금메달 결승', time: 235, need: 7, v: 2, list: [['show', 'poom', 'break', 'fly'], ['fast', 'mitt'], ['gold', 'spar']], hint: '끝까지 예의 바르게, 얍!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const STACK = [1, 2, 3, 3, 4, 5, 6], FOE = [190, 40], BACK = [-330, 200], MITT = [[-400, -90], [400, -90], [-400, 130], [400, 130]], FOOT = [0, 150];
// 품새 동작. way(d)는 밀어야 하는 방향(라디안, 위가 -90도). d는 사범님이 보는 쪽(-1 왼쪽, 1 오른쪽)
const MOVES = { low: { n: '아래막기', side: 0, way: () => Math.PI / 2, tol: .9 }, high: { n: '얼굴막기', side: 0, way: () => -Math.PI / 2, tol: .75 }, punch: { n: '몸통지르기', side: 1, way: d => d > 0 ? 0 : Math.PI, tol: .62 }, kick: { n: '앞차기', side: 1, way: d => d > 0 ? -Math.PI / 4 : -Math.PI * .75, tol: .62 } };
const turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
// 미는 길이 얼마나 둥근지. 곧은 선에서 가장 멀리 벗어난 거리를 길이로 나눈다
function bend(w) { const [a, b] = w[0], [c, d] = w[w.length - 1], L = Math.hypot(c - a, d - b) || 1; return Math.max(...w.map(([x, y]) => Math.abs((x - a) * (d - b) - (y - b) * (c - a)) / L)) / L; }
const PLAYS = {
  break: { icon: '✊', tell: '막대가 초록 칸에 올 때 톡! 송판을 깨요',
    open(s, p) { p.st = 0; p.left = STACK[0]; p.got = 0; p.oops = 0; p.ph = 0; p.gap = 0; p.hit = 0; p.zc = 0; p.N = STACK.reduce((a, b) => a + b); },
    size: s => .46 - s.cfg.v * .055 + s.up.yell * .015,
    down(s, p) { if (p.gap > 0 || p.cool > 0) return; const d = Math.abs(p.pos - p.zc), z = this.size(s); p.cool = .16; p.hit = .22; if (d < z) { const n = Math.min(p.left, d < z * .3 ? 2 : 1); p.left -= n; p.got += n; p.broke = n; ok(s, 120, 60, n > 1 ? '두 장 얍!' : '얍!'); if (!p.left) { p.gap = .55; s.ev.push({ k: 'pop', n: Math.min(3, p.st + 1), x: 120, y: 120 }); } } else { p.oops++; p.broke = 0; no(s, 120, 40, '기합을 더 모아요'); } },
    step(s, p, dt) { const v = s.cfg.v; p.cool = Math.max(0, (p.cool || 0) - dt); p.hit = Math.max(0, p.hit - dt); p.ph += dt * (2.5 + v * .42) * (v > 1.6 ? 1 + .3 * Math.sin(p.t * 1.1) : 1); p.pos = Math.sin(p.ph); p.zc = v > 1.35 ? Math.sin(p.t * .9) * .42 : 0; if (p.gap > 0 && (p.gap -= dt) <= 0) { if (++p.st >= STACK.length) return G.done(s, 1.06 - p.oops * .04 - slow(p.t, 30, 42)); p.left = STACK[p.st]; } if (p.t > 50) G.done(s, p.got / p.N * .8); } },
  spar: { icon: '🥋', tell: '빛나는 곳을 톡 차요! 상대가 차면 뒤로 쓱!',
    open(s, p) { p.n = 20; p.i = 0; p.pt = 0; p.st = 'wait'; p.u = 1; p.sc = [0, 0]; p.me = ''; p.mt = 0; p.q = shuffle(s.rng, Array.from({ length: p.n }, (_, i) => i % 3 === 2 ? 'kick' : i % 2 ? 'head' : 'body')); p.q[0] = 'body'; p.q[1] = 'kick'; },
    life: s => 2.6 - s.cfg.v * .47 + s.up.foot * .04,
    next(s, p, good) { p.i++; p.st = 'wait'; p.u = .42 + s.rng() * .4; p.good = good; },
    act(s, p, w) { if (p.mt > 0) return; p.me = w; p.mt = .34; if (p.st === 'wait' || p.i >= p.n) { if (w !== 'back' && p.u > .12) { p.pt -= .25; no(s, FOE[0], -60, '막혔어요'); } return; }
      if (w === p.to) { p.pt++; if (w === 'back') ok(s, -260, 0, '휙! 피했다'); else { const n = w === 'head' ? 3 : 2; p.sc[0] += n; ok(s, FOE[0], w === 'head' ? -60 : 60, `+${n}점`); } } else if (p.to === 'back') { p.sc[1] += 2; no(s, -150, 40, '뒤로 피해야 해요'); } else { p.pt -= .25; no(s, FOE[0], 0, w === 'back' ? '공격할 때예요' : '거기는 막혔어요'); } this.next(s, p, w === p.to); },
    down(s, p, x, y) { if (dist(x, y, ...BACK) < 80) { s.hold = null; return this.act(s, p, 'back'); } if (Math.abs(x - FOE[0]) < 175 && y > -190 && y < 215) { s.hold = null; this.act(s, p, y < 12 ? 'head' : 'body'); } },
    move(s, p, x) { if (s.hold && s.hold.x0 - x > 75) { s.hold = null; this.act(s, p, 'back'); } },
    step(s, p, dt) { p.mt = Math.max(0, p.mt - dt); if ((p.u -= dt) > 0) { if (p.st === 'open' && p.fake && p.u < p.L * .72) { p.to = p.to === 'head' ? 'body' : 'head'; p.fake = 0; s.ev.push({ k: 'tick', up: 1 }); } return; } if (p.st === 'wait') { if (p.i >= p.n) return G.done(s, .04 + p.pt / p.n * 1.04); const q = p.q[p.i]; p.st = 'open'; p.to = q === 'kick' ? 'back' : q; p.L = p.u = this.life(s); p.fake = q !== 'kick' && s.cfg.v > 1.5 && s.rng() < .35 ? 1 : 0; if (p.fake) p.L = p.u = p.L * 1.3; s.ev.push({ k: 'ask' }); return; } if (p.to === 'back') { p.sc[1] += 2; no(s, -150, 40, '콩! 맞았어요'); } else no(s, FOE[0], -60, '기회가 지나갔어요'); this.next(s, p, false); } },
  poom: { icon: '🙇', tell: '사범님이 움직인 쪽으로 바로 쓱 밀어요',
    open(s, p) { p.n = 20; p.i = 0; p.pt = 0; p.gap = .7; p.q = []; p.pre = ''; },
    deal(s, p) { const v = s.cfg.v, ks = v > 1.35 ? ['low', 'high', 'punch', 'kick'] : ['low', 'high', 'punch'], m = v > 1.6 && s.rng() < .45 && p.i < p.n - 1 ? 2 : 1; p.q = []; for (let i = 0; i < m; i++) { let k; do k = pick(s.rng, ks); while (k === p.pre); p.pre = k; p.q.push({ k, d: s.rng() < .5 ? -1 : 1 }); } p.L = p.u = (2.5 - v * .5 + s.up.dobok * .08) * (m > 1 ? 1.45 : 1); p.j = 0; s.ev.push({ k: 'ask' }); },
    fin(s, p, good, w) { const c = p.q[p.j]; p.last = { ...c, good }; p.lt = .5; p.i++; if (good) { p.pt++; ok(s, 240, -110, MOVES[c.k].n + '!'); } else no(s, 240, -110, w); if (++p.j >= p.q.length) { p.gap = .42; } },
    move(s, p, x, y) { if (!s.hold || p.gap > 0 || !p.q.length) return; const a = x - s.hold.x0, b = y - s.hold.y0; if (Math.hypot(a, b) < 85) return; s.hold = null; const c = p.q[p.j], M = MOVES[c.k]; const good = turn(Math.atan2(b, a), M.way(c.d)) < M.tol; this.fin(s, p, good, `${M.n}는 이쪽이에요`); },
    step(s, p, dt) { p.lt = Math.max(0, (p.lt || 0) - dt); if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (p.i >= p.n) return G.done(s, .03 + p.pt / p.n * 1.03); this.deal(s, p); } return; } if ((p.u -= dt) <= 0) { while (p.j < p.q.length) { p.j < p.q.length - 1 ? (p.i++, p.j++) : this.fin(s, p, false, '조금 늦었어요'); } } } },
  mitt: { icon: '🦵', tell: '발에서 미트까지 둥글게 쓱! 돌려 차요',
    open(s, p) { p.n = 16; p.i = 0; p.pt = 0; p.gap = .7; p.to = -1; p.w = []; p.hit = 0; },
    at(s, p) { const [x, y] = MITT[p.to]; return [x, y + (s.cfg.v > 1.75 ? Math.sin(p.t * 2.2 + p.to) * 60 : 0)]; },
    life: s => 3.7 - s.cfg.v * .62 + s.up.foot * .06,
    down(s, p, x, y) { p.w = [[x, y]]; },
    move(s, p, x, y) { if (!s.hold || p.gap > 0 || p.to < 0 || !p.w.length) return; p.w.push([x, y]); const [a, b] = this.at(s, p); if (dist(x, y, a, b) > 98) { const o = MITT.findIndex((m, i) => i !== p.to && Math.sign(m[0]) !== Math.sign(a) && dist(x, y, ...m) < 90); if (o >= 0) { s.hold = null; p.w = []; p.pt -= .2; no(s, x, y, '반대쪽이에요'); } return; } s.hold = null; const far = Math.abs(p.w[0][0] - a) > 190, r = bend(p.w); p.hit = .3; p.hx = Math.sign(a); p.hy = b; p.w = []; if (far && r > .1) { p.pt++; ok(s, a, b, '팡!'); } else { p.pt += .5; s.ev.push({ k: 'plus', x: a, y: b, s: far ? '더 둥글게 돌려요' : '발에서부터 차요' }); } p.i++; p.gap = s.cfg.v > 1.35 && p.i % 3 === 1 ? .18 : .42; },
    up(s, p) { p.w = []; },
    step(s, p, dt) { p.hit = Math.max(0, p.hit - dt); if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (p.i >= p.n) return G.done(s, .04 + p.pt / p.n * 1.04); let k; do k = Math.floor(s.rng() * 4); while (k === p.to || p.i % 3 === 1 && Math.sign(MITT[k][0]) === Math.sign((MITT[p.to] || [0])[0])); p.to = k; p.L = p.u = this.life(s); s.ev.push({ k: 'tick', up: 1 }); } return; } if ((p.u -= dt) <= 0) { no(s, ...MITT[p.to], '미트가 내려갔어요'); p.i++; p.gap = .4; p.w = []; s.hold = null; } } },
  fly: { icon: '🦅', tell: '꾹 눌러 힘을 모으고, 송판 높이에서 손을 떼요!',
    open(s, p) { p.n = 12; p.i = 0; p.pt = 0; this.run(s, p); },
    run(s, p) { p.st = 'run'; p.u = 0; p.c = -1; p.h = .22 + s.rng() * .7; p.m = s.rng() * 6; p.T = 2.65 - s.cfg.v * .42; },
    high: (s, p) => p.fix !== undefined && p.st !== 'run' ? p.fix : clamp(p.h + (s.cfg.v > 1.35 ? Math.sin(p.t * 2 + p.m) * .13 : 0), .15, .97), pow: p => p.c < 0 ? 0 : p.c % 2 > 1 ? 2 - p.c % 2 : p.c % 2, tol: s => .165 - s.cfg.v * .018 + s.up.yell * .008,
    down(s, p) { if (p.st === 'run') { p.c = 0; s.ev.push({ k: 'grab' }); } },
    up(s, p) { if (p.st === 'run' && p.c >= 0) this.jump(s, p); },
    jump(s, p) { p.fix = this.high(s, p); p.P = this.pow(p); p.st = 'jump'; p.u = 0; p.c = -1; s.hold = null; s.ev.push({ k: 'whoosh' }); },
    step(s, p, dt) { const v = s.cfg.v; p.u += dt; if (p.st === 'run') { if (s.hold && p.c >= 0) p.c += dt * (.72 + v * .11); if (p.u >= p.T) this.jump(s, p); } else if (p.st === 'jump') { if (p.u > .42) { p.st = 'end'; p.u = 0; const d = p.P - p.fix; p.good = Math.abs(d) < this.tol(s); if (p.good) { p.pt++; ok(s, 250, -40, '얍! 격파!'); } else no(s, 200, -60, d > 0 ? '너무 높았어요' : '조금 더 높이!'); } } else if (p.u > .62) { if (++p.i >= p.n) return G.done(s, .04 + p.pt / p.n * 1.06); this.run(s, p); } } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 도장', moreTime: 255, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, STACK, FOE, BACK, MITT, FOOT, MOVES, turn, bend };
