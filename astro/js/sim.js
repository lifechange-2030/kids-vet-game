// 천체물리학자 게임의 규칙 (별자리, 망원경, 탐사선, 블랙홀, 별빛 무늬)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { lens: [60, 120, 200], ship: [60, 120, 200], hole: [60, 120] };
const ROUNDS = {
  dipper: { say: '북두칠성을 찾아 주세요', name: '북두칠성' }, moon: { say: '달에 무엇이 있을까요?', name: '달' }, mars: { say: '화성에 물이 있을까요?', name: '화성' }, saturn: { say: '토성의 고리가 궁금해요', name: '토성' },
  comet: { say: '꼬리 달린 별이 와요!', name: '혜성' }, jupiter: { say: '목성의 큰 점은 뭐죠?', name: '목성' }, galaxy: { say: '은하수 너머가 궁금해요', name: '은하' }, hole: { say: '빛도 못 나오는 곳이래요', name: '블랙홀' }
};
const PLANETS = ['수성', '금성', '지구', '화성', '목성', '토성', '천왕성', '해왕성'];
// 별자리: 별 자리와 이을 선 (모양을 알아볼 수 있게 단순하게 줄임)
const SHAPES = [
  { name: '북두칠성', p: [[-400, -60], [-250, -120], [-120, -70], [20, -20], [60, 120], [260, 130], [290, -30]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  { name: '카시오페이아', p: [[-330, -80], [-170, 110], [0, -40], [170, 130], [330, -60]], e: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { name: '백조자리', p: [[0, -190], [0, -40], [0, 100], [0, 240], [-230, 20], [-120, -20], [120, -20], [240, 40]], e: [[0, 1], [1, 2], [2, 3], [4, 5], [5, 1], [1, 6], [6, 7]] },
  { name: '오리온자리', p: [[-150, -170], [150, -150], [-70, 20], [0, 5], [70, -10], [-140, 210], [160, 220]], e: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]] },
  { name: '사자자리', p: [[-330, 100], [-210, -30], [130, -60], [210, -180], [300, -190], [190, 60], [-190, 90]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [6, 0], [6, 1]] }
];
// 별빛 무늬: 검은 줄 자리(0~1). 실제 선 자리를 단순하게 줄였다
const LIGHTS = [['수소', [.12, .22, .32, .86]], ['헬륨', [.2, .33, .67, .9]], ['나트륨', [.62, .66]], ['칼슘', [.05, .1, .2, .74]], ['철', [.12, .3, .42, .48, .52]], ['산소', [.38, .74, .94]], ['마그네슘', [.18, .4, .44]], ['네온', [.7, .76, .82, .9]]];
const DAYS = [
  { name: '별 이어 그리기', time: 80, need: 3, v: 1, see: 2.2, list: [['dipper', 'link', 'scope'], ['moon', 'link']], hint: '별과 별을 손가락으로 이어요' },
  { name: '탐사선 발사', time: 100, need: 4, v: 1.05, see: 2.2, list: [['mars', 'shot', 'scope'], ['saturn', 'shot']], hint: '뒤로 당겼다가 놓으면 슝!' },
  { name: '꼬마 블랙홀', time: 110, need: 4, v: 1.1, see: 2.2, list: [['hole', 'hole'], ['comet', 'link', 'shot']], hint: '작은 것부터 꿀꺽!' },
  { name: '별빛의 비밀', time: 120, need: 5, v: 1.15, see: 2, list: [['jupiter', 'spec', 'scope'], ['galaxy', 'spec', 'hole']], hint: '똑같은 무지개 무늬를 찾아요' },
  { name: '바쁜 연구소', time: 170, need: 6, v: 1.2, see: 1.8, list: [['moon', 'shot', 'link'], ['saturn', 'scope', 'spec'], ['hole', 'hole']], hint: '연구가 세 가지!' },
  { name: '행성 사이로', time: 170, need: 6, v: 1.3, see: 1.6, list: [['mars', 'shot', 'scope'], ['comet', 'shot', 'link'], ['jupiter', 'spec']], hint: '행성이 탐사선을 끌어당겨요' },
  { name: '커지는 블랙홀', time: 180, need: 6, v: 1.4, see: 1.5, list: [['hole', 'hole', 'spec'], ['dipper', 'link', 'scope'], ['galaxy', 'hole']], hint: '큰 별은 나중에 먹어요' },
  { name: '먼 우주', time: 185, need: 6, v: 1.5, see: 1.3, list: [['saturn', 'shot', 'spec'], ['comet', 'scope', 'link'], ['mars', 'shot']], hint: '멀리까지 날려 보내요' },
  { name: '우주 탐험대', time: 200, need: 7, v: 1.6, see: 1.2, list: [['jupiter', 'scope', 'hole'], ['moon', 'shot', 'link'], ['galaxy', 'spec', 'shot']], hint: '모든 도구를 써요' },
  { name: '대발견의 밤', time: 220, need: 7, v: 1.7, see: 1.1, list: [['dipper', 'link', 'shot'], ['comet', 'spec', 'scope'], ['hole', 'hole', 'shot']], hint: '세상을 놀라게 해요!' }
];
const PAD = [-430, 110];
function fly(p, vx, vy, max) { // 중력을 받으며 날아간 길. hit: 별에 닿음
  let [x, y] = PAD, t = 0; const path = [], d = 1 / 60;
  while (t < max) { for (const q of p.rocks) { const a = q.x - x, b = q.y - y, h = Math.hypot(a, b); if (h < q.r + 14) return { path, crash: q, x, y }; const f = q.r * q.r * 900 / (h * h * h) * d; vx += a * f; vy += b * f; } x += vx * d; y += vy * d; t += d; path.push([x, y]); if (dist(x, y, p.gx, p.gy) < p.gr) return { path, hit: true, x, y }; if (Math.abs(x) > 660 || Math.abs(y) > 420) return { path, x, y }; }
  return { path, x, y };
}
const SPEED = 2.7, aimOf = (x, y) => { const dx = PAD[0] - x, dy = PAD[1] - y, d = Math.hypot(dx, dy) || 1, m = Math.min(190, d); return m < 45 ? null : [dx / d * m * SPEED, dy / d * m * SPEED]; };
const PLAYS = {
  link: { icon: '✨', tell: '큰 별을 손가락으로 이어요',
    open(s, p, v, r) { const f = r() < .5 ? -1 : 1; p.shape = pick(r, SHAPES.slice(0, Math.min(5, 2 + Math.floor(s.n / 2)))); if (s.n === 1) p.shape = SHAPES[s.served]; p.pts = p.shape.p.map(([x, y]) => [x, y]); p.made = p.shape.e.map(() => false); p.cur = -1; p.dim = Array.from({ length: 26 }, () => [(r() - .5) * 1120, (r() - .5) * 560 + 20, 2 + r() * 4]); },
    find(p, x, y) { return p.pts.findIndex(q => dist(q[0], q[1], x, y) < 52); },
    down(s, p, x, y) { p.cur = this.find(p, x, y); if (p.cur >= 0) s.ev.push({ k: 'tick' }); },
    move(s, p, x, y) { const i = this.find(p, x, y); if (i < 0 || i === p.cur) return; if (p.cur < 0) { p.cur = i; return; } const e = p.shape.e.findIndex(q => q[0] === p.cur && q[1] === i || q[1] === p.cur && q[0] === i); if (e < 0) return; if (!p.made[e]) { p.made[e] = true; s.ev.push({ k: 'snap', x: p.pts[i][0], y: p.pts[i][1] }); } p.cur = i; },
    up(s, p) { p.cur = -1; }, step(s, p, dt) { if (p.made.every(Boolean) && (p.out = (p.out || 0) + dt) > 1) { G.done(s, 1 - slow(p.t, 7 + p.made.length * 2, 34)); } } },
  scope: { icon: '🔭', tell: '망원경을 움직여 찾아요',
    open(s, p, v, r) { p.r = 105 + s.up.lens * 16; p.x = 0; p.y = 200; const spots = shuffle(r, [[-440, -120], [-170, -150], [110, -130], [400, -140], [-460, 120], [-200, 130], [130, 140], [430, 120]]); p.obj = spots.map(([x, y], i) => ({ i, x: x + (r() - .5) * 90, y: y + (r() - .5) * 70 })); p.want = shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 3); p.at = 0; p.fill = 0; },
    move(s, p, x, y) { p.x = x; p.y = y; }, step(s, p, dt) { const o = p.obj[p.want[p.at]]; p.fill = s.hold && dist(p.x, p.y, o.x, o.y) < p.r * .55 ? p.fill + dt / .6 : 0; if (p.fill >= 1) { p.fill = 0; o.got = 1; s.ev.push({ k: 'ok', x: o.x, y: o.y - 60, s: PLANETS[o.i] + ' 발견!' }); if (++p.at >= 3) { p.at = 2; G.done(s, 1 - slow(p.t, 15, 42)); } } } },
  shot: { icon: '🚀', tell: '당겼다가 놓아 별까지 날려요',
    open(s, p, v, r) { const n = s.n < 5 ? 1 : s.n < 9 ? 2 : 3; let best = null;
      for (let k = 0; k < 40; k++) { const q = { gx: 430, gy: (r() - .5) * 380 + 10, gr: 58 + s.up.ship * 9, rocks: Array.from({ length: n }, (_, i) => ({ x: -150 + (i + r() * .8) * 460 / n, y: (r() - .5) * 340 + 20, r: 38 + r() * 26, i: Math.floor(r() * 8) })) }; if (q.rocks.some((a, i) => q.rocks.some((b, j) => j > i && dist(a.x, a.y, b.x, b.y) < a.r + b.r + 60))) continue;
        for (const m of [190, 150]) { const ok = []; for (let a = -78; a <= 78; a += 3) { const A = a * Math.PI / 180; ok.push(!!fly(q, Math.cos(A) * m * SPEED, Math.sin(A) * m * SPEED, 6).hit); } for (let i = 1; i < ok.length - 1; i++) { const w = ok[i - 1] + ok[i] + ok[i + 1]; if (w === 3 || (!best && ok[i])) { const A = (-78 + i * 3) * Math.PI / 180, c = { ...q, w, sol: [PAD[0] - Math.cos(A) * m, PAD[1] - Math.sin(A) * m] }; if (!best || w > best.w) best = c; } } } if (best && best.w === 3) break; }
      Object.assign(p, best); p.miss = 0; p.ship = null; },
    move(s, p, x, y) { if (!p.ship) p.aim = [x, y]; },
    up(s, p) { if (p.ship || !p.aim) return; const v = aimOf(...p.aim); if (v) { p.ship = { ...fly(p, v[0], v[1], 7), i: 0 }; s.ev.push({ k: 'whoosh' }); } p.aim = null; },
    step(s, p, dt) { const q = p.ship; if (!q) return; q.i += 72 * dt; if (q.i < q.path.length) return; if (q.hit) { if (!q.won) { q.won = 1; s.ev.push({ k: 'boom', x: p.gx, y: p.gy, s: '도착!' }); } if ((q.o = (q.o || 0) + dt) > .8) G.done(s, 1 - p.miss * .13 - slow(p.t, 24, 60)); } else { p.miss++; s.ev.push({ k: 'no', x: clamp(q.x, -450, 450), y: clamp(q.y, -200, 230), s: q.crash ? '쿵! 다시!' : '너무 멀리 갔어요' }); p.ship = null; } } },
  hole: { icon: '🕳️', tell: '작은 것부터 삼켜 커져요',
    open(s, p, v, r) { p.x = 0; p.y = 30; p.r = 40 + s.up.hole * 7; p.stun = 0; p.n = 13; p.obj = Array.from({ length: p.n }, (_, i) => { const a = i * 2.4 + r(), d = 210 + r() * 90; return { x: Math.cos(a) * d * 1.75, y: Math.sin(a) * d * .8 + 20, r: 20 + i * 4.6, a: r() * TAU_, i }; }); },
    step(s, p, dt) { const h = s.hold, V = 26 + s.cfg.v * 26; p.stun = Math.max(0, p.stun - dt); if (h && !p.stun) { const d = dist(h.x, h.y, p.x, p.y), m = Math.min(d, 640 * dt); if (d > 1) { p.x += (h.x - p.x) / d * m; p.y += (h.y - p.y) / d * m; } } p.x = clamp(p.x, -560, 560); p.y = clamp(p.y, -235, 300);
      p.obj = p.obj.filter(o => { const d = dist(o.x, o.y, p.x, p.y) || 1, can = o.r < p.r * .96; o.a += (s.rng() - .5) * 3 * dt; o.x += Math.cos(o.a) * V * dt; o.y += Math.sin(o.a) * V * dt; if (Math.abs(o.x) > 540) { o.x = Math.sign(o.x) * 540; o.a = Math.PI - o.a; } if (o.y > 275 || o.y < -215) { o.y = clamp(o.y, -215, 275); o.a = -o.a; }
        if (can && d < p.r + 70) { o.x += (p.x - o.x) / d * 150 * dt; o.y += (p.y - o.y) / d * 150 * dt; } if (d > (can ? p.r * .8 : p.r * .7 + o.r * .7)) return true; if (can) { p.r += 5; s.ev.push({ k: 'eat', x: o.x, y: o.y, r: o.r }); return false; } if (!p.stun) { p.stun = .5; p.bad += .015; p.x -= (o.x - p.x) / d * 60; p.y -= (o.y - p.y) / d * 60; s.ev.push({ k: 'no', x: p.x, y: p.y - 60, s: '아직 너무 커요' }); } return true; });
      if (!p.obj.length) G.done(s, 1 - slow(p.t, 22, 40)); } },
  spec: { icon: '🌈', tell: '별빛과 똑같은 무늬를 골라요',
    open(s, p, v, r) { p.n = 4; p.i = 0; p.gap = 0; this.ask(s, p); }, ask(s, p) { p.q = Math.floor(s.rng() * LIGHTS.length); while (p.q === p.old) p.q = Math.floor(s.rng() * LIGHTS.length); p.old = p.q; p.opt = shuffle(s.rng, [p.q, ...shuffle(s.rng, LIGHTS.map((_, i) => i).filter(i => i !== p.q)).slice(0, s.n < 6 ? 2 : 3)]); p.no = []; },
    down(s, p, x, y) { if (p.gap > 0) return; const i = p.opt.findIndex((_, i) => { const [a, b] = SPOT(i, p.opt.length); return Math.abs(x - a) < 235 && Math.abs(y - b) < 62; }); if (i < 0 || p.no.includes(i)) return; if (p.opt[i] === p.q) { p.gap = .9; p.win = i; s.ev.push({ k: 'ok', x: 0, y: -90, s: LIGHTS[p.q][0] + ' 발견!' }); } else { p.bad += .1; p.no.push(i); s.ev.push({ k: 'no', x: 0, y: -90, s: '줄 자리가 달라요' }); } },
    step(s, p, dt) { if (p.gap > 0 && (p.gap -= dt) <= 0) { if (++p.i >= p.n) G.done(s, 1 - slow(p.t, 26, 50)); else this.ask(s, p); } } }
};
const TAU_ = Math.PI * 2, SPOT = (i, n) => [n > 3 || i < 2 ? (i % 2 ? 260 : -260) : 0, i < 2 ? 60 : 215];
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 우주', moreTime: 190 });
if (typeof module !== 'undefined') module.exports = { G, SHAPES, LIGHTS, SPOT, PAD, fly };
