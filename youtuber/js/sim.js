// 유튜버 게임의 규칙 (촬영, 편집, 썸네일, 댓글, 생방송)
if (typeof module !== 'undefined') var { makeCore, swipePlay, clamp, dist, pick, shuffle, slow } = require('../../common/core.js');
const UPGRADES = { cam: [60, 120, 200], edit: [60, 120, 200], mic: [60, 120] };
// say: 오늘 찍을 영상, e: 주인공, set: 배경 색 두 가지
const ROUNDS = {
  cat: { say: '고양이랑 놀아 볼까?', e: '🐱', name: '고양이', set: ['#ffd7a8', '#c98a5b'] }, skate: { say: '스케이트보드 도전!', e: '🛹', name: '스케이트보드', set: ['#a9def5', '#9aa6bd'] },
  cook: { say: '피자를 만들어 보자!', e: '🍕', name: '피자 요리', set: ['#ffe39a', '#e8a35c'] }, robot: { say: '로봇을 움직여 볼게요', e: '🤖', name: '로봇', set: ['#cfd3f7', '#8088c4'] },
  soccer: { say: '축구 묘기 보여 줄게!', e: '⚽', name: '축구 묘기', set: ['#b9ecff', '#6cc46a'] }, dino: { say: '공룡 이야기 들려줄게', e: '🦖', name: '공룡', set: ['#d9f0a8', '#8fb35a'] },
  space: { say: '로켓을 날려 보자!', e: '🚀', name: '로켓', set: ['#5a5fae', '#383d7c'] }, dog: { say: '강아지랑 산책 가요', e: '🐶', name: '강아지', set: ['#c9f0c9', '#8ccf7a'] }
};
const COMMENTS = [['영상 너무 재밌어요!', 1], ['다음 편도 기대돼요', 1], ['편집 최고예요!', 1], ['저도 해 볼래요', 1], ['설명이 쉬워요', 1], ['오늘도 웃고 가요', 1], ['목소리가 좋아요', 1], ['응원할게요!', 1], ['소리가 조금 작아요', 1, '도움말이에요!'], ['몇 살 때 시작했어요?', 1],
  ['바보 같아', 0], ['진짜 못생겼다', 0], ['너 싫어, 꺼져', 0], ['집 주소 알려 줘', 0, '개인정보예요!'], ['전화번호가 뭐야?', 0, '개인정보예요!'], ['어느 학교 다녀?', 0, '개인정보예요!'], ['여기 누르면 공짜 돈!', 0, '사기예요!'], ['비밀번호 알려 줘', 0, '개인정보예요!'], ['우리 몰래 만나자', 0, '위험해요!']];
const ACTS = [['🎤', '노래'], ['💃', '춤'], ['😂', '웃긴 표정'], ['👋', '인사']], BAD = ['finger', 'blur', 'dark', 'sleep'];
const DAYS = [
  { name: '첫 영상', time: 80, need: 3, v: 1, list: [['cat', 'film', 'cut'], ['soccer', 'film']], hint: '카메라로 주인공을 따라가요' },
  { name: '썸네일 만들기', time: 90, need: 4, v: 1.05, list: [['cook', 'film', 'thumb'], ['dog', 'cut', 'thumb']], hint: '그림을 끌어다 꾸며요' },
  { name: '댓글이 왔어요', time: 110, need: 4, v: 1.1, list: [['robot', 'film', 'chat'], ['dino', 'cut', 'chat']], hint: '좋은 댓글은 오른쪽, 나쁜 댓글은 왼쪽' },
  { name: '첫 생방송', time: 110, need: 5, v: 1.15, list: [['skate', 'film', 'cut'], ['space', 'live']], hint: '시청자가 부탁한 것을 눌러요' },
  { name: '영상 두 개 더', time: 150, need: 6, v: 1.2, list: [['dog', 'film', 'cut'], ['cook', 'thumb', 'chat'], ['cat', 'live']], hint: '하루에 영상 세 개!' },
  { name: '빠른 주인공', time: 150, need: 6, v: 1.4, list: [['skate', 'film', 'thumb'], ['soccer', 'film', 'cut'], ['dino', 'chat']], hint: '주인공이 빨라졌어요' },
  { name: '실수 장면', time: 150, need: 6, v: 1.5, list: [['robot', 'cut', 'thumb'], ['cat', 'film', 'cut'], ['space', 'live']], hint: '망친 장면만 톡톡!' },
  { name: '두 개씩 부탁', time: 155, need: 6, v: 1.6, seq: 2, list: [['dog', 'live', 'chat'], ['cook', 'film', 'cut'], ['soccer', 'thumb', 'live']], hint: '부탁 두 개를 차례로 눌러요' },
  { name: '인기 폭발', time: 170, need: 6, v: 1.7, seq: 2, list: [['dino', 'film', 'chat'], ['space', 'cut', 'live'], ['skate', 'film', 'thumb']], hint: '구독자가 쑥쑥!' },
  { name: '특별 생방송', time: 200, need: 7, v: 1.8, seq: 3, list: [['cat', 'film', 'cut', 'thumb'], ['robot', 'chat', 'cut'], ['space', 'live', 'film']], hint: '세 개를 외워서 눌러요!' }
];
const CANVAS = { x: -450, y: -200, w: 640, h: 410 }, BTN = i => [-375 + i * 250, 215];
const PLAYS = {
  film: { icon: '🎥', tell: '화면을 끌어 주인공을 따라가요', // 테두리 안에 주인공을 담는다
    open(s, p, v, r) { p.len = 9; p.on = 0; p.x = 0; p.y = 20; p.fx = -330; p.fy = 170; p.hw = 150 + s.up.cam * 20; p.hh = 115 + s.up.cam * 14; p.to = [(r() - .5) * 800, (r() - .5) * 380]; p.tick = 0; },
    move(s, p, x, y) { p.fx = clamp(x, -500, 500); p.fy = clamp(y, -215, 250); },
    step(s, p, dt) { const v = 105 + s.cfg.v * 75, d = dist(p.x, p.y, ...p.to); if (d < 12) p.to = [(s.rng() - .5) * 860, (s.rng() - .5) * 400 + 15]; else { p.x += (p.to[0] - p.x) / d * v * dt; p.y += (p.to[1] - p.y) / d * v * dt; }
      p.in = Math.abs(p.x - p.fx) < p.hw * .8 && Math.abs(p.y - p.fy) < p.hh * .8; if (p.in) { p.on += dt; if ((p.tick += dt) > 1) { p.tick = 0; s.ev.push({ k: 'plus', x: p.fx, y: p.fy - p.hh, s: '좋아요!' }); } } if (p.t >= p.len) G.done(s, p.on / p.len * 1.25); } },
  cut: { icon: '✂️', tell: '망친 장면만 톡 눌러 잘라요',
    open(s, p, v, r) { const n = 9, bad = shuffle(r, [1, 1, 1, r() < .5 ? 1 : 0, 0, 0, 0, 0, 0]); p.clips = Array.from({ length: n }, (_, i) => ({ x: 620 + i * 285, bad: bad[i] ? pick(r, BAD) : null, m: r() * 6 })); p.miss = 0; },
    down(s, p, x, y) { const c = p.clips.find(c => !c.cut && Math.abs(c.x - x) < 130 && Math.abs(y) < 150); if (!c) return; if (c.bad) { c.cut = 1; s.ev.push({ k: 'ok', x: c.x, y: -130, s: '싹둑!' }); } else { p.miss++; s.ev.push({ k: 'no', x: c.x, y: -150, s: '이건 잘 찍혔어요' }); } },
    step(s, p, dt) { const v = (135 + s.cfg.v * 48) * (1 - s.up.edit * .07); p.clips.forEach(c => { c.x -= v * dt; if (c.bad && !c.cut && !c.gone && c.x < -640) { c.gone = 1; p.miss++; s.ev.push({ k: 'no', x: -430, y: -150, s: '앗, 놓쳤어요' }); } }); const l = p.clips[p.clips.length - 1]; if (l.x < -660 || p.clips.every(c => c.cut || c.x < -640)) G.done(s, 1 - p.miss * .15); } },
  thumb: { icon: '🖼️', tell: '그림을 끌어다 표지를 꾸며요',
    open(s, p, v, r) { p.sx = -130 + (r() - .5) * 260; p.sy = 20 + (r() - .5) * 60; p.bg = Math.floor(r() * 5); p.set = shuffle(r, ['⭐', '😮', '❤️', '🔥', '😂', '👑', '⚡', '🎉']).slice(0, 3).concat('대박'); p.pc = p.set.map((e, i) => ({ e, x: 400, y: -175 + i * 128, hx: 400, hy: -175 + i * 128, on: false })); },
    down(s, p, x, y) { const c = p.pc.filter(c => dist(c.x, c.y, x, y) < 95).sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y))[0]; if (c && !p.out) { s.hold.c = c; c.on = false; s.ev.push({ k: 'grab' }); } },
    move(s, p, x, y) { const c = s.hold.c; if (c) { c.x = x; c.y = y; } },
    up(s, p, h) { const c = h.c; if (!c) return; const C = CANVAS, inn = c.x > C.x + 35 && c.x < C.x + C.w - 35 && c.y > C.y + 35 && c.y < C.y + C.h - 35, hit = dist(c.x, c.y, p.sx, p.sy) < 128, two = p.pc.some(q => q !== c && q.on && dist(q.x, q.y, c.x, c.y) < 88);
      if (inn && !hit && !two) { c.on = true; s.ev.push({ k: 'snap', x: c.x, y: c.y, s: '착!' }); } else { c.x = c.hx; c.y = c.hy; if (inn) { p.bad += .04; s.ev.push({ k: 'no', x: 0, y: 250, s: hit ? '주인공이 가려져요' : '그림이 겹쳐요' }); } } },
    step(s, p, dt) { if (p.pc.every(c => c.on)) { if (!p.out) s.keep.thumb = { sx: p.sx, sy: p.sy, bg: p.bg, pc: p.pc.map(c => ({ e: c.e, x: c.x, y: c.y })) }; if ((p.out = (p.out || 0) + dt) > .8) G.done(s, 1 - slow(p.t, 15, 35)); } else p.out = 0; } },
  chat: swipePlay((s, v) => G.done(s, v), (s, v, r) => { const g = shuffle(r, COMMENTS.filter(c => c[1])), b = shuffle(r, COMMENTS.filter(c => !c[1])); return shuffle(r, [...g.slice(0, 4), ...b.slice(0, 4)]).map(c => ({ yes: !!c[1], s: c[0], why: c[2], look: Math.floor(r() * 6) })); }, { icon: '💬', tell: '좋은 댓글은 오른쪽, 나쁜 댓글은 왼쪽으로', good: '고마워요!', bad: '차단!', oops: '다시 생각해 봐요', left: ['🛡️', '차단'], right: ['❤️', '하트'] }),
  live: { icon: '🔴', tell: '시청자가 부탁한 것을 눌러요',
    open(s, p, v, r) { p.n = 7; p.i = 0; p.ok = 0; p.gap = .6; p.long = s.cfg.seq || 1; },
    ask(s, p) { p.want = Array.from({ length: p.long }, () => Math.floor(s.rng() * 4)); p.at = 0; p.max = p.time = (4.6 - s.cfg.v * .6) * (.65 + p.long * .35) + s.up.mic * .5; s.ev.push({ k: 'ask' }); },
    end(s, p, ok) { p.i++; p.want = null; p.gap = .7; if (ok) { p.ok++; s.ev.push({ k: 'ok', x: 0, y: -60, s: '와아!' }); } else s.ev.push({ k: 'no', x: 0, y: -60, s: '아쉬워요' }); },
    down(s, p, x, y) { if (!p.want) return; const i = ACTS.findIndex((_, i) => dist(x, y, ...BTN(i)) < 118); if (i < 0) return; p.act = i; p.actT = .6; if (i !== p.want[p.at]) return this.end(s, p, false); s.ev.push({ k: 'tick' }); if (++p.at >= p.want.length) this.end(s, p, true); },
    step(s, p, dt) { p.actT = Math.max(0, (p.actT || 0) - dt); if (p.want) { if ((p.time -= dt) <= 0) this.end(s, p, false); return; } if ((p.gap -= dt) > 0) return; if (p.i >= p.n) G.done(s, .1 + p.ok / p.n * .95); else this.ask(s, p); } }
};
const G = makeCore({ UPGRADES, ROUNDS, DAYS, PLAYS, more: '인기 채널', moreTime: 170 });
if (typeof module !== 'undefined') module.exports = { G, ACTS, BTN, CANVAS };
