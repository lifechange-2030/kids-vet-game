// 소방관 게임의 규칙만 담은 계산부 (그림과 소리 없음, 자동 플레이로 검사할 수 있다)
const NOZZLE = { x: 268, y: 508 }, GROUND = 640, CW = 152, CH = 116;
const UPGRADES = { power: [60, 120, 200], tank: [60, 120, 200], ladder: [50, 100, 160] };

const STAGES = [
  { name: '우리 동네 집', cols: 3, rows: 2, fires: 2, people: [5, 17], waves: [8, 15, 23], size: 1, grow: 3.5, spread: .04, hint: '불을 꾹 누르고 있으면 물이 나가요!', tip: '불이 나면 먼저 밖으로 나가서 119에 전화해요.' },
  { name: '무지개 아파트', cols: 4, rows: 3, fires: 3, people: [3, 14, 25], waves: [8, 15, 22, 29], size: 3, grow: 5, spread: .07, hint: '불은 옆 창문으로 번져요!', tip: '연기는 위로 올라가요. 코와 입을 막고 몸을 낮춰 나가요.' },
  { name: '바삭 치킨집', cols: 3, rows: 2, fires: 1, oil: 3, people: [6, 18, 28], waves: [9, 16, 23, 30], size: 2, grow: 5, spread: .07, hint: '노란 기름불에는 거품!', tip: '기름불에 물을 부으면 불이 확 커져요. 진짜로 절대 안 돼요.' },
  { name: '불꽃 대장', cols: 4, rows: 2, fires: 2, people: [8, 24], waves: [], boss: 520, size: 2, grow: 4, spread: .05, hint: '지붕 위 대장을 쏴요!', tip: '소방관은 큰불 앞에서 혼자 싸우지 않아요. 늘 팀으로 움직여요.' },
  { name: '덜컹 공장', cols: 4, rows: 2, fires: 3, gas: 2, people: [6, 16, 27], waves: [8, 15, 22, 29, 36], size: 3, grow: 5.5, spread: .08, hint: '빨간 가스통에 물을 뿌려 식혀요!', tip: '가스통이 뜨거워지면 터질 수 있어요. 그래서 물로 식혀요.' },
  { name: '반짝 전자상가', cols: 4, rows: 3, fires: 2, elec: 3, people: [6, 16, 26, 35], waves: [8, 15, 22, 29, 36], size: 3, grow: 5.5, spread: .08, hint: '번개 표시! 차단기부터 톡!', tip: '전기 불에 물을 뿌리면 감전될 수 있어요. 전기부터 끊어요.' },
  { name: '구름 빌딩', cols: 4, rows: 4, fires: 4, people: [3, 10, 17, 24, 31, 38], waves: [7, 13, 19, 25, 31, 37], size: 4, grow: 5.5, spread: .08, hint: '사람이 먼저예요!', tip: '불이 나면 엘리베이터 말고 계단으로 가요.' },
  { name: '대장의 복수', cols: 4, rows: 3, fires: 3, oil: 1, gas: 1, people: [8, 22, 36], waves: [16], boss: 650, size: 2, grow: 4, spread: .07, hint: '날아오는 불덩이도 맞힐 수 있어요!', tip: '소방관의 옷과 장비는 20kg이 넘어요. 그래서 날마다 훈련해요.' }
];
const TIPS = ['소방차가 지나갈 때 길을 비켜 주면 사람을 구할 수 있어요.', '소화기는 안전핀을 뽑고 불의 아래쪽을 향해 쏴요.', '구급차도 소방서에서 출동해요. 전화번호는 똑같이 119예요.'];

// 9판부터는 무작위로 섞고 조금씩 어려워진다
function stageOf(n, rng = Math.random) {
  if (n <= STAGES.length) return STAGES[n - 1];
  const k = n - STAGES.length, some = m => Math.floor(rng() * (m + 1));
  return { name: `특급 출동 ${k}`, cols: 4, rows: 3, fires: 3 + Math.min(2, Math.floor(k / 3)), oil: some(2), gas: some(1), elec: some(2), boss: k % 3 === 0 ? Math.min(1000, 520 + k * 35) : 0,
    people: [4, 13, 22, 31].slice(0, 3 + (k > 3)), waves: k % 3 === 0 ? [14] : [7, 13, 19, 25, 31, 37], size: k % 3 === 0 ? 2 : 4, grow: k % 3 === 0 ? 4 : Math.min(7, 5.5 + k * .12), spread: k % 3 === 0 ? .05 : Math.min(.12, .08 + k * .004), hint: '특급 출동! 침착하게!', tip: TIPS[k % TIPS.length] };
}

// ── 출동 운전 ──
const LANES = [350, 470, 590];
function newDrive(n, rng = Math.random) {
  const things = [], gap = Math.max(520, 680 - n * 15); let open = 1;
  for (let x = 1300; x < 1300 + gap * 11; x += gap) {
    open = Math.max(0, Math.min(2, open + Math.floor(rng() * 3) - 1));
    const both = rng() < Math.min(.75, .25 + n * .08);
    const blocked = [0, 1, 2].filter(l => l !== open);
    (both ? blocked : [blocked[Math.floor(rng() * 2)]]).forEach(l => things.push({ x, lane: l, kind: rng() < .3 ? 'cone' : 'car', color: Math.floor(rng() * 5) }));
    things.push({ x: x + 20, lane: open, kind: 'coin' }, { x: x + 110, lane: open, kind: 'coin' });
  }
  return { things, y: LANES[1], pos: 0, end: 1300 + gap * 11, speed: 0, top: 720 + n * 12, hits: 0, coins: 0, slow: 0, ev: [], done: false };
}
function stepDrive(d, targetY, dt) {
  d.slow = Math.max(0, d.slow - dt);
  d.speed += ((d.slow ? 260 : d.top) - d.speed) * Math.min(1, dt * 5);
  d.pos += d.speed * dt;
  const goal = LANES.reduce((a, b) => Math.abs(b - targetY) < Math.abs(a - targetY) ? b : a), m = 1000 * dt;
  d.y += Math.max(-m, Math.min(m, goal - d.y));
  for (const o of d.things) {
    const x = o.x - d.pos;
    if (o.gone || x > 330 || x < 90 || Math.abs(LANES[o.lane] - d.y) > 62) continue;
    o.gone = true;
    if (o.kind === 'coin') { d.coins++; d.ev.push({ k: 'coin', x, y: LANES[o.lane] }); }
    else { d.hits++; d.slow = .7; o.fly = 1; d.ev.push({ k: 'crash', x, y: LANES[o.lane] }); }
  }
  if (d.pos > d.end) d.done = true;
}

// ── 화재 현장 ──
function newScene(n, up = { power: 0, tank: 0, ladder: 0 }, hits = 0, rng = Math.random) {
  const cfg = stageOf(n, rng), x0 = 1150 - cfg.cols * CW, cells = [];
  for (let r = 0; r < cfg.rows; r++) for (let c = 0; c < cfg.cols; c++)
    cells.push({ r, c, x: x0 + (c + .5) * CW, y: GROUND - (r + .5) * CH, f: 0, wet: 0, kind: 'normal', heat: 0 });
  const s = { n, cfg, up, rng, x0, roof: GROUND - cfg.rows * CH, cells, people: [], drops: [], balls: [], gas: [], t: 0, health: 100, water: 100, dry: false, emit: 0,
    combo: 0, comboT: 0, best: 0, coins: 0, heli: 0, heliT: 0, ladder: null, queue: [], fainted: 0, saved: 0, power: true, breaker: null, boss: null,
    waves: [...cfg.waves], calls: [...cfg.people], ev: [], end: null };
  const pick = shuffled(cells, rng);
  const start = 35 + Math.min(30, hits * 8);
  pick.slice(0, cfg.fires).forEach(c => { c.f = start; });
  let i = cfg.fires;
  for (let k = 0; k < (cfg.oil || 0) && i < pick.length; k++, i++) { pick[i].kind = 'oil'; pick[i].f = start; }
  for (let k = 0; k < (cfg.elec || 0) && i < pick.length; k++, i++) { pick[i].kind = 'elec'; pick[i].f = start; }
  if (cfg.elec) s.breaker = { x: x0 - 52, y: 560 };
  for (let k = 0; k < (cfg.gas || 0); k++) s.gas.push({ x: x0 - 40 - k * 74, y: 594, heat: 20, gone: false });
  if (cfg.boss) s.boss = { hp: cfg.boss, max: cfg.boss, x: x0 + cfg.cols * CW / 2, y: s.roof - 62, dir: 1, throwT: 2.5, hurt: 0 };
  return s;
}
function shuffled(a, rng) { return a.map(v => [rng(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]); }
const near = (s, a) => s.cells.filter(b => Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1);
const waiting = s => s.people.filter(p => p.state === 'wait');
const isOut = s => s.cells.every(c => c.f <= 0);

function putOut(s, c) {
  c.f = 0; c.wet = 5;
  s.combo = s.comboT > 0 ? s.combo + 1 : 1; s.comboT = 3.2; s.best = Math.max(s.best, s.combo);
  s.coins += Math.min(5, s.combo); s.heli = Math.min(100, s.heli + 11);
  s.ev.push({ k: 'out', x: c.x, y: c.y, combo: s.combo });
}
function hit(s, x, y, tool) {
  const pow = 1.55 * (1 + s.up.power * .28);
  if (s.boss && Math.hypot(x - s.boss.x, y - s.boss.y) < 92) {
    s.boss.hp -= pow * (tool === 'foam' ? .7 : 1); s.boss.hurt = .15;
    if (s.boss.hp <= 0) { s.ev.push({ k: 'bossOut', x: s.boss.x, y: s.boss.y }); s.coins += 25; s.boss = null; }
    return;
  }
  for (const g of s.gas) if (!g.gone && Math.hypot(x - g.x, y - g.y) < 58) { g.heat = Math.max(0, g.heat - 2.4); return; }
  const c = s.cells.find(c => Math.abs(c.x - x) <= CW / 2 && Math.abs(c.y - y) <= CH / 2);
  if (!c) return;
  if (c.f <= 0) { c.wet = Math.max(c.wet, 2); return; }
  if (c.kind === 'elec' && s.power) { s.ev.push({ k: 'zap', x: c.x, y: c.y }); return; }
  if (c.kind === 'oil' && tool === 'water') { c.f = Math.min(100, c.f + .9); s.ev.push({ k: 'flare', x: c.x, y: c.y }); return; }
  c.f -= pow * (tool === 'foam' && c.kind !== 'oil' ? .6 : 1);
  if (c.f <= 0) putOut(s, c);
}

// 톡 눌렀을 때. 사다리나 차단기처럼 물이 아닌 일을 했으면 true
function tap(s, x, y) {
  if (s.breaker && s.power && Math.hypot(x - s.breaker.x, y - s.breaker.y) < 62) { s.power = false; s.ev.push({ k: 'power', x: s.breaker.x, y: s.breaker.y }); return true; }
  const p = waiting(s).find(p => Math.abs(p.cell.x - x) < CW / 2 && Math.abs(p.cell.y - y) < CH / 2);
  if (!p || p.cell.f > 25) return false;
  if (!s.queue.includes(p)) { s.queue.push(p); s.ev.push({ k: 'call', x, y }); }
  return true;
}
function callHeli(s) { if (s.heli < 100 || s.end) return false; s.heli = 0; s.heliT = 2.6; s.ev.push({ k: 'heli' }); return true; }

function step(s, input, dt) {
  if (s.end) return;
  s.t += dt; s.comboT -= dt; if (s.comboT <= 0) s.combo = 0;

  // 물: 떼면 차오르고, 다 쓰면 조금 찰 때까지 못 쏜다
  const tank = 1 + s.up.tank * .35;
  if (input.spray && !s.dry) {
    s.water -= 15 / tank * dt; s.emit += 40 * dt;
    while (s.emit >= 1) {
      s.emit--;
      const tx = input.x + (s.rng() - .5) * 46, ty = input.y + (s.rng() - .5) * 40;
      s.drops.push({ tx, ty, t: 0, T: .16 + Math.hypot(tx - NOZZLE.x, ty - NOZZLE.y) / 2100, tool: input.tool });
    }
    if (s.water <= 0) { s.water = 0; s.dry = true; s.ev.push({ k: 'dry' }); }
  } else { s.water = Math.min(100, s.water + 42 * dt); if (s.water > 30) s.dry = false; }
  for (const d of s.drops) {
    d.t += dt;
    const u = Math.min(1, d.t / d.T);
    d.x = NOZZLE.x + (d.tx - NOZZLE.x) * u; d.y = NOZZLE.y + (d.ty - NOZZLE.y) * u - 170 * u * (1 - u);
    for (const b of s.balls) if (!b.gone && Math.hypot(b.x - d.x, b.y - d.y) < 46) { b.hp--; d.t = 9; d.miss = true; if (b.hp <= 0) { b.gone = true; s.coins += 2; s.ev.push({ k: 'ball', x: b.x, y: b.y }); } }
    if (u >= 1 && !d.miss) { hit(s, d.tx, d.ty, d.tool); s.ev.push({ k: 'splash', x: d.tx, y: d.ty, tool: d.tool }); }
  }
  s.drops = s.drops.filter(d => d.t < d.T);

  // 불: 자라고 번진다
  let burn = 0;
  for (const c of s.cells) {
    c.wet = Math.max(0, c.wet - dt);
    if (c.f <= 0) continue;
    c.f = Math.min(100, c.f + s.cfg.grow * dt);
    if (c.f > 70) burn += (c.f - 60) / 40;
    if (c.f > 60 && s.rng() < s.cfg.spread * dt * 2) {
      const t = near(s, c).filter(b => b.f <= 0 && b.wet <= 0);
      if (t.length) { const b = t[Math.floor(s.rng() * t.length)]; b.f = 14; s.ev.push({ k: 'spread', x: b.x, y: b.y }); }
    }
  }
  s.health = Math.max(0, s.health - burn * 1.2 * dt);

  // 새로 붙는 불. 다 껐으면 기다리지 않고 바로 다음 일이 온다
  if (isOut(s) && !waiting(s).length && !s.ladder && !s.boss) { const first = Math.min(s.waves[0] ?? 1e9, s.calls[0] ?? 1e9), jump = first - s.t - 1; if (first < 1e9 && jump > 0) { s.waves = s.waves.map(v => v - jump); s.calls = s.calls.map(v => v - jump); } }
  if (s.waves.length && s.t >= s.waves[0]) {
    s.waves.shift();
    shuffled(s.cells.filter(c => c.f <= 0), s.rng).slice(0, s.cfg.size).forEach(c => { c.f = 38; s.ev.push({ k: 'spread', x: c.x, y: c.y }); });
  }

  // 사람
  if (s.calls.length && s.t >= s.calls[0]) {
    const free = shuffled(s.cells.filter(c => c.kind === 'normal' && !s.people.some(p => p.cell === c && p.state !== 'safe')), s.rng)[0];
    s.calls.shift();
    if (free) { free.f = Math.max(free.f, 30); s.people.push({ cell: free, air: 100, state: 'wait', look: Math.floor(s.rng() * 5) }); s.ev.push({ k: 'help', x: free.x, y: free.y }); }
  }
  for (const p of waiting(s)) {
    p.air -= (2.4 + p.cell.f * .09) * dt;
    if (p.air <= 0 && !(s.ladder && s.ladder.p === p)) { p.state = 'safe'; p.faint = true; s.fainted++; s.ev.push({ k: 'faint', x: p.cell.x, y: p.cell.y }); }
  }
  s.queue = s.queue.filter(p => p.state === 'wait');
  if (!s.ladder && s.queue.length) s.ladder = { p: s.queue.shift(), t: 0, T: 1.15 / (1 + s.up.ladder * .35) };
  if (s.ladder) {
    const l = s.ladder; l.t += dt;
    if (l.t > l.T && l.p.state === 'wait') { l.p.state = 'ride'; s.ev.push({ k: 'grab', x: l.p.cell.x, y: l.p.cell.y }); }
    if (l.t > l.T * 2) { l.p.state = 'safe'; s.saved++; s.coins += 8; s.heli = Math.min(100, s.heli + 20); s.ev.push({ k: 'saved', x: 150, y: 500 }); s.ladder = null; }
  }

  // 가스통
  for (const g of s.gas) {
    if (g.gone) continue;
    const hot = s.cells.filter(c => c.c === 0 && c.r === 0 && c.f > 0).length || s.cells.some(c => c.f > 0);
    g.heat = Math.max(0, g.heat + (hot ? 4.2 : -10) * dt);
    if (g.heat >= 100) { g.gone = true; s.health = Math.max(0, s.health - 22); s.cells.forEach(c => { if (c.f > 0) c.f = Math.min(100, c.f + 25); }); s.ev.push({ k: 'boom', x: g.x, y: g.y }); }
  }

  // 불꽃 대장
  if (s.boss) {
    const b = s.boss; b.hurt = Math.max(0, b.hurt - dt);
    const rage = b.hp < b.max * .4 ? 1.6 : 1;
    b.x += b.dir * 95 * rage * dt;
    if (b.x > 1150 - 90) b.dir = -1; if (b.x < s.x0 + 90) b.dir = 1;
    b.throwT -= dt * rage;
    if (b.throwT <= 0) { b.throwT = 3.6; const c = s.cells[Math.floor(s.rng() * s.cells.length)]; s.balls.push({ x: b.x, y: b.y, sx: b.x, sy: b.y, c, t: 0, T: 1.7, hp: 3 }); s.ev.push({ k: 'throw', x: b.x, y: b.y }); }
  }
  for (const b of s.balls) {
    b.t += dt; const u = Math.min(1, b.t / b.T);
    b.x = b.sx + (b.c.x - b.sx) * u - 230 * Math.sin(Math.PI * u) * .6; b.y = b.sy + (b.c.y - b.sy) * u - 90 * Math.sin(Math.PI * u);
    if (u >= 1 && !b.gone) { b.gone = true; b.c.f = Math.max(b.c.f, 45); s.ev.push({ k: 'spread', x: b.c.x, y: b.c.y }); }
  }
  s.balls = s.balls.filter(b => !b.gone);

  // 헬기: 모든 불에 한꺼번에
  if (s.heliT > 0) {
    s.heliT -= dt;
    if (s.heliT < 1.9 && s.heliT > .5) {
      for (const c of s.cells) if (c.f > 0) { c.f -= 62 * dt; if (c.f <= 0) putOut(s, c); }
      s.gas.forEach(g => { g.heat = Math.max(0, g.heat - 50 * dt); });
      if (s.boss) { s.boss.hp = Math.max(1, s.boss.hp - s.boss.max * .16 * dt); s.boss.hurt = .15; }
    }
  }

  if (s.health <= 0) s.end = 'lose';
  else if (!s.boss && !s.balls.length && !s.waves.length && !s.calls.length && !waiting(s).length && !s.ladder && isOut(s)) s.end = 'win';
}
const starsOf = s => s.end !== 'win' ? 0 : 1 + (s.fainted === 0) + (s.health >= 60);
if (typeof module !== 'undefined') module.exports = { STAGES, UPGRADES, LANES, stageOf, newDrive, stepDrive, newScene, step, tap, callHeli, starsOf, waiting };
