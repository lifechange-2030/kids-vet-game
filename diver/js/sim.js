// 잠수부 게임의 규칙 (바다 동굴, 보물 찾기, 상어 숨기, 거북 구하기, 바다 사진)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { tank: [60, 120, 200], fin: [60, 120, 200], knife: [60, 120] }, CHEER = '바다의 영웅!';
// care: 이 부탁에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람
const ROUNDS = {
  ship: { say: '가라앉은 배에 보물이 있대요!', e: '⚓', name: '가라앉은 배', look: 4, bg: '#ffe3b0', care: ['cave', 'treasure'], main: 'treasure' }, turtle: { say: '거북이 그물에 걸렸어요!', e: '🐢', name: '거북 구조', look: 0, bg: '#cdf2d2', care: ['turtle', 'photo'], main: 'turtle' },
  fish: { say: '바닷속 동물 사진이 필요해요', e: '📸', name: '바다 사진전', look: 1, bg: '#ffd9e6', care: ['cave', 'photo'], main: 'photo' }, shell: { say: '상어 바다의 조개를 조사해요', e: '🐚', name: '조개 조사', look: 2, bg: '#e2d9ff', care: ['shark', 'photo'], main: 'shark' },
  cave: { say: '바다 동굴 끝에는 뭐가 있을까요?', e: '🕳️', name: '바다 동굴', look: 5, bg: '#cfe3ff', care: ['cave', 'treasure'], main: 'cave' }, clean: { say: '버려진 그물을 잘라 주세요', e: '♻️', name: '바다 청소', look: 4, bg: '#d6f5e6', care: ['shark', 'turtle'], main: 'turtle' },
  night: { say: '밤바다 동굴을 탐험하고 싶어요', e: '🌙', name: '밤바다', look: 1, bg: '#b9c6f0', care: ['cave', 'photo'], main: 'cave' }, deep: { say: '깊은 바다 대탐험을 떠나요!', e: '🌊', name: '깊은 바다', look: 0, bg: '#bfe9f5', care: ['cave', 'treasure', 'shark'], main: 'shark' }
};
const DAYS = [
  { name: '첫 잠수', time: 100, need: 4, v: 1, list: [['ship', 'treasure'], ['fish', 'photo']], hint: '공기 방울을 꼭 마셔요' },
  { name: '거북 구조', time: 95, need: 4, v: 1.1, list: [['turtle', 'turtle'], ['cave', 'cave']], hint: '거북 몸은 건드리지 마요' },
  { name: '상어다!', time: 120, need: 4, v: 1.2, list: [['shell', 'shark'], ['ship', 'cave', 'treasure']], hint: '상어가 오면 굴로 쏙!' },
  { name: '바다 사진전', time: 130, need: 4, v: 1.3, list: [['fish', 'cave', 'photo'], ['turtle', 'turtle']], hint: '사진 틀 가운데에 쏙' },
  { name: '바다 청소', time: 155, need: 6, v: 1.42, list: [['clean', 'shark', 'turtle'], ['cave', 'cave'], ['ship', 'treasure']], hint: '물살이 세졌어요' },
  { name: '밤바다', time: 165, need: 6, v: 1.55, list: [['night', 'cave', 'photo'], ['shell', 'shark'], ['turtle', 'turtle']], hint: '손전등만 믿어요' },
  { name: '깊은 바다', time: 170, need: 6, v: 1.68, list: [['deep', 'treasure', 'shark'], ['fish', 'photo'], ['cave', 'cave']], hint: '해파리가 많아졌어요' },
  { name: '그물 대소동', time: 175, need: 6, v: 1.8, list: [['turtle', 'turtle', 'photo'], ['ship', 'treasure'], ['clean', 'shark', 'turtle']], hint: '굵은 줄은 여러 번!' },
  { name: '바쁜 주말', time: 185, need: 6, v: 1.9, list: [['ship', 'cave', 'treasure'], ['shell', 'shark', 'photo'], ['turtle', 'turtle']], hint: '모두 빨라졌어요' },
  { name: '바다 대탐험', time: 230, need: 7, v: 2, list: [['deep', 'cave', 'treasure', 'shark'], ['clean', 'turtle'], ['night', 'cave', 'photo']], hint: '바다가 부르고 있어요!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const DENS = [[-420, -120], [30, -30], [420, 110], [-330, 200]], FISH = ['🐠', '🐡', '🐙', '🦀', '🐬', '🦑'], LOOT = ['💰', '💎', '👑', '🏺', '💍'], LOCAL = (P, x, y) => { const c = Math.cos(-P.rot), q = Math.sin(-P.rot), a = x - P.x, b = y - P.y; return [a * c - b * q, a * q + b * c]; };
const swim = (s, p, dt, V) => { if (!s.hold) return; const a = s.hold.x - p.x, b = s.hold.y - p.y, d = Math.hypot(a, b), m = Math.min(d, (V + s.up.fin * 35) * dt); if (d > 2) { p.x += a / d * m; p.y += b / d * m; if (Math.abs(a) > 8) p.dir = a > 0 ? 1 : -1; } p.x = clamp(p.x, -560, 560); p.y = clamp(p.y, -225, 285); };
const mid = (d, v) => 25 + Math.sin(d * .0043) * 105 + Math.sin(d * .0091 + 1) * (28 + v * 16), GAP = v => 142 - v * 19;
const PLAYS = {
  cave: { icon: '🔦', tell: '손가락을 위아래로! 벽에 닿지 않게 동굴을 지나요',
    open(s, p, v) { p.y = mid(0, v); p.d = 0; p.len = 23 * (215 + v * 58); p.n = 16; p.b = Array.from({ length: p.n }, (_, i) => { const d = 700 + i * (p.len - 700) / p.n; return { d, y: mid(d, v) + (s.rng() - .5) * GAP(v) * .9, off: 0 }; }); p.got = 0; p.oops = 0; p.inv = 0; },
    step(s, p, dt) { const v = s.cfg.v; p.d += (215 + v * 58) * (p.inv > .8 ? .35 : 1) * dt; if (s.hold) p.y += clamp(s.hold.y - p.y, -640 * dt, 640 * dt); p.inv = Math.max(0, p.inv - dt); const m = mid(p.d, v), G0 = GAP(v) - 26; if (Math.abs(p.y - m) > G0) { if (!p.inv) { p.oops++; p.inv = 1.4; no(s, -300, p.y, '쿵!'); } p.y = clamp(p.y, m - G0, m + G0); } for (const b of p.b) { if (b.off) { b.off += dt; continue; } const x = b.d - p.d; if (Math.abs(x) < 46 && Math.abs(b.y - p.y) < 62) { b.off = .01; p.got++; ok(s, -300 + x, b.y); } } if (p.d >= p.len) G.done(s, .22 + p.got / p.n * .85 - p.oops * .05); } },
  treasure: { icon: '💎', tell: '손가락을 따라 헤엄쳐요. 공기가 줄면 방울을 마셔요!',
    open(s, p, v) { p.x = 0; p.y = -180; p.dir = 1; p.n = 24; p.got = 0; p.o = 1; p.oops = 0; p.hit = 0; p.inv = 0; p.out = 0; p.next = 2.5; p.a = []; p.b = []; for (let i = 0; i < 4; i++) this.put(s, p); p.j = Array.from({ length: Math.floor(v * 3.2) }, (_, i) => ({ x: -450 + s.rng() * 900, y: 40 + s.rng() * 200, m: s.rng() * 6, d: i % 2 ? 1 : -1 })); },
    put(s, p) { let x, y, q = 0; do { x = -510 + s.rng() * 1020; y = -60 + s.rng() * 330; } while (q++ < 30 && (dist(x, y, p.x, p.y) < 180 || p.a.some(a => dist(a.x, a.y, x, y) < 130))); p.a.push({ x, y, e: pick(s.rng, LOOT) }); },
    step(s, p, dt) { const v = s.cfg.v; if (p.out > 0) { p.out -= dt; p.y += (-215 - p.y) * dt * 4; if (p.out <= 0) p.o = 1; return; } swim(s, p, dt, 440); p.inv = Math.max(0, p.inv - dt); p.o -= dt / (11.6 - v * 2.2 + s.up.tank * 1.2); if ((p.next -= dt) <= 0) { p.next = 3.6 - v * .3; p.b.push({ x: -480 + s.rng() * 960, y: 330 }); }
      for (const b of p.b) { b.y -= (85 + v * 22) * dt; b.x += Math.sin(p.t * 2 + b.y * .02) * 30 * dt; if (dist(b.x, b.y, p.x, p.y) < 78) { b.y = -999; p.o = Math.min(1, p.o + .5); s.ev.push({ k: 'bub', u: p.o }); s.ev.push({ k: 'plus', x: p.x, y: p.y, s: '후우!' }); } } p.b = p.b.filter(b => b.y > -260);
      for (const j of p.j) { j.x += j.d * (36 + v * 26) * dt; j.y += Math.sin(p.t * 1.3 + j.m) * 46 * dt; if (Math.abs(j.x) > 540) j.d = -Math.sign(j.x); if (!p.inv && dist(j.x, j.y, p.x, p.y) < 66) { p.inv = 1.5; p.hit++; p.o -= .18; no(s, p.x, p.y, '찌릿!'); } }
      for (const a of p.a) if (dist(a.x, a.y, p.x, p.y) < 66) { a.got = 1; p.got++; ok(s, a.x, a.y); } const k = p.a.length; p.a = p.a.filter(a => !a.got); for (let i = p.a.length; i < k && p.got + i < p.n; i++) this.put(s, p);
      if (p.o <= 0) { p.o = 0; p.out = 2.2; p.oops++; s.hold = null; no(s, p.x, p.y, '공기가 없어요! 배로!'); } if (p.got >= p.n) G.done(s, 1.06 - p.oops * .16 - p.hit * .05 - slow(p.t, 27, 40)); else if (p.t > 55) G.done(s, p.got / p.n * .75); } },
  shark: { icon: '🦈', tell: '조개를 주워요. 상어가 오면 가까운 굴로 쏙!',
    open(s, p) { p.x = 0; p.y = 120; p.dir = 1; p.n = 24; p.got = 0; p.oops = 0; p.st = 'calm'; p.u = 3.2; p.side = 1; p.a = []; p.sx = 0; for (let i = 0; i < 4; i++) this.put(s, p); },
    put(s, p) { let x, y, q = 0; do { x = -500 + s.rng() * 1000; y = -190 + s.rng() * 450; } while (q++ < 40 && (DENS.some(d => dist(x, y, ...d) < 130) || dist(x, y, p.x, p.y) < 170 || p.a.some(a => dist(a.x, a.y, x, y) < 120))); p.a.push({ x, y }); },
    safe: p => DENS.some(d => dist(p.x, p.y, ...d) < 82),
    step(s, p, dt) { const v = s.cfg.v; swim(s, p, dt, 480); for (const a of p.a) if (dist(a.x, a.y, p.x, p.y) < 64) { a.got = 1; p.got++; ok(s, a.x, a.y); } const k = p.a.length; p.a = p.a.filter(a => !a.got); for (let i = p.a.length; i < k && p.got + i < p.n; i++) this.put(s, p);
      if ((p.u -= dt) <= 0) { if (p.st === 'calm') { p.st = 'warn'; p.u = 1.75 - v * .33 + s.up.tank * .05; p.side = s.rng() < .5 ? -1 : 1; s.ev.push({ k: 'ask' }); } else if (p.st === 'warn') { p.st = 'pass'; p.u = 1.25; p.sx = -p.side * 760; p.sy = p.y; p.bit = 0; s.ev.push({ k: 'whoosh' }); } else { p.st = 'calm'; p.u = 3 - v * .6 + s.rng() * 1.6; } }
      if (p.st === 'pass') { p.sx += p.side * 1250 * dt; if (!this.safe(p)) p.sy += (p.y - p.sy) * dt * 5; if (!p.bit && !this.safe(p) && Math.abs(p.sx - p.x) < 130) { p.bit = 1; p.oops++; s.hold = null; no(s, p.x, p.y, '상어한테 툭! 밀렸어요'); } } if (p.got >= p.n) G.done(s, 1.06 - p.oops * .13 - slow(p.t, 32, 40)); else if (p.t > 55) G.done(s, p.got / p.n * .75); } },
  turtle: { icon: '🐢', tell: '거북은 건드리지 말고 그물 줄만 쓱! 잘라요',
    open(s, p, v) { p.R = 3; p.r = 0; p.oops = 0; p.cool = 0; this.net(s, p, v); }, 
    net(s, p, v) { const n = 5 + Math.floor(v * 1.6); p.gone = 0; p.a = Array.from({ length: n }, (_, i) => ({ a: i * 6.283 / n + s.rng() * .3, hp: v > 1.35 && s.rng() < (v - 1.1) * .55 ? 2 : 1, off: 0 })); p.m = s.rng() * 6; p.P = { x: 0, y: 30, rot: s.rng() * 6 }; p.dr = s.rng() < .5 ? 1 : -1; p.lx = undefined; },
    down(s, p, x, y) { p.lx = x; p.ly = y; },
    move(s, p, x, y) { if (p.lx === undefined || p.gone) { p.lx = x; p.ly = y; return; } const n = Math.max(1, Math.ceil(dist(x, y, p.lx, p.ly) / 22)); let [u, w] = LOCAL(p.P, p.lx, p.ly); for (let i = 1; i <= n; i++) { const [a, b] = LOCAL(p.P, p.lx + (x - p.lx) * i / n, p.ly + (y - p.ly) * i / n); if (Math.hypot(a, b) < 92) { if (!p.cool) { p.cool = 1; p.oops++; s.hold = null; no(s, x, y, '앗, 거북이 놀라요!'); } break; } for (const c of p.a) { if (c.off || (c.cd || 0) > p.t) continue; const ca = Math.cos(c.a), sa = Math.sin(c.a), d0 = -u * sa + w * ca, d1 = -a * sa + b * ca, r = a * ca + b * sa; if (d0 * d1 <= 0 && Math.abs(d0 - d1) > .01 && r > 96 && r < 262) { c.cd = p.t + .22; if (--c.hp <= 0) { c.off = .01; ok(s, x, y, '싹둑!'); } else s.ev.push({ k: 'plus', x, y, s: '한 번 더!' }); } } u = a; w = b; } p.lx = x; p.ly = y; }, up(s, p) { p.lx = undefined; },
    step(s, p, dt) { const v = s.cfg.v; p.cool = Math.max(0, p.cool - dt); for (const c of p.a) if (c.off) c.off += dt; if (p.gone) { p.gone += dt; if (p.gone > 1.1) { if (++p.r >= p.R) return G.done(s, 1.06 - p.oops * .09 - slow(p.t, 20, 42)); this.net(s, p, v); } return; } p.P.x = Math.sin(p.t * (.5 + v * .28) + p.m) * (110 + v * 60); p.P.y = 35 + Math.sin(p.t * .9 + p.m) * 42; p.P.rot += p.dr * dt * (.12 + v * .14); if (p.a.every(c => c.off)) { p.gone = .01; p.lx = undefined; s.ev.push({ k: 'boom', x: p.P.x, y: p.P.y, s: '자유다!' }); } else if (p.t > 55) G.done(s, (p.r + p.a.filter(c => c.off).length / p.a.length) / p.R * .75); } },
  photo: { icon: '📷', tell: '이 동물을 사진 틀 가운데에 넣고 손을 떼면 찰칵!',
    open(s, p, v) { p.n = 14; p.i = 0; p.pt = 0; p.u = 0; p.life = 7.6 - v * 1.3; p.gap = 0; p.q = []; for (let i = 0; i < p.n; i++) { let k; do k = Math.floor(s.rng() * 6); while (k === p.q[i - 1]); p.q.push(k); } p.a = [0, 1, 2, 3, 4, 5].map(k => ({ k, x: -480 + s.rng() * 960, y: [-65, -25, 30, 235, 95, 165][k], d: s.rng() < .5 ? 1 : -1, V: [.95, .6, .5, .6, 1.35, .85][k] * (75 + v * 62), m: s.rng() * 6 })); p.fl = 0; },
    up(s, p, h) { if (p.i >= p.n || p.gap > 0) return; p.fl = .25; p.sx = h.x; p.sy = h.y; const c = p.a.filter(a => dist(a.x, a.y, h.x, h.y) < 105 + s.up.knife * 6).sort((a, b) => dist(a.x, a.y, h.x, h.y) - dist(b.x, b.y, h.x, h.y)), w = c.find(a => a.k === p.q[p.i]); s.ev.push({ k: 'tick', up: 1 }); if (w) { const d = dist(w.x, w.y, h.x, h.y); p.pt += d < 58 ? 1 : .75; ok(s, w.x, w.y, d < 58 ? '딱 가운데!' : '찰칵!'); this.nx(p); } else if (c[0]) { p.pt -= .3; no(s, h.x, h.y, '다른 동물이에요'); } else no(s, h.x, h.y, '빈 사진이에요'); },
    nx(p) { p.i++; p.u = 0; p.gap = .35; },
    step(s, p, dt) { p.fl = Math.max(0, p.fl - dt); p.gap = Math.max(0, p.gap - dt); for (const a of p.a) { const z = Math.sin(p.t * .7 + a.m); a.vx = a.d * a.V * (1 + z * .55); a.x += a.vx * dt; a.y += Math.cos(p.t * 1.4 + a.m) * (a.k === 3 ? 0 : 22 + s.cfg.v * 12) * dt; if (a.x > 530) a.d = -1; if (a.x < -530) a.d = 1; } if (p.i < p.n && (p.u += dt) > p.life) { no(s, 0, 0, '지나가 버렸어요'); this.nx(p); } if (p.i >= p.n && !p.gap) G.done(s, .04 + p.pt / p.n * 1.04); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 바다', moreTime: 240, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, DENS, FISH, LOOT, mid, GAP };
