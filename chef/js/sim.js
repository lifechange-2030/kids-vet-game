// 요리사 게임의 규칙 (베기, 볶기, 썰기, 면 뽑기, 끓이기, 담기)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { knife: [60, 120, 200], pan: [60, 120, 200], memo: [60, 120] };
const ROUNDS = {
  pizza: { say: '치즈가 쭉 늘어나는 피자요!', e: '🍕', name: '피자', ing: ['🍅', '🧀', '🍄', '🌽', '🥓'], c: '#ffd98a' }, salad: { say: '아삭아삭 샐러드 주세요', e: '🥗', name: '샐러드', ing: ['🥬', '🍅', '🥒', '🥕', '🥑'], c: '#c9efb0' },
  curry: { say: '따끈한 카레라이스요!', e: '🍛', name: '카레', ing: ['🥕', '🥔', '🧅', '🍖', '🍄'], c: '#ffcf87' }, ramen: { say: '국물이 시원한 라면이요', e: '🍜', name: '라면', ing: ['🥚', '🌶️', '🥬', '🍤', '🍄'], c: '#ffc0a3' },
  pasta: { say: '토마토 파스타 먹고 싶어요', e: '🍝', name: '파스타', ing: ['🍅', '🧄', '🍤', '🧀', '🌿'], c: '#ffb7a8' }, burger: { say: '입이 쩍! 큰 햄버거요', e: '🍔', name: '햄버거', ing: ['🥩', '🧀', '🍅', '🥬', '🧅'], c: '#ffdf9e' },
  stew: { say: '보글보글 찌개 주세요', e: '🍲', name: '찌개', ing: ['🐟', '🌶️', '🥬', '🧅', '🥔'], c: '#ffc49a' }, sushi: { say: '오늘은 초밥이 좋아요!', e: '🍣', name: '초밥', ing: ['🐟', '🍤', '🥒', '🥚', '🍚'], c: '#bfe6ea' }
};
const JUNK = ['🧦', '👟', '🧸', '📱', '🔑'];
const DAYS = [
  { name: '재료 손질', time: 80, need: 3, v: 1, list: [['salad', 'slash', 'plate'], ['pizza', 'slash']], hint: '날아오는 재료를 슥 베어요!' },
  { name: '불 앞의 웍', time: 95, need: 4, v: 1, list: [['curry', 'slash', 'wok'], ['burger', 'wok', 'plate']], hint: '웍을 움직여 재료를 받아요' },
  { name: '탁탁탁 칼질', time: 95, need: 4, v: 1.1, list: [['stew', 'cut', 'wok'], ['sushi', 'cut', 'plate']], hint: '칼이 점선 위에 올 때 톡!' },
  { name: '쭉쭉 면 뽑기', time: 100, need: 4, v: 1.15, list: [['ramen', 'pull', 'cut'], ['pasta', 'pull', 'wok']], hint: '좌우로 번갈아 쭉쭉!' },
  { name: '요리 차례', time: 140, need: 6, v: 1.2, list: [['stew', 'cut', 'soup'], ['salad', 'slash', 'plate'], ['curry', 'soup']], hint: '넣는 차례를 외워요' },
  { name: '점심 손님', time: 150, need: 6, v: 1.3, list: [['burger', 'slash', 'wok'], ['ramen', 'pull', 'soup'], ['pizza', 'plate']], hint: '손님이 세 명이에요' },
  { name: '빠른 손', time: 150, need: 6, v: 1.45, list: [['sushi', 'cut', 'plate'], ['pasta', 'pull', 'wok'], ['salad', 'slash']], hint: '재료가 더 빨라졌어요' },
  { name: '주방장 비법', time: 160, need: 6, v: 1.55, list: [['curry', 'soup', 'wok'], ['burger', 'cut', 'plate'], ['stew', 'soup']], hint: '비법 차례는 네 개!' },
  { name: '요리 대회', time: 185, need: 6, v: 1.7, list: [['ramen', 'pull', 'cut', 'soup'], ['pizza', 'slash', 'plate'], ['sushi', 'wok']], hint: '심사위원이 보고 있어요' },
  { name: '별 셋 잔치', time: 210, need: 7, v: 1.8, list: [['pasta', 'pull', 'wok', 'plate'], ['curry', 'slash', 'soup'], ['salad', 'cut', 'plate']], hint: '최고의 요리를 보여 줘요!' }
];
const PX = -30, ING = i => [-400 + i * 200, 235], TRAY = i => [470, -190 + i * 128], SPOTS = [[0, -128], [118, -40], [74, 100], [-74, 100], [-118, -40], [0, 0]];
function seg(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, u = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return dist(px, py, ax + dx * u, ay + dy * u); }
const PLAYS = {
  slash: { icon: '🔪', tell: '재료만 슥슥 베어요. 물건은 피해요!',
    open(s, p) { p.fly = []; p.n = 8; p.got = 0; p.next = 0; p.trail = []; p.i = 0; },
    move(s, p, x, y) { const h = s.hold, a = h.at || [x, y], R = 74 + s.up.knife * 8; h.at = [x, y]; p.trail.push([x, y, p.t]); if (p.out) return;
      for (const f of p.fly) if (!f.cut && seg(f.x, f.y, ...a, x, y) < (f.junk ? 46 : R)) { f.cut = .01; f.a = Math.atan2(y - a[1], x - a[0]); if (f.junk) { p.bad += .07; s.ev.push({ k: 'no', x: f.x, y: f.y, s: '그건 재료가 아니에요!' }); } else { p.got++; s.ev.push({ k: 'snap', x: f.x, y: f.y, s: p.got % 3 ? '' : '슥삭!' }); } } },
    step(s, p, dt) { const v = .6 + s.cfg.v * .25; p.trail = p.trail.filter(q => p.t - q[2] < .22); if (p.out) { if ((p.out += dt) > .7) G.done(s, 1 - slow(p.t, 18, 40)); return; }
      if ((p.next -= dt) <= 0) { p.next = .95 / v; const x = (s.rng() - .5) * 760, junk = p.i++ > 1 && s.rng() < .22; p.fly.push({ e: junk ? pick(s.rng, JUNK) : pick(s.rng, s.round.ing), junk, x, y: 390, vx: -x * .12 + (s.rng() - .5) * 90, vy: -(610 + s.rng() * 70), r: s.rng() * 6 }); }
      p.fly.forEach(f => { f.vy += 500 * v * dt; f.x += f.vx * v * dt; f.y += f.vy * v * dt; f.r += dt * 1.5; if (f.cut) f.cut += dt; }); p.fly = p.fly.filter(f => f.y < 430 && !(f.cut > .7)); if (p.got >= p.n) p.out = .01; } },
  wok: { icon: '🍳', tell: '웍을 움직여 떨어지는 재료를 받아요',
    open(s, p, v, r) { p.x = 0; p.tot = 0; p.n = 10; p.got = 0; p.hot = 0; p.it = [0, 1].map(i => ({ e: s.round.ing[i], x: 0, wait: .3 + i * 1.1 })); },
    move(s, p, x) { p.x = clamp(x, -430, 430); },
    step(s, p, dt) { const T = 2.5 / (.72 + s.cfg.v * .28), W = 128 + s.up.pan * 16; if (p.out) { if ((p.out += dt) > .6) G.done(s, p.got / p.n * 1.1); return; } p.hot = Math.max(0, p.hot - dt);
      p.it.forEach((o, i) => { if (o.wait > 0) { if ((o.wait -= dt) <= 0) { if (p.tot + p.it.filter(q => q.u >= 0).length >= p.n) { o.wait = 99; return; } o.x0 = p.x; o.x1 = clamp(p.x + (s.rng() < .5 ? -1 : 1) * (130 + s.rng() * 260), -400, 400); if (Math.abs(o.x1 - p.x) < 90) o.x1 = p.x > 0 ? p.x - 240 : p.x + 240; o.u = 0; o.e = s.round.ing[(p.tot + i * 2) % 5]; s.ev.push({ k: 'tick', up: 1 }); } else o.x = p.x; return; }
        if (!(o.u >= 0)) return; o.u += dt / T; o.x = o.x0 + (o.x1 - o.x0) * o.u; o.y = 185 - 4 * 390 * o.u * (1 - o.u); if (o.u >= 1) { p.tot++; o.u = -1; o.wait = .25; if (Math.abs(o.x - p.x) < W) { p.got++; p.hot = .5; s.ev.push({ k: 'snap', x: o.x, y: 170, s: '착!' }); } else s.ev.push({ k: 'no', x: o.x, y: 230, s: '앗, 떨어졌어요' }); } }); if (p.tot >= p.n) p.out = .01; } },
  cut: { icon: '🥕', tell: '칼이 점선 위에 오면 톡 눌러요',
    open(s, p, v, r) { p.food = pick(r, ['carrot', 'cucumber', 'radish']); p.m = v > 1.4 ? 6 : 5; p.L = Array.from({ length: p.m }, (_, i) => ({ x: -350 + 700 * (i + 1) / (p.m + 1), cut: null })); p.kx = -430; p.d = 1; p.chop = 0; p.e = 0; },
    down(s, p) { if (p.out || p.chop > .08) return; p.chop = .22; const l = p.L.filter(l => l.cut === null).sort((a, b) => Math.abs(a.x - p.kx) - Math.abs(b.x - p.kx))[0], d = l ? Math.abs(l.x - p.kx) : 999; if (d > 48 + s.up.knife * 5) { p.bad += .05; s.ev.push({ k: 'no', x: p.kx, y: -120, s: '점선 위에서 탁!' }); return; } l.cut = p.kx; p.e += Math.max(0, d - 10); s.ev.push({ k: 'snap', x: p.kx, y: 10, s: d < 14 ? '딱 맞아요!' : '탁!' }); if (p.L.every(l => l.cut !== null)) p.out = .01; },
    step(s, p, dt) { p.chop = Math.max(0, p.chop - dt); if (p.out) { if ((p.out += dt) > .7) G.done(s, 1 - p.e / p.m / 90 - slow(p.t, 18, 40)); return; } if (p.chop) return; p.kx += p.d * (150 + s.cfg.v * 45) * dt; if (Math.abs(p.kx) > 430) { p.kx = clamp(p.kx, -430, 430); p.d *= -1; } } },
  pull: { icon: '🍜', tell: '화살표 쪽으로 번갈아 쭉쭉 당겨요',
    open(s, p) { p.n = 6; p.cnt = 0; p.dir = 1; p.u = 0; p.boom = 0; }, down(s, p, x) { p.x0 = x; },
    move(s, p, x) { if (p.out || !s.hold) return; if (p.x0 === undefined || (x - p.x0) * p.dir < 0) p.x0 = x; p.u = clamp((x - p.x0) * p.dir / 330, 0, 1); if (p.u >= 1) { p.cnt++; p.dir *= -1; p.x0 = x; p.u = 0; p.boom = .35; s.ev.push({ k: 'snap', x: p.dir * -200, y: -60, s: `${2 ** p.cnt}가닥!` }); if (p.cnt >= p.n) p.out = .01; } },
    up(s, p) { p.u = 0; p.x0 = undefined; }, step(s, p, dt) { p.boom = Math.max(0, p.boom - dt); if (p.out && (p.out += dt) > .9) G.done(s, 1 - slow(p.t, 13, 28)); } },
  soup: { icon: '🍲', tell: '',
    open(s, p, v, r) { const n = v >= 1.5 ? 4 : 3; p.want = shuffle(r, [0, 1, 2, 3, 4]).slice(0, n); p.shelf = shuffle(r, [0, 1, 2, 3, 4]); p.at = 0; p.show = 1.2 + n * .7 + s.up.memo * .8; p.drop = []; },
    down(s, p, x, y) { if (p.show > 0 || p.out) return; const i = p.shelf.findIndex((_, i) => dist(x, y, ...ING(i)) < 92); if (i < 0 || p.want.slice(0, p.at).includes(p.shelf[i])) return; if (p.shelf[i] === p.want[p.at]) { p.at++; p.drop.push({ e: p.shelf[i], x: ING(i)[0], t: 0 }); s.ev.push({ k: 'snap', x: 0, y: 10, s: '퐁당!' }); if (p.at >= p.want.length) p.out = .01; } else { p.bad += .1; p.show = 1.6; s.ev.push({ k: 'no', x: 0, y: -20, s: '차례를 다시 볼까요?' }); } },
    step(s, p, dt) { p.show = Math.max(0, p.show - dt); p.drop.forEach(d => d.t += dt); if (p.out && (p.out += dt) > 1) G.done(s, 1 - slow(p.t, 15, 34)); } },
  plate: { icon: '🍽️', tell: '사진과 같은 자리에 담아요',
    open(s, p, v, r) { const n = v > 1.4 ? 5 : 4, sp = shuffle(r, SPOTS).slice(0, n), e = shuffle(r, s.round.ing); p.pc = sp.map((q, i) => ({ e: e[i], tx: PX + q[0], ty: 20 + q[1], x: TRAY(i)[0], y: TRAY(i)[1] - (n > 4 ? 25 : 0), on: false })); p.pc.forEach(c => { c.hx = c.x; c.hy = c.y; }); p.e = 0; },
    down(s, p, x, y) { const c = p.pc.filter(c => !c.on && dist(c.x, c.y, x, y) < 78).sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y))[0]; if (c && !p.out) { s.hold.c = c; s.ev.push({ k: 'grab' }); } }, move(s, p, x, y) { const c = s.hold.c; if (c) { c.x = x; c.y = y; } },
    up(s, p, h) { const c = h.c; if (!c) return; const d = dist(c.x, c.y, c.tx, c.ty); if (d < 72) { c.on = true; p.e += Math.max(0, d - 26); c.x = c.tx + (c.x - c.tx) * .3; c.y = c.ty + (c.y - c.ty) * .3; s.ev.push({ k: 'snap', x: c.x, y: c.y, s: '예뻐요!' }); if (p.pc.every(c => c.on)) p.out = .01; } else { if (dist(c.x, c.y, PX, 20) < 260) { p.bad += .05; s.ev.push({ k: 'no', x: PX, y: -200, s: '사진을 다시 봐요' }); } c.x = c.hx; c.y = c.hy; } },
    step(s, p, dt) { if (p.out && (p.out += dt) > .9) G.done(s, 1 - p.e / p.pc.length / 100 - slow(p.t, 18, 40)); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '소문난 맛집', moreTime: 165 });
if (typeof module !== 'undefined') module.exports = { G, ING, TRAY, SPOTS, PX };
