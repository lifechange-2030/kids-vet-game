// 도예가 게임의 규칙 (흙 반죽, 물레 빚기, 무늬 새기기, 유약 입히기, 가마 불 맞추기). 쉬운 편이다
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { hand: [60, 120, 200], tool: [60, 120, 200], wood: [60, 120] }, CHEER = '도자기 명인!';
// care: 이 부탁에 맞는 놀이와 차례(반죽 → 빚기 → 무늬 → 유약 → 가마), main: 꼭 들어가야 하는 놀이, pot: 완성품 모양, z: 유약 빛깔, look: 부탁하는 사람
const ROUNDS = {
  rice: { say: '나만의 밥그릇을 빚어 주세요!', e: '🍚', name: '내 밥그릇', look: 1, bg: '#ffeac8', pot: 'bowl', z: 1, care: ['throw', 'glaze'], main: 'throw' },
  clay: { say: '흙에서 공기 방울을 빼 주세요!', e: '👐', name: '말랑한 흙', look: 4, bg: '#f5dcc6', pot: 'cup', z: 3, care: ['wedge', 'throw'], main: 'wedge' },
  wave: { say: '물결무늬를 새긴 컵이 좋아요!', e: '🌊', name: '물결 컵', look: 2, bg: '#d2edf7', pot: 'cup', z: 2, care: ['throw', 'carve'], main: 'carve' },
  jade: { say: '푸른 유약을 입힌 청자 병이요!', e: '🏺', name: '청자 병', look: 0, bg: '#d3f0e2', pot: 'bottle', z: 0, care: ['carve', 'glaze'], main: 'glaze' },
  moon: { say: '보름달처럼 둥근 항아리를 빚어 줘요!', e: '🌕', name: '달항아리', look: 3, bg: '#dcdcf5', pot: 'moon', z: 1, care: ['wedge', 'throw'], main: 'throw' },
  kiln: { say: '가마에 불을 알맞게 지펴 주세요!', e: '🔥', name: '가마 굽는 날', look: 5, bg: '#ffd9c2', pot: 'bowl', z: 2, care: ['glaze', 'fire'], main: 'fire' },
  gift: { say: '할머니께 드릴 꽃병을 구워 주세요!', e: '💐', name: '꽃병 선물', look: 2, bg: '#ffdbe6', pot: 'vase', z: 0, care: ['carve', 'fire'], main: 'fire' },
  fair: { say: '도자기 잔치에 낼 작품을 만들어요!', e: '🎪', name: '도자기 잔치', look: 1, bg: '#fff0b0', pot: 'moon', z: 2, care: ['wedge', 'throw', 'carve', 'glaze', 'fire'], main: 'throw' }
};
const DAYS = [
  { name: '공방 여는 날', time: 130, need: 4, v: 1, list: [['rice', 'throw'], ['clay', 'wedge']], hint: '점선에 맞춰 살살 밀어요' },
  { name: '빙글빙글 무늬', time: 135, need: 4, v: 1.05, list: [['wave', 'carve'], ['jade', 'glaze']], hint: '도구를 대고 선을 따라가요' },
  { name: '첫 가마', time: 140, need: 4, v: 1.1, list: [['kiln', 'fire'], ['rice', 'throw', 'glaze']], hint: '불을 금 사이에 두어요' },
  { name: '둥근 달항아리', time: 140, need: 4, v: 1.16, list: [['moon', 'wedge', 'throw'], ['gift', 'fire']], hint: '배가 볼록한 항아리예요' },
  { name: '물을 묻혀요', time: 200, need: 6, v: 1.24, list: [['wave', 'throw', 'carve'], ['clay', 'wedge'], ['kiln', 'fire']], hint: '흙이 마르면 물을 톡!' },
  { name: '꽃자리 쉬어 가기', time: 190, need: 6, v: 1.32, list: [['gift', 'carve', 'fire'], ['jade', 'glaze'], ['rice', 'throw']], hint: '꽃에서는 손을 떼요' },
  { name: '두 가지 유약', time: 195, need: 6, v: 1.4, list: [['jade', 'carve', 'glaze'], ['moon', 'throw'], ['clay', 'wedge']], hint: '그림과 같은 빛깔 통에 퐁당' },
  { name: '바람 부는 가마', time: 195, need: 6, v: 1.48, list: [['kiln', 'glaze', 'fire'], ['wave', 'carve'], ['rice', 'throw']], hint: '바람이 불면 장작을 더!' },
  { name: '바쁜 공방', time: 200, need: 6, v: 1.55, list: [['moon', 'wedge', 'throw'], ['gift', 'carve', 'fire'], ['jade', 'glaze']], hint: '주문이 많아요' },
  { name: '도자기 잔치', time: 260, need: 7, v: 1.62, list: [['fair', 'throw', 'carve', 'fire'], ['jade', 'glaze'], ['clay', 'wedge', 'throw']], hint: '모두 모여 구경해요!' }
];
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: CHEER }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 끝없는 판: 부탁마다 꼭 필요한 놀이에 하나를 더한다
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8], R = ROUNDS[id], x = R.care.filter(c => c !== R.main), y = x[k % x.length]; return [id, ...R.care.filter(c => c === R.main || c === y)]; }); };
const TWIST = 1.2; // 이 빠르기(5일째)부터 놀이마다 새 요소가 나온다
// ── 그릇 모양. u는 바닥 0, 입구 1. 반지름을 픽셀로 돌려준다 ──
const SHAPE = {
  bowl: { h: 180, r: u => 62 + 108 * Math.pow(Math.sin(u * Math.PI / 2), .85), name: '그릇' }, cup: { h: 210, r: u => 82 + 14 * u - 10 * Math.sin(u * Math.PI), name: '컵' },
  vase: { h: 320, r: u => 60 + 72 * Math.sin(Math.min(1, u * 1.18) * Math.PI) + 46 * Math.pow(u, 7), name: '꽃병' }, moon: { h: 290, r: u => 62 + 104 * Math.sin((u * .92 + .04) * Math.PI), name: '달항아리' },
  bottle: { h: 330, r: u => 50 + 92 * Math.exp(-(((u - .34) / .24) ** 2)) - 14 * u + 26 * Math.pow(u, 12), name: '병' }
};
const LV = 15, WX = -70, WY = 232, BOWL = [440, 140]; // 흙벽 칸 수, 물레 가운데와 판 높이, 물그릇
const LUMP = [0, 70], FOLD = [[0, 1], [1, 0], [-1, 0], [0, 1]]; // 흙덩이 가운데, 접는 방향
const CX2 = -40, CR = 200, CY2 = 40; // 무늬 새길 그릇의 가운데와 반지름
const TANK = [-230, 130], DIP = 86, FOOT = [-50, 50]; // 유약 통 자리, 유약이 찬 높이, 뒤집은 그릇 바닥
const MOUTH = [-130, 130], VENT = [-130, -136], PILE = [240, 190], FT = 27; // 아궁이, 숨구멍, 장작 더미, 불 때는 시간
const PLAYS = {
  wedge: { icon: '👐', tell: '화살표 쪽으로 쭉 밀어 접고, 올라온 방울을 톡톡!',
    open(s, p, v) { p.R = 3; p.r = 0; p.miss = 0; p.sq = [1, 1]; this.lump(s, p); }, lump(s, p) { p.st = 'fold'; p.f = 0; p.pull = 0; p.gap = 0; p.b = []; p.g = null; },
    rise(s, p) { const v = s.cfg.v, n = 5 + Math.floor(v * 1.5), m = v > TWIST ? 2 : 0; p.st = 'pop'; let q = 0; while (p.b.length < n + m && q++ < 600) { const a = s.rng() * 6.28, d = Math.sqrt(s.rng()), x = LUMP[0] + Math.cos(a) * d * 235, y = LUMP[1] + Math.sin(a) * d * 105; if (p.b.every(b => dist(b.x, b.y, x, y) > 92 - q * .08)) p.b.push({ x, y, stone: p.b.length >= n, t: -p.b.length * .16, r: 24 + s.rng() * 14 }); } },
    up2: b => b.t < 0 ? 0 : b.stone ? 1 : Math.min(1, b.t * 4) * (b.t % 3.6 < 2.7 ? 1 : .35), // 방울은 부풀었다 가라앉았다 한다
    down(s, p, x, y) { if (p.gap > 0 || p.st !== 'pop') return; const b = p.b.filter(b => b.t > 0 && dist(b.x, b.y, x, y) < 72 + s.up.hand * 5).sort((a, c) => dist(a.x, a.y, x, y) - dist(c.x, c.y, x, y))[0]; if (!b) { p.miss++; return; } if (b.stone) { p.g = b; s.ev.push({ k: 'grab' }); return; } p.b = p.b.filter(a => a !== b); s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'pop', n: Math.min(8, s.combo), x: b.x, y: b.y }); },
    move(s, p, x, y) { if (p.gap > 0 || !s.hold) return; if (p.g) { p.g.x = x; p.g.y = y; return; } if (p.st !== 'fold') return; const [dx, dy] = FOLD[(p.r + p.f) % 4]; p.pull = clamp(((x - s.hold.x0) * dx + (y - s.hold.y0) * dy) / 210, 0, 1); if (p.pull >= 1) { p.pull = 0; p.f++; p.sq = [1.25, .75]; s.hold = null; ok(s, ...LUMP, p.f > 1 ? '꾹꾹!' : '꾹!'); if (p.f >= 2) this.rise(s, p); } },
    up(s, p) { p.pull = 0; const b = p.g; p.g = null; if (!b) return; if (Math.abs(b.x - LUMP[0]) > 300 || Math.abs(b.y - LUMP[1]) > 165) { p.b = p.b.filter(a => a !== b); ok(s, b.x, b.y, '돌멩이 쏙!'); } },
    step(s, p, dt) { p.sq = p.sq.map(a => a + (1 - a) * Math.min(1, dt * 6)); for (const b of p.b) b.t += dt; if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, 1.05 - p.miss * .03 - slow(p.t, 36, 80)); s.hold = null; this.lump(s, p); } return; } if (p.st === 'pop' && !p.b.length) { p.gap = 1.1; s.ev.push({ k: 'boom', x: 0, y: 20, s: '말랑말랑!' }); } if (p.t > 75) G.done(s, (p.r + (p.st === 'pop' ? .5 : 0)) / p.R * .85); } },
  throw: { icon: '🏺', tell: '흙을 잡고 위로 쭉! 키를 키워요',
    open(s, p, v) { p.R = 3; p.r = 0; p.spin = 0; p.wet = .75; const a = s.round.pot, b = shuffle(s.rng, Object.keys(SHAPE).filter(k => k !== a)); p.kinds = [b[0], b[1], a]; this.lump(s, p); }, // 마지막에는 부탁받은 모양을 빚는다
    lump(s, p) { p.kind = p.kinds[p.r]; p.st = 'up'; p.H = 105; p.q = Array.from({ length: LV }, (_, i) => 118 - i * 2.5); p.gap = 0; p.calm = 0; p.ly = null; },
    want: (p, i) => SHAPE[p.kind].r(i / (LV - 1)), tol: s => 17 - s.cfg.v * 3.5 + s.up.hand, fit(s, p) { const e = this.tol(s); return p.q.filter((r, i) => Math.abs(r - this.want(p, i)) < e).length / LV; },
    worst(s, p) { let j = 0, D = -1; p.q.forEach((r, i) => { const d = Math.abs(r - this.want(p, i)); if (d > D) { D = d; j = i; } }); return j; }, Y: (p, i) => WY - i / (LV - 1) * p.H,
    down(s, p, x, y) { p.ly = y; if (s.cfg.v > TWIST && dist(x, y, ...BOWL) < 100) { s.hold = null; if (p.wet < .8) ok(s, BOWL[0], BOWL[1] - 40, '촉촉!'); p.wet = 1; s.ev.push({ k: 'bub', u: .6 }); } },
    move(s, p, x, y) { if (!s.hold || p.gap > 0 || p.st !== 'up' || Math.abs(x - WX) > 300) { p.ly = y; return; } const d = p.ly === null ? 0 : p.ly - y; p.ly = y; if (d <= 0) return; const h = SHAPE[p.kind].h, o = p.H; p.H = Math.min(h, p.H + d * .55); p.q = p.q.map(r => r + (82 - r) * Math.min(1, d / 260)); if (Math.floor(o / 30) !== Math.floor(p.H / 30)) s.ev.push({ k: 'pat', n: p.H / 90, x: WX, y: WY - p.H }); if (p.H >= h) { p.st = 'form'; s.hold = null; ok(s, WX, WY - h, '쑤욱! 키가 딱 맞아요'); } },
    step(s, p, dt) { const v = s.cfg.v; p.spin += dt * 7; if (p.gap > 0) { if ((p.gap -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, 1.08 - slow(p.t, 42, 85)); s.hold = null; this.lump(s, p); } return; } if (p.t > 85) return G.done(s, (p.r + (p.st === 'form' ? .3 + this.fit(s, p) * .6 : 0)) / p.R * .9); if (p.st !== 'form') return;
      if (v > TWIST) p.wet = Math.max(0, p.wet - dt * .1); const dry = p.wet < .28; if (dry !== p.dry && dry) s.ev.push({ k: 'plus', x: WX, y: -140, s: '흙이 말랐어요' }); p.dry = dry;
      if (s.hold) { const R = clamp(Math.abs(s.hold.x - WX), 22, 205), y = s.hold.y, sn = 34 - v * 9 + s.up.hand * 2; if (y > WY + 45 || y < WY - p.H - 60) return; let m = 0; p.q = p.q.map((r, i) => { const d = (this.Y(p, i) - clamp(y, WY - p.H, WY)) / 27, w = Math.exp(-d * d / 2); if (w < .05) return r; const a = this.want(p, i), to = Math.abs(R - a) < sn ? a : R, k = (to - r) * Math.min(1, w * dt * (dry ? 1.6 : 7)) * (to !== a && Math.abs(r - a) < this.tol(s) * .7 ? .12 : 1); /* 다 맞은 곳은 잘 안 망가진다 */ m += Math.abs(k); return r + k; }); if (m > 3 && Math.floor(p.t * 6) !== Math.floor((p.t - dt) * 6)) s.ev.push({ k: 'dab', x: s.hold.x, y }); }
      p.calm = this.fit(s, p) > .92 ? p.calm + dt : 0; if (p.calm > .25) { p.gap = 1.5; s.ev.push({ k: 'boom', x: WX, y: -40, s: `${SHAPE[p.kind].name} 완성!` }); } } },
  carve: { icon: '✏️', tell: '도는 그릇에 도구를 꾹 대고 위아래로! 점선을 따라 새겨요',
    open(s, p, v) { p.R = 4; p.r = 0; p.good = 0; p.n = 0; p.y = CY2; this.band(s, p); }, band(s, p) { const v = s.cfg.v, k = [0, 1, 2, 1][p.r], A = k ? 46 + v * 16 : 0; p.kind = k; p.A = A; p.m = k === 2 ? 4 : 3 + (p.r > 2 ? 1 : 0); p.base = CY2 + (s.rng() - .5) * 60; p.a = -.55; p.gap = 0; p.cut = []; p.hole = v > TWIST ? [1.5, 3.5, 5.3].map(c => [c - .16, c + .3]) : []; },
    guide(p, a) { if (!p.kind) return p.base; const q = a * p.m / (Math.PI * 2), w = p.kind === 1 ? Math.sin(q * Math.PI * 2) : Math.abs(((q * 2 + .5) % 2 + 2) % 2 - 1) * 2 - 1; return p.base - w * p.A; }, LAP: Math.PI * 2, isHole: (p, a) => p.hole.some(([b, c]) => a > b && a < c), speed: s => .66 + s.cfg.v * .2, tol: s => 40 - s.cfg.v * 5 + s.up.tool * 3,
    down(s, p, x, y) { p.y = clamp(y, -190, 240); }, move(s, p, x, y) { p.y = clamp(y, -190, 240); },
    step(s, p, dt) { if (p.gap > 0) { p.a += dt * 2; if ((p.gap -= dt) <= 0) { if (++p.r >= p.R) return G.done(s, .1 + p.good / p.n); this.band(s, p); } return; } p.a += this.speed(s) * dt; if (p.a < 0) return; const h = this.isHole(p, p.a), y = this.guide(p, p.a), on = !!s.hold, near = Math.abs(p.y - y) < this.tol(s), good = h ? !on : on && near; p.n += dt; if (good) p.good += dt; p.hit = good; if (on) p.cut.push([p.a, near && !h ? y + (p.y - y) * .3 : p.y, good]); const c = Math.floor(p.t * 2.5) !== Math.floor((p.t - dt) * 2.5); if (c && on && good) s.ev.push({ k: 'plus', x: CX2 + 40, y: p.y - 40, s: '' }); if (c && on && !good) s.ev.push({ k: 'tick' });
      if (p.a >= this.LAP) { p.gap = 1.2; const u = p.cut.filter(c => c[2]).length / Math.max(1, p.cut.length); u > .6 ? ok(s, CX2, CY2, ['줄무늬 완성!', '물결무늬 완성!', '뾰족무늬 완성!'][p.kind]) : s.ev.push({ k: 'plus', x: CX2, y: CY2, s: '다음 줄로!' }); } } },
  glaze: { icon: '💧', tell: '그릇을 끌어 유약에 퐁당! 초록 금에서 쏙 꺼내요',
    open(s, p, v) { p.n = 5; p.i = 0; p.got = 0; p.wrong = 0; p.two = v > 1.36; this.pot(s, p); },
    pot(s, p) { p.st = 'dip'; p.kind = p.i === p.n - 1 ? s.round.pot : pick(s.rng, ['bowl', 'cup', 'vase', 'moon']); p.z = p.two ? Math.floor(s.rng() * 2) : [s.round.z, 0, 1, 2, 3][p.i]; p.x = p.two ? -50 : TANK[0]; p.y = -150; p.u = 0; p.in = -1; p.g = null; p.gap = 0; p.spot = []; p.dr = 0; },
    tank: (p, x) => p.two ? Math.abs(x - TANK[0]) < 165 ? 0 : Math.abs(x - TANK[1]) < 165 ? 1 : -1 : Math.abs(x - TANK[0]) < 190 ? 0 : -1, good: s => [1, 2.7 - s.cfg.v * .5 + s.up.tool * .1], FULL: 3.4,
    down(s, p, x, y) { p.l = [x, y]; if (p.gap > 0 || p.st !== 'dip') return; if (dist(p.x, p.y, x, y) < 150) { p.g = [p.x - x, p.y - y]; s.ev.push({ k: 'grab' }); } },
    move(s, p, x, y) { if (p.gap > 0) return; if (p.st === 'wipe') { const a = p.l || [x, y], n = Math.ceil(dist(...a, x, y) / 20) || 1; p.l = [x, y]; for (let k = 1; k <= n; k++) { const X = a[0] + (x - a[0]) * k / n, Y = a[1] + (y - a[1]) * k / n; for (const c of p.spot) if (c.h > 0 && dist(c.x, c.y, X, Y) < 62) { c.h -= 20 / 70; if (c.h <= 0) { s.ev.push({ k: 'pat', n: 2, x: c.x, y: c.y }); } } } return; }
      if (!p.g) return; p.x = clamp(x + p.g[0], -440, 440); p.y = clamp(y + p.g[1], -170, 150); const j = this.tank(p, p.x); if (p.y > DIP - 20 && j < 0) p.y = DIP - 20; if (p.in < 0 && p.y > DIP && j >= 0) { if (p.two && j !== p.z) { p.wrong++; p.g = null; s.hold = null; p.y = -150; p.x = -50; return no(s, TANK[j], 0, '빛깔이 달라요'); } p.in = j; s.ev.push({ k: 'bub', u: .3 }); } if (p.in >= 0 && p.y < -20) this.out(s, p); },
    up(s, p) { p.g = null; if (p.st === 'dip' && p.in < 0) p.y = Math.min(p.y, -60); },
    out(s, p) { const [a, b] = this.good(s); p.in = -1; if (p.u < a) { s.ev.push({ k: 'plus', x: p.x, y: -60, s: '조금 더 담가요' }); return; } const good = p.u <= b; p.got += good ? 1 : .45; good ? ok(s, p.x, -80, '빛깔이 고와요!') : s.ev.push({ k: 'plus', x: p.x, y: -80, s: '조금 두꺼워요' }); p.st = 'turn'; p.gap = .75; s.hold = null; p.g = null; },
    step(s, p, dt) { if (p.gap > 0) { if ((p.gap -= dt) > 0) return; p.gap = 0; s.hold = null; p.l = null; if (p.st === 'turn') { p.st = 'wipe'; p.spot = Array.from({ length: 7 }, (_, i) => { const a = i * Math.PI * 2 / 7 + s.rng() * .3; return { x: FOOT[0] + Math.cos(a) * 128, y: FOOT[1] + Math.sin(a) * 58, h: 1, r: 26 + s.rng() * 12 }; }); return; } if (++p.i >= p.n) return G.done(s, .05 + p.got / p.n * 1.02 - p.wrong * .06 - slow(p.t, 45, 85)); return this.pot(s, p); }
      if (p.t > 80) return G.done(s, (p.i + (p.st === 'wipe' ? .5 : 0)) / p.n * .85); if (p.st === 'dip' && p.in >= 0) { const o = p.u; p.u = Math.min(this.FULL, p.u + dt); if (Math.floor(o * 4) !== Math.floor(p.u * 4)) s.ev.push({ k: 'bub', u: p.u / 4 }); if (o < 1 && p.u >= 1) s.ev.push({ k: 'ask' }); } if (p.st === 'wipe' && p.spot.every(c => c.h <= 0)) { p.gap = .8; p.st = 'end'; ok(s, ...FOOT, '바닥 깨끗!'); } } },
  fire: { icon: '🔥', tell: '장작을 아궁이로 쏙! 불이 너무 세면 숨구멍을 톡 열어요',
    open(s, p, v) { p.h = .4; p.add = 0; p.open2 = 0; p.good = 0; p.n = 0; p.g = null; p.wood = 0; p.wind = 0; p.nw = 6; p.last = 0; p.spark = 0; }, mid: p => .4 + Math.min(1, p.t / 22) * .3 + Math.sin(p.t * .5) * .04, half: s => .165 - s.cfg.v * .022 + s.up.wood * .008,
    down(s, p, x, y) { if (dist(x, y, ...VENT) < 82) { p.open2 = p.open2 ? 0 : 1; s.hold = null; s.ev.push({ k: 'tick', up: p.open2 }); s.ev.push({ k: 'plus', x: VENT[0] + 130, y: VENT[1] - 20, s: p.open2 ? '열었어요' : '닫았어요' }); return; } if (Math.abs(x - PILE[0]) < 140 && Math.abs(y - PILE[1]) < 95) { p.g = [x, y]; s.ev.push({ k: 'grab' }); } }, move(s, p, x, y) { if (p.g) p.g = [x, y]; },
    up(s, p) { const w = p.g; p.g = null; if (!w || dist(...w, ...MOUTH) > 165) return; p.add += .2; p.wood++; p.spark = .5; s.ev.push({ k: 'pop', n: 2, x: MOUTH[0], y: MOUTH[1] }); s.ev.push({ k: 'plus', x: MOUTH[0], y: 30, s: '화르르!' }); },
    step(s, p, dt) { const v = s.cfg.v, a = Math.min(p.add, dt * .24); p.add -= a; p.spark = Math.max(0, p.spark - dt); let loss = (.02 + v * .014) + (p.open2 ? .13 : 0); if (v > TWIST && (p.nw -= dt) <= 0) { p.nw = 7 - v; p.wind = 1.3; s.ev.push({ k: 'whoosh' }); } if (p.wind > 0) { p.wind -= dt; loss += .075; } p.h = clamp(p.h + a - loss * dt, 0, 1.08); const e = p.h - this.mid(p), w = this.half(s), on = Math.abs(e) < w; p.zone = on ? 0 : Math.sign(e); p.n += dt; if (on) { p.good += dt; if (Math.floor(p.good / 4) !== Math.floor((p.good - dt) / 4)) ok(s, MOUTH[0], -30, '딱 좋은 불!'); } if (p.t >= FT) G.done(s, .1 + p.good / p.n * 1.02); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 공방', moreTime: 225, endless });
if (typeof module !== 'undefined') module.exports = { G, PLAYS, TWIST, SHAPE, LV, WX, WY, BOWL, LUMP, FOLD, CX2, CR, CY2, TANK, DIP, FOOT, MOUTH, VENT, PILE, FT };
