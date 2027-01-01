// 크레인 기사 게임의 규칙 (짐 옮기기, 컨테이너 쌓기, 기둥 맞추기, 자석 고철, 헌 건물 철거)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { rope: [60, 120, 200], magnet: [60, 120, 200], cab: [60, 120] }, CHEER = '크레인 달인!';
// care: 이 부탁에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람
const ROUNDS = {
  house: { say: '새집 지을 기둥을 세워 주세요!', e: '🏠', name: '새집', look: 0, bg: '#ffe6bd', care: ['carry', 'pole'], main: 'pole' }, ship: { say: '커다란 배가 들어왔어요!', e: '🚢', name: '화물선', look: 4, bg: '#c9e8f7', care: ['stack', 'carry'], main: 'stack' },
  scrap: { say: '고철에서 쇠만 골라 주세요', e: '🧲', name: '고철 마당', look: 5, bg: '#e2e2ec', care: ['wreck', 'magnet'], main: 'magnet' }, old: { say: '낡은 건물을 안전하게 허물어 주세요', e: '🏚️', name: '낡은 건물', look: 1, bg: '#f2dcc7', care: ['wreck', 'magnet'], main: 'wreck' },
  bridge: { say: '다리 놓을 짐을 옮겨 주세요', e: '🌉', name: '다리 공사', look: 2, bg: '#d5dcf8', care: ['carry', 'pole'], main: 'carry' }, toys: { say: '장난감 실은 컨테이너가 왔어요!', e: '🧸', name: '장난감 배', look: 0, bg: '#ffdbe4', care: ['stack', 'carry'], main: 'stack' },
  park: { say: '헌 창고를 허물고 놀이터를 지어요', e: '🎠', name: '놀이터', look: 1, bg: '#dbf3cb', care: ['wreck', 'pole'], main: 'wreck' }, tower: { say: '가장 높은 탑을 세워 주세요!', e: '🗼', name: '높은 탑', look: 4, bg: '#ffd3c4', care: ['stack', 'carry', 'pole'], main: 'carry' }
};
const DAYS = [
  { name: '첫 공사장', time: 100, need: 4, v: 1, list: [['bridge', 'carry'], ['ship', 'stack']], hint: '살살 움직이면 덜 흔들려요' },
  { name: '낡은 건물', time: 105, need: 4, v: 1.1, list: [['old', 'wreck'], ['house', 'pole']], hint: '노란 표시만 무너뜨려요' },
  { name: '고철 마당', time: 140, need: 4, v: 1.2, list: [['scrap', 'magnet'], ['bridge', 'carry', 'pole']], hint: '쇠만 자석에 찰싹!' },
  { name: '장난감 배', time: 135, need: 4, v: 1.3, list: [['toys', 'stack', 'carry'], ['park', 'wreck']], hint: '같은 색끼리 쌓아요' },
  { name: '바람 부는 날', time: 180, need: 6, v: 1.42, list: [['house', 'carry', 'pole'], ['ship', 'stack'], ['scrap', 'magnet']], hint: '바람이 불면 잠깐 기다려요' },
  { name: '두꺼운 벽', time: 180, need: 6, v: 1.55, list: [['old', 'wreck', 'magnet'], ['bridge', 'carry'], ['toys', 'stack']], hint: '배의 양쪽을 고르게!' },
  { name: '다리 공사', time: 180, need: 6, v: 1.68, list: [['park', 'wreck', 'pole'], ['bridge', 'carry'], ['scrap', 'magnet']], hint: '자석을 오래 켜면 뜨거워요' },
  { name: '커다란 배', time: 185, need: 6, v: 1.8, list: [['ship', 'stack', 'carry'], ['house', 'pole'], ['old', 'wreck']], hint: '배가 기울지 않게 조심!' },
  { name: '바쁜 주말', time: 210, need: 7, v: 1.9, list: [['scrap', 'wreck', 'magnet'], ['toys', 'stack', 'carry'], ['house', 'pole']], hint: '모두 빨라졌어요' },
  { name: '가장 높은 탑', time: 250, need: 8, v: 2, list: [['tower', 'stack', 'carry', 'pole'], ['park', 'wreck'], ['scrap', 'wreck', 'magnet']], hint: '하늘 끝까지 영차영차!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const BEAMY = -170, ROPE = 230, FLOOR = 235, SHIPX = [-515, -400, -285, -170], LANE = [50, 185, 320, 455], DECK = 120, BOXH = 58;
const BIN = [-470, 130], BELTS = [60, 215], BELTEND = -330, IRON = ['🔩', '🔧', '⚙️', '🔨', '⛓️'], ELSE = ['🧸', '🦆', '🧦', '캔', '🥤'];
const PIV = [-60, -205], WALL = 150, BALLR = 42, ROWY = [-15, 90, 195], ropeFor = i => Math.hypot(WALL - BALLR - PIV[0], ROWY[i] - PIV[1]), hitAng = L => Math.asin((WALL - BALLR - PIV[0]) / L);
const turn = (a, b) => { let d = (a - b) % Math.PI; if (d > Math.PI / 2) d -= Math.PI; if (d < -Math.PI / 2) d += Math.PI; return d; }; // 두 기둥 각도의 차이. 반 바퀴 돌면 같은 모양이다
const PLAYS = {
  carry: { icon: '🏗️', tell: '꾹 눌러 짐을 옮겨요. 흔들림이 멎으면 노란 자리에서 손을 떼요!',
    open(s, p, v) { p.n = 6; p.i = 0; p.pt = 0; p.side = s.rng() < .5 ? -1 : 1; p.wind = 0; p.wt = 0; p.warn = 0; p.next = 3.2; p.oops = 0; this.load(s, p); }, load(s, p) { p.x = p.side * 480; p.V = 0; p.th = 0; p.w = 0; p.st = 'move'; p.u = 0; p.side *= -1; p.goal = p.side * (40 + s.rng() * 350); p.wide = pick(s.rng, [110, 130, 150]); p.look = Math.floor(s.rng() * 3); },
    bob: p => p.x + Math.sin(p.th) * (ROPE + (p.st === 'down' ? p.u * 90 : 0)),
    up(s, p) { if (p.st !== 'move') return; const e = this.bob(p) - p.goal; if (Math.abs(e) > 170) return; if (p.wt > 0) { p.oops++; no(s, p.x, 0, '바람이 세요! 기다려요'); return; } p.st = 'down'; p.u = 0; s.ev.push({ k: 'grab' }); },
    step(s, p, dt) { const v = s.cfg.v; if (v > 1.38) { if (p.wt > 0) { p.wt -= dt; p.w += p.wind * 2.1 * dt; } else if (p.warn > 0) { if ((p.warn -= dt) <= 0) { p.wt = 1.5; s.ev.push({ k: 'whoosh' }); } } else if ((p.next -= dt) <= 0) { p.next = 4.4 + s.rng() * 2; p.warn = .7; p.wind = s.rng() < .5 ? -1 : 1; } }
      if (p.st === 'set') { if ((p.u += dt) < .7) return; if (++p.i >= p.n) return G.done(s, 1.06 * (p.pt / p.n) - p.oops * .05 - slow(p.t, 38, 46)); return this.load(s, p); }
      const top = 330 + v * 50, to = s.hold && p.st === 'move' ? clamp((clamp(s.hold.x, -530, 530) - p.x) * 3.4, -top, top) : 0, a = clamp((to - p.V) / .14, -1150, 1150); p.V += a * dt; p.x += p.V * dt; p.w += (-9.8 * Math.sin(p.th) - a * (.0036 + v * .0007)) * dt; p.w *= Math.pow(.32 - s.up.rope * .05, dt); p.th = clamp(p.th + p.w * dt, -1, 1);
      if (p.st === 'down' && (p.u += dt / .5) >= 1) { const e = Math.abs(this.bob(p) - p.goal), q = e < 34 ? 1 : e < 70 ? .85 : e < 112 ? .55 : .15; p.land = this.bob(p); p.pt += q; p.st = 'set'; p.u = 0; if (q > .5) ok(s, p.land, FLOOR - 60, q === 1 ? '딱 맞았어요!' : '살포시!'); else no(s, p.land, FLOOR - 60, '자리를 벗어났어요'); } else if (p.t > 62) G.done(s, p.pt / p.n * .85); } },
  stack: { icon: '🚢', tell: '배에서 컨테이너를 끌어다 같은 색 줄에 쌓아요!',
    open(s, p, v) { const a = shuffle(s.rng, Array.from({ length: 16 }, (_, i) => i % 4)); p.n = 16; p.ship = [0, 1, 2, 3].map(i => a.slice(i * 4, i * 4 + 4)); p.yard = [0, 0, 0, 0]; p.got = 0; p.wrong = 0; p.g = null; p.lock = 0; p.tip = 0; p.lim = v > 1.38 ? 3 : 99; },
    lean: p => p.ship[0].length + p.ship[1].length - p.ship[2].length - p.ship[3].length,
    down(s, p, x, y) { if (p.lock > 0) return; const i = SHIPX.findIndex(a => Math.abs(a - x) <= 57.5); if (i < 0 || !p.ship[i].length || y < -200) return; p.g = { i, c: p.ship[i][p.ship[i].length - 1] }; p.gx = x; p.gy = y; s.ev.push({ k: 'grab' }); }, move(s, p, x, y) { p.gx = x; p.gy = y; },
    up(s, p) { const q = p.g; p.g = null; if (!q || p.gx < -20) return; const j = LANE.findIndex(a => Math.abs(a - p.gx) <= 67.5); if (j < 0) return; if (j !== q.c) { p.wrong++; no(s, p.gx, p.gy, '색이 달라요'); return; } p.ship[q.i].pop(); p.yard[j]++; p.got++; ok(s, LANE[j], FLOOR - p.yard[j] * BOXH + 20, '쿵!'); const d = this.lean(p); if (Math.abs(d) >= p.lim) { p.wrong++; p.lock = 1.1; no(s, -340, -100, '배가 기울어요! 양쪽을 고르게'); } },
    step(s, p, dt) { p.lock = Math.max(0, p.lock - dt); p.tip += (this.lean(p) * -.035 - p.tip) * Math.min(1, dt * 5); if (p.got >= p.n) G.done(s, 1.06 - p.wrong * .07 - slow(p.t, 40 - s.cfg.v * 1.5 + s.up.cab, 42)); else if (p.t > 62) G.done(s, p.got / p.n * .8); } },
  pole: { icon: '📐', tell: '꾹 누르면 천천히 돌아요. 구멍과 나란할 때 손을 떼요!',
    open(s, p, v) { p.n = 8; p.i = 0; p.pt = 0; p.miss = 0; p.a = 0; p.dir = s.rng() < .5 ? -1 : 1; p.gust = 0; p.next = 2.5; this.hole(s, p); }, hole(s, p) { p.h = s.rng() * Math.PI; if (Math.abs(turn(p.a, p.h)) < .6) p.h += 1.1; p.st = 'spin'; p.u = 0; },
    up(s, p) { if (p.st === 'spin') { p.st = 'down'; p.u = 0; } }, V: (s, p) => (1.15 + s.cfg.v * .42) * (p.gust > 0 ? 1.6 : 1) * (s.hold || p.st === 'down' ? .42 - s.up.rope * .015 : 1),
    step(s, p, dt) { const v = s.cfg.v; if (p.st === 'in') { if ((p.u += dt) < .65) return; if (++p.i >= p.n) return G.done(s, 1.06 * (p.pt / p.n) - p.miss * .045 - slow(p.t, 30, 46)); return this.hole(s, p); } if (p.st === 'up') { if ((p.u += dt) > .45) p.st = 'spin'; } p.gust = Math.max(0, p.gust - dt); if (v > 1.38 && (p.next -= dt) <= 0) { p.next = 2.6 + s.rng() * 2; p.gust = .9; if (s.rng() < .6) p.dir *= -1; s.ev.push({ k: 'whoosh' }); } p.a += p.dir * this.V(s, p) * dt;
      if (p.st === 'down' && (p.u += dt) >= .22) { const e = Math.abs(turn(p.a, p.h)); if (e > .34) { p.miss++; p.st = 'up'; p.u = 0; no(s, 0, 20, '텅! 어긋났어요'); } else { const q = e < .13 ? 1 : e < .22 ? .88 : .65; p.pt += q; p.st = 'in'; p.u = 0; p.a = p.h; ok(s, 0, 20, q === 1 ? '쏙! 딱 맞아요' : '쑥!'); } } if (p.t > 62) G.done(s, p.pt / p.n * .8); } },
  magnet: { icon: '🧲', tell: '꾹 누르면 자석이 켜져요. 쇠를 붙여 상자 위에서 손을 떼요!',
    open(s, p, v) { p.n = 32; p.i = 0; p.out = 0; p.got = 0; p.x = 0; p.y = -60; p.b = []; p.a = []; p.next = .2; p.heat = 0; p.hot = 0; p.cd = 0; p.row = 0; }, cap: s => 3 + Math.min(2, s.up.magnet), V: v => 112 + v * 68,
    step(s, p, dt) { const v = s.cfg.v, V = this.V(v); if (p.i < p.n && (p.next -= dt) <= 0) { p.next = .94 - v * .23; p.row ^= 1; const iron = s.rng() < .64 || p.dry > 1; p.dry = iron ? 0 : (p.dry || 0) + 1; if (iron) p.i++; p.b.push({ iron, e: pick(s.rng, iron ? IRON : ELSE), x: 690, r: p.row }); }
      for (const b of p.b) b.x -= V * dt; p.b = p.b.filter(b => { if (b.x > BELTEND) return true; if (b.iron) { p.out++; no(s, BELTEND + 40, BELTS[b.r] - 20, '쇠를 놓쳤어요'); } return false; }); p.hot = Math.max(0, p.hot - dt); p.cd = Math.max(0, p.cd - dt); p.on = !!s.hold && !p.hot;
      if (s.hold) { const d = dist(p.x, p.y, s.hold.x, s.hold.y), m = Math.min(d, (900 + s.up.cab * 80) * dt); if (d > 1) { p.x += (s.hold.x - p.x) / d * m; p.y += (s.hold.y - p.y) / d * m; } p.y = clamp(p.y, -150, 250); }
      if (v > 1.38) { p.heat = clamp(p.heat + (p.on ? dt / 4.4 : -dt / 1.1), 0, 1); if (p.heat >= 1) { p.hot = 1.4; p.on = false; no(s, p.x, p.y, '자석이 뜨거워요! 잠깐 쉬어요'); } }
      if (p.on) for (const b of p.b) { if (dist(b.x, BELTS[b.r] - 24, p.x, p.y) > 84) continue; if (!b.iron) { if (!p.cd && !b.hi) { b.hi = 1; p.cd = .8; s.ev.push({ k: 'plus', x: b.x, y: BELTS[b.r] - 40, s: '안 붙어요' }); } continue; } if (p.a.length < this.cap(s)) { b.off = 1; p.a.push(b); s.ev.push({ k: 'snap', x: p.x, y: p.y, s: '찰싹!' }); } else if (!p.cd) { p.cd = 1; s.ev.push({ k: 'plus', x: p.x, y: p.y - 40, s: '꽉 찼어요!' }); } } p.b = p.b.filter(b => !b.off);
      if (!p.on && p.a.length) { if (p.x < BELTEND - 20) { const k = p.a.length; p.got += k; p.out += k; ok(s, BIN[0], BIN[1] - 40, k > 1 ? `${k}개!` : '쨍그랑!'); } else { const r = p.y > 130 ? 1 : 0; p.a.forEach((b, i) => p.b.push({ ...b, off: 0, r, x: Math.max(BELTEND + 50, p.x + (i - 1) * 46) })); s.ev.push({ k: 'plus', x: p.x, y: p.y, s: '상자 위에서 떼요' }); } p.a = []; }
      if (p.out >= p.n) G.done(s, .05 + p.got / p.n * 1.02); } },
  wreck: { icon: '💥', tell: '쇠공을 뒤로 당겨 줄 길이를 맞추고, 놓아서 노란 표시 벽을 쿵!',
    open(s, p, v) { p.R = 5; p.r = 0; p.wrong = 0; p.L = 330; p.a = 0; p.w = 0; p.st = 'aim'; p.u = 0; p.gap = 0; this.site(s, p); },
    site(s, p) { const v = s.cfg.v, k = p.r % 2 ? 2 : 1, m = shuffle(s.rng, [0, 1, 2]).slice(0, k); p.rows = [0, 1, 2].map(i => ({ mark: m.includes(i), thick: m.includes(i) && v > 1.38 && s.rng() < .5, off: 0, shake: 0 })); p.slide = .6; p.hue = Math.floor(s.rng() * 3); },
    down(s, p, x, y) { if (p.st !== 'aim' || p.gap || x > 60) { s.hold = null; return; } s.ev.push({ k: 'grab' }); }, move(s, p, x, y) { if (p.st !== 'aim') return; const a = PIV[0] - x, b = Math.max(12, y - PIV[1]); p.L = clamp(Math.hypot(a, b), 225, 455); p.a = clamp(Math.atan2(a, b), 0, 1.3); },
    up(s, p) { if (p.st !== 'aim' || p.gap) return; if (p.a < .2) return; p.st = 'swing'; p.a0 = p.a; p.w = 0; p.u = 0; p.hitted = 0; s.ev.push({ k: 'whoosh' }); },
    step(s, p, dt) { p.slide = Math.max(0, p.slide - dt); for (const r of p.rows) { r.shake = Math.max(0, r.shake - dt); if (r.off) r.off += dt; } if (p.gap > 0) { if ((p.gap -= dt) <= 0) { p.gap = 0; if (++p.r >= p.R) return G.done(s, 1.06 - p.wrong * .075 - slow(p.t, 28, 44)); this.site(s, p); } } if (p.t > 62) return G.done(s, p.r / p.R * .85);
      if (p.st === 'aim') { if (!s.hold) { p.w += (-15 * Math.sin(p.a)) * dt; p.w *= Math.pow(.02, dt); p.a += p.w * dt; } return; } p.u += dt; const q = dt / 4; for (let i = 0; i < 4; i++) { p.w += -17 * Math.sin(p.a) * q; p.a += p.w * q; if (p.hitted || p.L * Math.sin(-p.a) + PIV[0] < WALL - BALLR || p.slide || p.gap) continue;
        p.hitted = 1; const y = PIV[1] + p.L * Math.cos(p.a), j = ROWY.reduce((m, r, k) => Math.abs(r - y) < Math.abs(ROWY[m] - y) ? k : m, 0), r = p.rows[j], hard = p.a0 - hitAng(p.L) > .3; if (r.off) { p.w *= .6; no(s, WALL, y, '벌써 무너진 벽이에요'); } else if (!r.mark) { p.wrong++; r.shake = .4; p.w *= -.5; no(s, WALL, y, '표시가 없는 벽이에요'); } else if (r.thick && !hard) { r.shake = .4; p.w *= -.5; p.wrong += .4; no(s, WALL, y, '두꺼워요! 더 높이 당겨요'); } else { r.off = .01; p.w *= -.35; s.ev.push({ k: 'boom', x: WALL + 60, y: ROWY[j], s: '와르르!' }); s.combo = (s.combo || 0) + 1; if (p.rows.every(r => !r.mark || r.off)) p.gap = 1.15; } }
      if (p.u > (p.hitted ? 1.05 : 1.35)) { if (!p.hitted) { p.wrong += .4; no(s, 40, 120, '더 뒤로 당겨요'); } p.st = 'aim'; } } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 공사장', moreTime: 235, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, BEAMY, ROPE, FLOOR, SHIPX, LANE, DECK, BOXH, BIN, BELTS, BELTEND, IRON, ELSE, PIV, WALL, BALLR, ROWY, ropeFor, hitAng, turn };
