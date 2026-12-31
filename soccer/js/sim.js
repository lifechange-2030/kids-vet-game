// 축구 선수 게임의 규칙 (공 튕기기, 골키퍼, 패스, 드리블, 프리킥)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { shoe: [60, 120, 200], glove: [60, 120, 200], ball: [60, 120] }, CHEER = '환상의 플레이!';
// care: 이 경기에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 말하는 동료
const ROUNDS = {
  warm: { say: '경기 전에 몸부터 풀자!', e: '👟', name: '몸풀기', look: 0, bg: '#ffe3b0', care: ['juggle', 'pass'], main: 'juggle' }, storm: { say: '상대가 슛을 퍼부어요!', e: '🧤', name: '골문 지키기', look: 4, bg: '#cfe6ff', care: ['save', 'pass'], main: 'save' },
  quick: { say: '빈 친구에게 빨리 이어 주자', e: '💨', name: '빠른 역습', look: 2, bg: '#c9f0f2', care: ['pass', 'dribble', 'kick'], main: 'pass' }, wall: { say: '수비가 겹겹이 막고 있어요', e: '🛡️', name: '철벽 수비', look: 3, bg: '#ffd9e6', care: ['pass', 'dribble', 'kick'], main: 'dribble' },
  free: { say: '프리킥이다! 네가 차 줘', e: '🥅', name: '프리킥', look: 1, bg: '#e5dcff', care: ['dribble', 'kick'], main: 'kick' }, rain: { say: '비가 와도 공을 몰고 가자!', e: '🌧️', name: '비 오는 경기', look: 5, bg: '#b9cdf0', care: ['dribble', 'kick'], main: 'dribble' },
  show: { say: '팬들에게 묘기를 보여 주자', e: '🎉', name: '팬의 날', look: 2, bg: '#ffdcc2', care: ['juggle', 'kick'], main: 'juggle' }, final: { say: '결승전이야! 끝까지 힘내자', e: '🏆', name: '결승전', look: 4, bg: '#ffe58a', care: ['save', 'pass', 'dribble', 'kick'], main: 'kick' }
};
const DAYS = [
  { name: '첫 훈련', time: 105, need: 4, v: 1, list: [['warm', 'juggle'], ['free', 'kick']], hint: '공이 내려올 때 톡톡!' },
  { name: '골키퍼 도전', time: 115, need: 4, v: 1.1, list: [['storm', 'save'], ['wall', 'dribble']], hint: '공이 오는 곳에 장갑을 대요' },
  { name: '패스 연습', time: 125, need: 4, v: 1.2, list: [['quick', 'pass'], ['free', 'dribble', 'kick']], hint: '혼자 있는 친구를 찾아요' },
  { name: '비 오는 날', time: 135, need: 4, v: 1.3, list: [['rain', 'dribble', 'kick'], ['storm', 'save']], hint: '빈틈으로 쏙쏙!' },
  { name: '팬의 날', time: 185, need: 6, v: 1.42, list: [['show', 'juggle'], ['quick', 'pass', 'kick'], ['wall', 'dribble']], hint: '공이 두 개로 늘어요!' },
  { name: '예선 경기', time: 185, need: 6, v: 1.55, list: [['warm', 'juggle', 'pass'], ['storm', 'save'], ['free', 'dribble', 'kick']], hint: '골키퍼가 빨라졌어요' },
  { name: '16강', time: 195, need: 6, v: 1.68, list: [['wall', 'pass', 'dribble'], ['show', 'juggle'], ['storm', 'save', 'pass']], hint: '수비가 좌우로 움직여요' },
  { name: '8강', time: 200, need: 6, v: 1.8, list: [['rain', 'dribble', 'kick'], ['quick', 'pass', 'kick'], ['storm', 'save']], hint: '벽을 돌아가게 휘어 차요' },
  { name: '4강', time: 210, need: 6, v: 1.9, list: [['storm', 'save', 'pass'], ['wall', 'dribble', 'kick'], ['show', 'juggle']], hint: '모두 빨라졌어요' },
  { name: '결승전', time: 260, need: 7, v: 2, list: [['warm', 'juggle', 'pass'], ['storm', 'save'], ['final', 'pass', 'dribble', 'kick']], hint: '우승까지 한 걸음!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const MATES = [[-430, -90], [0, -170], [430, -90], [-400, 170], [0, 60], [400, 170]], GOAL_X = 330, SAVE_R = 100;
const PLAYS = {
  juggle: { icon: '🦶', tell: '공이 땅에 닿기 전에 톡! 튕겨요',
    open(s, p) { p.n = 16; p.hit = 0; p.drop = 0; p.b = [this.ball(s)]; }, ball: s => ({ x: -120 + s.rng() * 240, y: -180, vx: -60 + s.rng() * 120, vy: 0, r: 0 }),
    down(s, p, x, y) { const b = p.b.filter(b => dist(b.x, b.y, x, y) < 118 + s.up.ball * 8).sort((a, c) => dist(a.x, a.y, x, y) - dist(c.x, c.y, x, y))[0]; if (!b) return; if (b.vy < -160) return; b.vy = -(455 + s.cfg.v * 38); b.vx = clamp((b.x - x) * 2 + b.vx * .3, -130, 130); p.hit++; ok(s, b.x, b.y); if (p.hit === 7 && s.cfg.v > 1.4) p.b.push(this.ball(s)); if (p.hit >= p.n) G.done(s, 1.06 - p.drop * .075 - slow(p.t, 36, 50)); },
    step(s, p, dt) { const g = 330 + s.cfg.v * 95; for (const b of p.b) { b.vy += g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vx * dt * .02; if (Math.abs(b.x) > 500) { b.x = Math.sign(b.x) * 500; b.vx *= -.8; } if (b.y < -225 && b.vy < 0) b.vy *= -.2; if (b.y > 275) { p.drop++; no(s, b.x, 230, '떨어졌어요'); Object.assign(b, this.ball(s)); } } if (p.t > 55) G.done(s, p.hit / p.n * .7); } },
  save: { icon: '🧤', tell: '장갑을 움직여 공을 막아요!',
    open(s, p) { p.n = 16; p.i = 0; p.hit = 0; p.x = 0; p.y = 120; p.b = []; p.next = .3; p.T = 2.15 - s.cfg.v * .42; },
    step(s, p, dt) { if (s.hold) { const h = s.hold, d = dist(h.x, h.y, p.x, p.y), m = Math.min(d, 1700 * dt); if (d > 1) { p.x += (h.x - p.x) / d * m; p.y += (h.y - p.y) / d * m; } } if ((p.next -= dt) <= 0 && p.i < p.n) { p.next = p.T * .93; p.i++; const L = p.b[p.b.length - 1]; let tx; do tx = -430 + s.rng() * 860; while (L && Math.abs(tx - L.tx) < 160); p.b.push({ x0: -240 + s.rng() * 480, tx, ty: -10 + s.rng() * 230, u: 0, c: s.cfg.v > 1.35 ? (s.rng() - .5) * 420 : 0, off: 0 }); }
      for (const b of p.b) { if (b.off) { b.off += dt; continue; } b.u += dt / p.T; if (b.u >= 1) { b.off = .01; b.ok = dist(p.x, p.y, b.tx, b.ty) < SAVE_R + s.up.glove * 9; if (b.ok) { p.hit++; ok(s, b.tx, b.ty, p.hit % 4 ? '' : '슈퍼 세이브!'); } else no(s, b.tx, b.ty, '골을 먹었어요'); } } p.b = p.b.filter(b => b.off < .45); if (p.i >= p.n && !p.b.length) G.done(s, p.hit / p.n * 1.08); } },
  pass: { icon: '🙋', tell: '수비가 붙지 않은 친구에게 패스!',
    open(s, p) { p.n = 18; p.i = 0; p.hit = 0; p.c = 4; p.fly = null; p.life = 3.7 - s.cfg.v * .72 + s.up.shoe * .12; this.next(s, p); },
    next(s, p) { const L = shuffle(s.rng, [0, 1, 2, 3, 4, 5].filter(i => i !== p.c)), n = s.cfg.v > 1.5 ? 5 : 4; p.on = L.slice(0, n); p.free = L[0]; p.u = 0; p.side = L.map(() => s.rng() < .5 ? -1 : 1); },
    go(s, p, to, good) { p.fly = { a: p.c, b: to, u: 0, good }; if (good) p.hit++; p.i++; },
    down(s, p, x, y) { if (p.fly || p.i >= p.n) return; const k = p.on.find(i => dist(...MATES[i], x, y) < 120); if (k === undefined) return; const good = k === p.free; good ? ok(s, ...MATES[k]) : no(s, ...MATES[k], '수비에게 막혔어요'); this.go(s, p, k, good); },
    step(s, p, dt) { if (p.fly) { p.fly.u += dt * 3.4; if (p.fly.u < 1) return; if (p.fly.good) p.c = p.fly.b; p.fly = null; if (p.i >= p.n) { p.done = 1; G.done(s, p.hit / p.n * 1.08); return; } this.next(s, p); return; } p.u += dt; if (p.u > p.life) { no(s, ...MATES[p.c], '너무 늦었어요'); this.go(s, p, p.free, false); } } },
  dribble: { icon: '🏃', tell: '손가락으로 몰아 빈틈으로 빠져나가요!',
    open(s, p) { p.n = 14; p.i = 0; p.x = 0; p.oops = 0; p.pass = 0; p.stun = 0; p.rows = []; p.next = .2; p.c = 0; p.run = 0; },
    step(s, p, dt) { const v = s.cfg.v, V = 200 + v * 78; p.stun = Math.max(0, p.stun - dt); p.run += V * dt; if (s.hold) p.x += clamp(s.hold.x - p.x, -(820 + s.up.shoe * 60) * dt, (820 + s.up.shoe * 60) * dt); p.x = clamp(p.x, -500, 500);
      if ((p.next -= dt) <= 0 && p.i < p.n) { p.next = 2 - v * .38; p.i++; p.c = clamp(p.c + (s.rng() < .5 ? -1 : 1) * (170 + s.rng() * 230), -380, 380); if (Math.abs(p.c) > 370) p.c *= .3; p.rows.push({ c: p.c, y: -330, m: s.rng() * 6, w: 128 - v * 7, a: v > 1.6 ? 46 : 0 }); }
      for (const r of p.rows) { r.y += V * dt; r.x = r.c + Math.sin(p.t * 2 + r.m) * r.a; if (!r.done && r.y > 150) { r.done = 1; if (Math.abs(p.x - r.x) < r.w - 34) { p.pass++; ok(s, p.x, 120); } else { p.oops++; p.stun = .6; no(s, p.x, 130, '공을 뺏겼어요'); } } } p.rows = p.rows.filter(r => r.y < 400); if (p.i >= p.n && p.rows.every(r => r.done)) G.done(s, p.pass / p.n * 1.08); } },
  kick: { icon: '🥅', tell: '공에서 골대까지 길을 그려요! 벽과 골키퍼는 피해요',
    open(s, p) { p.n = 6; p.i = 0; p.sum = 0; this.set(s, p); },
    set(s, p) { const v = s.cfg.v; p.path = []; p.st = 'aim'; p.w = (s.rng() < .5 ? -1 : 1) * (40 + s.rng() * 150); p.W = 95 + v * 22; p.m = s.rng() * 6; p.kv = .7 + v * .42; p.star = (s.rng() < .5 ? -1 : 1) * (180 + s.rng() * 80); p.c = 0; p.bx = 0; p.by = 230; },
    gk: p => Math.sin(p.c * p.kv + p.m) * 210,
    down(s, p, x, y) { if (p.st !== 'aim' || dist(x, y, 0, 230) > 120) { s.hold = null; return; } p.path = [[0, 230]]; },
    move(s, p, x, y) { if (p.st !== 'aim' || !p.path.length) return; const L = p.path[p.path.length - 1]; if (dist(x, y, ...L) > 14 && y < 260) p.path.push([x, y]); if (y < -150) this.shoot(s, p); }, up(s, p) { if (p.st === 'aim') { if (p.path.length > 4) this.shoot(s, p); else p.path = []; } },
    shoot(s, p) { let [x, y] = p.path[p.path.length - 1]; const [a, b] = p.path[Math.max(0, p.path.length - 4)], l = dist(a, b, x, y) || 1, dx = (x - a) / l, dy = Math.min(-.35, (y - b) / l); while (y > -165) { x += dx * 14; y += dy * 14; p.path.push([x, y]); } p.st = 'fly'; p.j = 0; s.hold = null; s.ev.push({ k: 'whoosh' }); },
    end(s, p, v, x, y, w) { p.sum += v; p.st = 'rest'; p.rest = .9; p.res = v; v ? ok(s, x, y, w) : no(s, x, y, w); },
    step(s, p, dt) { p.c += dt; if (p.st === 'rest') { if ((p.rest -= dt) <= 0) { if (++p.i >= p.n) { p.rest = 99; G.done(s, p.sum / p.n * 1.12 - slow(p.t, 32, 50)); } else this.set(s, p); } return; } if (p.st !== 'fly') return;
      let m = (900 + s.up.ball * 60) * dt; while (m > 0 && p.j < p.path.length) { const [x, y] = p.path[p.j], d = dist(x, y, p.bx, p.by); if (d > m) { p.bx += (x - p.bx) / d * m; p.by += (y - p.by) / d * m; m = 0; } else { m -= d; p.bx = x; p.by = y; p.j++; } if (Math.abs(p.by - 30) < 22 && Math.abs(p.bx - p.w) < p.W) return this.end(s, p, 0, p.bx, p.by, '벽에 막혔어요'); }
      if (p.by <= -160 || p.j >= p.path.length) { const k = this.gk(p); if (Math.abs(p.bx) > GOAL_X) this.end(s, p, 0, clamp(p.bx, -480, 480), -120, '골대를 벗어났어요'); else if (Math.abs(p.bx - k) < 72) this.end(s, p, 0, p.bx, -120, '골키퍼가 막았어요'); else this.end(s, p, 1, p.bx, -120, Math.abs(p.bx - p.star) < 62 ? '구석에 꽂았다!' : '골!'); } } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '월드컵', moreTime: 240, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, MATES };
