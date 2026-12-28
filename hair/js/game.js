// 미용실 게임의 진행, 조작, 소리, 저장
const $ = s => document.querySelector(s);
const ui = $('#ui'), cv = $('#cv'), stageEl = $('#stage'), KEY = 'little-hair-v1';
const fresh = () => ({ coins: 0, up: freshUp(), stars: {}, open: 1, sound: true, album: [] });
let S = fresh();
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { /* 못 읽으면 새로 시작 */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 없이 진행 */ } };

let mode = 'menu', T = 0, day = 1, shop = null, paused = false, shake = 0, bits = [], banner = null, endT = 0, soundT = {};

// ── 화면 ──
g = cv.getContext('2d');
function fit() {
  const k = Math.min(innerWidth / 1200, innerHeight / 750), r = Math.min(2, k * (devicePixelRatio || 1));
  stageEl.style.transform = `scale(${k}) translate(-50%,-50%)`; cv.width = Math.round(1200 * r); cv.height = Math.round(750 * r); cv.ratio = r;
}
addEventListener('resize', fit);

// ── 소리 ──
let au, noise, wail, beat = 0, beatT = 0;
function wake() {
  if (!au) {
    au = new (window.AudioContext || window.webkitAudioContext)(); noise = au.createBuffer(1, au.sampleRate, au.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    wail = { o: au.createOscillator(), g: au.createGain() }; wail.g.gain.value = 0; wail.o.type = 'triangle'; wail.o.connect(wail.g).connect(au.destination); wail.o.start();
  }
  if (au.state !== 'running') au.resume();
}
function tone(f, len, vol = .12, type = 'triangle', wait = 0, to = f) {
  if (!au || !S.sound) return;
  const o = au.createOscillator(), v = au.createGain(), t = au.currentTime + wait;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(au.destination); o.start(t); o.stop(t + len);
}
function puff(len, freq, vol = .25) {
  if (!au || !S.sound) return;
  const n = au.createBufferSource(), f = au.createBiquadFilter(), v = au.createGain(), t = au.currentTime; n.buffer = noise; f.type = 'lowpass'; f.frequency.value = freq; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); n.connect(f).connect(v).connect(au.destination); n.start(t); n.stop(t + len);
}
const song = (a, type, vol = .12, gap = .08) => a.forEach((f, i) => tone(f, .18, vol, type, i * gap));
const BASS = [131, 196, 165, 196, 110, 165, 147, 196], LEAD = [659, 0, 784, 0, 880, 784, 659, 0, 587, 0, 659, 784, 523, 0, 587, 0];
function music(dt) {
  if (!au) return;
  const live = shop && !shop.end && !paused && S.sound && mode === 'play', on = live && shop.hold && (shop.tool === 'curl' || shop.tool === 'grow');
  wail.g.gain.setTargetAtTime(on ? .035 : 0, au.currentTime, .03); if (on) wail.o.frequency.value = shop.tool === 'grow' ? 420 + T * 900 % 260 : 170 + Math.sin(T * 30) * 12;
  if (!live) return;
  beatT -= dt; if (beatT > 0) return;
  beatT = !shop.free && shop.left < 12 ? .13 : .19;
  tone(BASS[beat % 8], .13, .06); if (beat % 32 > 7 && LEAD[beat % 16]) tone(LEAD[beat % 16], .12, .028, 'triangle'); beat++;
}
const buzz = ms => { if (navigator.vibrate) navigator.vibrate(ms); };
const often = (k, gap) => { if (T - (soundT[k] || -9) < gap) return false; soundT[k] = T; return true; }; // 같은 소리가 겹쳐 시끄럽지 않게

// ── 튀는 조각과 글자 ──
function burst(x, y, n, colors, v = 260) { for (let i = 0; i < n && bits.length < 240; i++) { const a = Math.random() * TAU, q = v * (.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 120, r: 4 + Math.random() * 8, c: colors[i % colors.length], t: 0, life: .4 + Math.random() * .5, gv: 700 }); } }
function pop(s, x, y, size = 38, c = '#fff') { bits.push({ s, x, y, vx: 0, vy: -60, r: size, c, t: 0, life: 1.1, gv: 0 }); }
function smoke(x, y, n) { for (let i = 0; i < n; i++) bits.push({ x: x + (Math.random() - .5) * 70, y, vx: (Math.random() - .5) * 50, vy: -80 - Math.random() * 80, r: 14 + Math.random() * 14, c: 'rgba(80,70,75,.6)', t: 0, life: .9, gv: 0 }); }
function drawBits(dt) {
  for (const b of bits) {
    b.t += dt; b.vy += b.gv * dt; b.x += b.vx * dt; b.y += b.vy * dt; const u = 1 - b.t / b.life; if (u <= 0) continue;
    if (b.lock) { g.globalAlpha = Math.min(1, u * 3); at(b.x, b.y, 1, () => { g.beginPath(); g.moveTo(0, -b.lock / 2); g.quadraticCurveTo(9, 0, 0, b.lock / 2); g.lineWidth = 17; g.strokeStyle = INK; g.stroke(); g.lineWidth = 10; g.strokeStyle = b.c; g.stroke(); }, b.t * b.spin); g.globalAlpha = 1; } else if (b.s) { g.globalAlpha = Math.min(1, u * 2); text(b.s, b.x, b.y, b.r * (b.t < .12 ? .6 + b.t * 4 : 1), b.c, 9); g.globalAlpha = 1; } else ball(b.x, b.y, b.r * u, b.c, 0);
  }
  bits = bits.filter(b => b.t < b.life);
}
const PARTY = ['#ffd43b', '#ff6fa8', '#45b4f2', '#3fcf9a'];
const REACT = {
  tool: e => { tone(620, .05, .08); if (e.tool === 'fine' && often('fine', 25)) pop('가위 끝은 손가락 위에 있어요', CX, 150, 34, '#ffd43b'); }, notyet: () => { song([300, 240], 'square', .1, .1); pop('조금만 더요!', CX, 150, 46, '#ffd43b'); },
  snip: e => { if (often('snip', .055)) { puff(.05, 5200, .3); tone(1500, .03, .05, 'square'); } if (bits.length < 90) bits.push({ lock: Math.min(110, Math.max(16, e.len)), c: DYE[e.c], x: e.x + CX, y: e.y + CY + e.len / 2, vx: (Math.random() - .5) * 90, vy: 20, spin: (Math.random() - .5) * 5, r: 1, t: 0, life: 1, gv: 900 }); },
  dye: e => { if (often('dye', .09)) { tone(330 + Math.random() * 120, .07, .05, 'triangle', 0, 260); burst(e.x + CX, e.y + CY, 2, [DYE[e.c]], 130); } },
  curled: e => { if (often('curled', .12)) { tone(1047, .08, .08); tone(1397, .1, .07, 'triangle', .06); burst(e.x + CX, e.y + CY, 4, ['#fff', '#ffd43b'], 150); } },
  burn: e => { if (often('burn', .4)) { puff(.35, 900, .3); shake = 8; pop('앗, 탔어요!', CX, 150, 46, '#ff8a9a'); for (let i = 0; i < 7; i++) bits.push({ x: e.x + CX + (Math.random() - .5) * 60, y: e.y + CY, vx: (Math.random() - .5) * 50, vy: -110, r: 16, c: 'rgba(80,70,90,.6)', t: 0, life: .9, gv: 0 }); } },
  grow: e => { if (often('grow', .12)) burst(e.x + CX, e.y + CY, 2, ['#7fe0a8', '#fff'], 120); }, dry: () => { if (often('dry', 1.5)) pop('발모제가 다시 차고 있어요', CX, 150, 32); },
  acc: e => { song([784, 1175], 'triangle', .12, .06); burst(e.x + CX, e.y + CY, 10, PARTY, 220); },
  level: e => { song([659, 880, 1175].slice(0, e.h), 'triangle', .11, .07); pop(['좋아요!', '멋져요!', '완벽해요!'][e.h - 1], CX, 150, 50, '#ffd43b'); },
  happy: e => { song([523, 659, 784, 1047, 1319], 'square', .1, .07); shake = 8; pop(['고마워요!', '마음에 들어요!', '최고예요!'][e.h - 1], CX, 150, 64, '#ffd43b'); for (let i = 0; i < e.h; i++) burst(CX - 120 + i * 120, 200, 16, PARTY, 420); buzz(60); },
  enter: () => { tone(988, .1, .08); tone(784, .16, .08, 'triangle', .1); }
};

// ── 메뉴 ──
const starHtml = n => `<span class="stars">${[1, 2, 3].map(i => i <= n ? '<em>★</em>' : '★').join('')}</span>`;
const UPNAME = { snap: '명품 가위', brush: '똑똑한 붓', iron: '빠른 고데기' };
const pack = s => ({ lion: s.lion, skin: s.skin, cape: s.cape, acc: s.hair.acc, rows: [s.hair.back, s.hair.bang].map(a => a.map(h => [Math.round(h.end), +h.curl.toFixed(1), h.col.join('')])) });
const unpack = p => { const h = makeHair(5, () => 0, () => 0); [h.back, h.bang].forEach((a, i) => a.forEach((q, j) => { const [e, c, col] = p.rows[i][j]; q.end = e; q.curl = c; q.col = [...col].map(Number); })); h.acc = p.acc; return { lion: p.lion, skin: p.skin, cape: p.cape, hair: h }; };
let album = S.album.map(unpack);
const MODELS = [2, 7, 10].map((n, i) => { const s = newDay(n, freshUp(), seeded(n * 5 + 2)); s.hair = s.photo; s.lion = i === 1; return s; });
function menu() {
  mode = 'menu'; shop = null; bits = []; paused = false; banner = null;
  const n = DAYS.length, more = S.open > n;
  ui.innerHTML = `<div class="menu"><h1>싹둑 미용실</h1><div class="top row"><div class="pill"><i></i>${S.coins}</div><button class="btn" id="snd">${S.sound ? '소리 켬' : '소리 끔'}</button><a class="btn" href="../index.html">다른 게임</a></div>
    <div class="map">${DAYS.map((d, i) => `<button class="node ${i + 1 === S.open ? 'now' : ''}" data-n="${i + 1}" ${i + 1 > S.open ? 'disabled' : ''}><b>${i + 1}</b>${d.name}${i + 1 < S.open ? starHtml(S.stars[i + 1] || 0) : ''}</button>`).join('')}
    <button class="node wide ${more ? 'now' : ''}" data-n="${Math.max(S.open, n + 1)}" ${more ? '' : 'disabled'}>${more ? dayOf(S.open).name : '슈퍼스타를 만나면 끝없는 예약!'}</button></div>
    <div class="garage"><h2>도구 바꾸기</h2>${Object.keys(UPGRADES).map(k => { const lv = S.up[k], cost = UPGRADES[k][lv]; return `<div class="up"><div>${UPNAME[k]}<div class="dots">${UPGRADES[k].map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div><button class="btn go" data-up="${k}" ${cost === undefined || S.coins < cost ? 'disabled' : ''}>${cost === undefined ? '최고' : cost}</button></div>`; }).join('')}<button class="btn free" id="free">자유 미용실</button></div></div>`;
  ui.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { wake(); start(+b.dataset.n); });
  ui.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { wake(); const k = b.dataset.up; S.coins -= UPGRADES[k][S.up[k]]; S.up[k]++; save(); song([523, 784, 1047], 'square'); menu(); });
  $('#free').onclick = () => { wake(); start(0); }; $('#snd').onclick = () => { S.sound = !S.sound; save(); wake(); menu(); };
}
function start(n) {
  day = n; bits = []; paused = false; endT = 0; mode = 'play'; shop = n ? newDay(n, S.up) : newFree();
  ui.innerHTML = '<button class="pause" id="pz" aria-label="멈추기">Ⅱ</button>'; $('#pz').onclick = pause; banner = { s: n ? shop.cfg.hint : '마음대로 꾸며 보세요!', t: 3 };
}
function popup(html) { const v = document.createElement('div'); v.className = 'veil'; v.innerHTML = `<div class="pop">${html}</div>`; ui.append(v); return v; }
function pause() {
  if (paused || shop.end) return;
  paused = true; up(shop);
  const v = popup('<h2>잠깐 쉬어요</h2><div class="row"><button class="btn go big" id="res">계속하기</button><button class="btn" id="out">그만하기</button></div>');
  v.querySelector('#res').onclick = () => { paused = false; v.remove(); }; v.querySelector('#out').onclick = menu;
}
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });
const FACTS = ['헤어드레서가 되려면 미용사 자격증이 필요해요.', '머리카락은 한 달에 1cm쯤 자라요.', '손님의 마음을 알려고 자르기 전에 이야기를 많이 나눠요.', '가위는 머리카락만 자르는 아주 날카로운 것을 써요.', '파마는 머리카락 속 모양을 약으로 바꾸어 구불구불하게 만들어요.', '사자의 갈기는 다 자란 수컷에게만 풍성하게 나요.', '사람 머리카락은 10만 가닥쯤 된대요.', '미용사는 연습용 가발로 수없이 연습해요.', '영화나 방송에서 배우의 머리를 만지는 헤어 디자이너도 있어요.', '도구를 깨끗이 소독하는 것도 미용사의 중요한 일이에요.'];
function finish() {
  const s = shop, n = starsOf(s), win = n > 0, earn = payOf(s);
  S.coins += earn; mode = 'end'; if (win) { S.stars[day] = Math.max(S.stars[day] || 0, n); S.open = Math.max(S.open, day + 1); } save();
  song(win ? [523, 659, 784, 1047, 784, 1047] : [392, 330, 262], win ? 'square' : 'triangle', .12, .13);
  const info = `<div class="pill">하트 ${s.hearts} / ${s.cfg.need}</div><div class="pill">손님 ${s.served}명</div>`;
  const v = popup(win ? `${starHtml(n)}<h2>손님들이 활짝 웃어요!</h2><div class="row"><div class="pill"><i></i>+${earn}</div>${info}</div><p class="fact">${FACTS[(day - 1) % FACTS.length]}</p><div class="row"><button class="btn go big" id="nx">다음 날</button><button class="btn" id="re">한 번 더</button><button class="btn" id="mn">미용실로</button></div>`
    : `<h2>하트가 조금 모자라요</h2><div class="row"><div class="pill"><i></i>+${earn}</div>${info}</div><p>${s.served < s.cfg.n ? '가위로 크게 자르고, 세밀 가위로 다듬으면 빨라요. 하트 두 개면 바로 완성해도 좋아요.' : '완성하기 전에 사진과 한 번 더 비교해 보세요.'}</p><div class="row"><button class="btn go big" id="re">다시 도전</button><button class="btn" id="mn">도구 바꾸기</button></div>`);
  if (win) v.querySelector('#nx').onclick = () => start(day + 1);
  v.querySelector('#re').onclick = () => start(day); v.querySelector('#mn').onclick = menu;
}

// ── 조작 ──
const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 1200, y: (e.clientY - r.top) / r.height * 750 }; };
let finger = null;
const busy = () => mode !== 'play' || paused || shop.end;
const near = (p, q, w, h) => Math.abs(p.x - q.x) <= w && Math.abs(p.y - q.y) <= h;
cv.addEventListener('pointerdown', e => {
  wake(); if (busy()) return; const p = pos(e), s = shop; let q;
  if (p.x > 890) {
    if (q = TOOLS.find(q => near(p, q, 66, 62))) setTool(s, q.k); else if (q = POTS.find(q => near(p, q, 44, 43))) setTool(s, 'dye', q.i); else if (q = PINS.find(q => near(p, q, 45, 54))) setTool(s, 'acc', q.i); return;
  }
  if (p.x < 312) {
    if (!s.free) { if (near(p, DONE, 145, 48)) done(s); return; }
    q = FREEB.find(q => near(p, q, 145, 46)); if (!q) return;
    if (q.k === 'next') { newGuest(s); REACT.enter(); } else { S.album.unshift(pack(s)); S.album.length = Math.min(3, S.album.length); album = S.album.map(unpack); save(); flash = 1; tone(1800, .05, .15, 'square'); puff(.12, 4000, .3); pop('찰칵!', CX, 150, 60, '#ffd43b'); }
    return;
  }
  if (finger === null) { finger = e.pointerId; down(s, p.x - CX, p.y - CY); }
});
addEventListener('pointermove', e => { if (e.pointerId !== finger || busy()) return; for (const q of e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]) { const p = pos(q); move(shop, p.x - CX, p.y - CY); } });
['pointerup', 'pointercancel'].forEach(n => addEventListener(n, e => { if (e.pointerId === finger) { finger = null; if (shop) up(shop); } }));

// ── 매 순간 ──
let flash = 0;
function tick(dt) {
  T += dt;
  if (!paused && mode === 'play') { step(shop, dt); shop.ev.splice(0).forEach(e => REACT[e.k](e)); if (shop.end) { endT += dt; if (endT > .9) finish(); } }
  music(dt); render(dt);
}
function hand(x, y) { at(x, y, 1, () => { box(-11, -30, 22, 50, 11, '#fff', 5); box(-24, 4, 52, 46, 18, '#fff', 5); }, -.35); }
function guide(s) { // 처음 만나는 일마다 손가락으로 알려 준다
  if (s.served || s.phase !== 'work' || s.free) return; const u = T % 1.8 / 1.8, c = s.score, say = (m, x, y) => text(m, x, y, 34, '#ffd43b', 10);
  if (day === 1 && !s.hold) { if (c.bang < .8) { hand(CX - 90 + u * 190, CY + goalEnd(s, s.hair.bang[10], true) + 28); say('점선을 따라 쓱!', CX, CY + 110); } else if (c.cut < .8) { hand(CX - 170 + u * 350, CY + goalEnd(s, s.hair.back[16], false) + 28); say('여기도 쓱!', CX, CY + 90); } else if (c.total >= 82) { hand(DONE.x + 40, DONE.y + 40 + Math.sin(T * 7) * 6); say('마음에 들면 완성!', 200, 690); } }
  if (day === 3 && c.dye < .5 && !s.hold) { if (s.tool !== 'dye') { const q = POTS[s.wish.colors[0]]; hand(q.x + 12, q.y + 34 + Math.sin(T * 7) * 6); say('색을 골라요', 1045, 690); } else { hand(CX - 130 + u * 260, CY - 60 + Math.sin(u * 12) * 30); say('쓱쓱 문질러요', CX, CY + 110); } }
  if (day === 5 && c.curl < .6 && !s.hold) { if (s.tool !== 'curl') { hand(TOOLS[2].x + 12, TOOLS[2].y + 40 + Math.sin(T * 7) * 6); say('고데기를 톡!', 1045, 390); } else { hand(CX - 140 + u * 60, CY + 100); say('대고 천천히 옮겨요', CX, CY + 230); } }
}
function render(dt) {
  g.setTransform(cv.ratio, 0, 0, cv.ratio, 0, 0); g.save(); g.lineJoin = g.lineCap = 'round';
  shake = Math.max(0, shake - dt * 40); if (shake) g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  if (mode === 'menu' || !shop) {
    room(T); g.fillStyle = '#fff'; g.fillRect(-20, 706, 1240, 60); g.fillStyle = INK; g.fillRect(-20, 702, 1240, 6);
    [...album, ...MODELS].slice(0, 3).forEach((m, i) => { g.save(); g.beginPath(); g.rect(0, 500, 1200, 202); g.clip(); at(880 + i * 130, 652 + Math.sin(T * 2 + i) * 4, .27, () => bust(m, m.hair, 3, T, false)); g.restore(); });
  } else { salon(shop, T, album); if (!paused && !shop.end) guide(shop); }
  drawBits(paused ? 0 : dt);
  if (banner && !paused) { banner.t -= dt; if (banner.t > 0) text(banner.s, 600, 712, 40, '#fff', 12); else banner = null; }
  if (flash > 0) { flash -= dt * 3; g.fillStyle = `rgba(255,255,255,${Math.max(0, flash)})`; g.fillRect(-20, -20, 1240, 790); }
  g.restore();
}
let last = 0;
function loop(now) { tick(Math.min(.05, (now - last) / 1000 || 0)); last = now; requestAnimationFrame(loop); }
fit(); menu(); requestAnimationFrame(loop);
