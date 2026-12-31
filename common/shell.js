// 새 게임 네 편이 함께 쓰는 화면 틀 (메뉴, 조작, 소리, 저장, 결과). 게임마다 다른 것은 SKIN에서 가져온다
const $ = s => document.querySelector(s);
const ui = $('#ui'), cv = $('#cv'), stageEl = $('#stage');
const fresh = () => ({ coins: 0, up: G.freshUp(), stars: {}, open: 1, sound: true, fails: {}, got: {}, total: 0 });
let S = fresh();
try { S = { ...S, ...JSON.parse(localStorage.getItem(SKIN.key) || '{}') }; } catch (e) { /* 못 읽으면 새로 시작 */ }
const save = () => { try { localStorage.setItem(SKIN.key, JSON.stringify(S)); } catch (e) { /* 저장 없이 진행 */ } };
let mode = 'menu', T = 0, day = 1, game = null, paused = false, shake = 0, bits = [], banner = null, endT = 0, soundT = {}, touchT = 0, combo = 0;

// ── 화면 ──
g = cv.getContext('2d');
function fit() { const k = Math.min(innerWidth / 1200, innerHeight / 750), r = Math.min(2, k * (devicePixelRatio || 1)); stageEl.style.transform = `scale(${k}) translate(-50%,-50%)`; cv.width = Math.round(1200 * r); cv.height = Math.round(750 * r); cv.ratio = r; }
addEventListener('resize', fit);

// ── 소리 ──
let au, noise, beat = 0, beatT = 0;
function wake() { if (!au) { au = new (window.AudioContext || window.webkitAudioContext)(); noise = au.createBuffer(1, au.sampleRate, au.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; if (SKIN.talk && window.speechSynthesis) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } /* 아이패드는 첫 손길에 한 번 말해 둬야 목소리가 나온다 */ } if (au.state !== 'running') au.resume(); }
function tone(f, len, vol = .12, type = 'triangle', wait = 0, to = f) { if (!au || !S.sound) return; const o = au.createOscillator(), v = au.createGain(), t = au.currentTime + wait; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(au.destination); o.start(t); o.stop(t + len); }
function puff(len, freq, vol = .25) { if (!au || !S.sound) return; const n = au.createBufferSource(), f = au.createBiquadFilter(), v = au.createGain(), t = au.currentTime; n.buffer = noise; f.type = 'lowpass'; f.frequency.value = freq; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); n.connect(f).connect(v).connect(au.destination); n.start(t); n.stop(t + len); }
const song = (a, type, vol = .12, gap = .08) => a.forEach((f, i) => tone(f, .18, vol, type, i * gap));
let sayT = -9;
function say(t) { sayT = T; if (!S.sound || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t), v = speechSynthesis.getVoices().find(v => /^en[-_]US/.test(v.lang)); u.lang = 'en-US'; if (v) u.voice = v; u.rate = .8; speechSynthesis.speak(u); } catch (e) { /* 소리를 못 내면 글자로 보여 준다 */ } }
const canTalk = () => S.sound && !!window.speechSynthesis && speechSynthesis.getVoices().some(v => /^en/.test(v.lang)); // 영어 목소리가 없으면 글자를 바로 보여 준다
function music(dt) { if (!au || !S.sound || !game || game.end || paused || mode !== 'play') return; beatT -= dt; if (beatT > 0) return; const quiet = T - sayT < 2 ? .35 : 1; if ((SKIN.own || []).includes(game.now.k)) return; /* own: 자기 음악이 있는 놀이 */ beatT = game.left < 12 ? .13 : SKIN.tempo; tone(SKIN.bass[beat % SKIN.bass.length], .13, .05 * quiet); const l = SKIN.lead[beat % SKIN.lead.length]; if (beat % 32 > 7 && l) tone(l, .11, .022 * quiet); beat++; }
const buzz = ms => { if (navigator.vibrate) navigator.vibrate(ms); };
const often = (k, gap) => { if (T - (soundT[k] || -9) < gap) return false; soundT[k] = T; return true; }; // 같은 소리가 겹쳐 시끄럽지 않게

// ── 튀는 조각과 글자 ──
const PARTY = ['#ffd43b', '#ff6fa8', '#45b4f2', '#3fcf9a'];
function burst(x, y, n, colors = PARTY, v = 260) { for (let i = 0; i < n && bits.length < 240; i++) { const a = Math.random() * TAU, q = v * (.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 120, r: 4 + Math.random() * 8, c: colors[i % colors.length], t: 0, life: .4 + Math.random() * .5, gv: 700 }); } }
function pop(s, x, y, size = 38, c = '#fff') { if (s) bits.push({ s, x: clamp(x, 190, 1010), y: Math.max(120, y), vx: 0, vy: -50, r: size, c, t: 0, life: 1.2, gv: 0 }); }
function drawBits(dt) { for (const b of bits) { b.t += dt; b.vy += b.gv * dt; b.x += b.vx * dt; b.y += b.vy * dt; const u = 1 - b.t / b.life; if (u <= 0) continue; if (b.s) { g.globalAlpha = Math.min(1, u * 2); text(b.s, b.x, b.y, b.r * (b.t < .12 ? .6 + b.t * 4 : 1), b.c, 9); g.globalAlpha = 1; } else ball(b.x, b.y, b.r * u, b.c, 0); } bits = bits.filter(b => b.t < b.life); }
const up2 = () => 1 + Math.min(combo++, 10) * .06; // 잇달아 잘하면 소리가 높아진다
const REACT = {
  ok: e => { const k = up2(); song([659 * k, 988 * k], 'triangle', .12, .07); pop(e.s, e.x + CX, e.y + CY, 46, '#ffe25a'); burst(e.x + CX, e.y + CY + 30, 12, PARTY, 320); },
  no: e => { combo = 0; song([330, 262], 'triangle', .12, .08); pop(e.s, e.x + CX, e.y + CY, 38, '#ffd0c8'); shake = 5; },
  snap: e => { const k = up2(); tone(620 * k, .1, .12, 'triangle', 0, 900 * k); puff(.05, 2600, .22); pop(e.s, e.x + CX, e.y + CY - 40, 40, '#ffe25a'); burst(e.x + CX, e.y + CY, 8, PARTY, 230); },
  plus: e => { const k = up2(); tone(780 * k, .09, .08); pop(e.s, e.x + CX, e.y + CY, 34, '#fff'); }, grab: () => tone(660, .06, .08), tick: e => tone(e.up ? 880 : 560, .06, .1, 'triangle'), ask: () => song([784, 988], 'sine', .1, .07),
  eat: e => { const k = up2(); tone(320 * k, .14, .14, 'sine', 0, 760 * k); pop('꿀꺽!', e.x + CX, e.y + CY - 20, 34); burst(e.x + CX, e.y + CY, 9, PARTY, 240); },
  pop: e => { tone(360 + e.n * 45, .13, .11, 'triangle', 0, 200 + e.n * 30); if (e.n) burst(e.x + CX, e.y + CY, 7, PARTY, 260); if (e.n > 2) pop(`${e.n}`, e.x + CX, e.y + CY, 36); },
  bub: e => tone(200 + e.u * 420 + Math.random() * 60, .07, .1, 'sine', 0, 320 + e.u * 500), whoosh: () => { puff(.5, 1500, .3); tone(300, .4, .08, 'triangle', 0, 900); }, say: e => say(e.t),
  dab: e => { if (often('dab', .1)) { puff(.05, 900 + Math.random() * 500, .13); burst(e.x + CX, e.y + CY, 1, ['#fff'], 90); } }, pat: e => { tone(480 + e.n * 130, .1, .11, 'sine'); puff(.05, 1500, .15); burst(e.x + CX, e.y + CY, 6, ['#ffb3c6', '#fff'], 180); }, photo: e => { S.photos = [{ id: Object.keys(G.ROUNDS).find(k => G.ROUNDS[k] === game.round), look: e.look }, ...(S.photos || [])].slice(0, 2); save(); tone(1800, .05, .14, 'square'); puff(.12, 4000, .3); shake = 6; pop('찰칵!', CX, 230, 64, '#ffe25a'); burst(CX, 330, 20, PARTY, 420); },
  note: e => e.len ? tone(e.f, e.len, e.vol, e.type) : tone(e.f, e.low ? .12 : .2, e.low ? .09 : .13, e.low ? 'triangle' : 'square'),
  boom: e => { puff(.5, 900, .4); song([523, 659, 784, 1047], 'square', .1, .06); shake = 14; pop(e.s, e.x + CX, e.y + CY - 40, 60, '#ffe25a'); for (let i = 0; i < 3; i++) burst(e.x + CX, e.y + CY, 18, PARTY, 520); buzz(50); },
  game: e => { song([659, 880, 1175].slice(0, e.g), 'triangle', .11, .07); pop(['잘했어요!', '멋져요!', '완벽해요!'][e.g - 1], CX, 250, 62, '#ffe25a'); touchT = T; }, open: () => { touchT = T; }, enter: () => { tone(988, .1, .08); tone(784, .16, .08, 'triangle', .1); },
  cured: e => { S.got[game.id] = 1; if (SKIN.onRound) SKIN.onRound(game); save(); song([523, 659, 784, 1047, 1319], 'square', .1, .07); for (let i = 0; i < e.h; i++) burst(CX - 200 + i * 200, 260, 16, PARTY, 460); buzz(60); }
};

// ── 메뉴 ──
const starHtml = n => `<span class="stars">${[1, 2, 3].map(i => i <= n ? '<em>★</em>' : '★').join('')}</span>`;
function menu() {
  mode = 'menu'; game = null; bits = []; paused = false; banner = null; if (window.speechSynthesis) speechSynthesis.cancel(); const D = G.DAYS, n = D.length, more = S.open > n;
  ui.innerHTML = `<div class="menu"><h1>${SKIN.title}</h1><div class="top row"><div class="pill"><i></i>${S.coins}</div><button class="btn" id="snd">${S.sound ? '소리 켬' : '소리 끔'}</button><a class="btn" href="../index.html">다른 게임</a></div>
    <div class="map">${D.map((d, i) => `<button class="node ${i + 1 === S.open ? 'now' : ''}" data-n="${i + 1}" ${i + 1 > S.open ? 'disabled' : ''}><b>${i + 1}</b>${d.name}${i + 1 < S.open ? starHtml(S.stars[i + 1] || 0) : ''}</button>`).join('')}
    <button class="node wide ${more ? 'now' : ''}" data-n="${Math.max(S.open, n + 1)}" ${more ? '' : 'disabled'}>${more ? G.dayOf(S.open).name : SKIN.lock}</button></div>
    <div class="garage"><h2>${SKIN.shop}</h2>${Object.keys(G.UPGRADES).map(k => { const lv = S.up[k], c = G.UPGRADES[k], cost = c[lv]; return `<div class="up"><div>${SKIN.up[k]}<div class="dots">${c.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div><button class="btn go" data-up="${k}" ${cost === undefined || S.coins < cost ? 'disabled' : ''}>${cost === undefined ? '최고' : cost}</button></div>`; }).join('')}${SKIN.free ? `<button class="btn free" data-n="0">${SKIN.free}</button>` : ''}</div></div>`;
  ui.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { wake(); start(+b.dataset.n); });
  ui.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { wake(); const k = b.dataset.up; S.coins -= G.UPGRADES[k][S.up[k]]; S.up[k]++; save(); song([523, 784, 1047], 'square'); menu(); });
  $('#snd').onclick = () => { S.sound = !S.sound; save(); wake(); menu(); };
}
function start(n) { day = n; bits = []; paused = false; endT = 0; finger = null; combo = 0; touchT = T; mode = 'play'; game = G.newDay(n, S.up, Math.random, S.fails[n] || 0); ui.innerHTML = '<button class="pause" id="pz" aria-label="멈추기">Ⅱ</button>'; $('#pz').onclick = pause; banner = { s: game.cfg.hint, t: 3.2 }; }
function popup(html) { const v = document.createElement('div'); v.className = 'veil'; v.innerHTML = `<div class="pop">${html}</div>`; ui.append(v); return v; }
function pause() {
  if (paused || !game || game.end) return; paused = true; finger = null; G.up(game);
  const v = popup('<h2>잠깐 쉬어요</h2><div class="row"><button class="btn go big" id="res">계속하기</button><button class="btn" id="out">그만하기</button></div>');
  v.querySelector('#res').onclick = () => { paused = false; touchT = T; v.remove(); }; v.querySelector('#out').onclick = menu;
}
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });
function closing() {
  const s = game, n = G.starsOf(s), win = n > 0, earn = G.payOf(s); S.coins += earn; mode = 'end'; if (win) { S.stars[day] = Math.max(S.stars[day] || 0, n); S.open = Math.max(S.open, day + 1); delete S.fails[day]; } else S.fails[day] = (S.fails[day] || 0) + 1; if (SKIN.onEnd) SKIN.onEnd(n); save();
  song(win ? [523, 659, 784, 1047, 784, 1047] : [392, 330, 262], win ? 'square' : 'triangle', .12, .13);
  const info = `<div class="pill">${SKIN.point[1]} ${s.hearts} / ${s.cfg.need}</div>${SKIN.info ? `<div class="pill">${SKIN.info(s)}</div>` : ''}`;
  const v = popup(win ? `${starHtml(n)}<h2>${SKIN.win}</h2><div class="row"><div class="pill"><i></i>+${earn}</div>${info}</div><p class="fact">${SKIN.facts[(day - 1) % SKIN.facts.length]}</p><div class="row"><button class="btn go big" id="nx">다음</button><button class="btn" id="re">한 번 더</button><button class="btn" id="mn">처음으로</button></div>`
    : `<h2>${SKIN.lose}</h2><div class="row"><div class="pill"><i></i>+${earn}</div>${info}</div><p>괜찮아요! 다음에는 시간을 더 줄게요.</p><div class="row"><button class="btn go big" id="re">다시 도전</button><button class="btn" id="mn">도구 바꾸기</button></div>`);
  if (win) v.querySelector('#nx').onclick = () => start(day + 1); v.querySelector('#re').onclick = () => start(day); v.querySelector('#mn').onclick = menu;
}

// ── 조작 ──
const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 1200, y: (e.clientY - r.top) / r.height * 750 }; };
let finger = null;
const busy = () => mode !== 'play' || paused || game.end;
cv.addEventListener('pointerdown', e => { wake(); if (busy() || finger !== null && !(SKIN.multi || []).includes(game.now.k)) return; const p = pos(e); /* multi: 두 손으로 번갈아 누르는 놀이 */ if (p.y < 62) return; finger = e.pointerId; touchT = T; G.down(game, p.x - CX, p.y - CY); });
addEventListener('pointermove', e => { if (e.pointerId !== finger || busy()) return; const p = pos(e); touchT = T; G.move(game, p.x - CX, p.y - CY); });
['pointerup', 'pointercancel'].forEach(n => addEventListener(n, e => { if (e.pointerId !== finger) return; finger = null; if (!busy()) G.up(game); }));

// ── 매 순간 ──
function tick(dt) { T += dt; if (!paused && mode === 'play') { G.step(game, dt); game.ev.splice(0).forEach(e => REACT[e.k](e)); if (game.end) { endT += dt; if (endT > .9) closing(); } } music(dt); render(dt); }
function hand(x, y) { at(x + 10, y + 30, 1, () => { box(-11, -30, 22, 50, 11, '#fff', 5); box(-24, 4, 52, 46, 18, '#fff', 5); }, -.35); }
function guide(s) { // 처음 만나는 놀이는 바로, 그 뒤에는 손이 5초쯤 멈추면 손가락으로 알려 준다
  const p = s.now; if (s.phase !== 'work' || !(day === G.firstDay[p.k] && !s.hold && p.t < 14 || T - touchT > 5)) return; const q = SKIN.hand[p.k](s, p, T % 1.8 / 1.8); if (q) hand(...q);
}
function topBar(s) {
  g.fillStyle = INK; g.fillRect(-20, -20, 1240, 80); if (s.cfg.free) return text(s.cfg.name, 600, 41, 30, '#fff', 0); const L = Math.max(0, Math.ceil(s.left)), c = L < 11 ? '#ff9aa8' : '#fff', n = s.cfg.list.length; ball(36, 30, 20, c, 0); at(36, 30, 1, () => { g.beginPath(); g.moveTo(0, -11); g.lineTo(0, 0); g.lineTo(8, 5); shape(null, 4); }); text(`${L}초`, 66, 41, 31, c, 0, 'left');
  s.steps.forEach((k, i) => { const x = 196 + i * 54, on = i === s.si && s.phase === 'work'; ball(x, 30, on ? 25 : 21, i < s.si || s.phase === 'bye' ? '#8ee0a8' : on ? '#ffe37a' : '#c9d0e6', 0); emo(G.PLAYS[k].icon, x, 30, on ? 28 : 22); }); text(s.cfg.name, 600, 41, 30, '#fff', 0, 'center', 340);
  for (let i = 0; i < n * 3; i++) { g.globalAlpha = i < s.hearts ? 1 : .28; emo(SKIN.point[0], 800 + i * 34 + (i >= s.cfg.need ? 14 : 0), 30, 27); g.globalAlpha = 1; }
}
function render(dt) {
  g.setTransform(cv.ratio, 0, 0, cv.ratio, 0, 0); g.save(); g.lineJoin = g.lineCap = 'round'; shake = Math.max(0, shake - dt * 40); if (shake) g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  if (mode === 'menu' || !game) SKIN.menu(T);
  else { const s = game, p = s.now; g.save(); g.translate(CX, CY); const f = s.phase === 'hello' ? SKIN.hello : s.phase === 'bye' ? SKIN.bye : SKIN.paint[p.k]; f(s, p, T); if (s.phase === 'work') { box(-330, -335, 660, 56, 28, '#fff', 5); text(SKIN.tell && SKIN.tell(s, p) || G.PLAYS[p.k].tell, 0, -297, 28, INK, 0, 'center', 620); if (!paused && !s.end) guide(s); } g.restore(); topBar(s); }
  drawBits(paused ? 0 : dt); if (banner && !paused) { banner.t -= dt; if (banner.t > 0) text(banner.s, 600, 722, 40, '#fff', 12); else banner = null; } g.restore();
}
function swipeCard(s, p, face) { // 카드 밀기 놀이의 공통 그림
  const d = G.PLAYS[p.k], [L, R] = [d.left, d.right]; for (const [x, e, c, on] of [[-470, L, '#ffb3ab', p.dx < -60], [470, R, '#aee9b8', p.dx > 60]]) { box(x - 95, -120, 190, 300, 34, on ? '#ffe37a' : c, 6); emo(e[0], x, -10, 88); text(e[1], x, 128, 38, INK, 0); }
  const draw = (c, x, a) => at(x, 30 + Math.abs(x) * .06, 1, () => { box(-250, -170, 500, 340, 34, '#fff', 7); face(c); }, x / 1600 + (a || 0)); if (p.cards[p.i + 1] && !p.fly) at(0, 42, .96, () => box(-250, -170, 500, 340, 34, '#eef0f8', 6), .04);
  if (p.fly) draw(p.fly.c, p.fly.d * (.45 - p.gap) * 1900); else if (p.cards[p.i]) draw(p.cards[p.i], p.dx); text(`${Math.min(p.cards.length, p.i + 1)} / ${p.cards.length}`, 0, 270, 32, '#fff', 8);
}
let last = 0;
function loop(now) { tick(Math.min(.05, (now - last) / 1000 || 0)); last = now; requestAnimationFrame(loop); }
fit(); menu(); requestAnimationFrame(loop);
