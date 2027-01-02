// 지휘자 게임의 규칙 (틀린 소리 찾기, 박자 젓기, 악기 불러내기, 크게 작게, 마침 손짓)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { baton: [60, 120, 200], ear: [60, 120, 200], score: [60, 120] }, CHEER = '브라보!';
// 모두 저작권이 끝난 옛 곡. 다장조나 다단조로 옮기고 짧게 줄였다. m: 한 마디의 박자 수, q: 한 박에 나는 음(도 0, 반음마다 1). 빈 박은 앞 음을 끌거나 쉰다
const MUSIC = {
  star: { m: 4, pace: 1, q: [[0], [0], [7], [7], [9], [9], [7], [], [5], [5], [4], [4], [2], [2], [0], []] },
  cancan: { m: 2, pace: .94, q: [[0], [2, 5, 4, 2], [7, 7], [7, 9, 4, 5], [2, 2], [2, 5, 4, 2], [0, 12, 11, 9], [7, 5, 4, 2]] },
  tell: { m: 2, pace: 1, q: [[-5, -5, -5], [-5, -5, -5], [-5, -5, 0], [2, 4], [-5, -5, -5], [-5, -5, 0], [4, 4, 2], [-1, -5]] },
  surprise: { m: 2, pace: 1, q: [[0, 0], [4, 4], [7, 7], [4], [5, 5], [2, 2], [-1, -1], [-5], [0, 0], [4, 4], [7, 7], [4], [0, 0], [6, 6], [7], []] },
  world: { m: 4, pace: 1.1, q: [[4, 7], [7], [4, 2], [0], [2, 4], [7, 4], [2], [], [4, 7], [7], [4, 2], [0], [2, 4], [2, 0], [0], []] },
  waltz: { m: 3, pace: 1, q: [[0], [4], [7], [7], [19], [19], [], [16], [16], [], [], [0], [0], [4], [7], [7], [19], [19], [], [17], [17], [], [], [-1], [-1], [2], [9], [9], [21], [21], [], [17], [17], [], [], [0]] },
  joy: { m: 4, pace: 1, q: [[4], [4], [5], [7], [7], [5], [4], [2], [0], [0], [2], [4], [4], [2], [2], [], [4], [4], [5], [7], [7], [5], [4], [2], [0], [0], [2], [4], [2], [0], [0], []] },
  fate: { m: 2, pace: 1, q: [[7], [7, 7], [3], [], [5], [5, 5], [2], [], [7], [7, 7], [3, 8], [8, 8], [7, 3], [3, 3], [0], []] }
};
// care: 이 곡에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람
const ROUNDS = {
  star: { say: '누가 자꾸 삑 소리를 내요!', e: '⭐', name: '작은 별', look: 0, bg: '#cfe0ff', care: ['wrong', 'beat'], main: 'wrong' },
  cancan: { say: '춤추기 좋게 지휘해 주세요!', e: '💃', name: '캉캉', look: 5, bg: '#ffd0dc', care: ['beat', 'call'], main: 'beat' },
  tell: { say: '악기를 제때 불러 주세요!', e: '🏹', name: '윌리엄 텔 서곡', look: 4, bg: '#d3f0cf', care: ['call', 'loud'], main: 'call' },
  surprise: { say: '여리다가 갑자기 쾅! 놀래 줘요', e: '😲', name: '놀람 교향곡', look: 2, bg: '#ffe7a8', care: ['beat', 'loud'], main: 'loud' },
  world: { say: '끝 음을 길게 끌다 딱 멈춰요', e: '🌇', name: '신세계로부터', look: 1, bg: '#ffdcc2', care: ['loud', 'stop'], main: 'stop' },
  waltz: { say: '세 박자 왈츠를 춰 볼까요?', e: '🌊', name: '푸른 도나우', look: 3, bg: '#c5e8f7', care: ['beat', 'loud'], main: 'beat' },
  joy: { say: '악기가 하나씩 더해지는 곡이에요', e: '🌞', name: '환희의 송가', look: 4, bg: '#ffe58a', care: ['wrong', 'call'], main: 'call' },
  fate: { say: '마지막 곡! 마침 손짓까지 딱!', e: '⚡', name: '운명 교향곡', look: 1, bg: '#e0d4ff', care: ['wrong', 'beat', 'call', 'loud', 'stop'], main: 'stop' }
};
const DAYS = [
  { name: '첫 연습', time: 100, need: 4, v: 1, list: [['star', 'wrong'], ['cancan', 'beat']], hint: '삑 소리를 찾아 톡!' },
  { name: '놀람 교향곡', time: 105, need: 4, v: 1.1, list: [['tell', 'call'], ['surprise', 'loud']], hint: '악기 쪽으로 쓱!' },
  { name: '길게, 딱!', time: 125, need: 4, v: 1.2, list: [['world', 'stop'], ['star', 'wrong', 'beat']], hint: '꾹 붙들다가 딱!' },
  { name: '왈츠의 밤', time: 125, need: 4, v: 1.3, list: [['waltz', 'beat'], ['joy', 'wrong', 'call']], hint: '이번에는 세 박자예요' },
  { name: '바뀌는 빠르기', time: 160, need: 6, v: 1.42, list: [['surprise', 'beat', 'loud'], ['tell', 'call'], ['star', 'wrong']], hint: '음악이 빨라졌다 느려져요' },
  { name: '야외 음악회', time: 180, need: 6, v: 1.55, list: [['cancan', 'beat', 'call'], ['world', 'stop'], ['waltz', 'beat', 'loud']], hint: '파란 고리는 내 쪽으로!' },
  { name: '깜깜한 무대', time: 190, need: 6, v: 1.66, list: [['joy', 'wrong', 'call'], ['surprise', 'loud'], ['world', 'loud', 'stop']], hint: '불이 꺼져도 찾아요' },
  { name: '바쁜 공연장', time: 175, need: 6, v: 1.76, list: [['waltz', 'beat', 'loud'], ['star', 'wrong'], ['tell', 'call', 'loud']], hint: '갑자기 쾅! 조심해요' },
  { name: '전국 순회', time: 190, need: 6, v: 1.88, list: [['world', 'loud', 'stop'], ['cancan', 'beat', 'call'], ['star', 'wrong']], hint: '모두 빨라졌어요' },
  { name: '큰 무대', time: 225, need: 7, v: 2, list: [['joy', 'wrong', 'call'], ['waltz', 'beat', 'loud'], ['fate', 'beat', 'call', 'stop']], hint: '모두 지휘봉만 보고 있어요!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };

// 악기 무리 다섯. 지휘자가 보는 쪽에서 왼쪽부터이고, 자리는 쉽게 줄였다
const SEC = [{ k: 'violin', n: '바이올린', x: -440, y: 110 }, { k: 'flute', n: '플루트', x: -262, y: -76 }, { k: 'drum', n: '팀파니', x: 0, y: -150 }, { k: 'horn', n: '트럼펫', x: 262, y: -76 }, { k: 'cello', n: '첼로', x: 440, y: 110 }], HOME = [0, 236];
const VOICE = [['sawtooth', .045, 1], ['sine', .09, 2], ['triangle', .15, .25], ['square', .035, 1], ['sawtooth', .06, .25]], hz = n => 523.25 * Math.pow(2, n / 12);
const sing = (s, i, n, len, vol = 1) => s.ev.push({ k: 'note', f: hz(n) * VOICE[i][2], len, vol: Math.max(.002, VOICE[i][1] * vol), type: VOICE[i][0] });
// 한 박의 음을 고르게 나눠 낸다. tune으로 넣고 flow가 제때 소리 낸다
const tune = (s, p, i, T, who = [0]) => { const q = MUSIC[s.id].q, a = q[i % q.length]; p.nq = p.nq || []; a.forEach((n, j) => p.nq.push({ t: p.t + T * j / a.length, n, len: T / a.length * 1.1, who })); };
const flow = (s, p, vol = 1) => { if (!p.nq) return; for (const a of p.nq) if (a.t <= p.t) a.who.forEach(w => sing(s, w, a.n, a.len, vol)); p.nq = p.nq.filter(a => a.t > p.t); };

// 지휘 도형. p: 박마다 닿는 자리, c: 다음 박까지 가는 길의 휘는 점
const SHAPE = {
  2: { p: [[-50, 190], [130, -130]], c: [[190, 190], [-50, -190]] },
  3: { p: [[0, 190], [250, 60], [0, -150]], c: [[70, 40], [250, -130], [0, 20]] },
  4: { p: [[0, 190], [-250, 60], [250, 60], [0, -150]], c: [[-60, 40], [0, 150], [250, -130], [0, 20]] }
};
const curve = (m, k, u) => { const S = SHAPE[m], a = S.p[k], b = S.p[(k + 1) % m], c = S.c[k], w = 1 - u; return [0, 1].map(j => w * w * a[j] + 2 * w * u * c[j] + u * u * b[j]); };
const SEATS = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) SEATS.push({ x: (c - 2) * (196 + r * 16), y: -120 + r * 150, k: [['flute', 'horn', 'drum', 'horn', 'flute'], ['violin', 'flute', 'horn', 'flute', 'cello'], ['violin', 'violin', 'violin', 'cello', 'cello']][r][c] });
const LY = l => 190 - l * 340; // 소리 크기(0~1)를 화면 높이로
const PLAYS = {
  wrong: { icon: '👂', tell: '뾰족한 음표로 삑 소리를 내는 단원을 톡!',
    open(s, p) { p.n = 18; p.made = 0; p.hit = 0; p.out = 0; p.slip = 0; p.a = []; p.fun = []; p.fix = []; p.next = .6; p.fn = 3; p.bt = 0; p.bi = 0; p.dark = 0; },
    life: s => 4.35 - s.cfg.v * .94 + s.up.ear * .18, free: (s, p) => { let i, n = 0; do i = Math.floor(s.rng() * 15); while ([...p.a, ...p.fun, ...p.fix].some(a => a.i === i) && n++ < 60); return i; },
    down(s, p, x, y) { s.hold = null; let i = -1, D = 88; SEATS.forEach((q, j) => { const d = dist(q.x, q.y, x, y); if (d < D) { D = d; i = j; } }); if (i < 0) return; const c = p.a.find(a => a.i === i), q = SEATS[i]; if (c) { p.a = p.a.filter(a => a !== c); p.hit++; p.fix.push({ i, u: 0 }); ok(s, q.x, q.y - 20, c.u < 1.1 ? '귀가 밝아요!' : ''); } else if (!p.fix.some(f => f.i === i)) { p.slip++; no(s, q.x, q.y - 20, p.fun.some(f => f.i === i) ? '재채기만 했어요' : '이 단원은 맞아요'); } },
    step(s, p, dt) { const v = s.cfg.v, T = .62 - v * .08; if ((p.bt -= dt) <= 0) { p.bt = T; p.beat = p.t; tune(s, p, p.bi++, T, [0, 4]); if (p.a.length) s.ev.push({ k: 'note', f: 1180 + Math.floor(s.rng() * 3) * 90, len: .12, vol: .035, type: 'sawtooth' }); } flow(s, p, .7);
      if (p.made < p.n && (p.next -= dt) <= 0 && p.a.length < 3) { p.next = 1.72 - v * .42; p.a.push({ i: this.free(s, p), u: 0 }); p.made++; }
      if (v > 1.38 && p.made < p.n && (p.fn -= dt) <= 0) { p.fn = 2.6 - v * .4; p.fun.push({ i: this.free(s, p), u: 0 }); } for (const f of p.fun) f.u += dt; p.fun = p.fun.filter(f => f.u < 2.2); for (const f of p.fix) f.u += dt; p.fix = p.fix.filter(f => f.u < 1);
      p.dark = clamp(v > 1.6 && p.t % 8 > 4.5 ? (p.dark || 0) + dt * 3 : (p.dark || 0) - dt * 3, 0, 1);
      for (const a of p.a) { a.u += dt; if (a.u > this.life(s)) { a.off = 1; p.out++; no(s, SEATS[a.i].x, SEATS[a.i].y - 20, '삑! 놓쳤어요'); } } p.a = p.a.filter(a => !a.off); if (p.made >= p.n && !p.a.length) G.done(s, p.hit / p.n * 1.07 - p.slip * .04); } },
  beat: { icon: '🎼', tell: '손을 떼지 말고, 숫자 차례대로 지휘봉을 저어요!',
    open(s, p) { const v = s.cfg.v, M = MUSIC[s.id]; p.m = M.m; p.T = p.T0 = (1.06 - v * .18) * M.pace; p.n = Math.round(27 / p.T / p.m) * p.m; p.i = 0; p.sum = 0; p.link = 0; p.lt = 0; p.r = 1; p.x = HOME[0]; p.y = HOME[1]; p.at = null; p.lost = 0; const up = s.rng() < .5; p.turn = v > 1.38 ? v > 1.7 ? [[.3, up], [.64, !up]] : [[.45, up]] : []; p.sign = 0; },
    down(s, p, x, y) { p.link = 0; p.at = [x, y]; },
    move(s, p, x, y) { const a = p.at || [x, y], n = Math.ceil(dist(...a, x, y) / 18) || 1; p.at = [x, y]; p.x = x; p.y = y; for (let j = 1; j <= n && p.i < p.n; j++) { const q = SHAPE[p.m].p[p.i % p.m]; if (dist(a[0] + (x - a[0]) * j / n, a[1] + (y - a[1]) * j / n, ...q) < 74) { this.hit(s, p, q); break; } } },
    up(s, p) { p.link = 0; },
    hit(s, p, q) { const r = p.i ? (p.t - p.lt) / p.T : 1, e = Math.abs(Math.log(r)), w = .285 + s.up.baton * .025; if (p.i && r < .3) return; p.r = r; const g = (e < w ? 1 : e < w * 1.75 ? .6 : .1) * (p.link || !p.i ? 1 : .35); p.sum += g; p.last = g; tune(s, p, p.i, clamp(p.t - p.lt, .25, p.T * 1.3), p.i % p.m ? [0] : [0, 4]); if (!(p.i % p.m)) sing(s, 2, 0, .3); if (g > .9) { s.combo = (s.combo || 0) + 1; if (p.i % p.m === p.m - 1) { s.combo--; ok(s, ...q, '딱 맞아요!'); } else s.ev.push({ k: 'plus', x: q[0], y: q[1] - 60, s: '' }); } else if (e >= w * 1.75) no(s, q[0], q[1], r < 1 ? '너무 빨라요' : '너무 느려요'); else if (!p.link && p.i) { s.combo = 0; s.ev.push({ k: 'plus', x: q[0], y: q[1], s: '이어서 저어요' }); } p.link = 1; this.next(s, p); },
    next(s, p) { p.i++; p.lt = p.t; for (const [u, up] of p.turn) if (p.i === Math.round(p.n * u)) { p.to = p.T0 * (up ? .8 : 1.22); p.sign = 2.6; p.up = up; s.ev.push({ k: 'ask' }); } if (p.to) p.T += (p.to - p.T) * .4; },
    step(s, p, dt) { p.sign = Math.max(0, p.sign - dt); flow(s, p); if (p.i >= p.n) { if ((p.fin = (p.fin || 0) + dt) > .5) G.done(s, p.sum / p.n * 1.14); return; } if (p.t - p.lt > (p.i ? p.T * 2.1 : 4)) { p.lost++; no(s, 0, 0, '음악이 멈췄어요'); this.next(s, p); p.link = 0; } } },
  call: { icon: '👉', tell: '고리가 딱 맞을 때, 지휘봉에서 그 악기 쪽으로 쓱!',
    open(s, p) { const v = s.cfg.v; p.n = 18; p.q = []; p.on = [0, 0, 0, 0, 0]; p.hit = 0; p.bad2 = 0; p.bt = 0; p.bi = 0; p.ray = null; p.W = .44 - v * .05 + s.up.baton * .02; p.lead = 1.9 - v * .25; let t = 2.5, g = -1; for (let i = 0; i < p.n; i++) { let h; do h = Math.floor(s.rng() * 5); while (h === g); g = h; p.q.push({ t, g, hush: v > 1.5 && i > 3 && s.rng() < .32, st: 0 }); t += (1.72 - v * .31) * (v > 1.38 && i % 4 === 3 ? .78 : 1); } },
    down(s, p, x, y) { p.from = SEC.findIndex(c => dist(c.x, c.y, x, y) < 105); if (p.from < 0 && dist(x, y, ...HOME) > 190) { s.hold = null; s.ev.push({ k: 'plus', x: 0, y: 130, s: '여기서부터 쓱!' }); } },
    move(s, p, x, y) { const h = s.hold; if (!h || dist(x, y, h.x0, h.y0) < 92) return; s.hold = null; let g, hush = 0; if (p.from >= 0) { const c = SEC[p.from], a = [HOME[0] - c.x, HOME[1] - c.y], d = [x - h.x0, y - h.y0]; if ((a[0] * d[0] + a[1] * d[1]) / Math.hypot(...a) / Math.hypot(...d) < .6) return; g = p.from; hush = 1; } else { const a = Math.atan2(x - h.x0, h.y0 - y); let D = .36; g = -1; SEC.forEach((c, i) => { const e = Math.abs(a - Math.atan2(c.x, HOME[1] - c.y)); if (e < D) { D = e; g = i; } }); if (g < 0) { s.ev.push({ k: 'tick' }); return; } } this.point(s, p, g, hush); },
    point(s, p, g, hush) { const C = SEC[g], near = p.q.filter(c => !c.st && c.t - p.t < p.lead).sort((a, b) => Math.abs(a.t - p.t) - Math.abs(b.t - p.t)), c = near.find(c => c.g === g && !!c.hush === !!hush); p.ray = { g, hush, u: 0 }; if (c && Math.abs(c.t - p.t) < p.W) { const e = Math.abs(c.t - p.t); c.st = 1; p.hit += e < p.W * .55 ? 1 : .75; p.on[g] = hush ? 0 : 3.4; if (hush) s.ev.push({ k: 'whoosh' }); else [0, 4, 7].forEach(n => sing(s, g, n, .5, 1.2)); ok(s, C.x, C.y - 30, hush ? '쉿!' : e < p.W * .55 ? '딱!' : ''); return; } p.bad2++; no(s, C.x, C.y - 30, c ? '조금만 기다려요' : near.some(c => c.g === g) ? hush ? '불러 줘요' : '내 쪽으로 당겨요' : '아직 차례가 아니에요'); },
    step(s, p, dt) { if (p.ray && (p.ray.u += dt) > .35) p.ray = null; const T = .5; p.on = p.on.map(a => Math.max(0, a - dt)); if ((p.bt -= dt) <= 0) { p.bt = T; p.beat = p.t; const on = [0, 1, 2, 3, 4].filter(i => p.on[i]); if (on.length) tune(s, p, p.bi, T, on); else sing(s, 4, 0, .1, .6); p.bi++; } flow(s, p, .6);
      for (const c of p.q) if (!c.st && p.t - c.t > p.W) { c.st = -1; if (c.hush) p.on[c.g] = 0; no(s, SEC[c.g].x, SEC[c.g].y - 30, c.hush ? '너무 시끄러웠어요' : '들어올 때를 놓쳤어요'); } const L = p.q[p.n - 1]; if (L.st && p.t > L.t + .9) G.done(s, p.hit / p.n * 1.12 - Math.max(0, p.bad2 - 1) * .035); } },
  loud: { icon: '🌊', tell: '손을 올리면 세게, 내리면 여리게! 물결을 따라가요',
    open(s, p) { const v = s.cfg.v; p.end = 25; p.K = [[0, .3], [1.8, .3]]; p.tag = []; p.bang = []; let t = 1.8, l = .3; while (t < p.end + 5) { const r = s.rng(), d = 2.1 - v * .5; if (r < .28) { t += .8; p.K.push([t, l]); continue; } const to = l > .5 ? .06 + s.rng() * .26 : .68 + s.rng() * .28; if (to > l && (s.id === 'surprise' && !p.bang.length || (s.id === 'surprise' || v > 1.38) && s.rng() < .45)) { t += .9; p.K.push([t, l]); p.bang.push(t); p.K.push([t + .04, 1]); l = 1; t += 1; p.K.push([t, l]); continue; } p.tag.push({ t: t + d / 2, up: to > l, l: (to + l) / 2 }); t += d; l = to; p.K.push([t, l]); t += .25; p.K.push([t, l]); } p.l = .3; p.want = .3; p.in = 0; p.all = 0; p.tk = 1; p.bt = 0; p.bi = 0; p.W = .2 - v * .024 + s.up.score * .012; },
    level(p, t) { const K = p.K; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [a, x] = K[i - 1], [b, y] = K[i], u = clamp((t - a) / (b - a), 0, 1); return x + (y - x) * u; } return K[K.length - 1][1]; },
    move(s, p, x, y) { p.want = clamp((190 - y) / 340, 0, 1); },
    step(s, p, dt) { const to = s.hold ? p.want : 0; p.l += (to - p.l) * Math.min(1, dt * (s.hold ? 9 : 2.5)); const L = this.level(p, p.t), g = p.bang.some(b => p.t > b - .12 && p.t < b + .4); p.on = Math.abs(p.l - L) < p.W; if (p.t > 1.6 && !g) { p.all += dt; if (p.on) p.in += dt; } if ((p.tk -= dt) <= 0) { p.tk = 1; if (p.on && p.t > 1.6) ok(s, -300, LY(p.l)); else s.combo = 0; } for (const b of p.bang) if (p.t >= b && p.t - dt < b) { s.ev.push({ k: 'whoosh' }); sing(s, 2, 0, .5, 1.6); }
      if ((p.bt -= dt) <= 0) { p.bt = .5; p.beat = p.t; tune(s, p, p.bi++, .5, p.l > .55 ? [0, 3, 4] : [0, 4]); } flow(s, p, .2 + p.l * 1.5); if (p.t >= p.end) G.done(s, p.in / p.all * 1.15); } },
  stop: { icon: '✋', tell: '동그라미를 꾹 붙들다가, 고리가 딱 맞으면 밖으로 쓱!',
    open(s, p) { p.n = 8; p.i = 0; p.sum = 0; p.gap = 0; this.set(s, p); },
    set(s, p) { const v = s.cfg.v; p.st = 'wait'; p.u = 0; p.w = 0; p.L = 1.7 + s.rng() * 1.3; p.more = v > 1.6 && p.i > 1 && s.rng() < .45 ? 1 : 0; p.ph = s.rng() * 6; p.cx = (s.rng() - .5) * 260; p.cy = 40 + s.rng() * 70; p.R = 88; p.nt = 0; },
    at: (s, p) => { const v = s.cfg.v, k = p.st === 'hold' && v > 1.38 ? Math.min(1, p.u) : 0; return [p.cx + Math.sin(p.u * 1.3 + p.ph) * 95 * k - Math.sin(p.ph) * 95 * k, p.cy + Math.sin(p.u * 1.9 + p.ph) * 42 * k - Math.sin(p.ph) * 42 * k]; },
    down(s, p, x, y) { if (p.gap > 0 || p.st !== 'wait') return; if (dist(x, y, ...this.at(s, p)) < p.R) { p.st = 'hold'; p.u = 0; s.ev.push({ k: 'grab' }); } },
    move(s, p, x, y) { if (p.st === 'hold' && p.gap <= 0 && dist(x, y, ...this.at(s, p)) > p.R + 6) this.cut(s, p, 1); }, up(s, p) { if (p.st === 'hold' && p.gap <= 0) this.cut(s, p, .5); },
    cut(s, p, k) { const d = p.u - p.L, e = Math.abs(d), W = .15 + s.up.score * .02, [x, y] = this.at(s, p), g = e < W ? 1 : e < W * 2.1 ? .75 : 0; p.sum += g * k; p.good = g > 0; if (g) { [0, 4, 7, 12].forEach((n, i) => sing(s, [4, 0, 1, 3][i], n, .22, 1.3)); sing(s, 2, 0, .3); ok(s, x, y, k < 1 ? '떼지 말고 쓱!' : g === 1 ? '딱! 완벽해요' : '딱!'); } else no(s, x, y, d < 0 ? '너무 일찍 끊었어요' : '너무 길었어요'); s.hold = null; p.gap = .9; },
    step(s, p, dt) { if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (++p.i >= p.n) return G.done(s, p.sum / p.n * 1.1); this.set(s, p); } return; } if (p.st === 'wait') { if ((p.w += dt) > 3.4) { no(s, p.cx, p.cy, '꾹 눌러 시작해요'); p.good = 0; p.gap = .6; } return; } p.u += dt; if (p.more === 1 && p.u > p.L - .55) { p.more = 2; p.L += 1.25; s.ev.push({ k: 'plus', x: 0, y: -150, s: '조금 더 길게!' }); } if ((p.nt -= dt) <= 0) { p.nt = .22; const q = 1 + Math.min(1, p.u / p.L) * .6; [0, 7].forEach(n => sing(s, 4, n, .42, .7 * q)); sing(s, 0, [0, 2, 4, 5, 7][p.i % 5] + 4, .42, .6 * q); } if (s.hold && dist(s.hold.x, s.hold.y, ...this.at(s, p)) > p.R + 6) return this.cut(s, p, 1); if (p.u > p.L + .5) this.cut(s, p, 1); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '앙코르', moreTime: 200, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, MUSIC, SEC, HOME, SHAPE, SEATS, LY, curve };
