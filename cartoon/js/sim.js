// 만화가 게임의 규칙 (펜 선, 지우개, 표정, 색칠, 효과음, 집중선, 네 컷 순서)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { pen: [60, 120, 200], eraser: [60, 120], speed: [60, 120, 200] };
const COL = ['#ff5a6e', '#ffc531', '#4fc37a', '#4aa8f0', '#a678e8', '#ff9bc4', '#ffffff'];
// ── 주인공 그림: 조각마다 닫힌 선. 뒤의 조각이 위에 온다 ──
function even(raw, gap = 9) { const out = []; for (let i = 0; i < raw.length - 1; i++) { const a = raw[i], b = raw[i + 1], n = Math.max(1, Math.ceil(dist(...a, ...b) / gap)); for (let j = 0; j < n; j++) out.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } out.push(raw[raw.length - 1]); return out; }
function loop1(p) { const o = [], n = p.length; for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n]; for (let u = 0; u < 1; u += .125) o.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3))); } o.push(o[0]); return even(o); }
const flat = p => even([...p, p[0]]), ov = (x, y, a, b) => even(Array.from({ length: 33 }, (_, i) => [x + Math.sin(i * Math.PI / 16) * a, y - Math.cos(i * Math.PI / 16) * b]));
const ART = {
  cat: { face: [0, -10, 1], p: [flat([[-125, -70], [-135, -205], [-55, -135], [55, -135], [135, -205], [125, -70], [160, 20], [120, 115], [0, 145], [-120, 115], [-160, 20]]), ov(0, 72, 62, 42), flat([[-95, 150], [0, 178], [95, 150], [95, 226], [0, 198], [-95, 226]])] },
  robot: { face: [0, -10, .9], p: [flat([[-150, -120], [150, -120], [150, 130], [-150, 130]]), flat([[-112, -78], [112, -78], [112, 82], [-112, 82]]), ov(0, -170, 36, 36)] },
  dino: { face: [20, -40, .85], p: [loop1([[-120, 190], [-140, 40], [-110, -110], [0, -175], [120, -120], [150, -30], [110, 40], [80, 90], [120, 190], [0, 212]]), ov(0, 130, 62, 66), flat([[-122, -112], [-200, -130], [-150, -50], [-215, -30], [-145, 25], [-205, 70], [-138, 100]])] },
  ghost: { face: [0, -20, 1], p: [loop1([[-145, 185], [-150, -30], [-90, -150], [0, -180], [90, -150], [150, -30], [145, 185], [75, 135], [0, 190], [-75, 135]]), ov(0, 100, 40, 30), flat([[-80, -152], [-62, -228], [62, -228], [80, -152]])] },
  rocket: { face: [0, -20, .7], p: [loop1([[0, -225], [85, -110], [95, 40], [70, 130], [-70, 130], [-95, 40], [-85, -110]]), ov(0, -20, 68, 68), loop1([[-55, 140], [55, 140], [40, 190], [0, 228], [-40, 190]])] },
  hero: { face: [0, -20, 1], p: [ov(0, -10, 145, 155), loop1([[-140, -50], [-60, -72], [0, -52], [60, -72], [140, -50], [130, 14], [60, 24], [0, 4], [-60, 24], [-130, 14]]), flat([[-150, 145], [150, 145], [190, 225], [0, 195], [-190, 225]])] },
  whale: { face: [-50, 10, .75], p: [loop1([[-210, 40], [-150, -70], [-20, -100], [100, -60], [160, 10], [225, -70], [215, 60], [150, 110], [40, 160], [-120, 150]]), loop1([[-190, 95], [-60, 92], [90, 105], [30, 150], [-110, 146]]), loop1([[-30, -120], [-80, -170], [-60, -220], [-10, -180], [40, -220], [60, -170], [10, -120]])] },
  star: { face: [0, 5, .8], p: [flat(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 118 : 215; return [Math.cos(a) * r, Math.sin(a) * r + 12]; })), flat([[-60, -110], [0, -226], [60, -110]]), ov(0, 148, 46, 34)] }
};
const ROUNDS = {
  cat: { say: '고양이 탐정 만화를 부탁해요', name: '고양이 탐정', bg: '#bfe6ff', c: [1, 6, 0] }, ghost: { say: '안 무서운 유령 이야기요!', name: '꼬마 유령', bg: '#cfc6f7', c: [6, 5, 4] },
  robot: { say: '착한 로봇이 나오면 좋겠어요', name: '착한 로봇', bg: '#ffe3b0', c: [3, 6, 0] }, dino: { say: '공룡이 학교에 가는 만화!', name: '공룡 초등생', bg: '#d8f3bf', c: [2, 1, 0] },
  star: { say: '별똥별 모험을 그려 줘요', name: '별똥별 모험', bg: '#c3ccf7', c: [1, 0, 5] }, whale: { say: '하늘을 나는 고래요!', name: '하늘 고래', bg: '#c9f0f0', c: [3, 6, 5] },
  hero: { say: '번개 영웅이 필요해요!', name: '번개 영웅', bg: '#ffd0d8', c: [1, 0, 3] }, rocket: { say: '로켓 타고 우주로 가요', name: '우주 로켓', bg: '#c7d0ee', c: [6, 3, 0] }
};
const MOODS = [['신난', '선물이다! 야호!', '오늘 소풍 간대!', '내가 일등이야!'], ['화난', '누가 내 빵 먹었어?!', '새치기하지 마!', '왜 자꾸 놀려!'], ['슬픈', '아이스크림이 떨어졌어…', '친구가 이사 간대…', '우산을 잃어버렸어…'], ['깜짝 놀란', '으악! 귀신이다!', '뭐? 오늘 시험이라고?!', '앗! 벌레다!']];
const SFX = [['🎈', '펑!', 1], ['⚡', '번쩍!', 2], ['😴', '쿨쿨', 3], ['🏃', '후다닥', 4], ['⏰', '따르릉', 5], ['🌧️', '주룩주룩', 6], ['💓', '두근두근', 7], ['🐸', '개굴개굴', 8], ['🚗', '부릉부릉', 9], ['🌟', '반짝반짝', 2], ['🐈', '살금살금', 10], ['🍜', '후루룩', 11], ['🐶', '멍멍!', 12], ['👏', '짝짝짝', 13], ['🤧', '에취!', 14], ['🔔', '딸랑딸랑', 5]];
const STORY = [[['🌰', '씨앗을 심었어요'], ['🌱', '싹이 났어요'], ['🌻', '꽃이 폈어요'], ['🐝', '꽃에 벌이 왔어요']], [['🥚', '알이 하나 있어요'], ['🐣', '껍데기를 깼어요'], ['🐥', '병아리가 됐어요'], ['🐓', '닭으로 자랐어요']], [['⏰', '늦잠을 잤어요'], ['🏃', '학교로 뛰었어요'], ['🏫', '교문이 닫혔어요'], ['😅', '앗, 일요일이네!']], [['☁️', '먹구름이 왔어요'], ['🌧️', '비가 쏟아져요'], ['🌤️', '비가 그쳤어요'], ['🌈', '무지개가 떴어요']], [['🎁', '상자를 받았어요'], ['✂️', '리본을 잘랐어요'], ['📦', '뚜껑을 열었어요'], ['🐶', '강아지가 나왔어요!']], [['🛒', '밀가루를 사 왔어요'], ['🥣', '반죽을 저었어요'], ['🔥', '오븐에 구웠어요'], ['🍰', '케이크를 먹어요']]];
const DAYS = [
  { name: '첫 펜 선', time: 80, need: 3, v: 1, list: [['cat', 'ink', 'color'], ['ghost', 'ink']], hint: '점선을 따라 쓱쓱 그려요' },
  { name: '지우개 싹싹', time: 95, need: 4, v: 1, list: [['robot', 'erase', 'color'], ['star', 'ink', 'erase']], hint: '연필 자국을 문질러 지워요' },
  { name: '표정 그리기', time: 105, need: 4, v: 1.05, list: [['dino', 'ink', 'mood'], ['whale', 'color', 'mood']], hint: '대사에 맞는 눈과 입을 골라요' },
  { name: '쾅! 효과음', time: 110, need: 4, v: 1.1, list: [['hero', 'mood', 'sfx'], ['cat', 'erase', 'sfx']], hint: '장면에 어울리는 소리는?' },
  { name: '집중선 휙휙', time: 145, need: 6, v: 1.2, list: [['rocket', 'ink', 'speed'], ['ghost', 'sfx'], ['robot', 'speed', 'color']], hint: '바깥에서 가운데로 휙!' },
  { name: '네 컷 만화', time: 155, need: 6, v: 1.25, list: [['star', 'panel', 'color'], ['dino', 'speed', 'mood'], ['whale', 'panel']], hint: '이야기 차례를 맞춰요' },
  { name: '마감이 코앞', time: 160, need: 6, v: 1.35, list: [['hero', 'ink', 'erase'], ['cat', 'mood', 'speed'], ['rocket', 'panel', 'sfx']], hint: '마감 시간이 다가와요' },
  { name: '인기 연재', time: 175, need: 6, v: 1.45, list: [['ghost', 'ink', 'color', 'sfx'], ['star', 'speed'], ['robot', 'panel', 'mood']], hint: '독자들이 기다려요!' },
  { name: '만화책 만들기', time: 190, need: 6, v: 1.55, list: [['whale', 'ink', 'erase', 'color'], ['hero', 'mood', 'sfx'], ['dino', 'panel']], hint: '드디어 책이 나와요' },
  { name: '사인회 날', time: 215, need: 7, v: 1.65, list: [['rocket', 'ink', 'color', 'speed'], ['cat', 'panel', 'sfx'], ['ghost', 'mood', 'erase']], hint: '최고의 만화를 보여 줘요!' }
];
const SW = i => [470, -205 + i * 78], EYE = i => [92 + i * 138, -70], LIP = i => [92 + i * 138, 120], WORD = i => [-330 + i * 330, 215], CELL = i => [-260 + i % 2 * 520, -125 + (i >> 1) * 235], NS = 10;
const secAt = i => { const a = (i + .5) * Math.PI * 2 / NS; return [Math.cos(a) * 470, Math.sin(a) * 235 + 10]; };
function inside(l, x, y) { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; }
const PLAYS = {
  ink: { icon: '🖊️', tell: '노란 점에서 시작해 연필 선을 따라 그려요',
    open(s, p) { p.lines = ART[s.id].p.map(l => l.slice()); p.li = 0; p.i = 0; p.sum = 0; p.cnt = 0; p.ink = []; },
    down(s, p, x, y) { const l = p.lines[p.li]; if (p.out) return; if (dist(x, y, ...l[p.i]) > 68) { s.hold = null; s.ev.push({ k: 'no', x: l[p.i][0], y: l[p.i][1] - 50, s: '노란 점에서 시작!' }); return; } p.ink.push([[x, y]]); s.hold.at = [x, y]; },
    move(s, p, x, y) { const h = s.hold; if (!h || !h.at || p.out) return; let l = p.lines[p.li]; if (!p.i && dist(x, y, h.x0, h.y0) > 16 && dist(x, y, ...l[l.length - 5]) < dist(x, y, ...l[4])) l.reverse(); if (!p.i && dist(x, y, h.x0, h.y0) <= 16) return;
      const a = h.at, n = Math.ceil(dist(...a, x, y) / 8) || 1, u = .35 + s.up.pen * .13; for (let k = 1; k <= n; k++) { const q = [a[0] + (x - a[0]) * k / n, a[1] + (y - a[1]) * k / n]; let bi = p.i, bd = 1e9; for (let j = p.i; j <= Math.min(l.length - 1, p.i + 7); j++) { const d = dist(...l[j], ...q); if (d < bd) { bd = d; bi = j; } }
        if (bd > 64) { p.bad += .03; s.hold = null; s.ev.push({ k: 'no', x: q[0], y: q[1] - 60, s: '선에서 벗어났어요' }); return; } p.i = bi; p.sum += bd * (1 - s.up.pen * .15); p.cnt++; p.ink[p.ink.length - 1].push([q[0] + (l[bi][0] - q[0]) * u, q[1] + (l[bi][1] - q[1]) * u]); if (p.i >= l.length - 2) { p.i = 0; p.li++; s.hold = null; s.ev.push({ k: 'snap', x: q[0], y: q[1], s: '슥!' }); if (p.li >= p.lines.length) p.out = .01; return; } } h.at = [x, y]; },
    step(s, p, dt) { if (p.out && (p.out += dt) > .8) G.done(s, 1 - Math.max(0, p.sum / p.cnt - 10) / 46 - slow(p.t, 24, 44)); } },
  erase: { icon: '🧽', tell: '연필 자국을 문질러 깨끗이 지워요',
    open(s, p, v, r) { p.c = []; for (let x = -225; x <= 225; x += 30) for (let y = -225; y <= 235; y += 30) p.c.push({ x, y, on: false }); p.m = Array.from({ length: 26 }, () => { const x = (r() - .5) * 400, y = (r() - .5) * 400, a = r() * 6.3; return [x, y, x + Math.cos(a) * 90, y + Math.sin(a) * 90]; }); p.gone = []; },
    move(s, p, x, y) { const h = s.hold; if (!h || p.out) return; const a = h.at || [x, y], n = Math.ceil(dist(...a, x, y) / 14) || 1, R = 56 + s.up.eraser * 11; h.at = [x, y]; for (let k = 0; k <= n; k++) { const q = [a[0] + (x - a[0]) * k / n, a[1] + (y - a[1]) * k / n]; for (const c of p.c) if (!c.on && dist(c.x, c.y, ...q) < R) c.on = true; } p.gone.push([...a, x, y]); s.ev.push({ k: 'dab', x, y }); if (p.c.filter(c => c.on).length > p.c.length * .95) { p.out = .01; s.ev.push({ k: 'ok', x: 0, y: -150, s: '깨끗해요!' }); } },
    step(s, p, dt) { if (p.out && (p.out += dt) > .9) G.done(s, 1 - slow(p.t, 15, 34)); } },
  mood: { icon: '😮', tell: '대사에 어울리는 눈과 입을 골라요',
    open(s, p, v, r) { p.q = shuffle(r, [0, 1, 2, 3]).slice(0, 3).map(m => ({ m, s: pick(r, MOODS[m].slice(1)) })); p.i = 0; p.e = -1; p.l = -1; p.ok = 0; },
    down(s, p, x, y) { if (p.ok || p.out) return; const m = p.q[p.i].m, f = P => [0, 1, 2, 3].findIndex(i => Math.abs(P(i)[0] - x) < 68 && Math.abs(P(i)[1] - y) < 80), a = f(EYE), b = f(LIP); for (const [i, k, w] of [[a, 'e', '눈'], [b, 'l', '입']]) if (i >= 0 && i !== p[k]) { p[k] = i; if (i === m) s.ev.push({ k: 'snap', x: -270, y: -60 }); else { p.bad += .05; s.ev.push({ k: 'no', x: 260, y: -170, s: `이건 ${MOODS[i][0]} ${w}이에요` }); } } if (p.e === m && p.l === m) { p.ok = .01; s.ev.push({ k: 'ok', x: -270, y: -170, s: '딱 그 표정!' }); } },
    step(s, p, dt) { if (!p.ok || (p.ok += dt) < 1.1) return; if (++p.i >= p.q.length) { p.i--; if (!p.out) { p.out = 1; G.done(s, 1 - slow(p.t, 24, 46)); } } else { p.e = p.l = -1; p.ok = 0; } } },
  color: { icon: '🎨', tell: '견본과 같은 색을 골라 톡 칠해요',
    open(s, p, v, r) { p.want = shuffle(r, [0, 1, 2, 3, 4, 5]).slice(0, 3); p.want.push(pick(r, [0, 1, 2, 3, 4, 5].filter(c => c !== p.want[0]))); p.now = [6, 6, 6, 6]; p.col = -1; },
    down(s, p, x, y) { if (p.out) return; const c = [0, 1, 2, 3, 4, 5].find(i => dist(x, y, ...SW(i)) < 44); if (c !== undefined) { p.col = c; s.ev.push({ k: 'grab' }); return; } if (Math.abs(x + 20) > 330 || y < -262) return; if (p.col < 0) { s.ev.push({ k: 'no', x: 300, y: -100, s: '먼저 색을 골라요' }); return; }
      const A = ART[s.id].p, i = [2, 1, 0].find(i => inside(A[i], x, y)), j = i === undefined ? 3 : i; if (p.now[j] === p.col) return; p.now[j] = p.col; if (p.col === p.want[j]) s.ev.push({ k: 'snap', x, y, s: '쓱!' }); else { p.bad += .05; s.ev.push({ k: 'no', x, y: y - 30, s: '견본과 다른 색이에요' }); } if (p.now.every((c, i) => c === p.want[i])) { p.out = .01; s.ev.push({ k: 'ok', x: 0, y: -160, s: '색칠 완성!' }); } },
    step(s, p, dt) { if (p.out && (p.out += dt) > .9) G.done(s, 1 - slow(p.t, 20, 40)); } },
  sfx: { icon: '💥', tell: '장면에 어울리는 소리 글자를 골라요',
    open(s, p, v, r) { p.q = shuffle(r, SFX).slice(0, 4).map(a => ({ a, w: shuffle(r, [a, ...shuffle(r, SFX.filter(b => b[2] !== a[2])).slice(0, 2)]) })); p.i = 0; p.ok = 0; p.no = []; },
    down(s, p, x, y) { if (p.ok || p.out) return; const q = p.q[p.i], i = [0, 1, 2].findIndex(i => Math.abs(WORD(i)[0] - x) < 152 && Math.abs(WORD(i)[1] - y) < 62); if (i < 0 || p.no.includes(i)) return; if (q.w[i] === q.a) { p.ok = .01; s.ev.push({ k: 'boom', x: 0, y: -40, s: '' }); } else { p.no.push(i); p.bad += .07; s.ev.push({ k: 'no', x: 0, y: -190, s: '이 장면 소리가 아니에요' }); } },
    step(s, p, dt) { if (!p.ok || (p.ok += dt) < 1.1) return; if (p.i >= p.q.length - 1) { if (!p.out) { p.out = 1; G.done(s, 1 - slow(p.t, 20, 42)); } } else { p.i++; p.ok = 0; p.no = []; } } },
  speed: { icon: '⚡', tell: '바깥에서 주인공 쪽으로 휙휙 그어요',
    open(s, p) { p.on = Array(NS).fill(null); },
    down(s, p, x, y) { if (p.out) return; if (Math.hypot(x / 470, (y - 10) / 235) < .62) { s.hold = null; s.ev.push({ k: 'no', x: 0, y: -170, s: '바깥쪽에서 시작해요' }); return; } s.hold.a = [x, y]; },
    move(s, p, x, y) { const h = s.hold; if (!h || !h.a || p.out) return; p.pen = [...h.a, x, y]; if (Math.hypot(x / 470, (y - 10) / 235) > .55) return; const a = (Math.atan2((h.a[1] - 10) / 235, h.a[0] / 470) / Math.PI / 2 * NS + NS) % NS - .5, gap = i => { const d = Math.abs(i - a) % NS; return Math.min(d, NS - d); }, i = p.on.map((v, i) => i).filter(i => !p.on[i] && gap(i) < 1.05 + s.up.speed * .25).sort((a, b) => gap(a) - gap(b))[0]; s.hold = null; p.pen = null;
      if (i === undefined) { s.ev.push({ k: 'no', x: 0, y: -170, s: '빈 화살표 쪽에서!' }); return; } p.on[i] = h.a; s.ev.push({ k: 'snap', x: h.a[0] * .8, y: h.a[1] * .8, s: '휙!' }); if (p.on.every(Boolean)) { p.out = .01; s.ev.push({ k: 'boom', x: 0, y: -60, s: '두둥!' }); } },
    up(s, p) { p.pen = null; }, step(s, p, dt) { if (p.out && (p.out += dt) > 1.1) G.done(s, 1 - slow(p.t, 17, 32)); } },
  panel: { icon: '📖', tell: '이야기 차례대로 1, 2, 3, 4 눌러요',
    open(s, p, v, r) { const st = pick(r, STORY); p.st = shuffle(r, [0, 1, 2, 3]).map(i => ({ i, e: st[i][0], s: st[i][1], on: false })); p.at = 0; },
    down(s, p, x, y) { if (p.out) return; const i = p.st.findIndex((_, i) => Math.abs(CELL(i)[0] - x) < 245 && Math.abs(CELL(i)[1] - y) < 112), c = p.st[i]; if (!c || c.on) return; if (c.i === p.at) { c.on = true; p.at++; s.ev.push({ k: 'snap', x: CELL(i)[0], y: CELL(i)[1], s: `${p.at}` }); if (p.at > 3) { p.out = .01; s.ev.push({ k: 'ok', x: 0, y: -160, s: '이야기 완성!' }); } } else { p.bad += .1; s.ev.push({ k: 'no', x: CELL(i)[0], y: CELL(i)[1], s: p.at ? '그 전에 다른 일이 있어요' : '맨 처음은 어디일까요?' }); } },
    step(s, p, dt) { if (p.out && (p.out += dt) > 1.6) G.done(s, 1 - slow(p.t, 18, 40)); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '인기 만화', moreTime: 175 });
// ── 자유 만화: 시간과 점수 없이 그리고 붙이고 찍는다 (0일째. 끝없는 판의 놀이 목록에는 끼지 않게 숨겨 둔다) ──
const FCOL = ['#2a2440', '#ff4a5e', '#ff9a3c', '#ffd23e', '#3fbf6e', '#3f9cf0', '#9a6be0', '#ffffff'], FSIZE = [8, 18, 44], STK = ['😀', '😡', '😭', '😱', '💥', '⭐', '🐱', '👻', '쾅!', '말풍선'], FBTN = [['snap', '📸 찰칵!'], ['undo', '되돌리기'], ['wipe', '새 종이']];
const FC = i => [-552 + i % 2 * 92, -232 + (i >> 1) * 72], FS = i => [-566 + i * 62, 62], FB = i => [-506, 134 + i * 74], FK = i => [452 + i % 2 * 98, -215 + (i >> 1) * 97], PAGE = { x: -395, y: -262, w: 780, h: 575 }, onPage = (x, y) => x > PAGE.x && x < PAGE.x + PAGE.w && y > PAGE.y && y < PAGE.y + PAGE.h;
Object.defineProperty(PLAYS, 'free', { value: { icon: '💖', tell: '마음대로 그리고 붙여요', open(s, p) { p.c = 0; p.w = 1; p.ops = []; },
  down(s, p, x, y) { const hit = (n, P, r) => Array.from({ length: n }, (_, i) => i).find(i => dist(x, y, ...P(i)) < r); let i;
    if (onPage(x, y)) { s.hold.l = [FCOL[p.c], FSIZE[p.w], [Math.round(x), Math.round(y)]]; p.ops.push(s.hold.l); return; } if ((i = hit(8, FC, 38)) !== undefined) { p.c = i; s.ev.push({ k: 'grab' }); } else if ((i = hit(3, FS, 34)) !== undefined) { p.w = i; s.ev.push({ k: 'grab' }); } else if ((i = hit(10, FK, 48)) !== undefined) { s.hold.st = p.drag = [STK[i], x, y]; s.ev.push({ k: 'grab' }); }
    else if ((i = [0, 1, 2].find(i => Math.abs(x - FB(i)[0]) < 96 && Math.abs(y - FB(i)[1]) < 34)) !== undefined) { if (i === 0) s.ev.push({ k: 'photo', look: p.ops.slice(-120) }); else { if (i === 1) p.ops.pop(); else p.ops = []; s.ev.push({ k: 'tick' }); } } },
  move(s, p, x, y) { const h = s.hold; if (h.st) { h.st[1] = x; h.st[2] = y; } else if (h.l) { const l = h.l[h.l.length - 1]; if (dist(...l, x, y) > 5) h.l.push([Math.round(clamp(x, PAGE.x, PAGE.x + PAGE.w)), Math.round(clamp(y, PAGE.y, PAGE.y + PAGE.h))]); } },
  up(s, p, h) { p.drag = null; if (h.st && onPage(h.st[1], h.st[2])) { p.ops.push([h.st[0], Math.round(h.st[1]), Math.round(h.st[2])]); s.ev.push({ k: 'snap', x: h.st[1], y: h.st[2] }); } } } });
{ const day = G.newDay; G.newDay = (n, up, rng = Math.random, ease) => { if (n) return day(n, up, rng, ease); const s = { ...day(1, up, rng), n: 0, cfg: { free: true, name: '자유 만화', hint: '나만의 만화를 그려 봐요', list: [], need: 0, v: 1 }, steps: [], left: Infinity, ev: [], phase: 'work' }; s.now = { k: 'free', t: 0, bad: 0 }; PLAYS.free.open(s, s.now); return s; }; }
if (typeof module !== 'undefined') module.exports = { G, ART, COL, SW, EYE, LIP, WORD, CELL, NS, secAt, inside };
