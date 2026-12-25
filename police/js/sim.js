// 경찰 게임의 규칙만 담은 계산부 (그림과 소리 없음, 자동 플레이로 검사할 수 있다)
const COLS = 7, ROWS = 5, DX = [1, 0, -1, 0], DY = [0, 1, 0, -1]; // 방향: 0 오른쪽, 1 아래, 2 왼쪽, 3 위
const nodeX = n => 90 + 170 * (n % COLS), nodeY = n => 128 + 116 * Math.floor(n / COLS), back = d => (d + 2) % 4;
const SPEED = 235, UPGRADES = { engine: [60, 120, 200], siren: [60, 120, 200], block: [90, 180] };
const freshUp = () => ({ engine: 0, siren: 0, block: 0 });
// need: 잡을 도둑 수, same: 동시에 나오는 수, v: 도둑 빠르기, cars: 일반 차, cut: 없앤 길의 수
const STAGES = [
  { name: '첫 순찰', time: 50, need: 2, same: 1, v: 138, cars: 0, cut: 6, hint: '손가락을 밀어서 운전해요' },
  { name: '막히는 길', time: 60, need: 3, same: 1, v: 158, cars: 5, cut: 6, hint: '길을 톡! 바리케이드로 막아요' },
  { name: '몽타주 수사', line: 'memory', rounds: 5, people: 12, sec: 14, move: 26, hint: '얼굴을 잘 외워요!' },
  { name: '기름 도둑', time: 60, need: 3, same: 2, v: 165, oil: true, cars: 4, cut: 7, hint: '기름을 밟으면 미끄러져요' },
  { name: '정전된 밤', time: 65, need: 4, same: 2, v: 170, night: true, cars: 3, cut: 7, hint: '번쩍이는 곳에 도둑이 있어요' },
  { name: '변장한 도둑', time: 65, need: 3, same: 1, v: 172, hide: true, cars: 9, cut: 6, hint: '아래 그림과 똑같은 차를 찾아요' },
  { name: '대왕 트럭', time: 65, need: 1, same: 1, v: 172, boss: 4, cars: 4, cut: 6, hint: '대왕 트럭은 네 번 잡아야 해요!' },
  { name: '단서 추리', line: 'clue', rounds: 5, people: 15, sec: 24, move: 0, hint: '목격자의 말을 모두 만족하는 사람!' },
  { name: '삼총사', time: 65, need: 6, same: 3, v: 176, cars: 5, cut: 7, hint: '세 명을 한꺼번에! 연속 검거를 노려요' },
  { name: '대도 검거', time: 75, need: 3, same: 3, v: 176, oil: true, night: true, boss: 3, cars: 4, cut: 7, hint: '도시에서 가장 유명한 도둑이 나타났다!' }
];
function stageOf(n) {
  if (n <= STAGES.length) return STAGES[n - 1];
  const k = n - STAGES.length, a = k % 5;
  if (a === 0) return k % 10 ? { ...STAGES[2], name: `특별 몽타주 ${k / 5}`, people: 18, sec: 12, move: 40 } : { ...STAGES[7], name: `특별 추리 ${k / 5}`, people: 18, sec: 18 };
  const v = Math.min(205, 178 + k);
  return { time: Math.max(55, 72 - k * .5), need: 5 + Math.min(2, k >> 3), same: 3, v, cars: 5, cut: 7, oil: a === 1 || a === 4, night: a === 2, hide: a === 3, name: `끝없는 순찰 ${k}`, hint: ['', '기름 조심!', '불이 꺼졌어요!', '변장한 도둑을 찾아요', '도둑이 더 빨라졌어요!'][a], ...(a === 3 ? { same: 1, need: 4, cars: 9 } : {}) };
}
function seeded(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ── 도시 길 ──
function makeCity(n, cut) {
  const N = COLS * ROWS, adj = Array.from({ length: N }, (_, i) => [i % COLS < COLS - 1 ? i + 1 : -1, i + COLS < N ? i + COLS : -1, i % COLS ? i - 1 : -1, i >= COLS ? i - COLS : -1]);
  const r = seeded(n * 97 + 5), deg = i => adj[i].filter(m => m >= 0).length;
  const joined = () => { const q = [0], seen = new Set(q); while (q.length) for (const m of adj[q.pop()]) if (m >= 0 && !seen.has(m)) { seen.add(m); q.push(m); } return seen.size === N; };
  for (let k = 0, tries = 0; k < cut && tries < 300; tries++) {
    const a = Math.floor(r() * N), d = Math.floor(r() * 2), b = adj[a][d]; if (b < 0 || deg(a) < 4 && deg(b) < 4 || deg(a) < 3 || deg(b) < 3) continue;
    adj[a][d] = adj[b][back(d)] = -1; if (joined()) k++; else { adj[a][d] = b; adj[b][back(d)] = a; }
  }
  const D = adj.map((_, i) => adj.map((_, j) => i === j ? 0 : 1e6)), edges = [];
  adj.forEach((e, a) => e.forEach((b, d) => { if (b >= 0) { D[a][b] = lenOf(d); if (d < 2) edges.push({ a, b, d }); } }));
  for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) D[i][j] = Math.min(D[i][j], D[i][k] + D[k][j]);
  return { adj, D, edges };
}
const lenOf = d => d % 2 ? 116 : 170;

// 차: 교차로 n에서 d 방향으로 p만큼 간 곳. d가 -1이면 교차로에 서 있다
const posOf = c => c.d < 0 ? { x: nodeX(c.n), y: nodeY(c.n) } : { x: nodeX(c.n) + DX[c.d] * c.p, y: nodeY(c.n) + DY[c.d] * c.p };
const headOf = (s, c) => c.d < 0 ? c.n : s.city.adj[c.n][c.d];
function turnBack(s, c) { if (c.d < 0) return; const m = headOf(s, c); c.p = lenOf(c.d) - c.p; c.n = m; c.d = back(c.d); }
function go(s, c, dist, choose) {
  if (c.d < 0) { c.d = choose(c.n); c.p = 0; if (c.d < 0) return; }
  c.p += dist;
  while (c.d >= 0 && c.p >= lenOf(c.d)) { const rest = c.p - lenOf(c.d); c.n = headOf(s, c); c.from = c.d; c.d = choose(c.n); c.p = c.d < 0 ? 0 : rest; }
}
// 차 c에서 교차로 m까지의 거리
const toNode = (s, c, m) => c.d < 0 ? s.city.D[c.n][m] : Math.min(c.p + s.city.D[c.n][m], lenOf(c.d) - c.p + s.city.D[headOf(s, c)][m]);
const gap = (a, b) => { const p = posOf(a), q = posOf(b); return Math.hypot(p.x - q.x, p.y - q.y); };
const blockAt = (s, n, d) => s.blocks.find(b => b.a === n && b.d === d || b.b === n && back(b.d) === d);

function newChase(n, up = freshUp(), rng = Math.random) {
  const cfg = stageOf(n), city = makeCity(n, cfg.cut);
  const s = { n, cfg, city, up, rng, t: 0, left: cfg.time, me: { n: 24, d: -1, p: 0, face: 3, want: -1, spin: 0 }, thieves: [], cars: [], blocks: [], oils: [], gems: [],
    stock: 2 + up.block, stockT: 0, siren: 50, sirenT: 0, made: 0, caught: 0, gem: 0, combo: 0, comboT: 0, best: 0, spawnT: 0, ev: [], end: null };
  const looks = [0, 1, 2, 3, 4, 5].flatMap(c => [0, 1, 2].map(r => ({ color: c, roof: r })));
  s.target = looks[Math.floor(rng() * looks.length)];
  const rest = looks.filter(l => l !== s.target), like = rest.filter(l => l.color === s.target.color || l.roof === s.target.roof);
  for (let i = 0; i < cfg.cars; i++) { const pool = cfg.hide ? like : rest; s.cars.push({ n: Math.floor(rng() * city.adj.length), d: -1, p: 0, v: 62 + rng() * 25, aside: 0, ...pool[Math.floor(rng() * pool.length)] }); }
  while (s.thieves.length < cfg.same) spawn(s);
  return s;
}
function spawn(s) {
  const far = s.city.adj.map((_, i) => i).filter(i => toNode(s, s.me, i) > 430 && !s.thieves.some(t => t.n === i)), boss = s.cfg.boss && s.made === s.cfg.need - 1;
  s.thieves.push({ n: far[Math.floor(s.rng() * far.length)], d: -1, p: 0, v: s.cfg.v * (boss ? .95 : .95 + s.rng() * .1), kind: boss ? 'boss' : s.cfg.oil && s.made % 2 === 0 ? 'oil' : s.cfg.hide ? 'hide' : 'normal', hp: boss ? s.cfg.boss : 1, safe: 0, boost: 0, look: s.made % 3, dropT: 2 + s.rng() * 2, oilT: 2.5, thinkT: 0, run: !s.cfg.hide });
  s.made++;
}
function steer(s, d) {
  const c = s.me; c.want = d;
  if (c.d >= 0 && d === back(c.d) && c.spin <= 0) { turnBack(s, c); s.ev.push({ k: 'turn' }); }
}
function siren(s) { if (s.siren < 100 || s.sirenT > 0) { s.ev.push({ k: 'no' }); return false; } s.siren = 0; s.sirenT = 3.4 + s.up.siren * .7; s.ev.push({ k: 'siren' }); return true; }
// 누른 곳에서 가장 가까운 길을 막는다
function edgeNear(s, x, y) {
  let best = null, bd = 52;
  s.city.edges.forEach(e => { const L = lenOf(e.d), u = Math.max(0, Math.min(L, (x - nodeX(e.a)) * DX[e.d] + (y - nodeY(e.a)) * DY[e.d])), q = Math.hypot(nodeX(e.a) + DX[e.d] * u - x, nodeY(e.a) + DY[e.d] * u - y) + Math.abs(u - L / 2) * .1; if (q < bd) { bd = q; best = e; } });
  return best;
}
function block(s, e) {
  if (!e) return false;
  if (!s.stock || blockAt(s, e.a, e.d)) { s.ev.push({ k: 'no' }); return false; }
  s.stock--; const b = { ...e, t: 7, x: (nodeX(e.a) + nodeX(e.b)) / 2, y: (nodeY(e.a) + nodeY(e.b)) / 2 }; s.blocks.push(b); s.ev.push({ k: 'block', x: b.x, y: b.y }); return true;
}

function flee(s, t, node) { // 순찰차에서 가장 먼 쪽을 고른다. 막힌 길은 피한다
  const c = s.me; let best = -1, top = -1e9;
  s.city.adj[node].forEach((m, d) => {
    if (m < 0 || blockAt(s, node, d)) return;
    const pm = toNode(s, c, m); let v = pm + s.rng() * 130;
    if (pm < lenOf(d) + 25) v -= 500;
    if (t.from >= 0 && d === back(t.from)) v -= 90;
    if (s.city.adj[m].every((k, e) => k < 0 || e === back(d) || blockAt(s, m, e))) v -= 260;
    if (v > top) { top = v; best = d; }
  });
  return best;
}
const wander = (s, c, node) => { const a = s.city.adj[node].map((m, d) => m >= 0 && !(c.from >= 0 && d === back(c.from)) ? d : -1).filter(d => d >= 0); return a[Math.floor(s.rng() * a.length)]; };

function step(s, dt) {
  if (s.end) return;
  s.t += dt; s.left -= dt;
  const c = s.me;
  if (s.sirenT > 0) s.sirenT -= dt; else if (s.siren < 100) { s.siren = Math.min(100, s.siren + dt * (4 + s.up.siren)); if (s.siren >= 100) s.ev.push({ k: 'ready' }); }
  const max = 2 + s.up.block; if (s.stock < max) { s.stockT += dt; if (s.stockT > 6) { s.stockT = 0; s.stock++; s.ev.push({ k: 'stock' }); } }
  if (s.comboT > 0) { s.comboT -= dt; if (s.comboT <= 0) s.combo = 0; }
  s.blocks.forEach(b => b.t -= dt); s.blocks = s.blocks.filter(b => b.t > 0);
  s.oils.forEach(o => o.t -= dt); s.oils = s.oils.filter(o => o.t > 0);
  s.gems.forEach(o => o.t -= dt); s.gems = s.gems.filter(o => o.t > 0);
  // 일반 차: 사이렌을 켜면 길가로 비킨다
  let slow = false;
  s.cars.forEach(k => { const near = gap(k, c) < 38; k.aside += ((s.sirenT > 0 && gap(k, c) < 170 ? 1 : 0) - k.aside) * Math.min(1, dt * 8); go(s, k, k.v * (1 - k.aside) * dt, n => wander(s, k, n)); if (near && s.sirenT <= 0) slow = true; });
  if (slow && !s.slow) s.ev.push({ k: 'honk' }); s.slow = slow;
  // 순찰차
  if (c.spin > 0) c.spin -= dt;
  else {
    go(s, c, SPEED * (1 + s.up.engine * .06) * (s.sirenT > 0 ? 1.5 : 1) * (slow ? .5 : 1) * dt, n => {
      const a = s.city.adj[n]; if (c.want >= 0 && a[c.want] >= 0) return c.want;
      const f = c.from ?? -1; if (f < 0) return -1; if (a[f] >= 0) return f;
      const o = a.map((m, d) => m >= 0 && d !== back(f) ? d : -1).filter(d => d >= 0); return o.length === 1 ? o[0] : -1; // 굽은 길은 저절로 따라간다
    });
    if (c.d >= 0) c.face = c.d;
  }
  const p = posOf(c), hit = o => Math.hypot(o.x - p.x, o.y - p.y) < 32;
  s.oils = s.oils.filter(o => { if (!hit(o) || o.t > 7.3) return true; if (s.sirenT <= 0) { c.spin = .9; s.ev.push({ k: 'spin' }); } return false; });
  s.gems = s.gems.filter(o => { if (!hit(o)) return true; s.gem++; s.siren = Math.min(100, s.siren + (s.sirenT > 0 ? 0 : 9)); s.ev.push({ k: 'gem', x: o.x, y: o.y }); return false; });
  // 도둑
  for (const t of s.thieves) {
    t.safe -= dt; t.boost -= dt; t.thinkT -= dt; const near = gap(t, c);
    if (!t.run && near < 190) { t.run = true; s.ev.push({ k: 'found', ...posOf(t) }); }
    if (t.run && t.d >= 0 && t.thinkT <= 0) {
      const m = headOf(s, t), L = lenOf(t.d), ahead = toNode(s, c, m), wall = blockAt(s, t.n, t.d), behind = toNode(s, c, t.n);
      if (wall && t.p < L / 2 - 8 || ahead < L - t.p + 30 && ahead < 240 && behind > t.p + 40) { turnBack(s, t); t.thinkT = .55; }
    }
    const v = !t.run ? 75 : t.v * (t.boost > 0 ? 1.55 : 1), wall = t.d >= 0 && blockAt(s, t.n, t.d), stop = wall && t.p < lenOf(t.d) / 2 && t.p + v * dt >= lenOf(t.d) / 2 - 24;
    if (!stop) go(s, t, v * dt, n => t.run ? flee(s, t, n) : wander(s, t, n));
    const q = posOf(t);
    if (t.run) { t.dropT -= dt; if (t.dropT <= 0) { t.dropT = 1.9; s.gems.push({ ...q, t: 9 }); } if (t.kind !== 'normal' && t.kind !== 'hide' && s.cfg.oil) { t.oilT -= dt; if (t.oilT <= 0) { t.oilT = 3.6; s.oils.push({ ...q, t: 8 }); s.ev.push({ k: 'oil' }); } } }
    if (t.safe <= 0 && c.spin <= 0 && Math.hypot(q.x - p.x, q.y - p.y) < 36) {
      if (--t.hp > 0) { t.safe = 1.6; t.boost = 1.6; s.ev.push({ k: 'bump', ...q, hp: t.hp }); for (let i = 0; i < 2; i++) s.gem++; }
      else { t.out = true; s.caught++; s.combo++; s.comboT = 7; s.best = Math.max(s.best, s.combo); s.siren = Math.min(100, s.siren + 25); s.ev.push({ k: 'catch', ...q, combo: s.combo, kind: t.kind }); s.spawnT = .8; }
    }
  }
  s.thieves = s.thieves.filter(t => !t.out);
  if (s.caught >= s.cfg.need) { s.end = 'win'; return; }
  if (s.thieves.length < s.cfg.same && s.made < s.cfg.need) { s.spawnT -= dt; if (s.spawnT <= 0) { spawn(s); s.ev.push({ k: 'spawn' }); } }
  if (s.left <= 0) s.end = 'lose';
}
const starsOf = s => s.end !== 'win' ? 0 : 1 + (s.left >= s.cfg.time * .25) + (s.left >= s.cfg.time * .5);
const payOf = s => s.gem * 2 + s.caught * 10 + (s.end === 'win' ? 10 + starsOf(s) * 10 : 0);

// ── 수사: 사람 속에서 범인 찾기 ──
const LOOK = { hat: 4, glass: 3, shirt: 5, mus: 2 };
const SAY = {
  hat: [['모자를 안 썼어요', '모자를 썼어요'], ['야구 모자를 썼어요', '야구 모자는 아니에요'], ['털모자를 썼어요', '털모자는 아니에요'], ['밀짚모자를 썼어요', '밀짚모자는 아니에요']],
  glass: [['안경을 안 썼어요', '안경을 썼어요'], ['동그란 안경을 썼어요', '동그란 안경은 아니에요'], ['까만 안경을 썼어요', '까만 안경은 아니에요']],
  shirt: ['빨간', '노란', '파란', '초록', '보라'].map(c => [`${c} 옷이에요`, `${c} 옷은 아니에요`]),
  mus: [['콧수염이 없어요', '콧수염이 있어요'], ['콧수염이 있어요', '콧수염이 없어요']]
};
const fits = (p, c) => c.no ? p[c.key] !== c.v : p[c.key] === c.v;
function newLine(n, rng = Math.random) { const s = { n, cfg: stageOf(n), rng, t: 0, round: 0, lives: 3, found: 0, best: 0, ev: [], end: null }; newRound(s); return s; }
function newRound(s) {
  const any = m => Math.floor(s.rng() * m), man = () => ({ hat: any(4), glass: any(3), shirt: any(5), mus: any(2), hair: any(4), skin: any(3) }), other = (k, v) => (v + 1 + any(LOOK[k] - 1)) % LOOK[k];
  const w = s.who = man(), keys = Object.keys(LOOK).sort(() => s.rng() - .5), size = Math.min(s.cfg.people + s.round, 18), crowd = [w];
  s.clues = [];
  if (s.cfg.line === 'clue') s.clues = keys.slice(0, s.round < 2 ? 3 : 4).map((key, i) => i === 1 && key !== 'mus' || i === 2 && s.round > 2 && key !== 'mus' ? { key, no: true, v: other(key, w[key]) } : { key, v: w[key] });
  while (crowd.length < size) {
    let p;
    if (s.clues.length) { p = man(); const bad = s.clues[any(s.clues.length)]; s.clues.forEach(c => { if (c !== bad && s.rng() < .85) p[c.key] = w[c.key]; }); p[bad.key] = bad.no ? bad.v : other(bad.key, w[bad.key]); }
    else { p = { ...w }; const n = s.rng() < .3 + s.round * .1 ? 1 : 2; keys.slice().sort(() => s.rng() - .5).slice(0, n).forEach(k => p[k] = other(k, w[k])); p.skin = any(3); }
    crowd.push(p);
  }
  crowd.sort(() => s.rng() - .5); s.crowd = crowd.map((p, i) => ({ ...p, me: p === w, row: i % 3, slot: Math.floor(i / 3) }));
  s.phase = s.cfg.line === 'memory' ? 'show' : 'find'; s.pt = s.phase === 'show' ? Math.max(1.6, 2.8 - s.round * .25) : 0; s.left = s.cfg.sec;
}
function placeOf(s, p) { // 줄마다 반대쪽으로 천천히 걷는다
  const per = Math.ceil(s.crowd.length / 3), W = 1200, v = (s.cfg.move * (1 + s.round * .35)) * (p.row % 2 ? -1 : 1);
  return { x: ((p.slot + .5) * W / per + v * s.t + W * 50) % W, y: 320 + p.row * 160 };
}
function stepLine(s, dt) {
  if (s.end) return; s.t += dt;
  if (s.phase === 'show') { s.pt -= dt; if (s.pt <= 0) { s.phase = 'find'; s.ev.push({ k: 'go' }); } return; }
  if (s.phase === 'gap') { s.pt -= dt; if (s.pt <= 0) { if (++s.round >= s.cfg.rounds) s.end = 'win'; else newRound(s); } return; }
  s.left -= dt; if (s.left <= 0) { s.ev.push({ k: 'late' }); lose(s); if (!s.end) { s.phase = s.cfg.line === 'memory' ? 'show' : 'find'; s.pt = 1.8; s.left = s.cfg.sec; } }
}
function lose(s) { if (--s.lives <= 0) s.end = 'lose'; }
function tapLine(s, x, y) {
  if (s.end || s.phase !== 'find') return false;
  const p = s.crowd.find(p => { const q = placeOf(s, p); return !p.off && (Math.abs(q.x - x) < 72 || s.cfg.move && Math.abs(q.x - x) > 1128) && Math.abs(q.y - y) < 76; }); if (!p) return false;
  const q = placeOf(s, p);
  if (p.me) { s.found++; s.best += s.left > s.cfg.sec / 2; s.phase = 'gap'; s.pt = 1.3; s.ev.push({ k: 'got', ...q, fast: s.left > s.cfg.sec / 2 }); return true; }
  p.off = true; s.ev.push({ k: 'wrong', ...q }); lose(s); return false;
}
const lineStars = s => s.end !== 'win' ? 0 : s.lives, linePay = s => s.found * 12 + s.best * 6 + lineStars(s) * 10;
if (typeof module !== 'undefined') module.exports = { STAGES, UPGRADES, LOOK, SAY, DX, DY, freshUp, stageOf, seeded, makeCity, newChase, step, steer, siren, block, edgeNear, starsOf, payOf, newLine, stepLine, tapLine, placeOf, fits, lineStars, posOf, headOf, toNode, gap, lenOf, back, blockAt };
