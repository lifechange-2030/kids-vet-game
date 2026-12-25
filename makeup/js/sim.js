// 메이크업 게임의 규칙 (피부 톤, 피부 화장, 눈썹, 아이섀도, 아이라인, 마스카라, 볼터치, 립)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { steady: [60, 120, 200], sponge: [60, 120], candy: [60, 120, 200] };
const SKINS = [['#ffe6d2', '밝은 톤'], ['#fbd3b0', '화사한 톤'], ['#eebb92', '건강한 톤'], ['#d49a6e', '구릿빛 톤'], ['#a86f4a', '짙은 톤']];
const SHADES = [['#ff9db0', '분홍'], ['#c98a5e', '갈색'], ['#f0c04e', '금색'], ['#b795ea', '보라'], ['#7db4ee', '하늘'], ['#c94f78', '장미']];
const LIPS = [['#d92b4b', '빨강'], ['#ff6f9c', '분홍'], ['#ff7d5e', '산호'], ['#b5565c', '말린 장미'], ['#a23d7c', '자두']];
const CHEEKS = [['#ff8fa8', '분홍'], ['#ff9f78', '살구'], ['#e0789c', '장미']];
// 손님: 피부, 머리, 옷과 원하는 화장 (shadow, lip, cheek는 위 색 번호)
const ROUNDS = {
  party: { say: '오늘 제 생일 파티예요!', name: '생일 파티', skin: 1, hair: '#8a4a32', cut: 'bob', top: '#ffc531', gear: 'party', shadow: [0, 1], lip: 1, cheek: [0, 3], brow: 0 },
  photo: { say: '가족사진을 찍으러 가요', name: '가족사진', skin: 2, hair: '#3a2a28', cut: 'long', top: '#7cc6a4', gear: '', shadow: [1, 5], lip: 2, cheek: [1, 2], brow: 1 },
  news: { say: '곧 뉴스를 진행해요', name: '아나운서', skin: 1, hair: '#2f2a3a', cut: 'short', top: '#3f5fa8', gear: 'tie', shadow: [2, 1], lip: 3, cheek: [1, 2], brow: 1 },
  singer: { say: '큰 무대에서 노래해요!', name: '가수', skin: 0, hair: '#b06be0', cut: 'long', top: '#33204f', gear: 'mic', shadow: [3, 4], lip: 4, cheek: [2, 3], brow: 0 },
  hanbok: { say: '한복 입고 잔치에 가요', name: '한복 잔치', skin: 1, hair: '#2a2230', cut: 'bun', top: '#ff9db0', gear: 'hanbok', shadow: [0, 5], lip: 0, cheek: [0, 3], brow: 2 },
  model: { say: '패션쇼에 서는 날이에요', name: '패션모델', skin: 4, hair: '#231c22', cut: 'curl', top: '#ff7d5e', gear: 'ring', shadow: [2, 5], lip: 0, cheek: [2, 2], brow: 0 },
  granny: { say: '일흔 번째 생일이에요', name: '칠순 잔치', skin: 2, hair: '#d8d5dc', cut: 'curl', top: '#a98bf0', gear: 'pearl', shadow: [1, 3], lip: 3, cheek: [1, 3], brow: 2 },
  bride: { say: '오늘 결혼해요!', name: '신부', skin: 0, hair: '#6b4030', cut: 'bun', top: '#ffffff', gear: 'veil', shadow: [0, 2], lip: 1, cheek: [0, 3], brow: 2 }
};
const DAYS = [
  { name: '볼 톡톡, 입술 쓱', time: 80, need: 3, v: 1, list: [['party', 'cheek', 'lip'], ['photo', 'lip']], hint: '사진과 똑같이 화장해요' },
  { name: '피부 화장', time: 90, need: 4, v: 1, list: [['news', 'tone', 'base'], ['party', 'base', 'cheek']], hint: '피부와 똑같은 색을 골라요' },
  { name: '눈썹 그리기', time: 95, need: 4, v: 1.05, list: [['photo', 'brow', 'lip'], ['hanbok', 'base', 'brow']], hint: '점선을 따라 살살' },
  { name: '아이섀도', time: 110, need: 4, v: 1.1, list: [['singer', 'shadow', 'lip'], ['granny', 'brow', 'shadow']], hint: '연한 색 먼저, 진한 색은 눈꼬리에' },
  { name: '손님 세 명', time: 150, need: 6, v: 1.1, list: [['bride', 'tone', 'base', 'lip'], ['news', 'brow'], ['party', 'shadow', 'cheek']], hint: '오늘은 손님이 세 명!' },
  { name: '속눈썹 마스카라', time: 150, need: 6, v: 1.15, list: [['model', 'lash', 'lip'], ['photo', 'shadow', 'lash'], ['hanbok', 'cheek']], hint: '아래에서 위로 쓸어 올려요' },
  { name: '아이라인', time: 160, need: 6, v: 1.2, list: [['singer', 'liner', 'lash'], ['granny', 'base', 'cheek'], ['bride', 'liner', 'lip']], hint: '눈 끝을 살짝 올려요' },
  { name: '패션쇼 뒤편', time: 185, need: 6, v: 1.3, list: [['model', 'tone', 'base', 'liner'], ['singer', 'shadow', 'lip'], ['party', 'brow', 'lash']], hint: '모델이 기다리고 있어요' },
  { name: '무대 화장', time: 200, need: 6, v: 1.4, list: [['singer', 'base', 'liner', 'lip'], ['news', 'tone', 'brow'], ['hanbok', 'shadow', 'lash']], hint: '멀리서도 또렷하게!' },
  { name: '결혼식 날', time: 225, need: 6, v: 1.5, list: [['granny', 'base', 'brow', 'lip'], ['photo', 'shadow', 'cheek'], ['bride', 'tone', 'liner', 'lash', 'lip']], hint: '신부의 하루를 빛내 줘요' }
];
const PAL = (i, n) => [460, 25 + (i - (n - 1) / 2) * 94], FACE = { x: 0, y: 35, a: 172, b: 200 };
// 눈을 감은 모습의 눈꺼풀: 위쪽 선과 속눈썹 선
const lidTop = x => 55 - 165 * Math.sqrt(Math.max(0, 1 - (x / 250) ** 2)), lidLow = x => 60 + 72 * (1 - (x / 250) ** 2);
const lipTop = x => { const u = Math.min(1, Math.abs(x) / 215); return 30 - 92 * Math.pow(1 - u * u, .8) + 27 * Math.exp(-((x / 40) ** 2)); }, lipLow = x => { const u = Math.min(1, Math.abs(x) / 215); return 30 + 105 * Math.pow(1 - u * u, .9); };
const BROWS = [[[36, -78], [88, -90], [138, -62]], [[34, -76], [84, -82], [138, -68]], [[36, -74], [80, -86], [132, -56]]]; // 0 아치 1 곧은 2 부드러운
const LASH = Array.from({ length: 9 }, (_, i) => { const x = -200 + i * 50, y = 70 - 135 * Math.sqrt(1 - (x / 240) ** 2), a = -Math.PI / 2 + x / 240 * .75; return { r: [x, y], t: [x + Math.cos(a) * 105, y + Math.sin(a) * 105] }; });
const grid = (x0, y0, x1, y1, inside, gap = 24) => { const o = []; for (let y = y0; y <= y1; y += gap) for (let x = x0; x <= x1; x += gap) if (inside(x, y)) o.push({ x, y, on: false }); return o; };
const LID = grid(-250, -115, 250, 135, (x, y) => y > lidTop(x) && y < lidLow(x)), LIP = grid(-215, -70, 215, 140, (x, y) => y > lipTop(x) + 4 && y < lipLow(x) - 4, 20), LIPOUT = grid(-280, -130, 280, 200, (x, y) => Math.abs(x) > 222 || y < lipTop(x) - 14 || y > lipLow(x) + 14, 24);
const copy = l => l.map(c => ({ x: c.x, y: c.y, on: false }));
function rub(cells, a, b, R) { let k = 0; const n = Math.ceil(dist(...a, ...b) / 14) || 1; for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n; for (const c of cells) if (!c.on && dist(c.x, c.y, x, y) < R) { c.on = true; k++; } } return k; }
const palette = (s, all, want, n) => shuffle(s.rng, [want, ...shuffle(s.rng, all.map((_, i) => i).filter(i => i !== want)).slice(0, n - 1)]);
function choose(s, p, x, y) { // 오른쪽 화장품에서 색 고르기. 고르는 자리를 눌렀으면 참
  const i = p.opt.findIndex((_, i) => dist(x, y, ...PAL(i, p.opt.length)) < 56); if (i < 0) return x > 340;
  if (p.opt[i] === p.want) { if (p.pick !== p.want) s.ev.push({ k: 'snap', x: PAL(i, p.opt.length)[0], y, s: '이 색!' }); p.pick = p.want; } else if (p.pick !== p.want) { p.bad += .06; s.ev.push({ k: 'no', x: 300, y: 0, s: '사진과 다른 색이에요' }); } return true;
}
const need = (s, p) => { if (p.pick === p.want) return false; s.ev.push({ k: 'no', x: 200, y: 0, s: '먼저 색을 골라요' }); return true; };
// 문질러 채우는 놀이의 손놀림
const brush = (R, after) => ({ down(s, p, x, y) { if (p.opt && choose(s, p, x, y)) { s.hold = null; return; } if (p.out || p.opt && need(s, p)) { s.hold = null; return; } s.hold.at = [x, y]; p.ink.push([[x, y]]); }, move(s, p, x, y) { const h = s.hold; if (!h || !h.at || p.out) return; rub(p.cells, h.at, [x, y], R(s)); if (p.extra) rub(p.extra, h.at, [x, y], 10); p.ink[p.ink.length - 1].push([x, y]); h.at = [x, y]; s.ev.push({ k: 'dab', x, y }); if (p.cells.filter(c => c.on).length >= p.cells.length * .96) { s.hold = null; after(s, p); } } });
// 점선을 따라 그리는 놀이
const even = (raw, gap = 9) => { const out = []; for (let i = 0; i < raw.length - 1; i++) { const a = raw[Math.max(0, i - 1)], b = raw[i], c = raw[i + 1], d = raw[Math.min(raw.length - 1, i + 2)], n = Math.ceil(dist(...b, ...c) / gap); for (let j = 0; j < n; j++) { const u = j / n; out.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3))); } } out.push(raw[raw.length - 1]); return out; };
const draw = (icon, tell, lines, free) => ({ icon, tell, open(s, p) { p.lines = lines(s).map(l => even(l)); p.li = 0; p.i = 0; p.sum = 0; p.cnt = 0; p.ink = []; },
  down(s, p, x, y) { const l = p.lines[p.li]; if (p.out) return; if (!p.i && dist(x, y, ...l[l.length - 1]) < dist(x, y, ...l[0])) l.reverse(); if (dist(x, y, ...l[p.i]) > 66) { s.hold = null; s.ev.push({ k: 'no', x: l[p.i][0], y: l[p.i][1] - 50, s: '노란 점에서 시작!' }); return; } p.ink.push([[x, y]]); s.hold.at = [x, y]; },
  move(s, p, x, y) { const h = s.hold, l = p.lines[p.li]; if (!h || !h.at || p.out) return; const n = Math.ceil(dist(...h.at, x, y) / 8), a = h.at; for (let k = 1; k <= n; k++) { const q = [a[0] + (x - a[0]) * k / n, a[1] + (y - a[1]) * k / n]; let bi = p.i, bd = 1e9; for (let j = p.i; j <= Math.min(l.length - 1, p.i + 6); j++) { const d = dist(...l[j], ...q); if (d < bd) { bd = d; bi = j; } }
      if (bd > 62) { p.bad += .04; s.hold = null; s.ev.push({ k: 'no', x: q[0], y: q[1] - 60, s: '점선에서 벗어났어요' }); return; } const u = .3 + s.up.steady * .15; p.i = bi; p.sum += bd * (1 - s.up.steady * .15); p.cnt++; p.ink[p.ink.length - 1].push([q[0] + (l[bi][0] - q[0]) * u, q[1] + (l[bi][1] - q[1]) * u]);
      if (p.i >= l.length - 2) { p.i = 0; p.li++; s.hold = null; s.ev.push({ k: 'snap', x: q[0], y: q[1], s: '슥!' }); if (p.li >= p.lines.length) p.out = .01; return; } } h.at = [x, y]; },
  step(s, p, dt) { if (p.out && (p.out += dt) > .7) G.done(s, 1 - Math.max(0, p.sum / p.cnt - 9) / (46 / s.cfg.v) - slow(p.t, free, 40)); } });
const PLAYS = {
  tone: { icon: '🧴', tell: '피부와 똑같은 색을 골라요',
    open(s, p) { const k = s.round.skin, a = clamp(k - 1, 0, 2); p.opt = shuffle(s.rng, [a, a + 1, a + 2]); p.want = k; p.no = []; p.test = -1; },
    down(s, p, x, y) { if (p.out) return; const i = p.opt.findIndex((_, i) => Math.abs(x - 455) < 115 && Math.abs(y - PAL(i * 1.6, 4.2)[1]) < 72); if (i < 0 || p.no.includes(p.opt[i])) return; p.test = p.opt[i]; if (p.test === p.want) { p.out = .01; s.ev.push({ k: 'ok', x: 0, y: -100, s: '피부와 딱 맞아요!' }); } else { p.bad += .15; p.no.push(p.test); s.ev.push({ k: 'no', x: 0, y: -100, s: p.test < p.want ? '피부보다 밝아요' : '피부보다 어두워요' }); } },
    step(s, p, dt) { if (p.out && (p.out += dt) > 1) G.done(s, 1 - slow(p.t, 11, 40)); } },
  base: { icon: '🧽', tell: '퍼프로 얼굴을 골고루 톡톡 문질러요', open(s, p) { const F = FACE; p.cells = grid(F.x - F.a, F.y - F.b, F.x + F.a, F.y + F.b, (x, y) => ((x - F.x) / (F.a - 8)) ** 2 + ((y - F.y) / (F.b - 8)) ** 2 < 1, 26); p.ink = []; },
    ...brush(s => 50 + s.up.sponge * 9, (s, p) => { p.out = .01; s.ev.push({ k: 'ok', x: 0, y: -120, s: '피부가 환해졌어요!' }); }), step(s, p, dt) { if (p.out && (p.out += dt) > .8) G.done(s, 1 - slow(p.t, 14, 34)); } },
  brow: draw('✏️', '점선을 따라 눈썹을 그려요', s => { const b = BROWS[s.round.brow].map(([x, y]) => [x * 1.02, y + 10]); return [b.map(([x, y]) => [-x, y]), b]; }, 12),
  shadow: { icon: '🎨', tell: '색을 골라 눈두덩에 발라요', open(s, p) { p.ph = 0; p.done = []; this.set(s, p); },
    set(s, p) { p.want = s.round.shadow[p.ph]; p.pick = -1; p.opt = palette(s, SHADES, p.want, s.n < 7 ? 4 : 5); p.cells = copy(p.ph ? LID.filter(c => c.x > 75) : LID); p.ink = []; },
    ...brush(s => 44 + s.up.sponge * 8, (s, p) => { p.done.push(p.want); s.ev.push({ k: 'ok', x: 0, y: -140, s: p.ph ? '눈매가 깊어졌어요!' : '이제 눈꼬리에 진한 색!' }); if (p.ph) p.out = .01; else { p.ph = 1; PLAYS.shadow.set(s, p); } }), step(s, p, dt) { if (p.out && (p.out += dt) > .8) G.done(s, 1 - slow(p.t, 22, 40)); } },
  liner: draw('🖋️', '속눈썹 바로 위에 선을 그려요', () => [[[-236, 72], [-150, 108], [-40, 130], [70, 126], [170, 98], [232, 62], [272, 22]]], 9),
  lash: { icon: '👁️', tell: '속눈썹을 아래에서 위로 쓸어 올려요', open(s, p) { p.l = LASH.map(() => 0); },
    move(s, p, x, y) { const h = s.hold; if (!h || p.out) return; const a = h.at || [x, y], n = Math.ceil(dist(...a, x, y) / 12) || 1, R = 34 + s.up.candy * 6; for (let k = 0; k <= n; k++) { const q = [a[0] + (x - a[0]) * k / n, a[1] + (y - a[1]) * k / n]; LASH.forEach((l, i) => { if (p.l[i] === 0 && dist(...q, ...l.r) < R) p.l[i] = 1; else if (p.l[i] === 1 && dist(...q, ...l.t) < R + 14) { p.l[i] = 2; s.ev.push({ k: 'snap', x: l.t[0], y: l.t[1] }); } }); } h.at = [x, y]; if (p.l.every(v => v === 2)) { p.out = .01; s.ev.push({ k: 'ok', x: 0, y: 200, s: '속눈썹이 쫙!' }); } },
    up(s, p) { p.l = p.l.map(v => v === 1 ? 0 : v); }, step(s, p, dt) { if (p.out && (p.out += dt) > .8) G.done(s, 1 - slow(p.t, 16, 36)); } },
  cheek: { icon: '🌸', tell: '색을 골라 양쪽 볼을 똑같이 톡톡!', open(s, p) { [p.want, p.n] = s.round.cheek; p.pick = -1; p.opt = palette(s, CHEEKS, p.want, 3); p.lv = [0, 0]; },
    down(s, p, x, y) { if (p.out || choose(s, p, x, y)) return; const i = [-1, 1].findIndex(d => dist(x, y, d * 100, 95) < 82); if (i < 0 || need(s, p)) return; if (++p.lv[i] > p.n) { p.lv[i] = 0; p.bad += .05; s.ev.push({ k: 'no', x: [-100, 100][i], y: 0, s: '너무 진해요. 다시!' }); return; } s.ev.push({ k: 'pat', x: [-100, 100][i], y: 95, n: p.lv[i] }); },
    step(s, p, dt) { if (p.lv.every(v => v === p.n)) { if (!p.out) s.ev.push({ k: 'ok', x: 0, y: -110, s: '발그레, 예쁜 볼!' }); p.out = (p.out || 0) + dt; if (p.out > .8) G.done(s, 1 - slow(p.t, 13, 36)); } } },
  lip: { icon: '💄', tell: '색을 골라 입술 안쪽만 발라요', open(s, p) { p.want = s.round.lip; p.pick = -1; p.opt = palette(s, LIPS, p.want, s.n < 6 ? 4 : 5); p.cells = copy(LIP); p.extra = copy(LIPOUT); p.ink = []; },
    ...brush(s => 29 + s.up.sponge * 6, (s, p) => { p.out = .01; p.spill = p.extra.filter(c => c.on).length; s.ev.push({ k: 'ok', x: 0, y: -160, s: p.spill < 8 ? '깔끔하게 발랐어요!' : '예쁜 색이에요!' }); }), step(s, p, dt) { if (p.out && (p.out += dt) > .8) G.done(s, 1 - Math.max(0, p.spill - 6) * .012 - slow(p.t, 18, 40)); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '인기 화장대', moreTime: 190 });
// ── 자유 화장대: 시간과 점수 없이 마음대로 (0일째로 시작한다. 끝없는 판의 놀이 목록에는 끼지 않게 숨겨 둔다) ──
const DARK = [['#2a1c2a', '검정'], ['#8a5236', '갈색']], SHAPE = [['#6b4030', '아치'], ['#6b4030', '일자'], ['#6b4030', '둥근']];
const KIT = [['shadow', '🎨', '섀도', SHADES], ['liner', '🖋️', '라인', DARK], ['lash', '👁️', '속눈썹', DARK], ['brow', '✏️', '눈썹', SHAPE], ['cheek', '🌸', '볼', CHEEKS], ['lip', '💄', '입술', LIPS]];
const KITPOS = i => [-530 + i % 2 * 118, -205 + (i / 2 | 0) * 112], FBTN = [['snap', '📸 찰칵!'], ['wipe', '지우기'], ['next', '다음 손님']], FPOS = i => [-471, 122 + i * 78];
const ZONE = { shadow: [80, -14, 66], liner: [80, -4, 66], lash: [80, -4, 66], brow: [86, -66, 66], cheek: [100, 95, 72], lip: [0, 148, 78] };
Object.defineProperty(PLAYS, 'free', { value: { icon: '💖', tell: '색을 고르고 얼굴에 발라요', open(s, p) { p.tool = 5; p.col = 0; p.look = {}; },
  down(s, p, x, y) {
    const k = KIT.findIndex((_, i) => Math.abs(x - KITPOS(i)[0]) < 57 && Math.abs(y - KITPOS(i)[1]) < 54); if (k >= 0) { p.tool = k; p.col = 0; s.hold = null; s.ev.push({ k: 'grab' }); return; }
    const b = FBTN.findIndex((_, i) => Math.abs(x + 471) < 118 && Math.abs(y - FPOS(i)[1]) < 37); if (b >= 0) { s.hold = null; if (b) p.look = {}; if (b === 2) { const l = Object.values(ROUNDS); s.round = l[(l.indexOf(s.round) + 1) % l.length]; } s.ev.push(b ? { k: 'enter' } : { k: 'photo', look: { ...p.look } }); return; }
    const opt = KIT[p.tool][3], c = opt.findIndex((_, i) => dist(x, y, ...PAL(i, opt.length)) < 50); if (c >= 0) { p.col = c; s.hold = null; s.ev.push({ k: 'grab' }); return; }
    const t = KIT[p.tool][0], [zx, zy, zr] = ZONE[t]; if (dist(Math.abs(x), y, zx, zy) > zr) return; const old = p.look[t];
    p.look[t] = t === 'cheek' ? [p.col, old && old[0] === p.col ? old[1] % 3 + 1 : 1] : t === 'shadow' ? [p.col, old && old[1] !== undefined && old[0] !== p.col ? old[0] : p.col] : t === 'liner' || t === 'lash' ? DARK[p.col][0] : p.col; s.ev.push({ k: 'snap', x, y });
  } } });
{ const day = G.newDay; G.newDay = (n, up, rng = Math.random, ease) => { if (n) return day(n, up, rng, ease); const s = { ...day(1, up, rng), n: 0, cfg: { free: true, name: '자유 화장대', hint: '마음대로 화장해 봐요', list: [], need: 0, v: 1 }, steps: [], left: Infinity, ev: [], phase: 'work', round: pick(rng, Object.values(ROUNDS)) }; s.now = { k: 'free', t: 0, bad: 0 }; PLAYS.free.open(s, s.now); return s; }; }
if (typeof module !== 'undefined') module.exports = { G, PAL, LASH, LID, LIP, SKINS, SHADES, LIPS, CHEEKS };
