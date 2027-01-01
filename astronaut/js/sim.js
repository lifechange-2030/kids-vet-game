// 우주 비행사 게임의 규칙 (로켓 발사, 우주선 도킹, 우주 수리, 달 착륙, 둥둥 간식)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { jet: [60, 120, 200], suit: [60, 120, 200], tank: [60, 120] }, CHEER = '우주 최고!';
// care: 이 부탁에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람
const ROUNDS = {
  iss: { say: '우주정거장으로 가고 싶어요!', e: '🛰️', name: '우주정거장', look: 1, bg: '#cfe0ff', care: ['launch', 'dock'], main: 'dock' }, moon: { say: '달에 내려가 보고 싶어요!', e: '🌕', name: '달 착륙', look: 0, bg: '#fff0bd', care: ['launch', 'moon'], main: 'moon' },
  fix: { say: '정거장 바깥이 고장 났어요!', e: '🔧', name: '정거장 수리', look: 3, bg: '#ffdcc4', care: ['dock', 'eva'], main: 'eva' }, lunch: { say: '우주에서는 간식을 어떻게 먹나요?', e: '🍓', name: '우주 간식', look: 5, bg: '#ffd9e6', care: ['launch', 'snack'], main: 'snack' },
  sat: { say: '새 인공위성을 쏘아 올려요!', e: '📡', name: '인공위성', look: 4, bg: '#d5f2e4', care: ['launch', 'eva'], main: 'launch' }, cargo: { say: '정거장에 간식을 배달해 주세요', e: '📦', name: '우주 배달', look: 2, bg: '#f7e2bb', care: ['dock', 'snack'], main: 'dock' },
  rock: { say: '달의 돌을 가져와 주세요', e: '⛏️', name: '달의 돌', look: 1, bg: '#e2e4ef', care: ['moon', 'snack'], main: 'moon' }, big: { say: '정거장에 들렀다가 달까지 가요!', e: '🚀', name: '먼 우주여행', look: 0, bg: '#e0d6ff', care: ['launch', 'dock', 'moon'], main: 'launch' }
};
const DAYS = [
  { name: '첫 발사', time: 100, need: 4, v: 1, list: [['sat', 'launch'], ['lunch', 'snack']], hint: '동그라미가 겹칠 때 톡!' },
  { name: '우주정거장', time: 105, need: 4, v: 1.1, list: [['iss', 'dock'], ['fix', 'eva']], hint: '멈추려면 반대쪽을 톡!' },
  { name: '달 착륙', time: 125, need: 4, v: 1.2, list: [['moon', 'launch', 'moon'], ['cargo', 'dock']], hint: '살포시 내려앉아요' },
  { name: '우주 배달', time: 135, need: 4, v: 1.3, list: [['cargo', 'dock', 'snack'], ['fix', 'eva']], hint: '둥둥 떠서 가요' },
  { name: '움직이는 정거장', time: 180, need: 6, v: 1.42, list: [['iss', 'launch', 'dock'], ['rock', 'moon'], ['lunch', 'snack']], hint: '고리가 위아래로 움직여요' },
  { name: '우주 쓰레기', time: 180, need: 6, v: 1.55, list: [['fix', 'eva'], ['big', 'launch', 'dock'], ['moon', 'moon']], hint: '우주 쓰레기가 더 자주 와요' },
  { name: '바위 많은 달', time: 185, need: 6, v: 1.68, list: [['rock', 'moon', 'snack'], ['sat', 'launch'], ['iss', 'dock']], hint: '바위가 보이면 옆으로!' },
  { name: '바쁜 정거장', time: 190, need: 6, v: 1.8, list: [['cargo', 'dock', 'snack'], ['fix', 'eva'], ['sat', 'launch']], hint: '떠다니는 바위도 조심!' },
  { name: '바쁜 주말', time: 210, need: 6, v: 1.9, list: [['moon', 'launch', 'moon'], ['fix', 'dock', 'eva'], ['lunch', 'snack']], hint: '모두 빨라졌어요' },
  { name: '먼 우주여행', time: 250, need: 7, v: 2, list: [['big', 'launch', 'dock', 'moon'], ['sat', 'launch', 'eva'], ['lunch', 'snack']], hint: '달까지 다녀와요!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const RING = 400, NOSE = 78, HOOK = [[-400, 40], [0, 40], [400, 40]], ROPE = 330, SLOT = [-430, -215, 0, 215, 430], LAND = 178, FOOD = ['🍓', '🍪', '🌮', '🍌', '🧀', '🍫'], TOOL = ['🔧', '✏️', '🧦'];
const PLAYS = {
  launch: { icon: '🚀', tell: '노란 동그라미가 흰 동그라미와 겹칠 때 톡!',
    open(s, p) { p.R = 3; p.r = 0; p.pt = 0; p.n = 0; p.early = 0; this.pad(s, p); },
    // 발사, 옆 로켓 둘, 1단, 위 뚜껑, 2단 차례로 떨어진다
    pad(s, p) { const v = s.cfg.v; p.q = v > 1.38 ? ['go', ...(s.rng() < .5 ? ['left', 'right'] : ['right', 'left']), 'one', 'cap', 'two'] : ['go', 'one', 'cap', 'two']; p.side = v > 1.38; p.i = 0; p.n += p.q.length; p.off = {}; p.gap = 0; p.h = 0; this.cue(s, p, 1); },
    cue(s, p, first) { const v = s.cfg.v; p.len = first ? 2.3 : 1.75 - v * .36 + s.rng() * .75; p.u = p.len; p.stop = first && v > 1.38 && s.rng() < .6 ? .8 : 0; },
    half: k => k === 'left' ? -1 : k === 'right' ? 1 : 0,
    down(s, p, x) { if (p.gap > 0) return; const k = p.q[p.i], H = this.half(k), e = Math.abs(p.u); if (p.u > .42) { p.early++; no(s, 0, -40, '아직이에요!'); return; } if (H && Math.sign(x) !== H) { p.early++; no(s, x > 0 ? 200 : -200, 0, '반대쪽이에요!'); return; } const w = .13 + s.up.jet * .008, g = e < w ? 1 : e < .29 - s.cfg.v * .025 ? .7 : .25; p.pt += g; if (g === .25) no(s, 0, -40, p.u > 0 ? '조금 빨라요' : '조금 늦어요'); else ok(s, H * 130, k === 'go' ? 120 : -20, g === 1 ? k === 'go' ? '발사!' : '딱 맞아요!' : '좋아요!'); this.next(s, p); },
    next(s, p) { const k = p.q[p.i]; p.off[k] = p.t; if (k === 'go') s.ev.push({ k: 'whoosh' }); if (++p.i >= p.q.length) { p.gap = 1.3; s.ev.push({ k: 'boom', x: 0, y: -40, s: '우주 도착!' }); } else this.cue(s, p); },
    step(s, p, dt) { if (p.i) p.h += dt; if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, .05 + p.pt / p.n - p.early * .03); this.pad(s, p); } return; } if (p.stop && p.u < .75) { if (p.stop === .8) s.ev.push({ k: 'ask' }); if ((p.stop -= dt) > 0) return; p.stop = 0; } const a = Math.ceil(p.u); p.u -= dt; if (!p.i && Math.ceil(p.u) < a && p.u > -.2) s.ev.push({ k: 'tick', up: 1 }); if (p.u < -.36) { no(s, 0, -40, '늦었어요'); this.next(s, p); } } },
  dock: { icon: '🛰️', tell: '가고 싶은 쪽을 톡! 멈추려면 반대쪽을 톡!',
    open(s, p) { p.R = 3; p.r = 0; p.oops = 0; this.set(s, p); },
    set(s, p) { const v = s.cfg.v; p.x = -430; p.y = (s.rng() - .5) * 300 + 40; p.vx = 0; p.vy = (s.rng() - .5) * 20 * v; do p.y0 = (s.rng() - .5) * 260 + 40; while (Math.abs(p.y0 - p.y) < 70); p.am = v > 1.38 ? 12 + v * 11 : 0; p.gap = 0; p.cd = 0; p.jet = null; p.rk = v > 1.6 ? [{ x: 30, y: -240, d: 1 }] : []; },
    ry: p => p.y0 + Math.sin(p.t * .9) * p.am, fast: s => 145 + s.up.jet * 6, near: s => 46 + s.up.jet * 3,
    down(s, p, x, y) { if (p.gap > 0) return; const a = x - p.x, b = y - p.y, h = Math.abs(a) * .9 > Math.abs(b), d = h ? [Math.sign(a), 0] : [0, Math.sign(b)]; p.vx = clamp(p.vx + d[0] * 46, -260, 260); p.vy = clamp(p.vy + d[1] * 34, -200, 200); p.jet = { d, t: p.t }; s.ev.push({ k: 'dab', x: p.x - d[0] * 70, y: p.y - d[1] * 50 }); s.ev.push({ k: 'tick', up: d[0] > 0 }); },
    step(s, p, dt) { if (p.gap > 0) { p.y += (this.ry(p) - p.y) * dt * 8; if ((p.gap -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, 1.06 - p.oops * .08 - slow(p.t, 28, 40)); this.set(s, p); } return; } if (p.t > 56) return G.done(s, p.r / p.R * .85); p.x += p.vx * dt; p.y += p.vy * dt; p.cd = Math.max(0, p.cd - dt); if (p.x < -520) { p.x = -520; p.vx = Math.abs(p.vx) * .4; } if (p.y < -170 || p.y > 265) { p.y = clamp(p.y, -170, 265); p.vy *= -.4; }
      for (const r of p.rk) { r.y += r.d * (50 + s.cfg.v * 18) * dt; if (r.y > 330) r.d = -1; if (r.y < -250) r.d = 1; if (!p.cd && dist(r.x, r.y, p.x, p.y) < 92) { p.cd = 1.4; p.oops++; p.vx = Math.sign(p.x - r.x) * 80; p.vy = Math.sign(p.y - r.y) * 50; no(s, p.x, p.y, '콩! 바위예요'); } }
      if (p.x + NOSE >= RING) { const d = Math.abs(p.y - this.ry(p)); if (d < this.near(s) && p.vx < this.fast(s)) { p.gap = 1.1; p.x = RING - NOSE; s.ev.push({ k: 'boom', x: RING, y: p.y, s: '철컥! 도킹!' }); return; } p.x = RING - NOSE - 4; p.oops++; no(s, p.x, p.y, d >= this.near(s) ? '고리에서 빗나갔어요' : '너무 빨라요! 콩!'); p.vx = -90; p.vy *= .4; } } },
  eva: { icon: '🔧', tell: '손가락 쪽으로 둥실! 고장 난 곳에 닿으면 꾹 눌러 고쳐요',
    open(s, p) { p.n = 8; p.got = 0; p.made = 0; p.oops = 0; p.x = -330; p.y = 40; p.vx = p.vy = 0; p.h = 0; p.dir = 1; p.a = []; p.j = null; p.next = 4; p.fix = null; p.taut = -9; p.inv = 0; this.put(s, p); this.put(s, p); },
    put(s, p) { if (p.made >= p.n) return; let x, y, q = 0; do { x = -500 + s.rng() * 1000; y = -165 + s.rng() * 400; } while (q++ < 99 && (!HOOK.some(h => dist(x, y, ...h) < 285) || HOOK.some(h => dist(x, y, ...h) < 125) || dist(x, y, p.x, p.y) < 200 || p.a.some(a => dist(a.x, a.y, x, y) < 260))); p.made++; p.a.push({ x, y, f: 0, off: 0 }); },
    step(s, p, dt) { const v = s.cfg.v, h = s.hold; p.inv = Math.max(0, p.inv - dt); HOOK.forEach((k, i) => { if (i !== p.h && dist(p.x, p.y, ...k) < 105) { p.h = i; s.ev.push({ k: 'plus', x: k[0], y: k[1] - 40, s: '안전줄 철컥!' }); } });
      const a = h && p.inv <= .6 && p.a.find(a => !a.off && dist(h.x, h.y, a.x, a.y) < 95 && dist(p.x, p.y, a.x, a.y) < 118); p.fix = a || null; if (a) { const k = Math.pow(.004, dt); p.vx *= k; p.vy *= k; a.f += dt / (1.3 - s.up.suit * .1); if (Math.floor(a.f * 5) !== Math.floor((a.f - dt) * 5)) s.ev.push({ k: 'dab', x: a.x, y: a.y }); if (a.f >= 1) { a.off = .01; p.got++; ok(s, a.x, a.y, '고쳤다!'); this.put(s, p); } } else if (h) { const A = h.x - p.x, B = h.y - p.y, d = Math.hypot(A, B) || 1; p.vx += A / d * 470 * dt; p.vy += B / d * 470 * dt; if (Math.abs(A) > 20) p.dir = Math.sign(A); }
      const V = Math.hypot(p.vx, p.vy), M = 330; if (V > M) { p.vx *= M / V; p.vy *= M / V; } const w = Math.pow(.72, dt); p.vx *= w; p.vy *= w; p.x += p.vx * dt; p.y += p.vy * dt; if (Math.abs(p.x) > 550) { p.x = clamp(p.x, -550, 550); p.vx *= -.4; } if (p.y < -185 || p.y > 265) { p.y = clamp(p.y, -185, 265); p.vy *= -.4; }
      const [X, Y] = HOOK[p.h], d = dist(p.x, p.y, X, Y); if (d > ROPE) { const a = (p.x - X) / d, b = (p.y - Y) / d, r = p.vx * a + p.vy * b; p.x = X + a * ROPE; p.y = Y + b * ROPE; if (r > 0) { p.vx -= r * 1.3 * a; p.vy -= r * 1.3 * b; } p.taut = p.t; }
      for (const a of p.a) if (a.off) a.off += dt; p.a = p.a.filter(a => a.off < .7);
      if (!p.j) { if ((p.next -= dt) <= 0) { const q = s.rng() < .5 ? 1 : -1; p.j = { d: q, x: -q * 760, y: p.y, w: 1.75 - v * .3 }; s.ev.push({ k: 'ask' }); } } else if (p.j.w > 0) { if ((p.j.w -= dt) <= 0) s.ev.push({ k: 'whoosh' }); } else { p.j.x += p.j.d * (520 + v * 90) * dt; if (!p.inv && dist(p.j.x, p.j.y, p.x, p.y) < 80) { p.inv = 1.6; p.oops++; p.vx = p.j.d * 170; p.vy = (p.y < 40 ? 1 : -1) * 90; no(s, p.x, p.y, '콩! 우주 쓰레기예요'); } if (Math.abs(p.j.x) > 780) { p.j = null; p.next = 4.6 - v * 1.5; } }
      if (p.got >= p.n) G.done(s, 1.06 - p.oops * .075 - slow(p.t, 31, 36)); else if (p.t > 56) G.done(s, p.got / p.n * .8); } },
  moon: { icon: '🌕', tell: '꾹 누르면 불꽃! 손가락 쪽으로 가서 불빛 위에 살포시',
    open(s, p) { p.R = 3; p.r = 0; p.oops = 0; p.pad = 2; this.set(s, p, 1); },
    set(s, p, fresh) { if (fresh) { let k; do k = Math.floor(s.rng() * 5); while (k === p.pad); p.pad = k; p.old = -1; } do p.x = -400 + s.rng() * 800; while (dist(p.x, 0, SLOT[p.pad], 0) < 170 || dist(p.x, 0, SLOT[p.pad], 0) > 480); p.y = -180; p.vx = 0; p.vy = 20; p.fuel = 1; p.gap = 0; p.st = ''; p.seen = 0; p.fire = 0; },
    half: s => 86 - s.cfg.v * 9, soft: s => 138 - s.cfg.v * 6 + s.up.suit * 4,
    step(s, p, dt) { const v = s.cfg.v, h = s.hold; if (p.gap > 0) { if ((p.gap -= dt) <= 0) { const won = p.st === 'ok'; if (won && ++p.r >= p.R) return G.done(s, 1.06 - p.oops * .09 - slow(p.t, 28, 40)); this.set(s, p, won); } return; } if (p.t > 56) return G.done(s, p.r / p.R * .85);
      p.fire = h && p.fuel > 0 ? 1 : 0; p.push = 0; p.vy += 125 * dt; if (p.fire) { p.fuel = Math.max(0, p.fuel - dt / (5.6 - v * .5 + s.up.tank * .5)); p.push = clamp((h.x - p.x) / 130, -1, 1); p.vy -= 330 * dt; p.vx += p.push * 300 * dt; } p.vx *= Math.pow(.55, dt); p.vy = clamp(p.vy, -130, 320); p.x += p.vx * dt; p.y += p.vy * dt; if (p.y < -185) { p.y = -185; p.vy = Math.max(0, p.vy); } if (Math.abs(p.x) > 540) { p.x = clamp(p.x, -540, 540); p.vx *= -.3; }
      if (v > 1.38 && !p.seen && p.y > -95) { p.seen = 1; if (s.rng() < .55) { p.old = p.pad; p.pad = p.pad === 0 ? 1 : p.pad === 4 ? 3 : p.pad + (s.rng() < .5 ? 1 : -1); p.fuel = Math.min(1, p.fuel + .3); p.move = p.t; s.ev.push({ k: 'ask' }); s.ev.push({ k: 'plus', x: SLOT[p.old], y: 120, s: '바위가 있어요!' }); } }
      if (p.y >= LAND) { p.y = LAND; const d = Math.abs(p.x - SLOT[p.pad]), good = d < this.half(s) && p.vy < this.soft(s) && Math.abs(p.vx) < 110; p.fire = 0; p.gap = good ? 1.2 : 1.1; p.st = good ? 'ok' : 'no'; if (good) s.ev.push({ k: 'boom', x: p.x, y: p.y, s: '달 착륙!' }); else { p.oops++; no(s, p.x, p.y - 60, d >= this.half(s) ? '불빛 위에 내려요' : '너무 빨라요! 쿵!'); } } } },
  snack: { icon: '🍓', tell: '꾹 누르면 아! 입을 벌리고 떠다니는 간식을 냠냠',
    open(s, p) { p.n = 30; p.out = 0; p.got = 0; p.wrong = 0; p.x = 0; p.y = 60; p.a = []; p.next = .3; p.fan = 1; p.ft = 7; p.yum = -9; p.inv = 0; },
    step(s, p, dt) { const v = s.cfg.v, h = s.hold; p.inv = Math.max(0, p.inv - dt); if (h) { const A = h.x - p.x, B = h.y - p.y, d = Math.hypot(A, B), m = Math.min(d, 640 * dt); if (d > 2) { p.x += A / d * m; p.y += B / d * m; } p.x = clamp(p.x, -540, 540); p.y = clamp(p.y, -165, 250); }
      if (v > 1.38 && p.out < p.n && (p.ft -= dt) <= 0) { p.fan *= -1; p.ft = 6.5; s.ev.push({ k: 'whoosh' }); s.ev.push({ k: 'plus', x: 0, y: -150, s: '바람이 바뀌었어요!' }); }
      if ((p.next -= dt) <= 0 && p.out < p.n) { p.next = 1 - v * .24; const q = s.rng(), k = q < .46 ? 'food' : q < .67 ? 'water' : 'tool', y = -130 + s.rng() * 350, c = k === 'water' ? 2 : 1; for (let i = 0; i < c; i++) { if (k !== 'tool' && p.out >= p.n) break; if (k !== 'tool') p.out++; p.a.push({ k, e: k === 'food' ? pick(s.rng, FOOD) : pick(s.rng, TOOL), x: -p.fan * (640 + i * 20), y: clamp(y + (i ? 95 : 0), -140, 240), vx: p.fan * (80 + v * 74) * (.85 + s.rng() * .3), m: s.rng() * 6, n: 1, age: 0 }); } }
      for (const a of p.a) { a.age += dt; const V = p.fan * (80 + v * 74); a.vx += (V - a.vx) * dt * 1.6; a.x += a.vx * dt; a.y += Math.sin(p.t * 1.5 + a.m) * 38 * dt; if (a.k === 'water') for (const b of p.a) if (b !== a && !b.off && !a.off && b.k === 'water') { const D = dist(a.x, a.y, b.x, b.y); if (D < 42) { b.off = 1; a.n += b.n; a.y = (a.y + b.y) / 2; a.join = p.t; s.ev.push({ k: 'bub', u: .4 }); } else if (D < 170) a.y += Math.sign(b.y - a.y) * 26 * dt; } if (a.off || !h) continue;
        if (dist(a.x, a.y, p.x, p.y + 10) < 53 + (a.k === 'tool' ? 0 : a.n * 5 + s.up.suit * 3)) { if (a.k === 'tool') { if (p.inv) continue; a.off = 1; p.wrong++; p.inv = .8; no(s, a.x, a.y, '먹는 게 아니에요'); } else { a.off = 1; p.got += a.n; p.yum = p.t; s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'plus', x: a.x, y: a.y - 40, s: a.n > 1 ? '꿀꺽!' : s.combo > 2 ? `${s.combo}콤보!` : '냠!' }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); } } else if (a.x * p.fan > 670 && a.age > 2) { a.off = 1; if (a.k !== 'tool') s.combo = 0; } }
      p.a = p.a.filter(a => !a.off); if (p.out >= p.n && !p.a.some(a => a.k !== 'tool')) G.done(s, .05 + p.got / p.n * 1.03 - p.wrong * .05); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 우주', moreTime: 250, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, RING, NOSE, HOOK, ROPE, SLOT, LAND };
