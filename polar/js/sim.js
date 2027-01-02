// 극지 연구원 게임의 규칙 (얼음 뚫기, 설상차 몰기, 펭귄 세기, 눈보라 대비, 기상 풍선)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { bit: [60, 120, 200], glove: [60, 120, 200], track: [60, 120] }, CHEER = '최고의 극지 연구원!';
// care: 이 부탁에 맞는 놀이와 차례, main: 꼭 들어가야 하는 놀이, look: 부탁하는 사람, sky: 배경 빛깔
const ROUNDS = {
  core: { say: '옛날 공기가 든 얼음을 꺼내 주세요!', e: '🧊', name: '얼음 기둥', look: 1, bg: '#cfeaff', care: ['rover', 'drill'], main: 'drill' },
  road: { say: '숨은 틈을 피해 눈길을 열어 주세요!', e: '🚩', name: '눈길 깃발', look: 4, bg: '#dfeefb', care: ['rover', 'tie'], main: 'rover' },
  penguin: { say: '펭귄이 몇 마리인지 세어 주세요!', e: '🐧', name: '펭귄 마을', look: 2, bg: '#d7f2ee', care: ['rover', 'count'], main: 'count' },
  storm: { say: '눈보라가 와요! 천막을 묶어 주세요!', e: '🌬️', name: '눈보라 대비', look: 0, bg: '#c9d3e8', care: ['balloon', 'tie'], main: 'tie' },
  sky: { say: '풍선으로 높은 하늘 날씨를 재 주세요!', e: '🎈', name: '하늘 날씨', look: 5, bg: '#bfe3ff', care: ['tie', 'balloon'], main: 'balloon' },
  camp: { say: '얼음 뚫는 천막이 펄럭여요!', e: '⛺', name: '얼음 천막', look: 3, bg: '#ffe3c4', care: ['tie', 'drill'], main: 'tie' },
  aurora: { say: '오로라 뜬 밤에 풍선을 띄워 주세요!', e: '🌌', name: '오로라 밤', look: 1, bg: '#33406e', care: ['rover', 'balloon'], main: 'balloon', night: 1 },
  grand: { say: '펭귄도 세고 얼음 기둥도 꺼내 와요!', e: '🏔️', name: '극지 대탐험', look: 4, bg: '#cbdcf5', care: ['rover', 'count', 'drill'], main: 'drill' }
};
const DAYS = [
  { name: '첫 얼음 기둥', time: 110, need: 4, v: 1, list: [['core', 'drill'], ['penguin', 'count']], hint: '따뜻하게 입고 출발!' },
  { name: '설상차 출발', time: 115, need: 4, v: 1.1, list: [['road', 'rover'], ['storm', 'tie']], hint: '탐지기를 잘 봐요' },
  { name: '풍선 띄우기', time: 125, need: 4, v: 1.2, list: [['sky', 'balloon'], ['core', 'drill']], hint: '점선이 구름을 지나게!' },
  { name: '펭귄 마을', time: 150, need: 4, v: 1.3, list: [['penguin', 'rover', 'count'], ['storm', 'tie']], hint: '펭귄과는 멀리 떨어져요' },
  { name: '눈보라 길', time: 195, need: 6, v: 1.42, list: [['road', 'rover'], ['camp', 'tie', 'drill'], ['penguin', 'count']], hint: '까만 화산재 층은 살살!' },
  { name: '오로라 밤', time: 190, need: 6, v: 1.54, list: [['aurora', 'rover', 'balloon'], ['core', 'drill'], ['penguin', 'count']], hint: '바람이 자꾸 바뀌어요' },
  { name: '센 바람', time: 190, need: 6, v: 1.66, list: [['storm', 'balloon', 'tie'], ['road', 'rover'], ['core', 'drill']], hint: '짐이 반대로도 미끄러져요' },
  { name: '얼음 창고', time: 190, need: 6, v: 1.78, list: [['camp', 'tie', 'drill'], ['penguin', 'count'], ['sky', 'balloon']], hint: '배로 미끄러지는 펭귄이 있어요' },
  { name: '긴 겨울 전날', time: 200, need: 6, v: 1.9, list: [['road', 'rover', 'tie'], ['aurora', 'balloon'], ['core', 'drill']], hint: '모두 빨라졌어요' },
  { name: '극지 대탐험', time: 290, need: 7, v: 2, list: [['grand', 'rover', 'count', 'drill'], ['storm', 'balloon', 'tie'], ['penguin', 'count']], hint: '모두 함께, 꽁꽁 화이팅!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 12 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };

const WHEEL = { x: 320, y: 70 }, DEEP = 300, LIFT = 430; // 손잡이 바퀴, 한 번에 뚫는 깊이, 얼음 기둥을 끌어 올리는 길이
const CARY = 170, GAPY = 410; // 설상차 높이, 틈 사이 거리
const KINDS = ['gentoo', 'chin', 'adelie'], KNAME = { gentoo: '젠투펭귄', chin: '턱끈펭귄', adelie: '아델리펭귄' };
const NET = { x: 0, y: 236 }, PEGS = [[-440, 60], [-360, 205], [-210, 268], [210, 268], [360, 205], [440, 60]], EYES = [[-112, -40], [-130, 40], [-96, 96], [96, 96], [130, 40], [112, -40]]; // 짐 그물, 말뚝, 천막의 줄 고리
const GROUND = 215, BANDS = [165, 65, -35, -135], CLOUDY = [65, -35, -135]; // 풍선 놀이의 땅, 바람 층, 구름 높이
const PLAYS = {
  drill: { icon: '🧊', tell: '손잡이를 빙글빙글! 바늘이 초록 칸에 있게 돌려요',
    open(s, p) { p.n = 3; p.got = 0; p.oops = 0; p.w = 0; p.da = 0; p.ang = 0; p.cores = []; this.fresh(s, p); },
    fresh(s, p) { const v = s.cfg.v, r = s.rng; p.st = 'drill'; p.d = 0; p.heat = 0; p.jam = 0; p.lift = 0; p.crack = 0; p.pv = 0; p.dy = 0; const a = 70 + r() * 30, L = [['snow', p.got ? 40 : a]]; if (v > 1.35) { const n = v > 1.7 ? 2 : 1; for (let i = 0; i < n; i++) { L.push(['ice', 45 + r() * 35]); L.push(['ash', 30 + r() * 8]); } } L.push(['ice', DEEP - L.reduce((q, l) => q + l[1], 0)]); p.layers = L; },
    layer(p) { let d = p.d; for (const l of p.layers) if ((d -= l[1]) < 0) return l[0]; return 'ice'; },
    zone: (s, k) => k === 'snow' ? [4, 12] : k === 'ash' ? [1.2, 4 + s.up.bit * .2] : [3.4, 8.2 - s.cfg.v * .5 + s.up.bit * .25], // 층마다 알맞은 빠르기(1초에 도는 각도)
    down(s, p, x, y) { p.la = Math.atan2(y - WHEEL.y, x - WHEEL.x); p.ly = y; if (p.st === 'drill') p.ang = p.la; },
    move(s, p, x, y) { if (p.st === 'pull') { p.dy += Math.max(0, p.ly - y); p.ly = y; return; } const a = Math.atan2(y - WHEEL.y, x - WHEEL.x); let d = a - p.la; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; p.la = a; if (dist(x, y, WHEEL.x, WHEEL.y) > 28) { p.da += clamp(d, -.7, .7); p.ang += clamp(d, -.7, .7); } },
    step(s, p, dt) { if (p.t > 62) return G.done(s, p.got / p.n * .75); const sp = p.da / dt; p.da = 0; p.w += (sp - p.w) * Math.min(1, dt * 5);
      if (p.st === 'show') { if ((p.wait -= dt) <= 0) { if (p.got >= p.n) return G.done(s, 1.06 - p.oops * .09 - slow(p.t, 34 - s.cfg.v * 2, 42)); this.fresh(s, p); } return; }
      if (p.st === 'pull') { const q = p.dy / dt; p.dy = 0; p.pv += (q - p.pv) * Math.min(1, dt * 8); const top = 900 - s.cfg.v * 120 + s.up.glove * 40; p.lift += Math.min(q * dt, top * 1.3 * dt) * .55; if (!s.hold) p.lift = Math.max(0, p.lift - 25 * dt); p.crack = clamp(p.crack + (p.pv > top ? 1.9 : -1.1) * dt, 0, 1); if (p.crack >= 1) { p.crack = 0; p.pv = 0; p.oops++; p.split = (p.split || 0) + 1; no(s, -230, -40, '찌직! 천천히 올려요'); } if (p.lift >= LIFT) { p.got++; p.cores.push({ L: p.layers, c: p.split || 0 }); p.split = 0; p.st = 'show'; p.wait = .8; s.hold = null; s.ev.push({ k: 'boom', x: -230, y: -60, s: '쏘옥! 얼음 기둥' }); } return; }
      if (p.jam > 0) { p.jam -= dt; p.heat = Math.max(0, p.heat - dt * .6); return; } const w = Math.abs(p.w), k = this.layer(p), [a, b] = this.zone(s, k); p.k2 = k; p.good = w >= a && w <= b;
      p.d += Math.min(w, b * 1.05) * (k === 'snow' ? 7.5 : k === 'ash' ? 8.5 : 6.6) * (1 + s.up.bit * .04) * dt; if (w > b) { p.heat += (.45 + (w - b) * .18) * dt * (.8 + s.cfg.v * .25); } else p.heat = Math.max(0, p.heat - dt * .7); if (p.good && Math.floor(p.t * 7) !== Math.floor((p.t - dt) * 7)) s.ev.push({ k: 'dab', x: -230, y: 210 }); if (p.heat >= 1) { p.jam = 1.1; p.w = 0; p.oops++; no(s, -230, 60, k === 'ash' ? '화산재 층은 살살!' : '앗 뜨거워! 얼음이 녹아요'); } if (p.d >= DEEP) { p.st = 'pull'; p.w = 0; p.heat = 0; s.hold = null; s.ev.push({ k: 'whoosh' }); } } },
  rover: { icon: '🚩', tell: '왼쪽, 오른쪽을 꾹! 깃발 두 개 사이로 지나가요',
    open(s, p) { const v = s.cfg.v; p.n = 20; p.i = 0; p.pt = 0; p.x = 0; p.a = 0; p.y = 0; p.stop = 0; p.rows = []; p.V = 205 + v * 62; p.R = 330; let x = 0; for (let i = 0; i < p.n; i++) { const m = 330; let z, q = 0; do z = clamp(x + (s.rng() < .5 ? -1 : 1) * (130 + s.rng() * (m - 130)), -350, 350); while ((Math.abs(z - x) < 110 || Math.abs(z) < 120) && q++ < 40); x = z; p.rows.push({ y: 560 + i * GAPY, x, w: 148 - v * 25 + s.up.track * 5, tilt: (s.rng() - .5) * .25, sd: s.rng() * 9 }); } },
    storm: (s, p) => s.cfg.v > 1.35 ? clamp(Math.sin(p.t * .62 - .6) * 2.2 - .5, 0, 1) : 0, // 5일째부터 눈보라가 깃발을 가린다. 탐지기는 늘 보인다
    dir: s => s.hold ? (s.hold.x < 0 ? -1 : 1) : 0,
    step(s, p, dt) { if (p.stop > 0) { p.stop -= dt; const r = p.rows[p.i - 1]; p.x += (r.x - p.x) * Math.min(1, dt * 5); p.a *= .8; return; } const D = this.dir(s); p.a += clamp(D * .95 - p.a, -(D ? 5.5 : 7) * dt, (D ? 5.5 : 7) * dt); p.x = clamp(p.x + Math.sin(p.a) * p.V * 1.55 * dt, -470, 470); p.y += p.V * dt; const r = p.rows[p.i];
      if (r && !r.seen && r.y - p.y < p.R) { r.seen = 1; s.ev.push({ k: 'tick', up: 1 }); }
      if (r && p.y >= r.y - 60 && !r.ok) { if (Math.abs(p.x - r.x) < r.w - 34) r.ok = 1; else if (p.y >= r.y - 44) { p.i++; p.stop = .75; no(s, p.x, CARY - 110, '삐삐! 틈 앞에서 멈춤'); } } if (r && r.ok && p.y >= r.y) { p.i++; p.pt++; ok(s, r.x, CARY - 70); }
      if (p.i >= p.n && (p.end = (p.end || 0) + dt) > .5) G.done(s, .03 + p.pt / p.n * 1.05); } },
  count: { icon: '🐧', tell: '부탁한 펭귄만 톡톡! 한 번 센 펭귄은 또 세지 않아요',
    open(s, p) { p.n = 4; p.i = 0; p.sum = 0; p.oops = 0; p.ks = shuffle(s.rng, KINDS).concat(pick(s.rng, KINDS)); if (p.ks[3] === p.ks[2]) p.ks[3] = p.ks[0]; this.herd(s, p); },
    herd(s, p) { const r = s.rng, v = s.cfg.v; p.kind = p.ks[p.i]; p.m = Math.round(4.6 + v * 1.2); p.c = 0; p.gap = 0; const N = p.m + 7 + Math.round(v), o = KINDS.filter(k => k !== p.kind); p.a = shuffle(r, Array.from({ length: N }, (_, i) => i < p.m ? p.kind : o[i % 2])).map((k, i) => ({ k, x: -440 + (i % 6) * 176 + r() * 60, y: -85 + (i / 6 | 0) * 118 + r() * 50, tx: 0, ty: 0, w: r() * 2, f: r() < .5 ? -1 : 1, ph: r() * 6, slide: 0 })); },
    down(s, p, x, y) { s.hold = null; if (p.gap > 0) return; const q = p.a.filter(o => dist(o.x, o.y, x, y) < 66 + s.up.glove * 2).sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y))[0]; if (!q) return; if (q.mark) { p.oops += .5; no(s, q.x, q.y - 60, '이미 셌어요'); return; } if (q.k !== p.kind) { p.oops++; q.no = .6; no(s, q.x, q.y - 60, KNAME[q.k] + '이에요'); return; } q.mark = ++p.c; p.sum++; ok(s, q.x, q.y - 50, `${p.c}마리`); if (p.c >= p.m) { p.gap = .8; s.ev.push({ k: 'boom', x: 0, y: -30, s: `모두 ${p.m}마리!` }); } },
    step(s, p, dt) { const v = s.cfg.v; if (p.t > 60) return G.done(s, p.sum / (p.m * p.n) * .75); if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (++p.i >= p.n) return G.done(s, 1.07 - p.oops * .05 - slow(p.t, 31 - v, 34)); this.herd(s, p); } return; }
      for (const q of p.a) { q.no = Math.max(0, (q.no || 0) - dt); if ((q.w -= dt) <= 0) { const sl = v > 1.5 && s.rng() < .3; q.slide = sl ? 1 : 0; q.w = sl ? 1.1 : 1 + s.rng() * 2; const a = s.rng() * 6.3, d = sl ? 300 : 60 + s.rng() * 90; q.tx = clamp(q.x + Math.cos(a) * d, -490, 490); q.ty = clamp(q.y + Math.sin(a) * d * .6, -100, q.tx < -360 ? 130 : 195); } const dx = q.tx - q.x, dy = q.ty - q.y, d = Math.hypot(dx, dy), V = (q.slide ? 230 : 26 + v * 26) * dt; q.go = d > 6; if (q.go) { q.x += dx / d * Math.min(V, d); q.y += dy / d * Math.min(V, d); if (Math.abs(dx) > 4) q.f = Math.sign(dx); } else q.slide = 0; }
      for (const a of p.a) for (const b of p.a) if (a !== b) { const d = dist(a.x, a.y * 1.2, b.x, b.y * 1.2); if (d < 96 && d > .1) { const m = (96 - d) * dt * 2.4; a.x = clamp(a.x + (a.x - b.x) / d * m, -500, 500); a.y = clamp(a.y + (a.y - b.y) / d * m, -105, a.x < -360 ? 140 : 200); } } } },
  tie: { icon: '⛺', tell: '펄럭이는 줄은 말뚝으로! 미끄러지는 짐은 그물로 끌어요',
    open(s, p) { p.n = 20; p.i = 0; p.pt = 0; p.a = []; p.next = .4; p.wind = s.rng() < .5 ? -1 : 1; p.wt = 9; p.g = null; p.end = 0; p.last = 'bag'; },
    pos(p, o) { if (o === p.g) return [o.x, o.y]; if (o.k === 'bag') return [o.x, o.y]; const [x, y] = EYES[o.i], q = Math.sin(p.t * 5 + o.ph) * .5, d = Math.sign(x), a = -.55 + q; return [x + d * Math.cos(a) * 150, y + Math.sin(a) * 105 + 10]; }, // 줄 끝은 제 말뚝 쪽에서 위아래로 펄럭인다
    down(s, p, x, y) { const q = p.a.map(o => [o, dist(...this.pos(p, o), x, y)]).filter(a => a[1] < 82 + s.up.glove * 5).sort((a, b) => a[1] - b[1])[0]; if (!q) { s.hold = null; return; } p.g = q[0]; p.g.x = x; p.g.y = y; s.ev.push({ k: 'grab' }); },
    move(s, p, x, y) { if (p.g) { p.g.x = x; p.g.y = y; } },
    up(s, p) { const o = p.g; p.g = null; if (!o) return; const T = o.k === 'rope' ? PEGS[o.i] : [NET.x, NET.y]; if (dist(o.x, o.y, ...T) < (o.k === 'rope' ? 74 : 104) + s.up.glove * 4) { o.out = 1; p.pt++; ok(s, T[0], T[1] - 20, o.k === 'rope' ? '꽉!' : '쏙!'); } },
    step(s, p, dt) { const v = s.cfg.v; if (v > 1.5 && (p.wt -= dt) <= 0) { p.wt = 7; p.wind = -p.wind; s.ev.push({ k: 'whoosh' }); }
      if (p.i < p.n && (p.next -= dt) <= 0) { const used = p.a.filter(o => o.k === 'rope').map(o => o.i), free = [0, 1, 2, 3, 4, 5].filter(i => !used.includes(i)), rope = p.last === 'bag' || s.rng() < .35; p.last = rope ? 'rope' : 'bag'; if (rope && free.length) p.a.push({ k: 'rope', i: pick(s.rng, free), ph: s.rng() * 6, u: 1, T: 6.3 - v * 1.1 }); else p.a.push({ k: 'bag', e: p.i % 3, x: -p.wind * (200 + s.rng() * 200), y: 150 + s.rng() * 40, u: 1, V: 95 + v * 42 }); p.i++; p.next = (2.15 - v * .5) * (.85 + s.rng() * .3); s.ev.push({ k: 'tick' }); }
      for (const o of p.a) { if (o.k === 'rope') { o.u -= dt / o.T * (o === p.g ? .4 : 1); if (o.u <= 0) { o.out = 1; no(s, EYES[o.i][0] * 2, EYES[o.i][1], '휘리릭! 줄이 풀렸어요'); } } else if (o !== p.g) { o.x += p.wind * o.V * dt; o.y += clamp(170 - o.y, -60 * dt, 60 * dt); if (Math.abs(o.x) > 590) { o.out = 1; no(s, Math.sign(o.x) * 420, 120, '짐이 날아갔어요'); } } if (o.out && o === p.g) { p.g = null; s.hold = null; } }
      p.a = p.a.filter(o => !o.out); if (p.i >= p.n && !p.a.length && (p.end += dt) > .4) G.done(s, .02 + p.pt / p.n * 1.05); } },
  balloon: { icon: '🎈', tell: '꾹 누른 채 옆으로 옮겨요. 점선이 구름을 지날 때 손을 떼요!',
    open(s, p) { p.n = 7; p.i = 0; p.hit = 0; p.x = 0; p.fill = 0; p.fly = null; p.glow = 0; this.sky(s, p); },
    sky(s, p) { const r = s.rng, v = s.cfg.v; let q = 0; do { p.W = BANDS.map(() => (r() - .5) * 2.3); p.ph = r() * 6; p.x0 = -400 + r() * 800; p.cl = CLOUDY.map((y, i) => ({ x: this.path(s, p, p.x0, i + 1, 0), y, i })); } while (q++ < 80 && (p.cl.some(c => Math.abs(c.x) > 470) || Math.abs(p.x0 - p.x) < 150)); p.fill = 0; p.fly = null; },
    sway: (s, p, i) => s.cfg.v > 1.35 ? Math.sin(p.t * (1.1 + s.cfg.v * .25) + i * 1.3 + p.ph) * (s.cfg.v - 1.05) * .42 : 0, // 6일째부터 바람이 흔들린다
    path(s, p, x, n, live = 1) { for (let i = 0; i < n; i++) x += (p.W[i] + (live ? this.sway(s, p, i) : 0)) * (i ? 100 : GROUND - 65 - 50); return x; }, // 바람 층 n개를 지난 뒤의 가로 자리
    wide: s => 73 - s.cfg.v * 11 + s.up.track * 3,
    move(s, p, x) { if (!p.fly) p.to = clamp(x, -500, 500); },
    up(s, p) { if (p.fly) return; if (p.fill < 1) { s.ev.push({ k: 'plus', x: p.x, y: 120, s: '바람을 더 넣어요!' }); return; } p.fly = { x: p.x, y: GROUND - 50, c: 0, n: 0 }; s.ev.push({ k: 'whoosh' }); },
    step(s, p, dt) { const v = s.cfg.v; p.glow = Math.max(0, p.glow - dt); if (p.t > 60) return G.done(s, p.hit / (p.n * 3) * .9); if (!p.fly) { if (s.hold) { p.x += clamp((p.to ?? p.x) - p.x, -900 * dt, 900 * dt); p.fill = Math.min(1, p.fill + dt * 1.6); } else p.fill = Math.max(0, p.fill - dt * .3); return; }
      const f = p.fly, V = 210 + v * 30, i = Math.min(3, f.y > 65 ? 0 : f.y > -35 ? 1 : f.y > -135 ? 2 : 3), y = f.y; f.y -= V * dt; f.x += (p.W[i] + this.sway(s, p, i)) * V * dt; const c = p.cl[f.c]; if (c && y > c.y && f.y <= c.y) { f.c++; if (Math.abs(f.x - c.x) < this.wide(s)) { c.ok = 1; f.n++; p.hit++; ok(s, c.x, c.y, ['온도!', '습기!', '바람!'][c.i]); } else { c.miss = 1; s.combo = 0; s.ev.push({ k: 'tick' }); } } if (f.y < -250) { if (f.n === 3) { p.glow = 1.2; s.ev.push({ k: 'boom', x: 0, y: -60, s: '모두 쟀어요!' }); } else if (!f.n) no(s, 0, -60, '바람을 잘 봐요'); if (++p.i >= p.n) return G.done(s, .04 + p.hit / (p.n * 3) * 1.04 - slow(p.t, 34, 40)); this.sky(s, p); } } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 얼음 땅', moreTime: 260, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, WHEEL, DEEP, LIFT, CARY, GAPY, KINDS, KNAME, NET, PEGS, EYES, GROUND, BANDS, CLOUDY };
