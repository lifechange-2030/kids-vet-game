// 화산학자 게임의 규칙 (지진계 읽기, 가스 재기, 돌 모으기, 용암 길 막기, 마을에 알리기)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { digger: [60, 120, 200], drone: [60, 120, 200], radio: [60, 120] }, CHEER = '최고의 화산학자!';
// care: 이 부탁에 맞는 놀이와 차례(살피기 → 알리기 → 막기), main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람
const ROUNDS = {
  village: { say: '용암이 마을로 내려와요! 길을 돌려 줘요!', e: '🏘️', name: '산 아래 마을', look: 0, bg: '#ffd9c2', care: ['lava'], main: 'lava' },
  lab: { say: '땅이 흔들려요! 지진계를 봐 주세요!', e: '📈', name: '흔들리는 산', look: 1, bg: '#d5e6fb', care: ['seis', 'alert'], main: 'seis' },
  museum: { say: '박물관에 화산 돌을 전시하고 싶어요!', e: '🏛️', name: '화산 돌 전시', look: 2, bg: '#e9e0d2', care: ['rocks'], main: 'rocks' },
  smoke: { say: '산에서 연기가 자꾸 나와요!', e: '☁️', name: '연기 나는 산', look: 3, bg: '#dfe6ee', care: ['gas', 'alert'], main: 'gas' },
  island: { say: '화산섬의 돌과 가스를 조사해 주세요!', e: '🏝️', name: '화산섬', look: 4, bg: '#c9efe8', care: ['gas', 'rocks'], main: 'rocks' },
  towns: { say: '산이 여러 개예요. 함께 지켜봐 줘요!', e: '🚨', name: '세 산 마을', look: 5, bg: '#ffe0e4', care: ['seis', 'alert'], main: 'alert' },
  orange: { say: '땅이 흔들리더니 용암이 귤 마을로 와요!', e: '🍊', name: '귤 마을', look: 1, bg: '#ffe8ba', care: ['seis', 'lava'], main: 'lava' },
  giant: { say: '커다란 화산이 깨어났어요!', e: '🌋', name: '커다란 화산', look: 4, bg: '#ffcbb5', care: ['seis', 'gas', 'alert', 'lava'], main: 'lava' }
};
const DAYS = [
  { name: '첫 용암', time: 110, need: 4, v: 1, list: [['village', 'lava'], ['museum', 'rocks']], hint: '둑을 비스듬히 그어요' },
  { name: '떨리는 땅', time: 115, need: 4, v: 1.1, list: [['lab', 'seis'], ['towns', 'alert']], hint: '큰 떨림이 지나는 동안 꾹!' },
  { name: '연기 나는 산', time: 140, need: 4, v: 1.2, list: [['smoke', 'gas'], ['orange', 'seis', 'lava']], hint: '꾹 누르면 드론이 올라가요' },
  { name: '화산섬', time: 145, need: 4, v: 1.3, list: [['island', 'gas', 'rocks'], ['towns', 'alert']], hint: '진한 연기 속을 날아요' },
  { name: '뜨거운 돌', time: 185, need: 6, v: 1.42, list: [['museum', 'rocks'], ['lab', 'seis', 'alert'], ['village', 'lava']], hint: '빨간 돌은 식은 다음에!' },
  { name: '조용해진 산', time: 190, need: 6, v: 1.55, list: [['towns', 'seis', 'alert'], ['smoke', 'gas'], ['museum', 'rocks']], hint: '다시 잠잠해지는 산도 있어요' },
  { name: '새 구멍', time: 190, need: 6, v: 1.68, list: [['orange', 'seis', 'lava'], ['island', 'rocks'], ['smoke', 'gas']], hint: '용암이 두 곳에서 나와요' },
  { name: '재 구름', time: 200, need: 6, v: 1.8, list: [['smoke', 'gas', 'alert'], ['village', 'lava'], ['museum', 'rocks']], hint: '까만 재 구름은 피해요' },
  { name: '바쁜 탐험대', time: 215, need: 6, v: 1.9, list: [['lab', 'seis', 'alert'], ['island', 'gas', 'rocks'], ['orange', 'lava']], hint: '모두 빨라졌어요' },
  { name: '커다란 화산', time: 260, need: 7, v: 1.96, list: [['giant', 'seis', 'gas', 'lava'], ['towns', 'alert'], ['island', 'gas', 'rocks']], hint: '모두를 지켜 줘요!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };

// ── 용암: 칸마다 땅 높이(T), 둑(W), 용암 두께(L)가 있고, 높은 칸에서 낮은 칸으로 진짜로 흐른다 ──
const GW = 46, GH = 20, GC = 23, GX0 = -529, GY0 = -196, WALL = 2.7, STICK = .7, SEA = GY0 + GH * GC;
const cellX = c => GX0 + (c + .5) * GC, cellY = r => GY0 + (r + .5) * GC;
function hill(rng, v) {
  const two = v > 1.6, side = rng() < .5 ? -1 : 1, T = new Float32Array(GW * GH), vents = [], towns = [];
  const x1 = two ? -side * (230 + rng() * 60) : side * (40 + rng() * 210); towns.push(x1); vents.push({ x: clamp(x1 * .5 + (rng() - .5) * 160, -260, 260), t: 0 }); if (two) { const x2 = side * (230 + rng() * 60); towns.push(x2); vents.push({ x: clamp(x2 * .6 + (rng() - .5) * 120, -300, 300), t: 3.2 }); } else if (v > 1.38) towns.push(-side * 330);
  const a = rng() * 6, b = rng() * 6; for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) { const u = r / GH, x = cellX(c); let h = -r * 1.0 + Math.sin(x * .021 + a + r * .2) * .16 + Math.sin(r * .8 + x * .013 + b) * .16; vents.forEach((w, i) => { const cx = w.x + (towns[i] - w.x) * u + Math.sin(u * 7 + a) * 26 * (1 - u); h -= .9 * Math.max(0, 1 - Math.abs(x - cx) / 95); }); T[r * GW + c] = h; }
  return { sea: 0, T, W: new Uint8Array(GW * GH), L: new Float32Array(GW * GH), vents, houses: towns.flatMap((x, i) => [-62, 0, 62].map((d, j) => ({ x: x + d, y: 212 + (j % 2 ? 14 : 0), town: i, hit: 0 }))), towns };
}
function flow(m, dt) {
  const { T, W, L } = m, D = m.D || (m.D = new Float32Array(GW * GH)), K = Math.min(.45, dt * 7); D.fill(0);
  const drop = (h, j) => { const q = h - T[j] - W[j] * WALL - L[j]; return q < .22 ? 0 : q; }; // 이웃보다 얼마나 높은가
  for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) {
    const i = r * GW + c, l = L[i]; if (l <= STICK) continue; const h = T[i] + W[i] * WALL + l, low = r === GH - 1; // STICK보다 얇은 용암은 끈끈해서 멈춘다
    const a = c > 0 ? drop(h, i - 1) : 0, b = c < GW - 1 ? drop(h, i + 1) : 0, u = r > 0 ? drop(h, i - GW) : 0, d = low ? 1.5 : drop(h, i + GW), sum = a + b + u + d; if (!sum) continue;
    const out = (l - STICK) * K * Math.min(1.6, sum), q = out / sum; D[i] -= out; if (a) D[i - 1] += q * a; if (b) D[i + 1] += q * b; if (u) D[i - GW] += q * u; if (low) m.sea += q * d; else if (d) D[i + GW] += q * d;
  }
  for (let i = 0; i < L.length; i++) L[i] += D[i];
}
const cellAt = (x, y) => { const c = Math.floor((x - GX0) / GC), r = Math.floor((y - GY0) / GC); return c < 0 || r < 0 || c >= GW || r >= GH ? -1 : r * GW + c; };

// ── 지진계: 종이가 왼쪽으로 흐른다. 잡는 줄은 x = READ ──
const READ = -190, PEN = 440, WAVE = { big: 78, wind: 22, foot: 30 };
// t초에 그려진 떨림의 세기(0~1에 높이를 곱한 값)와 모양
function shiver(list, t) { let a = 3; for (const e of list) { const u = (t - e.t) / e.len; if (u < 0 || u > 1) continue; a += e.k === 'big' ? WAVE.big * Math.min(1, u * 5) * Math.pow(1 - u, .7) * 1.15 : e.k === 'wind' ? WAVE.wind * Math.sin(u * Math.PI) : Math.abs((u * 4) % 1 - .5) < .13 ? WAVE.foot : 0; } return a; }
// ── 돌: 세 단 비탈을 굴러간다 ──
const SHELF = [-18, 114, 246], STONE = { bas: { v: 1, hop: 16, n: '현무암' }, obs: { v: 1.3, hop: 7, n: '흑요석' }, pum: { v: .78, hop: 48, n: '부석' }, peb: { v: 1.05, hop: 12, n: '강돌' } };
// ── 산 ──
const TURN = Math.PI * 2, PEAK = [-370, 0, 370], HORN = 196;

const PLAYS = {
  seis: { icon: '📈', tell: '큰 떨림이 노란 줄을 지나는 동안 꾹! 지나가면 떼요',
    open(s, p, v) { const r = s.rng; p.two = v > 1.38; p.list = [[], []]; p.n = 8; let t = 3.4; for (let i = 0; i < p.n; i++) { const row = p.two ? Math.floor(r() * 2) : 0, len = .95 + r() * 1.05; if (r() < .25 + v * .22) { const k = r() < .5 ? 'wind' : 'foot', w = .9 + r() * .7; p.list[row].push({ k, t, len: w }); t += w + .35; } p.list[row].push({ k: 'big', t, len, got: 0 }); if (p.two && r() < .6) p.list[1 - row].push({ k: pick(r, ['wind', 'foot']), t: t + .1, len: 1.1 }); t += len + 1.25 - v * .28 + r() * .5; } p.end = t + .4; p.sum = p.list.flat().reduce((a, e) => a + (e.k === 'big' ? e.len : 0), 0); p.hit = 0; p.extra = 0; p.row = -1; },
    speed: s => 150 + s.cfg.v * 42, Y: (p, i) => p.two ? i ? 170 : -60 : 50, rowAt: (p, y) => p.two ? y > 55 ? 1 : 0 : 0,
    down(s, p, x, y) { p.row = this.rowAt(p, y); s.ev.push({ k: 'grab' }); }, up(s, p) { p.row = -1; },
    step(s, p, dt) { const g0 = .1 + s.up.radio * .03; p.on = -1; p.list.forEach((l, i) => { const e = l.find(e => e.k === 'big' && p.t >= e.t - g0 && p.t <= e.t + e.len + g0); if (e) { p.on = i; if (p.row === i && p.t >= e.t && p.t <= e.t + e.len) { e.got += dt; p.hit += dt; } } for (const q of l) if (q.k === 'big' && !q.end && p.t > q.t + q.len) { q.end = 1; const u = q.got / q.len; if (u > .62) ok(s, READ, this.Y(p, i) - 60, u > .88 ? '딱 맞아요!' : '잡았다!'); else no(s, READ, this.Y(p, i) - 60, '놓쳤어요'); } }); if (p.row >= 0 && p.on !== p.row) { p.extra += dt; const q = p.list[p.row].find(e => e.k !== 'big' && p.t > e.t && p.t < e.t + e.len); if (q && !q.no) { q.no = 1; no(s, READ, this.Y(p, p.row) - 60, q.k === 'wind' ? '바람이에요' : '코끼리 발소리예요'); } } if (p.t > p.end) G.done(s, p.hit / p.sum * 1.17 - p.extra / p.sum * .7); } },

  gas: { icon: '🛸', tell: '꾹 누르면 위로, 떼면 아래로! 진한 연기 속을 날아요',
    open(s, p, v) { p.T = 24; p.y = 200; p.vy = 0; p.sum = 0; p.n = 0; p.a = s.rng() * 6; p.b = s.rng() * 6; p.out = 0; p.gust = []; p.ash = []; for (let t = 5 + s.rng(); t < p.T - 2; t += 4.6 - v * .7 + s.rng() * 1.4) p.gust.push({ t, d: s.rng() < .5 ? -1 : 1 }); if (v > 1.38) for (let t = 7; t < p.T - 2; t += 4 + s.rng() * 1.5) p.ash.push({ t, d: s.rng() < .5 ? -1 : 1 }); },
    X: -300, V: 210, mid(s, p, t) { const v = s.cfg.v, q = .5 + v * .22; return 30 + Math.sin(t * q + p.a) * 105 + Math.sin(t * q * 1.9 + p.b) * 42; }, half: s => 76 - s.cfg.v * 8 + s.up.drone * 4,
    step(s, p, dt) { const A = 620; p.vy += (s.hold ? -A : A * .8) * dt; const q = p.gust.find(q => p.t > q.t && p.t < q.t + .8); p.wind = q ? q.d : 0; if (q) { p.vy += q.d * (240 + s.cfg.v * 90) * dt; if (!q.on) { q.on = 1; s.ev.push({ k: 'whoosh' }); } } p.vy *= Math.pow(.2, dt); p.vy = clamp(p.vy, -290, 290); p.y += p.vy * dt; if (p.y > 262) { p.y = 262; p.vy = Math.min(0, p.vy); } if (p.y < -215) { p.y = -215; p.vy = Math.max(0, p.vy); } p.out = Math.max(0, p.out - dt);
      for (const a of p.ash) { const x = this.X + (a.t - p.t) * this.V, y = this.ashY(s, p, a); if (!a.hit && dist(x, y, this.X, p.y) < 62) { a.hit = 1; p.out = 1.1; no(s, this.X, p.y, '재 구름이에요!'); } } if (p.t < 1.6) return; const d = Math.abs(p.y - this.mid(s, p, p.t)), h = this.half(s); p.n += dt; p.read = p.out > 0 ? 0 : clamp(1.25 - d / h * .55, 0, 1); if (p.out <= 0 && d < h) { p.sum += dt; if (Math.floor(p.sum / 2.5) !== Math.floor((p.sum - dt) / 2.5)) ok(s, this.X + 30, p.y - 40, '쟀다!'); } if (p.t >= p.T) G.done(s, p.sum / p.n * 1.28 - .02); },
    ashY(s, p, a) { return this.mid(s, p, a.t) + a.d * (this.half(s) + 8); } },

  rocks: { icon: '🔨', tell: '부탁받은 돌만 톡톡! 구르는 돌을 집어요',
    open(s, p, v) { p.R = 3; p.r = 0; p.wrong = 0; p.a = []; p.next = 0; p.gap = 0; p.fly = []; this.card(s, p); },
    card(s, p) { const n = 3 + p.r + (s.cfg.v > 1.38 ? 1 : 0), K = shuffle(s.rng, ['bas', 'obs', 'pum']).slice(0, p.r || s.cfg.v > 1.38 ? 3 : 2); p.need = {}; K.forEach(k => p.need[k] = 1); for (let i = K.length; i < n; i++) p.need[pick(s.rng, K)]++; p.all = { ...p.need }; },
    hot: a => a.hot > 0, y: a => a.y0 - 40 - Math.abs(Math.sin(a.x / (a.k === 'pum' ? 105 : 62) + a.ph)) * STONE[a.k].hop,
    down(s, p, x, y) { s.hold = null; if (p.gap > 0) return; const a = p.a.filter(a => dist(x, y, a.x, this.y(a)) < 70 + s.up.digger * 3).sort((a, b) => dist(x, y, a.x, this.y(a)) - dist(x, y, b.x, this.y(b)))[0]; if (!a) return; const X = a.x, Y = this.y(a); if (a.hot > 0) { p.wrong++; no(s, X, Y, '아직 뜨거워요!'); return; } p.a = p.a.filter(b => b !== a); if (!p.need[a.k]) { p.wrong++; no(s, X, Y, a.k === 'peb' ? '강돌은 화산 돌이 아니에요' : `${STONE[a.k].n}은 이제 됐어요`); return; } p.need[a.k]--; p.fly.push({ k: a.k, x: X, y: Y, u: 0 }); ok(s, X, Y, `${STONE[a.k].n}!`); if (Object.values(p.need).every(n => !n)) { p.gap = .9; s.ev.push({ k: 'boom', x: 0, y: -40, s: '다 모았어요!' }); } },
    step(s, p, dt) { const v = s.cfg.v; for (const a of p.a) { a.x += a.vx * dt; a.hot = Math.max(0, a.hot - dt); } p.a = p.a.filter(a => Math.abs(a.x) < 690); for (const f of p.fly) f.u += dt * 2.4; p.fly = p.fly.filter(f => f.u < 1); if ((p.next -= dt) <= 0) { p.next = .95 - v * .18; const want = Object.keys(p.need).filter(k => p.need[k]), k = want.length && ((p.dry = (p.dry || 0) + 1) > 2 || s.rng() < .36) ? (p.dry = 0, pick(s.rng, want)) : pick(s.rng, ['bas', 'obs', 'pum', 'peb']), i = p.last = (((p.last ?? 0) + 1 + Math.floor(s.rng() * 2)) % 3), d = i % 2 ? -1 : 1; p.a.push({ k, x: -d * 670, y0: SHELF[i], vx: d * (128 + v * 62) * STONE[k].v, ph: s.rng() * 3, hot: v > 1.38 && s.rng() < .55 ? 1.5 + s.rng() * 1.1 : 0 }); }
      if (p.gap > 0 && (p.gap -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, 1.06 - Math.max(0, p.wrong - 1) * .1 - slow(p.t, 24 + (v > 1.38 ? 7 : 0), 46)); this.card(s, p); } if (p.t > 58) { const n = o => Object.values(o).reduce((a, b) => a + b, 0); G.done(s, (p.r + 1 - n(p.need) / n(p.all)) / p.R * .8 - Math.max(0, p.wrong - 1) * .1); } } },

  lava: { icon: '🌋', tell: '손가락으로 둑을 쭉! 용암을 마을 옆으로 돌려요',
    open(s, p, v) { p.R = 2; p.r = 0; p.lost = 0; p.all = 0; this.site(s, p); },
    site(s, p) { p.m = hill(s.rng, s.cfg.v); p.u = 0; p.all += p.m.houses.length; p.dirt = this.cap(s); p.gap = 0; p.last = null; p.safe = 0; },
    cap: s => 40 + s.up.digger * 4, WAIT: 2.6, pour: s => 7.5 + s.cfg.v * 1.1, LONG: s => 15,
    down(s, p, x, y) { p.last = [x, y]; this.dig(s, p, x, y); }, move(s, p, x, y) { if (p.last) this.dig(s, p, x, y); }, up(s, p) { p.last = null; },
    dig(s, p, x, y) { if (p.gap > 0) return; const [a, b] = p.last, n = Math.max(1, Math.ceil(dist(a, b, x, y) / 8)); p.last = [x, y]; for (let q = 1; q <= n; q++) { const X = a + (x - a) * q / n, Y = b + (y - b) * q / n; for (let r = -1; r < 2; r++) for (let c = -1; c < 2; c++) { const i = cellAt(X + c * GC, Y + r * GC); if (i < 0 || i >= GW * (GH - 3) || i < GW * 2 || p.m.W[i] || dist(cellX(i % GW), cellY(i / GW | 0), X, Y) > 17) continue; if (p.dirt < 1) { if (!p.empty) { p.empty = 1; no(s, X, Y, '흙이 모자라요'); } return; } p.m.W[i] = 1; p.dirt--; if (q % 3 === 0) s.ev.push({ k: 'dab', x: X, y: Y }); } } },
    step(s, p, dt) { const m = p.m; if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, 1 - p.lost / p.all * 1.35 * (p.all / (p.R * 3))); this.site(s, p); } return; } p.u += dt; p.dirt = Math.min(this.cap(s), p.dirt + dt * 3.4); if (p.dirt > 6) p.empty = 0; const t = p.u - this.WAIT; if (t > 0) { for (const w of m.vents) if (t > w.t && t < w.t + this.pour(s)) { if (!w.on) { w.on = 1; s.ev.push({ k: 'whoosh' }); if (w.t) s.ev.push({ k: 'plus', x: w.x, y: -150, s: '새 구멍이 열렸어요!' }); } for (const d of [-2, -1, 0, 1, 2]) m.L[cellAt(w.x + d * GC, GY0 + GC * 1.5)] += dt * (1.9 + s.cfg.v * .35); } flow(m, dt); flow(m, dt); }
      for (const h of m.houses) if (!h.hit) for (const d of [-14, 14]) if (m.L[cellAt(h.x + d, h.y)] > .3 && !h.hit) { h.hit = 1; p.lost++; no(s, h.x, h.y - 30, '빈집에 닿았어요'); } if (t > this.LONG(s)) { p.gap = 1.1; s.hold = null; p.last = null; const k = m.houses.filter(h => h.hit).length; if (!k) s.ev.push({ k: 'boom', x: 0, y: -40, s: '마을을 지켰어요!' }); } } },

  alert: { icon: '🚨', tell: '불 세 개가 다 켜진 산의 사이렌을 빙글빙글 돌려요!',
    open(s, p, v) { p.n = v < 1.25 ? 6 : 8; p.ok = 0; p.late = 0; p.wrong = 0; p.done = 0; p.m = PEAK.map((x, i) => ({ x, on: 0, t: .6 + i * 1.5 + s.rng(), g: 0, st: 'up', u: 0 })); if (v < 1.25) p.m[1].st = 'off'; p.g = null; },
    fuse: s => 7.2 - s.cfg.v * 1.3, turn: s => TURN * (1.7 - s.up.radio * .1), gap: (s, r) => (1.9 + r() * 1.5) / (.75 + s.cfg.v * .3),
    down(s, p, x, y) { const m = p.m.find(m => m.st !== 'off' && dist(x, y, m.x, HORN) < 135); p.g = m || null; if (m) p.an = Math.atan2(y - HORN, x - m.x); },
    move(s, p, x, y) { const m = p.g; if (!m || m.st === 'run' || m.st === 'boom') return; const a = Math.atan2(y - HORN, x - m.x), d = Math.atan2(Math.sin(a - p.an), Math.cos(a - p.an)); p.an = a; if (dist(x, y, m.x, HORN) < 18 || Math.abs(d) > 1.6) return; m.g += d; m.spin = (m.spin || 0) + d; if (Math.abs(m.g) < this.turn(s)) { if (Math.floor(Math.abs(m.g) / 1.2) !== Math.floor(Math.abs(m.g - d) / 1.2)) s.ev.push({ k: 'tick', up: m.on > 2 }); return; } m.g = 0; if (m.on > 2) { p.ok++; p.done++; m.st = 'run'; m.u = 0; ok(s, m.x, 60, '모두 대피!'); } else { p.wrong++; no(s, m.x, 60, '아직 괜찮아요'); } }, up(s, p) { p.g = null; },
    step(s, p, dt) { const v = s.cfg.v, r = s.rng; for (const m of p.m) { m.u += dt; if (m !== p.g) m.g *= Math.pow(.35, dt); if (m.st === 'off') continue; if (m.st === 'run' || m.st === 'boom') { if (m.u > 2.6) Object.assign(m, { st: 'up', on: 0, u: 0, g: 0, t: this.gap(s, r), calm: 0 }); continue; } if ((m.t -= dt) > 0) continue;
        if (m.st === 'down') { m.on--; m.t = .5; if (m.on <= 0) Object.assign(m, { st: 'up', on: 0, t: this.gap(s, r) }); continue; } if (m.on < 3) { if (m.on === 2 && v > 1.5 && !m.calm && r() < .4) { m.st = 'down'; m.calm = 1; m.t = .4; s.ev.push({ k: 'plus', x: m.x, y: 20, s: '잠잠해졌어요' }); continue; } m.on++; m.t = m.on === 3 ? this.fuse(s) : this.gap(s, r); s.ev.push(m.on === 3 ? { k: 'ask' } : { k: 'tick' }); } else { m.st = 'boom'; m.u = 0; m.g = 0; p.late++; p.done++; no(s, m.x, 40, '조금 늦었어요!'); } }
      if (p.done >= p.n || p.t > 60) { p.wait = (p.wait || 0) + dt; if (p.wait > 1) G.done(s, p.ok / p.n * 1.16 - p.wrong * .09); } } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 탐험', moreTime: 220, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, GW, GH, GC, GX0, GY0, WALL, SEA, cellX, cellY, cellAt, hill, flow, READ, PEN, shiver, SHELF, STONE, PEAK, HORN, STICK };
