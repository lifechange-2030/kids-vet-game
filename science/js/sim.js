// 과학자 게임의 규칙 (전기 회로, 레이저 거울, 자석, 저울, 불 조절, 연쇄 반응)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { magnet: [60, 120, 200], fire: [60, 120, 200], bang: [60, 120] };
const ROUNDS = {
  lamp: { say: '깜깜한 방을 밝혀요!', e: '💡', name: '반짝 전등' }, laser: { say: '빛으로 쇼를 해 볼까?', e: '🌟', name: '레이저 쇼' }, robot: { say: '로봇을 깨워 봅시다!', e: '🤖', name: '깡통 로봇' }, volcano: { say: '화산을 만들어 볼까?', e: '🌋', name: '모형 화산' },
  fair: { say: '누가 더 무거울까?', e: '⚖️', name: '똑똑 저울' }, bubble: { say: '방울을 터뜨려 보자!', e: '🎈', name: '방울 폭죽' }, rocket: { say: '로켓을 쏘아 올려요!', e: '🚀', name: '물 로켓' }, rainbow: { say: '무지개를 만들 거야!', e: '🌈', name: '방 안 무지개' }
};
const DAYS = [
  { name: '불을 켜라', time: 90, need: 3, v: 1, list: [['lamp', 'wire', 'chain'], ['bubble', 'chain']], hint: '전선을 톡 눌러 돌려요' },
  { name: '자석 청소', time: 100, need: 4, v: 1.05, list: [['robot', 'magnet', 'wire'], ['bubble', 'magnet']], hint: '자석을 끌고 다녀요' },
  { name: '레이저 쇼', time: 110, need: 4, v: 1.1, list: [['laser', 'laser', 'chain'], ['rainbow', 'laser']], hint: '거울을 톡 눌러 빛을 보내요' },
  { name: '부글부글 화산', time: 115, need: 5, v: 1.15, list: [['volcano', 'heat', 'chain'], ['lamp', 'wire', 'heat']], hint: '누르면 뜨거워지고 떼면 식어요' },
  { name: '무게 재기', time: 175, need: 6, v: 1.2, list: [['fair', 'scale'], ['robot', 'magnet', 'wire'], ['laser', 'laser']], hint: '양쪽이 똑같아지게 추를 올려요' },
  { name: '로켓 만들기', time: 185, need: 6, v: 1.3, list: [['rocket', 'scale', 'heat'], ['bubble', 'chain'], ['lamp', 'wire', 'laser']], hint: '무게도 온도도 딱 맞게!' },
  { name: '복잡한 전선', time: 185, need: 6, v: 1.4, list: [['robot', 'wire', 'magnet'], ['rainbow', 'laser', 'chain'], ['volcano', 'heat']], hint: '전선이 더 길어졌어요' },
  { name: '빛의 미로', time: 200, need: 6, v: 1.5, list: [['laser', 'laser', 'heat'], ['fair', 'scale', 'chain'], ['rainbow', 'laser']], hint: '거울이 더 많아요' },
  { name: '발명 대회', time: 215, need: 6, v: 1.6, list: [['rocket', 'heat', 'magnet'], ['fair', 'scale', 'wire'], ['bubble', 'chain', 'laser']], hint: '발명품을 모두 완성해요' },
  { name: '펑펑 과학 쇼', time: 230, need: 6, v: 1.7, list: [['volcano', 'heat', 'wire'], ['rainbow', 'laser', 'scale'], ['rocket', 'magnet', 'chain']], hint: '관객이 가득 찼어요!' }
];
const CELL = 112, DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 위, 오른쪽, 아래, 왼쪽
const cellAt = (p, i, j) => [(i - (p.W - 1) / 2) * CELL, (j - (p.H - 1) / 2) * CELL + 25];
const cellOf = (p, x, y) => { const i = Math.round(x / CELL + (p.W - 1) / 2), j = Math.round((y - 25) / CELL + (p.H - 1) / 2); return i >= 0 && j >= 0 && i < p.W && j < p.H ? [i, j] : null; };
const has = (q, d) => ((q.m >> ((d - q.rot + 8) % 4)) & 1) === 1; // 칸이 그 방향으로 이어져 있나
function flow(p) { // 전지에서 전기가 닿는 칸
  const lit = new Set(), go = (i, j, from) => { const q = p.grid[j] && p.grid[j][i]; if (!q || lit.has(q) || !has(q, from)) return; lit.add(q); DIR.forEach(([a, b], d) => { if (has(q, d)) go(i + a, j + b, (d + 2) % 4); }); };
  go(0, p.from, 3); const e = p.grid[p.to][p.W - 1]; return { lit, on: lit.has(e) && has(e, 1) };
}
function beam(p) { // 레이저가 지나간 길
  let i = -1, j = p.from, d = 1; const path = [[i, j]]; for (let k = 0; k < 60; k++) { i += DIR[d][0]; j += DIR[d][1]; path.push([i, j]); if (i === p.goal[0] && j === p.goal[1]) return { path, on: true }; if (i < 0 || j < 0 || i >= p.W || j >= p.H) break; const m = p.mir.find(m => m.i === i && m.j === j); if (m) d = m.s ? [1, 0, 3, 2][d] : [3, 2, 1, 0][d]; } return { path, on: false }; // s: 참이면 / 모양
}
const METAL = ['🔩', '📎', '✂️', '🔨', '🧷'], OTHER = ['🍎', '⚽', '📏', '🧦', '📄', '🍌'], THINGS = ['🍎', '🧸', '📕', '⚽', '🥕', '🍞', '🧢', '🍇'];
const BOX = { x: 430, y: 190 }, WT = [1, 2, 3, 4, 5, 8], WAT = i => [-375 + i * 150, 262], PAN = i => [205 + (i % 3) * 72 - 72, -(i / 3 | 0) * 52];
const PLAYS = {
  wire: { icon: '🔌', tell: '전선을 톡톡 돌려 전구까지 이어요',
    open(s, p, v, r) { p.W = s.n < 4 ? 5 : s.n < 7 ? 6 : 7; p.H = s.n < 4 ? 3 : 4; p.from = Math.floor(r() * p.H); p.grid = Array.from({ length: p.H }, () => Array(p.W).fill(null)); let i = 0, j = p.from, from = 3; p.len = 0;
      for (;;) { const opt = [1]; if (j > 0 && from !== 0 && !p.grid[j - 1][i]) opt.push(0); if (j < p.H - 1 && from !== 2 && !p.grid[j + 1][i]) opt.push(2); const d = pick(r, opt); p.grid[j][i] = { m: (1 << from) | (1 << d), rot: 0, way: true }; p.len++; if (d === 1 && i === p.W - 1) { p.to = j; break; } i += DIR[d][0]; j += DIR[d][1]; from = (d + 2) % 4; }
      if (s.n > 4) for (const row of p.grid) for (let i = 0; i < p.W; i++) if (!row[i] && r() < .5) row[i] = { m: r() < .5 ? 5 : 3, rot: 0 };
      do p.grid.flat().forEach(q => { if (q) q.rot = Math.floor(r() * 4); }); while (flow(p).on || p.grid.flat().filter(q => q && q.way && has(q, 0) + has(q, 1) * 2 + has(q, 2) * 4 + has(q, 3) * 8 !== q.m).length < 3); p.net = flow(p); },
    down(s, p, x, y) { if (p.net.on) return; const c = cellOf(p, x, y), q = c && p.grid[c[1]][c[0]]; if (!q) return; q.rot = (q.rot + 1) % 4; q.spin = .16; const n = p.net.lit.size; p.net = flow(p); s.ev.push({ k: 'tick', up: p.net.lit.size > n }); if (p.net.on) s.ev.push({ k: 'boom', x: 0, y: 0, s: '불이 켜졌다!' }); },
    step(s, p, dt) { p.grid.flat().forEach(q => { if (q && q.spin) q.spin = Math.max(0, q.spin - dt); }); if (p.net.on && (p.out = (p.out || 0) + dt) > 1) G.done(s, 1 - slow(p.t, 8 + p.len * 1.9, 45)); } },
  laser: { icon: '🔦', tell: '거울을 톡 눌러 빛을 별까지 보내요',
    open(s, p, v, r) { p.W = 8; p.H = 4; const want = Math.min(5, 2 + Math.floor(s.n / 3));
      for (;;) { p.mir = []; p.from = Math.floor(r() * p.H); let i = 0, j = p.from, d = 1, k = 0, ok = true; const seen = new Set(), go = n => { while (n--) { if (i < 0 || j < 0 || i >= p.W || j >= p.H || seen.has(i + ',' + j)) return ok = false; seen.add(i + ',' + j); i += DIR[d][0]; j += DIR[d][1]; } };
        while (ok && k < want) { go(1 + Math.floor(r() * 3)); if (!ok || i < 0 || j < 0 || i >= p.W || j >= p.H || seen.has(i + ',' + j)) { ok = false; break; } const sl = r() < .5; p.mir.push({ i, j, s: sl, sol: sl }); d = sl ? [1, 0, 3, 2][d] : [3, 2, 1, 0][d]; k++; }
        if (!ok) continue; go(1 + Math.floor(r() * 3)); if (!ok || i < 0 || j < 0 || i >= p.W || j >= p.H || seen.has(i + ',' + j)) continue; p.goal = [i, j]; if (!beam(p).on) continue;
        for (let t = 0; t < 30 && p.mir.length < want + (s.n > 5 ? 2 : 1); t++) { const a = Math.floor(r() * p.W), b = Math.floor(r() * p.H); if (!seen.has(a + ',' + b) && !(a === i && b === j) && !p.mir.some(m => m.i === a && m.j === b)) p.mir.push({ i: a, j: b, s: r() < .5 }); }
        let w = 0; p.mir.forEach(m => { if (m.sol !== undefined && r() < .65) { m.s = !m.s; w++; } }); if (w > 1 && !beam(p).on) break; } p.want = want; p.ray = beam(p); },
    down(s, p, x, y) { if (p.ray.on) return; const c = cellOf(p, x, y), m = c && p.mir.find(m => m.i === c[0] && m.j === c[1]); if (!m) return; m.s = !m.s; p.ray = beam(p); s.ev.push({ k: 'tick', up: true }); if (p.ray.on) { const [a, b] = cellAt(p, ...p.goal); s.ev.push({ k: 'boom', x: a, y: b, s: '빛이 닿았다!' }); } },
    step(s, p, dt) { if (p.ray.on && (p.out = (p.out || 0) + dt) > 1) G.done(s, 1 - slow(p.t, 9 + p.want * 3.5, 45)); } },
  magnet: { icon: '🧲', tell: '자석에 붙는 것만 상자로 옮겨요',
    open(s, p, v, r) { p.x = 0; p.y = -150; p.total = Math.min(9, 5 + Math.floor(s.n / 3)); p.load = 0; const spot = shuffle(r, Array.from({ length: 20 }, (_, i) => [-480 + (i % 5) * 172, -165 + Math.floor(i / 5) * 128])); p.obj = spot.slice(0, p.total + 6).map(([x, y], i) => ({ x: x + (r() - .5) * 60, y: y + (r() - .5) * 40, on: i < p.total, e: i < p.total ? pick(r, METAL) : pick(r, OTHER), a: r() * 6 })); },
    move(s, p, x, y) { p.x = x; p.y = y; }, step(s, p, dt) { const R = 150 + s.up.magnet * 28; let n = 0; p.obj = p.obj.filter(o => { if (!o.on) return true; const d = dist(o.x, o.y, p.x, p.y + 40) || 1; if (o.held && !s.hold) o.held = false; if (s.hold && !o.held && d < R) { const m = Math.min(d, (240 + (R - d) * 5) * dt); o.x += (p.x - o.x) / d * m; o.y += (p.y + 40 - o.y) / d * m; if (d < 46) { o.held = true; o.sx = (s.rng() - .5) * 90; o.sy = 40 + s.rng() * 40; s.ev.push({ k: 'snap', x: o.x, y: o.y, s: '착!' }); } } if (o.held) { n++; o.x = p.x + o.sx; o.y = p.y + o.sy; if (Math.abs(p.x - BOX.x) < 120 && Math.abs(p.y + 30 - BOX.y) < 125) { p.load++; s.ev.push({ k: 'eat', x: BOX.x, y: BOX.y - 60, r: 30 }); return false; } } return true; }); p.held = n; if (p.load >= p.total) G.done(s, 1 - slow(p.t, 13 + p.total, 34)); } },
  scale: { icon: '⚖️', tell: '추를 올려 양쪽 무게를 똑같이!',
    open(s, p) { p.n = 2; p.i = 0; this.set(s, p); }, set(s, p) { const r = s.rng, a = shuffle(r, WT).slice(0, s.n < 6 || p.i === 0 ? 2 : 3); p.W = a.reduce((x, y) => x + y); p.on = []; p.e = pick(r, THINGS.filter(e => e !== p.e)); p.calm = 0; p.tilt = -.24; }, sum: p => p.on.reduce((a, i) => a + WT[i], 0),
    down(s, p, x, y) { if (p.calm > .35) return; const i = WT.findIndex((_, i) => dist(x, y, ...WAT(i)) < 72); if (i >= 0 && !p.on.includes(i)) { p.on.push(i); s.ev.push({ k: 'tick' }); return; } if (x > 60 && x < 480 && y < 170 && p.on.length) { const q = p.on.map((_, i) => [i, dist(x, y, 270 + PAN(i)[0] - 205, 40 + PAN(i)[1])]).sort((a, b) => a[1] - b[1])[0]; p.on.splice(q[0], 1); s.ev.push({ k: 'grab' }); } else if (i >= 0) { p.on = p.on.filter(q => q !== i); s.ev.push({ k: 'grab' }); } },
    step(s, p, dt) { const d = this.sum(p) - p.W; p.tilt += (clamp(d * .035, -.24, .24) - p.tilt) * Math.min(1, dt * 6); if (d === 0) { const c = p.calm; p.calm += dt; if (c <= .35 && p.calm > .35) s.ev.push({ k: 'ok', x: 0, y: -150, s: `딱 ${p.W}그램!` }); if (p.calm > 1.4) { if (++p.i >= p.n) { p.i--; G.done(s, 1 - slow(p.t, 34, 65)); } else this.set(s, p); } } else p.calm = 0; } },
  heat: { icon: '🔥', tell: '꾹 누르면 뜨겁게, 떼면 식어요',
    open(s, p) { p.y = .1; p.v = 0; p.fill = 0; p.z = .5; p.size = .3 + s.up.fire * .035; },
    step(s, p, dt) { p.v += (s.hold ? 1.15 : -.95) * dt; p.v *= 1 - 1.6 * dt; p.y += p.v * dt; if (p.y < 0 || p.y > 1) { p.y = clamp(p.y, 0, 1); p.v = 0; } p.z = .5 + Math.sin(p.t * (.35 + s.cfg.v * .2)) * .27; p.in = Math.abs(p.y - p.z) < p.size / 2; if (p.boom) { if ((p.boom -= dt) <= 0) G.done(s, 1 - slow(p.lt, 13, 32)); return; } p.fill = clamp(p.fill + (p.in ? dt / 6 : -dt / 40), 0, 1); if (p.in && (p.tk = (p.tk || 0) + dt) > .35) { p.tk = 0; s.ev.push({ k: 'bub', u: p.fill }); } if (p.fill >= 1) { p.boom = 1.3; p.lt = p.t; s.ev.push({ k: 'boom', x: 0, y: -60, s: '펑!!' }); } } },
  chain: { icon: '💥', tell: '한 번 톡! 연달아 터뜨려요',
    open(s, p) { p.N = 26; p.need = 9 + Math.min(3, Math.floor(s.n / 4)); p.try = 0; this.set(s, p); }, set(s, p) { const r = s.rng; p.got = 0; p.blast = []; p.tapped = false; p.gap = 0; p.ball = Array.from({ length: p.N }, () => { const a = r() * 6.3, v = 38 + s.cfg.v * 22; return { x: (r() - .5) * 1060, y: (r() - .5) * 480 + 35, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: Math.floor(r() * 5) }; }); },
    down(s, p, x, y) { if (p.tapped) return; p.tapped = true; p.blast.push({ x, y, t: 0, R: 118 + s.up.bang * 14 }); s.ev.push({ k: 'pop', x, y, n: 0 }); },
    step(s, p, dt) { p.ball.forEach(b => { b.x += b.vx * dt; b.y += b.vy * dt; if (Math.abs(b.x) > 550) { b.x = Math.sign(b.x) * 550; b.vx *= -1; } if (b.y < -225 || b.y > 295) { b.y = clamp(b.y, -225, 295); b.vy *= -1; } }); p.blast.forEach(b => { b.t += dt; b.r = b.R * Math.min(1, b.t / .25) * (b.t > 1.5 ? Math.max(0, 1 - (b.t - 1.5) / .25) : 1); }); p.blast = p.blast.filter(b => b.t < 1.75);
      p.ball = p.ball.filter(b => { const h = p.blast.find(q => dist(b.x, b.y, q.x, q.y) < q.r + 20); if (!h) return true; p.got++; p.blast.push({ x: b.x, y: b.y, t: 0, r: 0, R: 92 + s.up.bang * 10, c: b.c }); s.ev.push({ k: 'pop', x: b.x, y: b.y, n: p.got }); return false; });
      if (p.tapped && !p.blast.length) { if (!p.gap) { p.gap = 1; const ok = p.got >= p.need; p.win = ok; s.ev.push(ok ? { k: 'ok', x: 0, y: -20, s: `${p.got}개 펑펑!` } : { k: 'no', x: 0, y: -20, s: `${p.got}개! 다시 한 번!` }); } if ((p.gap -= dt) <= 0) { p.try++; if (p.win || p.try >= 4) G.done(s, p.win ? [1, .9, .75, .6][p.try - 1] : .4); else this.set(s, p); } } } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 실험', moreTime: 215 });
if (typeof module !== 'undefined') module.exports = { G, cellAt, has, WT, WAT, BOX, flow, beam };
