// 패션디자이너 게임의 규칙 (천 염색, 천 자르기, 재봉틀 박기, 구슬 달기, 패션쇼)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { scissor: [60, 120, 200], needle: [60, 120, 200], tweezer: [60, 120] }, CHEER = '최고의 디자이너!';
// care: 이 부탁에 맞는 놀이와 차례(물들이기 → 자르기 → 박기 → 달기 → 쇼), main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람, fit: 완성한 옷 [모자, 윗옷, 아래옷, 신발], over: 통째로 입는 옷
const ROUNDS = {
  puppy: { say: '강아지 옷을 예쁘게 잘라 주세요!', e: '🐶', name: '강아지 옷', look: 1, bg: '#ffe6bf', care: ['cut', 'sew'], main: 'cut', fit: [0, 0, 0, 0], over: 'dog' },
  sport: { say: '안 뜯어지게 튼튼히 박아 주세요!', e: '🏃', name: '운동회 옷', look: 4, bg: '#cfeaff', care: ['cut', 'sew'], main: 'sew', fit: [0, 3, 3, 0] },
  camp: { say: '알록달록 물들인 캠프 옷이요!', e: '🏕️', name: '캠프 옷', look: 2, bg: '#d6f4cf', care: ['dye', 'cut'], main: 'dye', fit: [4, 0, 0, 1], over: 'tie' },
  birth: { say: '반짝이 구슬 드레스를 입고 싶어요!', e: '🎂', name: '생일 드레스', look: 0, bg: '#ffdbe8', care: ['sew', 'bead'], main: 'bead', fit: [3, 0, 0, 3], over: 'dress' },
  cape: { say: '별무늬 망토를 오려 주세요!', e: '🧙', name: '마법사 망토', look: 1, bg: '#ddd6ff', care: ['dye', 'cut', 'sew'], main: 'cut', fit: [1, 2, 0, 1], over: 'cape' },
  hanbok: { say: '설날에 입을 한복을 지어 주세요!', e: '🎎', name: '설날 한복', look: 2, bg: '#ffe0d0', care: ['dye', 'sew'], main: 'sew', fit: [2, 0, 0, 3], over: 'hanbok' },
  stage: { say: '무대 옷을 얼른 갈아입혀 주세요!', e: '🎤', name: '무대 옷', look: 3, bg: '#d9d4f7', care: ['bead', 'show'], main: 'show', fit: [3, 4, 1, 4] },
  show: { say: '큰 패션쇼가 열려요. 도와주세요!', e: '👠', name: '패션쇼', look: 5, bg: '#ffd0e0', care: ['cut', 'sew', 'bead', 'show'], main: 'show', fit: [2, 2, 2, 3] }
};
const DAYS = [
  { name: '첫 가위질', time: 120, need: 4, v: 1, list: [['puppy', 'cut'], ['birth', 'bead']], hint: '선을 따라 사각사각!' },
  { name: '무대 뒤에서', time: 120, need: 4, v: 1.1, list: [['stage', 'show'], ['sport', 'sew']], hint: '그림과 똑같이 입혀요' },
  { name: '알록달록 캠프', time: 135, need: 4, v: 1.2, list: [['camp', 'dye'], ['puppy', 'cut', 'sew']], hint: '딱 좋은 색에서 쏙!' },
  { name: '생일잔치', time: 140, need: 4, v: 1.3, list: [['birth', 'sew', 'bead'], ['stage', 'show']], hint: '구슬이 반짝반짝' },
  { name: '설날 준비', time: 200, need: 6, v: 1.42, list: [['hanbok', 'dye', 'sew'], ['cape', 'cut'], ['stage', 'show']], hint: '무늬 천은 묶어서 물들여요' },
  { name: '춤추는 모델', time: 200, need: 6, v: 1.52, list: [['birth', 'bead'], ['sport', 'cut', 'sew'], ['camp', 'dye']], hint: '박기 전에 핀을 빼요' },
  { name: '마법사 학교', time: 200, need: 6, v: 1.62, list: [['cape', 'dye', 'cut'], ['stage', 'show'], ['hanbok', 'sew']], hint: '실뭉치가 굴러와요' },
  { name: '바쁜 작업실', time: 210, need: 6, v: 1.76, list: [['show', 'sew', 'show'], ['puppy', 'cut'], ['birth', 'bead']], hint: '옷이 더 많아졌어요' },
  { name: '쇼 전날', time: 225, need: 6, v: 1.9, list: [['stage', 'bead', 'show'], ['camp', 'dye', 'cut'], ['sport', 'sew']], hint: '모두 빨라졌어요' },
  { name: '서울 패션쇼', time: 300, need: 7, v: 2.05, list: [['show', 'cut', 'bead', 'show'], ['cape', 'dye', 'cut'], ['hanbok', 'sew']], hint: '드디어 큰 무대예요!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };

// ── 천 자르기의 옷본. 모서리를 둥글려 10픽셀마다 점을 찍는다 ──
const CLOTH = {
  tee: [[0, -165], [95, -205], [350, -110], [300, 10], [185, -30], [185, 215], [-185, 215], [-185, -30], [-300, 10], [-350, -110], [-95, -205]], skirt: [[0, -200], [140, -200], [370, 190], [190, 225], [0, 190], [-190, 225], [-370, 190], [-140, -200]],
  pants: [[0, -200], [180, -200], [250, 215], [80, 215], [0, -10], [-80, 215], [-250, 215], [-180, -200]], dress: [[0, -165], [110, -205], [100, -30], [360, 215], [0, 180], [-360, 215], [-100, -30], [-110, -205]], cape: [[0, -205], [120, -190], [400, 170], [200, 130], [0, 225], [-200, 130], [-400, 170], [-120, -190]]
};
function outline(pts) { for (let n = 0; n < 3; n++) pts = pts.flatMap((a, i) => { const b = pts[(i + 1) % pts.length]; return [[a[0] * .8 + b[0] * .2, a[1] * .8 + b[1] * .2], [a[0] * .2 + b[0] * .8, a[1] * .2 + b[1] * .8]]; }); const out = []; let need = 0; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], L = dist(...a, ...b); while (need < L) { out.push([a[0] + (b[0] - a[0]) * need / L, a[1] + (b[1] - a[1]) * need / L + 25]); need += 10; } need -= L; }); return out; }
const LINES = Object.fromEntries(Object.entries(CLOTH).map(([k, p]) => [k, outline(p)]));
const NY = -70, seam = (c, u) => Math.sin(clamp(u / 90, 0, 1) * Math.PI / 2) * Math.sin(clamp((c.L - u) / 90, 0, 1) * Math.PI / 2) * (c.A * Math.sin(u / c.w + c.f)); // 재봉선의 좌우 위치
const VAT = [-190, 125, 440], PILE = [[-480, -40], [-480, 170]], DEEP = [.34, .6, .86];
const BEADS = [[-460, -130], [-460, 30], [-460, 190], [460, -130], [460, 30], [460, 190]], SPOTS = [[0, -140], [-62, -95], [62, -95], [0, -50], [-45, 0], [50, 5], [-110, 70], [0, 65], [110, 70], [-165, 145], [-60, 140], [60, 140], [165, 145]];
const ROW = [-165, -12, 102, 207], KINDS = 5; // 모자, 윗옷, 아래옷, 신발 줄의 높이
const PLAYS = {
  dye: { icon: '🎨', tell: '흰 천을 물감 통에 퐁당! 그림과 같은 색이 되면 위로 쓱!',
    open(s, p, v) { p.n = 9; p.i = 0; p.got = 0; p.made = 0; p.vat = [0, 1, 2].map(i => this.order(s, p)); p.g = null; },
    order(s, p) { if (p.made >= p.n) return null; const d = pick(s.rng, DEEP); p.made++; return { want: d, tie: s.cfg.v > 1.38 && s.rng() < .5 ? 1 : 0, in: 0, u: 0, gap: 0 }; },
    rate: s => .1 + s.cfg.v * .06,
    down(s, p, x, y) { const i = PILE.findIndex(([a, b]) => dist(a, b, x, y) < 92); if (i >= 0 && (i === 0 || s.cfg.v > 1.38)) { p.g = { tie: i, x, y }; s.ev.push({ k: 'grab' }); return; } const j = VAT.findIndex(a => Math.abs(a - x) < 130); p.pull = y > -60 && j >= 0 && p.vat[j] && p.vat[j].in && !p.vat[j].gap ? j : -1; },
    move(s, p, x, y) { if (p.g) { p.g.x = x; p.g.y = y; return; } const c = p.vat[p.pull]; if (!c || !s.hold) return; if (s.hold.y0 - y > 70) this.lift(s, p, p.pull); },
    lift(s, p, j) { const c = p.vat[j], d = Math.abs(c.u - c.want), e = s.up.tweezer * .015; p.pull = -1; s.hold = null; c.gap = 1; c.in = 0; c.out = 1; const q = d < .115 + e ? 1 : d < .21 + e ? .5 : 0; p.got += q; if (q === 1) ok(s, VAT[j], -60, '딱 그 색!'); else if (q) s.ev.push({ k: 'plus', x: VAT[j], y: -60, s: c.u < c.want ? '조금 연해요' : '조금 진해요' }); else no(s, VAT[j], -60, c.u < c.want ? '너무 연해요' : '너무 진해요'); },
    up(s, p) { const c = p.g; p.g = null; p.pull = -1; if (!c) return; const j = VAT.findIndex(a => Math.abs(a - c.x) < 140), o = p.vat[j]; if (!o || o.in || o.gap || c.y < -210) return; if (o.tie !== c.tie) return no(s, c.x, c.y, o.tie ? '묶은 천이 필요해요' : '안 묶은 천이 필요해요'); o.in = 1; o.u = 0; s.ev.push({ k: 'bub', u: .4 }); s.ev.push({ k: 'plus', x: VAT[j], y: 60, s: '퐁당!' }); },
    step(s, p, dt) { p.vat.forEach((c, j) => { if (!c) return; if (c.in) c.u = Math.min(1.25, c.u + this.rate(s) * dt); if (c.gap > 0 && (c.gap -= dt) <= 0) { p.i++; p.vat[j] = this.order(s, p); } }); if (p.i >= p.n) G.done(s, .04 + p.got / p.n * 1.02 - slow(p.t, 42, 60)); else if (p.t > 62) G.done(s, p.got / p.n * .85); } },
  cut: { icon: '✂️', tell: '꾹 누른 채 가위를 이끌어 점선을 따라 사각사각! 핀은 피해요',
    open(s, p, v) { p.R = 3; p.r = 0; p.off = 0; p.all = 0; p.hit = 0; p.kinds = shuffle(s.rng, Object.keys(LINES)); this.sheet(s, p); },
    sheet(s, p) { const L = p.line = LINES[p.kind = p.kinds[p.r]], v = s.cfg.v; p.i = 0; [p.x, p.y] = L[0]; p.a = 0; p.trail = [[p.x, p.y]]; p.wait = 0; p.gap = 0; p.pins = []; const n = 2 + Math.floor(v * 2); for (let k = 0; k < n; k++) { const i = Math.floor((k + .6 + s.rng() * .5) / (n + .6) * L.length), [nx, ny] = this.side(L, i); p.pins.push({ x: L[i % L.length][0] + nx * 52, y: L[i % L.length][1] + ny * 52, a: Math.atan2(ny, nx) }); } p.yarn = v > 1.58 ? { i: Math.floor(L.length * (.35 + s.rng() * .3)), x: 0, y: 0 } : null; },
    side(L, i) { const n = L.length, a = L[(i + n - 2) % n], b = L[(i + 2) % n], d = dist(...a, ...b) || 1; return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; }, // 옷 안쪽
    speed: s => 128 + s.cfg.v * 42,
    bump(s, p, w) { p.hit++; p.wait = .55; no(s, p.x, p.y, w); },
    step(s, p, dt) { const L = p.line, n = L.length; if (p.gap > 0) { if ((p.gap -= dt) > 0) return; if (++p.r >= p.R) return G.done(s, 1.05 - p.off / p.all * 1.1 - p.hit * .05 - slow(p.t, 40, 60)); s.hold = null; return this.sheet(s, p); } if (p.t > 64) return G.done(s, (p.r + p.i / n) / p.R * .8);
      if (p.yarn) { const [nx, ny] = this.side(L, p.yarn.i), q = Math.sin(p.t * 1.7) * 150, c = L[p.yarn.i]; p.yarn.x = c[0] + nx * q; p.yarn.y = c[1] + ny * q; if (!p.yarn.ouch && dist(p.x, p.y, p.yarn.x, p.yarn.y) < 46) { p.yarn.ouch = 1; this.bump(s, p, '실뭉치에 콩!'); } }
      if (p.wait > 0) { p.wait -= dt; return; } if (!s.hold) return; const dx = s.hold.x - p.x, dy = s.hold.y - p.y; if (Math.hypot(dx, dy) > 22) { let d = Math.atan2(dy, dx) - p.a; d = Math.atan2(Math.sin(d), Math.cos(d)); p.a += clamp(d, -7.5 * dt, 7.5 * dt); } const m = this.speed(s) * dt; p.x += Math.cos(p.a) * m; p.y += Math.sin(p.a) * m; if (dist(p.x, p.y, ...p.trail[p.trail.length - 1]) > 7) p.trail.push([p.x, p.y]); if (Math.floor(p.t * 5) !== Math.floor((p.t - dt) * 5)) s.ev.push({ k: 'dab', x: p.x, y: p.y });
      let D = 1e9, j = p.i; for (let k = p.i; k < Math.min(n, p.i + 9); k++) { const d = dist(p.x, p.y, ...L[k]); if (d < D) { D = d; j = k; } } p.all += j - p.i; if (D > 30 + s.up.scissor * 3) p.off += j - p.i; if (j > p.i && Math.floor(j / 40) !== Math.floor(p.i / 40) && D < 30) ok(s, p.x, p.y); p.i = j; p.D = D;
      for (const c of p.pins) if (!c.ouch && dist(p.x, p.y, c.x, c.y) < 25) { c.ouch = 1; this.bump(s, p, '앗, 핀이에요!'); }
      if (D > 85) { [p.x, p.y] = L[p.i]; const b = L[(p.i + 3) % n]; p.a = Math.atan2(b[1] - p.y, b[0] - p.x); p.trail.push([p.x, p.y]); this.bump(s, p, '선으로 돌아가요'); }
      if (p.i >= n - 3) { p.gap = 1; s.ev.push({ k: 'boom', x: 0, y: 0, s: '싹둑! 다 잘랐다' }); } } },
  sew: { icon: '🧵', tell: '꾹 누르면 드르륵! 좌우로 밀어 점선 위를 박아요',
    open(s, p, v) { p.R = 6; p.r = 0; p.off = 0; p.all = 0; p.hit = 0; p.seg = Array.from({ length: p.R }, (_, i) => { const L = 560 + Math.floor(s.rng() * 120); return { L, A: 34 + v * 24, w: 84 - v * 6, f: s.rng() * 6.28, pin: v > 1.48 && i > 0 ? { u: L * (.4 + s.rng() * .25), side: s.rng() < .5 ? -1 : 1 } : null, st: [] }; }); p.u = 0; p.x = 0; p.turn = 0; p.wait = 0; },
    speed: s => 138 + s.cfg.v * 40, pinAt: (p, c) => [seam(c, c.pin.u) + p.x + c.pin.side * 74, NY + c.pin.u - p.u],
    down(s, p, x, y) { const c = p.seg[p.r]; if (c && c.pin && !p.turn) { const [a, b] = this.pinAt(p, c); if (b < 300 && dist(a, b, x, y) < 78) { c.pin = null; s.hold = null; ok(s, a, b, '핀 쏙!'); return; } } p.x0 = p.x; },
    move(s, p, x) { if (s.hold && !p.turn) p.x = clamp(p.x0 + x - s.hold.x0, -230, 230); },
    up(s, p) { const c = p.seg[p.r]; if (!p.turn && p.u > c.L - 48 - s.up.needle * 4) { ok(s, 0, NY, '빙글!'); this.spin(s, p); } }, spin(s, p) { p.turn = .62; s.hold = null; s.ev.push({ k: 'whoosh' }); },
    step(s, p, dt) { if (p.t > 62) return G.done(s, (p.r + p.u / 600) / p.R * .8); if (p.turn > 0) { if ((p.turn -= dt) <= 0) { p.turn = 0; p.u = 0; p.x = 0; s.hold = null; if (++p.r >= p.R) { p.r = p.R - 1; p.turn = 9; G.done(s, 1.05 - p.off / p.all * 1.2 - p.hit * .07 - slow(p.t, 40, 60)); } } return; } if (p.wait > 0) { p.wait -= dt; return; } if (!s.hold) return; const c = p.seg[p.r], m = this.speed(s) * dt; p.u += m; if (p.u <= c.L) { const e = seam(c, p.u) + p.x, bad = Math.abs(e) > 25 + s.up.needle * 3; p.all += m; if (bad) p.off += m; p.bad2 = bad; if (!c.st.length || p.u - c.st[c.st.length - 1][0] > 15) { c.st.push([p.u, -p.x, bad]); s.ev.push({ k: 'note', f: bad ? 180 : 260, len: .05, vol: .05, type: 'square' }); } if (!bad && Math.floor(p.u / 260) !== Math.floor((p.u - m) / 260)) ok(s, 0, NY - 30); }
      if (c.pin && p.u > c.pin.u - 14) { c.pin = null; p.hit++; p.wait = .6; no(s, 0, NY, '핀을 먼저 빼요!'); } if (p.u > c.L + 52) { p.hit++; no(s, 0, NY, '손을 떼고 돌려요!'); this.spin(s, p); } } },
  bead: { icon: '💎', tell: '반짝이는 자리에 같은 모양 구슬을 끌어다 달아요',
    open(s, p, v) { p.n = 13; p.i = 0; p.hit = 0; p.bad2 = 0; p.a = []; p.in = []; p.next = .2; p.made = 0; p.g = null; p.dx = 0; p.dy = 0; }, life: s => 16.4 - s.cfg.v * 3.3,
    down(s, p, x, y) { const i = BEADS.findIndex(([a, b]) => dist(a, b, x, y) < 82); if (i >= 0) { p.g = { k: i, x, y }; s.ev.push({ k: 'grab' }); } }, move(s, p, x, y) { if (p.g) { p.g.x = x; p.g.y = y; } },
    up(s, p) { const b = p.g; p.g = null; if (!b || Math.abs(b.x) > 340) return; const near = p.a.map(a => [dist(a.x + p.dx, a.y + p.dy, b.x, b.y), a]).filter(([d]) => d < 74 + s.up.tweezer * 6).sort((a, c) => (a[1].k !== b.k) - (c[1].k !== b.k) || a[0] - c[0])[0]; if (!near) return; const a = near[1]; if (a.k !== b.k) { p.bad2++; return no(s, b.x, b.y, '모양이 달라요'); } p.a = p.a.filter(c => c !== a); p.in = [...p.in.filter(c => c.x !== a.x || c.y !== a.y), { x: a.x, y: a.y, k: a.k }]; p.hit++; p.i++; ok(s, b.x, b.y, '반짝!'); },
    step(s, p, dt) { const v = s.cfg.v; if (v > 1.38) { p.dx = Math.sin(p.t * 1.15) * (40 + v * 24); p.dy = -Math.abs(Math.sin(p.t * 2.3)) * 12; } for (const a of p.a) if ((a.t += dt) > this.life(s)) { a.dead = 1; p.i++; no(s, a.x + p.dx, a.y + p.dy, '늦었어요'); } p.a = p.a.filter(a => !a.dead); if ((p.next -= dt) <= 0 && p.made < p.n && p.a.length < 3) { p.next = 1.5 - v * .3; const free = SPOTS.filter(([x, y]) => !p.a.some(a => dist(a.x, a.y, x, y) < 90) && !p.in.slice(-8).some(a => a.x === x && a.y === y)), q = pick(s.rng, free); if (q) { p.made++; let k; do k = Math.floor(s.rng() * 6); while (p.a.some(a => a.k === k)); p.a.push({ x: q[0], y: q[1], k, t: 0 }); } }
      if (p.i >= p.n) G.done(s, .05 + p.hit / p.n - p.bad2 * .05); } },
  show: { icon: '👠', tell: '옷을 좌우로 휙휙! 그림과 똑같이 입혀요',
    open(s, p, v) { p.n = 5; p.i = 0; p.got = 0; p.m = v > 1.68 ? 5 : v > 1.25 ? 4 : 3; p.next = null; this.model(s, p); }, model(s, p) { p.want = [0, 1, 2, 3].map(() => Math.floor(s.rng() * p.m)); p.on = p.want.map(w => s.rng() < .85 ? (w + 1 + Math.floor(s.rng() * (p.m - 1))) % p.m : w); if (p.on.every((a, i) => a === p.want[i])) p.on[1] = (p.on[1] + 1) % p.m; p.left = this.limit(s); p.go = 0; p.fx = [0, 0, 0, 0]; }, limit: s => 14.8 - s.cfg.v * 3.7 + s.up.tweezer * .5,
    row: y => y < -90 ? 0 : y < 46 ? 1 : y < 156 ? 2 : 3,
    flip(s, p, y, d) { const r = this.row(y); p.on[r] = (p.on[r] + d + p.m) % p.m; p.fx[r] = d; s.hold = null; if (p.on[r] === p.want[r]) ok(s, 0, ROW[r]); else s.ev.push({ k: 'tick', up: 1 }); if (p.on.every((a, i) => a === p.want[i])) { p.go = 1.25; p.got++; s.ev.push({ k: 'boom', x: 0, y: -40, s: '멋져요!' }); } },
    move(s, p, x, y) { if (!p.go && s.hold && Math.abs(x - s.hold.x0) > 55 && Math.abs(s.hold.x0) < 400) this.flip(s, p, s.hold.y0, x > s.hold.x0 ? 1 : -1); }, up(s, p, h) { if (!p.go && Math.abs(h.x - h.x0) < 30 && Math.abs(h.x) > 100 && Math.abs(h.x) < 330) this.flip(s, p, h.y, h.x > 0 ? 1 : -1); },
    step(s, p, dt) { p.fx = p.fx.map(f => Math.abs(f) < .05 ? 0 : f * Math.pow(.0005, dt)); if (p.go > 0) { if ((p.go -= dt) > 0) return; p.go = 0; if (++p.i >= p.n) return G.done(s, .05 + p.got / p.n); return this.model(s, p); } if ((p.left -= dt) <= 0) { p.got += p.on.filter((a, i) => a === p.want[i]).length * .12; p.go = 1.1; p.late = p.i; s.hold = null; no(s, 0, -60, '막이 올랐어요!'); } } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 작업실', moreTime: 260, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, LINES, NY, seam, VAT, PILE, BEADS, ROW };
