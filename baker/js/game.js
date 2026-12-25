// 빵집 게임의 진행, 조작, 소리, 저장
const $ = s => document.querySelector(s);
const ui = $('#ui'), cv = $('#cv'), stageEl = $('#stage'), KEY = 'little-baker-v1';
const fresh = () => ({ coins: 0, up: freshUp(), stars: {}, open: 1, sound: true, fails: {} });
let S = fresh();
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { /* 못 읽으면 새로 시작 */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 없이 진행 */ } };

let mode = 'menu', T = 0, day = 1, shop = null, tower = null, cam = 0, paused = false, shake = 0, bits = [], banner = null, endT = 0;

// ── 화면 ──
g = cv.getContext('2d');
function fit() {
  const k = Math.min(innerWidth / 1200, innerHeight / 750), r = Math.min(2, k * (devicePixelRatio || 1));
  stageEl.style.transform = `scale(${k}) translate(-50%,-50%)`; cv.width = Math.round(1200 * r); cv.height = Math.round(750 * r); cv.ratio = r;
}
addEventListener('resize', fit);

// ── 소리 ──
let au, noise, squirt, beat = 0, beatT = 0;
function wake() {
  if (!au) {
    au = new (window.AudioContext || window.webkitAudioContext)(); noise = au.createBuffer(1, au.sampleRate, au.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    squirt = { o: au.createOscillator(), g: au.createGain() }; squirt.g.gain.value = 0; squirt.o.type = 'triangle'; squirt.o.connect(squirt.g).connect(au.destination); squirt.o.start();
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
const BASS = [131, 196, 165, 196, 147, 220, 175, 220], LEAD = [523, 659, 784, 659, 587, 698, 880, 698, 523, 784, 1047, 784, 698, 587, 494, 0];
function music(dt) {
  if (!au) return;
  const live = (mode === 'shop' && !shop.end || mode === 'tower' && !tower.end) && !paused && S.sound, pipe = live && mode === 'shop' && shop.piping !== null;
  squirt.g.gain.setTargetAtTime(pipe ? .09 : 0, au.currentTime, .02); if (pipe) squirt.o.frequency.value = 260 + shop.plates[shop.sel].level * 620; // 차오를수록 소리가 높아져 귀로도 맞출 수 있다
  if (!live) return;
  beatT -= dt; if (beatT > 0) return;
  beatT = mode === 'shop' && (shop.feverT > 0 || shop.left < 15) ? .13 : .18;
  tone(BASS[beat % 8], .14, .07); if (beat % 32 > 7 && LEAD[beat % 16]) tone(LEAD[beat % 16], .1, .03, 'square'); beat++;
}
const buzz = ms => { if (navigator.vibrate) navigator.vibrate(ms); };

// ── 튀는 조각과 글자 ──
function burst(x, y, n, colors, v = 260) { for (let i = 0; i < n && bits.length < 240; i++) { const a = Math.random() * TAU, q = v * (.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 120, r: 4 + Math.random() * 8, c: colors[i % colors.length], t: 0, life: .4 + Math.random() * .5, gv: 700 }); } }
function pop(s, x, y, size = 38, c = '#fff') { bits.push({ s, x, y, vx: 0, vy: -60, r: size, c, t: 0, life: 1.1, gv: 0 }); }
function smoke(x, y, n) { for (let i = 0; i < n; i++) bits.push({ x: x + (Math.random() - .5) * 70, y, vx: (Math.random() - .5) * 50, vy: -80 - Math.random() * 80, r: 14 + Math.random() * 14, c: 'rgba(80,70,75,.6)', t: 0, life: .9, gv: 0 }); }
function drawBits(dt) {
  for (const b of bits) {
    b.t += dt; b.vy += b.gv * dt; b.x += b.vx * dt; b.y += b.vy * dt; const u = 1 - b.t / b.life; if (u <= 0) continue;
    if (b.slab) layer(b.x, b.y, b.slab, b.i); else if (b.s) { g.globalAlpha = Math.min(1, u * 2); text(b.s, b.x, b.y, b.r * (b.t < .12 ? .6 + b.t * 4 : 1), b.c, 9); g.globalAlpha = 1; } else ball(b.x, b.y, b.r * u, b.c, 0);
  }
  bits = bits.filter(b => b.t < b.life);
}
const PARTY = ['#ffc531', '#ff7eb0', '#6cb8ee', '#46bd86'];
const REACT = {
  dough: e => { tone(220, .1, .14, 'triangle', 0, 330); burst(OVEN[e.i].x, OVEN[e.i].y - 20, 5, ['#fff6dc'], 150); },
  full: () => tone(180, .09, .1, 'square'), noplate: () => { tone(180, .12, .1, 'square'); pop('접시가 꽉 찼어요', 390, 350, 34); }, mixed: () => { tone(180, .12, .1, 'square'); pop('다른 크림은 못 섞어요', PLATE[shop.sel].x, 330, 30); },
  raw: e => { tone(200, .08, .1, 'square'); if (!e.auto) pop('아직이에요', OVEN[e.i].x, OVEN[e.i].y - 60, 30); },
  gold: e => { if (e.auto) { tone(1319, .12, .1); tone(1760, .2, .1, 'triangle', .09); } }, dark: e => { if (e.auto) tone(420, .1, .08, 'square'); },
  burnt: e => { smoke(OVEN[e.i].x, OVEN[e.i].y - 60, 8); puff(.4, 900, .25); if (!e.auto) pop('-3', OVEN[e.i].x, OVEN[e.i].y - 70, 40, '#ff8a7a'); else shake = 6; },
  take: e => { const p = PLATE[e.p], full = e.bake === 'gold'; tone(full ? 784 : 523, .12, .13); if (full) { burst(p.x, p.y, 10, ['#ffd23e', '#fff']); pop('황금빛!', p.x, p.y - 70, 36, '#ffd23e'); } else pop(e.bake === 'ok' ? '조금 덜 구웠어요' : '조금 탔어요', p.x, p.y - 70, 26); },
  sel: () => tone(620, .05, .08), top: e => { tone(700 + e.top * 90, .08, .12, 'square'); burst(PLATE[e.p].x - 14, PLATE[e.p].y - 40, 4, ['#fff', '#ffd23e'], 140); },
  over: e => { puff(.3, 700, .3); shake = 8; pop('넘쳤다!', PLATE[e.p].x, PLATE[e.p].y - 80, 44, '#ff8a7a'); burst(PLATE[e.p].x, PLATE[e.p].y - 30, 14, [CREAMS[Math.max(0, shop.plates[e.p] ? shop.plates[e.p].cream : 0)]]); },
  piped: () => tone(480, .07, .1, 'triangle', 0, 240), trash: () => puff(.2, 1200, .2),
  enter: e => { tone(988, .1, .07); tone(784, .16, .07, 'triangle', .1); if (e.type === 'critic') pop('평론가 등장!', SEAT[e.i].x, 200, 36, '#ffd23e'); },
  wrong: e => { tone(233, .16, .13, 'square'); tone(196, .2, .13, 'square', .13); shake = 6; pop(e.critic ? '더 완벽하게!' : '이거 아니에요!', SEAT[e.i].x, 190, 36, '#ff8a7a'); },
  sold: e => {
    const q = SEAT[e.i]; pop(`+${e.pay}`, q.x, 230, 46, '#ffd23e'); tone(988, .07, .1, 'square'); tone(1319, .16, .1, 'square', .07);
    if (e.full) { pop(e.combo > 1 ? `완벽! ${e.combo}연속` : '완벽!', q.x, 170, 42, '#fff'); burst(q.x, 170, 16, PARTY, 340); song([523, 659, 784].map(f => f * 2 ** (Math.min(10, e.combo) / 12)), 'triangle'); buzz(20); }
    else pop(e.qb < 1 && e.qc < 1 ? '굽기와 크림을 더!' : e.qb < 1 ? '굽기가 아쉬워요' : '크림 양이 아쉬워요', q.x, 176, 28);
  },
  fever: () => { song([523, 659, 784, 1047, 1319], 'square', .12, .06); shake = 14; pop('피버 타임!', 600, 390, 96, '#ffd23e'); burst(600, 360, 40, PARTY, 620); buzz(80); }, cool: () => tone(500, .3, .08, 'triangle', 0, 250),
  leave: e => { tone(330, .3, .11, 'triangle', 0, 165); pop('그냥 갈래요', SEAT[e.i].x, 190, 32); },
  cat: () => { tone(700, .16, .12, 'sawtooth', 0, 1050); tone(1050, .2, .1, 'sawtooth', .16, 620); }, shoo: () => { tone(1200, .15, .12, 'sawtooth', 0, 500); pop('야옹! +2', PLATE[shop.cat.p].x + 120, 330, 40, '#ffd23e'); }, steal: () => { song([392, 330, 262], 'square', .1, .1); pop('빵 도둑이야!', 600, 330, 50, '#ff8a7a'); shake = 10; },
  neat: e => { song([659, 880].map(f => f * 2 ** (Math.min(12, e.streak) / 12)), 'triangle', .14, .06); pop(e.streak > 1 ? `딱! ${e.streak}연속` : '딱!', e.x, 330, 52, '#ffd23e'); burst(e.x, 400, 14, PARTY, 360); buzz(20); },
  cut: e => { puff(.15, 1500, .25); tone(300, .1, .12, 'triangle', 0, 200); bits.push({ slab: Math.max(12, e.w), i: tower.layers.length - 1, x: e.x, y: 416, vx: Math.sign(e.x - 600) * 90, vy: -60, t: 0, life: 1.2, gv: 1500 }); },
  miss: e => { song([300, 220], 'square', .12, .12); shake = 16; bits.push({ slab: e.w, i: tower.layers.length, x: e.x, y: 356, vx: 0, vy: 0, t: 0, life: 1.2, gv: 1600 }); pop('앗!', e.x, 330, 60, '#ff8a7a'); }
};

// ── 메뉴 ──
const starHtml = n => `<span class="stars">${[1, 2, 3].map(i => i <= n ? '<em>★</em>' : '★').join('')}</span>`;
const UPNAME = { oven: '오븐 늘리기', plate: '접시 늘리기', care: '손님 의자', golden: '황금 온도계' };
function menu() {
  mode = 'menu'; shop = tower = null; bits = []; paused = false; banner = null;
  const n = DAYS.length, more = S.open > n;
  ui.innerHTML = `<div class="menu"><h1>두근두근 빵집</h1><div class="top row"><div class="pill"><i></i>${S.coins}</div><button class="btn" id="snd">${S.sound ? '소리 켬' : '소리 끔'}</button><a class="btn" href="../index.html">다른 게임</a></div>
    <div class="map">${DAYS.map((d, i) => `<button class="node ${d.tower ? 'cake' : ''} ${i + 1 === S.open ? 'now' : ''}" data-n="${i + 1}" ${i + 1 > S.open ? 'disabled' : ''}><b>${i + 1}</b>${d.name}${i + 1 < S.open ? starHtml(S.stars[i + 1] || 0) : ''}</button>`).join('')}
    <button class="node wide ${more ? 'now' : ''}" data-n="${Math.max(S.open, n + 1)}" ${more ? '' : 'disabled'}>${more ? dayOf(S.open).name : '10일을 버티면 끝없는 영업!'}</button></div>
    <div class="garage"><h2>빵집 꾸리기</h2>${Object.keys(UPGRADES).map(k => { const lv = S.up[k], cost = UPGRADES[k][lv]; return `<div class="up"><div>${UPNAME[k]}<div class="dots">${UPGRADES[k].map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div><button class="btn go" data-up="${k}" ${cost === undefined || S.coins < cost ? 'disabled' : ''}>${cost === undefined ? '최고' : cost}</button></div>`; }).join('')}</div></div>`;
  ui.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { wake(); start(+b.dataset.n); });
  ui.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { wake(); const k = b.dataset.up; S.coins -= UPGRADES[k][S.up[k]]; S.up[k]++; save(); song([523, 784, 1047], 'square'); menu(); });
  $('#snd').onclick = () => { S.sound = !S.sound; save(); wake(); menu(); };
}
function start(n) {
  day = n; bits = []; paused = false; endT = 0; cam = 0; touchT = T; shop = tower = null;
  const fails = S.fails[n] || 0; // 이 날 진 횟수만큼 쉬워진다
  if (dayOf(n).tower) { mode = 'tower'; tower = newTower(n); tower.lives += Math.min(3, fails); } else { mode = 'shop'; shop = newDay(n, S.up, Math.random, fails); }
  ui.innerHTML = '<button class="pause" id="pz" aria-label="멈추기">Ⅱ</button>'; $('#pz').onclick = pause; banner = { s: dayOf(n).hint, t: 3 };
}
function popup(html) { const v = document.createElement('div'); v.className = 'veil'; v.innerHTML = `<div class="pop">${html}</div>`; ui.append(v); return v; }
function pause() {
  if (paused || (shop || tower).end) return;
  paused = true; if (shop) creamStop(shop);
  const v = popup('<h2>잠깐 쉬어요</h2><div class="row"><button class="btn go big" id="res">계속하기</button><button class="btn" id="out">그만하기</button></div>');
  v.querySelector('#res').onclick = () => { paused = false; v.remove(); }; v.querySelector('#out').onclick = menu;
}
document.addEventListener('visibilitychange', () => { if (document.hidden && (mode === 'shop' || mode === 'tower')) pause(); });
const FACTS = ['제빵사는 새벽 3~4시에 출근하기도 해요. 아침에 따뜻한 빵을 팔기 위해서예요.', '크루아상은 반죽과 버터를 여러 번 접어 만들어요. 그래서 속이 겹겹이에요.', '빵이 부푸는 건 효모 덕분이에요. 효모가 내뿜는 기체가 반죽을 부풀려요.', '빵 껍질이 황금색이 되는 순간 고소한 냄새가 가장 많이 나요.', '제빵사는 무게를 아주 정확히 재요. 1g 차이로도 맛이 달라져요.', '빵은 제빵사가, 케이크와 과자는 제과사가 만들어요. 둘 다 하는 사람도 많아요.'];
function finish() {
  const s = shop || tower, n = shop ? starsOf(s) : towerStars(s), win = n > 0, earn = shop ? Math.round(s.money * .4) + n * 10 : win ? towerPay(s) + n * 10 : 10 + s.perfect * 3;
  S.coins += earn; mode = 'end'; if (win) { S.stars[day] = Math.max(S.stars[day] || 0, n); S.open = Math.max(S.open, day + 1); delete S.fails[day]; } else S.fails[day] = (S.fails[day] || 0) + 1; save();
  song(win ? [523, 659, 784, 1047, 784, 1047] : [392, 330, 262], win ? 'square' : 'triangle', .12, .13);
  const info = shop ? `<div class="pill">매출 ${s.money} / 목표 ${s.cfg.goal}</div><div class="pill">완벽 ${s.perfect}개</div>` : `<div class="pill">${s.layers.length - 1}단</div><div class="pill">딱! ${s.perfect}번</div>`;
  const v = popup(win ? `${starHtml(n)}<h2>${shop ? '오늘 장사 대성공!' : '멋진 케이크 완성!'}</h2><div class="row"><div class="pill"><i></i>+${earn}</div>${info}</div><p class="fact">${FACTS[(day - 1) % FACTS.length]}</p><div class="row"><button class="btn go big" id="nx">다음 날</button><button class="btn" id="re">한 번 더</button><button class="btn" id="mn">빵집으로</button></div>`
    : `<h2>${shop ? '목표까지 조금 모자라요' : '케이크가 기우뚱!'}</h2><div class="row"><div class="pill"><i></i>+${earn}</div>${info}</div><p>${shop ? (s.perfect < s.sold / 2 ? '황금색일 때 꺼내고, 크림은 초록 칸에서 떼 보세요.' : '빵을 미리 구워 두면 손님을 더 받을 수 있어요.') + ' 다음에는 목표를 조금 낮춰 줄게요.' : '그림자 선에 겹치는 순간을 노려요. 다음에는 하트를 하나 더 줄게요.'}</p><div class="row"><button class="btn go big" id="re">다시 도전</button><button class="btn" id="mn">빵집 꾸리기</button></div>`);
  if (win) v.querySelector('#nx').onclick = () => start(day + 1);
  v.querySelector('#re').onclick = () => start(day); v.querySelector('#mn').onclick = menu;
}

// ── 조작 ──
const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 1200, y: (e.clientY - r.top) / r.height * 750 }; };
const inBox = (p, q, w, h) => Math.abs(p.x - q.x) <= w && Math.abs(p.y - q.y) <= h;
function catAt(s) { const c = s.cat; return c && !c.run ? { x: 1260 + (PLATE[c.p].x + 66 - 1260) * c.t / c.T, y: 365 } : null; }
let finger = null, touchT = 0;
function press(p, id) {
  touchT = T;
  if (mode === 'tower') return drop(tower);
  const s = shop, c = catAt(s), find = (a, w, h) => a.findIndex(q => inBox(p, q, w, h)); let i;
  if (c && inBox(p, c, 95, 75)) return shoo(s);
  if (p.y < 286) { i = SEAT.findIndex(q => Math.abs(p.x - q.x) < 140); if (i >= 0) serve(s, i); return; }
  if ((i = find(TUBE, 48, 52)) >= 0) { if (creamStart(s, i)) finger = id; return; }
  if ((i = find(JAR, 48, 48)) >= 0) return addTop(s, i);
  if (inBox(p, BIN, 50, 52)) return trash(s);
  if ((i = find(PLATE, 118, 105)) >= 0) return selectPlate(s, i);
  if ((i = find(TRAY, 57, 100)) >= 0) return putDough(s, i);
  if ((i = find(OVEN, 83, 112)) >= 0) return tapOven(s, i);
}
cv.addEventListener('pointerdown', e => { wake(); if (!paused && (mode === 'shop' && !shop.end || mode === 'tower' && !tower.end)) press(pos(e), e.pointerId); });
['pointerup', 'pointercancel'].forEach(n => addEventListener(n, e => { if (e.pointerId === finger) { finger = null; if (shop) creamStop(shop); } }));

// 손가락 안내: 지금 할 일을 가리킨다. 처음 며칠은 바로, 그 뒤에는 5초쯤 멈춰 있을 때 나온다
function guide(s) {
  const e = s.seats.findIndex(c => c && !c.gone && c.in === 1); if (e < 0 || s.piping !== null) return null;
  const o = s.seats[e].orders[0], d = s.plates[s.sel];
  if (d && d.base === o.base) {
    const k = d.tops.findIndex((v, i) => v < o.tops[i]), wrong = d.cream >= 0 && d.cream !== o.cream || d.tops.some((v, i) => v > o.tops[i]);
    if (wrong) return [BIN.x, BIN.y, '주문과 달라요. 버리고 다시!'];
    if (o.cream >= 0 && d.level < o.target - .1) return [TUBE[o.cream].x, TUBE[o.cream].y + 10, '꾹 누르고, 초록 칸에서 떼요'];
    return k >= 0 ? [JAR[k].x, JAR[k].y, '토핑을 톡!'] : [SEAT[e].x - 60, 190, '손님을 톡!'];
  }
  const p = s.plates.findIndex(q => q && q.base === o.base); if (p >= 0) return [PLATE[p].x - 30, PLATE[p].y + 20, '이 빵을 골라요'];
  const k = s.ovens.findIndex(q => q && q.base === o.base); if (k >= 0) return bakeOf(s, s.ovens[k]) === 'raw' ? null : [OVEN[k].x, OVEN[k].y, '꺼내요!'];
  return [TRAY[o.base].x, TRAY[o.base].y, '반죽을 톡!'];
}

// ── 매 순간 ──
function tick(dt) {
  T += dt;
  if (!paused && (mode === 'shop' || mode === 'tower')) {
    const s = shop || tower;
    shop ? step(s, dt) : stepTower(s, dt);
    s.ev.splice(0).forEach(e => REACT[e.k] && REACT[e.k](e));
    if (s.end) { endT += dt; if (endT > 1.2) finish(); }
  }
  if (tower) cam += (Math.max(0, tower.layers.length - 5) * 46 - cam) * Math.min(1, dt * 6);
  music(dt); render(dt);
}
function render(dt) {
  g.setTransform(cv.ratio, 0, 0, cv.ratio, 0, 0); g.save(); g.lineJoin = 'round';
  shake = Math.max(0, shake - dt * 40); if (shake) g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  if (mode === 'menu') { shopBg(); g.fillStyle = '#f0b37c'; g.fillRect(0, 610, 1200, 140); g.fillStyle = INK; g.fillRect(0, 607, 1200, 6); [0, 1, 2, 3].forEach(i => pastry(130 + i * 185, 672 + Math.sin(T * 3 + i) * 5, 1.15, i, 1, { cream: [1, 2, 0, -1][i], level: .7, tops: [[1, 0, 0, 0], [0, 0, 0, 2], [0, 0, 2, 0], [0, 0, 0, 0]][i] })); }
  else if (tower) drawTower(tower, T, cam); else if (shop) {
    drawShop(shop, T);
    const q = (day <= 3 && shop.sold < 2 || T - touchT > 5) && !shop.end && !paused && guide(shop);
    if (q) { at(q[0] + 26, q[1] + 30 + Math.sin(T * 7) * 7, 1, () => { box(-11, -30, 22, 50, 11, '#fff', 5); box(-24, 4, 52, 46, 18, '#fff', 5); }, -.35); const x = Math.max(210, Math.min(990, q[0])); text(q[2], x, q[1] - 62 < 100 ? 300 : q[1] - 62, 34, '#ffd23e', 10); }
  }
  drawBits(paused ? 0 : dt);
  if (banner && !paused) { banner.t -= dt; text(banner.s, 600, tower ? 150 : 330, 50, '#fff', 13); if (banner.t <= 0) banner = null; }
  g.restore();
}
let last = 0;
function loop(now) { tick(Math.min(.05, (now - last) / 1000 || 0)); last = now; requestAnimationFrame(loop); }
fit(); menu(); requestAnimationFrame(loop);
