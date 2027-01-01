// 산악 구조대 게임의 규칙 (절벽 오르기, 눈 속 찾기, 헬기 줄 내리기, 들것 내려가기, 돌 막기)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { glove: [60, 120, 200], snack: [60, 120, 200], rope: [60, 120] }, CHEER = '산을 지키는 영웅!';
// care: 이 신고에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 신고한 사람
const ROUNDS = {
  cliff: { say: '절벽 위에서 못 내려가겠어요!', e: '⛰️', name: '절벽 구조', look: 1, bg: '#ffdcb8', care: ['climb', 'heli'], main: 'climb' }, snow: { say: '친구가 눈 속에 빠졌어요!', e: '❄️', name: '눈 속 구조', look: 2, bg: '#d4ecff', care: ['dog', 'stretch'], main: 'dog' },
  ankle: { say: '발목을 삐어서 못 걷겠어요', e: '🥾', name: '발목 부상', look: 4, bg: '#dff2c8', care: ['climb', 'stretch'], main: 'stretch' }, rocks: { say: '산길로 돌이 굴러와요!', e: '⚠️', name: '돌길 지키기', look: 0, bg: '#ffe6a8', care: ['block', 'stretch'], main: 'block' },
  valley: { say: '눈 덮인 골짜기에 갇혔어요!', e: '🚁', name: '골짜기 구조', look: 5, bg: '#d9dcfa', care: ['dog', 'heli'], main: 'heli' }, sunset: { say: '해가 지는데 돌길에 막혔어요!', e: '🌄', name: '해 질 녘 구조', look: 1, bg: '#ffc9a8', care: ['climb', 'block'], main: 'block' },
  windy: { say: '꼭대기에 바람이 너무 세요!', e: '🌬️', name: '바람 산꼭대기', look: 2, bg: '#c9f0ea', care: ['climb', 'heli'], main: 'heli' }, storm: { say: '눈보라에 여러 명이 갇혔어요!', e: '🏔️', name: '눈보라 작전', look: 4, bg: '#c8d6f0', care: ['dog', 'stretch', 'heli'], main: 'dog' }
};
const DAYS = [
  { name: '첫 출동', time: 95, need: 4, v: 1, list: [['cliff', 'climb'], ['rocks', 'block']], hint: '안전모부터 꼭 써요' },
  { name: '구조견 친구', time: 110, need: 4, v: 1.1, list: [['snow', 'dog'], ['ankle', 'stretch']], hint: '꼬리를 잘 봐요' },
  { name: '헬기 출동', time: 130, need: 4, v: 1.2, list: [['valley', 'heli'], ['cliff', 'climb']], hint: '헬기를 사람 위에 잡아 둬요' },
  { name: '눈 오는 산', time: 140, need: 4, v: 1.3, list: [['snow', 'dog', 'stretch'], ['rocks', 'block']], hint: '들것은 살살 옮겨요' },
  { name: '얼음 절벽', time: 170, need: 6, v: 1.42, list: [['cliff', 'climb'], ['valley', 'dog', 'heli'], ['rocks', 'block']], hint: '파란 얼음 돌은 미끄러워요' },
  { name: '해 질 녘', time: 170, need: 6, v: 1.55, list: [['sunset', 'climb', 'block'], ['ankle', 'stretch'], ['snow', 'dog']], hint: '해 지기 전에 내려와야 해요' },
  { name: '바람 산', time: 180, need: 6, v: 1.68, list: [['windy', 'climb', 'heli'], ['rocks', 'block'], ['ankle', 'stretch']], hint: '젖은 낙엽은 미끌미끌!' },
  { name: '눈보라', time: 185, need: 6, v: 1.8, list: [['valley', 'dog', 'heli'], ['sunset', 'block'], ['ankle', 'stretch']], hint: '큰 돌은 둘로 갈라져요' },
  { name: '바쁜 주말', time: 185, need: 6, v: 1.9, list: [['cliff', 'climb', 'heli'], ['snow', 'dog'], ['rocks', 'block']], hint: '모두 빨라졌어요' },
  { name: '눈보라 작전', time: 260, need: 7, v: 2, list: [['storm', 'dog', 'stretch', 'heli'], ['sunset', 'climb', 'block'], ['windy', 'heli']], hint: '모두 함께, 으랏차!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 신고마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const HIKER = [-390, -130, 130, 390], NETY = 150, HELIY = -165, BEDY = -70, PI = Math.PI;
const PLAYS = {
  climb: { icon: '🧗', tell: '단단한 돌을 왼손, 오른손 번갈아 톡톡! 흔들리면 안 돼요',
    open(s, p) { p.n = 26; p.got = 0; p.oops = 0; p.m = 0; p.side = -1; p.L = [-90, -10]; p.R = [90, 0]; p.slip = 0; p.sc = 0; p.old = []; this.deal(s, p); },
    deal(s, p) { const v = s.cfg.v, r = s.rng, n = v > 1.35 ? 3 : 2, ks = shuffle(r, ['good', 'loose', v > 1.35 && r() < .6 ? 'ice' : 'loose'].slice(0, n)), ys = shuffle(r, n > 2 ? [-196, -76, 44] : [-170, -30]); p.h = ks.map((k, i) => ({ k, x: p.side * (165 + r() * 150 + (n > 2 && i === 1 ? 20 : 0)), y: ys[i] + r() * 24 })); p.u = p.T = 3.75 - v * .8 + s.up.glove * .15; },
    fall(s, p, x, y, w) { p.oops++; p.slip = .75; p.m = Math.max(0, p.m - 1); no(s, x, y, w); },
    down(s, p, x, y) { if (p.slip > 0) return; const h = p.h.filter(h => dist(h.x, h.y, x, y) < 78).sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y))[0]; if (!h) { if (x * p.side < -100) s.ev.push({ k: 'plus', x, y, s: p.side < 0 ? '왼손 차례!' : '오른손 차례!' }); return; } if (h.k !== 'good') { h.off = 1; return this.fall(s, p, h.x, h.y, h.k === 'ice' ? '미끌! 얼음이에요' : '흔들! 그 돌은 안 돼요'); }
      p.got++; p.m++; const d = clamp(-20 - h.y, 20, 190); ok(s, h.x, h.y); p.sc = d; p.old = p.h.map(q => ({ ...q, y: q.y + d })); p[p.side < 0 ? 'L' : 'R'] = [h.x * .62, h.y + d]; const o = p[p.side < 0 ? 'R' : 'L']; o[1] = Math.min(90, o[1] + d * .6); p.high = (p.high || 0) + d; if (p.got >= p.n) return G.done(s, 1.06 - p.oops * .06 - slow(p.t, 38 - s.cfg.v * 3, 42)); p.side = -p.side; this.deal(s, p); },
    step(s, p, dt) { p.sc = Math.max(0, p.sc - dt * 900); if (p.slip > 0) { if ((p.slip -= dt) <= 0) this.deal(s, p); return; } if ((p.u -= dt) <= 0) this.fall(s, p, 0, 0, '팔이 아파요! 얼른!'); if (p.t > 58) G.done(s, p.got / p.n * .8); } },
  dog: { icon: '🐕', tell: '구조견을 데리고 다녀요. 꼬리가 세게 흔들리면 그 근처!',
    open(s, p) { p.x = 0; p.y = 60; p.dir = 1; p.n = 7; p.got = 0; p.st = 'seek'; p.near = 0; p.out = []; p.wind = 0; p.wn = 3; this.hide(s, p); },
    hide(s, p) { let x, y, q = 0; do { x = -480 + s.rng() * 960; y = -130 + s.rng() * 350; } while (q++ < 60 && (dist(x, y, p.x, p.y) < 330 || p.out.some(o => dist(o.x, o.y, x, y) < 170))); p.g = { x, y }; p.near = 0; p.st = 'seek'; },
    heat: p => clamp(1 - (dist(p.x, p.y, p.g.x, p.g.y) - 50) / 480, 0, 1),
    down(s, p, x, y) { if (p.st !== 'dig') return; s.hold = null; p.dig--; p.puff = .15; s.ev.push({ k: 'pop', n: 1 + p.dig % 3, x: p.g.x, y: p.g.y - 30 }); if (p.dig <= 0) { p.got++; p.out.push({ x: p.g.x, y: p.g.y }); p.st = 'hug'; p.w = .95; ok(s, p.g.x, p.g.y - 90, '찾았다!'); } },
    step(s, p, dt) { const v = s.cfg.v; p.puff = Math.max(0, (p.puff || 0) - dt); if (p.t > 62) return G.done(s, p.got / p.n * .78); if (p.st === 'hug') { if ((p.w -= dt) <= 0) { if (p.got >= p.n) return G.done(s, 1.06 - slow(p.t, 35 - v * 2.5, 32)); this.hide(s, p); } return; } if (p.st === 'dig') return;
      if (v > 1.5 && (p.wn -= dt) <= 0) { p.wind = p.wind ? 0 : s.rng() < .5 ? -1 : 1; p.wn = p.wind ? 1.3 : 2.4 + s.rng(); if (p.wind) s.ev.push({ k: 'whoosh' }); } p.run = false; if (s.hold) { const a = s.hold.x - p.x, b = s.hold.y - p.y, d = Math.hypot(a, b), m = Math.min(d, (400 + s.up.snack * 30) * dt); if (d > 4) { p.run = true; p.x += a / d * m; p.y += b / d * m; if (Math.abs(a) > 10) p.dir = Math.sign(a); } } p.x = clamp(p.x + p.wind * 110 * dt, -540, 540); p.y = clamp(p.y, -130, 262);
      if (dist(p.x, p.y, p.g.x, p.g.y) < 66 + s.up.snack * 5) { if ((p.near += dt) > .16) { p.st = 'dig'; p.dig = 5; s.hold = null; s.ev.push({ k: 'boom', x: p.g.x, y: p.g.y - 40, s: '멍멍! 여기예요!' }); } } else p.near = 0; } },
  heli: { icon: '🚁', tell: '바람에 밀리는 헬기를 사람 바로 위에 잡아 둬요!',
    open(s, p) { p.n = 8; p.got = 0; p.x = 0; p.vx = 0; p.q = 0; p.w = 0; p.d = 0; p.st = 'fly'; p.ph = s.rng() * 6; p.side = s.rng() < .5 ? -1 : 1; this.who(s, p); },
    who(s, p) { p.side = -p.side; p.g = { x: p.side * (130 + s.rng() * 320), y: 95 + s.rng() * 110 }; p.st = 'fly'; },
    wind: (s, p) => (Math.sin(p.t * .9 + p.ph) + .6 * Math.sin(p.t * 2.1 + p.ph * 2)) * (120 + s.cfg.v * 290), hook: p => p.x + Math.sin(p.q) * (70 + p.d),
    need: p => p.g.y - 40 - (HELIY + 105),
    step(s, p, dt) { const v = s.cfg.v; if (p.t > 62) return G.done(s, p.got / p.n * .78); const W = this.wind(s, p), a = (s.hold ? clamp((s.hold.x - p.x) / 110, -1, 1) * (1150 + s.up.rope * 60) : 0) + W; p.vx = (p.vx + a * dt) * Math.pow(.12, dt); p.x += p.vx * dt; if (Math.abs(p.x) > 520) { p.x = Math.sign(p.x) * 520; p.vx = 0; } p.w += (-11 * p.q - a * .0011) * dt; p.w *= Math.pow(.22, dt); p.q += p.w * dt; if (p.st === 'up') { p.d = Math.max(0, p.d - 420 * dt); if (p.d <= 0) { p.got++; ok(s, p.x, HELIY + 60, '구조 성공!'); if (p.got >= p.n) return G.done(s, 1.06 - slow(p.t, 31 - v * 3, 28)); this.who(s, p); } return; }
      const e = Math.abs(this.hook(p) - p.g.x), N = this.need(p); p.on = e < 74 - s.cfg.v * 11 + s.up.rope * 5; if (p.on) { p.d = Math.min(N, p.d + (270 - v * 20) * dt); if (p.d >= N && e < 62 - s.cfg.v * 9 + s.up.rope * 5) { p.st = 'up'; s.ev.push({ k: 'pop', n: 3, x: p.g.x, y: p.g.y }); } } else p.d = Math.max(0, p.d - 130 * dt); } },
  stretch: { icon: '🚑', tell: '바위를 피해 살살 옮겨요. 급하게 움직이면 기울어요!',
    open(s, p) { p.n = 20; p.i = 0; p.pt = 0; p.spill = 0; p.x = 0; p.a = 0; p.y = 0; p.cool = 0; p.rows = []; let x = 0, y = 520; const v = s.cfg.v; for (let i = 0; i < p.n; i++) { const m = 350 - v * 40; let q = 0, z; do z = clamp(x + (s.rng() < .5 ? -1 : 1) * (130 + s.rng() * (m - 130)), -330, 330); while ((Math.abs(z - x) < 110 || Math.abs(z) < 105) && q++ < 40); x = z; p.rows.push({ y, x, w: 212 - v * 27, leaf: v > 1.35 && i % 3 === 2 ? (s.rng() < .5 ? -1 : 1) : 0 }); y += 400; } p.V = 400 / (2.02 - v * .45); },
    move() {},
    step(s, p, dt) { const px = p.x, row = p.rows[p.i]; p.y += p.V * dt; p.cool = Math.max(0, p.cool - dt); let ux = 0; if (s.hold) ux = clamp(s.hold.x - p.x, -760 * dt, 760 * dt); p.x = clamp(p.x + ux, -420, 420); const vx = (p.x - px) / dt; p.slide = 0; for (const r of p.rows) if (r.leaf && Math.abs(r.y - 200 - p.y) < 90) p.slide = r.leaf; if (p.slide) p.x = clamp(p.x + p.slide * 170 * dt, -420, 420); p.a += (clamp(vx / 520, -1.5, 1.5) - p.a) * Math.min(1, dt * 7);
      if (Math.abs(p.a) > .98 && !p.cool) { p.cool = 1.3; p.spill++; no(s, p.x, BEDY - 60, '기우뚱! 살살!'); }
      if (row && p.y >= row.y) { const good = Math.abs(p.x - row.x) < row.w - 92; p.i++; if (good) { p.pt++; ok(s, p.x, BEDY - 40); } else { p.bump = .5; no(s, p.x, BEDY, '콩! 바위예요'); } } p.bump = Math.max(0, (p.bump || 0) - dt); if (p.i >= p.n) { if ((p.end = (p.end || 0) + dt) > .5) G.done(s, .04 + p.pt / p.n * 1.06 - p.spill * .05); } } },
  block: { icon: '🛡️', tell: '굴러오는 돌의 길을 보고 그물을 옮겨 막아요!',
    open(s, p) { p.n = 28; p.i = 0; p.pt = 0; p.x = 0; p.a = []; p.next = .5; p.at = 1; p.end = 0; p.hit = [0, 0, 0, 0]; },
    way: (c, u) => c.x0 + (c.x1 - c.x0) * u * u * (3 - 2 * u) + Math.sin(u * PI * 2) * c.amp, yy: u => -215 + (NETY + 215) * Math.pow(u, 1.25),
    move(s, p, x) { p.to = x; },
    step(s, p, dt) { const v = s.cfg.v; if (s.hold) p.x += clamp(s.hold.x - p.x, -1150 * dt, 1150 * dt); p.x = clamp(p.x, -460, 460); if (p.i < p.n && (p.next -= dt) <= 0) { const r = s.rng; let k, q = 0; do k = Math.floor(r() * 4); while (q++ < 9 && (k === p.at && r() < .7 || Math.abs(k - p.at) > 2)); p.at = k; const big = v > 1.5 && p.i % 5 === 3 && p.i < p.n - 1; p.a.push({ x0: -430 + r() * 860, x1: HIKER[k], k, amp: (r() - .5) * 170, u: 0, T: 3.1 - v * .6, big, r: r() * 6 }); p.i++; if (big) { p.i++; p.a[p.a.length - 1].k2 = k ? k - 1 : 1; } p.next = (1.32 - v * .3) * (big ? 1.75 : 1); }
      for (const c of p.a) { c.u += dt / c.T; if (c.big && c.u > .52) { c.big = 0; const x = this.way(c, c.u); c.off = { x, u: c.u }; p.a.push({ ...c, x1: HIKER[c.k2], k: c.k2, T: c.T * 1.75, off: { x, u: c.u }, s: 1 }); c.s = 1; s.ev.push({ k: 'pop', n: 2, x, y: this.yy(c.u) }); } const q = c.off; c.x = q ? q.x + (c.x1 - q.x) * Math.min(1, (c.u - q.u) / (1 - q.u)) : this.way(c, c.u); c.y = this.yy(Math.min(1, c.u)); if (c.u >= 1) { c.out = 1; if (Math.abs(p.x - c.x1) < 96 + s.up.rope * 6) { p.pt++; ok(s, c.x1, NETY - 20); p.boing = .2; } else { p.hit[c.k] = .8; no(s, c.x1, 120, '휴, 겨우 피했어요'); } } } p.a = p.a.filter(c => !c.out); p.boing = Math.max(0, (p.boing || 0) - dt); p.hit = p.hit.map(h => Math.max(0, h - dt)); if (p.i >= p.n && !p.a.length && (p.end += dt) > .4) G.done(s, .02 + p.pt / p.n * 1.05); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 산', moreTime: 250, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, HIKER, NETY, HELIY, BEDY, PI };
