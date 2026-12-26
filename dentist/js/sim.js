// 치과의사 게임의 규칙 (세균 잡기, 충치 갈기, 이 때우기, 치석 떼기, 유치 빼기, 교정 철사)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { mirror: [60, 120, 200], drill: [60, 120, 200], light: [60, 120] };
// care: 이 환자에게 맞는 치료와 차례(증상과 놀이는 늘 맞아야 한다), look: 얼굴, old: 할아버지와 할머니
const ROUNDS = {
  candy: { say: '사탕 먹고 그냥 잤어요…', e: '🍭', name: '사탕 대장', look: 0, bg: '#ffd9e6', care: ['scale', 'germ'] }, ache: { say: '어금니가 콕콕 쑤셔요', e: '🦷', name: '콕콕 어금니', look: 1, bg: '#cfe6ff', care: ['germ', 'drill', 'fill'] },
  wobble: { say: '아랫니가 흔들흔들해요!', e: '🧚', name: '흔들흔들 유치', look: 2, bg: '#e5dcff', care: ['pull', 'germ'] }, crooked: { say: '이를 나란히 하고 싶어요', e: '😬', name: '교정하는 날', look: 3, bg: '#ffeeb8', care: ['scale', 'brace'] },
  chip: { say: '넘어져서 앞니가 깨졌어요', e: '🛹', name: '깨진 앞니', look: 4, bg: '#d3f0cf', care: ['fill'] }, tea: { say: '차를 자주 마셔 치석이 생겼네', e: '🍵', name: '차 좋아하는 할머니', look: 5, old: 1, bg: '#e6e0cf', care: ['scale', 'germ'] },
  ice: { say: '아이스크림을 먹으면 이가 시려요', e: '🍦', name: '시린 이', look: 0, bg: '#c9f0f2', care: ['drill', 'fill'] }, photo: { say: '사진 찍기 전에 반짝반짝하게요!', e: '📸', name: '반짝 미소', look: 5, bg: '#ffdcc2', care: ['scale'] }
};
const DAYS = [
  { name: '첫 환자', time: 95, need: 4, v: 1, list: [['candy', 'germ'], ['tea', 'scale', 'germ']], hint: '충치균만 톡톡 잡아요!' },
  { name: '충치 치료', time: 125, need: 4, v: 1.1, list: [['ache', 'germ', 'drill'], ['ice', 'drill', 'fill']], hint: '혀가 올라오면 손을 떼요' },
  { name: '흔들흔들 유치', time: 105, need: 4, v: 1.2, list: [['wobble', 'pull', 'germ'], ['chip', 'fill']], hint: '이가 끝까지 기울 때 톡!' },
  { name: '교정하는 날', time: 110, need: 4, v: 1.3, list: [['crooked', 'scale', 'brace'], ['photo', 'scale']], hint: '세균을 피해 철사를 이어요' },
  { name: '바쁜 치과', time: 150, need: 6, v: 1.4, list: [['ache', 'drill', 'fill'], ['wobble', 'pull', 'germ'], ['tea', 'scale']], hint: '환자가 줄을 섰어요' },
  { name: '도망가는 치석', time: 150, need: 6, v: 1.55, list: [['crooked', 'brace'], ['candy', 'scale', 'germ'], ['ice', 'drill', 'fill']], hint: '치석이 옆으로 도망가요!' },
  { name: '더 빠르게', time: 150, need: 6, v: 1.7, list: [['wobble', 'pull', 'germ'], ['crooked', 'scale', 'brace'], ['chip', 'fill']], hint: '모두 빨라졌어요' },
  { name: '충치균 대습격', time: 165, need: 6, v: 1.82, list: [['ache', 'germ', 'drill', 'fill'], ['tea', 'scale', 'germ'], ['wobble', 'pull']], hint: '충치균이 몰려와요!' },
  { name: '간지럼 타는 혀', time: 165, need: 6, v: 1.93, list: [['ice', 'drill', 'fill'], ['crooked', 'scale', 'brace'], ['candy', 'germ']], hint: '혀가 자꾸 올라와요' },
  { name: '최고의 치과의사', time: 190, need: 7, v: 2.0, list: [['ache', 'germ', 'drill', 'fill'], ['wobble', 'pull', 'germ'], ['crooked', 'scale', 'brace']], hint: '모두 활짝 웃게 해 줘요!' }
];
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % 8]; return [id, ...ROUNDS[id].care.slice(-2)]; }); };
const ok = (s, x, y, w) => { s.combo = (s.combo || 0) + 1; s.ev.push({ k: 'snap', x, y, s: w || (s.combo > 2 ? `${s.combo}콤보!` : '') }); if (s.combo % 10 === 0) s.ev.push({ k: 'boom', x: 0, y: -40, s: '반짝반짝!' }); };
const no = (s, x, y, w) => { s.combo = 0; s.ev.push({ k: 'no', x, y, s: w }); };
// 입안의 이 16개. 0~7은 윗니, 8~15는 아랫니
const TOOTH = Array.from({ length: 16 }, (_, i) => { const x = -385 + (i % 8) * 110, q = (x / 385) ** 2; return [x, i < 8 ? -132 + q * 42 : 212 - q * 42]; });
const GUM = i => i < 8 ? -52 : 52, FILL = [0, 30], RING = 118;
const PLAYS = {
  germ: { icon: '🦠', tell: '충치균만 톡톡! 웃는 이는 그대로 둬요',
    open(s, p, v) { p.n = 20; p.i = 0; p.up = []; p.next = .3; p.hit = 0; p.bad2 = 0; p.tot = 0; p.last = -1; p.life = 3.1 - v * .72 + s.up.mirror * .12; },
    down(s, p, x, y) { const c = p.up.filter(c => !c.off && dist(c.x, c.y, x, y) < 74).sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y))[0]; if (!c) return; c.off = .01; if (c.good) { p.bad2++; no(s, c.x, c.y, '건강한 이예요!'); } else { c.got = 1; p.hit++; ok(s, c.x, c.y); } },
    step(s, p, dt) { if ((p.next -= dt) <= 0 && p.i < p.n) { p.next = 1.34 - s.cfg.v * .33; const f = TOOTH.map((_, i) => i).filter(i => !p.up.some(c => c.t === i)), t = [pick(s.rng, f), pick(s.rng, f)].sort((a, b) => p.last < 0 ? 0 : dist(...TOOTH[a], ...TOOTH[p.last]) - dist(...TOOTH[b], ...TOOTH[p.last]))[0], good = p.i > 2 && s.rng() < .22; if (!good) p.tot++; p.i++; p.last = t; p.up.push({ t, x: TOOTH[t][0], y: TOOTH[t][1], u: 0, good, k: Math.floor(s.rng() * 3), off: 0 }); }
      for (const c of p.up) { if (c.off) { c.off += dt; continue; } c.u += dt; if (c.u > p.life) { c.off = .01; if (!c.good) no(s, c.x, c.y, '이가 상했어요'); } } p.up = p.up.filter(c => c.off < .3); if (p.i >= p.n && !p.up.length) G.done(s, p.hit / p.tot * 1.08 - p.bad2 * .06); } },
  drill: { icon: '🔧', tell: '까만 곳을 꾹! 혀가 올라오면 얼른 떼요',
    open(s, p, v, r) { p.q = shuffle(r, [8, 9, 10, 11, 12, 13, 14, 15]).slice(0, 5); p.i = 0; p.hp = 1; p.tg = 0; p.next = 1.6; p.stun = 0; p.oops = 0; p.go = 0; },
    step(s, p, dt) { p.stun = Math.max(0, p.stun - dt); if (p.tg) { p.tg += dt; if (p.tg > 1.5) { p.tg = 0; p.next = 1 + s.rng() * (2.6 - s.cfg.v * .6); } } else if ((p.next -= dt) <= 0) { p.tg = .01; s.ev.push({ k: 'tick', up: 1 }); }
      const h = s.hold, [x, y] = TOOTH[p.q[p.i]]; p.go = !!h && !p.stun && dist(h.x, h.y, x, y) < 78; const W = .78 - s.cfg.v * .16 + s.up.mirror * .05; p.out = p.tg > W; if (p.go && p.out && p.tg < 1.35) { p.oops++; p.stun = .9; s.hold = null; no(s, x, y - 50, '앗, 혀 조심!'); return; }
      if (p.go) { p.hp -= dt / (1.75 - s.up.drill * .15); if (s.rng() < dt * 9) s.ev.push({ k: 'dab', x, y }); if (p.hp <= 0) { ok(s, x, y, '깨끗!'); p.hp = 1; if (++p.i >= p.q.length) { p.i = p.q.length - 1; p.hp = 0; G.done(s, 1.04 - p.oops * .11 - slow(p.t, 24, 32)); } } } if (p.t > 48) G.done(s, p.i / 5 * .45); } },
  fill: { icon: '💡', tell: '꾹 눌러 초록 칸까지 채워요',
    open(s, p) { p.i = 0; p.sum = 0; this.set(s, p); }, set(s, p) { p.st = 'pour'; p.lv = 0; p.zone = .6 + s.rng() * .28; p.zw = .075 - s.cfg.v * .012 + s.up.light * .012; p.c = 0; p.q = 0; p.r = 0; },
    pour(s, p) { const e = Math.abs(p.lv - p.zone); p.q = e < p.zw ? 1 : e < p.zw * 2 ? .6 : .2; p.st = 'light'; p.c = 0; p.q > .5 ? ok(s, 0, -40, p.q === 1 ? '딱 맞아요!' : '좋아요') : no(s, 0, -40, p.lv > p.zone ? '넘쳤어요' : '모자라요'); },
    ring: (s, p) => 2.1 - p.c * (.95 + s.cfg.v * .28),
    end(s, p, q) { p.sum += p.q * .55 + q * .45; p.st = 'gap'; p.c = 0; p.fin = q; q > .5 ? s.ev.push({ k: 'ok', x: FILL[0], y: -60, s: q === 1 ? '반짝!' : '굳었어요' }) : no(s, 0, -60, '빛이 빗나갔어요'); },
    down(s, p) { if (p.st !== 'light' || p.c < .25) return; const e = Math.abs(this.ring(s, p) - 1); s.hold = null; this.end(s, p, e < .13 + s.up.light * .02 ? 1 : e < .27 ? .6 : .15); }, up(s, p) { if (p.st === 'pour' && p.lv > .12) this.pour(s, p); },
    step(s, p, dt) { p.c += dt; if (p.st === 'pour') { if (s.hold) { p.lv += dt * (.38 + s.cfg.v * .13); if (p.lv >= 1.08) { s.hold = null; this.pour(s, p); } } else if (p.lv > .12) this.pour(s, p); else if (p.c > 7) { p.q = .1; p.st = 'light'; p.c = 0; } return; } if (p.st === 'light') { if (this.ring(s, p) < .55) this.end(s, p, .1); return; } if (p.c > .8) { if (++p.i >= 5) { p.i = 4; p.c = -9; G.done(s, p.sum / 5 * 1.03); } else this.set(s, p); } } },
  scale: { icon: '✨', tell: '잇몸 옆 노란 치석을 쓱쓱 문질러 떼요',
    open(s, p, v, r) { p.b = shuffle(r, TOOTH.map((_, i) => i)).slice(0, 13).map(t => ({ t, x: TOOTH[t][0], y: TOOTH[t][1] + GUM(t) * .5, hp: 1, m: 1.2 + r() * 2.4 })); p.n = p.b.length; p.lx = null; p.run = v > 1.45; },
    move(s, p, x, y) { if (p.lx !== null) { const d = Math.min(90, dist(x, y, p.lx, p.ly)), c = p.b.filter(c => !c.off && dist(c.x, c.y, x, y) < 66).sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y))[0]; if (c && d) { c.hp -= d / (300 + s.cfg.v * 60) * (1 + s.up.drill * .15); c.sh = .2; s.ev.push({ k: 'dab', x: c.x, y: c.y }); if (c.hp <= 0) { c.off = .01; ok(s, c.x, c.y); } } } p.lx = x; p.ly = y; }, up(s, p) { p.lx = null; },
    step(s, p, dt) { if (!s.hold) p.lx = null; for (const c of p.b) { if (c.off) { c.off += dt; continue; } c.sh = Math.max(0, (c.sh || 0) - dt); if (p.run && (c.m -= dt) <= 0 && c.hp > .3) { c.m = 2.2 + s.rng() * 2; const o = [c.t - 1, c.t + 1].filter(t => t >= 0 && t < 16 && (t < 8) === (c.t < 8) && !p.b.some(b => b.t === t && !b.off)); if (o.length) c.t = pick(s.rng, o); } const X = TOOTH[c.t][0], Y = TOOTH[c.t][1] + GUM(c.t) * .5; c.x += (X - c.x) * Math.min(1, dt * 9); c.y += (Y - c.y) * Math.min(1, dt * 9); }
      const left = p.b.filter(c => !c.off).length; if (!left) G.done(s, 1.05 - slow(p.t, 21 - s.cfg.v * 2.5, 30)); else if (p.t > 38) G.done(s, (1 - left / p.n) * .55); } },
  pull: { icon: '🧚', tell: '이가 양쪽 끝으로 기울 때마다 톡!',
    open(s, p) { p.i = 0; p.sum = 0; this.set(s, p); }, set(s, p) { p.a = 0; p.n = 0; p.sw = 0; p.gap = 0; p.m = 0; p.ready = 0; p.c = 0; }, tilt: p => Math.sin(p.a),
    down(s, p) { if (p.gap || p.ready) return; const u = Math.abs(this.tilt(p)), side = Math.round(p.a / Math.PI - .5); if (side === p.sw) return; p.sw = side; if (u > .8 - s.up.light * .04) { p.n++; ok(s, this.tilt(p) * 170, -60); if (p.n >= 7) { p.ready = .01; p.c = 0; s.ev.push({ k: 'ask' }); } } else { p.m++; no(s, 0, -80, '끝까지 기울 때 톡!'); } },
    move(s, p, x, y) { if (p.ready && !p.gap && s.hold.y0 - y > 90) { p.sum += clamp(1.04 - p.m * .09 - Math.max(0, p.c - 1.4) * .15 - Math.max(0, p.miss2 || 0) * .06, .15, 1); p.miss2 = 0; p.gap = .01; s.hold = null; s.ev.push({ k: 'ok', x: 0, y: -120, s: '쏙! 뽑았다' }); } },
    step(s, p, dt) { if (p.gap) { if ((p.gap += dt) > 1.2) { if (++p.i >= 3) { p.i = 2; p.gap = 1.2; G.done(s, p.sum / 3); } else this.set(s, p); } return; } p.c += dt; if (p.ready) { p.ready += dt; if (p.c > 7) { p.gap = .01; p.sum += .15; } return; } const o = Math.floor(p.a / Math.PI); p.a += dt * (2.5 + s.cfg.v * .85 + p.n * .16); if (Math.floor(p.a / Math.PI) > o && p.sw < o && p.a > 5) p.miss2 = (p.miss2 || 0) + 1; if (p.c > 14) { p.gap = .01; p.sum += .1; p.miss2 = 0; no(s, 0, -80, '다음 이를 볼게요'); } } },
  brace: { icon: '😬', tell: '세균을 피해 단추를 차례로 이어요',
    open(s, p, v, r) { p.jaw = 0; p.sum = 0; p.oops = 0; p.stun = 0; p.set = TOOTH.map(() => 0); p.off = TOOTH.map(() => (r() < .5 ? -1 : 1) * (12 + r() * 20)); this.start(s, p); },
    start(s, p) { const v = s.cfg.v, r = s.rng; p.i = 0; p.x = p.jaw ? 500 : -500; p.y = p.jaw ? 170 : -90; p.g = []; for (let j = 0; j < 7; j += v > 1.4 ? 1 : 1.5) p.g.push({ j, m: r() * 6, w: 1.3 + v * .75 + r() * .7 }); }, at: (p, i) => { const t = p.jaw ? 15 - i : i; return [TOOTH[t][0], TOOTH[t][1] + (p.set[t] ? 0 : p.off[t])]; },
    foe(p, g) { const a = this.at(p, Math.floor(g.j)), b = this.at(p, Math.min(7, Math.floor(g.j) + 1)); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + Math.sin(p.t * g.w + g.m) * 95]; },
    step(s, p, dt) { p.stun = Math.max(0, p.stun - dt); if (s.hold && !p.stun) { const h = s.hold, d = dist(h.x, h.y, p.x, p.y), m = Math.min(d, 560 * dt); if (d > 1) { p.x += (h.x - p.x) / d * m; p.y += (h.y - p.y) / d * m; } } const [x, y] = this.at(p, p.i); if (dist(p.x, p.y, x, y) < 40) { const t = p.jaw ? 15 - p.i : p.i; p.set[t] = 1; ok(s, x, y); if (++p.i > 7) { if (p.jaw) { p.i = 7; G.done(s, 1.05 - p.oops * .075 - slow(p.t, 22, 30)); return; } p.jaw = 1; s.hold = null; this.start(s, p); return; } }
      if (!p.stun) for (const g of p.g) { const [a, b] = this.foe(p, g); if (dist(a, b, p.x, p.y) < 44) { p.oops++; p.stun = .7; p.x += (p.jaw ? 1 : -1) * 72; no(s, a, b, '세균에 닿았어요'); break; } } if (p.t > 42) G.done(s, (p.jaw * 8 + p.i) / 16 * .5); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '끝없는 진료', moreTime: 175, endless });
if (typeof module !== 'undefined') module.exports = { G, TOOTH, GUM, PLAYS };
