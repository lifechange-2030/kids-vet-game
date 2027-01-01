// 스턴트맨 게임의 규칙 (지붕 뛰어넘기, 오토바이 묘기, 와이어 타기, 폭발 피하기, 높은 곳에서 뛰기)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { shoe: [60, 120, 200], glove: [60, 120, 200], pad: [60, 120] }, CHEER = '최고의 액션 스타!';
// care: 이 장면에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 부탁하는 감독
const ROUNDS = {
  chase: { say: '지붕 위 추격 장면을 찍어요!', e: '🏙️', name: '지붕 추격', look: 4, bg: '#ffe0b0', care: ['roof', 'bike'], main: 'roof' }, moto: { say: '오토바이 묘기가 필요해요!', e: '🏍️', name: '오토바이 영화', look: 1, bg: '#cfe6ff', care: ['bike', 'blast'], main: 'bike' },
  jungle: { say: '정글에서 줄을 타는 장면이에요', e: '🌴', name: '정글 탐험', look: 0, bg: '#cff2cf', care: ['roof', 'wire'], main: 'wire' }, bang: { say: '펑펑 터지는 장면을 찍어요!', e: '🎆', name: '펑펑 대작전', look: 5, bg: '#ffd3dc', care: ['wire', 'blast'], main: 'blast' },
  hero: { say: '영웅이 높은 곳에서 뛰어내려요!', e: '🦸', name: '하늘 영웅', look: 2, bg: '#d3dcff', care: ['wire', 'drop'], main: 'drop' }, pirate: { say: '해적이 줄을 타고 도망쳐요!', e: '⛵', name: '해적 영화', look: 4, bg: '#c4eef2', care: ['wire', 'blast'], main: 'wire' },
  spy: { say: '비밀 요원이 건물에서 탈출해요!', e: '🕶️', name: '비밀 요원', look: 1, bg: '#dad8ea', care: ['roof', 'drop'], main: 'drop' }, final: { say: '영화의 마지막 장면이에요!', e: '🎬', name: '액션 대작', look: 0, bg: '#ffcf9f', care: ['roof', 'bike', 'drop'], main: 'bike' }
};
const DAYS = [
  { name: '첫 촬영', time: 110, need: 4, v: 1, list: [['chase', 'roof'], ['moto', 'bike']], hint: '보호 장비부터 입고, 액션!' },
  { name: '정글 영화', time: 120, need: 4, v: 1.1, list: [['jungle', 'wire'], ['bang', 'blast']], hint: '줄이 빛날 때 톡!' },
  { name: '하늘 영웅', time: 130, need: 4, v: 1.2, list: [['hero', 'drop'], ['chase', 'roof', 'bike']], hint: '매트 한가운데를 노려요' },
  { name: '해적 영화', time: 145, need: 4, v: 1.3, list: [['pirate', 'wire', 'blast'], ['spy', 'drop']], hint: '깜빡이는 바닥은 피해요' },
  { name: '간판 조심', time: 190, need: 6, v: 1.42, list: [['chase', 'roof'], ['moto', 'bike'], ['jungle', 'roof', 'wire']], hint: '지붕에 간판이 생겼어요' },
  { name: '바람 부는 날', time: 190, need: 6, v: 1.55, list: [['hero', 'wire', 'drop'], ['bang', 'blast'], ['moto', 'bike']], hint: '큰 점프대에서는 두 바퀴!' },
  { name: '비밀 요원', time: 190, need: 6, v: 1.68, list: [['spy', 'roof', 'drop'], ['pirate', 'wire'], ['bang', 'blast']], hint: '움직이는 발판이 나와요' },
  { name: '펑펑 대작전', time: 200, need: 6, v: 1.8, list: [['bang', 'wire', 'blast'], ['chase', 'roof'], ['moto', 'bike']], hint: '긴 줄 모양도 펑!' },
  { name: '바쁜 촬영장', time: 200, need: 6, v: 1.9, list: [['moto', 'bike', 'blast'], ['hero', 'drop'], ['jungle', 'wire']], hint: '모두 빨라졌어요' },
  { name: '액션 대작', time: 260, need: 7, v: 2, list: [['final', 'roof', 'bike', 'drop'], ['bang', 'blast'], ['pirate', 'wire']], hint: '마지막 장면, 레디 액션!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 장면마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const PI2 = Math.PI * 2, AY = -235, LEN = 215, SW = 2.9, AMP = 1, FALLY = -70; // AY: 줄이 달린 높이, LEN: 줄 길이, SW: 흔들리는 빠르기, FALLY: 뛰어내리는 사람의 화면 높이
const wrap = a => a - PI2 * Math.round(a / PI2);
const hitZone = (z, x, y) => z.k === 'ball' ? dist(x, y, z.x, z.y) < z.r : z.k === 'col' ? Math.abs(x - z.x) < z.r : Math.abs(y - z.y) < z.r;
const PLAYS = {
  roof: { icon: '🏃', tell: '꾹 누르면 멀리! 점선 끝이 지붕에 오면 손을 떼요',
    open(s, p) { p.n = 13; p.i = 0; p.oops = 0; p.st = 'aim'; p.u = 0; p.c = -1; p.rs = [{ x: -400, w: 430, h: 120 }]; for (let i = 0; i < 4; i++) this.add(s, p); p.X = this.edge(p); p.cam = p.X; },
    edge: p => { const r = p.rs[p.i]; return r.x + (r.fix || 0) + r.w - 32; },
    add(s, p) { const v = s.cfg.v, r = s.rng, q = p.rs[p.rs.length - 1], k = p.rs.length, sign = v > 1.35 && k % 3 === 2, mv = v > 1.6 && k % 4 === 3, w = (sign ? 255 : 215 - v * 33) + r() * 40; p.rs.push({ x: q.x + q.w + 120 + r() * (130 + v * 30) + (mv ? 50 : 0), w, h: 90 + r() * 90, sign: sign ? (r() < .5 ? 1 : 2) : 0, mv: mv ? .5 + r() * 5 : 0 }); },
    off: (p, r) => r.fix !== undefined ? r.fix : r.mv ? Math.sin(p.t * 1.7 + r.mv) * 60 : 0,
    // 내려설 수 있는 구간 [처음, 끝]. 간판이 있는 쪽은 뺀다
    zone(p, r) { const x = r.x + this.off(p, r); return [x + (r.sign === 1 ? 105 : -8), x + r.w - (r.sign === 2 ? 105 : 4)]; },
    far(s, p) { const m = 560, a = (p.c * (300 + s.cfg.v * 75)) % (m * 2); return 90 + (a > m ? m * 2 - a : a); },
    down(s, p) { if (p.st === 'aim') { p.c = 0; s.ev.push({ k: 'grab' }); } },
    up(s, p) { if (p.st !== 'aim' || p.c < 0) return; p.d = this.far(s, p); p.X0 = p.X; p.st = 'jump'; p.u = 0; p.c = -1; s.ev.push({ k: 'whoosh' }); },
    step(s, p, dt) { p.cam += (p.X - p.cam) * Math.min(1, dt * 7); if (p.st === 'aim') { if (s.hold && p.c >= 0) p.c += dt; } else if (p.st === 'jump') { p.u += dt / .5; p.X = p.X0 + p.d * Math.min(1, p.u); if (p.u >= 1) { const r = p.rs[p.i + 1], [a, b] = this.zone(p, r), e = 5 + s.up.shoe * 5; if (p.X > a - e && p.X < b + e) { r.fix = this.off(p, r); p.i++; ok(s, -330 + p.d * .4, r.h - 130, Math.abs(p.X - (a + b) / 2) < 26 ? '한가운데!' : ''); p.st = 'run'; p.X1 = p.X; p.u = 0; this.add(s, p); } else { p.oops++; p.st = 'miss'; p.u = 0; const bump = r.sign && p.X > r.x - 8 && p.X < r.x + r.w; no(s, 0, -40, bump ? '간판에 통!' : '매트에 퐁!'); } } }
      else if (p.st === 'run') { p.u += dt / .36; p.X = p.X1 + (this.edge(p) - p.X1) * Math.min(1, p.u); if (p.u >= 1) { p.st = 'aim'; if (p.i >= p.n) return G.done(s, 1.06 - p.oops * .075 - slow(p.t, 33, 45)); } }
      else if ((p.u += dt) > 1) { p.X = this.edge(p); p.st = 'aim'; }
      if (p.t > 58) G.done(s, p.i / p.n * .8); } },
  bike: { icon: '🏍️', tell: '하늘에 뜨면 꾹! 한 바퀴 돌고 바퀴가 아래일 때 손을 떼요',
    open(s, p) { p.n = 10; p.i = 0; p.pt = 0; p.a = 0; p.w = 0; p.road = 0; this.ramp(s, p); },
    ramp(s, p) { p.st = 'ride'; p.u = 0; p.a = 0; p.w = 0; p.spin = 0; p.big = s.cfg.v > 1.35 && (p.i % 3 === 2 || s.cfg.v > 1.7 && p.i % 3 === 1) ? 1 : 0; p.air = 1.95 - s.cfg.v * .1 + p.big * .98; },
    up(s, p) { p.spin = 0; }, down(s, p) { if (p.st === 'air') p.spin = 1; },
    step(s, p, dt) { p.road += dt * (p.st === 'land' ? 300 : 620); p.u += dt; if (p.st === 'ride') { if (p.u > 1) { p.st = 'air'; p.u = 0; p.spin = s.hold ? 1 : 0; s.ev.push({ k: 'whoosh' }); } } else if (p.st === 'air') { const go = s.hold && p.spin; p.w += ((go ? 6.3 : 0) - p.w) * Math.min(1, dt * (go ? 20 : 16)); p.a += p.w * dt; const n = Math.floor((p.a + .5) / PI2); if (n > (p.turn || 0)) s.ev.push({ k: 'plus', x: 0, y: -170, s: `${n}바퀴!` }); p.turn = n; if (p.u >= p.air) { const q = wrap(p.a), n = Math.round(p.a / PI2), need = 1 + p.big; p.good = Math.abs(q) < .8 + s.up.pad * .05; p.st = 'land'; p.u = 0; p.turn = 0; p.last = q; if (!p.good) no(s, 0, 60, '매트에 데굴!'); else if (n >= need) { p.pt++; ok(s, 0, 40, n > need ? '와! 더 돌았어요!' : '완벽 착지!'); } else { p.pt += n ? .5 : .2; s.ev.push({ k: 'plus', x: 0, y: 30, s: '더 돌아야 해요' }); } } }
      else { if (p.good) { p.a = wrap(p.a) * Math.max(0, 1 - p.u * 5); } if (p.u > (p.good ? .55 : 1.05)) { if (++p.i >= p.n) return G.done(s, p.pt / p.n * 1.1); this.ramp(s, p); } } } },
  wire: { icon: '🧗', tell: '앞으로 흔들려 줄이 빛날 때 톡! 다음 줄로 날아가요',
    open(s, p) { p.n = 16; p.i = 0; p.oops = 0; p.st = 'swing'; p.ph = -1.2; p.u = 0; p.cam = 0; p.q = []; for (let i = 0; i < 4; i++) this.rope(s, p); },
    rope(s, p) { const v = s.cfg.v, r = s.rng; p.q.push({ d: 385 + (r() - .5) * (30 + v * 30), a: v > 1.35 ? .1 + v * .11 : 0, m: r() * 6 }); },
    ang: (p, q, e = 0) => q.a * Math.sin((p.t + e) * 2.2 + q.m),
    me: p => { const a = AMP * Math.sin(p.ph); return [Math.sin(a) * LEN, AY + Math.cos(a) * LEN, a]; },
    shot(p) { const [x, y, a] = this.me(p), w = AMP * Math.cos(p.ph) * SW * LEN; return { x, y, vx: Math.cos(a) * w, vy: -Math.sin(a) * w }; },
    fly(f, dt) { f.vy += 900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; },
    touch(s, p, f, e = 0) { const q = p.q[p.i], a = this.ang(p, q, e), sx = Math.sin(a), cy = Math.cos(a), k = clamp((f.x - q.d) * sx + (f.y - AY) * cy, LEN * .55, LEN + 8); return dist(f.x, f.y, q.d + sx * k, AY + cy * k) < 44 + s.up.glove * 4; },
    good(s, p) { const f = this.shot(p); if (f.vx < 60) return false; for (let e = 0; e < 1.2; e += 1 / 60) { this.fly(f, 1 / 60); if (this.touch(s, p, f, e)) return true; if (f.y > 190) return false; } return false; },
    down(s, p) { if (p.st !== 'swing' || p.u < .12) return; p.f = this.shot(p); p.st = 'fly'; p.u = 0; s.ev.push({ k: 'whoosh' }); },
    step(s, p, dt) { p.u += dt; p.cam = Math.max(0, p.cam - dt * 1100); if (p.st === 'swing') { p.ph += SW * dt; p.can = this.good(s, p); } else if (p.st === 'fly') { p.can = false; this.fly(p.f, dt); if (this.touch(s, p, p.f)) { const q = p.q[p.i], a = this.ang(p, q); p.cam = q.d; p.i++; this.rope(s, p); p.ph = Math.asin(clamp(a / AMP, -.9, .9)); p.st = 'swing'; p.u = 0; ok(s, q.d - 260, -20, '잡았다!'); if (p.i >= p.n) return G.done(s, 1.06 - p.oops * .075 - slow(p.t, 38, 45)); } else if (p.f.y > 215) { p.st = 'mat'; p.u = 0; p.oops++; no(s, p.f.x - 260, 120, '매트에 퐁!'); } } else if (p.u > .95) { p.st = 'swing'; p.ph = -1.5; p.u = 0; }
      if (p.t > 58) G.done(s, p.i / p.n * .8); } },
  blast: { icon: '💥', tell: '깜빡이는 바닥을 피해 뛰어다니며 별을 모아요',
    open(s, p) { p.x = 0; p.y = 80; p.dir = 1; p.n = 32; p.got = 0; p.oops = 0; p.stun = 0; p.z = []; p.next = 1.6; p.wv = 0; p.a = []; for (let i = 0; i < 4; i++) this.put(s, p); },
    put(s, p) { let x, y, q = 0; do { x = -490 + s.rng() * 980; y = -140 + s.rng() * 380; } while (q++ < 30 && (dist(x, y, p.x, p.y) < 180 || p.a.some(a => dist(a.x, a.y, x, y) < 140))); p.a.push({ x, y }); },
    wave(s, p) { const v = s.cfg.v, r = s.rng, life = 1.8 - v * .39, z = []; p.wv++; if (v > 1.35 && p.wv % 2 === 0) { z.push(r() < .55 ? { k: 'col', x: clamp(p.x + (r() - .5) * 80, -440, 440), y: 50, r: 105 } : { k: 'row', x: 0, y: clamp(p.y + (r() - .5) * 60, -80, 190), r: 78 }); if (v > 1.75) z.push({ k: 'ball', x: -430 + r() * 860, y: -100 + r() * 300, r: 110 }); } else { z.push({ k: 'ball', x: p.x, y: p.y, r: 128 }); for (let i = 0; i < 1 + Math.floor(v * 1.3); i++) z.push({ k: 'ball', x: -450 + r() * 900, y: -110 + r() * 320, r: 112 }); } z.forEach(q => { q.u = life; q.L = life; }); p.z.push(...z); s.ev.push({ k: 'ask' }); p.next = 2.3 - v * .38 + r() * .4; },
    step(s, p, dt) { if (p.stun > 0) p.stun -= dt; else if (s.hold) { const a = s.hold.x - p.x, b = s.hold.y - p.y, d = Math.hypot(a, b), m = Math.min(d, (470 + s.up.shoe * 25) * dt); p.run = d > 8; if (d > 2) { p.x = clamp(p.x + a / d * m, -540, 540); p.y = clamp(p.y + b / d * m, -165, 262); if (Math.abs(a) > 8) p.dir = Math.sign(a); } } else p.run = false;
      for (const a of p.a) if (dist(a.x, a.y, p.x, p.y) < 68) { a.got = 1; p.got++; ok(s, a.x, a.y); } const k = p.a.length; p.a = p.a.filter(a => !a.got); for (let i = p.a.length; i < k && p.got + i < p.n; i++) this.put(s, p);
      if ((p.next -= dt) <= 0) this.wave(s, p); let bang = 0; for (const z of p.z) { const o = z.u; z.u -= dt; if (o > 0 && z.u <= 0) { bang = z; if (!p.stun || p.stun <= 0) if (hitZone(z, p.x, p.y)) { p.stun = 1.1; p.oops++; s.hold = null; no(s, p.x, p.y - 40, '펑! 색종이 범벅'); } } } if (bang) s.ev.push({ k: 'bang', x: bang.x, y: bang.y }); p.z = p.z.filter(z => z.u > -.45);
      if (p.got >= p.n) G.done(s, 1.06 - p.oops * .085 - slow(p.t, 32, 42)); else if (p.t > 55) G.done(s, p.got / p.n * .75); } },
  drop: { icon: '🎯', tell: '좌우로 움직여 피하고, 매트 한가운데에 내려요',
    open(s, p) { p.R = 4; p.r = 0; p.pt = 0; p.hit = 0; this.go(s, p); },
    go(s, p) { const v = s.cfg.v, r = s.rng; p.st = 'fall'; p.u = 0; p.x = 0; p.y = 0; p.V = 380 + v * 60; p.H = p.V * 5.6; p.inv = 0; p.wind = 0; p.wn = 1.4; do p.mm = r() * 6; while (Math.abs(this.mat(s, p, 5.6)) < 230); p.a = []; for (let y = 620; y < p.H - 330; y += 330 - v * 55) p.a.push({ k: r() < .55 ? 'bird' : 'ball', x: -440 + r() * 880, y, d: r() < .5 ? -1 : 1, m: r() * 6 }); },
    mat: (s, p, e = 0) => Math.sin((p.t + e) * (.55 + s.cfg.v * .17) + p.mm) * 390,
    step(s, p, dt) { const v = s.cfg.v; p.u += dt; if (p.st === 'land') { if (p.u > 1.2) { if (++p.r >= p.R) return G.done(s, p.pt / p.R * 1.06 - p.hit * .035); this.go(s, p); } return; }
      p.inv = Math.max(0, p.inv - dt); p.y += p.V * (p.inv > .8 ? .55 : 1) * dt; if (v > 1.4 && (p.wn -= dt) <= 0) { if (p.wind) { p.wind = 0; p.wn = 1 + s.rng(); } else { p.wind = s.rng() < .5 ? -1 : 1; p.wn = .9; s.ev.push({ k: 'whoosh' }); } } const px = p.x; if (s.hold) p.x += clamp(s.hold.x - p.x, -600 * dt, 600 * dt); p.x = clamp(p.x + p.wind * (90 + v * 50) * dt, -530, 530); p.lean = (p.lean || 0) * .85 + clamp((p.x - px) / dt / 600, -1, 1) * .15;
      for (const a of p.a) { if (a.k === 'bird') { a.x += a.d * (70 + v * 50) * dt; if (Math.abs(a.x) > 520) a.d = -Math.sign(a.x); } const Y = a.y - p.y + FALLY; a.Y = Y; if (!p.inv && !a.off && Math.abs(a.x - p.x) < 72 && Math.abs(Y - FALLY - 5) < 62) { a.off = 1; p.inv = 1.3; p.hit++; no(s, p.x, FALLY, a.k === 'bird' ? '새야, 미안!' : '풍선에 통!'); } }
      if (p.y >= p.H) { const d = Math.abs(p.x - this.mat(s, p)), w = s.up.pad * 5; p.mx = this.mat(s, p); p.st = 'land'; p.u = 0; p.in = d < 118 + w; if (d < 52 + w) { p.pt++; s.ev.push({ k: 'boom', x: p.x, y: 120, s: '한가운데!' }); s.combo = (s.combo || 0) + 1; } else if (p.in) { p.pt += .68; ok(s, p.x, 120, '푹신!'); } else { p.pt += .1; no(s, p.x, 120, '옆 매트에 데굴'); } } } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 촬영', moreTime: 250, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, AY, LEN, FALLY, hitZone, wrap, PI2 };
