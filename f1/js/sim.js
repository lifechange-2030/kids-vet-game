// F1 드라이버 게임의 규칙 (출발, 추월, 피트 스톱, 코너, 깃발, 막기)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { eng: [60, 120, 200], tire: [60, 120, 200], crew: [60, 120] };
// map: 위에서 본 서킷의 굽은 점(진짜 서킷을 본뜬 것이 아니라 놀이용으로 새로 그렸다), wet: 비, night: 밤
const ROUNDS = {
  aus: { say: '호주에서 시즌이 시작돼요!', e: '🦘', name: '호주', sky: '#8fdcf7', land: '#8ccf6e', map: [[-420, 180], [0, 200], [400, 170], [430, 20], [250, -40], [330, -170], [0, -190], [-120, -60], [-300, -170], [-440, -40]] },
  japan: { say: '벚꽃 핀 일본 서킷이에요', e: '🌸', name: '일본', sky: '#ffd3e2', land: '#9ad48a', map: [[-430, 150], [-150, 200], [40, 90], [220, 200], [430, 120], [400, -120], [180, -180], [60, -50], [-160, -180], [-400, -120]] },
  monaco: { say: '바닷가 도시 모나코! 길이 좁아요', e: '⛵', name: '모나코', sky: '#9fe0f0', land: '#e8c79a', map: [[-440, 60], [-300, 200], [-60, 180], [40, 60], [220, 90], [300, 210], [440, 130], [380, -60], [200, -190], [-20, -120], [-200, -190], [-380, -130]] },
  uk: { say: '영국엔 비가 와요. 조심해요!', e: '☔', name: '영국', sky: '#aab8cc', land: '#6fae78', wet: 1, map: [[-430, 190], [-60, 170], [120, 210], [420, 190], [440, -20], [260, 20], [160, -120], [340, -190], [-40, -190], [-180, -20], [-420, -80]] },
  italy: { say: '이탈리아는 쭉 뻗은 길이 많아요', e: '🍕', name: '이탈리아', sky: '#a7d8ff', land: '#7cc56c', map: [[-430, 190], [100, 210], [430, 190], [420, 40], [120, 0], [200, -170], [-100, -190], [-440, -150]] },
  sing: { say: '싱가포르는 밤에 달려요!', e: '🌃', name: '싱가포르', sky: '#2b2a63', land: '#3d4a7a', night: 1, map: [[-440, 160], [-260, 200], [-180, 60], [20, 60], [60, 200], [420, 190], [430, 0], [280, -60], [300, -190], [-60, -180], [-240, -90], [-430, -170]] },
  brazil: { say: '노래가 가득한 브라질이에요', e: '🦜', name: '브라질', sky: '#ffe08a', land: '#63bf6a', map: [[-440, 100], [-240, 200], [420, 200], [440, 40], [80, 90], [20, -30], [400, -90], [360, -190], [-160, -190], [-120, -60], [-380, -150]] },
  korea: { say: '우리나라 영암 서킷이에요!', e: '🐯', name: '영암', sky: '#b9e6ff', land: '#8fd08a', map: [[-440, 190], [180, 210], [420, 120], [300, 0], [440, -140], [220, -190], [80, -60], [-80, -180], [-240, -40], [-430, -120]] }
};
const DAYS = [
  { name: '첫 출발', time: 100, need: 4, v: 1, list: [['aus', 'start', 'race'], ['japan', 'race']], hint: '불이 모두 꺼지면 톡!' },
  { name: '빙글 코너', time: 120, need: 4, v: 1.1, list: [['italy', 'circuit', 'race'], ['monaco', 'start', 'circuit']], hint: '코너 앞에서 손을 떼요' },
  { name: '번개 피트 스톱', time: 125, need: 4, v: 1.2, list: [['brazil', 'race', 'pit'], ['korea', 'start', 'pit']], hint: '빛나는 바퀴를 톡톡!' },
  { name: '깃발을 봐요', time: 120, need: 4, v: 1.3, list: [['uk', 'flag', 'race'], ['aus', 'circuit', 'flag']], hint: '깃발마다 뜻이 달라요' },
  { name: '못 지나가!', time: 155, need: 6, v: 1.4, list: [['sing', 'race', 'block'], ['japan', 'start', 'block'], ['italy', 'pit']], hint: '뒤차가 가는 쪽을 막아요' },
  { name: '빗속의 레이스', time: 155, need: 6, v: 1.5, list: [['uk', 'race', 'pit'], ['brazil', 'flag', 'block'], ['monaco', 'circuit']], hint: '물웅덩이는 미끄러워요' },
  { name: '밤의 그랑프리', time: 155, need: 6, v: 1.6, list: [['sing', 'start', 'circuit'], ['korea', 'race', 'flag'], ['aus', 'block']], hint: '더 빨리 달려요' },
  { name: '1위를 지켜라', time: 165, need: 6, v: 1.7, list: [['italy', 'pit', 'block'], ['japan', 'race', 'circuit'], ['monaco', 'flag']], hint: '뒤차들이 바짝 따라와요' },
  { name: '마지막 추월', time: 170, need: 6, v: 1.8, list: [['brazil', 'start', 'race'], ['sing', 'pit', 'flag'], ['uk', 'circuit', 'block']], hint: '번개를 먹고 추월!' },
  { name: '월드 챔피언', time: 195, need: 7, v: 1.9, list: [['korea', 'start', 'race', 'pit'], ['monaco', 'circuit', 'block'], ['italy', 'flag', 'race']], hint: '배운 걸 모두 보여 줘요!' }
];
const endless = k => { const ids = Object.keys(ROUNDS), ps = Object.keys(PLAYS); return [0, 1, 2].map(i => { const a = (k + i * 2) % 6, b = (a + 1 + k % 3) % 6; return [ids[(k + i * 3) % 8], ps[Math.min(a, b)], ps[Math.max(a, b)]]; }); };
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -90, s: '불꽃 질주!' }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };

// 추월: 멀리 있는 것일수록 작다. z는 앞으로 남은 거리, x는 길 가운데가 0이고 끝이 ±1
const VIEW = 1500, ROADW = 470, HZ = -110, NEAR = 215;
const bend = (p, d) => Math.sin(d / 1300 + p.ph) * Math.sin(d / 3100 + p.ph * 2);
function proj(p, x, z) { const k = 1 / (1 + z / 190), far = 1 - k; return [x * ROADW * k + bend(p, p.d + 700) * 420 * far * far, HZ + (NEAR - HZ) * k, k]; }

// 코너: 점을 매끈하게 이어 같은 간격 240칸으로 나누고, 칸마다 버틸 수 있는 빠르기를 정한다
const N = 240, trackOf = {};
function track(id) {
  if (trackOf[id]) return trackOf[id]; const m = ROUNDS[id].map, raw = [], n = m.length;
  for (let i = 0; i < n; i++) { const [a, b, c, d] = [m[(i + n - 1) % n], m[i], m[(i + 1) % n], m[(i + 2) % n]]; for (let j = 0; j < 40; j++) { const t = j / 40; raw.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } }
  const L = [0]; raw.forEach((q, i) => { const r = raw[(i + 1) % raw.length]; L.push(L[i] + dist(q[0], q[1], r[0], r[1])); }); const len = L[raw.length], pts = [];
  for (let i = 0, j = 0; i < N; i++) { const w = i / N * len; while (L[j + 1] < w) j++; const u = (w - L[j]) / (L[j + 1] - L[j]), a = raw[j], b = raw[(j + 1) % raw.length]; pts.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); }
  const ang = pts.map((q, i) => { const r = pts[(i + 1) % N]; return Math.atan2(r[1] - q[1], r[0] - q[0]); }), gap = len / N;
  const cv = ang.map((_, i) => { let c = 0; for (let j = -4; j < 4; j++) { let d = ang[(i + j + 1 + N) % N] - ang[(i + j + N) % N]; d = Math.atan2(Math.sin(d), Math.cos(d)); c += d; } return Math.abs(c) / 8 / gap; });
  const lim = cv.map(c => clamp(21 / Math.sqrt(Math.max(c, 1e-5)), 130, 640)), corner = lim.map((v, i) => v < 330 && [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6].every(j => { const w = lim[(i + j + N) % N]; return w > v || w === v && j > 0; }));
  return trackOf[id] = { pts, ang, lim, corner, gap, len };
}
const BRAKE = 560, topOf = s => 400 + s.cfg.v * 60;
const limAt = (s, i) => track(s.id).lim[(i % N + N) % N] * (1 + s.up.tire * .05) * (1.1 - s.cfg.v * .04);
function safeAt(s, u) { const k = track(s.id); let v = topOf(s); for (let j = 0; j < 40; j++) v = Math.min(v, Math.sqrt(limAt(s, Math.floor(u) + j) ** 2 + 2 * BRAKE * j * k.gap)); return v; }

const FLAGS = [{ c: '#ffd23e', act: 0, name: '노란 깃발', why: '위험해요! 천천히' }, { c: '#3f8df0', act: 1, name: '파란 깃발', why: '빠른 차에게 비켜요' }, { c: '#e8433a', act: 2, name: '빨간 깃발', why: '경기를 멈춰요' }, { c: '#3fbf6a', act: 3, name: '초록 깃발', why: '이제 달려도 돼요' }];
const ACTS = [['🐢', '천천히'], ['↪️', '비켜 주기'], ['✋', '멈추기'], ['🚀', '달리기']], AX = i => -405 + i * 270, AY = 205;
const WHEEL = [[-161, -118], [-161, 118], [156, -114], [156, 114]], STEP = ['풀기', '빼기', '끼우기'], LANES = [-250, 0, 250];
const PLAYS = {
  start: { icon: '🚦', tell: '빨간불이 모두 꺼지는 순간 톡!',
    open(s, p) { p.i = 0; p.sum = 0; this.set(s, p); },
    set(s, p) { p.st = 'light'; p.c = 0; p.lit = 0; p.out = 0; p.off = 5 * .55 + .4 + s.rng() * 1.8; p.gear = 1; p.r = .3; p.d = 0; p.go = 0; },
    down(s, p) {
      if (p.st === 'light') { if (!p.out) { p.st = 'shift'; p.late = 1; no(s, 0, -40, '부정 출발! 너무 빨랐어요'); return; } const w = p.out, q = w < .38 ? 1 : w < .6 ? .75 : w < .95 ? .45 : .2; p.sum += q * .4; p.st = 'shift'; p.rt = w; q > .4 ? ok(s, 0, -40, `${w.toFixed(2)}초!`) : no(s, 0, -40, '조금 늦었어요'); return; }
      if (p.st !== 'shift' || p.go > 0) return; const e = Math.abs(p.r - .85), W = .085 + s.up.eng * .012; if (p.r < .55) return; const q = e < W ? 1 : e < W * 1.9 ? .55 : .1; this.shift(s, p, q); },
    shift(s, p, q) { p.sum += q * .1; q === 1 ? ok(s, 330, -30, '착!') : q > .3 ? s.ev.push({ k: 'plus', x: 330, y: -30, s: '좋아!' }) : no(s, 330, -30, p.r > .95 ? '늦었어요' : '아직 일러요'); p.gear++; p.r = .42; if (p.gear > 7) { p.st = 'end'; p.go = 0; } },
    step(s, p, dt) { if (p.st === 'light') { p.c += dt; p.lit = Math.min(5, Math.floor(p.c / .55)); if (p.c >= p.off) { p.lit = 0; if (!p.out) s.ev.push({ k: 'ask' }); p.out += dt; if (p.out > 2) { p.st = 'shift'; no(s, 0, -40, '출발이 늦었어요'); } } return; }
      p.d += (.3 + p.gear * .14) * dt; if (p.st === 'shift') { p.r += dt * (.52 + s.cfg.v * .1) * (1.12 - p.gear * .055); if (p.r > 1.08) this.shift(s, p, 0); return; } if ((p.go += dt) > .9) { if (++p.i >= 2) { p.i = 1; G.done(s, p.sum / 2 * 1.04); } else this.set(s, p); } } },
  race: { icon: '🏎️', tell: '손가락을 좌우로! 앞차를 피해서 제쳐요',
    open(s, p, v, r) { p.V = 620 + v * 170; p.d = 0; p.x = 0; p.to = 0; p.ph = r() * 6; p.pass = 0; p.hit = 0; p.inv = 0; p.boost = 0; p.car = []; p.bolt = []; p.pud = []; let d = 1500, last = 0; const gap = 700 - v * 35;
      for (let i = 0; i < 18; i++) { const two = v > 1.15 && r() < (v - 1) * .5, l = pick(r, [-1, 0, 1].filter(q => q !== last || r() < .3)); last = l; const ln = two ? [-1, 0, 1].filter(q => q !== l) : [l]; ln.forEach(q => p.car.push({ at: d, x: q * .62, i, c: Math.floor(r() * 5), w: r() < .3 && v > 1.4 && !two ? .12 : 0 })); if (i % 4 === 2) p.bolt.push({ at: d + gap / 2, x: pick(r, [-.62, 0, .62]) }); if (s.round.wet && i % 2) p.pud.push({ at: d + gap / 2, x: (r() * 2 - 1) * .6 }); d += gap; } p.n = p.car.length; p.end = d + 100; },
    move(s, p, x) { p.to = clamp(x / ROADW, -.92, .92); },
    step(s, p, dt) { p.boost = Math.max(0, p.boost - dt); p.inv = Math.max(0, p.inv - dt); p.slip = Math.max(0, (p.slip || 0) - dt); p.sp = p.inv > .5 ? .55 : p.boost ? 1.35 : 1; p.d += p.V * p.sp * dt; const old = p.x; p.x = clamp(p.x + (p.to - p.x) * Math.min(1, dt * (p.slip ? 2.2 : 8 + s.up.tire * 1.5)) - bend(p, p.d + 200) * .5 * dt, -.95, .95); p.lean = (p.x - old) / dt;
      for (const c of p.car) { if (c.w) c.x = clamp(c.x + Math.sin(p.t * 2.4 + c.i) * c.w * dt * 4, -.7, .7); const z = c.at - p.d; if (c.on || z > 60) continue; if (z > -50 && !p.inv && Math.abs(c.x - p.x) < .32) { c.on = 1; p.hit++; p.inv = 1.3; no(s, p.x * ROADW, 80, '쿵!'); } else if (z <= -50) { c.on = 1; if (!p.inv) { p.pass++; ok(s, c.x * ROADW, 110, p.boost ? '슝!' : ''); } } }
      for (const b of p.bolt) if (!b.on && Math.abs(b.at - p.d) < 60 && Math.abs(b.x - p.x) < .34) { b.on = 1; p.boost = 1.6 + s.up.eng * .3; s.ev.push({ k: 'ok', x: p.x * ROADW, y: 40, s: '추월 모드!' }); }
      for (const b of p.pud) if (!b.on && Math.abs(b.at - p.d) < 50 && Math.abs(b.x - p.x) < .3) { b.on = 1; p.slip = .8; s.ev.push({ k: 'plus', x: p.x * ROADW, y: 80, s: '미끌!' }); }
      if (p.d > p.end) G.done(s, p.pass / p.n * 1.06 - p.hit * .035 - (Math.abs(p.to) < .001 ? .4 : 0)); } },
  pit: { icon: '🔧', tell: '빛나는 바퀴를 톡! 다 갈면 초록불에 출발',
    open(s, p) { p.i = 0; p.sum = 0; p.best = 99; this.set(s, p); }, set(s, p) { p.c = 0; p.w = WHEEL.map((_, i) => ({ n: 0, r: .25 + i * .12 })); p.st = 'in'; p.at = .8; p.x = -1; },
    down(s, p, x, y) { if (p.st === 'work') { const i = WHEEL.findIndex(([a, b]) => dist(a, b, x, y) < 88), w = p.w[i]; if (!w || w.n > 2) return; if (w.r > 0) { s.ev.push({ k: 'tick' }); return; } w.n++; w.r = w.n > 2 ? 0 : (.34 + s.rng() * .3) * (1 - s.up.crew * .15); ok(s, x, y - 40, w.n > 2 ? '끝!' : STEP[w.n - 1]); if (p.w.every(w => w.n > 2)) { p.st = 'wait'; p.at = .35 + s.rng() * 1.1; p.green = 0; } return; }
      if (p.st === 'wait' && x > 330) { if (p.green) { this.out(s, p); } else if (!p.early) { p.early = 1; p.c += 1.5; no(s, 420, 0, '아직 빨간불이에요! +1.5초'); } } },
    out(s, p) { const par = 9.2 - s.cfg.v * 1.35 + s.up.crew * .3, q = clamp(1.05 - Math.max(0, p.c - par) / par * .95, .08, 1); p.sum += q; p.best = Math.min(p.best, p.c); p.st = 'out'; p.at = 1; p.early = 0; q > .5 ? s.ev.push({ k: 'ok', x: 0, y: -40, s: `${p.c.toFixed(1)}초!` }) : no(s, 0, -40, `${p.c.toFixed(1)}초, 더 빨리!`); },
    step(s, p, dt) { if (p.st === 'in') { p.x = -(p.at -= dt) / .8; if (p.at <= 0) { p.x = 0; p.st = 'work'; } return; } if (p.st === 'out') { p.x = (1 - (p.at -= dt)) ** 2; if (p.at <= 0) { if (++p.i >= 2) { p.i = 1; p.st = 'end'; G.done(s, p.sum / 2); } else this.set(s, p); } return; } p.c += dt; p.w.forEach(w => { w.r = Math.max(0, w.r - dt); }); if (p.st === 'wait' && !p.green && (p.at -= dt) <= 0) { p.green = .01; s.ev.push({ k: 'ask' }); } if (p.c > 24) { p.c = 24; this.out(s, p); } } },
  circuit: { icon: '🏁', tell: '꾹 누르면 달리고, 떼면 브레이크! 코너 앞에서 떼요',
    open(s, p) { p.u = 0; p.v = 0; p.spin = 0; p.spins = 0; p.good = 0; p.all = 0; p.off = 0; const k = track(s.id); p.goal = 2 * N; let t = 0; for (let i = 0; i < N; i++) t += k.gap / Math.max(60, Math.min(safeAt(s, i), topOf(s))); p.par = t * 2 * 1.32 + 1.5; },
    step(s, p, dt) { const k = track(s.id); if (p.spin > 0) { p.spin -= dt; p.v = 0; return; } p.v = clamp(p.v + (s.hold ? 330 + s.up.eng * 25 : -BRAKE) * dt, s.hold ? 0 : p.v > 60 ? 60 : 0, topOf(s)); const o = Math.floor(p.u); p.u += p.v / k.gap * dt; const i = Math.floor(p.u), L = limAt(s, i), q = k.pts[i % N]; p.hot = p.v > L * 1.02;
      if (p.v > L * 1.18) { p.spin = 1.15; p.spins++; no(s, q[0], q[1], '빙글! 너무 빨라요'); return; } for (let j = o + 1; j <= i; j++) if (k.corner[j % N]) { p.all++; if (p.v > L * .72) { p.good++; ok(s, q[0], q[1], '멋진 코너!'); } }
      if (p.u >= p.goal) G.done(s, 1.04 - Math.max(0, p.t - p.par) / p.par * 1.15 - p.spins * .03); else if (p.t > 45) G.done(s, p.u / p.goal * .4); } },
  flag: { icon: '🚩', tell: '깃발 뜻에 맞는 단추를 톡!',
    open(s, p) { p.i = 0; p.n = 13; p.sum = 0; p.gap = .5; p.q = []; while (p.q.length < p.n) { const a = Math.floor(s.rng() * 4); if (a !== p.q[p.q.length - 1]) p.q.push(a); } p.c = 0; p.T = 3.1 - s.cfg.v * .75; },
    next(s, p) { p.i++; p.gap = .55; p.c = 0; },
    down(s, p, x, y) { if (p.gap > 0 || p.i >= p.n || Math.abs(y - AY) > 85) return; const i = [0, 1, 2, 3].find(i => Math.abs(AX(i) - x) < 125); if (i === undefined) return; const f = FLAGS[p.q[p.i]]; p.pick = i; if (f.act === i) { p.sum += p.c < p.T * .55 ? 1 : .85; ok(s, x, 90); } else no(s, 0, 60, f.why); p.last = f; this.next(s, p); },
    step(s, p, dt) { if (p.gap > 0) { if ((p.gap -= dt) <= 0 && p.i >= p.n) { p.i = p.n - 1; p.gap = 9; G.done(s, p.sum / p.n * 1.08); } return; } if ((p.c += dt) > p.T) { p.last = FLAGS[p.q[p.i]]; no(s, 0, 60, p.last.why); this.next(s, p); } } },
  block: { icon: '🛡️', tell: '뒤차가 파고드는 길을 먼저 막아요',
    open(s, p) { p.i = 0; p.n = 11; p.got = 0; p.l = 1; p.x = 0; p.rl = 1; p.rx = 0; p.ry = 250; this.set(s, p); },
    set(s, p) { const o = [0, 1, 2].filter(l => l !== p.l); p.st = 'aim'; p.aim = pick(s.rng, o); p.T = 1.36 - s.cfg.v * .36; p.c = 0; p.fake = s.cfg.v > 1.35 && s.rng() < .35 ? pick(s.rng, [0, 1, 2].filter(l => l !== p.aim)) : -1; p.rl = p.fake < 0 ? p.aim : p.fake; },
    down(s, p, x) { this.move(s, p, x); }, move(s, p, x) { p.l = [0, 1, 2].reduce((a, b) => Math.abs(LANES[b] - x) < Math.abs(LANES[a] - x) ? b : a); },
    step(s, p, dt) { p.x += (LANES[p.l] - p.x) * Math.min(1, dt * (13 + s.up.eng)); p.rx += (LANES[p.rl] - p.rx) * Math.min(1, dt * 12); p.c += dt;
      if (p.st === 'aim') { if (p.fake >= 0 && p.c > p.T * .45) { p.fake = -1; p.rl = p.aim; p.c = p.T * .22; s.ev.push({ k: 'tick', up: 1 }); } if (p.c > p.T) { p.st = 'go'; p.c = 0; } return; }
      if (p.st === 'go') { p.ry = 250 - p.c * 640; if (p.ry < 95 && Math.abs(p.x - p.rx) < 105) { p.got++; p.st = 'back'; p.c = 0; ok(s, p.x, 40, '막았다!'); } else if (p.ry < -330) { p.st = 'back'; p.c = 0; p.ry = 420; no(s, p.rx, -60, '앗, 지나갔어요'); } return; }
      p.ry += (250 - p.ry) * Math.min(1, dt * 7); if (p.c > .45) { if (++p.i >= p.n) { p.i = p.n - 1; p.c = -9; G.done(s, p.got / p.n * 1.06); } else this.set(s, p); } } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '챔피언 시즌', moreTime: 175, endless });
if (typeof module !== 'undefined') module.exports = { G, ROADW, VIEW, N, track, safeAt, FLAGS, ACTS, AX, AY, WHEEL, LANES };
