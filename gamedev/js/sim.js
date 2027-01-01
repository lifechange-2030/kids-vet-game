// 게임 개발자 게임의 규칙 (판 만들기, 점 그림, 소리 붙이기, 버그 잡기, 시험 놀이)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { mouse: [60, 120, 200], tablet: [60, 120, 200], phones: [60, 120] }, CHEER = '천재 게임 개발자!';
// care: 이 부탁에 맞는 놀이와 차례(기획 → 그림 → 소리 → 버그 → 시험), main: 꼭 들어가야 하는 놀이, hero: 이 게임의 주인공, sky: 게임 화면 하늘빛
const ROUNDS = {
  cat: { say: '고양이가 달릴 길을 만들어 줘요!', e: '🐱', name: '달려라 야옹', hero: 'cat', look: 0, bg: '#ffe3b8', sky: '#bfe6ff', care: ['level', 'pixel'], main: 'level' },
  knight: { say: '멋진 기사 주인공을 그려 줘요!', e: '⚔️', name: '꼬마 기사', hero: 'knight', look: 1, bg: '#ffd6d0', sky: '#ffe0c2', care: ['pixel', 'sound'], main: 'pixel' },
  forest: { say: '게임 화면이 이상해요. 버그예요!', e: '🍄', name: '버섯 숲', hero: 'mush', look: 2, bg: '#d5f2cd', sky: '#c8f0d8', care: ['bug', 'test'], main: 'bug' },
  flip: { say: '다 만든 게임을 시험해 주세요!', e: '🙃', name: '뒤집기 동굴', hero: 'slime', look: 3, bg: '#d3e6ff', sky: '#cfd6ff', care: ['bug', 'test'], main: 'test' },
  dino: { say: '공룡 게임에 소리가 안 나요!', e: '🦖', name: '쿵쿵 공룡', hero: 'dino', look: 4, bg: '#e6f2b8', sky: '#ffeec0', care: ['pixel', 'sound'], main: 'sound' },
  ghost: { say: '유령이 갈 길이 뚝 끊겼어요!', e: '👻', name: '꼬마 유령', hero: 'ghost', look: 5, bg: '#e2d8fb', sky: '#b9b4ec', care: ['level', 'sound'], main: 'level' },
  alien: { say: '우주 게임의 외계인을 그려 줘요!', e: '👽', name: '우주 탐험', hero: 'alien', look: 1, bg: '#cfeee6', sky: '#8d9be6', care: ['pixel', 'test'], main: 'pixel' },
  launch: { say: '내일 나올 게임이에요. 시험해 줘요!', e: '🚀', name: '로켓 대모험', hero: 'rocket', look: 4, bg: '#ffd9ea', sky: '#a9c8ff', care: ['level', 'sound', 'bug', 'test'], main: 'test' }
};
const DAYS = [
  { name: '첫 게임', time: 125, need: 4, v: 1, list: [['cat', 'level'], ['forest', 'bug']], hint: '길을 만들어 깃발까지!' },
  { name: '주인공 그리기', time: 115, need: 4, v: 1.1, list: [['knight', 'pixel'], ['flip', 'test']], hint: '네모 칸을 쓱쓱 칠해요' },
  { name: '소리가 없어요', time: 140, need: 4, v: 1.17, list: [['dino', 'sound'], ['cat', 'level', 'pixel']], hint: '딱 맞는 순간에 톡!' },
  { name: '시험하는 날', time: 140, need: 4, v: 1.25, list: [['flip', 'bug', 'test'], ['ghost', 'level']], hint: '이상한 것을 찾아요' },
  { name: '튀어나온 버그', time: 190, need: 6, v: 1.42, list: [['forest', 'bug'], ['knight', 'pixel', 'sound'], ['cat', 'level']], hint: '도망가는 벌레까지 톡!' },
  { name: '우주 게임', time: 190, need: 6, v: 1.52, list: [['alien', 'pixel', 'test'], ['ghost', 'level'], ['dino', 'sound']], hint: '견본을 잘 봐요' },
  { name: '바뀌는 규칙', time: 190, need: 6, v: 1.62, list: [['flip', 'test'], ['cat', 'level', 'pixel'], ['forest', 'bug']], hint: '규칙이 자꾸 바뀌어요' },
  { name: '바쁜 공장', time: 200, need: 6, v: 1.72, list: [['ghost', 'level', 'sound'], ['alien', 'pixel'], ['flip', 'bug', 'test']], hint: '조각은 하나씩만 써요' },
  { name: '출시 전날', time: 210, need: 6, v: 1.82, list: [['dino', 'pixel', 'sound'], ['forest', 'bug', 'test'], ['cat', 'level']], hint: '모두 빨라졌어요' },
  { name: '게임 나오는 날', time: 300, need: 7, v: 2, list: [['launch', 'level', 'sound', 'test'], ['alien', 'pixel', 'test'], ['forest', 'bug', 'test']], hint: '온 세상이 기다려요!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };

// ── 점 그림. 글자 하나가 네모 한 칸이고, 점은 빈칸이다 ──
const COLORS = { o: '#ff9f40', c: '#ffe3b0', k: '#3a3350', v: '#c7b4f7', p: '#ff8fb8', g: '#5cc96b', y: '#ffd23e', s: '#9fb2cc', r: '#ef4b57', b: '#4aa3f0', w: '#eaf1f8' };
const SPRITES = {
  cat: ['o......o', 'oo....oo', 'oooooooo', 'okooooko', 'ooccccoo', 'occppcco', 'ooccccoo', 'o.o..o.o'], knight: ['...rr...', '..ssss..', '.ssssss.', '.skkkks.', '.ssssss.', 'yyrrrryy', 's.rrrr.s', '..k..k..'],
  mush: ['..rrrr..', '.rwrrwr.', 'rrrrrrrr', 'rwrrrrwr', '..cccc..', '..kcck..', '..cccc..', '.cc..cc.'], slime: ['...bb...', '..bbbb..', '.bbbbbb.', 'bbwbbwbb', 'bbkbbkbb', 'bbbbbbbb', 'bbbrrbbb', '.bbbbbb.'],
  dino: ['...gggg.', '...gkgg.', '...gggg.', 'y..ggww.', 'gy.ggg..', 'ggygggg.', '.ggggg..', '..g..g..'], ghost: ['..vvvv..', '.vvvvvv.', 'vvvvvvvv', 'vkkvvkkv', 'vkkvvkkv', 'vppvvppv', 'vvvvvvvv', 'v.vv.vvv'],
  alien: ['y......y', '.g....g.', '.gggggg.', 'gggggggg', 'gwkggwkg', 'gggggggg', '.gyyyyg.', '.g....g.'], rocket: ['...rr...', '..ssss..', '..sbbs..', '..sbbs..', '..ssss..', '.rssssr.', 'rrssssrr', '...yy...']
};
const CELL = 58, BX = -232, BY = -222, cellAt = (x, y) => [Math.floor((x - BX) / CELL), Math.floor((y - BY) / CELL)], inkAt = (i, n) => n > 3 ? [370 + (i % 2) * 142, -65 + (i >> 1) * 142] : [440, 10 + (i - (n - 1) / 2) * 142]; // 물감 단추 자리
// ── 판 만들기. 가로 열두 칸, 땅 높이 0, 벽 높이 2, 구덩이 -1 ──
const W = 90, LX = c => -540 + c * W, GROUND = 105, TRAY = { bridge: [-250, 246], box: [0, 246], spring: [250, 246] };
const FLOOR = 175, ROOF = -205, RULES = { normal: '톡! 하면 위아래가 뒤집혀요', fast: '빨리 달리기!', back: '반대로 달리기!', big: '주인공이 커졌다!', low: '천장이 내려왔다!' };
const KEYS = [['jump', -360, '뿅'], ['coin', -120, '딩'], ['land', 120, '쿵'], ['stomp', 360, '꽥']], KY = 205, HX = -200; // 소리 단추
const THINGS = ['bird', 'box', 'tree', 'house', 'cat', 'cloud', 'fish'], SKY = ['bird', 'cloud'];
const PLAYS = {
  level: { icon: '🚩', tell: '조각을 끌어다 길을 만들어요. 구덩이와 벽을 넘어 깃발까지!',
    open(s, p, v) { p.R = 4; p.r = 0; p.oops = 0; p.g = null; this.make(s, p); },
    make(s, p) { const v = s.cfg.v, n = v > 1.25 ? 3 : 2; let c = 2, free = 9 - (2 + 3 * (n - 1)); p.h = Array(12).fill(0); p.obs = []; const kinds = shuffle(s.rng, ['pit', 'wall', s.rng() < .5 ? 'pit' : 'wall']).slice(0, n); for (let i = 0; i < n; i++) { const e = Math.floor(s.rng() * (free + 1)); free -= e; c += e; p.obs.push({ k: kinds[i], c }); p.h[c] = p.h[c + 1] = kinds[i] === 'pit' ? -1 : 2; c += 3; } const m = v > 1.66 ? 1 : 3; p.stock = { bridge: m, box: m, spring: m }; p.put = []; p.gap = 0; this.back(s, p); },
    back(s, p) { p.x = -610; p.y = 0; p.arc = null; p.fall = 0; p.bump = 0; p.wait = 3 - s.cfg.v * .55; p.used = -1; },
    H: (p, c) => c < 0 || c > 11 ? 0 : p.h[c] < 0 ? p.put.some(a => a.k === 'bridge' && (a.c === c || a.c + 1 === c)) ? 0 : -1 : p.h[c] + (p.put.some(a => a.k === 'box' && a.c === c) ? 1 : 0), spring: (p, c) => p.put.some(a => a.k === 'spring' && a.c === c),
    solved(p) { let c = 0, n = 0; while (c < 11 && n++ < 30) { if (this.spring(p, c)) { c += 3; if (c < 12 && this.H(p, c) < 0) return false; continue; } const d = this.H(p, c + 1); if (d < 0 || d - this.H(p, c) > 1) return false; c++; } return c >= 11; },
    at: a => a.k === 'bridge' ? [LX(a.c) + W, GROUND + 6] : [LX(a.c) + W / 2, GROUND - 40], // 놓은 조각의 가운데
    spot(p, k, x) { if (k === 'bridge') { const o = p.obs.filter(o => o.k === 'pit' && !p.put.some(a => a.k === 'bridge' && a.c === o.c)).sort((a, b) => Math.abs(LX(a.c) + W - x) - Math.abs(LX(b.c) + W - x))[0]; return o && Math.abs(LX(o.c) + W - x) < 130 ? o.c : -1; } let D = 85, c = -1; for (let i = 1; i < 11; i++) if (p.h[i] === 0 && !p.put.some(a => a.k !== 'bridge' && a.c === i)) { const d = Math.abs(LX(i) + W / 2 - x); if (d < D) { D = d; c = i; } } return c; },
    down(s, p, x, y) { if (p.gap > 0) return; const a = p.put.find(a => dist(...this.at(a), x, y) < 56); if (a) { p.put = p.put.filter(b => b !== a); p.g = { k: a.k, x, y }; s.ev.push({ k: 'grab' }); return; } const k = Object.keys(TRAY).find(k => dist(x, y, ...TRAY[k]) < 88); if (k && p.stock[k] > 0) { p.stock[k]--; p.g = { k, x, y }; s.ev.push({ k: 'grab' }); } },
    move(s, p, x, y) { if (p.g) { p.g.x = x; p.g.y = y; } },
    up(s, p) { const a = p.g; p.g = null; if (!a) return; const c = a.y < 190 && p.gap <= 0 ? this.spot(p, a.k, a.x) : -1; if (c < 0) { p.stock[a.k]++; s.ev.push({ k: 'tick' }); return; } const was = this.solved(p); p.put.push({ k: a.k, c }); ok(s, ...this.at({ k: a.k, c }), '뚝딱!'); if (!was && this.solved(p)) s.ev.push({ k: 'plus', x: 0, y: -170, s: '길이 이어졌다! 달려!' }); },
    again(s, p) { p.oops++; this.back(s, p); },
    step(s, p, dt) { if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, 1.06 - p.oops * .09 - slow(p.t, 50, 60)); this.make(s, p); } return; } if (p.t > 70) return G.done(s, p.r / p.R * .9); if (p.fall > 0) { if ((p.fall -= dt) <= 0) this.again(s, p); return; } if (p.bump > 0) { if ((p.bump -= dt) <= 0) this.again(s, p); return; } const go = this.solved(p); if (p.wait > 0) { p.wait -= dt * (go ? 4 : 1); return; }
      const m = (72 + s.cfg.v * 15 - s.up.mouse * 3) * (go ? 2.7 : 1) * dt; if (p.arc) { const a = p.arc; a.u += m / a.d; const u = Math.min(1, a.u); p.x = a.x0 + (a.x1 - a.x0) * u; p.y = a.y0 + (a.y1 - a.y0) * u + Math.sin(u * Math.PI) * a.top; if (u < 1) return; p.arc = null; p.y = a.y1; if (a.y1 < 0) this.drop(s, p); return; }
      const c = Math.floor((p.x + 540) / W); if (c >= 11 && p.x > LX(11) + 30) { p.gap = 1.15; p.g = null; s.hold = null; s.ev.push({ k: 'boom', x: 440, y: 20, s: '깃발 도착!' }); return; } if (this.spring(p, c) && p.used !== c && p.x >= LX(c) + W / 2) { p.used = c; const h = this.H(p, c + 3); p.arc = { x0: p.x, x1: LX(c + 3) + W / 2, y0: p.y, y1: h * W, u: 0, d: 190, top: 215 }; s.ev.push({ k: 'note', f: 420, len: .2, vol: .1, type: 'square' }); return; }
      if (c >= 0 && p.x >= LX(c + 1) - 26) { const a = this.H(p, c), b = this.H(p, c + 1); if (b < 0) { p.x = LX(c + 1) + 24; return this.drop(s, p); } if (b - a > 1) { p.bump = 1; no(s, p.x, GROUND - 90, '콩! 벽이에요'); return; } if (b !== a) { p.arc = { x0: p.x, x1: LX(c + 1) + 38, y0: p.y, y1: b * W, u: 0, d: 60, top: b > a ? 40 : 12 }; return; } } p.x += m; p.y = this.H(p, c) * W; },
    drop(s, p) { p.fall = .9; no(s, p.x, GROUND - 60, '앗, 구덩이!'); } },
  pixel: { icon: '🎨', tell: '색을 고르고 네모 칸을 쓱쓱! 견본과 똑같이 칠해요',
    open(s, p, v) { p.R = 2; p.r = 0; p.smear = 0; p.ids = [s.round.hero, ...shuffle(s.rng, Object.keys(SPRITES).filter(k => k !== s.round.hero))].slice(0, 2).reverse(); this.sheet(s, p); },
    sheet(s, p) { p.art = SPRITES[p.ids[p.r]]; p.put = Array.from({ length: 8 }, () => Array(8).fill('')); p.pal = [...new Set(p.art.join('').replace(/\./g, ''))]; p.pal = shuffle(s.rng, p.pal); p.c = p.pal[0]; p.gap = 0; p.last = null; },
    left: p => { let n = 0; p.art.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.' && p.put[y][x] !== c) n++; })); return n; },
    down(s, p, x, y) { if (p.gap > 0) return; p.last = null; const i = p.pal.findIndex((_, i) => dist(x, y, ...inkAt(i, p.pal.length)) < 68); if (i >= 0) { p.c = p.pal[i]; s.hold = null; s.ev.push({ k: 'tick', up: 1 }); } },
    move(s, p, x, y) { if (p.gap > 0 || !s.hold) return; const a = p.last || [x, y], n = Math.ceil(dist(...a, x, y) / 20) || 1; p.last = [x, y]; for (let i = 1; i <= n; i++) this.dot(s, p, a[0] + (x - a[0]) * i / n, a[1] + (y - a[1]) * i / n); },
    dot(s, p, x, y) { const [X, Y] = cellAt(x, y), want = p.art[Y] && p.art[Y][X]; if (!want || want === '.' || p.put[Y][X] === p.c) return; if (Math.abs(x - BX - (X + .5) * CELL) > 25 || Math.abs(y - BY - (Y + .5) * CELL) > 25) return; if (p.put[Y][X] === want) p.smear++; else if (want !== p.c) p.smear += .6; p.put[Y][X] = p.c; s.ev.push({ k: 'note', f: want === p.c ? 420 + Y * 50 + X * 20 : 190, len: .05, vol: .06, type: 'square' }); if (!this.left(p)) { p.gap = 1.25; s.hold = null; s.ev.push({ k: 'boom', x: 0, y: 0, s: '살아났다!' }); } },
    step(s, p, dt) { if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, 1.06 - Math.max(0, p.smear - 4) * (.015 - s.up.tablet * .003) - slow(p.t, 50 - s.cfg.v * 6, 55)); this.sheet(s, p); } } else if (p.t > 70) G.done(s, (p.r + 1 - this.left(p) / 50) / p.R * .85); } },
  sound: { icon: '🎧', tell: '주인공이 고리에 들어온 순간, 같은 색 소리 단추를 톡!',
    open(s, p, v) { p.list = []; let t = 3; const gap = 1.12 - v * .2, add = k => { p.list.push({ k, t, st: 0 }); t += gap; }; while (p.list.length < 26) { const q = s.rng(); if (q < .3) { add('coin'); } else { add('jump'); if (s.rng() < .6) add('coin'); add(v > 1.38 && s.rng() < .5 ? 'stomp' : 'land'); } if (s.rng() < .4) t += gap * .5; } p.n = p.list.length; p.hit = 0; p.bad2 = 0; p.end = t + .4; p.now = null; },
    speed: s => 210 + s.cfg.v * 40, win: s => .24 + s.up.phones * .02,
    down(s, p, x, y) { s.hold = null; const k = KEYS.find(k => dist(x, y, k[1], KY) < 92); if (!k) return; p.press = k[0]; p.pt = p.t; const near = p.list.filter(a => !a.st && Math.abs(a.t - p.t) < .5).sort((a, b) => Math.abs(a.t - p.t) - Math.abs(b.t - p.t)), a = near.find(a => a.k === k[0]); const q = a && Math.abs(a.t - p.t); if (a && q < this.win(s) + .12) { a.st = 1; p.hit += q < this.win(s) ? 1 : .5; this.beep(s, k[0]); ok(s, HX, -40, q < .11 ? `${k[2]}! 딱!` : `${k[2]}!`); } else { p.bad2++; if (near[0] && near[0].k !== k[0]) no(s, k[1], KY - 90, '다른 소리예요'); else s.ev.push({ k: 'tick' }); } },
    beep(s, k) { const N = { jump: [[420, .14, 'square']], coin: [[988, .07, 'square'], [1319, .16, 'square']], land: [[110, .16, 'triangle']], stomp: [[240, .1, 'sawtooth'], [160, .14, 'sawtooth']] }[k]; N.forEach(([f, len, type]) => s.ev.push({ k: 'note', f, len, vol: .11, type })); },
    step(s, p, dt) { for (const a of p.list) if (!a.st && p.t > a.t + this.win(s) + .13) { a.st = -1; s.combo = 0; s.ev.push({ k: 'plus', x: HX, y: -60, s: '조용…' }); } if (p.t > p.end) G.done(s, .06 + p.hit / p.n * 1.03 - Math.max(0, p.bad2 - 2) * .02); } },
  bug: { icon: '🐞', tell: '게임 속에서 이상한 것만 톡! 멀쩡한 것은 그냥 둬요',
    open(s, p, v) { p.n = 15; p.made = 0; p.hit = 0; p.out = 0; p.wrong = 0; p.a = []; p.bugs = []; p.next = .1; p.i = 0; }, speed: s => 92 + s.cfg.v * 42,
    R: a => a.k === 'tree' || a.k === 'house' ? 88 : 76,
    down(s, p, x, y) { s.hold = null; const e = s.up.mouse * 5, b = p.bugs.find(b => dist(b.x, b.y, x, y) < 82 + e); if (b) { p.bugs = p.bugs.filter(c => c !== b); p.hit++; p.out++; return ok(s, b.x, b.y, '잡았다!'); } const a = p.a.filter(a => !a.fix && dist(a.x, a.y, x, y) < this.R(a) + e).sort((a, b) => (b.bad - a.bad) || dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y))[0]; if (!a) return; if (!a.bad) { if (!a.ouch) { p.wrong++; a.ouch = .5; no(s, a.x, a.y, '이건 멀쩡해요'); } return; } a.fix = .01; a.bad = 0; if (s.cfg.v > 1.38 && s.rng() < .5) { p.bugs.push({ x: a.x, y: a.y, vx: (s.rng() < .5 ? -1 : 1) * 150, u: 0, y0: a.y }); s.ev.push({ k: 'plus', x: a.x, y: a.y - 40, s: '벌레다!' }); } else { p.hit++; p.out++; ok(s, a.x, a.y, '고쳤다!'); } },
    step(s, p, dt) { const V = this.speed(s), v = s.cfg.v; for (const a of p.a) { a.x -= V * dt * (a.k === 'bird' ? 1.15 : 1); if (a.fix) a.fix += dt; if (a.ouch > 0) a.ouch -= dt; if (a.x < -680) { a.gone = 1; if (a.bad) { p.out++; s.combo = 0; no(s, -480, a.y, '놓쳤어요'); } } } p.a = p.a.filter(a => !a.gone); for (const b of p.bugs) { b.u += dt; b.x += b.vx * dt; if (Math.abs(b.x) > 500) b.vx *= -1, b.x = clamp(b.x, -500, 500); b.y = b.y0 + (90 - b.y0) * Math.min(1, b.u * 1.6) - Math.abs(Math.sin(b.u * 5)) * 70; if (b.u > 4.4 - v * .4) { b.gone = 1; p.out++; no(s, b.x, b.y, '도망갔어요'); } } p.bugs = p.bugs.filter(b => !b.gone);
      if ((p.next -= dt) <= 0 && p.made < p.n) { p.next = 1.32 - v * .26; const bad = p.dry > 1 || s.rng() < .5 ? 1 : 0; let k; do k = pick(s.rng, THINGS); while (k === p.pk); p.pk = k; p.dry = bad ? 0 : (p.dry || 0) + 1; p.made += bad; const sky = SKY.includes(k) !== (bad && k === 'cloud'), y = k === 'fish' ? bad ? -110 : 120 : k === 'box' ? bad ? -60 : 112 : sky ? -150 + s.rng() * 60 : k === 'cloud' ? 110 : k === 'cat' ? bad ? 60 : 100 : 72; p.a.push({ k, bad, was: bad, x: 690, y, c: p.i++ }); }
      if (p.made >= p.n && !p.a.some(a => a.bad) && !p.bugs.length) G.done(s, .05 + p.hit / p.n * 1.01 - p.wrong * .05); } },
  test: { icon: '🎮', tell: '화면을 톡! 위아래로 뒤집어 적을 피하고 동전을 먹어요',
    open(s, p, v) { p.T = 27; p.a = []; p.lane = 0; p.y = 0; p.coin = 0; p.all = 0; p.hit = 0; p.safe = 0; p.next = .6; p.rules = ['normal', ...shuffle(s.rng, v > 1.38 ? ['fast', 'back', 'big', 'low'] : ['fast', 'big']).slice(0, v > 1.38 ? 3 : 1)]; if (p.rules.length < 3) p.rules.push('normal'); p.ri = 0; p.rule = 'normal'; p.show = 1.3; },
    speed: (s, p) => (280 + s.cfg.v * 76) * (p.rule === 'fast' ? 1.26 : 1), roof: p => p.rule === 'low' ? ROOF + 130 : ROOF,
    down(s, p) { s.hold = null; if (p.show > 0) return; p.lane = 1 - p.lane; s.ev.push({ k: 'note', f: p.lane ? 560 : 420, len: .1, vol: .08, type: 'square' }); },
    Y(p, lane) { const z = p.rule === 'big' ? 66 : 42; return lane ? this.roof(p) + z : FLOOR - z; },
    step(s, p, dt) { const at = Math.min(p.rules.length - 1, Math.floor(p.t / (p.T / p.rules.length))); if (at !== p.ri) { p.ri = at; p.rule = p.rules[at]; p.show = 1.25; p.all -= p.a.filter(a => a.coin && a.x > 0).length; p.a = []; p.next = .3; s.ev.push({ k: 'ask' }); } p.y += clamp(p.lane - p.y, -dt * 4.2, dt * 4.2); p.safe = Math.max(0, p.safe - dt); if (p.show > 0) { p.show -= dt; return; } const V = this.speed(s, p), D = p.rule === 'big' ? 62 : 46; for (const a of p.a) { a.x -= V * dt; const hy = this.Y(p, 0) + (this.Y(p, 1) - this.Y(p, 0)) * p.y, ay = a.lane === .5 ? (FLOOR + this.roof(p)) / 2 : a.lane ? this.roof(p) + 38 : FLOOR - 38; if (a.done || Math.abs(a.x) > D + 12 || Math.abs(hy - ay) > D + 24) continue; if (a.coin) { a.done = 1; p.coin++; p.pc = (p.pc || 0) + 1; s.ev.push({ k: 'note', f: 880 + (p.pc % 5) * 90, len: .08, vol: .07, type: 'square' }); if (p.coin % 6 === 0) ok(s, this.sx(p), hy - 40, '동전 여섯!'); } else if (!p.safe) { a.done = 1; p.hit++; p.safe = 1; no(s, this.sx(p), hy, '앗, 부딪혔다!'); } }
      p.a = p.a.filter(a => a.x > -1000 && !(a.coin && a.done)); if ((p.next -= V * dt / 305) <= 0) { p.next = 1; const e = p.last2 > 1 ? 1 - p.el : s.rng() < .5 ? 1 : 0; p.last2 = e === p.el ? (p.last2 || 0) + 1 : 0; p.el = e; p.a.push({ x: 980, lane: e, c: Math.floor(s.rng() * 3) }); for (let i = 0; i < 3; i++) { p.a.push({ x: 926 + i * 54, lane: 1 - e, coin: 1 }); p.all++; } }
      if (p.t >= p.T) { const late = p.a.filter(a => a.coin && a.x > 0).length; G.done(s, .04 + p.coin / Math.max(1, p.all - late) * 1.04 - p.hit * (.075 - s.up.phones * .01)); } }, sx: p => p.rule === 'back' ? 330 : -330 }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 공장', moreTime: 250, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, SPRITES, COLORS, CELL, BX, BY, inkAt, W, LX, GROUND, TRAY, FLOOR, ROOF, RULES, KEYS, KY, HX };
