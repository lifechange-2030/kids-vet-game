// 의사 게임의 규칙만 담은 계산부 (그림과 소리 없음, 자동 플레이로 검사할 수 있다)
// 놀이 화면 좌표는 가운데가 (0,0), 가로 ±270, 세로 ±300이다
const UPGRADES = { cell: [60, 120, 200], shot: [60, 120, 200], ear: [60, 120] };
const freshUp = () => ({ cell: 0, shot: 0, ear: 0 });
const BUGS = [['목따끔균', '#ff7a8a'], ['배탈균', '#8fce4f'], ['귀앵앵균', '#ffb03a'], ['콧물 바이러스', '#5cc3f0'], ['콜록 바이러스', '#b48cf2'], ['가시균', '#f0604f'], ['열펄펄 바이러스', '#ff8a3d'], ['대왕 바이러스', '#7d5be0']];
// spot: 아픈 곳, games: 몸속 놀이, bug: 도감 번호
const CASES = {
  throat: { say: '목이 따끔해요', spot: [0, -84], games: ['germ'], bug: 0 }, tummy: { say: '배가 꾸르륵 아파요', spot: [0, 62], games: ['germ'], bug: 1 }, ear: { say: '귀가 앵앵 울려요', spot: [86, -170], games: ['germ'], bug: 2 },
  heart: { say: '가슴이 두근두근해요', spot: [26, -18], games: ['beat'] }, arm: { say: '팔이 아파요', spot: [-104, 18], games: ['bone'], bone: 'arm' }, leg: { say: '다리가 아파요', spot: [36, 190], games: ['bone'], bone: 'leg' },
  nose: { say: '콧물이 줄줄 나요', spot: [0, -152], games: ['shoot'], bug: 3 }, lung: { say: '콜록콜록 기침해요', spot: [-30, -24], games: ['shoot'], bug: 4 }, fall: { say: '넘어져서 온몸이 아파요', spot: [0, 62], games: ['bone'], bone: 'body' },
  run: { say: '달리다가 넘어졌어요', spot: [36, 190], games: ['bone', 'beat'], bone: 'leg' }, cold: { say: '목도 코도 아파요', spot: [0, -84], games: ['germ', 'shoot'], bug: 3 }, fever: { say: '몸이 뜨거워요', spot: [0, -222], games: ['shoot', 'germ'], bug: 6 }, king: { say: '으으, 너무 힘들어요', spot: [-30, -24], games: ['shoot'], bug: 7, boss: true }
};
// need: 필요한 하트, tell: 아픈 곳을 말해 줌, germs: 세균 수, v: 빠르기, spiky: 가시 세균 비율, virus: 바이러스 수, period: 심장 박자(초)
const DAYS = [
  { name: '백혈구 출동', time: 70, need: 3, list: ['throat', 'tummy'], tell: true, germs: 6, v: 34, spiky: 0, virus: 8, period: 1.15, hint: '청진기로 아픈 곳을 찾아요' },
  { name: '두근두근 심장', time: 72, need: 3, list: ['heart', 'ear'], tell: true, germs: 8, v: 42, spiky: 0, virus: 8, period: 1.1, hint: '박자에 맞춰 톡!' },
  { name: '뼈를 맞춰요', time: 95, need: 4, list: ['arm', 'throat', 'leg'], tell: true, germs: 9, v: 48, spiky: 0, virus: 9, period: 1.05, hint: '뼈를 그림자에 맞춰요' },
  { name: '항체 발사', time: 95, need: 4, list: ['nose', 'arm', 'lung'], tell: true, germs: 9, v: 52, spiky: 0, virus: 12, period: 1.05, hint: '좌우로 움직이면 저절로 쏴요' },
  { name: '가시 세균', time: 95, need: 5, list: ['tummy', 'heart', 'ear'], tell: true, germs: 10, v: 56, spiky: .4, virus: 13, period: 1, bug: 5, hint: '가시가 들어갔을 때 잡아요' },
  { name: '말 못 하는 아기', time: 100, need: 5, list: ['lung', 'throat', 'leg'], tell: false, germs: 11, v: 60, spiky: .2, virus: 14, period: .95, hint: '소리를 듣고 아픈 곳을 찾아요' },
  { name: '바쁜 병원', time: 125, need: 5, list: ['run', 'cold', 'ear'], tell: true, germs: 11, v: 64, spiky: .25, virus: 15, period: .92, hint: '두 군데가 아픈 환자도 있어요' },
  { name: '온몸 엑스레이', time: 110, need: 5, list: ['fall', 'heart', 'nose'], tell: false, germs: 12, v: 68, spiky: .25, virus: 16, period: .88, hint: '뼈가 다섯 조각이에요' },
  { name: '열이 펄펄', time: 130, need: 5, list: ['fever', 'arm', 'cold'], tell: true, germs: 12, v: 72, spiky: .3, virus: 17, period: .86, hint: '몸속 군대와 힘을 합쳐요' },
  { name: '대왕 바이러스', time: 130, need: 5, list: ['tummy', 'run', 'king'], tell: true, germs: 13, v: 76, spiky: .3, virus: 16, period: .82, hint: '마지막 환자를 도와주세요!' }
];
const POOL = ['throat', 'heart', 'nose', 'leg', 'fever', 'ear', 'fall', 'lung', 'tummy', 'run', 'cold', 'arm'];
function dayOf(n) {
  if (n <= DAYS.length) return DAYS[n - 1];
  const k = n - DAYS.length, at = i => POOL[(k * 5 + i * 5) % 12];
  return { ...DAYS[9], name: `끝없는 진료 ${k}`, list: k % 5 ? [at(0), at(1), at(2)] : [at(0), at(1), 'king'], tell: k % 3 !== 0, time: Math.max(105, 130 - k), v: Math.min(100, 76 + k), germs: Math.min(18, 13 + (k >> 2)), virus: Math.min(24, 16 + (k >> 2)), hint: '오늘도 환자가 기다려요' };
}
function seeded(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ── 뼈: [모양, x, y, 길이, 굵기] ──
const BONES = {
  arm: [['long', 0, -165, 190, 30], ['long', -22, 40, 170, 18], ['long', 22, 40, 170, 18], ['hand', 0, 190, 110, 90]],
  leg: [['long', 0, -170, 200, 34], ['cap', 0, -38, 50, 50], ['long', 0, 78, 170, 26], ['foot', 22, 212, 70, 120]],
  body: [['skull', 0, -222, 110, 110], ['ribs', -66, -58, 150, 110], ['spine', 0, 0, 250, 36], ['ribs2', 66, -58, 150, 110], ['pelvis', 0, 178, 90, 170]]
};
const same = (a, b) => a[0] === b[0] && a[3] === b[3];

// ── 하루 ──
function newDay(n, up = freshUp(), rng = Math.random, ease = 0) { // ease: 같은 날 진 횟수. 질 때마다 쉬워진다
  const c = dayOf(n), e = Math.min(3, ease), s = { n, up, rng, cfg: { ...c, need: Math.max(c.list.length - 1, c.need - e), time: Math.round(c.time * (1 + e * .15)) }, t: 0, hearts: 0, served: 0, money: 0, hold: null, ev: [], end: null, met: [] };
  s.left = s.cfg.time; newPatient(s); return s;
}
function newPatient(s) { s.sick = CASES[s.cfg.list[s.served]]; s.look = Math.floor(s.rng() * 6); s.steps = ['find', ...s.sick.games]; s.si = 0; s.marks = []; s.phase = 'work'; s.at = 0; openGame(s); }
function openGame(s) {
  const c = s.cfg, r = s.rng, k = s.steps[s.si], p = s.now = { k, t: 0, bad: 0 }; s.hold = null;
  if (k === 'find') { p.x = 190; p.y = 230; p.heat = 0; p.charge = 0; }
  if (k === 'germ') { p.cell = { x: 0, y: 0, r: 36 + s.up.cell * 6 }; p.total = c.germs; p.stun = 0; p.germs = Array.from({ length: c.germs }, (_, i) => { const a = i * 2.4 + r(), d = 130 + r() * 100; return { x: Math.cos(a) * d, y: Math.sin(a) * d, a: r() * 6.3, r: 21 + r() * 6, spiky: r() < c.spiky, ph: r() * 3 }; }); }
  if (k === 'beat') { p.n = 8; p.i = 0; p.t0 = 2; p.P = c.period; p.sc = []; }
  if (k === 'bone') { p.slots = BONES[s.sick.bone]; const o = p.slots.map((_, i) => i).sort(() => r() - .5); p.put = p.slots.map(() => false); p.pieces = p.slots.map((b, i) => { const q = o.indexOf(i), side = q % 2 ? 1 : -1; return { i, x: side * 192, y: -195 + (q >> 1) * 195, hx: side * 192, hy: -195 + (q >> 1) * 195, on: -1 }; }); }
  if (k === 'shoot') { p.x = 0; p.want = 0; p.cool = .5; p.shots = []; p.virus = []; p.total = s.sick.boss ? 6 : c.virus; p.made = 0; p.gone = 0; p.spawn = .4; p.leak = 0; p.boss = s.sick.boss ? { x: 0, y: -210, hp: 26, max: 26, drop: 2.5 } : null; }
}
const grade = v => v >= .85 ? 3 : v >= .55 ? 2 : 1;
function done(s, v) {
  v = Math.max(.2, Math.min(1, v - s.now.bad)); if (s.now.k !== 'find') s.marks.push(v); s.hold = null; s.ev.push({ k: 'game', what: s.now.k, g: grade(v) });
  if (++s.si < s.steps.length) return openGame(s);
  const m = s.marks.reduce((a, b) => a + b) / s.marks.length, h = grade(m); s.hearts += h; s.served++; s.money += 10 + h * 8; s.phase = 'bye'; s.at = 2.2; s.got = h; s.now = { k: 'none', t: 0, bad: 0 };
  if (s.sick.bug !== undefined) s.met.push(s.sick.bug); if (s.cfg.bug !== undefined) s.met.push(s.cfg.bug); s.ev.push({ k: 'cured', h });
}
// ── 손가락 ──
function down(s, x, y) {
  const p = s.now; if (s.phase !== 'work' || s.end) return; s.hold = { x, y };
  if (p.k === 'beat') { if (p.i >= p.n) return; const e = Math.abs(p.t - p.t0 - p.i * p.P); if (e > .36) return; const q = e <= .1 ? 1 : e <= .2 ? .75 : .5; p.sc.push(q); p.i++; s.ev.push({ k: 'tap', q }); }
  if (p.k === 'bone') { const a = p.pieces.filter(b => b.on < 0).map(b => ({ b, d: Math.hypot(b.x - x, b.y - y) })).sort((a, b) => a.d - b.d)[0]; if (a && a.d < 100) { s.hold.b = a.b; s.ev.push({ k: 'grab' }); } }
  move(s, x, y);
}
function move(s, x, y) { const h = s.hold; if (!h) return; h.x = x; h.y = y; const p = s.now; if (p.k === 'find') { p.x = x; p.y = y; } if (h.b) { h.b.x = x; h.b.y = y; } if (p.k === 'shoot') p.want = Math.max(-235, Math.min(235, x)); }
function up(s) {
  const h = s.hold, p = s.now; s.hold = null; if (!h || !h.b) return; const b = h.b, me = p.slots[b.i];
  const j = p.slots.findIndex((q, i) => !p.put[i] && same(q, me) && Math.hypot(q[1] - b.x, q[2] - b.y) < 72);
  if (j >= 0) { b.on = j; b.x = p.slots[j][1]; b.y = p.slots[j][2]; p.put[j] = true; s.ev.push({ k: 'snap', x: b.x, y: b.y }); if (p.put.every(Boolean)) done(s, 1 - Math.max(0, p.t - 4 - p.put.length * 2.4) / 32); return; }
  if (Math.abs(b.x) < 120) { p.bad += .04; s.ev.push({ k: 'back' }); } b.x = b.hx; b.y = b.hy;
}
// ── 시간 ──
function step(s, dt) {
  if (s.end) return; s.t += dt;
  if (s.phase === 'bye') { s.at -= dt; if (s.at <= 0) { if (s.served >= s.cfg.list.length) s.end = s.hearts >= s.cfg.need ? 'win' : 'lose'; else { newPatient(s); s.ev.push({ k: 'enter' }); } } return; }
  s.left -= dt; const p = s.now, h = s.hold; p.t += dt;
  if (p.k === 'find') {
    const d = Math.hypot(p.x - s.sick.spot[0], p.y - s.sick.spot[1]); p.heat = h ? Math.max(0, 1 - d / 330) : 0; p.charge = h && d < 46 + s.up.ear * 12 ? p.charge + dt / .7 : Math.max(0, p.charge - dt * 2);
    if (p.charge >= 1) { s.ev.push({ k: 'found' }); done(s, 1); }
  } else if (p.k === 'germ') germStep(s, p, h, dt);
  else if (p.k === 'beat') { if (p.i < p.n && p.t - p.t0 - p.i * p.P > .36) { p.i++; p.sc.push(.15); s.ev.push({ k: 'skip' }); } const b = Math.floor((p.t - p.t0) / p.P); if (b !== p.last && b >= 0) { p.last = b; s.ev.push({ k: 'thump' }); } if (p.i >= p.n && (p.out = (p.out || 0) + dt) > .5) done(s, p.sc.reduce((a, b) => a + b) / p.n); }
  else if (p.k === 'shoot') shootStep(s, p, dt);
  if (s.left <= 0 && !s.end) s.end = s.hearts >= s.cfg.need ? 'win' : 'lose';
}
const spikesOut = (g, t) => g.spiky && (t + g.ph) % 3 < 1.3;
function germStep(s, p, h, dt) {
  const c = p.cell; p.stun = Math.max(0, p.stun - dt);
  if (h && !p.stun) { const dx = h.x - c.x, dy = h.y - c.y, d = Math.hypot(dx, dy), m = Math.min(d, (620 + s.up.cell * 60) * dt); if (d > 1) { c.x += dx / d * m; c.y += dy / d * m; } }
  c.x = Math.max(-245, Math.min(245, c.x)); c.y = Math.max(-275, Math.min(275, c.y));
  p.germs = p.germs.filter(g => {
    const dx = g.x - c.x, dy = g.y - c.y, d = Math.hypot(dx, dy) || 1; g.a += (s.rng() - .5) * 5 * dt; if (d < 120) { const want = Math.atan2(dy, dx); g.a += Math.sin(want - g.a) * 4 * dt; }
    const v = s.cfg.v * (d < 120 ? 1.6 : 1); g.x += Math.cos(g.a) * v * dt; g.y += Math.sin(g.a) * v * dt; if (Math.abs(g.x) > 235) { g.x = Math.sign(g.x) * 235; g.a = Math.PI - g.a; } if (Math.abs(g.y) > 262) { g.y = Math.sign(g.y) * 262; g.a = -g.a; }
    if (d > c.r + g.r * .5) return true;
    if (spikesOut(g, p.t)) { if (!p.stun) { p.stun = .45; p.bad += .03; c.x -= dx / d * 46; c.y -= dy / d * 46; s.ev.push({ k: 'ouch', x: c.x, y: c.y }); } return true; }
    c.r = Math.min(72, c.r + 2.4); s.ev.push({ k: 'eat', x: g.x, y: g.y, r: c.r }); return false;
  });
  if (!p.germs.length) done(s, 1 - Math.max(0, p.t - 5 - p.total * 1.05) / 28);
}
function shootStep(s, p, dt) {
  const r = s.rng, V = s.cfg.v; p.x += Math.max(-700 * dt, Math.min(700 * dt, p.want - p.x)); p.cool -= dt;
  if (p.cool <= 0 && s.hold) { p.cool = .3 - s.up.shot * .045; p.shots.push({ x: p.x, y: 215 }); s.ev.push({ k: 'pew' }); }
  p.spawn -= dt; if (p.made < p.total && p.spawn <= 0 && !p.boss) { p.spawn = 13 / (s.cfg.virus + 3); p.made++; p.virus.push({ x: (r() - .5) * 400, y: -330, ph: r() * 6, hp: 1 }); }
  const b = p.boss; if (b) { b.x = Math.sin(p.t * .8) * 150; b.drop -= dt; if (b.drop <= 0) { b.drop = 2.6; p.virus.push({ x: b.x, y: b.y + 50, ph: r() * 6, hp: 1 }); } }
  p.shots.forEach(q => q.y -= 640 * dt); p.virus.forEach(q => { q.y += (V * .7 + 24) * dt; q.x += Math.sin(p.t * 2 + q.ph) * 30 * dt; q.x = Math.max(-235, Math.min(235, q.x)); });
  p.shots = p.shots.filter(q => { const hit = p.virus.find(o => Math.hypot(o.x - q.x, o.y - q.y) < 42); if (hit) { hit.hp--; p.gone++; s.ev.push({ k: 'hit', x: hit.x, y: hit.y }); p.virus = p.virus.filter(o => o.hp > 0); return false; } if (b && b.hp > 0 && Math.hypot(b.x - q.x, b.y - q.y) < 78) { b.hp--; s.ev.push({ k: 'boom', x: q.x, y: q.y, hp: b.hp }); return false; } return q.y > -340; });
  p.virus = p.virus.filter(q => { if (q.y < 262) return true; p.bad += .07; p.leak++; s.ev.push({ k: 'leak', x: q.x }); return false; });
  if (b ? b.hp <= 0 : p.made >= p.total && !p.virus.length) { if (b) s.ev.push({ k: 'king', x: b.x, y: b.y }); done(s, 1); }
}
const starsOf = s => s.end !== 'win' ? 0 : 1 + (s.hearts >= Math.ceil(s.cfg.list.length * 2.3)) + (s.hearts >= s.cfg.list.length * 3);
const payOf = s => s.money + starsOf(s) * 10;
if (typeof module !== 'undefined') module.exports = { CASES, BUGS, BONES, DAYS, UPGRADES, freshUp, dayOf, seeded, newDay, down, move, up, step, spikesOut, starsOf, payOf };
