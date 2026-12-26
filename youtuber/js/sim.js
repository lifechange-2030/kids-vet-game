// 유튜버 게임의 규칙 (달리기, 묘기 슛, 춤, 무궁화 꽃, 편집, 댓글 방어)
if (typeof module !== 'undefined') var { makeCore, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { cam: [60, 120, 200], edit: [60, 120, 200], mic: [60, 120] };
// do: 그 영상을 찍는 놀이(주제와 놀이는 늘 짝이 맞아야 한다), say: 오늘 찍을 영상, e: 주인공, tell: 하는 법, set: 배경 색 두 가지
const ROUNDS = {
  skate: { do: 'run', say: '스케이트보드로 달려 볼게요!', e: '🛹', name: '스케이트보드', tell: '톡! 점프, 두 번 톡톡! 더 높이', set: ['#a9def5', '#9aa6bd'] }, cat: { do: 'run', say: '도망가는 고양이를 쫓아라!', e: '🐱', name: '고양이 쫓기', tell: '고양이를 쫓아요! 톡 점프, 톡톡 더 높이', set: ['#ffd7a8', '#c98a5b'] },
  hoop: { do: 'shot', say: '농구 묘기 보여 줄게요!', e: '🏀', name: '농구 묘기', tell: '공을 뒤로 당겼다가 놓아 골대에 넣어요', set: ['#b9ecff', '#e8a35c'] }, cook: { do: 'shot', say: '달걀을 던져서 냄비에 쏙!', e: '🥚', name: '요리 묘기', tell: '달걀을 뒤로 당겼다가 놓아 냄비에 넣어요', set: ['#ffe39a', '#e8a35c'] },
  dance: { do: 'beat', say: '댄스 챌린지, 시작합니다!', e: '💃', name: '댄스', tell: '별이 줄에 닿는 순간 그 칸을 톡!', set: ['#ffc4dd', '#b48cf2'] }, robot: { do: 'beat', say: '로봇이랑 로봇 춤 출게요!', e: '🤖', name: '로봇 춤', tell: '로봇이 춤추게, 별이 줄에 닿을 때 톡!', set: ['#cfd3f7', '#8088c4'] },
  flower: { do: 'freeze', say: '무궁화 꽃이 피었습니다!', e: '🌺', name: '무궁화 꽃이', tell: '꾹 누르면 살금살금, 돌아보면 손을 떼요!', set: ['#c9f0c9', '#8ccf7a'] }, dino: { do: 'freeze', say: '공룡 술래한테 몰래 다가가기!', e: '🦖', name: '공룡 술래', tell: '꾹 누르면 살금살금, 공룡이 보면 손을 떼요!', set: ['#d9f0a8', '#8fb35a'] }
};
const COMMENTS = [['영상 너무 재밌어요!', 1], ['다음 편도 기대돼요', 1], ['편집 최고예요!', 1], ['저도 해 볼래요', 1], ['설명이 쉬워요', 1], ['오늘도 웃고 가요', 1], ['목소리가 좋아요', 1], ['응원할게요!', 1], ['소리가 조금 작아요', 1, '도움말이에요!'], ['몇 살 때 시작했어요?', 1],
  ['바보 같아', 0], ['진짜 못생겼다', 0], ['너 싫어, 꺼져', 0], ['집 주소 알려 줘', 0, '개인정보예요!'], ['전화번호가 뭐야?', 0, '개인정보예요!'], ['어느 학교 다녀?', 0, '개인정보예요!'], ['누르면 공짜 돈!', 0, '사기예요!'], ['비밀번호 알려 줘', 0, '개인정보예요!'], ['우리 몰래 만나자', 0, '위험해요!']];
const BAD = ['finger', 'blur', 'dark', 'sleep'], SONG = [...'무궁화꽃이피었습니다'];
// 의뢰는 [주제, 주제에 맞는 촬영 놀이, 그 영상의 편집이나 댓글]
const DAYS = [
  { name: '달리기 챌린지', time: 90, need: 4, v: 1, list: [['skate', 'run', 'cut'], ['cat', 'run']], hint: '톡 누르면 점프! 두 번 누르면 더 높이!' },
  { name: '던지기 챌린지', time: 110, need: 4, v: 1.1, list: [['hoop', 'shot', 'cut'], ['cook', 'shot']], hint: '뒤로 당겼다가 놓아요' },
  { name: '댄스 챌린지', time: 95, need: 4, v: 1, list: [['dance', 'beat'], ['robot', 'beat']], hint: '별이 줄에 닿을 때 톡!' },
  { name: '무궁화 챌린지', time: 95, need: 4, v: 1.2, list: [['flower', 'freeze', 'cut'], ['dino', 'freeze']], hint: '누르면 다가가고, 떼면 멈춰요' },
  { name: '악플 막기', time: 150, need: 6, v: 1.3, list: [['cat', 'run', 'chat'], ['hoop', 'shot', 'chat'], ['dance', 'beat']], hint: '나쁜 댓글만 톡톡 막아요!' },
  { name: '10콤보 도전', time: 150, need: 7, v: 1.4, list: [['skate', 'run', 'cut'], ['robot', 'beat', 'chat'], ['dino', 'freeze']], hint: '열 번 잇달아 성공하면 떡상!' },
  { name: '더 빠르게', time: 150, need: 6, v: 1.5, list: [['cook', 'shot', 'cut'], ['cat', 'run', 'chat'], ['dance', 'beat']], hint: '모두 빨라졌어요' },
  { name: '편집 마라톤', time: 155, need: 6, v: 1.6, list: [['skate', 'run', 'cut'], ['hoop', 'shot', 'cut'], ['robot', 'beat', 'cut']], hint: '찍을 때마다 편집까지!' },
  { name: '백만 구독 도전', time: 160, need: 6, v: 1.7, list: [['flower', 'freeze', 'chat'], ['cook', 'shot', 'cut'], ['dance', 'beat', 'chat']], hint: '백만 명이 보고 있어요' },
  { name: '전설의 채널 도전', time: 185, need: 9, v: 1.8, list: [['skate', 'run', 'cut'], ['cook', 'shot', 'chat'], ['robot', 'beat'], ['dino', 'freeze']], hint: '배운 챌린지를 모두 깨요!' }
];
const endless = k => { const ids = Object.keys(ROUNDS); return [0, 1, 2].map(i => { const id = ids[(k + i * 3) % ids.length]; return [id, ROUNDS[id].do, (k + i) % 2 ? 'cut' : 'chat']; }); };
const CANVAS = { x: -450, y: -200, w: 640, h: 410 }, LANE = i => -330 + i * 220, LINE = 205, FALL = 1.5, BALL0 = [-390, 150], GV = 1150;
// 잇달아 성공할수록 시청자가 늘고, 열 번이면 떡상
function hit(s, x, y, w) { s.cb = (s.cb || 0) + 1; s.view = (s.view || 0) + 100 * s.cb; s.ev.push({ k: 'snap', x, y, s: w || (s.cb > 2 ? `${s.cb}콤보!` : '') }); if (s.cb % 10 === 0) { s.money += 3; s.ev.push({ k: 'boom', x: 0, y: -90, s: '떡상!' }); } }
function miss(s, x, y, w) { s.cb = 0; s.ev.push({ k: 'no', x, y, s: w }); }
const hoop = (p, t) => [p.hx + Math.sin(t * p.w + p.ph) * p.ax, p.hy + Math.sin(t * p.w * 1.3 + p.ph) * p.ay];
const PLAYS = {
  run: { icon: '🏃', tell: '톡! 점프, 두 번 톡톡! 더 높이',
    open(s, p, v, r) { p.V = 300 + v * 85; p.d = 0; p.h = 0; p.vy = 0; p.j = 0; p.inv = 0; p.hits = 0; p.got = 0; p.ob = []; p.like = []; let x = 950; const K = ['low', 'low', 'pit', ...(v > 1.05 ? ['tall', 'pit'] : []), ...(v > 1.25 ? ['drone', 'tall'] : [])], H = { low: [105, 165, 105], tall: [170, 285, 170], pit: [120, 170, 120], drone: [45, 45, 45] };
      for (let i = 0; i < 13; i++) { const k = i < 2 ? 'low' : pick(r, K); p.ob.push({ k, x }); H[k].forEach((h, j) => p.like.push({ x: x + (j - 1) * 105, h })); x += p.V * (Math.max(1.05, 1.62 - v * .28) + r() * .35); } p.end = x - 200; },
    down(s, p) { if (p.j < 2) { p.vy = p.j ? 730 : 840; p.j++; p.pose = p.t; s.ev.push({ k: 'tick', up: p.j > 1 }); } },
    step(s, p, dt) { p.d += p.V * dt; p.V += dt * 5; p.inv = Math.max(0, p.inv - dt); if (p.h > 0 || p.vy > 0) { p.vy -= 2150 * dt; p.h += p.vy * dt; if (p.h <= 0) { p.h = 0; p.vy = 0; p.j = 0; } }
      for (const l of p.like) if (!l.on && Math.abs(l.x - p.d) < 56 && Math.abs(l.h - p.h - 50) < 80) { l.on = 1; p.got++; hit(s, -330, 90 - p.h, ' '); }
      for (const o of p.ob) { const d = Math.abs(o.x - p.d); if (o.hit || p.inv) continue; if (o.k === 'low' ? d < 48 && p.h < 52 : o.k === 'tall' ? d < 46 && p.h < 150 : o.k === 'pit' ? d < 72 && p.h <= 0 : d < 50 && p.h > 85 && p.h < 235) { o.hit = 1; p.hits++; p.inv = 1; if (o.k === 'pit') { p.vy = 620; p.h = 1; p.j = 1; } miss(s, -330, 0, pick(s.rng, ['아야!', '쿵!', '으악!'])); } }
      if (p.d > p.end) G.done(s, .42 + p.got / p.like.length * .7 - p.hits * (.12 - s.up.cam * .015)); } },
  shot: { icon: '🎯', tell: '공을 뒤로 당겼다가 놓아 골대에 넣어요',
    open(s, p, v, r) { p.n = 7; p.i = 0; p.made = 0; p.wait = 0; this.set(s, p); }, set(s, p) { const r = s.rng, v = s.cfg.v, m = Math.min(1.25, (v - 1) * 1.3 + p.i * .08); p.hx = 180 + r() * 250; p.hy = -110 + r() * 150; p.ax = m * 105 * r(); p.ay = m * 80; p.w = 1.1 + r() * .5; p.ph = r() * 6; p.b = null; p.aim = null; },
    move(s, p, x, y) { if (p.b || p.wait) return; const h = s.hold; p.aim = [clamp((h.x0 - x) * 4.6, -200, 1300), clamp((h.y0 - y) * 4.6, -1300, 250)]; },
    up(s, p) { const a = p.aim; p.aim = null; if (!a || p.b || p.wait) return; if (Math.hypot(...a) < 260) return; p.b = { x: BALL0[0], y: BALL0[1], vx: a[0], vy: a[1] }; s.ev.push({ k: 'whoosh' }); },
    step(s, p, dt) { if (p.t > 38) { p.wait = 0; p.i = p.n; } if (p.wait > 0) { if ((p.wait -= dt) <= 0) { p.wait = 0; if (p.i < p.n) this.set(s, p); } if (p.i < p.n || p.wait) return; } if (p.i >= p.n) { G.done(s, p.made / p.n * 1.22); return; } const b = p.b; if (!b) return; const y0 = b.y, h = hoop(p, p.t), R = 62 + s.up.cam * 7; b.vy += GV * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.vy > 0 && y0 <= h[1] && b.y >= h[1] - 1 && Math.abs(b.x - h[0]) < R) { p.made++; p.i++; p.wait = .75; p.in = p.t; hit(s, h[0], h[1], Math.abs(b.x - h[0]) < 20 ? '깔끔하게!' : '골인!'); return; } if (b.x > 640 || b.y > 330) { p.i++; p.wait = .5; miss(s, clamp(b.x, -400, 450), 100, '아깝다!'); } } },
  beat: { icon: '🎵', tell: '별이 줄에 닿는 순간 그 칸을 톡!',
    open(s, p, v, r) { p.ez = Math.max(0, 1 - v) * .5; p.q = .56 - Math.min(.2, (v - 1) * .22) + p.ez * 2; /* 진 뒤에는 간격과 판정이 넉넉하다 */ let t = 2, l = 1; p.notes = []; while (p.notes.length < 26) { l = clamp(l + pick(r, [-1, 1, 1, -1, 2, -2]), 0, 3); p.notes.push({ t, l }); t += p.q * (r() < .18 && v > 1.25 ? .5 : r() < .25 ? 2 : 1); } p.end = t + .8; p.sum = 0; p.kick = 0; p.lit = [0, 0, 0, 0]; },
    down(s, p, x, y) { const l = [0, 1, 2, 3].find(i => Math.abs(LANE(i) - x) < 108); if (l === undefined || y < -60) return; p.lit[l] = .18; const W = .17 + s.up.mic * .025 + p.ez, n = p.notes.filter(n => !n.on && n.l === l && Math.abs(n.t - p.t) < W).sort((a, b) => Math.abs(a.t - p.t) - Math.abs(b.t - p.t))[0]; if (!n) { p.bad += .008; s.cb = 0; s.ev.push({ k: 'note', f: 150 }); return; } const d = Math.abs(n.t - p.t); n.on = 1; p.sum += d < .085 ? 1 : .8; s.ev.push({ k: 'note', f: [523, 587, 659, 784, 880, 1047][l + (p.notes.indexOf(n) % 3)] }); hit(s, LANE(l), LINE - 90, d < .085 ? '완벽!' : '좋아!'); },
    step(s, p, dt) { p.lit = p.lit.map(v => Math.max(0, v - dt)); if (p.t >= p.kick * p.q) { s.ev.push({ k: 'note', f: p.kick % 2 ? 196 : 98, low: 1 }); p.kick++; } for (const n of p.notes) if (!n.on && !n.gone && p.t > n.t + .2 + p.ez) { n.gone = 1; miss(s, LANE(n.l), LINE - 60, '놓쳤다'); } if (p.t > p.end) G.done(s, p.sum / p.notes.length * 1.08); } },
  freeze: { icon: '🤫', tell: '꾹 누르면 살금살금, 돌아보면 손을 떼요!',
    open(s, p) { p.u = 0; p.caught = 0; p.stun = 0; p.rv = [0, 0]; this.sing(s, p); }, sing(s, p) { const v = s.cfg.v, r = s.rng; p.look = 0; p.syl = 0; p.next = .5; p.fast = (.3 - v * .06) * (.7 + r() * .7); p.turn = r() < .5 ? 3 + Math.floor(r() * 5) : 99; },
    step(s, p, dt) { p.stun = Math.max(0, p.stun - dt); p.go = !!s.hold && !p.stun; if (p.out) { if ((p.out += dt) > .9) G.done(s, 1.02 - p.caught * (.17 - s.up.mic * .02) - slow(p.t, 24, 40)); return; }
      if (p.go) { p.u += dt / 9.5; if (Math.floor(p.u * 12) > (p.mark || 0)) { p.mark = Math.floor(p.u * 12); hit(s, -470 + p.u * 800, 0, ' '); } if (p.u >= 1) { p.out = .01; s.ev.push({ k: 'boom', x: 250, y: -40, s: '터치!' }); return; } }
      if (p.look) { p.look += dt; if (p.look > .3 && p.go) { p.caught++; p.stun = 1; p.u = Math.max(0, p.u - .16); p.mark = Math.floor(p.u * 12); s.hold = null; miss(s, -470 + p.u * 800, -60, '걸렸다!'); } if (p.look > p.stay) this.sing(s, p); return; }
      p.rv = p.rv.map((v, i) => Math.min(.86, v + dt / (15 + i * 5))); if ((p.next -= dt) <= 0) { p.next = p.syl >= p.turn ? p.fast * .4 : p.fast; p.syl++; if (p.syl > SONG.length) { p.look = .01; p.stay = 1 + s.rng() * .8; s.ev.push({ k: 'ask' }); } else s.ev.push({ k: 'note', f: 330 + (p.syl % 3) * 60 }); } } },
  cut: { icon: '✂️', tell: '망친 장면만 톡톡 눌러 잘라요',
    open(s, p, v, r) { p.miss = 0; p.sp = 1; p.clips = []; for (const row of [0, 1]) { const bad = shuffle(r, [1, 1, 1, 1, 0, 0, 0, 0, 0]); bad.forEach((b, i) => p.clips.push({ row, x: (560 + i * 232 + row * 110) * (row ? -1 : 1), y: row ? 118 : -112, bad: b ? pick(r, BAD) : null, m: r() * 6 })); } },
    down(s, p, x, y) { const c = p.clips.find(c => !c.cut && Math.abs(c.x - x) < 114 && Math.abs(c.y - y) < 106); if (!c) return; if (c.bad) { c.cut = 1; hit(s, c.x, c.y - 30, '싹둑!'); } else if (!c.no) { c.no = 1; p.miss++; miss(s, c.x, c.y - 40, '이건 잘 찍혔어요'); } },
    step(s, p, dt) { p.sp += dt * .022; const v = (88 + s.cfg.v * 38) * p.sp * (1 - s.up.edit * .06); p.clips.forEach(c => { c.x += (c.row ? 1 : -1) * v * dt; if (c.bad && !c.cut && !c.gone && (c.row ? c.x > 640 : c.x < -640)) { c.gone = 1; p.miss++; miss(s, c.row ? 440 : -440, c.y - 40, '앗, 놓쳤어요'); } }); if (p.clips.every(c => c.cut || (c.row ? c.x > 640 : c.x < -640))) G.done(s, 1 - p.miss * .1); } },
  chat: { icon: '🛡️', tell: '나쁜 댓글만 톡! 좋은 댓글은 그냥 두어요',
    open(s, p, v, r) { const b = shuffle(r, COMMENTS.filter(c => !c[1])).slice(0, 8), a = shuffle(r, COMMENTS.filter(c => c[1])).slice(0, 7); p.q = shuffle(r, [...a, ...b]); p.fly = []; p.next = .3; p.i = 0; p.wrong = 0; p.side = 0; },
    down(s, p, x, y) { const c = p.fly.filter(c => !c.pop && !c.in && Math.abs(c.x - x) < 158 && Math.abs(c.y - y) < 56).sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y))[0]; if (!c) return; c.pop = .01; if (c.c[1]) { p.wrong++; miss(s, c.x, c.y - 30, c.c[2] || '좋은 댓글이었어요'); } else hit(s, c.x, c.y, '차단!'); },
    step(s, p, dt) { const T = (6.2 - s.cfg.v * 1.1) * (1 + s.up.mic * .08); if ((p.next -= dt) <= 0 && p.i < p.q.length) { p.next = 1.95 - s.cfg.v * .4; const k = p.i % 4, y = [-190, 210, -20, 100][(p.i * 3) % 4]; const sx = k % 2 ? 1 : -1; p.fly.push({ c: p.q[p.i++], x: sx * 700, y, x0: sx * 700, y0: y, u: 0 }); }
      p.fly.forEach(c => { if (c.pop) { c.pop += dt; return; } if (c.in) { c.in += dt; return; } c.u += dt / T; c.x = c.x0 * (1 - c.u); c.y = c.y0 + (40 - c.y0) * c.u; if (c.u > .84) { c.in = .01; if (c.c[1]) hit(s, c.x, c.y - 40, '고마워요!'); else { p.wrong++; p.hurt = p.t; miss(s, c.x, c.y - 60, c.c[2] || '앗, 나쁜 댓글!'); } } }); p.fly = p.fly.filter(c => !(c.pop > .3 || c.in > .3)); if (p.i >= p.q.length && !p.fly.length) G.done(s, 1.02 - p.wrong * .11); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '전설의 채널', moreTime: 175, endless });
if (typeof module !== 'undefined') module.exports = { G, CANVAS, LANE, LINE, FALL, BALL0, GV, SONG, hoop };
