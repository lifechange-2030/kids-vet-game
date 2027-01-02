// 자동차 정비사 게임의 규칙 (엔진 진단, 기름 갈기, 찌그러진 곳 펴기, 세차와 칠하기, 나사 조이기)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { wrench: [60, 120, 200], ear: [60, 120, 200], sponge: [60, 120] }, CHEER = '최고의 정비사!';
// care: 이 차에 맞는 놀이와 차례(진단 → 기름 → 펴기 → 세차와 칠 → 바퀴), main: 꼭 들어가야 하는 놀이, look: 차 주인, c: 차 색, b: 차 모양
const ROUNDS = {
  trip: { say: '여행 가기 전에 바퀴를 꽉 조여 주세요!', e: '🏕️', name: '여행 가는 차', look: 1, bg: '#cfeaff', c: '#4fa8ee', b: 'van', care: ['oil', 'bolt'], main: 'bolt' },
  taxi: { say: '어디선가 덜컹덜컹 소리가 나요!', e: '🚕', name: '택시', look: 3, bg: '#ffeeb0', c: '#ffc531', b: 'taxi', care: ['listen', 'bolt'], main: 'listen' },
  bus: { say: '버스 엔진 기름을 갈아 주세요!', e: '🚌', name: '마을버스', look: 0, bg: '#d6f4cf', c: '#58c98a', b: 'bus', care: ['listen', 'oil'], main: 'oil' },
  bump: { say: '문이 콩 찌그러졌어요. 펴 주세요!', e: '💥', name: '콩 부딪힌 차', look: 5, bg: '#ffd9e5', c: '#ff7eb0', b: 'car', care: ['dent', 'wash'], main: 'dent' },
  farm: { say: '진흙투성이 트럭을 번쩍이게 해 주세요!', e: '🥕', name: '농장 트럭', look: 4, bg: '#e6efb8', c: '#ff9340', b: 'truck', care: ['wash', 'bolt'], main: 'wash' },
  fire: { say: '소방차 바퀴를 단단히 조여 주세요!', e: '🚒', name: '소방차', look: 2, bg: '#ffd6cc', c: '#ef4b4b', b: 'fire', care: ['oil', 'bolt'], main: 'bolt' },
  ice: { say: '아이스크림 차에서 이상한 소리가 나요!', e: '🍦', name: '아이스크림 차', look: 2, bg: '#d3f5e6', c: '#8fe0c8', b: 'ice', care: ['listen', 'oil', 'wash'], main: 'listen' },
  old: { say: '할아버지의 낡은 차를 새 차처럼!', e: '🏁', name: '다시 태어난 차', look: 1, bg: '#e2d9fb', c: '#8f7be6', b: 'old', care: ['listen', 'oil', 'dent', 'wash', 'bolt'], main: 'dent' }
};
const DAYS = [
  { name: '정비소 여는 날', time: 105, need: 4, v: 1, list: [['trip', 'bolt'], ['bump', 'dent']], hint: '딸깍! 하면 손을 떼요' },
  { name: '덜컹덜컹 택시', time: 115, need: 4, v: 1.1, list: [['taxi', 'listen'], ['farm', 'wash']], hint: '덜컹이 커지는 쪽으로!' },
  { name: '새 기름 꼴깍', time: 135, need: 4, v: 1.2, list: [['bus', 'oil'], ['taxi', 'listen', 'bolt']], hint: '기름은 초록 금까지만!' },
  { name: '반짝반짝 세차', time: 135, need: 4, v: 1.3, list: [['bump', 'dent', 'wash'], ['trip', 'bolt']], hint: '칠할 때는 멈추지 말아요' },
  { name: '별 모양을 그려요', time: 185, need: 6, v: 1.42, list: [['fire', 'oil', 'bolt'], ['ice', 'listen'], ['bump', 'dent']], hint: '바로 옆 말고 건너편 너트!' },
  { name: '먼지 부는 날', time: 185, need: 6, v: 1.54, list: [['farm', 'wash', 'bolt'], ['bus', 'oil'], ['taxi', 'listen']], hint: '먼지가 앉기 전에 톡!' },
  { name: '꿀럭꿀럭 기름통', time: 180, need: 6, v: 1.7, list: [['ice', 'listen', 'oil'], ['bump', 'dent'], ['trip', 'bolt']], hint: '기름이 꿀럭꿀럭 나와요' },
  { name: '긴급 출동 준비', time: 180, need: 6, v: 1.82, list: [['fire', 'oil', 'bolt'], ['farm', 'wash'], ['bump', 'dent']], hint: '소방차부터 얼른!' },
  { name: '바쁜 주말', time: 185, need: 6, v: 1.95, list: [['ice', 'listen', 'wash'], ['bus', 'oil'], ['trip', 'bolt']], hint: '차가 줄을 섰어요' },
  { name: '낡은 차 살리기', time: 230, need: 7, v: 2.1, list: [['old', 'listen', 'dent', 'wash'], ['fire', 'oil', 'bolt'], ['taxi', 'listen']], hint: '새 차처럼 번쩍이게!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 차마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const HARD = 1.4; // 이 빠르기(5일째)부터 놀이마다 새 요소가 나온다
const WC = [-130, 25], NUT = [0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * Math.PI * .4; return [WC[0] + Math.cos(a) * 118, WC[1] + Math.sin(a) * 118]; }); // 바퀴 가운데와 너트 다섯
const TURN = 1.25, span = s => .62 - s.cfg.v * .16 + s.up.wrench * .03; // 너트를 돌리는 바퀴 수와 알맞은 힘의 너비
const PART = [[-480, -80], [-280, -80], [-80, -80], [120, -80], [-480, 130], [-280, 130], [-80, 130], [120, 130]]; // 엔진 부품 자리
const TY = 232, FLAT = .15; // 기름받이 높이, 매끈하다고 보는 정도
// 세차할 차의 진흙 자리와 칠할 자리(가운데 x, y, 가로 칸, 세로 칸). 한 칸은 38픽셀
const MUD = [[-330, 120], [-250, 60], [-205, 140], [-150, 70], [-90, 130], [-30, 60], [30, 130], [90, 70], [150, 140], [215, 75], [280, 130], [350, 95], [-120, -50], [0, -70], [110, -50]], PATCH = [[-245, 62, 5, 3], [0, 80, 4, 4], [245, 62, 5, 3]], CELL = 38;
const PLAYS = {
  listen: { icon: '🩺', tell: '청진기를 대고 움직여요. 가장 크게 덜컹대는 곳에서 손을 떼요!',
    open(s, p, v) { p.n = 7; p.i = 0; p.hit = 0; p.wrong = 0; p.x = 20; p.y = 30; p.beat = 0; this.engine(s, p); },
    engine(s, p) { p.at2 = shuffle(s.rng, [0, 1, 2, 3, 4, 5, 6, 7]); let f; do f = Math.floor(s.rng() * 8); while (f === p.f); p.f = f; p.wait = 0; p.gap = 0; p.heard = 0; p.tried = []; },
    life: s => 14.6 - s.cfg.v * 3.7 + s.up.ear * .7,
    on: (s, p) => s.cfg.v < HARD || p.wait % 1.5 < .95, // 5일째부터는 가끔만 덜컹거린다
    part: (x, y) => PART.findIndex(([a, b]) => Math.abs(a - x) < 96 && Math.abs(b - y) < 100),
    loud(s, p, i) { if (i < 0) return 0; const d = dist(...PART[i], ...PART[p.f]); return !this.on(s, p) ? .06 : d < 10 ? 1 : d < 215 ? .5 : d < 300 ? .34 : d < 420 ? .18 : .08; },
    down(s, p, x, y) { p.touch = 1; p.x = x; p.y = y; }, move(s, p, x, y) { if (p.gap > 0) return; p.x = clamp(x, -580, 220); p.y = clamp(y, -200, 250); },
    up(s, p) { if (p.gap > 0) return; const i = this.part(p.x, p.y); if (i < 0) return; if (p.held < .28) return s.ev.push({ k: 'plus', x: PART[i][0], y: PART[i][1] - 60, s: '조금 더 대고 들어요' }); if (i === p.f) { p.hit++; p.gap = 1; p.good = 1; ok(s, ...PART[i], '찾았다! 뚝딱!'); } else { p.wrong++; p.tried.push(i); no(s, ...PART[i], '여기는 멀쩡해요'); } },
    step(s, p, dt) { if (p.gap > 0) { if ((p.gap -= dt) <= 0) { p.good = 0; if (++p.i >= p.n) return G.done(s, .04 + p.hit / p.n * 1.02 - p.wrong * .09 - slow(p.t, 34, 65)); s.hold = null; this.engine(s, p); } return; }
      p.wait += dt; const i = s.hold ? this.part(p.x, p.y) : -1; p.held = i >= 0 && i === p.was ? p.held + dt : 0; p.was = i; p.loudness = this.loud(s, p, i); if (i >= 0 && (p.beat -= dt) <= 0) { const L = p.loudness; p.beat = .42 - L * .26; s.ev.push({ k: 'note', f: L > .9 ? 95 : 150 - L * 40, len: .09, vol: .03 + L * .13, type: L > .9 ? 'square' : 'triangle' }); }
      if (p.wait > this.life(s)) { p.gap = .9; no(s, ...PART[p.f], '여기였어요!'); } } },
  oil: { icon: '🛢️', tell: '쏟아지는 헌 기름을 통으로 받아요',
    open(s, p, v) { p.R = 3; p.r = 0; p.got = 0; this.car(s, p); }, car(s, p) { p.st = 'drain'; p.u = 0; p.T = 5.4; p.good = 0; p.x = p.x || 0; p.f = s.rng() * 6; p.lv = 0; p.rate = 0; p.line = .56 + s.rng() * .26; p.calm = 0; p.drop = []; },
    wide: s => .17 - s.cfg.v * .048 + s.up.sponge * .01, land(s, p) { const A = 105 + s.cfg.v * 55; return clamp(Math.sin(p.u * (1.2 + s.cfg.v * .22) + p.f) * A + Math.sin(p.u * (2 + s.cfg.v * .4) + p.f * 2) * A * .55, -400, 400); },
    down(s, p, x) { if (p.st === 'drain') p.x = clamp(x, -470, 470); }, move(s, p, x) { if (p.st === 'drain') p.x = clamp(x, -470, 470); },
    step(s, p, dt) { const v = s.cfg.v; if (p.t > 66) return G.done(s, p.got / p.R * .85); p.u += dt;
      if (p.st === 'drain') { const X = this.land(s, p), in2 = Math.abs(X - p.x) < 98 - v * 11; p.in2 = in2; if (in2) p.good += dt; if (Math.floor(p.u * 5) !== Math.floor((p.u - dt) * 5)) { s.ev.push({ k: 'bub', u: in2 ? p.u / p.T * .5 : .05 }); if (!in2) p.drop = [...p.drop, X].slice(-14); } if (p.u >= p.T) { p.q = clamp(p.good / p.T * 1.2, 0, 1); p.st = 'shut'; p.u = 0; s.hold = null; p.q > .75 ? ok(s, 0, 40, '마개 꽉! 잘 받았어요') : s.ev.push({ k: 'plus', x: 0, y: 40, s: '바닥에 흘렸어요' }); } return; }
      if (p.st === 'shut') { if (p.u > .95) { p.st = 'pour'; p.u = 0; s.hold = null; s.ev.push({ k: 'ask' }); } return; }
      if (p.st === 'pour') { const glug = v > 1.6 ? 1 + .8 * Math.sin(p.u * 5.5) : 1, to = s.hold ? (.2 + v * .085) * glug : 0; p.rate += (to - p.rate) * Math.min(1, dt * (s.hold ? 5 : 6.5)); p.lv += p.rate * dt; if (s.hold && Math.floor(p.u * 6) !== Math.floor((p.u - dt) * 6)) s.ev.push({ k: 'bub', u: p.lv }); const w = this.wide(s); p.calm = !s.hold && p.rate < .012 && p.lv >= p.line ? p.calm + dt : 0; const over = p.lv > p.line + w; if (over || p.calm > .25) { p.st = 'end'; p.u = 0; s.hold = null; p.got += p.q * .5 + (over ? .1 : .5); over ? no(s, 0, 0, '너무 많이 부었어요') : ok(s, 0, 0, '딱 알맞아요!'); } return; }
      if (p.u > 1) { if (++p.r >= p.R) return G.done(s, .03 + p.got / p.R * 1.02 - slow(p.t, 44, 70)); this.car(s, p); } } },
  dent: { icon: '🔨', tell: '들어간 곳을 뒤에서 통통! 매끈해지면 얼른 멈춰요',
    open(s, p, v) { p.R = 3; p.r = 0; p.oops = 0; this.door(s, p); },
    door(s, p) { const v = s.cfg.v, n = 3 + p.r + (v > 1.7 ? 1 : 0); p.a = []; p.gap = 0; p.last = 0; let q = 0; while (p.a.length < n && q++ < 900) { const x = -330 + s.rng() * 660, y = -165 + s.rng() * 370; if (p.a.every(a => dist(a.x, a.y, x, y) > 165 - q * .05)) { const up = v > HARD && p.a.length % 3 === 1; p.a.push({ x, y, h: up ? .45 + s.rng() * .35 : -(.42 + s.rng() * .62), t: 9, fix: 0, flat: 0 }); } } p.n = p.a.length; },
    down(s, p, x, y) { p.l = [x, y]; p.tap = { x, y, t: 0 }; if (p.gap > 0) return; const a = p.a.filter(a => dist(a.x, a.y, x, y) < 88).sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y))[0]; if (!a) { if (Math.abs(x) > 420 || y < -230 || y > 275) return; p.oops++; if (p.a.length < 11) p.a.push({ x, y, h: .36, t: 0, fix: 0, flat: 0 }); return no(s, x, y, '멀쩡한 곳이에요'); }
      if (a.h > FLAT && !a.fix) return; if (a.fix) { a.fix = 0; } a.h += (.19 + s.cfg.v * .035 + s.rng() * .05) * (1.1 - dist(a.x, a.y, x, y) / 88 * .45); a.t = 0; a.flat = 0; s.ev.push({ k: 'note', f: 300 + clamp(a.h + 1, 0, 2) * 260, len: .1, vol: .14, type: 'triangle' }); if (a.h > FLAT) { p.oops++; no(s, a.x, a.y, '앗, 튀어나왔어요'); } },
    move(s, p, x, y) { if (p.gap > 0 || !p.l) return; const d = dist(...p.l, x, y); p.l = [x, y]; if (d < 1) return; for (const a of p.a) if (a.h > .02 && !a.fix && dist(a.x, a.y, x, y) < 92) { a.h = Math.max(0, a.h - d / 1050 * (1 + s.up.sponge * .12)); a.t = .3; if (Math.floor(a.h * 9) !== Math.floor((a.h + d / 1050) * 9)) s.ev.push({ k: 'dab', x, y }); } },
    step(s, p, dt) { if (p.tap) p.tap.t += dt; if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, 1.05 - p.oops * .065 - slow(p.t, 30, 55)); s.hold = null; this.door(s, p); } return; } for (const a of p.a) { a.t += dt; if (!a.fix && Math.abs(a.h) < FLAT) { if ((a.flat += dt) > .5) { a.fix = 1; a.h = 0; ok(s, a.x, a.y, '매끈!'); } } else a.flat = 0; } if (p.a.every(a => a.fix)) { p.gap = 1.15; s.ev.push({ k: 'boom', x: 0, y: 0, s: '새 문처럼!' }); } if (p.t > 64) G.done(s, (p.r + p.a.filter(a => a.fix).length / p.a.length) / p.R * .8); } },
  wash: { icon: '🧽', tell: '거품을 문질러 진흙을 닦아요',
    open(s, p, v) { p.R = 2; p.r = 0; p.drip = 0; p.speck = 0; this.car(s, p); },
    car(s, p) { const v = s.cfg.v; p.st = 'mud'; p.gap = 0; p.mud = shuffle(s.rng, MUD).slice(0, 7 + Math.floor(v * 2)).map(([x, y]) => ({ x, y, h: 1, r: 34 + s.rng() * 16, a: s.rng() * 6 })); p.foam = []; p.cell = []; const P = shuffle(s.rng, PATCH).slice(0, v > 1.85 ? 3 : 2); P.forEach(([x, y, a, b], k) => { for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) p.cell.push({ x: x + (i - (a - 1) / 2) * CELL, y: y + (j - (b - 1) / 2) * CELL, k, u: 0 }); }); p.dust = []; p.nd = 2.2; p.dripAt = []; },
    left: p => p.st === 'mud' ? p.mud.reduce((a, m) => a + Math.max(0, m.h), 0) / p.mud.length : p.cell.filter(c => c.u < .55).length / p.cell.length,
    down(s, p, x, y) { p.l = [x, y]; const d = p.dust.find(d => dist(d.x, d.y, x, y) < 74); if (d) { p.dust = p.dust.filter(a => a !== d); s.hold = null; ok(s, x, y, '훅!'); } },
    move(s, p, x, y) { const d = p.l ? dist(...p.l, x, y) : 0; p.l = [x, y]; if (p.st !== 'mud' || p.gap > 0 || d < 1) return; for (const m of p.mud) if (m.h > 0 && dist(m.x, m.y, x, y) < 74 + s.up.sponge * 7) { m.h -= d / 340; if (m.h <= 0) { ok(s, m.x, m.y, ''); for (let i = 0; i < 3; i++) p.foam.push({ x: m.x + s.rng() * 70 - 35, y: m.y + s.rng() * 50 - 25, r: 10 + s.rng() * 14 }); } } if (Math.floor(x / 60) !== Math.floor((x - d) / 60)) s.ev.push({ k: 'dab', x, y }); },
    step(s, p, dt) { const v = s.cfg.v; if (p.t > 68) return G.done(s, (p.r + (p.st === 'mud' ? .5 * (1 - this.left(p)) : .5 + .5 * (1 - this.left(p)))) / p.R * .8);
      if (p.gap > 0) { if ((p.gap -= dt) > 0) return; p.gap = 0; s.hold = null; if (p.st === 'mud') { p.st = 'paint'; p.foam = []; s.ev.push({ k: 'ask' }); return; } if (++p.r >= p.R) return G.done(s, 1.07 - p.drip * .07 - p.speck * .05 - slow(p.t, 40, 65)); return this.car(s, p); }
      if (p.st === 'mud') { if (p.mud.every(m => m.h <= 0)) { p.gap = .9; s.ev.push({ k: 'whoosh' }); s.ev.push({ k: 'plus', x: 0, y: -60, s: '촤아! 깨끗해요' }); } return; }
      if (s.hold) { const { x, y } = s.hold; let near = 0; for (const c of p.cell) { const d = dist(c.x, c.y, x, y); if (d > 70) continue; near = 1; const o = c.u; c.u += dt * (2.1 + v * .3) * (1 - d / 95); if (o < 2 && c.u >= 2) { c.u = 2.01; if (!p.dripAt.some(q => dist(q.x, q.y, c.x, c.y) < 90)) { p.dripAt.push({ x: c.x, y: c.y, t: 0 }); p.drip++; no(s, c.x, c.y, '주르륵! 흘렀어요'); } } } if (Math.floor(p.t * 9) !== Math.floor((p.t - dt) * 9)) s.ev.push({ k: 'dab', x, y: y + (near ? 0 : 20) }); }
      for (const d of p.dripAt) d.t += dt; if (v > HARD) { if ((p.nd -= dt) <= 0) { p.nd = 3.4 - v * .5; const c = pick(s.rng, p.cell); p.dust.push({ x: c.x - 60, y: -215, to: c.y, f: s.rng() * 6, t: 0 }); } for (const d of p.dust) { d.t += dt; d.y += (62 + v * 20) * dt; d.x += Math.cos(d.t * 2 + d.f) * 60 * dt; if (d.y > d.to) { d.out = 1; p.speck++; no(s, d.x, d.y, '먼지가 앉았어요'); } } p.dust = p.dust.filter(d => !d.out); }
      if (this.left(p) < .03) { p.gap = 1.3; p.dust = []; s.ev.push({ k: 'boom', x: 0, y: 0, s: '번쩍번쩍!' }); } } },
  bolt: { icon: '🔧', tell: '너트를 잡고 시계 방향으로 빙글! 딸깍하면 손을 떼요',
    open(s, p) { p.R = 2; p.r = 0; p.sum = 0; p.wrong = 0; this.wheel(s, p); }, wheel(s, p) { p.w = [0, 0, 0, 0, 0]; p.q = [0, 0, 0, 0, 0]; p.last = -1; p.cur = -1; p.g = -1; p.gap = 0; p.in = .5; p.path = []; },
    can: (p, i) => !p.q[i] && (p.last < 0 || Math.abs(p.last - i) === 2 || Math.abs(p.last - i) === 3), next(p) { return p.cur >= 0 && !p.q[p.cur] ? p.cur : [0, 1, 2, 3, 4].findIndex(i => this.can(p, i)); },
    down(s, p, x, y) { p.g = -1; if (p.gap > 0) return; const i = NUT.map(([a, b], i) => [dist(a, b, x, y), i]).filter(([d, i]) => d < 76 && !p.q[i]).sort((a, b) => a[0] - b[0]).map(a => a[1])[0]; if (i === undefined) return; if (p.cur >= 0 && !p.q[p.cur] && i !== p.cur) { s.hold = null; return s.ev.push({ k: 'plus', x, y, s: '조이던 너트부터!' }); } if (!this.can(p, i)) { p.wrong++; s.hold = null; return no(s, x, y, '바로 옆 말고 건너편!'); } p.g = p.cur = i; p.a = null; s.ev.push({ k: 'grab' }); },
    move(s, p, x, y) { const i = p.g; if (i < 0 || i === undefined || p.gap > 0) return; const [a, b] = NUT[i], r = dist(a, b, x, y); if (r < 34) { p.a = null; return; } const A = Math.atan2(y - b, x - a); if (p.a !== null) { let d = A - p.a; d = Math.atan2(Math.sin(d), Math.cos(d)); if (d > 0) { const o = p.w[i]; p.w[i] += d / Math.PI / 2; if (Math.floor(o * 7) !== Math.floor(p.w[i] * 7)) s.ev.push({ k: 'tick', up: p.w[i] > TURN }); if (o < TURN && p.w[i] >= TURN) s.ev.push({ k: 'plus', x: a, y: b - 50, s: '딸깍!' }); } } p.a = A; if (p.w[i] > TURN + span(s)) this.end(s, p, i, .25); },
    up(s, p) { const i = p.g; p.g = -1; if (i >= 0 && !p.q[i] && p.w[i] >= TURN) this.end(s, p, i, 1); },
    end(s, p, i, q) { p.q[i] = q; p.sum += q; p.last = i; p.path.push(i); p.g = -1; s.hold = null; q === 1 ? ok(s, ...NUT[i], '딱 좋아요!') : no(s, ...NUT[i], '끽! 너무 꽉 조였어요'); if (p.q.every(Boolean)) { p.gap = 1.2; s.ev.push({ k: 'boom', x: WC[0], y: WC[1], s: '바퀴 튼튼!' }); } },
    step(s, p, dt) { p.in = Math.max(0, p.in - dt); if (p.gap > 0 && (p.gap -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, .05 + p.sum / 10 - p.wrong * .06 - slow(p.t, 38, 60)); s.hold = null; this.wheel(s, p); } if (p.t > 62) G.done(s, p.sum / 10 * .85); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 정비소', moreTime: 225, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, HARD, WC, NUT, TURN, span, PART, TY, FLAT, CELL };
