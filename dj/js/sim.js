// DJ 게임의 규칙 (소리 층 쌓기, 판 긁기, 두 곡 맞추기, 손님 살피기, 손잡이 돌리기)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { glove: [60, 120, 200], phones: [60, 120, 200], lamp: [60, 120] }, CHEER = '최고의 DJ!';
// care: 이 무대에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람
const ROUNDS = {
  birth: { say: '생일이에요! 쓱싹쓱싹 긁어 줘요', e: '🎂', name: '생일 파티', look: 4, bg: '#ffd3e6', care: ['scratch', 'crowd'], main: 'scratch' },
  beach: { say: '손님들이 꾸벅꾸벅 졸아요!', e: '🏖️', name: '바닷가 파티', look: 2, bg: '#bfeaf5', care: ['scratch', 'crowd'], main: 'crowd' },
  radio: { say: '소리를 켜고 꺼서 음악을 만들어요', e: '📻', name: '라디오 방송', look: 1, bg: '#ffe6ae', care: ['layer', 'two'], main: 'layer' },
  basket: { say: '골이 들어가면 쿵! 터뜨려 줘요', e: '🏀', name: '농구 경기장', look: 3, bg: '#ffd2b0', care: ['layer', 'knob'], main: 'knob' },
  school: { say: '두 곡을 매끄럽게 이어 주세요', e: '🏫', name: '학교 축제', look: 0, bg: '#d2f2cf', care: ['layer', 'two'], main: 'two' },
  skate: { say: '음악이 끊기면 안 돼요!', e: '⛸️', name: '스케이트장', look: 5, bg: '#cfe2ff', care: ['two', 'crowd'], main: 'two' },
  dance: { say: '춤 대회에 긁는 소리가 필요해요!', e: '🕺', name: '춤 대회', look: 1, bg: '#e6d6ff', care: ['scratch', 'two', 'crowd'], main: 'scratch' },
  fest: { say: '여름 축제의 마지막, 쿵! 부탁해요', e: '🎆', name: '여름 축제', look: 3, bg: '#ffc9c9', care: ['layer', 'scratch', 'two', 'crowd', 'knob'], main: 'knob' }
};
const DAYS = [
  { name: '첫 파티', time: 95, need: 4, v: 1, list: [['birth', 'scratch'], ['beach', 'crowd']], hint: '판을 잡고 쓱싹!' },
  { name: '라디오 방송', time: 100, need: 4, v: 1.1, list: [['radio', 'layer'], ['basket', 'knob']], hint: '불빛을 따라 빙글!' },
  { name: '학교 축제', time: 130, need: 4, v: 1.2, list: [['school', 'two'], ['birth', 'scratch', 'crowd']], hint: '두 줄을 나란히!' },
  { name: '스케이트장', time: 135, need: 4, v: 1.3, list: [['skate', 'two', 'crowd'], ['basket', 'knob']], hint: '쿵! 할 때를 기다려요' },
  { name: '춤 대회', time: 180, need: 6, v: 1.42, list: [['dance', 'scratch', 'two'], ['beach', 'crowd'], ['basket', 'layer', 'knob']], hint: '쉬는 손님은 비추지 마요' },
  { name: '바뀌는 방향', time: 180, need: 6, v: 1.55, list: [['dance', 'scratch'], ['skate', 'two', 'crowd'], ['basket', 'layer', 'knob']], hint: '손잡이가 반대로 돌아요!' },
  { name: '바닷가 밤', time: 180, need: 6, v: 1.66, list: [['school', 'layer', 'two'], ['beach', 'scratch', 'crowd'], ['basket', 'knob']], hint: '손을 떼면 판이 혼자 돌아요' },
  { name: '바쁜 토요일', time: 180, need: 6, v: 1.76, list: [['dance', 'scratch', 'crowd'], ['radio', 'layer', 'two'], ['basket', 'knob']], hint: '손님들이 자리를 바꿔요' },
  { name: '전국 순회', time: 180, need: 6, v: 1.88, list: [['skate', 'two', 'crowd'], ['birth', 'scratch'], ['basket', 'layer', 'knob']], hint: '모두 빨라졌어요' },
  { name: '여름 축제', time: 255, need: 7, v: 2, list: [['school', 'layer', 'two'], ['dance', 'scratch', 'two'], ['fest', 'scratch', 'crowd', 'knob']], hint: '다 함께 둠칫둠칫!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };

// 직접 지은 여덟 칸짜리 짧은 가락. 층은 드럼, 베이스, 멜로디, 손뼉, 반짝이 차례다
const LAYERS = [{ n: '드럼', e: '🥁' }, { n: '베이스', e: '🎸' }, { n: '멜로디', e: '🎹' }, { n: '손뼉', e: '👏' }, { n: '반짝이', e: '✨' }];
const RIFF = [[98, 0, 0, 0, 98, 0, 98, 0], [110, 0, 110, 131, 0, 110, 98, 0], [440, 0, 523, 659, 0, 587, 523, 0], [0, 0, 1, 0, 0, 0, 1, 0], [1319, 1568, 0, 1319, 0, 1760, 1568, 0]], LOOK = [[.14, .2, 'triangle'], [.2, .09, 'sawtooth'], [.16, .05, 'square'], [.05, .07, 'sawtooth'], [.1, .03, 'sine']];
const beatOn = (s, i, k, vol = 1) => { const f = RIFF[i][k % 8]; if (f) s.ev.push({ k: 'note', f: i === 3 ? 1900 : f, len: LOOK[i][0], vol: LOOK[i][1] * vol, type: LOOK[i][2] }); };
// 여덟 칸 가운데 지금 칸의 소리를 낸다. T: 한 칸의 시간, mask: 켠 층
const groove = (s, p, dt, T, mask, vol) => { if ((p.gt = (p.gt || 0) - dt) > 0) return; p.gt += T; if (p.gt < 0) p.gt = T; p.gi = (p.gi === undefined ? 0 : p.gi + 1); p.beat = p.t; mask.forEach((m, i) => { if (m) beatOn(s, i, p.gi, vol); }); };
const wrap = a => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2, angOf = (x, y, c) => Math.atan2(x - c[0], c[1] - y); // 위가 0, 시계 방향이 더하기
const DISC = [0, 45], KNOB = [-150, 50], DROP = [380, 70], SP = 150, FX = 190, FY = 225;
const PAD = (i, n) => [(i - (n - 1) / 2) * (n > 4 ? 205 : 230), 205], SPOT = [[-370, -50], [0, -70], [370, -50], [-370, 175], [0, 155], [370, 175]];
const PLAYS = {
  layer: { icon: '🎚️', tell: '손님 카드와 똑같이 소리를 켜고 꺼요! 마디가 바뀌기 전에!',
    open(s, p) { const v = s.cfg.v; p.N = v > 1.38 ? 5 : 4; p.bar = 4.3 - v * .745; p.n = Math.round(26 / p.bar); p.i = 0; p.sum = 0; p.set = [0, 0, 0, 0, 0]; p.live = [0, 0, 0, 0, 0]; p.want = [1, s.rng() < .5 ? 1 : 0, 0, 0, 0]; p.want[2] = p.want[1] ? 0 : 1; p.u = -1.2; p.was = null; },
    turn(s, p) { const v = s.cfg.v, w = p.want.slice(); let n = v < 1.15 ? 1 + (p.i % 3 === 2) : v > 1.5 ? 2 + (s.rng() < .4) : 1 + (s.rng() < .6), q = 0; do { const a = w.slice(); shuffle(s.rng, [0, 1, 2, 3, 4].slice(0, p.N)).slice(0, n).forEach(i => a[i] = 1 - a[i]); if (a.reduce((x, y) => x + y) >= 2 || q > 30) { p.want = a; return; } } while (++q < 40); },
    late: s => s.cfg.v > 1.6 ? .1 : 0,
    down(s, p, x, y) { s.hold = null; for (let i = 0; i < p.N; i++) { const q = PAD(i, p.N); if (Math.abs(x - q[0]) < 98 && Math.abs(y - q[1]) < 88) { p.set[i] = 1 - p.set[i]; p.tap = { i, t: p.t }; s.ev.push({ k: 'tick', up: p.set[i] }); return; } } },
    step(s, p, dt) { groove(s, p, dt, p.bar / 8, p.live); p.u += dt; if (p.u < p.bar) return; p.u -= p.bar; p.gt = 0; p.gi = undefined; p.live = p.set.slice(); const bad = LAYERS.findIndex((_, i) => i < p.N && p.live[i] !== p.want[i]), n = p.live.filter((a, i) => i < p.N && a !== p.want[i]).length; p.sum += n ? n === 1 ? .45 : 0 : 1; p.was = { ok: !n, t: p.t }; if (!n) ok(s, 0, -60, '딱 맞아요!'); else { const q = PAD(bad, p.N), w = LAYERS[bad].n, j = bad === 0 || bad === 3 ? '이' : '가'; no(s, q[0], 60, p.want[bad] ? `${w}${j} 빠졌어요` : `${w}${j} 남았어요`); } if (++p.i >= p.n) return G.done(s, p.sum / p.n * 1.12); this.turn(s, p); } },
  scratch: { icon: '💿', tell: '판을 잡고 쓱싹! 별 스티커를 빛나는 곳까지 돌려요',
    open(s, p) { p.n = 38; p.i = 0; p.hit = 0; p.a = 0; p.sp = 0; p.w = 0; p.q = []; const v = s.cfg.v; let d = 1; for (let i = 0; i < p.n + 4; i++) { d = s.rng() < .72 ? -d : d; p.q.push({ d, len: v > 1.38 && s.rng() < .4 ? 1.75 : .95, let: v > 1.6 && i % 6 === 5 }); } this.next(s, p, 0); },
    life: (s, q) => 2.2 - s.cfg.v * .5 + (q.len > 1 ? .25 : 0), next(s, p) { const q = p.q[p.i]; p.a0 = p.a; p.tg = p.a + q.d * q.len; p.u = 0; p.free = 0; },
    down(s, p, x, y) { const d = dist(x, y, ...DISC); if (d > 262 || d < 22) { s.hold = null; return; } p.fa = angOf(x, y, DISC); s.ev.push({ k: 'grab' }); },
    move(s, p, x, y) { if (!s.hold || p.i >= p.n || dist(x, y, ...DISC) < 30) return; const f = angOf(x, y, DISC), d = clamp(wrap(f - p.fa), -.8, .8); p.fa = f; p.a += d; p.w += Math.abs(d); p.sp = d; if (p.w > .17) { p.w = 0; s.ev.push({ k: 'note', f: (d > 0 ? 420 : 260) + Math.min(500, Math.abs(d) * 1500), len: .06, vol: .05, type: 'sawtooth' }); }
      const q = p.q[p.i], X = DISC[0] + Math.sin(p.tg) * 205, Y = DISC[1] - Math.cos(p.tg) * 205; if (q.let) { if (Math.abs(p.a - p.a0) > 1.2) this.end(s, p, 0, '손을 떼요!', 0, 0); return; } if ((p.a - p.tg) * q.d > -.13) { const over = (p.a - p.tg) * q.d; if (over > .62) this.end(s, p, 0, '너무 많이 돌렸어요', X, Y); else this.end(s, p, 1, over < .12 ? '쓱싹!' : '', X, Y); } else if ((p.a - p.a0) * q.d < -.75) this.end(s, p, 0, '반대쪽이에요', X, Y); },
    end(s, p, good, w, x, y) { if (good) { p.hit++; ok(s, x, y, w); } else no(s, x, y, w); p.i++; this.next(s, p); },
    step(s, p, dt) { groove(s, p, dt, .25, [1, 0, 0, 1, 0], .8); if (p.i >= p.n) { if ((p.fin = (p.fin || 0) + dt) > .4) G.done(s, p.hit / p.n * 1.11); return; } p.u += dt; const q = p.q[p.i]; if (!s.hold) { const d = dt * 1.5; p.a += d; p.a0 += d; p.tg += d; if (q.let && (p.free += dt) > .3) { this.end(s, p, 1, '빙그르르!', 0, 0); return; } } if (p.u > this.life(s, q)) this.end(s, p, 0, q.let ? '손을 떼요!' : '조금 늦었어요', 0, 0); } },
  two: { icon: '🎛️', tell: '아래 줄을 밀어 위 줄과 나란히! 그다음 막대를 옮겨요',
    open(s, p) { p.R = 6; p.r = 0; p.oops = 0; p.side = -1; this.song(s, p); },
    song(s, p) { const v = s.cfg.v, big = v > 1.6 ? 1 : 0; p.big = big; p.off = (s.rng() < .5 ? -1 : 1) * (big ? .5 + s.rng() * 1.1 : .24 + s.rng() * .2); p.dr = v > 1.38 ? (s.rng() < .5 ? -1 : 1) * (.03 + v * .035 - s.up.phones * .012) : 0; p.f = p.side; p.g = ''; p.gap = 0; p.same = 0; },
    err: p => p.big ? p.off - Math.round(p.off / 4) * 4 : p.off - Math.round(p.off), W: s => .132 + s.up.phones * .008,
    down(s, p, x, y) { if (p.gap > 0) return; p.g = dist(x, y, p.f * FX, FY) < 92 ? 'f' : y < 110 && y > -235 || dist(x, y, -p.side * 430, 190) < 130 ? 'b' : ''; p.px = x; if (!p.g) s.hold = null; else s.ev.push({ k: 'grab' }); },
    move(s, p, x) { if (p.gap > 0 || !p.g) return; if (p.g === 'b') { p.off += (x - p.px) / SP; p.px = x; return; } p.f = clamp(x / FX, -1, 1); const e = Math.abs(this.err(p)); if (Math.abs(p.f - p.side) > .45 && e > this.W(s) + .05) { p.oops++; p.f = p.side; p.g = ''; s.hold = null; no(s, 0, FY - 70, '쿵쾅! 박자가 어긋났어요'); [90, 97, 160].forEach(f => s.ev.push({ k: 'note', f, len: .2, vol: .1, type: 'sawtooth' })); return; } if (Math.abs(p.f - p.side) > 1.86) { p.gap = 1; p.g = ''; s.hold = null; s.ev.push({ k: 'whoosh' }); ok(s, 0, 60, '매끄러워요!'); } },
    up(s, p) { if (p.g === 'f' && p.gap <= 0) p.f = p.side; p.g = ''; },
    step(s, p, dt) { groove(s, p, dt, .24, [1, p.side < 0, p.side > 0, 0, 0], .8); const e = Math.abs(this.err(p)), on = e < this.W(s); if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, 1.06 - p.oops * .07 - slow(p.t, 33, 50)); p.side = -p.side; this.song(s, p); } return; } if (on && !p.on) s.ev.push({ k: 'plus', x: 0, y: -60, s: '나란히!' }); p.on = on; if (p.g !== 'b') p.off += p.dr * dt; if (p.t > 62) G.done(s, p.r / p.R * .85); } },
  crowd: { icon: '🔦', tell: '시들해진 손님에게 조명을 비춰 신나게 해 줘요!',
    open(s, p) { p.e = [1, 1, 1, 1, 1, 1].map(() => .55 + s.rng() * .4); p.sl = [0, 0, 0, 0, 0, 0]; p.rest = [0, 0, 0, 0, 0, 0]; p.burn = 0; p.pos = SPOT.map(a => a.slice()); p.slot = [0, 1, 2, 3, 4, 5]; p.x = 0; p.y = 60; p.T = 26; p.sum = 0; p.next = .8; p.rn = 5; p.sw = 4; p.slip = 0; },
    move(s, p, x, y) { p.x = x; p.y = y; }, R: s => 112 + s.up.lamp * 9, near(s, p) { let b = -1, D = this.R(s); p.pos.forEach((q, i) => { const d = dist(p.x, p.y, ...q); if (d < D) { D = d; b = i; } }); return b; },
    step(s, p, dt) { const v = s.cfg.v; groove(s, p, dt, .24, [1, p.e.filter(e => e > .35).length > 2, p.e.filter(e => e > .35).length > 4, 0, 0], .8); const b = s.hold ? this.near(s, p) : -1; p.dw = b >= 0 && b === p.b ? (p.dw || 0) + dt : 0; p.b = b; /* 비춘 지 조금 지나야 신이 난다. 훑고 지나가기만 해서는 안 된다 */
      if ((p.next -= dt) <= 0) { p.next = 2.05 - v * .5; const a = [0, 1, 2, 3, 4, 5].filter(i => !p.sl[i] && p.rest[i] <= 0); if (a.length) p.sl[pick(s.rng, a)] = 1; }
      if (v > 1.38 && (p.rn -= dt) <= 0) { p.rn = 5.4; const a = [0, 1, 2, 3, 4, 5].filter(i => i !== b); const i = pick(s.rng, a); p.rest[i] = 3.8; p.sl[i] = 0; }
      if (v > 1.7 && (p.sw -= dt) <= 0) { p.sw = 4.6; const [a, c] = shuffle(s.rng, [0, 1, 2, 3, 4, 5]);[p.slot[a], p.slot[c]] = [p.slot[c], p.slot[a]]; } p.pos.forEach((q, i) => { const to = SPOT[p.slot[i]], d = dist(...q, ...to), m = Math.min(d, 260 * dt); if (d > 1) { q[0] += (to[0] - q[0]) / d * m; q[1] += (to[1] - q[1]) / d * m; } });
      p.e = p.e.map((e, i) => { if (p.rest[i] > 0) { if ((p.rest[i] -= dt) <= 0) return .95; return e; } if (i === b) { const n = Math.min(1, e + (p.dw < .35 ? .15 : 2.2 + s.up.lamp * .15) * dt); if (e < .8 && n >= .8) ok(s, ...p.pos[i], e < .3 ? '' : ''); if (n > .9) p.sl[i] = 0; return n; } return Math.max(0, e - (p.sl[i] ? .2 + v * .09 : .035) * dt); });
      if (b >= 0 && p.rest[b] > 0) { if ((p.burn += dt) > .6) { p.burn = -1; p.slip++; no(s, ...p.pos[b], '귀를 쉬는 중이에요'); } } else p.burn = Math.max(0, p.burn - dt); p.sum += p.e.filter((e, i) => e > .32 || p.rest[i] > 0).length / 6 * dt; if (p.t >= p.T) G.done(s, clamp((p.sum / p.T - .34) / .5, 0, 1) * 1.06 - p.slip * .05); } },
  knob: { icon: '🔘', tell: '불빛을 따라 손잡이를 빙글빙글! 다 차면 쿵 단추를 톡!',
    open(s, p) { p.R = 4; p.r = 0; p.sum = 0; this.set(s, p); },
    set(s, p) { const v = s.cfg.v; p.st = 'turn'; p.g = 0; p.gd = 1; p.go = 0; p.in = 0; p.all = 0; p.L = Math.PI * (v > 1.3 ? 4.6 : 4); p.f = null; p.flip = v > 1.5 ? p.L * (.35 + s.rng() * .25) : 0; p.stop = .9; p.fake = v > 1.7 && s.rng() < .55 ? 1 : 0; p.u = 0; p.gap = 0; p.nt = 0; },
    speed: (s, p) => (1.6 + s.cfg.v * .5) * (.75 + p.go / p.L * .75),
    down(s, p, x, y) { if (p.gap > 0) return; if (p.st === 'drop') { s.hold = null; if (dist(x, y, ...DROP) > 145) return; const e = Math.abs(p.u - p.D), W = .14 + s.up.glove * .015; this.boom(s, p, e < W ? 1 : e < W * 1.8 ? .65 : 0, p.u < p.D); return; } if (dist(x, y, ...KNOB) > 260 || dist(x, y, ...KNOB) < 25) { s.hold = null; return; } p.f = angOf(x, y, KNOB); },
    move(s, p, x, y) { if (p.st === 'turn' && s.hold && dist(x, y, ...KNOB) > 25) p.f = angOf(x, y, KNOB); },
    boom(s, p, k, early) { const turn = p.in / Math.max(.1, p.all); p.sum += turn * .55 + k * .45; p.last = k; p.gap = 1.1; if (k) { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'boom', x: DROP[0] - 200, y: 0, s: k === 1 ? '쿵!!!' : '쿵!' }); } else no(s, DROP[0], DROP[1] - 60, early ? '너무 일찍 터졌어요' : '조금 늦었어요'); },
    step(s, p, dt) { if (p.gap > 0) { groove(s, p, dt, .2, [1, 1, 1, 1, 0]); if ((p.gap -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, p.sum / p.R * 1.1); this.set(s, p); } return; }
      if (p.st === 'turn') { if (!s.hold) p.f = null; p.on = p.f !== null && Math.abs(wrap(p.f - p.g)) < .5 + s.up.glove * .03; if (p.stop > 0) { p.stop -= dt; return; } const w = this.speed(s, p) * dt; p.g += w * p.gd; p.go += w; p.all += dt; if (p.on) p.in += dt; if ((p.nt -= dt) <= 0) { p.nt = .14; s.ev.push({ k: 'note', f: 180 + 620 * p.go / p.L, len: .1, vol: p.on ? .07 : .025, type: 'sawtooth' }); } if (p.flip && p.go > p.flip) { p.flip = 0; p.gd = -p.gd; p.stop = .5; p.tn = p.t; s.ev.push({ k: 'ask' }); } if (p.go >= p.L) { p.st = 'drop'; p.u = 0; p.D = 1.75 - s.cfg.v * .2; s.hold = null; s.ev.push({ k: 'ask' }); } return; }
      const a = p.u; p.u += dt; if (p.fake === 1 && p.u > p.D - .6) { p.fake = 2; p.D += 1; s.ev.push({ k: 'plus', x: DROP[0] - 60, y: -130, s: '아직이에요!' }); } for (const k of [1, .5]) if (a < p.D - k && p.u >= p.D - k) s.ev.push({ k: 'tick', up: 1 }); if (p.u > p.D + .42) this.boom(s, p, 0, false); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '밤새 파티', moreTime: 200, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, LAYERS, DISC, KNOB, DROP, PAD, SPOT, SP, FX, FY, wrap, angOf };
