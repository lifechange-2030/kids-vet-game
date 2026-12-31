// 피아니스트 게임의 규칙 (계이름, 건반 내려오기, 길게 누르기, 미끄러지기, 떨리는 소리)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { finger: [60, 120, 200], ear: [60, 120, 200], pedal: [60, 120] }, CHEER = '브라보!';
// 모두 저작권이 끝난 옛 곡. 다장조 흰 건반 열 개(낮은 도 0 ~ 높은 미 9)로 옮겼다
const TUNES = {
  star: [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0, 4, 4, 3, 3, 2, 2, 1, 4, 4, 3, 3, 2, 2, 1], lamb: [2, 1, 0, 1, 2, 2, 2, 1, 1, 1, 2, 4, 4, 2, 1, 0, 1, 2, 2, 2, 2, 1, 1, 2, 1, 0], joy: [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1, 2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 1, 0, 0],
  bell: [2, 2, 2, 2, 2, 2, 2, 4, 0, 1, 2, 3, 3, 3, 3, 3, 2, 2, 2, 2, 1, 1, 2, 1, 4], minuet: [4, 0, 1, 2, 3, 4, 0, 0, 5, 3, 4, 5, 6, 7, 0, 0, 3, 4, 3, 2, 1, 2, 3, 2, 1, 0], sleep: [2, 2, 4, 2, 2, 4, 2, 4, 7, 6, 5, 5, 4, 1, 2, 3, 1, 1, 2, 3, 1, 3, 6, 5, 4, 6, 7],
  home: [2, 4, 4, 2, 1, 0, 1, 2, 4, 2, 1, 2, 4, 4, 2, 1, 0, 1, 2, 1, 0, 0], canon: [9, 8, 7, 6, 5, 4, 5, 6, 7, 6, 5, 4, 3, 2, 3, 1]
};
// care: 이 무대에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람
const ROUNDS = {
  star: { say: '동생에게 작은 별을 들려줘요', e: '⭐', name: '작은 별', look: 0, bg: '#cfe0ff', care: ['key', 'tiles'], main: 'key' }, lamb: { say: '유치원에서 연주해 주세요', e: '🐑', name: '메리의 어린 양', look: 4, bg: '#d3f0cf', care: ['key', 'tiles', 'sweep'], main: 'tiles' },
  joy: { say: '합창단과 함께 연주해요!', e: '🎺', name: '환희의 송가', look: 1, bg: '#ffe58a', care: ['key', 'tiles', 'long'], main: 'tiles' }, bell: { say: '겨울 축제예요. 신나게!', e: '🔔', name: '징글벨', look: 2, bg: '#ffd0d0', care: ['tiles', 'sweep', 'trill'], main: 'sweep' },
  minuet: { say: '무도회에 어울리는 곡으로!', e: '👗', name: '미뉴에트 사장조', look: 5, bg: '#ffd9e6', care: ['key', 'tiles', 'trill'], main: 'trill' }, sleep: { say: '아기가 잠들게 천천히 쳐 줘요', e: '🌙', name: '브람스 자장가', look: 3, bg: '#c5cdf2', care: ['key', 'long'], main: 'long' },
  home: { say: '노을을 보며 잔잔하게 쳐 줘요', e: '🌇', name: '신세계로부터', look: 1, bg: '#ffdcc2', care: ['key', 'long', 'sweep'], main: 'long' }, canon: { say: '마지막 곡은 캐논이에요!', e: '🎻', name: '캐논', look: 3, bg: '#e5dcff', care: ['key', 'tiles', 'long', 'sweep', 'trill'], main: 'key' }
};
const DAYS = [
  { name: '첫 연주', time: 125, need: 4, v: 1, list: [['star', 'key'], ['lamb', 'tiles']], hint: '도레미를 찾아 톡!' },
  { name: '자장가', time: 125, need: 4, v: 1.1, list: [['sleep', 'long'], ['joy', 'tiles']], hint: '끝날 때까지 꾹!' },
  { name: '겨울 축제', time: 135, need: 4, v: 1.2, list: [['bell', 'sweep'], ['star', 'key', 'tiles']], hint: '건반 위를 주르륵!' },
  { name: '무도회', time: 145, need: 4, v: 1.3, list: [['minuet', 'tiles', 'trill'], ['home', 'long']], hint: '두 건반을 번갈아 빠르게!' },
  { name: '유치원 연주회', time: 205, need: 6, v: 1.42, list: [['lamb', 'key', 'tiles'], ['bell', 'sweep', 'trill'], ['sleep', 'long']], hint: '건반이 빨라져요' },
  { name: '합창단', time: 205, need: 6, v: 1.55, list: [['joy', 'tiles', 'long'], ['star', 'key'], ['minuet', 'trill']], hint: '계이름이 사라졌어요!' },
  { name: '노을 음악회', time: 210, need: 6, v: 1.68, list: [['home', 'key', 'long'], ['bell', 'tiles', 'sweep'], ['minuet', 'trill']], hint: '주르륵 갔다가 돌아와요' },
  { name: '콩쿠르', time: 215, need: 6, v: 1.8, list: [['minuet', 'key', 'trill'], ['joy', 'tiles', 'long'], ['bell', 'sweep']], hint: '심사 위원이 듣고 있어요' },
  { name: '전국 순회', time: 220, need: 6, v: 1.9, list: [['sleep', 'key', 'long'], ['lamb', 'tiles', 'sweep'], ['minuet', 'trill']], hint: '모두 빨라졌어요' },
  { name: '독주회', time: 280, need: 7, v: 2, list: [['joy', 'tiles', 'long'], ['home', 'long', 'sweep'], ['canon', 'key', 'tiles', 'trill']], hint: '오늘의 주인공은 너!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const NAMES = ['도', '레', '미', '파', '솔', '라', '시', '도', '레', '미'], FREQ = [523, 587, 659, 698, 784, 880, 988, 1047, 1175, 1319], KEYX = i => -486 + i * 108, keyAt = x => clamp(Math.round((x + 486) / 108), 0, 9), LANE = [-330, -110, 110, 330], ROW = 155, HIT = 195;
const ring = (s, k, len) => s.ev.push({ k: 'note', f: FREQ[k], len: len || .5, type: 'triangle', vol: .17 });
const PLAYS = {
  key: { icon: '🎼', tell: '음표에 맞는 건반을 톡!',
    open(s, p) { p.q = TUNES[s.id].slice(0, 22); p.n = p.q.length; p.i = 0; p.hit = 0; p.u = 0; p.gap = 0; p.life = 4.6 - s.cfg.v * .95 + s.up.ear * .15; p.press = -1; },
    next(s, p, k, good) { if (good) p.hit++; p.press = k; p.good = good; p.i++; p.u = 0; p.gap = .18; },
    down(s, p, x, y) { if (p.gap > 0 || p.i >= p.n || y < 20) return; const k = keyAt(x), good = k === p.q[p.i]; if (good) { ring(s, k); ok(s, KEYX(k), 40); } else no(s, KEYX(k), 40, `${NAMES[p.q[p.i]]}를 찾아요`); this.next(s, p, k, good); },
    step(s, p, dt) { if (p.gap > 0) { if ((p.gap -= dt) <= 0) { p.press = -1; if (p.i >= p.n) G.done(s, p.hit / p.n * 1.08); } return; } p.u += dt; if (p.u > p.life) { no(s, 0, -60, '조금 늦었어요'); this.next(s, p, -1, false); } } },
  tiles: { icon: '🎹', tell: '내려오는 검은 건반을 놓치지 말고 톡톡!',
    open(s, p) { const T = TUNES[s.id]; p.n = 34; p.q = []; let l = 1; for (let i = 0; i < p.n; i++) { let m; do m = Math.floor(s.rng() * 4); while (m === l || Math.abs(m - l) > 2 && s.rng() < .6); l = m; p.q.push({ l, f: T[i % T.length], st: 0 }); } p.pos = -2.2; p.i = 0; p.hit = 0; p.wrong = 0; p.fx = []; }, yOf: (p, i) => 200 - (i - p.pos) * ROW,
    down(s, p, x) { if (p.i >= p.n) return; const l = LANE.findIndex(a => Math.abs(a - x) < 110), c = p.q[p.i]; if (l < 0 || this.yOf(p, p.i) < -260) return; if (l === c.l) { c.st = 1; p.hit++; ring(s, c.f); ok(s, LANE[l], clamp(this.yOf(p, p.i), -200, 240)); p.i++; } else { p.wrong++; p.fx.push({ l, u: 0 }); no(s, LANE[l], 120, '빈칸이에요'); } },
    step(s, p, dt) { p.pos += (.8 + s.cfg.v * .34 + (p.i / p.n) * .22 - s.up.finger * .03) * dt; for (const f of p.fx) f.u += dt; p.fx = p.fx.filter(f => f.u < .3); while (p.i < p.n && this.yOf(p, p.i) > 345) { p.q[p.i].st = 2; no(s, LANE[p.q[p.i].l], 250, '놓쳤어요'); p.i++; } if (p.i >= p.n && (p.end = (p.end || 0) + dt) > .4) G.done(s, p.hit / p.n * 1.07 - p.wrong * .025); } },
  long: { icon: '⏳', tell: '막대가 선에 닿으면 꾹, 끝나면 떼요!',
    open(s, p) { const T = TUNES[s.id], v = s.cfg.v; p.n = 11; p.q = []; let t = 2.2, l = 0; for (let i = 0; i < p.n; i++) { let m; do m = Math.floor(s.rng() * 3); while (m === l); l = m; const d = [.9, 1.4, .7, 1.8][Math.floor(s.rng() * 4)]; p.q.push({ t, d, l, f: T[i % T.length], st: 0, a: 0, b: 0 }); t += d + 1.32 - v * .3; } p.V = 150 + v * 35; p.W = .5 - v * .06 + s.up.pedal * .04; p.sum = 0; p.on = null; },
    down(s, p, x) { const l = [-280, 0, 280].findIndex(a => Math.abs(a - x) < 140), c = p.q.find(c => !c.st); if (!c || Math.abs(c.t - p.t) > p.W) return; if (l !== c.l) { no(s, [-280, 0, 280][Math.max(0, l)], HIT, '다른 줄이에요'); return; } const e = Math.abs(c.t - p.t); c.st = 1; c.a = e < .18 ? 1 : .75; p.on = c; ring(s, c.f, c.d + .4); ok(s, [-280, 0, 280][l], HIT - 30, e < .18 ? '딱!' : ''); },
    fin(s, p, e) { const c = p.on, W = p.W; p.on = null; c.st = 2; c.b = e < .2 ? 1 : e < W ? .75 : .2; p.sum += c.a * .5 + c.b * .5; const x = [-280, 0, 280][c.l]; c.b > .5 ? ok(s, x, HIT - 30, c.b === 1 ? '완벽해요!' : '좋아요') : no(s, x, HIT - 30, p.t < c.t + c.d ? '너무 일찍 뗐어요' : '너무 길었어요'); s.hold = null; }, up(s, p) { if (p.on) this.fin(s, p, Math.abs(p.on.t + p.on.d - p.t)); },
    step(s, p) { if (p.on && p.t > p.on.t + p.on.d + p.W) this.fin(s, p, 1); for (const c of p.q) if (!c.st && p.t > c.t + p.W) { c.st = 3; no(s, [-280, 0, 280][c.l], HIT, '놓쳤어요'); } const L = p.q[p.n - 1]; if (L.st > 1 && p.t > L.t + L.d + .5) G.done(s, p.sum / p.n * 1.12); } },
  sweep: { icon: '🌊', tell: '반짝이는 건반에서 화살표 끝까지 주르륵!',
    open(s, p) { p.n = 10; p.i = 0; p.hit = 0; p.gap = 0; this.set(s, p); },
    set(s, p) { const v = s.cfg.v, d = s.rng() < .5 ? 1 : -1, len = 5 + Math.floor(s.rng() * 4), a = d > 0 ? Math.floor(s.rng() * (10 - len)) : 9 - Math.floor(s.rng() * (10 - len)); p.seq = []; for (let i = 0; i <= len; i++) p.seq.push(a + d * i); if (v > 1.6 && s.rng() < .5) for (let i = len - 1; i >= 0; i--) p.seq.push(a + d * i); p.turn = p.seq.length > len + 1 ? len : 0; p.j = 0; p.u = 0; p.life = 5 - v * .85 + s.up.finger * .15 + (p.turn ? 1.1 : 0); },
    down(s, p, x, y) { if (p.gap > 0 || y < 0 || keyAt(x) !== p.seq[0]) { s.hold = null; return; } p.last = p.seq[0]; p.j = 1; ring(s, p.last, .3); },
    move(s, p, x) { if (p.gap > 0 || !p.j) return; const to = keyAt(x); while (p.last !== to && p.j < p.seq.length) { p.last += Math.sign(to - p.last); if (p.last === p.seq[p.j]) { ring(s, p.last, .3); p.j++; } } if (p.j >= p.seq.length) { p.hit++; ok(s, KEYX(p.last), 20, '주르륵!'); this.fin(s, p); } },
    up(s, p) { if (p.gap <= 0 && p.j) { p.j = 0; s.ev.push({ k: 'plus', x: 0, y: -60, s: '끝까지 이어서!' }); } }, fin(s, p) { p.gap = .5; p.i++; s.hold = null; },
    step(s, p, dt) { if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (p.i >= p.n) G.done(s, p.hit / p.n * 1.08); else this.set(s, p); } return; } p.u += dt; if (p.u > p.life) { no(s, 0, -60, '시간이 지났어요'); this.fin(s, p); } } },
  trill: { icon: '⚡', tell: '두 건반을 번갈아 빠르게 톡톡톡!',
    open(s, p) { p.i = 0; p.n = 3; p.c = 0; p.need = 14; p.side = -1; p.idle = 0; p.gap = 0; p.tot = 0; }, note: (s, p, d) => clamp(TUNES[s.id][p.i * 5 + 2] + (d > 0 ? 1 : 0), 0, 9),
    down(s, p, x, y) { if (p.gap > 0 || y < -120 || Math.abs(x) > 330) return; const d = x < 0 ? 0 : 1; p.tap = d; p.tt = .12; if (d === p.side) { p.c = Math.max(0, p.c - 1); no(s, d ? 150 : -150, 0, '번갈아 눌러요'); return; } p.side = d; p.idle = 0; p.c++; p.tot++; ring(s, this.note(s, p, d), .25); if (p.c >= p.need) { p.i++; p.gap = .7; ok(s, 0, -100, ['찌르르!', '또르르!', '차르르!'][p.i - 1]); } else ok(s, d ? 150 : -150, 0); },
    step(s, p, dt) { p.tt = Math.max(0, (p.tt || 0) - dt); if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (p.i >= p.n) { G.done(s, 1.06 - slow(p.t, 17 - s.cfg.v * 1.5 + s.up.finger, 26)); } else { p.c = 0; p.side = -1; } } return; } p.idle += dt; if (p.idle > 1 && p.c > 0) { p.c--; p.idle = .5; } if (p.t > 45) G.done(s, .2 + p.i * .12); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '앙코르 무대', moreTime: 250, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, TUNES, LANE, HIT, KEYX, keyAt };
