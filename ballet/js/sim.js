// 발레리나 게임의 규칙 (자세 벽, 그랑 주테, 푸에테, 생쥐 왕, 물결 춤, 장미 받기)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { shoe: [60, 120, 200], mirror: [60, 120, 200], note: [60, 120] };
const ROUNDS = {
  nut: { say: '호두까기 인형 무대예요!', e: '🎄', name: '호두까기 인형', c: ['#ff8fb8', '#ffc3da'], bg: '#c9e6ff' }, swan: { say: '백조의 호수를 춰 볼까요?', e: '🦢', name: '백조의 호수', c: ['#ffffff', '#dfe9ff'], bg: '#a9c4ee' },
  sleep: { say: '잠자는 숲속의 공주예요', e: '🌹', name: '잠자는 공주', c: ['#ff9fae', '#ffd0d6'], bg: '#d5efc4' }, cinder: { say: '신데렐라가 무도회에 가요', e: '👠', name: '신데렐라', c: ['#8cc8ff', '#c5e4ff'], bg: '#e2d4ff' },
  doll: { say: '춤추는 인형 코펠리아!', e: '🎀', name: '코펠리아', c: ['#ffd35c', '#ffe9a6'], bg: '#ffdce6' }, giselle: { say: '달빛 아래 지젤이에요', e: '🌙', name: '지젤', c: ['#d8f0ff', '#ffffff'], bg: '#8f9bd8' },
  quixote: { say: '신나는 돈키호테예요!', e: '🌞', name: '돈키호테', c: ['#ff6b5c', '#ffb09f'], bg: '#ffe0a3' }, fire: { say: '반짝이는 불새가 될래요', e: '🔥', name: '불새', c: ['#ff9a2e', '#ffd05c'], bg: '#f5b3c0' }
};
// 자세. 엉덩이가 (0,0), 팔은 [팔꿈치, 손], 다리는 [무릎, 발끝, 발 각도]. side는 오른쪽을 보는 옆모습, dy는 바닥에서 뜬 높이
const POSES = [
  { n: '플리에', d: '무릎을 옆으로 굽혀요', arm: [[[-64, -66], [-108, -34]], [[64, -66], [108, -34]]], leg: [[[-66, 46], [-14, 100], Math.PI * .94], [[66, 46], [14, 100], .19]], dy: 28 },
  { n: '를르베', d: '발끝으로 높이 서요', arm: [[[-62, -146], [-15, -214]], [[62, -146], [15, -214]]], leg: [[[-7, 64], [-7, 128]], [[7, 64], [7, 128]]] },
  { n: '르티레', d: '한 발끝을 무릎에 대요', arm: [[[-66, -58], [-13, -36]], [[66, -58], [13, -36]]], leg: [[[-3, 64], [-3, 128]], [[72, 30], [10, 64]]] },
  { n: '아라베스크', d: '한 다리를 뒤로 쭉 뻗어요', side: 1, arm: [[[-52, -72], [-100, -62]], [[62, -108], [124, -128]]], leg: [[[2, 64], [2, 128]], [[-68, -12], [-140, -26]]] },
  { n: '아티튀드', d: '뒤로 든 다리를 굽혀요', side: 1, arm: [[[-62, -92], [-112, -78]], [[62, -148], [22, -214]]], leg: [[[2, 64], [2, 128]], [[-74, 4], [-108, -56]]] },
  { n: '그랑 주테', d: '공중에서 다리를 쭉 벌려요', side: 1, air: 1, arm: [[[-54, -84], [-108, -88]], [[58, -114], [112, -146]]], leg: [[[68, 6], [138, 10]], [[-68, 6], [-138, 10]]], dy: -34 }
];
const CARDX = i => -400 + i * 160, DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]], RING = [-330, 215], PADX = -270, JUMP = u => 150 + u * 500;
const DAYS = [
  { name: '첫 무대', time: 100, need: 4, v: 1.05, list: [['nut', 'wall', 'mice'], ['swan', 'leap']], hint: '벽이 오기 전에 같은 자세를!' },
  { name: '빙글빙글 푸에테', time: 110, need: 4, v: 1.15, list: [['swan', 'leap', 'spin'], ['sleep', 'wall', 'spin']], hint: '앞을 볼 때마다 톡! 점점 빨라져요' },
  { name: '높이 뛰어올라', time: 110, need: 4, v: 1.25, list: [['cinder', 'mice', 'wall'], ['giselle', 'spin', 'leap']], hint: '꾹 눌러 힘을 모아 뛰어요' },
  { name: '음악에 맞춰', time: 115, need: 4, v: 1.35, list: [['quixote', 'flow', 'spin'], ['fire', 'flow', 'mice']], hint: '화살표 쪽으로 쓱 밀어요' },
  { name: '장미가 쏟아져요', time: 140, need: 6, v: 1.45, list: [['swan', 'poise', 'wall'], ['nut', 'mice'], ['doll', 'flow', 'leap']], hint: '기울여서 장미를 받아요' },
  { name: '무대 연습', time: 140, need: 6, v: 1.55, list: [['sleep', 'spin', 'poise'], ['cinder', 'leap', 'flow'], ['quixote', 'wall']], hint: '조명이 켜졌어요!' },
  { name: '빠른 음악', time: 145, need: 6, v: 1.65, list: [['fire', 'poise', 'spin'], ['giselle', 'leap', 'wall'], ['nut', 'mice', 'flow']], hint: '음악이 빨라졌어요' },
  { name: '생쥐 왕의 복수', time: 145, need: 6, v: 1.75, list: [['swan', 'leap', 'poise'], ['doll', 'flow'], ['nut', 'mice', 'wall']], hint: '생쥐 왕이 또 왔어요!' },
  { name: '떨리는 첫 공연', time: 155, need: 6, v: 1.85, list: [['cinder', 'spin', 'poise'], ['fire', 'flow', 'leap'], ['quixote', 'mice', 'wall']], hint: '관객이 가득 찼어요' },
  { name: '커튼콜', time: 175, need: 7, v: 1.95, list: [['nut', 'mice', 'poise', 'wall'], ['giselle', 'flow', 'leap'], ['swan', 'poise', 'spin']], hint: '모두 일어나 박수를 쳐요!' }
];
const TAU2 = Math.PI * 2;
const PLAYS = {
  wall: { icon: '🧱', tell: '벽이 닿기 전에 같은 자세를 골라요!',
    open(s, p, v, r) { p.n = v > 1.5 ? 12 : 10; let l = -1; p.q = Array.from({ length: p.n }, () => { let k; do k = Math.floor(r() * 6); while (k === l); return l = k; }); p.i = 0; p.ok = 0; p.me = -1; this.set(s, p); },
    set(s, p) { p.lim = 3.7 - s.cfg.v * 1 - p.i * .025 + s.up.mirror * .15; p.u = 0; p.gap = 0; p.word = s.cfg.v > 1.4 && p.i % 2 === 1; }, // word: 그림 없이 이름만 보고 맞히는 벽
    down(s, p, x, y) { if (p.gap || y < 130) return; const i = [0, 1, 2, 3, 4, 5].find(i => Math.abs(CARDX(i) - x) < 80); if (i === undefined) return; p.me = i; s.ev.push({ k: 'note', f: [523, 587, 659, 784, 880, 1047][i] }); if (i === p.q[p.i] && p.u < .82) p.u = .82; },
    step(s, p, dt) { if (p.gap) { if ((p.gap += dt) > .55) { if (++p.i >= p.n) { p.i = p.n - 1; G.done(s, p.ok / p.n); } else this.set(s, p); } return; } p.u += dt / p.lim; if (p.u >= 1) { p.gap = .01; p.good = p.me === p.q[p.i]; if (p.good) { p.ok++; s.ev.push({ k: 'ok', x: 0, y: -150, s: `${POSES[p.me].n}!` }); } else s.ev.push({ k: 'no', x: 0, y: -150, s: `쿵! ${POSES[p.q[p.i]].n}였어요` }); } } },
  leap: { icon: '🦢', tell: '꾹 눌러 힘을 모으고, 떼면 그랑 주테!',
    open(s, p, v, r) { p.n = 9; let x = 0; p.w = 78 - v * 13 + s.up.shoe * 4; p.pad = [{ x: 0 }]; for (let i = 0; i < p.n; i++) p.pad.push({ x: x += 215 + r() * 340 }); p.i = 0; p.x = 0; p.cam = 0; p.ch = 0; p.sum = 0; p.on = 0; p.j = null; },
    down(s, p) { if (!p.j && !p.fall) { p.on = 1; p.ch = 0; s.ev.push({ k: 'grab' }); } },
    up(s, p) { if (!p.on) return; p.on = 0; p.j = { a: p.x, b: p.x + JUMP(this.pw(p)), u: 0 }; s.ev.push({ k: 'whoosh' }); }, pw: p => p.ch % 2 > 1 ? 2 - p.ch % 2 : p.ch % 2,
    step(s, p, dt) { p.cam += (p.pad[p.i].x - p.cam) * Math.min(1, dt * 6); if (p.fall) { if ((p.fall += dt) > .8) { p.fall = 0; p.x = p.pad[p.i].x; } return; } if (p.on) p.ch += dt * (.55 + s.cfg.v * .22); if (!p.j) return; p.j.u += dt / .58; p.x = p.j.a + (p.j.b - p.j.a) * Math.min(1, p.j.u); if (p.j.u < 1) return; p.j = null; const e = Math.abs(p.x - p.pad[p.i + 1].x); if (e < p.w) { const q = e < p.w * .42; p.i++; p.sum += q ? 1 : .8; p.run = q ? (p.run || 0) + 1 : 0; s.ev.push(q ? { k: 'ok', x: PADX, y: -120, s: p.run > 1 ? `완벽 ${p.run}번째!` : '완벽한 착지!' } : { k: 'snap', x: PADX, y: -80, s: '폴짝!' }); if (p.i >= p.n) G.done(s, p.sum / p.n - slow(p.t, 24, 50)); } else { p.fall = .01; p.run = 0; p.bad += .07; s.ev.push({ k: 'no', x: PADX, y: -60, s: '첨벙!' }); } } },
  spin: { icon: '🌀', tell: '얼굴이 앞을 볼 때마다 톡! 점점 빨라져요',
    open(s, p, v) { p.a = Math.PI * .2; p.n = v > 1.5 ? 20 : 16; p.c = 1; p.w = 3.6 + v * .7; p.sum = 0; p.cb = 0; p.top = 0; p.log = []; },
    hit(s, p, q, w) { p.c++; p.sum += q; p.log.push(q); if (q) { p.cb++; p.top = Math.max(p.top, p.cb); p.w = Math.min(7.2 + s.cfg.v * .5, p.w + .28); p.whip = p.t; s.ev.push({ k: 'note', f: 523 * 2 ** (Math.min(p.cb, 14) / 12) }, p.cb % 5 ? { k: 'snap', x: 0, y: -150, s: w } : { k: 'boom', x: 0, y: -120, s: `${p.cb}바퀴 연속!` }); } else { p.cb = 0; p.w = Math.max(3.6 + s.cfg.v * .7, p.w - 1.4); p.wob = p.t; s.ev.push({ k: 'no', x: 0, y: -150, s: w }); } },
    down(s, p) { if (p.c > p.n) return; const e = (p.a - p.c * TAU2) / p.w, a = Math.abs(e), k = .02 * s.up.shoe; if (e < -.42) return; if (a < .09 + k) this.hit(s, p, 1, '딱!'); else if (a < .19 + k) this.hit(s, p, .8, '좋아요'); else this.hit(s, p, 0, e < 0 ? '너무 빨라요' : '늦었어요'); },
    step(s, p, dt) { p.a += p.w * dt; if (p.c <= p.n && (p.a - p.c * TAU2) / p.w > .22) this.hit(s, p, 0, '휘청!'); if (p.c > p.n && (p.end = (p.end || 0) + dt) > .7) G.done(s, p.sum / p.n * 1.04); } },
  mice: { icon: '🐭', tell: '다가온 생쥐 쪽을 톡! 발차기. 요정은 그냥 두어요',
    open(s, p, v, r) { p.n = v > 1.5 ? 22 : 18; p.out = 0; p.next = .3; p.m = []; p.good = 0; p.done = 0; p.cd = 0; },
    down(s, p, x) { if (p.cd > 0) return; const d = x < 0 ? -1 : 1; p.kick = { d, at: p.t }; p.cd = .2; const q = p.m.filter(q => q.d === d && !q.fly && q.x < 262 + s.up.shoe * 10).sort((a, b) => a.x - b.x)[0]; if (!q) { s.ev.push({ k: 'dab', x: d * 160, y: 60 }); return; } if (q.k === 'fairy') { q.fly = .01; p.done++; p.bad += .03; s.ev.push({ k: 'no', x: d * 180, y: 0, s: '요정이었어요!' }); return; } if (--q.hp > 0) { q.x += 190; s.ev.push({ k: 'snap', x: d * 180, y: 0, s: '한 번 더!' }); return; } q.fly = .01; p.done++; p.good++; s.ev.push(q.k === 'king' ? { k: 'boom', x: d * 180, y: 0, s: '생쥐 왕 물리침!' } : { k: 'snap', x: d * 180, y: 0, s: p.good % 5 ? '' : `${p.good}마리!` }); },
    step(s, p, dt) { p.cd -= dt; const v = s.cfg.v; if (p.out < p.n && (p.next -= dt) <= 0) { const l = p.out === p.n - 1, k = l ? 'king' : s.rng() < .2 && p.out > 2 ? 'fairy' : 'mouse'; p.m.push({ d: s.rng() < .5 ? -1 : 1, x: 700, k, hp: l ? 3 : 1, V: (250 + v * 75) * (l ? .75 : .85 + s.rng() * .4) }); p.out++; p.next = l ? 0 : (1.42 - v * .32) * (.75 + s.rng() * .5); if (p.out === p.n - 1) p.next = 1.6; }
      for (const q of p.m) { if (q.fly) { q.fly += dt; continue; } q.x -= q.V * dt; if (q.x < 92) { q.fly = 9; p.done++; if (q.k === 'fairy') { p.good++; s.ev.push({ k: 'ok', x: q.d * 90, y: -20, s: '요정의 선물!' }); } else { p.hurt = p.t; s.ev.push({ k: 'no', x: 0, y: -120, s: '앗, 치마를 물었어요!' }); } } } p.m = p.m.filter(q => !(q.fly > 1)); if (p.done >= p.n) G.done(s, p.good / p.n * 1.03); } },
  flow: { icon: '🎵', tell: '화살표가 고리에 닿으면 그쪽으로 쓱 밀어요',
    open(s, p, v, r) { p.q = 1.14 - v * .24; let t = 2.1; p.notes = Array.from({ length: 18 }, (_, i) => { const n = { t, d: Math.floor(r() * 4) }; t += p.q * (r() < .2 && i % 4 === 3 ? 1.5 : 1); return n; }); p.end = t + .6; p.sum = 0; p.beat = 0; p.face = 0; p.cb = 0; },
    move(s, p, x, y) { const h = s.hold; if (h.used) return; const dx = x - h.x0, dy = y - h.y0; if (Math.hypot(dx, dy) < 55) return; h.used = 1; const d = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 1) : dy < 0 ? 2 : 3, n = p.notes.filter(n => !n.on && !n.gone).sort((a, b) => a.t - b.t)[0], e = n ? Math.abs(n.t - p.t) : 9; if (e > .36 + s.up.note * .03) return; p.face = d; p.ft = p.t; if (n.d === d) { n.on = 1; p.cb++; p.sum += e < .17 + s.up.note * .03 ? 1 : .8; s.ev.push({ k: 'note', f: [523, 587, 659, 698, 784, 880][p.notes.indexOf(n) % 6] }, p.cb % 8 ? { k: 'snap', x: RING[0], y: RING[1] - 90, s: e < .17 + s.up.note * .03 ? '우아해요!' : '좋아요' } : { k: 'boom', x: 0, y: -120, s: `${p.cb} 콤보!` }); } else { n.gone = 1; p.cb = 0; s.ev.push({ k: 'no', x: RING[0], y: RING[1] - 90, s: '다른 쪽!' }); } },
    step(s, p, dt) { if (p.t >= p.beat * p.q / 2) { s.ev.push({ k: 'note', f: p.beat % 2 ? 262 : 131, low: 1 }); p.beat++; } for (const n of p.notes) if (!n.on && !n.gone && p.t > n.t + .36) { n.gone = 1; p.cb = 0; s.ev.push({ k: 'no', x: RING[0], y: RING[1] - 90, s: '놓쳤어요' }); } if (p.t > p.end) G.done(s, p.sum / p.notes.length * 1.04); } },
  poise: { icon: '🌹', tell: '좌우로 끌어 기울여 장미를 받아요. 넘어지면 안 돼요!',
    open(s, p, v) { p.a = 0; p.w = 0; p.u = 0; p.down = 0; p.n = v > 1.5 ? 12 : 10; p.out = 0; p.next = .4; p.ro = []; p.got = 0; p.over = 0; },
    move(s, p, x) { p.u = clamp((x - s.hold.x0) / 190, -1.2, 1.2); }, up(s, p) { p.u = 0; },
    step(s, p, dt) { const v = s.cfg.v; if (p.down) { if ((p.down += dt) > 1) { p.down = 0; p.a = 0; p.w = 0; } } else { p.w += (p.a * (1.3 + v * .55) + p.u * 5.2 - p.w * (3 + s.up.shoe * .25)) * dt; p.a += p.w * dt; if (Math.abs(p.a) > 1.02) { p.down = .01; p.bad += .08; p.u = 0; if (s.hold) s.hold.x0 = s.hold.x; s.ev.push({ k: 'no', x: 0, y: -120, s: '휘청!' }); } }
      if (p.out < p.n && (p.next -= dt) <= 0) { p.out++; p.next = 1.95 - v * .38; const l = p.ro[p.ro.length - 1]; let x; do x = (s.rng() < .5 ? -1 : 1) * (60 + s.rng() * 165); while (l && Math.abs(x - l.x) < 50); p.ro.push({ x, u: 0 }); }
      const X = Math.sin(p.a) * 270; for (const q of p.ro) { if (q.on) { q.on += dt; continue; } q.u += dt / (2.3 - v * .35); if (!p.down && q.u > .78 && q.u < 1 && Math.abs(q.x - X) < 74 + s.up.mirror * 5) { q.on = .01; p.got++; p.over++; s.ev.push({ k: 'snap', x: q.x, y: -60, s: p.got % 4 ? '' : `${p.got}송이!` }); } else if (q.u >= 1.3) { q.on = 1; p.over++; s.ev.push({ k: 'plus', x: q.x, y: 180, s: '아쉬워요' }); } } p.ro = p.ro.filter(q => !(q.on > .4)); if (p.over >= p.n) G.done(s, p.got / p.n); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '세계 순회공연', moreTime: 185 });
if (typeof module !== 'undefined') module.exports = { G, POSES, CARDX, DIRS, RING, PADX, JUMP, TAU2 };
