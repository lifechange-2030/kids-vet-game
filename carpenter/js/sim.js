// 목수 게임의 규칙 (자로 재기, 톱질, 대패질, 못 박기, 짜맞추기, 집 쌓기)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { saw: [60, 120, 200], ruler: [60, 120, 200], hammer: [60, 120] };
// care: 이 부탁에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 손님
const ROUNDS = {
  dog: { say: '강아지 집을 지어 주세요!', e: '🐶', name: '강아지 집', look: 0, bg: '#ffe3b0', care: ['saw', 'nail', 'stack'], main: 'nail' }, chair: { say: '의자 다리가 부러졌어요', e: '🪑', name: '새 의자 다리', look: 1, bg: '#cfe6ff', care: ['measure', 'saw', 'fit'], main: 'saw' },
  bird: { say: '마당에 새집을 달고 싶어요', e: '🐦', name: '작은 새집', look: 2, bg: '#d3f0cf', care: ['saw', 'nail'], main: 'nail' }, tree: { say: '나무 위 오두막이 꿈이에요!', e: '🌳', name: '나무 위 오두막', look: 4, bg: '#c5ecd0', care: ['measure', 'nail', 'stack'], main: 'stack' },
  shelf: { say: '책이 넘쳐요! 책장이 필요해요', e: '📚', name: '큰 책장', look: 3, bg: '#e5dcff', care: ['measure', 'plane', 'nail'], main: 'measure' }, table: { say: '식탁이 거칠거칠해요', e: '🍽️', name: '매끈한 식탁', look: 5, bg: '#ffd9e6', care: ['plane'], main: 'plane' },
  toy: { say: '나무 블록 장난감을 갖고 싶어요', e: '🧩', name: '나무 블록', look: 0, bg: '#ffdcc2', care: ['saw', 'plane', 'fit'], main: 'fit' }, hanok: { say: '한옥 기둥과 지붕을 올려 주게', e: '🏡', name: '멋진 한옥', look: 3, old: 1, bg: '#e6e0cf', care: ['plane', 'fit', 'stack'], main: 'stack' }
};
const DAYS = [
  { name: '첫 망치질', time: 105, need: 4, v: 1, list: [['bird', 'nail'], ['dog', 'saw', 'nail']], hint: '고양이 발이 오면 멈춰요!' },
  { name: '길이를 재요', time: 115, need: 4, v: 1.1, list: [['chair', 'measure', 'saw'], ['table', 'plane']], hint: '눈금을 잘 봐요' },
  { name: '딱 맞아요', time: 140, need: 4, v: 1.2, list: [['toy', 'plane', 'fit'], ['bird', 'saw', 'nail']], hint: '홈과 같은 모양을 아래로!' },
  { name: '오두막 짓기', time: 120, need: 4, v: 1.3, list: [['tree', 'nail', 'stack'], ['shelf', 'measure']], hint: '딱 맞춰 떨어뜨려요' },
  { name: '바쁜 목공소', time: 170, need: 6, v: 1.42, list: [['chair', 'saw', 'fit'], ['dog', 'nail', 'stack'], ['table', 'plane']], hint: '주문이 밀렸어요' },
  { name: '결을 따라', time: 185, need: 6, v: 1.62, list: [['shelf', 'measure', 'plane', 'nail'], ['toy', 'saw', 'fit'], ['tree', 'stack']], hint: '나뭇결이 자꾸 바뀌어요!' },
  { name: '더 빠르게', time: 175, need: 6, v: 1.78, list: [['dog', 'saw', 'nail'], ['hanok', 'fit', 'stack'], ['chair', 'measure', 'saw']], hint: '모두 빨라졌어요' },
  { name: '한옥 짓기', time: 180, need: 6, v: 1.92, list: [['hanok', 'plane', 'fit', 'stack'], ['bird', 'nail'], ['shelf', 'measure', 'nail']], hint: '나무끼리 꽉 끼워요' },
  { name: '장난꾸러기 고양이', time: 180, need: 6, v: 2.04, list: [['bird', 'saw', 'nail'], ['toy', 'plane', 'fit'], ['tree', 'nail', 'stack']], hint: '고양이가 자꾸 와요' },
  { name: '최고의 목수', time: 225, need: 7, v: 2.15, list: [['chair', 'measure', 'saw', 'fit'], ['dog', 'nail', 'stack'], ['hanok', 'plane', 'fit', 'stack']], hint: '멋진 집을 완성해요!' }
];
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % (x.length || 1)]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: '뚝딱뚝딱!' }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
const NAILS = Array.from({ length: 12 }, (_, i) => [-390 + (i % 4) * 260, -105 + Math.floor(i / 4) * 145]), ROW = i => -165 + i * 98, TOP = -185, BOT = 235, W0 = 430, LAYERS = 12;
const PLAYS = {
  measure: { icon: '📏', tell: '꾹 눌러 줄자를 뽑고, 부탁한 길이에서 떼요',
    open(s, p) { p.i = 0; p.sum = 0; this.set(s, p); }, set(s, p) { let g; do g = 22 + Math.floor(s.rng() * 70); while (Math.abs(g - (p.goal || 0)) < 12); p.goal = g; p.len = 0; p.st = 'pull'; p.c = 0; },
    end(s, p) { const e = Math.abs(p.len - p.goal), z = s.up.ruler * .4; p.q = e < 2.3 + z ? 1 : e < 5.5 + z ? .62 : .15; p.sum += p.q; p.st = 'show'; p.c = 0; s.hold = null; const x = -500 + p.len * 10; p.q === 1 ? ok(s, x, -60, '딱 맞아요!') : p.q > .5 ? ok(s, x, -60, '거의 맞아요') : no(s, x, -60, p.len > p.goal ? '너무 길어요' : '너무 짧아요'); },
    up(s, p) { if (p.st === 'pull' && p.len > 6) this.end(s, p); },
    step(s, p, dt) { p.c += dt; if (p.st === 'pull') { if (s.hold) { p.len += dt * (17 + s.cfg.v * 9); if (p.len >= 100) { p.len = 100; this.end(s, p); } } else if (p.len > 6 || p.c > 9) this.end(s, p); else p.len = 0; return; } if (p.c > 1) { if (++p.i >= 5) { p.i = 4; p.c = -9; G.done(s, p.sum / 5 * 1.04); } else this.set(s, p); } } },
  saw: { icon: '📐', tell: '쓱싹쓱싹! 톱이 선을 따라가게 문질러요',
    open(s, p) { p.i = 0; p.sum = 0; this.set(s, p); }, set(s, p) { p.cy = TOP; p.m = s.rng() * 6; p.A = p.i ? 40 + s.cfg.v * 24 : 36; p.cx = this.at(p, TOP); p.mid = p.cx; p.lx = null; p.err = 0; p.pt = [[p.cx, TOP]]; p.gap = 0; }, at: (p, y) => Math.sin(y * .0095 + p.m) * p.A,
    move(s, p, x) { if (p.gap) return; if (p.lx !== null) { const d = Math.min(80, Math.abs(x - p.lx)); p.go = .12; const dy = d * (.13 + s.up.saw * .012); p.cy += dy; if (Math.abs(p.cx - this.at(p, p.cy)) > 40) { p.err += dy; if (!p.out) { p.out = 1; no(s, p.cx, p.cy, '선에서 벗어났어요'); } } else p.out = 0; if (p.cy - p.pt[p.pt.length - 1][1] > 7) p.pt.push([p.cx, p.cy]); if (p.cy >= BOT) { const q = clamp(1.04 - p.err / (BOT - TOP) * 1.5, .15, 1); p.sum += q; p.gap = .01; s.hold = null; ok(s, 0, 0, q > .85 ? '깔끔해요!' : '잘렸어요'); } } p.lx = x; }, up(s, p) { p.lx = null; },
    step(s, p, dt) { if (p.gap) { if ((p.gap += dt) > .9) { if (++p.i >= 3) { p.i = 2; p.gap = .9; G.done(s, p.sum / 3 - slow(p.t, 27, 32)); } else this.set(s, p); } return; } p.go = Math.max(0, (p.go || 0) - dt); if (s.hold) { p.mid += (clamp(s.hold.x, -330, 330) - p.mid) * Math.min(1, dt * 4.2); p.cx += (p.mid - p.cx) * Math.min(1, dt * 7); if (p.go && s.rng() < dt * 12) s.ev.push({ k: 'dab', x: p.cx, y: p.cy }); } else p.lx = null; if (p.t > 48) G.done(s, (p.i + (p.cy - TOP) / (BOT - TOP)) / 3 * .5); } },
  plane: { icon: '✨', tell: '화살표 방향으로 끝까지 한 번에 쭉!',
    open(s, p, v, r) { p.b = Array.from({ length: 5 }, (_, i) => ({ y: ROW(i), d: r() < .5 ? -1 : 1, hp: 2, curl: 0 })); p.on = null; p.oops = 0; },
    down(s, p, x, y) { const b = p.b.find(b => b.hp && Math.abs(b.y - y) < 60); if (!b) return; if (x * b.d > -240) { if (x * b.d > 240) { p.oops++; no(s, x, y, '결 반대쪽이에요'); } s.hold = null; return; } p.on = b; p.x = x; },
    move(s, p, x, y) { const b = p.on; if (!b) return; if (Math.abs(y - b.y) > 90 || (x - p.x) * b.d < -45) { p.on = null; s.hold = null; p.oops++; no(s, x, y, '끝까지 한 번에!'); return; } if ((x - p.x) * b.d > 0) p.x = x; if (x * b.d > 360) { p.on = null; s.hold = null; b.hp--; b.curl = .6; b.cd = b.d; ok(s, 0, b.y); if (s.cfg.v > 1.4 && s.rng() < .6) b.d = -b.d; } },
    up(s, p) { if (p.on && Math.abs(p.x + p.on.d * 420) > 150) { p.oops++; no(s, p.x, p.on.y, '끝까지 쭉!'); } p.on = null; },
    step(s, p, dt) { for (const b of p.b) b.curl = Math.max(0, b.curl - dt); if (p.on && s.rng() < dt * 10) s.ev.push({ k: 'dab', x: p.x, y: p.on.y }); const l = p.b.reduce((a, b) => a + b.hp, 0); if (!l) G.done(s, 1.05 - p.oops * .06 - slow(p.t, 28 - s.cfg.v * 3 + s.up.saw, 28)); else if (p.t > 46) G.done(s, (1 - l / 10) * .55); } },
  nail: { icon: '🔨', tell: '못을 세 번씩 뚝딱! 고양이 발은 치면 안 돼요',
    open(s, p) { p.n = 12; p.i = 0; p.up = []; p.next = .2; p.hit = 0; p.oops = 0; p.stun = 0; p.sw = 0; p.life = 6.4 - s.cfg.v * 1.2 + s.up.hammer * .25; },
    down(s, p, x, y) { if (p.stun) return; p.sw = .14; p.hx = x; p.hy = y; const c = p.up.filter(c => !c.off && dist(c.x, c.y, x, y) < 92).sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y))[0]; if (!c) return; if (c.paw > 0 && c.paw < 1.05) { p.oops++; p.stun = .7; no(s, c.x, c.y, '야옹! 발 조심'); return; } if (--c.hp <= 0) { c.off = .01; c.got = 1; p.hit++; ok(s, c.x, c.y, s.combo > 1 ? '' : '뚝딱!'); } else s.ev.push({ k: 'plus', x: c.x, y: c.y }); },
    step(s, p, dt) { p.stun = Math.max(0, p.stun - dt); p.sw = Math.max(0, p.sw - dt); if ((p.next -= dt) <= 0 && p.i < p.n) { p.next = 2.5 - s.cfg.v * .5; const f = NAILS.filter(([x, y]) => !p.up.some(c => c.x === x && c.y === y)), [x, y] = pick(s.rng, f); p.i++; p.up.push({ x, y, hp: 3, u: 0, off: 0, paw: 0, at: s.rng() < .14 + s.cfg.v * .13 ? .5 + s.rng() * 1.1 : 99 }); }
      for (const c of p.up) { if (c.off) { c.off += dt; continue; } c.u += dt; if (c.u > c.at) { if (!c.paw) s.ev.push({ k: 'tick', up: 1 }); c.paw += dt; } else if (c.u > p.life) { c.off = .01; no(s, c.x, c.y, '못이 빠졌어요'); } if (c.u > p.life + 1.2) { c.off = .01; no(s, c.x, c.y, '못이 빠졌어요'); } } p.up = p.up.filter(c => c.off < .35); if (p.i >= p.n && !p.up.length) G.done(s, p.hit / p.n * 1.07 - p.oops * .07); } },
  fit: { icon: '🧩', tell: '톡 치면 돌아가요. 홈과 같은 모양을 아래로!',
    open(s, p) { p.i = 0; p.sum = 0; this.set(s, p); }, set(s, p) { p.side = s.cfg.v > 1.4 ? shuffle(s.rng, [0, 1, 2, 3]) : [0, 1, 2, 3]; p.r = 0; p.want = p.side[pick(s.rng, [0, 1, 3])]; p.y = 0; p.fast = 0; p.gap = 0; p.sp = 0; }, bottom: p => p.side[(2 - p.r % 4 + 4) % 4],
    move(s, p, x, y) { if (!p.gap && y - s.hold.y0 > 80) { p.fast = 1; s.hold = null; } }, up(s, p, h) { if (p.gap || p.fast) return; p.r++; p.sp = 1; s.ev.push({ k: 'tick' }); },
    step(s, p, dt) { p.sp = Math.max(0, p.sp - dt * 7); if (p.gap) { if ((p.gap += dt) > .7) { if (++p.i >= 10) { p.i = 9; p.gap = .7; G.done(s, p.sum / 10 * 1.05); } else this.set(s, p); } return; } p.y += dt / (5.4 - s.cfg.v * 1.35 + s.up.ruler * .15) * (p.fast ? 7 : 1); if (p.y >= 1) { p.y = 1; p.gap = .01; p.good = this.bottom(p) === p.want; if (p.good) { p.sum++; ok(s, 0, 90, p.fast ? '척!' : ''); } else no(s, 0, 60, '모양이 달라요'); } } },
  stack: { icon: '🏠', tell: '아래 나무와 딱 겹칠 때 톡!',
    open(s, p) { p.b = [{ x: 0, w: W0 }]; p.w = W0; p.m = -1.57; p.c = 0; p.oops = 0; p.fall = []; p.gap = 0; }, x: p => Math.sin(p.m) * 340,
    drop(s, p) { const t = p.b[p.b.length - 1], x = this.x(p), d = x - t.x, a = Math.abs(d), z = 15 + s.up.ruler * 3; p.gap = .28; p.c = 0; if (a > p.w - 45) { p.oops++; p.fall.push({ x, w: p.w, u: 0, n: p.b.length }); no(s, x, -90, '미끄러졌어요'); return; } if (a < z) { p.w = Math.min(W0, p.w + 14); p.b.push({ x: t.x, w: p.w, best: 1 }); ok(s, t.x, -90, '딱!'); } else { p.w -= a; p.fall.push({ x: x + Math.sign(d) * p.w / 2, w: a, u: 0, n: p.b.length }); p.b.push({ x: t.x + d / 2, w: p.w }); s.combo = 0; s.ev.push({ k: 'plus', x: t.x, y: -90 }); } if (p.b.length > LAYERS) G.done(s, .3 + .8 * p.w / W0 - p.oops * .09); },
    down(s, p) { if (!p.gap) { s.hold = null; this.drop(s, p); } },
    step(s, p, dt) { for (const f of p.fall) f.u += dt; p.fall = p.fall.filter(f => f.u < 1.2); if (p.gap) { p.gap = Math.max(0, p.gap - dt); return; } p.c += dt; p.m += dt * (1.05 + s.cfg.v * .5 + p.b.length * .035); if (p.c > 8) this.drop(s, p); if (p.t > 60) G.done(s, .15); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 주문', moreTime: 200, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, ROW, TOP, BOT };
