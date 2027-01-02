// 아이스크림 가게 사장 게임의 규칙 (휘휘 젓기, 콘 굽기, 높이 쌓기, 토핑 뿌리기, 녹기 전에, 줄 듯 말 듯). 쉬운 편이다
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { scoop: [60, 120, 200], shaker: [60, 120, 200], fridge: [60, 120] }, CHEER = '최고의 아이스크림!';
const TASTE = [['바닐라', '#fff0bd', '#f4d98a'], ['딸기', '#ff9ec0', '#f2719f'], ['초코', '#96613f', '#744628'], ['민트', '#92e6c8', '#5fcaa5'], ['소다', '#86c9f8', '#57a8e6']];
// care: 이 부탁에 맞는 놀이와 차례(젓기 → 콘 → 쌓기 → 토핑 → 건네기), main: 꼭 들어가야 하는 놀이, f: 젓는 맛, look: 부탁하는 사람
const ROUNDS = {
  tower: { say: '콘 위에 높이높이 쌓아 주세요!', e: '🍦', name: '높은 탑 콘', f: 0, look: 0, bg: '#ffe7c4', care: ['cone', 'stack'], main: 'stack' },
  berry: { say: '딸기 아이스크림을 만들어 주세요!', e: '🍓', name: '딸기 맛', f: 1, look: 5, bg: '#ffd9e5', care: ['churn', 'topping'], main: 'churn' },
  crisp: { say: '바삭바삭한 콘이 먹고 싶어요!', e: '🧇', name: '바삭한 콘', f: 2, look: 3, bg: '#fbe0c0', care: ['cone', 'serve'], main: 'cone' },
  sprinkle: { say: '토핑을 골고루 듬뿍 뿌려 주세요!', e: '🍨', name: '토핑 듬뿍', f: 0, look: 2, bg: '#e6dcfb', care: ['stack', 'topping'], main: 'topping' },
  beach: { say: '너무 더워요! 녹기 전에 주세요!', e: '🏖️', name: '바닷가 가게', f: 4, look: 1, bg: '#cdeeff', care: ['churn', 'serve'], main: 'serve' },
  mint: { say: '시원한 민트 맛을 만들어 주세요!', e: '🌿', name: '민트 맛', f: 3, look: 4, bg: '#d3f5e6', care: ['churn', 'stack'], main: 'churn' },
  birth: { say: '생일 탑을 쌓고 예쁘게 뿌려 줘요!', e: '🎂', name: '생일 탑', f: 1, look: 2, bg: '#ffd6d6', care: ['stack', 'topping'], main: 'stack' },
  fest: { say: '여름 잔치예요! 얼른 나눠 주세요!', e: '🎉', name: '여름 잔치', f: 4, look: 0, bg: '#fff0b0', care: ['churn', 'cone', 'stack', 'topping', 'serve'], main: 'serve' },
  turkey: { say: '터키 아저씨처럼 줄 듯 말 듯 해 주세요!', e: '🔔', name: '터키 아저씨', f: 0, look: 3, bg: '#ffdcc2', care: ['churn', 'tease'], main: 'tease' }
};
const DAYS = [
  { name: '가게 여는 날', time: 140, need: 3, v: 1, list: [['tower', 'stack'], ['berry', 'churn']], hint: '콘 위에서 손을 떼요' },
  { name: '터키 아저씨', time: 140, need: 3, v: 1.05, list: [['turkey', 'tease'], ['sprinkle', 'topping']], hint: '손을 뻗으면 쏙 빼요' },
  { name: '더운 날', time: 150, need: 3, v: 1.1, list: [['beach', 'serve'], ['tower', 'cone', 'stack']], hint: '생각 풍선을 봐요' },
  { name: '민트의 날', time: 150, need: 3, v: 1.16, list: [['mint', 'churn', 'stack'], ['sprinkle', 'topping']], hint: '동그랗게 휘휘 저어요' },
  { name: '생일잔치', time: 215, need: 5, v: 1.24, list: [['birth', 'stack', 'topping'], ['beach', 'serve'], ['crisp', 'cone']], hint: '생일 축하해요!' },
  { name: '두 겹 아이스크림', time: 215, need: 5, v: 1.32, list: [['beach', 'churn', 'serve'], ['sprinkle', 'topping'], ['turkey', 'tease']], hint: '위아래 맛을 잘 봐요' },
  { name: '거꾸로 휘휘', time: 215, need: 5, v: 1.4, list: [['berry', 'churn', 'topping'], ['crisp', 'cone'], ['birth', 'stack']], hint: '화살표 쪽으로 저어요' },
  { name: '바람 부는 날', time: 220, need: 5, v: 1.48, list: [['tower', 'cone', 'stack'], ['turkey', 'churn', 'tease'], ['beach', 'serve']], hint: '탑이 더 흔들려요' },
  { name: '바쁜 주말', time: 225, need: 5, v: 1.55, list: [['sprinkle', 'stack', 'topping'], ['crisp', 'cone', 'serve'], ['berry', 'churn']], hint: '손님이 많아요' },
  { name: '여름 잔치', time: 290, need: 6, v: 1.62, list: [['fest', 'churn', 'topping', 'serve'], ['tower', 'cone', 'stack'], ['turkey', 'tease']], hint: '모두 모두 모였어요!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 9], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const BOWL = [0, 45], TUB = [[-485, -40], [-305, -40], [-485, 150], [-305, 150]], CX0 = 110, RIM = 138, UP = 62; // 통의 가운데, 맛 통, 콘의 가로 자리와 입구 높이, 한 덩이 높이
const IRON = [[-430, 10], [-130, 10]], BOARD = [330, 55], GOLD = [3.6, 8], goldEnd = s => GOLD[1] - (s.cfg.v - 1) * 3.6 + s.up.fridge * .4; // 와플 기계, 마는 판, 노릇한 때(초)
const TOP = [[450, -165], [450, -40], [450, 85], [450, 210]], TNAME = ['별사탕', '초코칩', '땅콩', '젤리'];
// 토핑을 뿌릴 모양. 동그라미 [x, y, 반지름]을 모은 것
const SHAPES = [[[0, 30, 165]], [[-95, 75, 112], [95, 75, 112]], [[-112, 92, 104], [112, 92, 104], [0, -52, 104]]];
const LINE = [-330, -40, 250], SLOT = [[-390, 232], [-130, 232], [130, 232], [390, 232]];
const ZONE = [170, 15, 135], REST = [318, 82], PALM = [262, 120]; // 콘을 내밀 자리, 손님 손이 쉬는 자리, 두 손을 모아 받는 자리
const PLAYS = {
  churn: { icon: '🌀', tell: '동그라미를 그리며 휘휘! 너무 빠르지도 느리지도 않게',
    open(s, p, v) { p.R = 2; p.r = 0; p.u = 0; p.good = 0; p.n = 0; p.w = 0; p.a = null; p.spin = 0; p.dir = 0; p.turn = 6; p.ice = []; p.next = 2; p.gap = 0; p.crush = 0; },
    move(s, p, x, y) { const r = dist(x, y, ...BOWL); if (p.gap > 0 || r < 30 || r > 340) { p.a = null; return; } const a = Math.atan2(y - BOWL[1], x - BOWL[0]); if (p.a !== null) { let d = a - p.a; d = Math.atan2(Math.sin(d), Math.cos(d)); p.da = (p.da || 0) + d; } p.a = a; const R = clamp(r, 60, 165); p.px = BOWL[0] + Math.cos(a) * R; p.py = BOWL[1] + Math.sin(a) * R; for (const c of p.ice) if (!c.gone && Math.abs(Math.atan2(Math.sin(a - c.a), Math.cos(a - c.a))) < .35) { c.gone = 1; p.crush++; ok(s, BOWL[0] + Math.cos(c.a) * 170, BOWL[1] + Math.sin(c.a) * 170, '사각!'); } p.ice = p.ice.filter(c => !c.gone); },
    up(s, p) { p.a = null; },
    zone: p => p.w < 1.9 ? -1 : p.w > 8 ? 1 : 0,
    step(s, p, dt) { const v = s.cfg.v; if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, .5 + p.good / p.n * .6 - slow(p.t, 50, 80)); p.u = 0; p.ice = []; s.hold = null; p.a = null; } return; } const d = (p.da || 0) / dt; p.da = 0; const sp = p.dir ? Math.max(0, d * p.dir) : Math.abs(d); p.w += (sp - p.w) * Math.min(1, dt * 5); p.spin += d * dt; const z = this.zone(p); if (p.w > .4) { p.n += dt; if (!z) p.good += dt; } p.u += dt / 10.5 * (z ? p.w > .4 ? .45 : 0 : 1) * (1 + s.up.fridge * .08); if (Math.floor(p.t * 4) !== Math.floor((p.t - dt) * 4) && p.w > .6) s.ev.push({ k: 'bub', u: p.u * .6 }); if ((p.next -= dt) <= 0 && p.ice.length < 3) { p.next = 2.2; p.ice.push({ a: s.rng() * 6.28, t: 0 }); } if (v > 1.36 && (p.turn -= dt) <= 0) { p.turn = 7; p.dir = p.dir > 0 ? -1 : 1; p.w = 0; s.ev.push({ k: 'ask' }); } if (p.u >= 1) { p.gap = 1.2; s.ev.push({ k: 'boom', x: 0, y: 0, s: '꽁꽁 부드럽게!' }); } if (p.t > 75) G.done(s, (p.r + p.u) / p.R * .8); } },
  cone: { icon: '🧇', tell: '톡! 닫아 굽고, 노릇해지면 톡! 열어서 오른쪽으로 쭉 말아요',
    open(s, p, v) { p.n = 6; p.i = 0; p.got = 0; p.fed = 0; p.m = IRON.map(() => ({ st: 'open', u: 0 })); p.q = []; p.roll = 0; p.cones = []; },
    hot: s => 15 - s.cfg.v * 3,
    down(s, p, x, y) { const i = IRON.findIndex(([a, b]) => Math.abs(a - x) < 140 && Math.abs(b - y) < 150); p.on = 0; if (i >= 0) { const m = p.m[i]; s.hold = null; if (m.st === 'open' && p.fed < p.n) { m.st = 'bake'; m.u = 0; p.fed++; s.ev.push({ k: 'grab' }); s.ev.push({ k: 'plus', x, y: y - 60, s: '치익!' }); } else if (m.st === 'bake') { if (m.u < GOLD[0] * .75) return s.ev.push({ k: 'plus', x, y: y - 60, s: '아직 하얘요' }); const good = m.u >= GOLD[0] && m.u <= goldEnd(s); m.st = 'open'; p.q.push({ c: m.u, t: 0, good: good ? 1 : .5 }); if (good) ok(s, x, y - 60, '노릇노릇!'); else s.ev.push({ k: 'plus', x, y: y - 60, s: m.u < GOLD[0] ? '조금 덜 익었어요' : '조금 탔어요' }); } return; } if (p.q.length && Math.abs(x - BOARD[0]) < 220 && Math.abs(y - BOARD[1]) < 190) { p.on = 1; p.lx = x; } },
    move(s, p, x) { if (!p.on || !p.q.length) return; p.roll = clamp(p.roll + Math.max(0, x - p.lx) / 230, 0, 1); p.lx = x; if (p.roll >= 1) { const c = p.q.shift(); p.roll = 0; p.on = 0; s.hold = null; p.i++; p.got += c.good; p.cones.push(c); ok(s, BOARD[0], BOARD[1] - 60, '도르르, 콘!'); } },
    step(s, p, dt) { for (const m of p.m) if (m.st === 'bake') m.u += dt; const c = p.q[0]; if (c && s.cfg.v > 1.22) { c.t += dt; if (c.t > this.hot(s)) { p.q.shift(); p.i++; p.roll = 0; p.on = 0; p.got += .3; no(s, ...BOARD, '식어서 딱딱해졌어요'); } } if (p.i >= p.n) G.done(s, .04 + p.got / p.n * 1.02 - slow(p.t, 40, 80)); else if (p.t > 75) G.done(s, p.got / p.n * .9); } },
  stack: { icon: '🍦', tell: '부탁한 맛 통을 꾹! 덩이가 콘 위에 오면 손을 떼요',
    open(s, p, v) { p.R = 3; p.r = 0; p.slip = 0; p.wrong = 0; this.cone(s, p); }, cone(s, p) { p.want = []; const n = Math.min(5, 3 + p.r + (s.cfg.v > 1.45 ? 1 : 0)); for (let i = 0; i < n; i++) { let f; do f = Math.floor(s.rng() * 4); while (f === p.want[i - 1]); p.want.push(f); } p.in = []; p.arm = null; p.drop = null; p.gap = 0; },
    sway(s, p, i) { return CX0 + Math.sin(p.t * 1.9 - i * .22) * i * (s.cfg.v > 1.45 ? 5.5 : s.cfg.v > 1.2 ? 4 : 2.4); }, topY: p => RIM - 26 - p.in.length * UP,
    armX: (s, p) => CX0 - Math.cos(p.arm.t * (1.5 + s.cfg.v * .28)) * 235,
    down(s, p, x, y) { if (p.gap > 0 || p.drop) { s.hold = null; return; } const i = TUB.findIndex(([a, b]) => dist(a, b, x, y) < 92); if (i < 0) return; if (i !== p.want[p.in.length]) { p.wrong++; s.hold = null; return no(s, x, y - 50, `${TASTE[p.want[p.in.length]][0]} 차례예요`); } p.arm = { f: i, t: 0 }; s.ev.push({ k: 'grab' }); },
    up(s, p) { if (!p.arm) return; p.drop = { f: p.arm.f, x: this.armX(s, p), y: -215, v: 200 }; p.arm = null; },
    step(s, p, dt) { if (p.arm) p.arm.t += dt; if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, 1.08 - p.slip * .1 - p.wrong * .08 - slow(p.t, 44, 80)); this.cone(s, p); } return; } const d = p.drop; if (d) { d.v += 1500 * dt; d.y += d.v * dt; const Y = this.topY(p), X = this.sway(s, p, p.in.length); if (!d.miss && d.y >= Y) { const e = d.x - X; if (Math.abs(e) < 92 - s.cfg.v * 14 + s.up.scoop * 5) { p.in.push({ f: d.f, o: clamp(e, -30, 30) * .55, t: 0 }); p.drop = null; ok(s, X, Y, Math.abs(e) < 24 ? '한가운데!' : '착!'); if (p.in.length >= p.want.length) { p.gap = 1.35; s.ev.push({ k: 'boom', x: CX0, y: -60, s: '우뚝! 완성!' }); } } else { d.miss = 1; p.slip++; p.dish = [...(p.dish || []), d.f].slice(-3); no(s, d.x, 120, '앗, 접시로 톡!'); } } else if (d.miss && d.y > 215) p.drop = null; } for (const a of p.in) a.t += dt; if (p.t > 82) G.done(s, (p.r + p.in.length / p.want.length) / p.R * .85); } },
  topping: { icon: '🍬', tell: '그림과 같은 토핑을 골라 쓱쓱! 빈 곳 없이 뿌려요',
    open(s, p, v) { p.R = 3; p.r = 0; p.wrong = 0; this.dish(s, p); }, dish(s, p) { const v = s.cfg.v, S = p.shape = SHAPES[v > 1.3 ? Math.min(2, p.r + 1) : p.r]; p.f = S.map(() => pick(s.rng, [0, 1, 2, 4])); /* 민트는 알갱이가 초코칩처럼 보여 뺀다 */ const T = shuffle(s.rng, [0, 1, 2, 3]); p.want = S.map((_, i) => v > 1.2 ? T[i] : T[0]); p.c = -1; p.gap = 0; p.dots = []; p.cell = []; p.warn = 0; for (let y = -230; y < 260; y += 40) for (let x = -280; x < 290; x += 40) { let r = -1; S.forEach(([a, b, R], i) => { if (dist(x, y, a, b) < R - 12 && y < b + R * .5) r = i; }); if (r >= 0) p.cell.push({ x, y, r, on: 0 }); } },
    left: p => p.cell.filter(c => !c.on).length / p.cell.length,
    down(s, p, x, y) { p.l = null; if (p.gap > 0) return; const i = TOP.findIndex(([a, b]) => dist(a, b, x, y) < 66); if (i < 0) return; s.hold = null; if (!p.cell.some(c => !c.on && p.want[c.r] === i)) { p.wrong++; return no(s, x - 60, y, p.want.includes(i) ? '이건 다 뿌렸어요' : '다른 토핑이에요'); } p.c = i; s.ev.push({ k: 'tick', up: 1 }); },
    move(s, p, x, y) { if (p.gap > 0 || !s.hold || x > 330) return; if (p.c < 0) { if (!p.warn) { p.warn = 1; s.ev.push({ k: 'plus', x: 300, y: -60, s: '토핑을 먼저 골라요' }); } return; } const a = p.l || [x, y], n = Math.ceil(dist(...a, x, y) / 24) || 1; let hit = 0; for (let k = 1; k <= n; k++) { const X = a[0] + (x - a[0]) * k / n, Y = a[1] + (y - a[1]) * k / n; for (const c of p.cell) if (!c.on && p.want[c.r] === p.c && dist(c.x, c.y, X, Y) < 54 + s.up.shaker * 6) { c.on = 1; hit++; for (let q = 0; q < 3; q++) p.dots.push({ x: c.x + s.rng() * 36 - 18, y: c.y + s.rng() * 36 - 18, k: p.c, a: s.rng() * 6, t: 0 }); } } p.l = [x, y]; if (hit) s.ev.push({ k: 'pat', n: p.cell.length ? 1 + (1 - this.left(p)) * 3 : 1, x, y }); if (this.left(p) < .04) { p.gap = 1.25; s.hold = null; s.ev.push({ k: 'boom', x: 0, y: 0, s: '듬뿍듬뿍!' }); } },
    step(s, p, dt) { for (const d of p.dots) d.t += dt; if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, 1.06 - p.wrong * .1 - slow(p.t, 30, 80)); this.dish(s, p); } } else if (p.t > 70) G.done(s, (p.r + 1 - this.left(p)) / p.R * .85); } },
  serve: { icon: '☀️', tell: '생각 풍선과 같은 아이스크림을 녹기 전에 끌어다 줘요',
    open(s, p, v) { p.n = 10; p.i = 0; p.hit = 0; p.wrong = 0; p.made = 0; p.g = null; p.two = v > 1.28; p.c = [null, null, null]; p.a = [null, null, null, null]; for (let j = 0; j < 3; j++) this.come(s, p, j); this.fill(s, p); },
    kind(s, p) { const a = Math.floor(s.rng() * 5); let b = a; if (p.two) while (b === a) b = Math.floor(s.rng() * 5); return [a, b]; }, same: (a, b) => a[0] === b[0] && a[1] === b[1],
    come(s, p, j) { if (p.made >= p.n) { p.c[j] = null; return; } p.made++; let f; do f = this.kind(s, p); while (p.c.some(c => c && this.same(c.f, f))); p.c[j] = { f, look: Math.floor(s.rng() * 6), t: 0, in: .5, out: 0 }; },
    fill(s, p) { for (let i = 0; i < 4; i++) if (!p.a[i]) { const need = p.c.filter(c => c && !c.out && !p.a.some(a => a && this.same(a.f, c.f))), f = need.length ? pick(s.rng, need).f : this.kind(s, p); p.a[i] = { f, t: 0, in: .3 }; } },
    life: s => 21 - s.cfg.v * 4 + s.up.fridge * 2, wait: s => 29 - s.cfg.v * 8,
    down(s, p, x, y) { const i = SLOT.findIndex(([a, b], i) => p.a[i] && Math.abs(a - x) < 105 && Math.abs(b - y) < 105); if (i >= 0) { p.g = { i, x, y }; s.ev.push({ k: 'grab' }); } }, move(s, p, x, y) { if (p.g) { p.g.x = x; p.g.y = y; } },
    up(s, p) { const q = p.g; p.g = null; if (!q || q.y > 165) return; const a = p.a[q.i], j = LINE.map((x, j) => [Math.abs(x - q.x), j]).filter(([d, j]) => d < 145 && p.c[j] && !p.c[j].out).sort((a, b) => a[0] - b[0]).map(a => a[1])[0]; if (j === undefined || !a) return; const c = p.c[j]; if (!this.same(a.f, c.f)) { p.wrong++; return no(s, LINE[j], 0, '이 맛이 아니에요'); } p.a[q.i] = null; c.out = 1; c.happy = 1; p.hit++; p.i++; ok(s, LINE[j], 0, '시원해요!'); },
    step(s, p, dt) { p.a.forEach((a, i) => { if (!a) return; a.in = Math.max(0, a.in - dt); a.t += dt; if (a.t > this.life(s) && !(p.g && p.g.i === i)) { p.a[i] = null; s.ev.push({ k: 'plus', x: SLOT[i][0], y: 190, s: '녹았어요' }); } }); p.c.forEach((c, j) => { if (!c) return; c.in = Math.max(0, c.in - dt); if (c.out > 0) { if ((c.out -= dt) <= 0) this.come(s, p, j); return; } c.t += dt; if (c.t > this.wait(s)) { c.out = .8; p.i++; no(s, LINE[j], 0, '다음에 올게요'); } }); this.fill(s, p); if (p.i >= p.n && !p.c.some(Boolean)) G.done(s, .06 + p.hit / p.n - p.wrong * .08); else if (p.t > 85) G.done(s, p.hit / p.n * .9); } },
  // st: show(내밀기) → aim(손님이 손을 들고 노림) → grab(확 뻗음) → back(돌아감), 많이 웃기면 give(진짜로 건네기) → bye
  tease: { icon: '🔔', tell: '콘을 손님 앞에 내밀고, 손을 뻗으면 쏙! 빼요',
    open(s, p, v) { p.R = 3; p.r = 0; p.caught = 0; p.sulk = 0; p.miss = 0; p.look = Math.floor(s.rng() * 6); this.guest(s, p); }, guest(s, p) { p.need = s.cfg.v > 1.28 ? 4 : 3; p.fun = 0; p.st = 'show'; p.u = 0; p.still = 0; p.x = -150; p.y = 20; p.sp = 0; p.hx = REST[0]; p.hy = REST[1]; p.f = Math.floor(s.rng() * 5); p.look = (p.look + 1) % 6; p.f2 = 0; },
    aimT: (s, p) => 1.7 - s.cfg.v * .3 + s.up.scoop * .04 + Math.min(.6, p.miss * .2), // 잇달아 잡히면 손님이 조금 더 머뭇거린다
    near: p => dist(p.x, p.y, ZONE[0], ZONE[1]) < ZONE[2],
    aim(s, p, quick) { p.st = 'aim'; p.u = 0; p.T = this.aimT(s, p) * (quick ? .85 : 1); p.tx = p.x; p.ty = p.y; p.again = quick ? 0 : s.cfg.v > 1.28 && s.rng() < .5 ? 1 : 0; s.ev.push({ k: 'ask' }); },
    step(s, p, dt) { const h = s.hold, go = h && p.st !== 'bye' && p.st !== 'caught'; if (go) { const X = clamp(h.x, -270, 330), Y = clamp(h.y, -170, 220), d = dist(X, Y, p.x, p.y), m = Math.min(d, 1300 * dt); if (d > .5) { p.x += (X - p.x) / d * m; p.y += (Y - p.y) / d * m; } p.sp += (m / dt - p.sp) * Math.min(1, dt * 12); } else p.sp *= .7; p.u += dt;
      const hand = (x, y, q) => { p.hx += (x - p.hx) * q; p.hy += (y - p.hy) * q; };
      if (p.st === 'show') { hand(...REST, .2); p.still = this.near(p) && p.sp < 240 ? p.still + dt : 0; if (p.still > .4) this.aim(s, p); }
      else if (p.st === 'aim') { hand(REST[0] - 20, REST[1] - 90, .2); if (p.u >= p.T) { p.st = 'grab'; p.u = 0; p.gx = p.hx; p.gy = p.hy; s.ev.push({ k: 'whoosh' }); } }
      else if (p.st === 'grab') { const q = Math.min(1, p.u / .2); p.hx = p.gx + (p.tx - p.gx) * q; p.hy = p.gy + (p.ty - p.gy) * q; if (q < 1) return; p.u = 0; p.still = 0; if (dist(p.x, p.y, p.tx, p.ty) < 80) { p.caught++; p.miss++; p.st = 'caught'; no(s, p.tx, p.ty - 80, '앗, 잡혔어요!'); } else { p.fun++; p.miss = 0; ok(s, p.tx, p.ty - 70, ['쏙!', '메롱!', '어디 갔지?', '못 잡았죠?'][p.fun % 4]); if (p.fun >= p.need) p.st = 'give'; else if (p.again) this.aim(s, p, true); else p.st = 'back'; } }
      else if (p.st === 'back') { hand(...REST, .2); if (p.u > .55) { p.st = 'show'; p.u = 0; } }
      else if (p.st === 'caught') { if (p.u > .5) { p.x += (-150 - p.x) * .2; p.y += (20 - p.y) * .2; hand(...REST, .2); } if (p.u > 1.1) { p.st = 'show'; p.u = 0; } }
      else if (p.st === 'give') { hand(...PALM, .2); if (p.u > 7 && !p.f2) { p.f2 = 1; p.sulk++; no(s, 380, -150, '이제 진짜 주세요'); } p.still = dist(p.x, p.y, PALM[0], PALM[1] - 40) < 95 && p.sp < 300 ? p.still + dt : 0; if (p.still > .25) { p.st = 'bye'; p.u = 0; s.ev.push({ k: 'boom', x: 240, y: -40, s: '맛있게 드세요!' }); } }
      else if (p.st === 'bye' && p.u > 1.4) { if (++p.r >= p.R) return G.done(s, 1.08 - p.caught * .07 - p.sulk * .06 - slow(p.t, 50, 80)); this.guest(s, p); }
      if (p.t > 72 && s.phase === 'work') G.done(s, (p.r + p.fun / p.need * .8) / p.R * .8); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 여름', moreTime: 260, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, TASTE, BOWL, TUB, CX0, RIM, UP, IRON, BOARD, GOLD, goldEnd, TOP, TNAME, SHAPES, LINE, SLOT, ZONE, REST, PALM };
