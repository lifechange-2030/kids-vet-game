// 탐정 게임의 규칙 (발자국 쫓기, 변장 찾기, 몰래 따라가기, 지문 맞추기, 단서 모으기)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { lens: [60, 120, 200], shoes: [60, 120, 200], note: [60, 120] }, CHEER = '명탐정!';
// care: 이 부탁에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람
const ROUNDS = {
  bread: { say: '구워 둔 빵이 없어졌어요!', e: '🥐', name: '없어진 빵', look: 2, bg: '#ffe7bd', care: ['track', 'crowd'], main: 'track' }, cup: { say: '우승컵에 누구 지문이 묻었을까요?', e: '🏆', name: '우승컵 지문', look: 4, bg: '#fff3b8', care: ['room', 'print'], main: 'print' },
  cat: { say: '우리 고양이가 자꾸 사라져요!', e: '🐈', name: '사라진 고양이', look: 0, bg: '#ffd9c9', care: ['track', 'tail'], main: 'tail' }, brella: { say: '누가 제 우산을 바꿔 갔어요!', e: '☂️', name: '바뀐 우산', look: 5, bg: '#d9e3ff', care: ['room', 'crowd'], main: 'crowd' },
  key: { say: '보물 상자 열쇠를 잃어버렸어요', e: '🔑', name: '잃어버린 열쇠', look: 1, bg: '#ffeaa8', care: ['track', 'room'], main: 'room' }, hat: { say: '변장 놀이 술래를 도와주세요!', e: '🎩', name: '변장 놀이', look: 3, bg: '#e2dbff', care: ['print', 'crowd'], main: 'crowd' },
  fish: { say: '고양이가 밤마다 어디로 갈까요?', e: '🐟', name: '고양이의 비밀', look: 1, bg: '#cdebf5', care: ['tail', 'room'], main: 'tail' }, cake: { say: '케이크를 누가 콕 찍어 먹었을까요?', e: '🎂', name: '케이크 사건', look: 5, bg: '#ffd6e6', care: ['track', 'print', 'crowd'], main: 'print' }
};
const DAYS = [
  { name: '첫 사건', time: 95, need: 4, v: 1, list: [['bread', 'track'], ['brella', 'crowd']], hint: '같은 발자국만 따라가요!' },
  { name: '사라진 고양이', time: 100, need: 4, v: 1.1, list: [['cat', 'tail'], ['key', 'room']], hint: '돌아보면 쏙 숨어요' },
  { name: '우승컵 지문', time: 130, need: 4, v: 1.2, list: [['cup', 'room', 'print'], ['bread', 'track']], hint: '지문은 사람마다 달라요' },
  { name: '변장 놀이', time: 130, need: 4, v: 1.3, list: [['hat', 'print', 'crowd'], ['fish', 'tail']], hint: '변장해도 점은 그대로!' },
  { name: '비 오는 밤', time: 180, need: 6, v: 1.42, list: [['cat', 'track', 'tail'], ['cup', 'print'], ['key', 'room']], hint: '발자국이 금방 지워져요' },
  { name: '두 겹 지문', time: 185, need: 6, v: 1.55, list: [['cake', 'print', 'crowd'], ['bread', 'track'], ['fish', 'tail']], hint: '지문 고리가 두 개예요' },
  { name: '고양이의 비밀', time: 185, need: 6, v: 1.68, list: [['fish', 'tail', 'room'], ['hat', 'crowd'], ['cup', 'print']], hint: '딴짓하는 척도 해요' },
  { name: '깜깜한 창고', time: 190, need: 6, v: 1.8, list: [['key', 'track', 'room'], ['brella', 'crowd'], ['cat', 'tail']], hint: '고양이가 불을 꺼요' },
  { name: '바쁜 주말', time: 205, need: 6, v: 1.9, list: [['cake', 'track', 'print'], ['brella', 'room', 'crowd'], ['cat', 'tail']], hint: '모두 빨라졌어요' },
  { name: '명탐정의 날', time: 240, need: 7, v: 2.1, list: [['cake', 'track', 'print', 'crowd'], ['fish', 'tail', 'room'], ['bread', 'track']], hint: '모든 사건을 풀어요!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const FAN = [[-370, 95], [-225, -75], [0, -130], [225, -75], [370, 95]], ME = [0, 150], ROW = [-45, 190], CARD = [[40, -85], [340, -85], [40, 170], [340, 170]], DISC = [0, 45], RINGS = [[162], [106, 186]], BAG = [455, 205], TREAT = ['🔑', '✉️', '🎀', '🧤', '🎫', '🧩', '📎', '💌'], JUNK = ['📦', '🧸', '🌵', '🏀', '🎸', '👒', '📚'];
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const PLAYS = {
  track: { icon: '👣', tell: '위의 그림과 같은 발자국만 톡톡! 비에 지워지기 전에요',
    open(s, p) { p.n = 20; p.i = 0; p.hit = 0; p.wrong = 0; p.old = []; p.kind = -1; p.mv = 1; this.nx(s, p); },
    life: s => 4.1 - s.cfg.v * 1.02 + s.up.shoes * .1,
    nx(s, p) { const v = s.cfg.v, c = v < 1.38 ? 3 : v < 1.75 ? 4 : 5; if (p.i % 6 === 0) { let k; do k = Math.floor(s.rng() * 6); while (k === p.kind); p.kind = k; p.swap = p.t; if (p.i) s.ev.push({ k: 'ask' }); } const at = shuffle(s.rng, [0, 1, 2, 3, 4]).slice(0, c), ks = shuffle(s.rng, [0, 1, 2, 3, 4, 5].filter(k => k !== p.kind)); p.a = at.map((f, i) => ({ f, k: i ? ks[i] : p.kind, r: Math.atan2(FAN[f][1] - ME[1], FAN[f][0]) + Math.PI / 2 })); p.u = -(p.i % 6 ? 0 : .45); },
    hop(s, p, f) { const [x, y] = FAN[f]; p.old = p.old.map(o => ({ ...o, x: o.x - x, y: o.y - y + ME[1] })).filter(o => Math.abs(o.x) < 700 && Math.abs(o.y) < 500); p.old.push({ x: -x, y: ME[1] * 2 - y, k: p.kind, r: Math.atan2(y - ME[1], x) + Math.PI / 2 }); p.from = [x, y - ME[1]]; p.mv = 0; if (++p.i >= p.n) { p.a = []; p.end = p.t; s.ev.push({ k: 'boom', x: 0, y: -40, s: '찾았다!' }); } else this.nx(s, p); },
    down(s, p, x, y) { if (p.end || p.mv < .6) return; const c = p.a.filter(a => !a.off && dist(x, y, ...FAN[a.f]) < 108).sort((a, b) => dist(x, y, ...FAN[a.f]) - dist(x, y, ...FAN[b.f]))[0]; if (!c) return; if (c.k !== p.kind) { c.off = 1; p.wrong++; no(s, ...FAN[c.f], '다른 발자국이에요'); return; } p.hit++; ok(s, ...FAN[c.f]); this.hop(s, p, c.f); },
    step(s, p, dt) { p.mv = Math.min(1, p.mv + dt * 5); if (p.end) { if (p.t - p.end > .9) G.done(s, .05 + p.hit / p.n * 1.02 - p.wrong * .035); return; } if ((p.u += dt) > this.life(s)) { no(s, 0, 0, '비에 지워졌어요'); this.hop(s, p, p.a[0].f); } } },
  crowd: { icon: '🕶️', tell: '사진과 같은 사람을 톡! 동그라미 친 곳을 봐요',
    open(s, p) { p.n = 9; p.i = 0; p.hit = 0; p.wrong = 0; p.w = []; p.sw = 3; const k = s.cfg.v < 1.5 ? 7 : 8; for (let i = 0; i < k; i++) this.add(s, p, i % 2, -330 + Math.floor(i / 2) * 265 + (i % 2) * 90); this.nx(s, p); },
    look(s) { const v = s.cfg.v, q = v < 1.15 ? .15 : .25 + (v - 1) * .5; return { cap: s.rng() < q, sun: s.rng() < q, mus: s.rng() < q }; },
    add(s, p, row, x) { let f; do f = { dot: Math.floor(s.rng() * 4), sock: Math.floor(s.rng() * 4), ear: Math.floor(s.rng() * 3) }; while (p.w.some(w => w.dot === f.dot && w.sock === f.sock && w.ear === f.ear)); p.w.push({ ...f, row, x, c: Math.floor(s.rng() * 6), m: s.rng() * 6, ...this.look(s), off: 0 }); },
    // 줄 맨 뒤에 이어 서서 서로 겹치지 않는다
    back: (p, row) => p.w.reduce((m, w) => w.row !== row || w.off ? m : row ? Math.max(m, w.x + 180) : Math.min(m, w.x - 180), row ? 690 : -425),
    // 사진 속 사람을 가려낼 수 있는 가장 적은 특징을 고른다. 어려운 날은 적어도 두 가지
    nx(s, p) { const v = s.cfg.v, L = p.w.filter(w => !w.off && (w.row ? w.x > 0 && w.x < 590 : w.x > -270 && w.x < 340)), ways = [['sock'], ['dot'], ['ear'], ['dot', 'sock'], ['ear', 'sock'], ['ear', 'dot'], ['dot', 'ear', 'sock']].filter(q => v < 1.25 || q.length > 1), w = pick(s.rng, L.length ? L : p.w.filter(w => !w.off)); p.who = w; p.mark = ways.filter(q => !p.w.some(o => o !== w && !o.off && q.every(k => o[k] === w[k]))).reduce((a, q) => !a.length || q.length < a[0].length ? [q] : q.length === a[0].length ? [...a, q] : a, []); p.mark = pick(s.rng, p.mark); p.u = 0; },
    life: s => 10.8 - s.cfg.v * 2.9 + s.up.lens * .2, X: w => clamp(w.x, -700, 700),
    down(s, p, x, y) { if (x < -320 || p.i >= p.n) return; const w = p.w.filter(w => !w.off && Math.abs(w.x - x) < 78 && y > ROW[w.row] - 125 && y < ROW[w.row] + 125).sort((a, b) => dist(a.x, ROW[a.row], x, y) - dist(b.x, ROW[b.row], x, y))[0]; if (!w) return; if (w !== p.who) { p.wrong++; w.shy = p.t; no(s, w.x, ROW[w.row] - 60, '아니에요!'); return; } w.off = .01; p.hit++; ok(s, w.x, ROW[w.row] - 60, '찾았다!'); this.turn(s, p); },
    turn(s, p) { if (++p.i >= p.n) { p.end = p.t; return; } const w = p.who; this.add(s, p, w.row, this.back(p, w.row)); this.nx(s, p); },
    step(s, p, dt) { const v = s.cfg.v; if (p.end) { if (p.t - p.end > .6) G.done(s, .05 + p.hit / p.n - p.wrong * .05); return; } for (const w of p.w) { if (w.off) { w.off += dt; continue; } w.x += (w.row ? -1 : 1) * (42 + v * 34) * dt; if (w.row ? w.x < -430 : w.x > 695) w.x = this.back(p, w.row); } p.w = p.w.filter(w => w.off < .7); if (v > 1.5 && (p.sw -= dt) <= 0) { p.sw = 1.6; const w = pick(s.rng, p.w.filter(w => !w.off)); Object.assign(w, this.look(s)); w.puff = p.t; } if ((p.u += dt) > this.life(s)) { no(s, 100, -60, '놓쳤어요!'); p.who.off = .01; this.turn(s, p); } } },
  tail: { icon: '🐈', tell: '손가락으로 좌우로! 초록 자리에서 고양이를 따라가요',
    open(s, p) { p.x = -150; p.cx = 180; p.T = 27; p.good = 0; p.n = 0; p.oops = 0; p.st = 'walk'; p.u = 3; p.go = 180; p.gt = 2; p.sp = [-420, -110, 200, 510, 820].map((x, i) => ({ x, k: i % 4 })); p.dir = 1; p.w = 0; },
    near: 165, far: s => 372 - s.cfg.v * 28 + s.up.shoes * 8, hid: p => p.sp.some(q => Math.abs(q.x - p.x) < 56),
    step(s, p, dt) { const v = s.cfg.v, W = p.st === 'walk' ? 125 + v * 38 : 0; if (s.hold) { const d = s.hold.x - p.x; p.dir = Math.abs(d) > 6 ? Math.sign(d) : p.dir; p.x = clamp(p.x + clamp(d, -560 * dt, 560 * dt), -560, 520); } else p.x = Math.max(-560, p.x - W * dt); p.w += W * dt;
      for (const q of p.sp) q.x -= W * dt; if (p.sp[0].x < -720) { p.sp.shift(); p.sp.push({ x: p.sp[p.sp.length - 1].x + 285 + s.rng() * 60, k: Math.floor(s.rng() * 4) }); }
      if (p.st === 'walk') { if ((p.gt -= dt) <= 0) { p.gt = 2.3 - v * .35; p.go = 20 + s.rng() * 400; } const d = p.go - p.cx; p.cx += clamp(d, -(60 + v * 75) * dt, (60 + v * 75) * dt); const g0 = p.cx - p.x; p.ok = g0 > this.near && g0 < this.far(s); p.n += dt; if (p.ok) { p.good += dt; if (Math.floor(p.good / 2) !== Math.floor((p.good - dt) / 2)) ok(s, p.x, 20, '살금살금'); } }
      if ((p.u -= dt) <= 0) { if (p.st === 'walk') { p.st = 'warn'; p.fake = v > 1.6 && s.rng() < .3; p.u = 1.75 - v * .47 + s.up.shoes * .05; s.ev.push({ k: 'ask' }); } else if (p.st === 'warn') { if (p.fake) { p.st = 'walk'; p.u = .9 + s.rng(); } else { p.st = 'look'; p.u = 1; p.hit = 0; } } else { p.st = 'walk'; p.u = 3.3 - v * .6 + s.rng() * 1.3; if (!p.hit) ok(s, p.x, 20, '안 들켰다!'); } }
      if (p.st === 'look' && !p.hit && !this.hid(p)) { p.hit = 1; p.oops++; no(s, p.cx, 20, '야옹? 들켰어요!'); } if (p.t >= p.T) G.done(s, .1 + p.good / p.n - p.oops * .12); } },
  print: { icon: '🔍', tell: '같은 지문을 찾아요',
    open(s, p) { p.n = 10; p.i = 0; p.pt = 0; p.gap = 0; this.nx(s, p); },
    life: (s, p) => (p.mode === 'turn' ? 11.2 - s.cfg.v * 3 : 8 - s.cfg.v * 2.5) + s.up.lens * .2, tol: s => .21 + s.up.note * .02,
    nx(s, p) { const v = s.cfg.v; p.u = 0; p.grab = -1; p.mode = p.i % 2 ? 'pick' : 'turn'; const A = shuffle(s.rng, [0, 1, 2, 3, 4, 5, 6, 7]); if (p.mode === 'pick') { const twin = A.indexOf(4) < A.indexOf(3) ? 3 : 4; p.opt = A.filter(k => k !== twin).slice(0, 4).map(k => ({ k, off: 0 })); p.ans = Math.floor(s.rng() * 4); p.cut = s.rng() * 6; } else { p.fp = pick(s.rng, [0, 1, 2, 6]); p.ang = Array.from({ length: v > 1.38 ? 2 : 1 }, () => (s.rng() < .5 ? -1 : 1) * (.9 + s.rng() * 1.7)); } },
    down(s, p, x, y) { if (p.gap > 0) return; if (p.mode === 'pick') { const i = CARD.findIndex(c => dist(x, y, ...c) < 122); if (i < 0 || p.opt[i].off) return; if (i === p.ans) { p.pt++; ok(s, ...CARD[i], '딱 맞아요!'); p.win = 1; p.gap = .55; } else { p.opt[i].off = 1; p.pt -= .35; no(s, ...CARD[i], '조금 달라요'); } return; } const r = dist(x, y, ...DISC); p.grab = r > 290 ? -1 : p.ang.length > 1 && r > RINGS[1][0] ? 1 : 0; p.la = Math.atan2(y - DISC[1], x - DISC[0]); },
    move(s, p, x, y) { if (p.mode !== 'turn' || p.gap > 0 || !(p.grab >= 0) || dist(x, y, ...DISC) < 26) return; const a = Math.atan2(y - DISC[1], x - DISC[0]); if (p.la === undefined) { p.la = a; return; } p.ang[p.grab] = wrapA(p.ang[p.grab] + wrapA(a - p.la)); p.la = a; },
    up(s, p) { if (p.mode !== 'turn' || p.gap > 0 || p.grab < 0) return; const i = p.grab; p.grab = -1; if (Math.abs(p.ang[i]) < this.tol(s)) { p.ang[i] = 0; if (p.ang.every(a => !a)) { p.pt++; ok(s, ...DISC, '딱 맞아요!'); p.win = 1; p.gap = .6; } else s.ev.push({ k: 'plus', x: DISC[0], y: DISC[1], s: '딸깍!' }); } },
    step(s, p, dt) { if (p.gap > 0) { if ((p.gap -= dt) <= 0) { p.win = 0; if (++p.i >= p.n) return G.done(s, .05 + Math.max(0, p.pt) / p.n * 1.02); this.nx(s, p); } return; } if ((p.u += dt) > this.life(s, p)) { no(s, 0, 0, '시간이 다 됐어요'); p.grab = -1; p.gap = .55; } } },
  room: { icon: '🧩', tell: '돋보기로 반짝이는 단서를 찾아 가방에 쏙!',
    open(s, p, v) { p.n = 9; p.got = 0; p.made = 0; p.oops = 0; p.x = 0; p.y = 40; p.c = null; p.fo = 0; p.a = []; p.j = []; p.cat = { x: 250, y: -120, tx: 250, ty: -120, w: 2 }; p.lit = 1; p.lu = 4.2 - v; p.inv = 0; for (const e of shuffle(s.rng, JUNK).slice(0, 6)) p.j.push({ e, ...this.spot(s, p, 125) }); for (let i = 0; i < 4; i++) this.put(s, p); },
    spot(s, p, D) { let x, y, q = 0; do { x = -500 + s.rng() * 1000; y = -165 + s.rng() * 410; } while (q++ < 99 && (dist(x, y, ...BAG) < 210 || [...p.a, ...p.j].some(a => dist(a.x, a.y, x, y) < D) || dist(x, y, p.x, p.y) < 150)); return { x, y }; },
    put(s, p) { if (p.made >= p.n) return; p.a.push({ e: TREAT[p.made % TREAT.length], ...this.spot(s, p, 105), m: s.rng() * 2 }); p.made++; },
    step(s, p, dt) { const v = s.cfg.v, h = s.hold; p.inv = Math.max(0, p.inv - dt); if (h) { const A = h.x - p.x, B = h.y - 55 - p.y, d = Math.hypot(A, B), m = Math.min(d, 760 * dt); if (d > 1) { p.x += A / d * m; p.y += B / d * m; } p.x = clamp(p.x, -560, 560); p.y = clamp(p.y, -225, 275); }
      if ((p.lu -= dt) <= 0) { p.lit = p.lit ? 0 : 1; p.lu = p.lit ? 2.6 - v * .7 : 3.4 + v * 1.5; s.ev.push({ k: p.lit ? 'grab' : 'whoosh' }); if (!p.lit) s.ev.push({ k: 'plus', x: p.cat.x, y: p.cat.y - 50, s: '야옹~ 딸깍!' }); }
      const c = p.cat; if ((c.w -= dt) <= 0) { c.w = 3.4 - v * .7 + s.rng(); c.tx = -430 + s.rng() * 800; c.ty = -130 + s.rng() * 330; } const cd = dist(c.x, c.y, c.tx, c.ty); if (cd > 4) { const m = Math.min(cd, (50 + v * 85) * dt); c.x += (c.tx - c.x) / cd * m; c.y += (c.ty - c.y) / cd * m; }
      if (!p.c) { const a = h && p.a.find(a => dist(a.x, a.y, p.x, p.y) < 62 + s.up.lens * 4); if (a) { p.fo += dt; if (p.fo > .34) { p.fo = 0; p.c = a; p.a = p.a.filter(b => b !== a); s.ev.push({ k: 'pat', n: 2, x: a.x, y: a.y }); s.ev.push({ k: 'plus', x: a.x, y: a.y - 70, s: '가방으로!' }); } } else p.fo = 0; }
      else if (dist(p.x, p.y, ...BAG) < 125) { p.c = null; p.got++; ok(s, BAG[0] - 30, BAG[1] - 60, '쏙!'); this.put(s, p); } else if (!p.inv && dist(p.x, p.y, c.x, c.y) < 88) { p.inv = 1.6; p.oops++; p.a.push({ e: p.c.e, ...this.spot(s, p, 105), m: 0 }); p.c = null; c.w = 0; no(s, p.x, p.y, '야옹! 고양이가 툭!'); }
      if (p.got >= p.n) G.done(s, 1.06 - p.oops * .08 - slow(p.t, 34 - s.cfg.v * 5.5, 32)); else if (p.t > 54) G.done(s, p.got / p.n * .8); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 사건', moreTime: 240, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, FAN, ME, ROW, CARD, DISC, RINGS, BAG, wrapA };
