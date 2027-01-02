// 스키 선수 게임의 규칙 (깃발 사이로, 스키 점프, 울퉁불퉁 모굴, 재주 넘기, 스키 손질)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { edge: [60, 120, 200], boot: [60, 120, 200], glove: [60, 120] }, CHEER = '눈 위의 번개!';
// care: 이 부탁에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람
const ROUNDS = {
  race: { say: '깃발 사이로 슝 달려 주세요!', e: '🚩', name: '대회전 경기', look: 1, bg: '#ffd9d2', care: ['wax', 'gate'], main: 'gate' }, hill: { say: '새처럼 멀리 나는 걸 보고 싶어요!', e: '🐦', name: '스키 점프', look: 2, bg: '#cfe6ff', care: ['wax', 'jump'], main: 'jump' },
  bumpy: { say: '울퉁불퉁한 언덕을 타 주세요!', e: '⛷️', name: '모굴 경기', look: 4, bg: '#d5f2e3', care: ['wax', 'mogul'], main: 'mogul' }, flip: { say: '공중에서 빙글 돌아 주세요!', e: '🌀', name: '에어리얼 경기', look: 5, bg: '#e2d9ff', care: ['mogul', 'trick'], main: 'trick' },
  shop: { say: '제 스키가 잘 안 미끄러져요', e: '🎿', name: '스키 수리', look: 0, bg: '#ffe6b8', care: ['wax', 'gate'], main: 'wax' }, night: { say: '밤에 열리는 경기예요!', e: '🌙', name: '야간 경기', look: 3, bg: '#c9cdf2', care: ['gate', 'jump'], main: 'gate' },
  fest: { say: '눈꽃 축제에서 재주를 보여 주세요!', e: '⛄', name: '눈꽃 축제', look: 1, bg: '#ffd6ea', care: ['jump', 'trick'], main: 'trick' }, final: { say: '겨울 대회 결승전이에요!', e: '🏆', name: '겨울 대회', look: 4, bg: '#ffe2a3', care: ['gate', 'mogul', 'trick'], main: 'gate' }
};
const DAYS = [
  { name: '첫 활강', time: 100, need: 4, v: 1, list: [['race', 'gate'], ['bumpy', 'mogul']], hint: '헬멧과 고글부터 꼭!' },
  { name: '하늘 높이', time: 110, need: 4, v: 1.1, list: [['hill', 'jump'], ['flip', 'trick']], hint: '끝에서 위로 휙!' },
  { name: '스키 수리점', time: 145, need: 4, v: 1.2, list: [['shop', 'wax', 'gate'], ['hill', 'jump']], hint: '왁스는 골고루 발라요' },
  { name: '야간 경기', time: 145, need: 4, v: 1.3, list: [['night', 'gate', 'jump'], ['flip', 'trick']], hint: '불빛 아래 슝슝!' },
  { name: '얼음 눈길', time: 185, need: 6, v: 1.42, list: [['race', 'gate'], ['bumpy', 'wax', 'mogul'], ['flip', 'trick']], hint: '파란 얼음에서는 늦게 돌아요' },
  { name: '바람 점프대', time: 185, need: 6, v: 1.55, list: [['hill', 'wax', 'jump'], ['fest', 'trick'], ['bumpy', 'mogul']], hint: '모굴 길에 점프대가 생겼어요' },
  { name: '축제 준비', time: 180, need: 6, v: 1.68, list: [['flip', 'mogul', 'trick'], ['shop', 'wax'], ['race', 'gate']], hint: '돌다가 반대로 빙글!' },
  { name: '눈꽃 축제', time: 185, need: 6, v: 1.8, list: [['fest', 'jump', 'trick'], ['race', 'gate'], ['bumpy', 'mogul']], hint: '바람이 휙휙 바뀌어요' },
  { name: '바쁜 주말', time: 190, need: 6, v: 1.9, list: [['night', 'gate', 'jump'], ['shop', 'wax'], ['flip', 'mogul', 'trick']], hint: '모두 빨라졌어요' },
  { name: '겨울 대회', time: 235, need: 7, v: 2, list: [['final', 'gate', 'mogul', 'trick'], ['hill', 'wax', 'jump'], ['night', 'gate']], hint: '결승선까지 슝슝!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const PI2 = Math.PI * 2, SEE = .6, SKIY = 150, HALF = 450, CUT = 30; // SEE: 선수 화면 자리 비율, HALF: 손질하는 스키의 반 길이, CUT: 옆선이 들어간 깊이
const near = (a, b, m) => a + clamp(b - a, -m, m);
const PLAYS = {
  // 손가락 쪽으로 스키가 천천히 방향을 튼다. 얼음 위에서는 더 늦게 튼다
  gate: { icon: '🚩', tell: '손가락을 좌우로 끌어요. 같은 색 깃발 두 개 사이로 슝!',
    open(s, p, v) { const r = s.rng; p.n = 24; p.i = 0; p.pt = 0; p.x = 0; p.a = 0; p.d = 0; p.V = 480 + v * 115; p.w = 150 - v * 20; p.gs = []; p.ice = []; p.hit = 0; p.end = 0; let z = 900, side = r() < .5 ? -1 : 1, x = 0; for (let i = 0; i < p.n; i++) { const same = v > 1.6 && i % 6 === 4; if (!same) side = -side; x = side * (same ? 420 : p.w + 40 + r() * 130); if (v > 1.35 && i % 4 === 2) p.ice.push({ z: z - 330, x: x * .4 }); p.gs.push({ z, x, c: i % 2 }); z += 640; } },
    step(s, p, dt) { const to = s.hold ? clamp(s.hold.x / SEE, -560, 560) : p.x; p.on = p.ice.some(q => Math.abs(q.z - p.d) < 130 && Math.abs(q.x - p.x) < 190); const want = s.hold ? clamp((to - p.x) / 150, -1, 1) * 1.02 : 0; p.a += (want - p.a) * Math.min(1, dt * (p.on ? 2.6 : 8 + s.up.edge * .8)); p.slow = Math.max(0, (p.slow || 0) - dt); const V = p.V * (p.slow ? .72 : 1); p.x = clamp(p.x + Math.sin(p.a) * V * 1.25 * dt, -560, 560); p.d += V * dt; p.turn = Math.abs(p.a) > .55; if (p.turn && Math.floor(p.t * 9) !== Math.floor((p.t - dt) * 9)) s.ev.push({ k: 'dab', x: p.x * SEE, y: SKIY + 20 });
      const q = p.gs[p.i]; if (q && p.d >= q.z) { const e = Math.abs(p.x - q.x); p.i++; q.done = e < p.w + 12 + s.up.edge * 4 ? 1 : -1; if (q.done > 0) { p.pt++; ok(s, p.x * SEE, 10, e < 30 ? '한가운데!' : ''); } else { p.slow = .4; no(s, p.x * SEE, 20, '깃발 밖이에요'); } } if (p.i >= p.n && (p.end += dt) > .8) G.done(s, .03 + p.pt / p.n * 1.06); } },
  // 한 번 누른 채로 이어 간다. 웅크리기 → 위로 휙 → 기울기 맞추기 → 손 떼기
  jump: { icon: '🐦', tell: '꾹 눌러 웅크리고, 빨간 끝에서 위로 휙!',
    open(s, p) { p.n = 4; p.i = 0; p.sum = 0; p.far = []; this.top(s, p); },
    top(s, p) { p.st = 'top'; p.u = 0; p.tuck = 0; p.L = 0; p.M = 0; p.q = 0; p.good = 0; p.pop = null; p.land = 0; p.down = 0; p.ph = s.rng() * 6; },
    down(s, p, x, y) { p.low = y; if (p.st === 'top') { p.st = 'run'; p.u = 0; s.ev.push({ k: 'grab' }); } if (p.st === 'air') p.y0 = clamp(y, -60, 90); },
    R: s => 2.15 - s.cfg.v * .2, A: s => 3.9 - s.cfg.v * .15,
    flick(s, p) { const e = p.u - this.R(s); if (p.pop !== null || e < -.75) return; p.pop = e; p.q = clamp(1.15 - Math.abs(e) / (.42 + s.up.boot * .03), 0, 1); },
    move(s, p, x, y) { if (p.st !== 'run') return; p.low = Math.max(p.low, y); if (p.low - y > 48) { this.flick(s, p); p.low = y; } }, // low: 조금 전 손가락 높이. 천천히 따라와서 빠르게 올릴 때만 뛴다
    up(s, p) { if (p.st !== 'air' || p.down) return; const e = this.A(s) - p.u; if (e > .85) return; p.down = 1; p.land = clamp(1.25 - Math.abs(e - .22) / (.34 + s.up.boot * .03), 0, 1); },
    lean(s, p) { const v = s.cfg.v, t = p.u; return clamp(Math.sin(t * (1 + v * .34) + p.ph) * .62 + (v > 1.5 ? Math.sin(t * 2.7 + p.ph * 2) * .3 : 0), -.9, .9); },
    step(s, p, dt) { const v = s.cfg.v; p.u += dt; if (p.st === 'top') { if (p.u > 3.5) { p.st = 'run'; p.u = 0; } return; }
      if (p.st === 'run') { if (s.hold) p.low = Math.max(s.hold.y, p.low - 220 * dt); p.tuck = near(p.tuck, s.hold ? 1 : 0, dt * 5); if (p.pop !== null && p.u >= this.R(s) || p.u > this.R(s) + .2) { p.st = 'air'; p.u = 0; p.y0 = s.hold ? clamp(s.hold.y, -60, 90) : 0; if (p.q > .6) ok(s, 0, -60, p.q > .95 ? '딱 맞았다!' : '휙!'); else no(s, 0, -60, p.pop === null ? '위로 휙! 잊지 마요' : '조금 어긋났어요'); s.ev.push({ k: 'whoosh' }); } return; }
      if (p.st === 'air') { p.M = this.lean(s, p); const w = s.hold ? clamp((s.hold.y - p.y0) / 150, -1, 1) : 0; p.L += (w - p.L) * Math.min(1, dt * 11); p.in = s.hold && Math.abs(p.L - p.M) < .39 - v * .08 + s.up.boot * .025; if (p.in) { p.good += dt; if (Math.floor(p.good / .8) !== Math.floor((p.good - dt) / .8)) s.ev.push({ k: 'plus', x: 90, y: -120, s: '좋아요!' }); } if (p.u >= this.A(s)) { const a = clamp(p.good / (this.A(s) - .9) * 1.18, 0, 1), z = .25 * p.q + .45 * a + .3 * p.land; p.sum += z; p.m = Math.round(60 + z * 80); p.far.push(p.m); p.st = 'end'; p.u = 0; if (p.land > .5) ok(s, 0, 0, `사뿐! ${p.m}미터`); else no(s, 0, 0, `쿵! ${p.m}미터`); } return; }
      if (p.u > 1.15) { if (++p.i >= p.n) return G.done(s, .02 + p.sum / p.n * 1.08); this.top(s, p); } } },
  // 언덕 꼭대기에서는 무릎이 굽어 있고, 골짜기에서는 펴져 있어야 한다
  mogul: { icon: '⛷️', tell: '언덕에 오르면 꾹! 내려갈 때 손을 떼요',
    open(s, p, v) { const r = s.rng; p.n = 28; p.i = 0; p.pt = 0; p.X = 0; p.b = 0; p.V = 330 + v * 78; p.bs = []; p.low = 0; p.end = 0; p.hop = 0; let x = 620, two = 0; for (let i = 0; i < p.n; i++) { const ramp = v > 1.5 && (i === 9 || i === 19), big = !ramp && v > 1.35 && !two && r() < .22; if (two) two = 0; p.bs.push({ x, h: ramp ? 92 : big ? 124 : 72 + r() * 12, w: ramp ? 190 : big ? 175 : 125, ramp }); let gap = 405 + (r() - .5) * 60; if (v > 1.35 && !ramp && !big && r() < .28) { gap = 315; two = 1; } if (big) gap += 90; if (ramp) gap += 260; x += gap; } p.all = x; },
    land: (p, x) => { let y = 0; for (const b of p.bs) { const d = (x - b.x) / b.w; if (d > -1 && d < 1) y = Math.max(y, b.ramp ? d < 0 ? b.h * (d + 1) * (d + 1) : 0 : b.h * (.5 + .5 * Math.cos(d * Math.PI))); } return y; },
    up(s, p) { const b = p.bs[p.i]; if (b && b.ramp && p.b > .5 && b.x - p.X < p.V * .3) b.pop = 1; },
    step(s, p, dt) { const v = s.cfg.v; p.X += p.V * dt; p.b = near(p.b, s.hold ? 1 : 0, dt * (5.6 + s.up.boot * .4)); p.hop = Math.max(0, p.hop - dt); p.boing = Math.max(0, (p.boing || 0) - dt); if (p.b < .36) p.low = 1; const b = p.bs[p.i]; if (b && b.ramp && p.X >= b.x && !b.at) { b.at = p.t; } if (b && b.ramp && b.at && (b.pop || !s.hold || p.t - b.at > .25)) { const good = p.low && (b.pop || p.t - b.at <= .25 && p.b > .3); b.done = good ? 1 : -1; p.i++; p.low = 0; p.hop = .75; if (good) { p.pt++; ok(s, -120, -150, '높이 떴다!'); } else no(s, -120, -120, '끝에서 손을 떼요'); } else if (b && !b.ramp && p.X >= b.x) { const good = p.b > .5 + v * .08 && p.low; b.done = good ? 1 : -1; p.i++; if (good) { p.pt++; ok(s, -150, -70); } else { p.boing = .45; no(s, -150, -90, p.low ? '통! 무릎을 굽혀요' : '골짜기에서 펴요'); } p.low = 0; } if (p.i >= p.n && (p.end += dt) > .7) G.done(s, .03 + p.pt / p.n * 1.06); } },
  // 손가락으로 그린 동그라미만큼 몸이 돈다
  trick: { icon: '🌀', tell: '화살표 쪽으로 빙글 그려요. 다 돌면 멈춰요!',
    open(s, p) { p.n = 7; p.i = 0; p.pt = 0; p.a = 0; this.go(s, p); },
    go(s, p) { const v = s.cfg.v, r = s.rng, d = r() < .5 ? 1 : -1, two = v > 1.6 && p.i % 2 === 1; p.st = 'run'; p.u = 0; p.a = 0; p.w = 0; p.sk = 0; p.at = null; p.seq = two ? [[d, 1], [-d, 1]] : [[d, 1 + (p.i > 1 && r() < .5 + v * .1 ? 1 : 0)]]; p.T = 1.2 - v * .24 + p.seq.reduce((a, q) => a + q[1], 0) * (1.58 - v * .31) + (two ? .5 : 0); p.ok = 0; },
    down(s, p, x, y) { p.at = Math.atan2(y + 20, x); }, up(s, p) { p.at = null; p.w = 0; },
    move(s, p, x, y) { if (p.st !== 'air' || Math.hypot(x, y + 20) < 34) return; const a = Math.atan2(y + 20, x); if (p.at === null) { p.at = a; return; } let d = a - p.at; d -= PI2 * Math.round(d / PI2); p.at = a; p.w = clamp((p.w || 0) + d * (1.2 + s.up.glove * .08), -.5, .5); },
    step(s, p, dt) { p.u += dt; if (p.st === 'run') { if (p.u > 1.15) { p.st = 'air'; p.u = 0; p.w = 0; s.ev.push({ k: 'whoosh' }); } return; }
      if (p.st === 'air') { const m = clamp(p.w, -11 * dt, 11 * dt); p.a += m; p.w -= m; const [d, n] = p.seq[p.sk], go = p.a * d, last = p.sk === p.seq.length - 1; if (!last && go > PI2 * n - .55) { p.a -= d * PI2 * n; p.sk++; ok(s, 0, -170, '이제 반대로!'); } else { const turn = Math.floor((go + .5) / PI2); if (turn > p.ok && turn <= n) { s.ev.push({ k: 'plus', x: 0, y: -180, s: turn === n ? '이제 멈춰요!' : `${turn}바퀴!` }); } p.ok = turn; } if (!s.hold || Math.abs(p.w) < .02) { const e = p.a - PI2 * Math.round(p.a / PI2); if (Math.abs(e) < 1.05 - s.cfg.v * .28 + s.up.glove * .05) p.a -= e * Math.min(1, dt * (s.hold ? 2 : 7)); }
        if (p.u >= p.T) { const [d2, n2] = p.seq[p.sk], e = p.a * d2 - PI2 * n2, up = Math.abs(p.a - PI2 * Math.round(p.a / PI2)), fin = p.sk === p.seq.length - 1; p.st = 'land'; p.u = 0; p.fine = up < .8; if (fin && Math.abs(e) < .98 - s.cfg.v * .2) { p.pt++; ok(s, 0, 60, '완벽 착지!'); } else if (p.fine) { p.pt += fin && e > 0 || p.a * d2 > 5 ? .5 : .15; s.ev.push({ k: 'plus', x: 0, y: 40, s: fin && e > 0 ? '너무 많이 돌았어요' : '더 돌아야 해요' }); } else { no(s, 0, 60, '눈밭에 퐁!'); } } return; }
      if (p.u > .8) { if (++p.i >= p.n) return G.done(s, .02 + p.pt / p.n * 1.07); this.go(s, p); } } },
  // 바닥에 왁스를 고루 문지르고, 날은 앞코에서 뒤꿈치 쪽으로만 민다
  wax: { icon: '🎿', tell: '하얀 왁스를 바닥에 골고루 쓱쓱 문질러요',
    open(s, p) { p.R = 2; p.r = 0; p.oops = 0; p.dir = s.rng() < .5 ? 1 : -1; this.ski(s, p); },
    ski(s, p) { p.st = 'wax'; p.dir = -p.dir; p.c = Array(24).fill(0); p.hole = new Set(); if (s.cfg.v > 1.35) while (p.hole.size < 3 + Math.floor(s.cfg.v)) p.hole.add(Math.floor(s.rng() * 24)); p.line = 0; p.q = 0; p.go = 0; p.u = 0; p.lump = new Set(); },
    cell: i => [-HALF + 37.5 + (i % 12) * 75, i < 12 ? -52 : 12], need: (p, i) => p.hole.has(i) ? 2 : 1, edge: x => 70 - CUT * Math.cos(x / HALF * 1.45) + 8,
    down(s, p, x, y) { p.px = x; p.py = y; if (p.st === 'file') { p.go = Math.abs(x - -p.dir * HALF) < 120 && Math.abs(y - this.edge(x)) < 95 ? 1 : 0; if (p.go) { p.q = 0; p.off = 0; p.back = 0; s.ev.push({ k: 'grab' }); } else s.ev.push({ k: 'plus', x: -p.dir * 400, y: 0, s: '여기서 시작!' }); } },
    up(s, p) { if (p.st === 'file' && p.go) { p.go = 0; if (p.q > .2) no(s, 0, 150, '끝까지 쭉 밀어요'); p.q = 0; } },
    move(s, p, x, y) { const d = Math.hypot(x - p.px, y - p.py), ox = p.px; p.px = x; p.py = y; if (p.st === 'wax') { if (d < .5) return; const X = Math.min(d, 150); for (let i = 0; i < 24; i++) { const [a, b] = this.cell(i), e = Math.hypot(Math.max(0, Math.abs(x - a) - 20), y - b); if (e < 62 + s.up.glove * 6) { const b0 = p.c[i]; p.c[i] += X / 135; if (b0 < 1 && p.c[i] >= 1 && p.c.filter(q => q >= 1).length % 6 === 0) s.ev.push({ k: 'pop', n: 0, x: a, y: b }); if (p.c[i] > this.need(p, i) + 2.6 && !p.lump.has(i)) { p.lump.add(i); p.oops += .35; no(s, a, b - 40, '여기는 그만! 뭉쳐요'); } } } if (p.c.every((c, i) => c >= this.need(p, i) * .8)) { p.st = 'shine'; p.u = .9; s.hold = null; ok(s, 0, -40, '매끈매끈!'); } return; }
      if (p.st !== 'file' || !p.go) return; const m = (x - ox) * p.dir; if (m < -6 && !p.back) { p.back = 1; p.oops += .5; no(s, x, y - 60, '거꾸로 밀면 안 돼요'); } p.q = clamp((x * p.dir + HALF) / (2 * HALF), 0, 1); if (Math.abs(y - this.edge(x)) > 62 - s.cfg.v * 9 + s.up.glove * 4) { p.off += d; if (p.off > 150) { p.go = 0; p.oops += .6; p.q = 0; s.hold = null; no(s, x, y - 60, '날에서 벗어났어요'); return; } } if (p.q > .97) { p.go = 0; p.line++; p.q = 0; s.hold = null; ok(s, x, y - 60, '쓱!'); if (p.line >= 3) { p.st = 'done'; p.u = .9; s.ev.push({ k: 'boom', x: 0, y: -40, s: '반짝반짝 날!' }); } } },
    step(s, p, dt) { if (p.st === 'shine' && (p.u -= dt) <= 0) { p.st = 'file'; p.go = 0; } if (p.st === 'done' && (p.u -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, 1.06 - p.oops * .09 - slow(p.t, 34 - s.cfg.v * 5, 34)); this.ski(s, p); } if (p.t > 55) G.done(s, (p.r + (p.st === 'wax' ? .2 : .5)) / p.R * .6); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 눈산', moreTime: 230, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, SEE, SKIY, HALF, PI2 };
