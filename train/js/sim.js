// 기관사 게임의 규칙 (신호 가리키기, 선로 바꾸기, 굽은 길, 정지선, 문 여닫기)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { brake: [60, 120, 200], glove: [60, 120, 200], radio: [60, 120] }, CHEER = '안전 운전 최고!';
// care: 이 부탁에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람
const ROUNDS = {
  first: { say: '첫 기차예요. 신호를 잘 보고 가요!', e: '🌅', name: '첫 기차', look: 1, bg: '#ffe2c2', care: ['signal', 'stop'], main: 'signal' }, school: { say: '소풍 가는 친구들이 타고 내려요', e: '🎒', name: '소풍 기차', look: 0, bg: '#fff0bd', care: ['stop', 'door'], main: 'door' },
  cargo: { say: '짐이 쏠리지 않게 굽은 길을 가요', e: '📦', name: '화물 기차', look: 4, bg: '#e6dcc8', care: ['switch', 'curve'], main: 'curve' }, yard: { say: '기차마다 맞는 역으로 보내 주세요!', e: '🚉', name: '큰 기차역', look: 5, bg: '#d9e2f7', care: ['switch', 'signal'], main: 'switch' },
  sea: { say: '바다 역 정지선에 딱 세워 주세요', e: '🌊', name: '바다 기차', look: 2, bg: '#c4ecf5', care: ['curve', 'stop'], main: 'stop' }, snow: { say: '눈 내린 산길이라 속도를 맞춰야 해요', e: '⛄', name: '눈꽃 기차', look: 1, bg: '#e3f1fb', care: ['signal', 'curve'], main: 'curve' },
  feast: { say: '명절이라 기차도 손님도 많아요!', e: '🎁', name: '명절 기차', look: 4, bg: '#ffd9dc', care: ['switch', 'door'], main: 'switch' }, night: { say: '오늘의 마지막 기차를 부탁해요', e: '🌙', name: '마지막 기차', look: 0, bg: '#c9ccef', care: ['signal', 'stop', 'door'], main: 'signal' }
};
const DAYS = [
  { name: '첫 기차', time: 110, need: 4, v: 1, list: [['first', 'signal'], ['sea', 'stop']], hint: '신호등을 쓱 가리켜요' },
  { name: '소풍 기차', time: 105, need: 4, v: 1.1, list: [['school', 'door'], ['yard', 'switch']], hint: '다 타면 문을 닫아요' },
  { name: '화물 기차', time: 145, need: 4, v: 1.2, list: [['cargo', 'switch', 'curve'], ['sea', 'stop']], hint: '굽은 길 전에 미리 천천히' },
  { name: '큰 기차역', time: 145, need: 4, v: 1.3, list: [['yard', 'switch', 'signal'], ['school', 'door']], hint: '갈림길이 하나 더 생겼어요!' },
  { name: '비 오는 날', time: 180, need: 6, v: 1.42, list: [['sea', 'curve', 'stop'], ['first', 'signal'], ['school', 'door']], hint: '비가 오면 더 일찍 떼요' },
  { name: '눈꽃 기차', time: 185, need: 6, v: 1.55, list: [['snow', 'signal', 'curve'], ['yard', 'switch'], ['sea', 'stop']], hint: '안개 속 표지를 잘 봐요' },
  { name: '빠른 기차', time: 180, need: 6, v: 1.68, list: [['feast', 'switch', 'door'], ['cargo', 'curve'], ['first', 'signal']], hint: '빠른 기차가 지나가요!' },
  { name: '밤 기차', time: 185, need: 6, v: 1.8, list: [['night', 'signal', 'stop'], ['school', 'door'], ['yard', 'switch']], hint: '신호가 갑자기 바뀌어요' },
  { name: '명절 기차', time: 215, need: 7, v: 1.9, list: [['feast', 'switch', 'door'], ['snow', 'signal', 'curve'], ['sea', 'stop']], hint: '역이 북적북적해요' },
  { name: '마지막 기차', time: 260, need: 7, v: 2, list: [['night', 'signal', 'stop', 'door'], ['cargo', 'switch', 'curve'], ['sea', 'stop']], hint: '끝까지 안전하게!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const NOSE = -40, LEVER = { x: 480, y: [-110, 35, 180] }, DOORX = [-405, -135, 135, 405];
// 선로 바꾸기: 역이 n개인 길. at은 자리(앞쪽 K개는 갈림길, 나머지는 역), to는 갈림길이 이어지는 두 자리, own은 그 길로 갈 수 있는 역의 범위
const yardOf = n => {
  const K = n - 1, at = [], to = [], own = [], ys = n === 4 ? [-180, -40, 80, 220] : Array.from({ length: n }, (_, i) => -222 + i * 492 / (n - 1)), xs = n === 4 ? [-230, 70] : [-330, -90, 150]; let f = 0;
  const make = (a, b, d) => { if (b - a === 1) { at[K + a] = [470, ys[a]]; own[K + a] = [a, b]; return K + a; } const i = f++, m = Math.ceil((a + b) / 2); own[i] = [a, b]; to[i] = [make(a, m, d + 1), make(m, b, d + 1)]; const [p, q] = to[i]; at[i] = [xs[d], d ? Math.round((at[p][1] + at[q][1]) / 2) : 20]; if (n === 4 && d) at[i][1] = a ? 145 : -105; return i; };
  make(0, n, 0); const far = i => i < K ? Math.max(...to[i].map(j => dist(...at[i], ...at[j]) + far(j))) : 0;
  return { n, K, at, to, own, line: at[0][0] + 700 + far(0) };
};
const YARD = {}, IN = [-700, 20]; for (let n = 4; n <= 8; n++) YARD[n] = yardOf(n);
// 단계가 오를수록 역과 갈림길이 하나씩 늘어난다 (갈림길 3개에서 7개까지)
const stations = v => 4 + (v > 1.25) + (v > 1.5) + (v > 1.62) + (v > 1.85);
// 갈림길 i에서 역 c로 가려면 어느 쪽인지. 갈 수 없으면 -1
const side = (Y, i, c) => i >= Y.K || c < Y.own[i][0] || c >= Y.own[i][1] ? -1 : c >= Y.own[Y.to[i][1]][0] ? 1 : 0;
const spot = (Y, b) => { const a = b.from < 0 ? IN : Y.at[b.from], c = Y.at[b.go], L = dist(...a, ...c), u = Math.min(1, b.q / L); return { x: a[0] + (c[0] - a[0]) * u, y: a[1] + (c[1] - a[1]) * u, rot: Math.atan2(c[1] - a[1], c[0] - a[0]), L }; };
// 신호등이 다가오는 모습: u 0이면 멀리, 1이면 바로 앞
const lamp = (p, u = p.u) => { const z = .5 + u * u * .6; return { x: p.side * (90 + 190 * u), y: -20 - 75 * u, z }; };
const SEC = 900, RAILX = -290;
const track = (p, d) => { const i = Math.floor(d / SEC), c = p.a[i]; if (!c) return 0; const u = d / SEC - i; return c.amp * Math.sin(Math.PI * u) ** 2; };
const PLAYS = {
  signal: { icon: '🚦', tell: '신호등까지 손가락으로 쓱 가리키고, 같은 색에 손잡이를 놓아요',
    open(s, p, v) { p.n = 11; p.i = 0; p.pt = 0; p.lever = 2; p.sp = 0; p.way = 0; this.next(s, p); },
    next(s, p) { const v = s.cfg.v, old = p.col; do p.col = Math.floor(s.rng() * 3); while (p.col === old && s.rng() < .75); p.side = pick(s.rng, [-1.6, -1, 1]); p.u = 0; p.seen = 0; p.flip = v > 1.38 && s.rng() < .36 ? 1 : 0; p.life = 4.9 - v * .85 + (p.flip ? .7 : 0) + s.up.radio * .08; p.end = 0; s.ev.push({ k: 'ask' }); },
    down(s, p, x, y) { if (p.end) return; if (x > 360) this.pull(s, p, y); }, pull(s, p, y) { const k = y < (LEVER.y[0] + LEVER.y[1]) / 2 ? 0 : y < (LEVER.y[1] + LEVER.y[2]) / 2 ? 1 : 2; if (k !== p.lever) { p.lever = k; s.ev.push({ k: 'tick', up: k === 0 }); } },
    move(s, p, x, y) { if (p.end) return; if (s.hold.x0 > 360) return this.pull(s, p, y); const q = lamp(p); if (!p.seen && dist(x, y, q.x, q.y) < 92 + s.up.glove * 5 && dist(x, y, s.hold.x0, s.hold.y0) > 70) { p.seen = 1; ok(s, q.x, q.y - 60, '신호 확인!'); } },
    step(s, p, dt) { const want = [1, .42, 0][p.lever]; p.sp += (want - p.sp) * Math.min(1, dt * 4); p.way += p.sp * dt; if (p.end) { if ((p.end -= dt) > 0) return; p.end = 0; if (++p.i >= p.n) return G.done(s, .05 + p.pt / p.n * 1.02); return this.next(s, p); }
      if (p.flip === 1 && p.u > .42) { p.flip = 2; p.col = (p.col + 1 + Math.floor(s.rng() * 2)) % 3; s.ev.push({ k: 'ask' }); s.ev.push({ k: 'plus', x: 0, y: -190, s: '신호가 바뀌었어요!' }); } const ready = p.seen && p.lever === p.col && p.flip !== 1; p.u += dt / p.life * (ready ? 2.4 : 1); if (p.u < 1) return; p.u = 1; p.end = .5; const good = p.lever === p.col; if (good && p.seen) { p.pt++; ok(s, 0, -120, ['출발!', '천천히!', '정지!'][p.col]); } else if (good) { p.pt += .5; no(s, 0, -120, '신호를 가리켜야 해요'); } else no(s, 0, -120, ['초록불은 가요', '노란불은 천천히', '빨간불은 멈춰요'][p.col]); } },
  switch: { icon: '🔀', tell: '갈림길을 톡! 기차와 같은 색 역으로 길을 바꿔 줘요',
    V: v => 178 + v * 42, open(s, p, v) { p.n = 15; p.i = 0; p.hit = 0; p.out = 0; p.Y = YARD[stations(v)]; p.sw = p.Y.to.map((_, i) => i && i % 2 === 0 ? 1 : 0); p.b = []; p.next = .3; p.last = -1; p.end = 0; },
    down(s, p, x, y) { s.hold = null; let i = -1, near = 92 + s.up.glove * 3; p.sw.forEach((_, j) => { const d = dist(...p.Y.at[j], x, y); if (d < near) { near = d; i = j; } }); if (i < 0) return; p.sw[i] ^= 1; p.tap = [i, p.t]; s.ev.push({ k: 'tick', up: p.sw[i] }); },
    step(s, p, dt) { const v = s.cfg.v, Y = p.Y, LINE = Y.line; if (p.i < p.n && (p.next -= dt) <= 0) { const fast = v > 1.38 && s.rng() < .3, V = this.V(v) * (fast ? 1.4 : 1); if (p.t + LINE / V < (p.eta || 0) + .6) p.next = .08; else { let c; do c = Math.floor(s.rng() * Y.n); while (c === p.last); p.last = c; p.b.push({ c, from: -1, go: 0, q: 0, V, fast }); p.eta = p.t + LINE / V; p.i++; p.next = 2.95 - v * .62 + (Y.K - 3) * .12 + s.rng() * .3; if (fast) s.ev.push({ k: 'whoosh' }); } }
      for (const b of p.b) { b.q += b.V * dt; const L = spot(Y, b).L; if (b.q < L) continue; b.q -= L; if (b.go < Y.K) { b.from = b.go; b.go = Y.to[b.from][p.sw[b.from]]; } else { b.off = 1; p.out++; const [x, y] = Y.at[b.go]; if (b.go - Y.K === b.c) { p.hit++; ok(s, x - 40, y, '도착!'); } else no(s, x - 60, y, '다른 역이에요'); } } p.b = p.b.filter(b => !b.off); if (p.out >= p.n) G.done(s, .04 + p.hit / p.n * 1.03); } },
  curve: { icon: '⛰️', tell: '위아래로 손잡이를 움직여 바늘을 초록 칸에! 표지를 미리 봐요',
    Y: k => 215 - k * 3.9, open(s, p, v) { p.n = 9; p.th = 12; p.sp = 30; p.d = 0; p.good = 0; p.all = 0; p.tilt = 0; p.slip = 0; p.a = []; let o = 50; for (let i = 0; i < p.n; i++) { let k; do k = pick(s.rng, [30, 45, 60, 80, 90]); while (Math.abs(k - o) < 15); o = k; p.a.push({ k, amp: (k < 40 ? 112 : k < 50 ? 84 : k < 70 ? 46 : 0) * (i % 2 ? 1 : -1) }); } p.a[0] = { k: 50, amp: 0 }; },
    tol: s => 10.4 - s.cfg.v * 2 + s.up.radio, see: s => s.cfg.v > 1.38 ? 470 : 820,
    down(s, p, x, y) { this.move(s, p, x, y); }, move(s, p, x, y) { p.th = clamp((215 - y) / 3.9, 0, 100); },
    step(s, p, dt) { const v = s.cfg.v; p.sp += clamp(p.th - p.sp, -(44 + s.up.brake * 3) * dt, 36 * dt); if (p.t < 1.2) p.sp = Math.max(p.sp, 30); p.d += (105 + p.sp * 3.1) * dt; const i = Math.min(p.n - 1, Math.floor(p.d / SEC)), c = p.a[i], u = p.d / SEC - i, e = p.sp - c.k; p.cur = i; if (u > .16 && i > 0) { p.all += dt; if (Math.abs(e) <= this.tol(s)) { p.good += dt; if (!c.ok && u > .8 && !c.bad) { c.ok = 1; ok(s, RAILX, -60, '부드럽게!'); } } else { c.miss = (c.miss || 0) + dt; if (!c.bad && c.miss > .5) { c.bad = 1; no(s, RAILX, -60, e > 0 ? '너무 빨라요! 기우뚱' : '너무 느려요'); } } } const lean = clamp(e / 40, -.3, 1) * Math.sign(c.amp || 1) * (c.amp ? 1 : .25); p.tilt += (lean - p.tilt) * Math.min(1, dt * 5); if (p.d >= p.n * SEC - 30) G.done(s, .12 + p.good / p.all * 1.02); else if (p.t > 62) G.done(s, p.good / Math.max(1, p.all) * .6); } },
  stop: { icon: '🛑', tell: '꾹 누르면 달리고, 떼면 브레이크! 초록 칸 안에 세워요',
    // 정지선 앞뒤로 멈춰도 되는 거리. 단계가 오를수록 좁아진다
    tol: v => clamp(148 - v * 56, 24, 100), V: v => 380 + v * 62, dec: (s, p) => (255 + s.cfg.v * 22 + s.up.brake * 10) * (p.wet ? .7 : 1),
    open(s, p, v) { p.R = 4; p.r = 0; p.pt = 0; p.d = 0; p.sp = 0; p.still = 0; p.gap = 0; this.leg(s, p); }, leg(s, p) { p.from = p.d; p.goal = p.d + 1450 + s.rng() * 650; p.wet = s.cfg.v > 1.38 && (p.r % 2 === 0 || s.rng() < .4); p.went = 0; },
    step(s, p, dt) { const v = s.cfg.v; if (p.gap > 0) { if ((p.gap -= dt) <= 0) { p.gap = 0; if (++p.r >= p.R) return G.done(s, .04 + p.pt / p.R * 1.02); this.leg(s, p); s.hold = null; } return; } const go = !!s.hold; p.sp = go ? Math.min(this.V(v), p.sp + 235 * dt) : Math.max(0, p.sp - this.dec(s, p) * dt); p.d += p.sp * dt; if (go && p.sp > 30) p.went = 1; const e = p.goal - p.d, a = Math.abs(e);
      if (e < -150) { p.sp = 0; p.gap = 1.1; no(s, NOSE, -60, '정지선을 지나쳤어요'); return; } if (p.sp === 0 && p.went && a < 150) { if ((p.still += dt) < .4) return; p.still = 0; p.gap = 1.25; const w = this.tol(v), q = a <= w ? 1 : a < w + 40 ? .6 : .35; p.pt += q; if (q === 1) ok(s, NOSE, -60, a < w * .35 ? '딱 맞췄어요!' : '칸 안에 세웠어요!'); else no(s, NOSE, -60, e > 0 ? '조금 모자라요' : '조금 지나쳤어요'); } else p.still = 0; if (p.t > 62) G.done(s, p.pt / p.R * .85); } },
  door: { icon: '🚪', tell: '손님이 다 내리고 타면 그 문을 톡! 닫아요. 뛰어오면 다시 열어요',
    open(s, p, v) { p.R = 4; p.r = 0; p.wrong = 0; p.late = 0; p.gap = 0; this.come(s, p); }, pace: v => .74 - v * .09, win: s => 3.95 - s.cfg.v * .72 + s.up.radio * .06,
    come(s, p) { const v = s.cfg.v; p.in = .7; p.a = DOORX.map(() => ({ out: Math.floor(s.rng() * 3), in: 1 + Math.floor(s.rng() * 3.4), st: 'open', u: 0, ready: 0, run: 0, slow: v > 1.38 && s.rng() < .3 ? 1 : 0, look: Math.floor(s.rng() * 6) })); },
    moving: d => d.out + d.in > 0,
    down(s, p, x, y) { s.hold = null; if (p.in > 0 || p.gap) return; const i = DOORX.findIndex(a => Math.abs(a - x) < 128), d = p.a[i]; if (i < 0 || y < -215 || y > 285) return; if (d.st === 'open') { if (this.moving(d)) { if ((d.cd || 0) > p.t) return; d.cd = p.t + .7; p.wrong++; no(s, DOORX[i], -40, '아직 타고 있어요'); return; } d.st = 'closing'; d.u = 0; d.T = .8; const v = s.cfg.v; d.runs = d.runs || 0; if (!d.runs && v > 1.05 && s.rng() < .14 + v * .09) { d.run = 1; d.runs = 1; d.T = 2.35 - v * .3; s.ev.push({ k: 'ask' }); } else s.ev.push({ k: 'grab' }); } else if (d.st === 'closing' && d.run) { d.st = 'open'; d.run = 0; d.in = 1; d.u = 0; d.slow = 0; d.ready = 0; ok(s, DOORX[i], -40, '다시 열어요!'); } },
    step(s, p, dt) { const v = s.cfg.v; if (p.in > 0) { p.in = Math.max(0, p.in - dt); return; } if (p.gap > 0) { if ((p.gap -= dt) <= 0) { p.gap = 0; if (++p.r >= p.R) return G.done(s, 1.05 - p.wrong * .07 - p.late * .055); this.come(s, p); } return; }
      p.a.forEach((d, i) => { if (d.st === 'open') { if (this.moving(d)) { d.u += dt / (this.pace(v) * (d.slow && !d.out && d.in === 1 ? 2.4 : 1)); if (d.u >= 1) { d.u = 0; if (d.out) d.out--; else d.in--; d.look = (d.look + 1) % 6; if (!this.moving(d)) { d.ready = 0; s.ev.push({ k: 'tick', up: 1 }); } } } else if ((d.ready += dt) > this.win(s)) { p.late++; d.st = 'shut'; no(s, DOORX[i], -40, '출발이 늦어져요'); } } else if (d.st === 'closing' && (d.u += dt) >= d.T) { d.st = 'shut'; if (d.run) { d.run = 0; p.wrong++; no(s, DOORX[i], -40, '앗! 다시 열었어야 해요'); } else ok(s, DOORX[i], -40, '문 닫힘!'); } });
      if (p.a.every(d => d.st === 'shut')) { p.gap = 1.3; s.ev.push({ k: 'whoosh' }); } } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 기찻길', moreTime: 235, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, NOSE, YARD, stations, side, LEVER, DOORX, SEC, RAILX, spot, lamp, track };
