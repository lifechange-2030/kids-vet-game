// 서커스 곡예사 게임의 규칙 (접시 돌리기, 공 던져 받기, 외줄 타기, 공중그네, 사람 탑 쌓기)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { stick: [60, 120, 200], glove: [60, 120, 200], shoe: [60, 120] }, CHEER = '서커스의 별!';
// care: 이 무대에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람
const ROUNDS = {
  dish: { say: '접시를 많이 많이 돌려 주세요!', e: '🍽️', name: '접시 무대', look: 1, bg: '#ffe0b8', care: ['plate', 'juggle'], main: 'plate' }, ball: { say: '공을 여러 개 던져 받아 주세요!', e: '🤹', name: '공 무대', look: 2, bg: '#ffd3dc', care: ['juggle', 'rope'], main: 'juggle' },
  line: { say: '높은 줄 위를 걸어 주세요!', e: '🎀', name: '외줄 무대', look: 4, bg: '#cfeaf7', care: ['plate', 'rope'], main: 'rope' }, fly: { say: '그네를 타고 훨훨 날아 주세요!', e: '🕊️', name: '공중그네 무대', look: 5, bg: '#dcd6ff', care: ['rope', 'trap'], main: 'trap' },
  team: { say: '친구들과 높은 탑을 쌓아 주세요!', e: '🤸', name: '사람 탑 무대', look: 0, bg: '#d3f0d0', care: ['juggle', 'tower'], main: 'tower' }, school: { say: '우리 학교에 와서 공연해 주세요!', e: '🏫', name: '학교 공연', look: 3, bg: '#ffe9a8', care: ['juggle', 'tower'], main: 'juggle' },
  moon: { say: '달밤에 여는 특별 공연이에요!', e: '🌙', name: '달밤 공연', look: 1, bg: '#c9c6f0', care: ['rope', 'trap'], main: 'rope' }, final: { say: '세계 서커스 대회에 나가요!', e: '🏆', name: '세계 대회', look: 4, bg: '#ffcfa0', care: ['plate', 'trap', 'tower'], main: 'tower' }
};
const DAYS = [
  { name: '막이 올라요', time: 105, need: 4, v: 1, list: [['dish', 'plate'], ['ball', 'juggle']], hint: '신나는 서커스, 시작!' },
  { name: '높은 줄', time: 115, need: 4, v: 1.1, list: [['line', 'rope'], ['team', 'tower']], hint: '안전줄부터 꼭 매요' },
  { name: '훨훨 그네', time: 125, need: 4, v: 1.2, list: [['fly', 'trap'], ['dish', 'plate', 'juggle']], hint: '그물이 밑에서 지켜 줘요' },
  { name: '달밤 공연', time: 135, need: 4, v: 1.3, list: [['moon', 'rope', 'trap'], ['school', 'juggle']], hint: '가장 높을 때 손을 놓아요' },
  { name: '빨간 접시', time: 175, need: 6, v: 1.42, list: [['dish', 'plate'], ['team', 'juggle', 'tower'], ['line', 'rope']], hint: '빨간 접시는 금방 느려져요' },
  { name: '곤봉 등장', time: 180, need: 6, v: 1.55, list: [['ball', 'juggle', 'rope'], ['fly', 'trap'], ['team', 'tower']], hint: '곤봉은 더 높이 올라가요' },
  { name: '바람 줄타기', time: 180, need: 6, v: 1.68, list: [['line', 'plate', 'rope'], ['school', 'juggle'], ['fly', 'trap']], hint: '장대를 바람 따라 움직여요' },
  { name: '커다란 탑', time: 190, need: 6, v: 1.8, list: [['team', 'juggle', 'tower'], ['moon', 'rope'], ['dish', 'plate']], hint: '튼튼한 친구가 맨 아래!' },
  { name: '바쁜 주말', time: 190, need: 6, v: 1.9, list: [['fly', 'rope', 'trap'], ['school', 'juggle'], ['dish', 'plate']], hint: '모두 빨라졌어요' },
  { name: '세계 대회', time: 265, need: 7, v: 2, list: [['final', 'plate', 'trap', 'tower'], ['ball', 'juggle', 'rope'], ['moon', 'rope']], hint: '세계 최고의 무대로!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 무대마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const PI2 = Math.PI * 2, POLES = [[-90, -70], [90, -30], [-270, -10], [270, -80], [-450, -60], [450, 0]], HANDX = 235, HANDY = 175, ROWH = 136, FLOOR = 262;
const near = (a, b, m) => a + clamp(b - a, -m, m);
const PLAYS = {
  // 접시마다 힘(w)이 줄어든다. 접시 위에서 동그라미를 그리면 힘이 찬다
  plate: { icon: '🍽️', tell: '흔들리는 접시를 누르고 빙글빙글 돌려요!',
    open(s, p, v) { p.T = 32; p.oops = 0; p.good = 0; p.all = 0; p.g = null; p.a = []; p.max = v > 1.75 ? 6 : v > 1.25 ? 5 : 4; for (let i = 0; i < 3; i++) this.add(s, p); },
    add(s, p) { const i = p.a.length, fast = s.cfg.v > 1.35 && i % 3 === 1; p.a.push({ x: POLES[i][0], y: POLES[i][1], w: i < 3 ? .5 + i * .14 : .8, r: 0, fast, out: 0, i }); },
    down(s, p, x, y) { const q = p.a.filter(q => q.out <= 0 && Math.abs(q.x - x) < 95 && y > q.y - 100 && y < q.y + 110).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; p.g = q || null; p.at = null; p.turn = 0; if (q) s.ev.push({ k: 'grab' }); },
    move(s, p, x, y) { const q = p.g; if (!q || q.out > 0) return; const X = x - q.x, Y = y - q.y; if (Math.hypot(X, Y) > 190) { p.g = null; return; } if (Math.hypot(X, Y) < 14) return; const a = Math.atan2(Y, X); if (p.at !== null) { let d = a - p.at; d -= PI2 * Math.round(d / PI2); const c = Math.sign(d); if (c && c === p.dir) { const o = q.w; q.w = Math.min(1, q.w + Math.min(Math.abs(d), 1.3) / PI2 * (.42 + s.up.stick * .035)); if (o < .97 && q.w >= .97) ok(s, q.x, q.y - 50, '빙글빙글!'); p.turn += Math.abs(d); if (p.turn > PI2) { p.turn -= PI2; s.ev.push({ k: 'pop', n: 0 }); } } else if (Math.abs(d) > .05) p.dir = c; } p.at = a; },
    up(s, p) { p.g = null; },
    step(s, p, dt) { const v = s.cfg.v; if (p.a.length < p.max && p.t > (p.a.length - 2) * 5) { this.add(s, p); const q = p.a[p.a.length - 1]; s.ev.push({ k: 'plus', x: q.x, y: q.y - 60, s: '접시 하나 더!' }); } for (const q of p.a) { p.all += dt; if (q.out > 0) { if ((q.out -= dt) <= 0) q.w = .6; continue; } q.r += q.w * 13 * dt; q.w -= (.079 + v * .0125) * (q.fast ? 1.42 : 1) * dt; if (q.w > .18) p.good += dt; if (q.w <= 0) { q.out = 1.5; q.w = 0; p.oops++; if (p.g === q) p.g = null; no(s, q.x, q.y, '앗, 퐁!'); } } if (p.t >= p.T) G.done(s, (p.good / p.all - .28) * 1.5 - p.oops * .02); } },
  // 공이 손 위의 빛나는 동그라미에 들어올 때 톡 쳐서 반대쪽으로 올린다
  juggle: { icon: '🤹', tell: '공이 손에 닿을 때 톡! 반대쪽으로 던져 올려요',
    open(s, p, v) { p.n = 40 + Math.round(v * 5); p.hit = 0; p.drop = 0; p.empty = 0; p.a = []; p.lock = [0, 0]; p.pop = [0, 0]; p.max = v > 1.35 ? 4 : 3; this.toss(s, p, -1); this.toss(s, p, 1, -.5); },
    kind: (s, i) => s.cfg.v > 1.5 && i === 2 ? 'club' : s.cfg.v > 1.75 && i === 3 ? 'ring' : 'ball',
    air: (s, k) => (1.72 - s.cfg.v * .2) * (k === 'club' ? 1.34 : k === 'ring' ? .86 : 1),
    toss(s, p, to, u = 0) { const i = p.a.length; p.a.push({ to, k: this.kind(s, i), u, c: i, r: 0 }); },
    at(s, b) { const u = clamp(b.u, 0, 1.25), h = b.k === 'club' ? 385 : b.k === 'ring' ? 300 : 335; return [b.to * HANDX * (2 * Math.min(u, 1.06) - 1), HANDY - 4 * h * u * (1 - u)]; },
    win: s => .25 - s.cfg.v * .042 + s.up.glove * .012,
    down(s, p, x, y) { const d = x < 0 ? 0 : 1, e = d ? 1 : -1; if (Math.abs(x - e * HANDX) > 210 || y < -60) return; s.hold = null; if (p.lock[d] > 0) return; p.pop[d] = .14; const W = this.win(s), b = p.a.filter(b => b.to === e && !b.out && Math.abs(b.u - 1) * this.air(s, b.k) < W).sort((a, c) => c.u - a.u)[0]; if (!b) { p.lock[d] = .28; p.empty++; s.combo = 0; s.ev.push({ k: 'plus', x: e * HANDX, y: HANDY - 60, s: '아직!' }); return; } const q = Math.abs(b.u - 1) * this.air(s, b.k); p.hit++; b.to = -e; b.u = 0; ok(s, e * HANDX, HANDY - 30, q < .07 ? '딱!' : ''); this.more(s, p); this.end(s, p); },
    more(s, p) { const k = p.hit + p.drop; if (p.a.length < p.max && k > p.a.length * 5 - 4) { this.toss(s, p, p.a[0].to, p.a[0].u - .5); s.ev.push({ k: 'plus', x: 0, y: -120, s: '하나 더!' }); } },
    end(s, p) { if (p.hit + p.drop >= p.n) G.done(s, .02 + p.hit / p.n * 1.06 - p.empty * .018); },
    step(s, p, dt) { const W = this.win(s); for (const d of [0, 1]) { p.lock[d] = Math.max(0, p.lock[d] - dt); p.pop[d] = Math.max(0, p.pop[d] - dt); } for (const b of p.a) { const A = this.air(s, b.k); if (b.out) { if ((b.out -= dt) <= 0) { b.out = 0; b.u = -.25; b.to = -b.to; } continue; } b.u += dt / A; if ((b.u - 1) * A > W) { b.out = .7; p.drop++; no(s, b.to * HANDX, 235, '데굴데굴'); this.more(s, p); if (p.hit + p.drop >= p.n) return this.end(s, p); } } if (p.t > 60) G.done(s, p.hit / p.n * .8); } },
  // 장대 끝을 끌어 점선과 같은 기울기로 맞추면 한 걸음 나아간다
  rope: { icon: '🚶', tell: '장대 끝을 위아래로 끌어 점선에 맞춰요!',
    open(s, p) { p.n = 24; p.i = 0; p.oops = 0; p.q = 0; p.a = 0; p.fall = 0; p.in = 0; p.X = 0; p.walk = 0; p.sg = s.rng() < .5 ? -1 : 1; this.next(s, p); },
    next(s, p) { let m; do m = (s.rng() < .8 ? -p.sg : p.sg) * (.3 + s.rng() * .65); while (Math.abs(m - (p.m0 || 0)) < .35); p.sg = Math.sign(m); p.m0 = m; p.ph = p.t; p.in = 0; },
    want: (s, p) => clamp(p.m0 + (s.cfg.v > 1.5 ? Math.sin((p.t - p.ph) * 2.1) * (s.cfg.v - 1.2) * .36 : 0), -1, 1), yOf: (m, side) => 40 + m * 165 * side,
    step(s, p, dt) { const v = s.cfg.v; p.M = this.want(s, p); p.walk = Math.max(0, p.walk - dt); p.X = near(p.X, p.i, dt * 3.2); if (p.fall > 0) { if ((p.fall -= dt) <= 0) { p.a = 0; p.q = 0; this.next(s, p); } return; } const w = s.hold ? clamp((s.hold.y - 40) / 165, -1, 1) * (s.hold.x < 0 ? -1 : 1) : 0; p.q += (w - p.q) * Math.min(1, dt * 14); const e = p.q - p.M; p.fit = Math.abs(e) < .25 - v * .045 + s.up.shoe * .015; if (p.fit) { p.in += dt; p.a = near(p.a, 0, dt * 1.6); } else { p.in = Math.max(0, p.in - dt * 1.5); p.a += clamp(-e, -1, 1) * (.34 + v * .14) * dt * (1 - s.up.shoe * .06) + Math.sign(p.a || -e) * .05 * dt; } if (p.in > .36) { p.i++; p.walk = .4; ok(s, 0, -150, '한 걸음!'); if (p.i >= p.n) return G.done(s, 1.06 - p.oops * .09 - slow(p.t, 31 - v * 3.5, 32)); this.next(s, p); } else if (Math.abs(p.a) > 1) { p.fall = 1.5; p.oops++; s.hold = null; no(s, Math.sign(p.a) * 120, 60, '안전줄이 잡았다!'); } if (p.t > 55) G.done(s, p.i / p.n * .8); } },
  // 꾹 누르면 매달리고, 가장 높을 때 떼면 난다. 손이 만날 때 다시 톡
  trap: { icon: '🎪', tell: '꾹 눌러 그네를 잡아요!',
    open(s, p) { p.n = 8; p.i = 0; p.pt = 0; p.f = 1.9 + s.cfg.v * .16; this.ready(s, p); },
    ready(s, p) { p.st = 'ready'; p.u = 0; p.ph = -Math.PI / 2; p.lag = s.cfg.v > 1.35 ? 1 : 0; p.cp = s.rng() * PI2; p.sw = 0; },
    // 내 그네와 상대 그네의 기울기 -1~1. 1이면 서로 가장 가깝다
    me: p => Math.sin(p.ph), you: p => p.lag ? .5 + .5 * Math.sin(p.ph * .5 + p.cp) : clamp(Math.sin(p.ph) * .5 + .5, 0, 1),
    good(s, p) { return this.me(p) > .7 - s.up.glove * .012 && this.you(p) > .48; }, air: s => .86 - s.cfg.v * .07,
    down(s, p) { if (p.st === 'ready') { p.st = 'swing'; p.u = 0; s.ev.push({ k: 'grab' }); return; } if (p.st === 'fly') { const e = Math.abs(p.u - this.air(s)); s.hold = null; if (e < .25 - s.cfg.v * .038 + s.up.glove * .012) { p.st = 'caught'; p.u = 0; p.pt++; ok(s, 60, -30, e < .07 ? '딱 잡았다!' : '잡았다!'); } else { this.net(s, p, e > 0 && p.u < this.air(s) ? '조금 빨랐어요' : '조금 늦었어요'); } } },
    net(s, p, w) { p.st = 'net'; p.u = 0; no(s, 0, 100, w); },
    up(s, p) { if (p.st !== 'swing') return; if (p.u < .25) { p.st = 'ready'; p.ph = -Math.PI / 2; return; } p.r = this.me(p); if (this.good(s, p)) { p.st = 'fly'; p.u = 0; s.ev.push({ k: 'whoosh' }); } else this.net(s, p, this.me(p) > .7 ? '친구가 아직 멀어요' : '더 높을 때 놓아요'); },
    step(s, p, dt) { p.u += dt; if (p.st === 'swing') { p.ph += p.f * dt * (1.15); } else if (p.st === 'fly') { if (p.u > this.air(s) + .3) this.net(s, p, '톡! 잡아야 해요'); } else if (p.st === 'caught' && p.u > 1 || p.st === 'net' && p.u > 1.35) { if (++p.i >= p.n) return G.done(s, .02 + p.pt / p.n * 1.06); this.ready(s, p); } if (p.t > 62) G.done(s, p.pt / p.n * .7); } },
  // 아래가 다 차야 위로 올라간다. 빠르게 놓으면 탑이 출렁인다
  tower: { icon: '🤸', tell: '친구를 끌어다 빛나는 자리에 살살 올려요!',
    open(s, p) { p.R = 3; p.r = 0; p.oops = 0; this.set(s, p); },
    set(s, p) { const L = [[2, 1], [3, 2], [3, 2, 1]][p.r]; p.slot = []; L.forEach((n, r) => { for (let i = 0; i < n; i++) p.slot.push({ r, x: (i - (n - 1) / 2) * 136, on: 0 }); }); p.top = L.length - 1; p.w = []; p.g = null; p.done = 0; p.jolt = 0; p.c = 0; this.call(s, p); },
    need: p => p.slot.filter(q => !q.on && p.slot.every(o => o.r >= q.r || o.on)),
    call(s, p) { const q = this.need(p)[0]; if (!q) return; const big = q.r === 0, side = s.rng() < .5 ? -1 : 1, two = s.cfg.v > 1.35 && p.top > 0; p.w = [{ big, x: side * 620, hx: side * 455, c: p.c++ }]; if (two) p.w.push({ big: !big, x: -side * 620, hx: -side * 455, c: p.c++ }); p.w.forEach(w => { w.y = FLOOR; }); },
    sway: (s, p, r) => r * (Math.sin(p.t * (1.2 + s.cfg.v * .36)) * (7 + s.cfg.v * 9) + Math.sin(p.t * 13) * p.jolt * 16), spot(s, p, q) { return [q.x + this.sway(s, p, q.r), FLOOR - q.r * ROWH]; },
    down(s, p, x, y) { const w = p.w.find(w => Math.abs(w.x - x) < 90 && y > w.y - 170 && y < w.y + 50); if (!w) return; p.g = w; p.ox = w.x - x; p.oy = w.y - y; p.vx = 0; p.lx = x; p.ly = y; p.sp = 0; s.ev.push({ k: 'grab' }); },
    move(s, p, x, y) { if (!p.g) return; p.g.x = x + p.ox; p.g.y = Math.min(FLOOR, y + p.oy); },
    up(s, p) { const w = p.g; p.g = null; if (!w) return; let b = null, D = 100 - s.cfg.v * 11 + s.up.shoe * 4; for (const q of this.need(p)) { const [X, Y] = this.spot(s, p, q), d = Math.hypot(w.x - X, (w.y - Y) * .6); if (d < D) { D = d; b = q; } } if (!b) { if (Math.abs(w.x - w.hx) > 110) { p.oops += .5; no(s, w.x, w.y - 120, p.slot.some(q => !q.on) ? '빛나는 자리에 올려요' : ''); } return; } if (w.big !== (b.r === 0)) { p.oops++; no(s, w.x, w.y - 120, b.r ? '작은 친구가 위로!' : '튼튼한 친구가 아래로!'); return; } b.on = 1; b.c = w.c; b.big = w.big; b.t = p.t; if (p.sp > 620) { p.jolt = 1; p.oops += .5; s.combo = 0; s.ev.push({ k: 'plus', x: b.x, y: w.y - 130, s: '출렁! 더 살살' }); } else ok(s, w.x, w.y - 110, '사뿐!'); if (p.slot.every(q => q.on)) { p.done = 1.35; p.w = []; s.ev.push({ k: 'boom', x: 0, y: -60, s: '짜잔!' }); } else this.call(s, p); },
    step(s, p, dt) { if (p.g && s.hold) { const d = Math.hypot(s.hold.x - p.lx, s.hold.y - p.ly) / dt; p.lx = s.hold.x; p.ly = s.hold.y; p.sp += (d - p.sp) * Math.min(1, dt * 14); } p.jolt = Math.max(0, p.jolt - dt * .7); for (const w of p.w) if (w !== p.g) { w.x = near(w.x, w.hx, 900 * dt); w.y = near(w.y, FLOOR, 1100 * dt); } if (p.done > 0 && (p.done -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, 1.06 - p.oops * .05 - slow(p.t, 39 - s.cfg.v * 3.5, 38)); this.set(s, p); } if (p.t > 58) G.done(s, (p.r + p.slot.filter(q => q.on).length / p.slot.length) / 3 * .75); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 공연', moreTime: 235, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, POLES, HANDX, HANDY, FLOOR, ROWH, PI2 };
