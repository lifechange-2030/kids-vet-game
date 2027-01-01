// 놀이공원 직원 게임의 규칙 (안전바 확인, 롤러코스터 운전, 솜사탕 말기, 대관람차 태우기, 퍼레이드 이끌기)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { lever: [60, 120, 200], glove: [60, 120, 200], stick: [60, 120] }, CHEER = '최고의 놀이공원!';
// care: 이 부탁에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람
const ROUNDS = {
  first: { say: '롤러코스터를 신나게 몰아 주세요!', e: '🎢', name: '롤러코스터', look: 1, bg: '#ffe0b8', care: ['bar', 'coaster'], main: 'coaster' },
  check: { say: '출발하기 전에 안전바를 봐 주세요!', e: '🦺', name: '출발 전 확인', look: 4, bg: '#fff0a8', care: ['bar', 'coaster'], main: 'bar' },
  sweet: { say: '폭신폭신 솜사탕을 먹고 싶어요!', e: '🍭', name: '솜사탕 가게', look: 0, bg: '#ffd3e6', care: ['candy', 'wheel'], main: 'candy' },
  sky: { say: '대관람차를 타고 높이 올라갈래요!', e: '🎡', name: '대관람차', look: 2, bg: '#c9ecff', care: ['candy', 'wheel'], main: 'wheel' },
  march: { say: '퍼레이드 맨 앞에서 이끌어 주세요!', e: '🥁', name: '퍼레이드', look: 3, bg: '#d5f5cf', care: ['bar', 'parade'], main: 'parade' },
  bday: { say: '생일이에요! 토끼 솜사탕 만들어 주세요!', e: '🎂', name: '생일 손님', look: 2, bg: '#ffe2d0', care: ['candy', 'parade'], main: 'candy' },
  windy: { say: '바람 부는 날에도 안전하게 태워 주세요!', e: '🌬️', name: '바람 부는 날', look: 5, bg: '#d3e6ee', care: ['bar', 'wheel'], main: 'wheel' },
  night: { say: '별빛 축제 날이에요. 모두 도와주세요!', e: '🎆', name: '별빛 축제', look: 0, bg: '#d6cdfa', care: ['bar', 'coaster', 'candy', 'parade'], main: 'parade' }
};
const DAYS = [
  { name: '첫 출근', time: 115, need: 4, v: 1, list: [['first', 'coaster'], ['sweet', 'candy']], hint: '초록 레일은 밀고, 빨간 레일은 브레이크!' },
  { name: '퍼레이드 날', time: 120, need: 4, v: 1.1, list: [['check', 'bar'], ['march', 'parade']], hint: '올라간 안전바를 찾아요' },
  { name: '하늘 높이', time: 150, need: 4, v: 1.2, list: [['sky', 'wheel'], ['first', 'bar', 'coaster']], hint: '맞은편과 똑같이 태워요' },
  { name: '생일 손님', time: 150, need: 4, v: 1.3, list: [['bday', 'candy', 'parade'], ['check', 'bar']], hint: '토끼 귀도 붙여 줘요' },
  { name: '소풍 온 친구들', time: 210, need: 6, v: 1.42, list: [['check', 'bar', 'coaster'], ['sky', 'wheel'], ['march', 'parade']], hint: '레일 앞에 물길이 있어요' },
  { name: '바람 부는 날', time: 205, need: 6, v: 1.52, list: [['windy', 'bar', 'wheel'], ['sweet', 'candy'], ['first', 'coaster']], hint: '바람이 세면 멈춤 단추!' },
  { name: '어두운 굴', time: 205, need: 6, v: 1.62, list: [['first', 'bar', 'coaster'], ['bday', 'candy'], ['march', 'parade']], hint: '꿀벌이 단내를 맡고 와요' },
  { name: '바쁜 토요일', time: 205, need: 6, v: 1.74, list: [['sky', 'candy', 'wheel'], ['check', 'bar'], ['march', 'parade']], hint: '손님이 더 많아졌어요' },
  { name: '축제 전날', time: 245, need: 6, v: 1.87, list: [['windy', 'bar', 'wheel'], ['bday', 'candy', 'parade'], ['first', 'coaster']], hint: '모두 빨라졌어요' },
  { name: '별빛 축제', time: 290, need: 7, v: 2, list: [['night', 'coaster', 'candy', 'parade'], ['check', 'bar'], ['sky', 'candy', 'wheel']], hint: '축제가 시작됐어요!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };

// ── 롤러코스터 레일. 10픽셀마다 점을 찍는다. 점은 [x, y, 기울기(위로 +), 종류] ──
const FUN = 400; // 만세를 부르는 빠르기의 가운데
function buildRail(r, v) {
  const a = [], put = (kind, len, ang) => a.push({ kind, len, ang }), steep = () => .38 + r() * .1 + v * .05; put('flat', 320, 0); let dark = -1;
  const n = 5; for (let i = 0; i < n; i++) { if (v > 1.6 && (i === 2 || i === 4)) dark = a.length; put('up', 560 + r() * 260, steep()); if (v > 1.25 && i % 3 === 1) { put('flat', 110, 0); put('loop', 880, 0); put('up', 420, steep()); } if (i % 2) { put('down', 330, -steep()); put('up', 360, steep() * .9); } put('down', 620 + r() * 300, -steep()); if (v > 1.38 && i % 2 === 0) put('water', 460, 0); if (dark >= 0) { for (let k = dark; k < a.length; k++) a[k].dark = 1; dark = -1; } } put('flat', 420, 0);
  const P = []; let x = 0, y = 0, h = 0; for (const c of a) { const m = Math.round(c.len / 10), h0 = h; for (let i = 0; i < m; i++) { if (c.kind === 'loop') h = (i + 1) / m * Math.PI * 2; else { const u = Math.min(1, i / 14); h = h0 + (c.ang - h0) * u * u * (3 - 2 * u); } x += Math.cos(h) * 10; y -= Math.sin(h) * 10; P.push([x, y, h, c.kind, c.dark ? 1 : 0]); } if (c.kind === 'loop') h = 0; }
  return P;
}
const railAt = (P, d) => P[clamp(Math.floor(d / 10), 0, P.length - 1)];
// 아무 단추도 안 누를 때 빨라지거나 느려지는 정도
const pull = q => -Math.sin(q[2]) * (q[3] === 'loop' ? 250 : 620) - (q[3] === 'water' ? 300 : 40);
// ── 안전바 ──
const SEATS = [-390, -130, 130, 390].flatMap(x => [[x, -128], [x, 62]]), GO = [0, 232];
// ── 솜사탕 ──
const BOWL = [0, 236], EAR = [[-36, -84], [36, -84]], THREAD = 30;
const thread = (c, q) => { const u = Math.max(0, q), k = Math.min(1, u / .9); return [BOWL[0] + Math.sin(u * c.w + c.f) * c.A * k + c.dx * u, BOWL[1] - 10 - u * c.up + Math.cos(u * c.w * 1.7 + c.f) * 58 * k]; }; // q초 전에 나온 설탕 실의 자리
// ── 대관람차 ──
const HUB = [-190, 2], RIM = 190, LINES3 = [[385, -152], [385, 8], [385, 168]], STOPB = [-505, 205];
const cabin = (i, rot) => { const a = Math.PI / 2 - i * Math.PI / 4 + rot; return [HUB[0] + Math.cos(a) * RIM, HUB[1] + Math.sin(a) * RIM]; };
// ── 퍼레이드 ──
const ROAD = [-10, 236], FRONT = -20, CROWD = -150;
const PLAYS = {
  bar: { icon: '🦺', tell: '안전바가 올라간 자리를 톡! 다 내렸으면 출발 단추를 눌러요',
    open(s, p) { p.n = 6; p.i = 0; p.pt = 0; p.wrong = 0; p.miss = 0; this.board(s, p); },
    limit: s => 12.4 - s.cfg.v * 2.3 + s.up.glove * .4,
    board(s, p) { const v = s.cfg.v, r = s.rng, kinds = ['bar', 'bar', ...(v > 1.15 ? ['item'] : []), ...(v > 1.38 ? ['small'] : [])], bad = shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 2 + Math.floor(r() * 2 + v * .7)); p.go = 0; p.left = this.limit(s); p.in = .5; p.warn = 0; p.fid = v > 1.6 && p.i % 2 ? 1.6 + r() : 0;
      p.a = SEATS.map((_, i) => ({ look: Math.floor(r() * 6), bar: 0, small: 0, item: 0, gone: 0, cd: 0, fx: 0 })); bad.forEach((i, j) => { const k = j ? pick(r, kinds) : 'bar', q = p.a[i]; if (k === 'bar') q.bar = 1; if (k === 'small') { q.small = 1; } if (k === 'item') { q.item = r() < .5 ? 1 : 2; if (v > 1.7 && r() < .4) q.bar = 1; } }); },
    bad: q => !q.gone && (q.bar || q.small || q.item) ? 1 : 0, rest(p) { return p.a.reduce((n, q) => n + this.bad(q), 0); },
    down(s, p, x, y) { s.hold = null; if (p.go || p.in > 0) return; if (Math.abs(x - GO[0]) < 190 && Math.abs(y - GO[1]) < 66) { if (this.rest(p)) { if (p.warn > 0) return; p.miss++; p.warn = 1.2; no(s, 0, 150, '아직이에요! 다시 봐요'); } else { p.pt++; p.go = 1.05; ok(s, 0, 130, '모두 확인! 출발!'); s.ev.push({ k: 'whoosh' }); } return; }
      const i = SEATS.findIndex(([a, b]) => Math.abs(a - x) < 122 && Math.abs(b - y) < 94), q = p.a[i]; if (!q || q.cd > 0 || q.gone) return; const [a, b] = SEATS[i]; q.cd = .28; if (q.small) { q.gone = .01; ok(s, a, b, '다른 걸 타러 가요!'); } else if (q.item) { p.fly = { item: q.item, x: a, y: b, u: 0 }; q.item = 0; ok(s, a, b, '바구니에 쏙!'); } else if (q.bar) { q.bar = 0; q.fx = .3; ok(s, a, b, '철컥!'); } else { p.wrong++; no(s, a, b, '이 자리는 괜찮아요'); } },
    step(s, p, dt) { p.warn = Math.max(0, p.warn - dt); if (p.fly && (p.fly.u += dt * 2.2) > 1) p.fly = null; for (const q of p.a) { q.cd = Math.max(0, q.cd - dt); q.fx = Math.max(0, q.fx - dt); if (q.gone) q.gone += dt; } if (p.in > 0) { p.in = Math.max(0, p.in - dt); return; } if (p.go > 0) { if ((p.go -= dt) > 0) return; if (++p.i >= p.n) { p.go = 9; return G.done(s, .04 + p.pt / p.n * 1.02 - p.wrong * .035 - p.miss * .05); } return this.board(s, p); }
      if (p.fid > 0 && (p.fid -= dt) <= 0) { const f = p.a.filter(q => !this.bad(q) && !q.gone); if (f.length) { const q = pick(s.rng, f); q.bar = 1; q.naughty = 1; s.ev.push({ k: 'ask' }); } } if ((p.left -= dt) <= 0) { p.go = 1.05; p.late = p.i; no(s, 0, 130, '출발이 늦어졌어요'); } } },
  coaster: { icon: '🎢', tell: '왼쪽은 밀기, 오른쪽은 브레이크! 손님이 만세를 부르게 해요',
    open(s, p, v) { p.P = buildRail(s.rng, v); p.d = 120; p.sp = 330; p.good = 0; p.all = 0; p.cheer = 0; p.long = 0; p.fun = 0; p.press = 0; }, W: s => 140 - s.cfg.v * 28 + Math.max(0, 1.35 - s.cfg.v) * 105 + s.up.lever * 5,
    step(s, p, dt) { const q = railAt(p.P, p.d), w = this.W(s); p.press = s.hold ? s.hold.x < 0 ? 1 : -1 : 0; p.sp = clamp(p.sp + (pull(q) + (p.press > 0 ? 500 : p.press < 0 ? -470 : 0)) * dt, 95, 760); p.d += p.sp * dt; p.fun = Math.abs(p.sp - FUN) < w ? 1 : 0; p.cheer += (p.fun - p.cheer) * Math.min(1, dt * 9); if (p.t > 1) { p.all += dt; if (p.fun) { p.good += dt; p.long += dt; if (p.long > 1.5) { p.long = 0; ok(s, -110, -70, pick(s.rng, ['만세!', '야호!', '신난다!'])); } } else if (p.long > -.5) { p.long -= dt * 2; if (p.long < -.5) s.combo = 0; } }
      if (q[3] === 'water' && !p.wet) { p.wet = 1; s.ev.push({ k: 'boom', x: -110, y: 60, s: '첨벙!' }); } if (q[3] !== 'water') p.wet = 0; if (p.d >= p.P.length * 10 - 260) G.done(s, p.good / p.all * 1.25 - .17); else if (p.t > 66) G.done(s, p.good / p.all * .7); } },
  candy: { icon: '🍭', tell: '그림과 같은 색 설탕 실만 막대로 쫓아가 감아요!',
    open(s, p) { p.n = 4; p.i = 0; p.a = []; p.next = 0; p.mud = 0; p.x = -180; p.y = 20; p.gap = 0; p.spin = 0; p.bee = s.cfg.v > 1.6 ? { x: 500, y: -160, hit: 0 } : null; p.last = -1; this.order(s, p); },
    BODY: 66, EARS: 16, order(s, p) { let c; do c = Math.floor(s.rng() * 3); while (c === p.last); p.last = c; p.c = c; p.bunny = s.id === 'bday' || s.cfg.v > 1.38 && p.i % 2 ? 1 : 0; p.g = 0; p.e = [0, 0]; for (const q of p.a) q.old = 1; },
    part: p => p.g < PLAYS.candy.BODY ? 0 : 1, all: p => p.g + (p.bunny ? p.e[0] + p.e[1] : 0), full: p => PLAYS.candy.BODY + (p.bunny ? PLAYS.candy.EARS * 2 : 0), R: p => 24 + Math.sqrt(p.g / PLAYS.candy.BODY) * 38,
    step(s, p, dt) { const v = s.cfg.v, r = s.rng; p.cd = Math.max(0, (p.cd || 0) - dt); if (s.hold) { const a = clamp(s.hold.x, -520, 520) - p.x, b = clamp(s.hold.y - 70, -200, 200) - p.y, d = Math.hypot(a, b), m = Math.min(d, 1300 * dt); if (d > 1) { p.x += a / d * m; p.y += b / d * m; } p.run = (p.run || 0) + (m / dt - (p.run || 0)) * Math.min(1, dt * 5); } else p.run = 0;
      if ((p.next -= dt) <= 0) { p.next = .86 - v * .08; const c = r() < .52 && !p.gap ? p.c : Math.floor(r() * 3); p.a.push({ c, t: 0, f: r() * 6.28, w: 1.3 + r() * .9, A: 210 + r() * 210, dx: (r() - .5) * 90, up: 62 + v * 24 + r() * 26, m: 0, eat: Array(THREAD).fill(0) }); }
      for (const q of p.a) q.t += dt; p.a = p.a.filter(q => thread(q, q.t - THREAD * .045)[1] > -330 && q.eat.some(e => !e)); if (p.gap > 0) { if ((p.gap -= dt) <= 0) { p.gap = 0; if (++p.i >= p.n) { p.gap = 9; return G.done(s, 1.07 - slow(p.t, 27, 40) - p.mud * .045); } this.order(s, p); } return; }
      const ears = this.part(p), R = this.R(p) + 24 + s.up.stick * 5; let got = 0, mud = 0; const wind = p.run < 800; /* 실을 쫓아 움직여야 감긴다. 가만히 있거나 휙 지나가면 안 감긴다 */ if (p.run > 45) for (const q of p.a) for (let i = 0; i < THREAD; i++) { if (q.eat[i] || q.t - i * .045 < .25) continue; const [x, y] = thread(q, q.t - i * .045); if (q.c === p.c && !wind) { if (!p.cd && dist(x, y, p.x, p.y) < R) { p.cd = 1.6; s.ev.push({ k: 'plus', x: p.x, y: p.y - 60, s: '천천히 감아요!' }); } continue; } if (q.c === p.c && ears && p.bunny) { const k = EAR.findIndex(([a, b], j) => p.e[j] < this.EARS && dist(x, y, p.x + a, p.y + b) < 46 + s.up.stick * 4); if (k >= 0) { q.eat[i] = 1; p.e[k]++; got++; } } else if (dist(x, y, p.x, p.y) < R) { if (q.c === p.c) { if (!ears) { q.eat[i] = 1; p.g++; got++; } } else if (dist(x, y, p.x, p.y) < R - 26 && ++q.m > 12) { q.eat.fill(1); mud++; } } }
      if (got) { p.spin += got * .2; const n = this.all(p); if (Math.floor(n / 16) !== Math.floor((n - got) / 16)) ok(s, p.x, p.y - 30, p.g >= this.BODY && p.bunny ? '귀도 쫑긋!' : ''); else s.ev.push({ k: 'dab', x: p.x, y: p.y }); } if (mud) { p.mud += mud; if (p.g < this.BODY) p.g = Math.max(0, p.g - 4); no(s, p.x, p.y, '다른 색이에요'); }
      const b = p.bee; if (b) { b.hit = Math.max(0, b.hit - dt); const a = Math.atan2(p.y - b.y, p.x - b.x) + Math.sin(p.t * 5) * .9, m = (b.hit ? -190 : 64 + v * 22) * dt; b.x = clamp(b.x + Math.cos(a) * m, -560, 560); b.y = clamp(b.y + Math.sin(a) * m, -215, 200); if (!b.hit && dist(b.x, b.y, p.x, p.y) < this.R(p) + 14) { b.hit = 2.6; p.g = Math.max(0, p.g - 9); p.mud++; no(s, b.x, b.y, '꿀벌이 냠!'); } }
      if (this.all(p) >= this.full(p)) { p.gap = 1; p.out = { c: p.c, bunny: p.bunny }; s.ev.push({ k: 'boom', x: p.x, y: p.y, s: p.bunny ? '토끼 솜사탕!' : '동글동글 완성!' }); } else if (p.t > 50) G.done(s, (p.i + this.all(p) / this.full(p)) / p.n * .8 - p.mud * .045); } },
  wheel: { icon: '🎡', tell: '맨 위 칸과 똑같은 수의 손님을 톡! 무게를 맞춰 태워요',
    open(s, p) { const r = s.rng; p.n = 12; p.i = 0; p.pt = 0; p.rot = 0; p.at = 0; p.tilt = 0; p.st = 'open'; p.c = Array.from({ length: 8 }, (_, i) => i > 3 ? { n: 1 + Math.floor(r() * 4), look: i } : { n: 0, look: i }); p.wind = s.cfg.v > 1.5 || s.id === 'windy' ? [3, 8] : []; this.stop(s, p); },
    limit: s => 5.9 - s.cfg.v * 1.1 + s.up.glove * .14, top: p => p.c[(p.at + 4) % 8].n,
    stop(s, p) { const r = s.rng, T = this.top(p), near = r() < .22 && s.cfg.v > 1.25 ? [1, 2, 3, 4].filter(k => k !== T) : [T, ...shuffle(r, [1, 2, 3, 4].filter(k => k !== T))]; p.q = shuffle(r, near.slice(0, 3)).map(n => ({ n, look: Math.floor(r() * 6) })); p.st = 'open'; p.left = p.T = this.limit(s); if (p.c[p.at].n && s.cfg.v <= 1.38) p.c[p.at].n = 0; if (p.wind.includes(p.i)) { p.st = 'storm'; p.left = p.T = 3.1 - s.cfg.v * .5; s.ev.push({ k: 'ask' }); } },
    best(p) { const T = this.top(p); return Math.min(...p.q.map(q => Math.abs(q.n - T))); }, turn(s, p) { p.st = 'turn'; p.mv = .62; if (++p.i >= p.n) { p.st = 'end'; p.mv = .9; } },
    down(s, p, x, y) { s.hold = null; const on = p.st === 'open', c = p.c[p.at]; if (p.st === 'storm') { if (dist(x, y, ...STOPB) < 92) { p.pt++; p.st = 'rest'; p.mv = 1.3; ok(s, STOPB[0] + 60, STOPB[1] - 40, '멈춤! 잘했어요'); } else if (x > 220 && !p.cd) { p.cd = .6; no(s, 300, 0, '바람이 세요! 멈춤 단추!'); p.left -= .5; } return; } if (!on) return; if (dist(x, y, ...STOPB) < 80) { if (p.cd) return; p.cd = .8; p.pt -= .3; return no(s, STOPB[0] + 60, STOPB[1] - 40, '바람이 셀 때만 멈춰요'); }
      if (c.n) { if (dist(x, y, HUB[0], HUB[1] + RIM) < 110) { c.n = 0; s.ev.push({ k: 'plus', x: HUB[0], y: 120, s: '안녕히 가세요!' }); } else if (x > 220 && !p.cd) { p.cd = .6; p.pt -= .15; no(s, HUB[0], 100, '먼저 내려 드려요'); } return; } const i = LINES3.findIndex(([a, b]) => Math.abs(a - x) < 170 && Math.abs(b - y) < 78), q = p.q[i]; if (!q) return; const T = this.top(p), d = Math.abs(q.n - T); c.n = q.n; c.look = q.look; p.q[i] = null; p.tilt = (q.n - T) * .035; if (d === this.bestOf(p, T, q)) { p.pt++; ok(s, HUB[0], 110, d ? '제일 비슷해요!' : '딱 맞아요!'); } else no(s, HUB[0], 110, q.n > T ? '이쪽이 너무 무거워요' : '이쪽이 너무 가벼워요'); this.turn(s, p); },
    bestOf: (p, T, q) => Math.min(...[q, ...p.q.filter(a => a)].map(a => Math.abs(a.n - T))),
    step(s, p, dt) { p.cd = Math.max(0, (p.cd || 0) - dt); p.tilt *= Math.pow(.35, dt); if (p.st === 'open') { if ((p.left -= dt) <= 0) { no(s, HUB[0], 110, '칸이 그냥 지나가요'); this.turn(s, p); } } else if (p.st === 'storm') { if ((p.left -= dt) <= 0) { no(s, HUB[0], -40, '흔들흔들! 멈췄어야 해요'); p.st = 'rest'; p.mv = 1.3; p.tilt = .12; } } else if ((p.mv -= dt) <= 0) { if (p.st === 'end') return G.done(s, .03 + p.pt / p.n * 1.03); if (p.st === 'rest') { if (++p.i >= p.n) { p.st = 'end'; p.mv = .5; return; } p.st = 'open'; this.stop(s, p); return; } p.at = (p.at + 1) % 8; p.rot = 0; this.stop(s, p); } else if (p.st === 'turn') p.rot = (1 - p.mv / .62) * Math.PI / 4; } },
  parade: { icon: '🥁', tell: '위아래로 움직여 길을 비켜요! 손님이 원에 꽉 차면 손님을 톡!',
    open(s, p, v) { p.V = 232 + v * 42; p.y = p.to = 110; p.g = 1.36 - v * .2; p.n = 26; p.i = 0; p.pt = 0; p.early = 0; p.a = []; p.beat = 0; p.dist = 0; p.wave = 0; p.trip = 0; p.hist = []; p.t0 = 1.9; p.out = 0; },
    X: (p, c) => FRONT + (c.at - p.t) * p.V, win: s => .36 - s.cfg.v * .045 + s.up.glove * .012,
    down(s, p, x, y) { if (y > -62) return; s.hold = null; const c = p.a.find(c => c.crowd && !c.off && Math.abs(c.at - p.t) < this.win(s)); if (c) { c.off = 1; c.ok = 1; p.pt++; p.out++; p.wave = .8; s.ev.push({ k: 'note', f: [523, 659, 784, 880][p.out % 4] }); ok(s, this.X(p, c), CROWD + 30, '안녕!'); } else if (!p.cd) { p.cd = .3; p.early++; no(s, 0, CROWD + 40, '원에 꽉 찰 때 톡!'); } },
    move(s, p, x, y) { if (s.hold && s.hold.y0 > -62) p.to = clamp(y, ...ROAD); },
    step(s, p, dt) { const v = s.cfg.v, r = s.rng; p.cd = Math.max(0, (p.cd || 0) - dt); p.wave = Math.max(0, p.wave - dt); p.trip = Math.max(0, p.trip - dt); p.y += clamp(p.to - p.y, -620 * dt, 620 * dt); p.dist += p.V * dt; p.hist.unshift([p.dist, p.y]); if (p.hist.length > 400) p.hist.pop();
      if (p.t / (p.g / 2) >= p.beat) { p.beat++; s.ev.push({ k: 'note', f: p.beat % 2 ? 98 : 196, low: 1 }); }
      while (p.i < p.n && p.t0 + p.i * p.g - p.t < 2.9) { const at = p.t0 + p.i * p.g, crowd = p.i % 2; if (crowd) p.a.push({ crowd: 1, at, look: Math.floor(r() * 6), seed: p.i }); else { const mid = clamp(p.to + (r() - .5) * 50, ROAD[0] + 10, ROAD[1] - 10), duck = v > 1.38 && p.i % 6 === 2, c = { at, kind: duck ? 2 : r() < .5 ? 0 : 1, y: mid, v: duck ? (mid > 110 ? 1 : -1) * 75 : 0 }; p.a.push(c); if (v > 1.25 && !duck && r() < .5) { const q = mid < 70 ? mid + 104 : mid > 160 ? mid - 104 : mid + (r() < .5 ? 104 : -104); p.a.push({ at, kind: 1 - c.kind, y: clamp(q, ...ROAD), twin: 1 }); } } p.i++; }
      for (const c of p.a) { if (c.off) continue; if (c.crowd) { if (p.t - c.at > this.win(s)) { c.off = 1; p.out++; no(s, this.X(p, c), CROWD + 40, '손을 못 흔들었어요'); } continue; } const e = c.at - p.t; c.yy = clamp(c.y + (c.v || 0) * Math.max(0, e), ROAD[0] - 50, ROAD[1] + 50); if (Math.abs(e * p.V) < 52 && Math.abs(c.yy - p.y) < 52) c.hit = 1; if (e < -52 / p.V) { c.off = 1; if (c.twin) { if (c.hit) { p.pt -= .5; } } else { p.out++; if (!c.hit) { p.pt++; ok(s, FRONT, p.y - 80); } } } if (c.hit && !c.say) { c.say = 1; p.trip = .6; no(s, FRONT, p.y - 60, ['콩! 수레예요', '첨벙! 물웅덩이예요', '오리야, 미안!'][c.kind]); } }
      p.a = p.a.filter(c => this.X(p, c) > -760); if (p.i >= p.n && p.out >= p.n && p.t > p.t0 + p.n * p.g) G.done(s, .04 + p.pt / p.n * 1.03 - p.early * .025); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 놀이공원', moreTime: 270, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, FUN, buildRail, railAt, pull, SEATS, GO, EAR, THREAD, thread, HUB, RIM, LINES3, STOPB, ROAD, FRONT, CROWD };
