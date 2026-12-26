// 간호사 게임의 규칙 (호출 벨, 체온, 붕대, 손 씻기, 아기 재우기, 환자 기억하기)
if (typeof module !== 'undefined') var { makeCore, swipePlay, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { shoe: [60, 120, 200], soap: [60, 120, 200], note: [60, 120] };
const ROUNDS = {
  kids: { say: '어린이 병동에 어서 와요!', e: '🧸', name: '어린이 병동', bg: '#ffe3a8' }, baby: { say: '갓 태어난 아기들이에요', e: '👶', name: '신생아실', bg: '#ffd0dc' }, er: { say: '응급실이에요. 서둘러요!', e: '🚑', name: '응급실', bg: '#ffc2b5' }, bone: { say: '뼈를 다친 분들이 있어요', e: '🦴', name: '정형외과', bg: '#cfe3ff' },
  old: { say: '할머니, 할아버지 병동이에요', e: '👵', name: '어르신 병동', bg: '#d9efc6' }, eye: { say: '눈이 불편한 분들이에요', e: '👓', name: '안과', bg: '#d5d0fa' }, night: { say: '모두 잠든 밤 근무예요', e: '🌙', name: '밤 근무', bg: '#9fb0e0' }, school: { say: '오늘은 학교 보건실이에요', e: '🏫', name: '보건실', bg: '#bfeadb' }
};
const DAYS = [
  { name: '첫 출근', time: 115, need: 4, v: 1, list: [['kids', 'call', 'fever'], ['old', 'call']], hint: '부탁한 것을 끌어다 줘요' },
  { name: '붕대 감는 날', time: 120, need: 4, v: 1.1, list: [['baby', 'fever', 'wrap'], ['er', 'call', 'wrap']], hint: '너무 빠르면 꽉 조여요' },
  { name: '깨끗한 손', time: 125, need: 4, v: 1.15, list: [['bone', 'wash', 'call'], ['eye', 'wrap', 'wash']], hint: '세균을 쓱쓱 문질러요' },
  { name: '아기를 재워요', time: 130, need: 4, v: 1.2, list: [['night', 'baby', 'wrap'], ['school', 'baby', 'wash']], hint: '달님을 따라 살랑살랑' },
  { name: '환자를 기억해요', time: 175, need: 6, v: 1.3, list: [['baby', 'chart', 'call'], ['kids', 'baby'], ['old', 'chart', 'fever']], hint: '누가 무엇을 부탁했나요?' },
  { name: '바쁜 아침', time: 180, need: 6, v: 1.4, list: [['er', 'wrap', 'chart'], ['bone', 'wash', 'baby'], ['night', 'call']], hint: '벨이 자꾸 울려요!' },
  { name: '응급실 지원', time: 185, need: 6, v: 1.5, list: [['school', 'chart', 'wrap'], ['eye', 'wash', 'call'], ['kids', 'fever', 'baby']], hint: '침착하게, 빠르게!' },
  { name: '벨이 울려요', time: 185, need: 6, v: 1.6, list: [['baby', 'wash', 'chart'], ['old', 'baby'], ['er', 'wrap', 'call']], hint: '두 손이 모자라요' },
  { name: '밤샘 근무', time: 190, need: 6, v: 1.7, list: [['bone', 'fever', 'chart'], ['school', 'wrap', 'baby'], ['night', 'wash', 'call']], hint: '졸려도 꼼꼼하게' },
  { name: '수간호사가 되다', time: 215, need: 7, v: 1.8, list: [['kids', 'wrap', 'chart', 'call'], ['eye', 'baby', 'wash'], ['baby', 'chart', 'wrap']], hint: '모두가 믿는 간호사!' }
];
const ITEMS = ['💧', '🧸', '📖', '🧦', '🍎', '☎️'], INAME = ['물', '인형', '책', '양말', '사과', '전화'], BED = i => [-385 + (i % 3) * 385, i < 3 ? -160 : 42], TRAY = i => [-425 + i * 170, 246];
const SEAT = (i, n) => n < 5 ? [-390 + i * 260, 30] : n < 6 ? [-440 + i * 220, 30] : [-460 + i * 184, 30];
const PLAYS = {
  call: { icon: '🔔', tell: '부탁한 것을 침대까지 끌어다 줘요',
    open(s, p) { p.bed = Array(6).fill(null); p.n = 10; p.out = 0; p.got = 0; p.miss = 0; p.next = 0; p.thx = []; },
    down(s, p, x, y) { const i = [0, 1, 2, 3, 4, 5].find(i => Math.abs(TRAY(i)[0] - x) < 80 && Math.abs(TRAY(i)[1] - y) < 70); if (i !== undefined) { s.hold.it = i; s.ev.push({ k: 'grab' }); } },
    up(s, p, h) { if (h.it === undefined) return; const i = [0, 1, 2, 3, 4, 5].find(i => Math.abs(BED(i)[0] - h.x) < 185 && Math.abs(BED(i)[1] - h.y) < 98), q = i !== undefined && p.bed[i]; if (!q) return; const [x, y] = BED(i); if (q.it === h.it) { p.bed[i] = null; p.got++; p.thx.push({ i, t: p.t }); s.ev.push({ k: 'ok', x, y: y - 30, s: '고마워요!' }); } else { p.bad += .04; s.ev.push({ k: 'no', x, y: y - 30, s: '그게 아니에요' }); } },
    step(s, p, dt) { if (p.out < p.n && (p.next -= dt) <= 0) { const f = [0, 1, 2, 3, 4, 5].filter(i => !p.bed[i]); if (f.length) { const i = pick(s.rng, f), m = 13 - s.cfg.v * 2.6 + s.up.shoe * .6; p.bed[i] = { it: Math.floor(s.rng() * 6), u: m, m, who: Math.floor(s.rng() * 6) }; p.out++; p.next = 3.25 - s.cfg.v * .75; s.ev.push({ k: 'ask' }); } } p.bed.forEach((q, i) => { if (q && (q.u -= dt) <= 0) { p.bed[i] = null; p.miss++; s.ev.push({ k: 'no', x: BED(i)[0], y: BED(i)[1] - 30, s: '너무 늦었어요' }); } }); if (p.got + p.miss >= p.n) G.done(s, p.got / p.n); } },
  fever: swipePlay((s, v) => G.done(s, v), (s, v, r) => { const g = v > 1.45 ? 9 : v > 1.15 ? 14 : 20, n = v > 1.45 ? 11 : 9, a = shuffle(r, Array.from({ length: n }, (_, i) => i % 2)); return a.map((yes, i) => { const t = (375 + (yes ? 1 : -1) * (1 + Math.floor(r() * g))) / 10; return { yes: !!yes, c: t.toFixed(1), who: Math.floor(r() * 6), why: `${t.toFixed(1)}도는 37.5도보다 ${yes ? '높아요' : '낮아요'}` }; }); }, { icon: '🌡️', tell: '37.5도보다 높으면 오른쪽, 낮으면 왼쪽!', left: ['😊', '괜찮아요'], right: ['🤒', '쉬어요'], good: '푹 쉬게 해 줘요', bad: '건강해요!', oops: '다시 봐요' }),
  wrap: { icon: '🩹', tell: '좌우로 번갈아 감아요. 너무 빠르면 꽉 조여요!',
    open(s, p, v) { p.i = 0; p.n = v > 1.45 ? 14 : 11; p.tight = 0; this.set(s, p); }, set(s, p) { p.c = 0; p.side = 1; p.last = p.t; p.gap = 0; p.x = 0; p.z = []; },
    move(s, p, x, y) { if (p.gap) return; p.x = clamp(x, -230, 230); if (p.side * x < 115) return; const q = p.t - p.last, bad = p.c > 0 && q < .24 + s.cfg.v * .03 - s.up.note * .03; p.last = p.t; p.side *= -1; p.c++; p.z.push(bad ? 1 : 0); if (bad) { p.tight++; s.ev.push({ k: 'no', x: 0, y: -190, s: '꽉 조여요! 천천히' }); } else s.ev.push({ k: 'pat', n: p.c / 5, x: p.x, y: -170 + p.c * 340 / p.n }); if (p.c >= p.n) { p.gap = .01; s.ev.push({ k: 'ok', x: 0, y: -170, s: '예쁘게 감았어요!' }); } },
    step(s, p, dt) { if (p.gap && (p.gap += dt) > .9) { if (++p.i >= 2) { p.i = 1; G.done(s, 1 - p.tight * .06 - slow(p.t, p.n * 1.4 + 3, 34)); } else this.set(s, p); } } },
  wash: { icon: '🧼', tell: '손 위의 세균을 쓱쓱 문질러 없애요',
    open(s, p, v, r) { p.g = Array.from({ length: v > 1.45 ? 13 : 10 }, () => this.germ(r)); p.next = 3; p.more = 0; p.foam = []; }, germ(r) { const a = r() * 6.28, q = Math.sqrt(r()); return { x: Math.cos(a) * 330 * q, y: 45 + Math.sin(a) * 190 * q, hp: 1, a: r() * 6.28, c: Math.floor(r() * 4), b: 0 }; },
    move(s, p, x, y) { const h = s.hold, m = h.px === undefined ? 0 : dist(x, y, h.px, h.py); h.px = x; h.py = y; if (m < 1) return; p.foam.push([x, y, p.t]); if (p.foam.length > 26) p.foam.shift(); for (const q of p.g) if (dist(x, y, q.x, q.y) < 66) { q.hp -= m / (330 - s.up.soap * 45); s.ev.push({ k: 'dab', x, y }); if (q.hp <= 0) s.ev.push({ k: 'pop', n: 3, x: q.x, y: q.y }); } p.g = p.g.filter(q => q.hp > 0); },
    step(s, p, dt) { const V = 34 + s.cfg.v * 34; for (const q of p.g) { q.b += dt; q.a += (s.rng() - .5) * 5 * dt; q.x += Math.cos(q.a) * V * dt; q.y += Math.sin(q.a) * V * dt; if ((q.x / 350) ** 2 + ((q.y - 45) / 205) ** 2 > 1) { q.a = Math.atan2(45 - q.y, -q.x); q.x *= .985; q.y = 45 + (q.y - 45) * .985; } } if (p.g.length && (p.next -= dt) <= 0) { p.next = 3.4 - s.cfg.v * .7; if (p.more < 12 && p.g.length < 14) { const o = pick(s.rng, p.g); p.g.push({ ...o, a: o.a + 3, hp: 1, b: 0 }); p.more++; s.ev.push({ k: 'bub', u: .5 }); } } if (!p.g.length) G.done(s, 1 - slow(p.t, 15 + s.cfg.v * 2, 34)); } },
  baby: { icon: '👶', tell: '요람을 끌어 달님을 살랑살랑 따라가요',
    open(s, p) { p.x = 0; p.a = 0; p.z = 0; p.sp = 1; p.next = 3; p.mk = 0; }, move(s, p, x) { p.x = clamp(x, -400, 400); },
    step(s, p, dt) { const v = s.cfg.v; if ((p.next -= dt) <= 0) { p.next = 2.4; p.sp = .75 + s.rng() * .55; } p.a += dt * (.7 + v * .42) * p.sp; p.m = Math.sin(p.a) * 330; p.on = !!s.hold && Math.abs(p.x - p.m) < 92 + s.up.shoe * 8; p.z = clamp(p.z + (p.on ? dt / 10 : -dt / 26), 0, 1); const k = Math.floor(p.z * 4); if (k > p.mk) { p.mk = k; s.ev.push({ k: 'plus', x: p.x, y: -40, s: ['', '하암…', '꾸벅', '쿨…', ''][k] }); } if (p.z >= 1) { s.ev.push({ k: 'ok', x: 0, y: -120, s: '잠들었어요. 쉿!' }); G.done(s, 1 - slow(p.t, 13.5, 24)); } } },
  chart: { icon: '📋', tell: '',
    open(s, p) { p.i = 0; this.set(s, p); }, set(s, p) { const v = s.cfg.v, n = 4 + (v > 1.25) + (v > 1.65); p.n = n; p.who = shuffle(s.rng, [0, 1, 2, 3, 4, 5]).slice(0, n); p.it = shuffle(s.rng, [0, 1, 2, 3, 4, 5]).slice(0, n); p.show = 2.2 + n * .55 + s.up.note * .7; p.q = shuffle(s.rng, p.it.map((_, i) => i)).slice(0, 4); p.at = 0; p.gap = 0; p.ok = []; },
    down(s, p, x, y) { if (p.show > 0 || p.gap || y < -130) return; const i = p.it.findIndex((_, i) => Math.abs(SEAT(i, p.n)[0] - x) < 88); if (i < 0 || p.ok.includes(i)) return; const X = SEAT(i, p.n)[0]; if (i === p.q[p.at]) { p.ok.push(i); s.ev.push({ k: 'snap', x: X, y: -60, s: '맞아요!' }); if (++p.at >= p.q.length) { p.at--; p.gap = .01; s.ev.push({ k: 'ok', x: 0, y: -150, s: '기억력 최고!' }); } } else { p.bad += .08; p.show = .9; s.ev.push({ k: 'no', x: X, y: -60, s: '다시 볼까요?' }); } },
    step(s, p, dt) { if (p.show > 0) p.show -= dt; if (p.gap && (p.gap += dt) > .9) { if (++p.i >= 3) { p.i = 2; p.gap = 0; G.done(s, 1 - slow(p.t, 40, 40)); } else this.set(s, p); } } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '병원 지킴이', moreTime: 205 });
if (typeof module !== 'undefined') module.exports = { G, ITEMS, INAME, BED, TRAY, SEAT };
