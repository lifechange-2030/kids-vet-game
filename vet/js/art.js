// 동물, 보호자, 도구, 병원 그림을 SVG 문자열로 그리는 모음
const INK = '#2b3a55';
const MIRROR = 'translate(400,0) scale(-1,1)';

// ── 표정 ──
function eyes(mood, x1, x2, y, lid) {
  if (mood === 'happy') {
    return [x1, x2].map(x => `<path d="M${x - 13} ${y + 5} q13 -20 26 0" fill="none" stroke-width="6"/>`).join('');
  }
  return [x1, x2].map((x, i) => {
    const s = i ? -1 : 1;
    const base = `<g stroke="none"><circle cx="${x}" cy="${y}" r="13" fill="${INK}"/><circle cx="${x + 4}" cy="${y - 2}" r="4.5" fill="#fff"/></g>`;
    if (mood !== 'sick') return base;
    return base + `<path d="M${x - 15} ${y - 2} a15 15 0 0 1 30 0 z" fill="${lid}" stroke="none"/><path d="M${x - 15} ${y - 2} h30" stroke-width="4"/>
      <path d="M${x - 14 * s} ${y - 21} l${26 * s} -9" stroke-width="5"/>`;
  }).join('');
}
function mouth(mood, x, y) {
  if (mood === 'happy') return `<path d="M${x - 20} ${y} q20 34 40 0 z" fill="#f2786d" stroke-width="4"/>`;
  if (mood === 'sick') return `<path d="M${x - 15} ${y + 10} q15 -14 30 0" fill="none" stroke-width="4"/>`;
  return `<path d="M${x - 15} ${y} q15 14 30 0" fill="none" stroke-width="4"/>`;
}

// ── 네발 동물 (강아지, 고양이, 토끼, 햄스터) ──
function quad(sp, c, mood) {
  const fat = c.fat ? 34 : 0;
  const both = s => s + `<g transform="${MIRROR}">${s}</g>`;
  const parts = { tail: '', back: '', front: '', nose: '' };
  if (sp === 'dog') {
    parts.tail = `<path d="M275 300 C340 300 350 240 330 215 C322 206 310 214 314 226 C318 250 300 265 270 265 Z" fill="${c.ear}"/>`;
    parts.front = both(`<path d="M122 92 C72 80 46 150 62 200 C70 224 98 220 106 196 C112 172 118 150 136 118 Z" fill="${c.ear}"/>`);
    parts.nose = `<ellipse cx="200" cy="190" rx="48" ry="36" fill="${c.light}" stroke="none"/><path d="M182 168 q18 -10 36 0 q-4 20 -18 20 q-14 0 -18 -20 z" fill="${INK}"/><path d="M200 188 v10" stroke-width="4"/>`;
  }
  if (sp === 'cat') {
    parts.tail = `<path d="M270 335 C350 345 365 280 335 235" fill="none" stroke="${INK}" stroke-width="34"/><path d="M270 335 C350 345 365 280 335 235" fill="none" stroke="${c.fur}" stroke-width="24"/>`;
    parts.back = both(`<path d="M108 118 L104 26 Q110 18 120 26 L178 76 Z" fill="${c.fur}"/><path d="M120 92 L118 48 L152 76 Z" fill="${c.inner}" stroke="none"/>`);
    parts.nose = `<g stroke-width="7" stroke="${c.ear}"><path d="M200 74 v26 M176 78 l5 20 M224 78 l-5 20"/></g><path d="M190 174 h20 l-10 11 z" fill="#f2918a" stroke-width="3"/>
      <g stroke-width="3"><path d="M128 172 l-48 -8 M128 184 l-48 6 M272 172 l48 -8 M272 184 l48 6"/></g>`;
  }
  if (sp === 'rabbit') {
    parts.tail = `<circle cx="292" cy="318" r="24" fill="#fff"/>`;
    parts.back = both(`<g transform="rotate(-8 155 40)"><ellipse cx="155" cy="40" rx="27" ry="66" fill="${c.fur}"/><ellipse cx="155" cy="46" rx="12" ry="46" fill="${c.inner}" stroke="none"/></g>`);
    parts.nose = `<path d="M190 172 h20 l-10 11 z" fill="#f2918a" stroke-width="3"/>`;
  }
  if (sp === 'hamster') {
    parts.back = both(`<circle cx="124" cy="84" r="28" fill="${c.fur}"/><circle cx="124" cy="86" r="14" fill="${c.inner}" stroke="none"/>`);
    parts.nose = `<path d="M200 68 C176 100 176 130 200 160 C224 130 224 100 200 68Z" fill="${c.light}" stroke="none"/><ellipse cx="200" cy="172" rx="9" ry="7" fill="#f2918a" stroke-width="3"/>
      <g stroke="none" fill="${c.light}"><circle cx="138" cy="190" r="32"/><circle cx="262" cy="190" r="32"/></g>`;
  }
  const teeth = sp === 'rabbit' || sp === 'hamster'
    ? `<path d="M191 196 h18 v${c.longTeeth && mood !== 'happy' ? (c.longTeeth === true ? 40 : c.longTeeth) : 13} h-18 z M200 196 v${c.longTeeth && mood !== 'happy' ? (c.longTeeth === true ? 40 : c.longTeeth) : 13}" fill="#fff" stroke-width="3"/>` : '';
  return `${parts.tail}
    <ellipse cx="200" cy="284" rx="${90 + fat}" ry="${84 + fat / 5}" fill="${c.fur}"/>
    <ellipse cx="200" cy="296" rx="${54 + fat}" ry="58" fill="${c.light}" stroke="none"/>
    <ellipse cx="${128 - fat / 2}" cy="352" rx="36" ry="21" fill="${c.fur}"/><ellipse cx="${272 + fat / 2}" cy="352" rx="36" ry="21" fill="${c.fur}"/>
    <rect x="148" y="276" width="42" height="92" rx="21" fill="${c.fur}"/><rect x="210" y="276" width="42" height="92" rx="21" fill="${c.fur}"/>
    <path d="M162 366 v-9 M175 366 v-9 M225 366 v-9 M238 366 v-9" stroke-width="3"/>
    ${parts.back}
    <ellipse cx="200" cy="146" rx="102" ry="86" fill="${c.fur}"/>
    ${c.patch ? `<path d="M212 62 C270 60 302 104 300 150 C270 176 226 160 218 128 Z" fill="${c.patch}" stroke="none"/>` : ''}
    ${parts.nose}${parts.front}
    ${eyes(mood, 158, 242, 144, c.fur)}${mouth(mood, 200, 196)}${teeth}
    ${c.collar ? `<path d="M136 220 q64 38 128 0" fill="none" stroke="${c.collar}" stroke-width="13"/><circle cx="200" cy="248" r="11" fill="#ffc94d" stroke-width="3"/>` : ''}`;
}

function parrot(c, mood) {
  return `<rect x="70" y="352" width="260" height="16" rx="8" fill="#b98556"/>
    <path d="M172 300 L160 398 L200 384 L240 398 L228 300 Z" fill="${c.ear}"/>
    <ellipse cx="200" cy="246" rx="84" ry="108" fill="${c.fur}"/><ellipse cx="200" cy="262" rx="52" ry="78" fill="${c.light}" stroke="none"/>
    <path d="M124 190 C86 226 88 296 122 326 C150 300 152 230 124 190Z" fill="${c.ear}"/><path d="M276 190 C314 226 312 296 278 326 C250 300 248 230 276 190Z" fill="${c.ear}"/>
    <path d="M178 348 v18 M166 348 v18 M222 348 v18 M234 348 v18" stroke-width="8" stroke="#e08a3c"/>
    <path d="M186 48 C170 12 196 2 200 28 C208 -4 236 8 216 48Z" fill="${c.ear}"/>
    <circle cx="200" cy="118" r="80" fill="${c.fur}"/>
    <circle cx="142" cy="144" r="17" fill="#ff9d76" stroke="none"/><circle cx="258" cy="144" r="17" fill="#ff9d76" stroke="none"/>
    ${eyes(mood, 160, 240, 110, c.fur)}
    <path d="M176 130 Q200 112 224 130 Q220 164 200 176 Q180 164 176 130Z" fill="#ffb347"/><path d="M180 146 q20 12 40 0" fill="none" stroke-width="3"/>`;
}

function turtle(c, mood) {
  return `<ellipse cx="110" cy="332" rx="34" ry="26" fill="${c.fur}"/><ellipse cx="258" cy="332" rx="34" ry="26" fill="${c.fur}"/>
    <path d="M62 308 l-32 12 l36 10 z" fill="${c.fur}"/>
    <path d="M262 300 C280 250 290 230 300 200 C306 168 384 170 382 220 C380 262 340 262 326 270 C316 300 300 320 280 322 Z" fill="${c.fur}"/>
    <path d="M52 312 C52 130 290 130 296 312 Z" fill="${c.ear}"/>
    <path d="M142 214 h64 l24 48 l-24 50 h-64 l-24 -50 z M142 214 l-22 -36 M206 214 l22 -36 M118 262 h-60 M230 262 h58" fill="${c.light}"/>
    <path d="M44 308 h260 q8 18 -10 20 h-240 q-18 -2 -10 -20z" fill="${c.light}"/>
    ${eyes(mood, 318, 356, 208, c.fur)}${mouth(mood, 340, 232)}`;
}

function hedgehog(c, mood) {
  let pts = '';
  for (let i = 0; i < 44; i++) {
    const a = i / 44 * Math.PI * 2, r = i % 2 ? 128 : 162;
    pts += `${(200 + Math.cos(a) * r).toFixed(1)},${(214 + Math.sin(a) * r * .92).toFixed(1)} `;
  }
  return `<polygon points="${pts}" fill="${c.ear}"/>
    <g stroke="${c.fur}" stroke-width="5"><path d="M120 118 l-14 -20 M160 96 l-8 -24 M200 90 v-26 M240 96 l8 -24 M280 118 l14 -20 M92 160 l-22 -12 M308 160 l22 -12"/></g>
    <circle cx="124" cy="178" r="22" fill="${c.light}"/><circle cx="276" cy="178" r="22" fill="${c.light}"/>
    <ellipse cx="200" cy="246" rx="102" ry="90" fill="${c.light}"/>
    <ellipse cx="150" cy="350" rx="30" ry="18" fill="${c.fur}"/><ellipse cx="250" cy="350" rx="30" ry="18" fill="${c.fur}"/>
    ${eyes(mood, 156, 244, 224, c.light)}<ellipse cx="200" cy="254" rx="17" ry="14" fill="${INK}"/>${mouth(mood, 200, 280)}`;
}

// ── 아픈 표시. 치료가 끝나면 그리지 않는다 ──
const MARKS = {
  thorn: `<circle cx="169" cy="348" r="19" fill="#ff7b6b" stroke="none" opacity=".75"/>`,
  thornItem: `<path d="M160 352 L186 318 L176 354 Z" fill="#7a4a24" stroke-width="3"/>`,
  fat: '',
  teeth: `<g fill="#8fd0ee" stroke-width="2"><path d="M168 226 q-9 15 0 19 q9 -4 0 -19z M232 230 q-9 15 0 19 q9 -4 0 -19z"/></g>`,
  cough: `<g stroke="none"><circle cx="108" cy="184" r="18" fill="#ff8d7e" opacity=".7"/><circle cx="292" cy="184" r="18" fill="#ff8d7e" opacity=".7"/></g><path d="M213 184 q10 20 0 25 q-11 -4 0 -25z" fill="#a9dcef" stroke-width="3"/>`,
  choco: `<g fill="#6b3a1e" stroke="none"><circle cx="160" cy="200" r="9"/><circle cx="172" cy="215" r="7"/><circle cx="236" cy="206" r="10"/><circle cx="150" cy="186" r="5"/></g><g fill="none" stroke-width="4"><path d="M84 260 q-14 14 0 28 q14 14 0 28 M316 252 q14 14 0 28 q-14 14 0 28"/></g>`,
  cheek: `<ellipse cx="292" cy="198" rx="46" ry="42" fill="#e9b872"/><path d="M280 176 q22 -6 32 14" fill="none" stroke="#fff" stroke-width="5"/>`,
  cheekItem: `<ellipse cx="288" cy="200" rx="24" ry="15" fill="#fff" transform="rotate(-20 288 200)"/><path d="M270 206 l36 -12 M274 196 l26 -9" stroke-width="3"/>`,
  plucked: `<path d="M160 230 q40 -34 80 0 q14 44 -36 62 q-56 -12 -44 -62z" fill="#f6b8a5"/><g stroke="none" fill="#d98a78"><circle cx="184" cy="240" r="4"/><circle cx="206" cy="234" r="4"/><circle cx="222" cy="252" r="4"/><circle cx="196" cy="264" r="4"/></g><path d="M84 342 q18 -18 38 -4 q-18 14 -38 4z M288 344 q18 -16 36 0 q-20 10 -36 0z" fill="#ffd95a" stroke-width="3"/>`,
  cold: `<g fill="none" stroke="#5aa9d6" stroke-width="6"><path d="M392 176 q-12 12 0 24 q12 12 0 24 M20 220 q-12 12 0 24 q12 12 0 24"/></g><ellipse cx="258" cy="336" rx="18" ry="12" fill="#a9c8e8" stroke="none"/>`,
  broken: `<ellipse cx="231" cy="322" rx="31" ry="25" fill="#f2a08f"/><path d="M264 296 l15 -13 M270 320 l20 0 M264 342 l15 11" stroke="#e4574a" stroke-width="5"/>`,
  button: `<path d="M200 296 m-26 0 a26 26 0 1 1 26 26 a17 17 0 1 1 0 -34 a9 9 0 0 1 6 14" fill="none" stroke="#e4574a" stroke-width="5"/><path d="M222 210 q8 20 0 25 q-9 -5 0 -25z" fill="#a9dcef" stroke-width="3"/>`,
  ear: `<g fill="#3a2418" stroke="none"><circle cx="128" cy="64" r="6"/><circle cx="138" cy="74" r="7"/><circle cx="126" cy="82" r="5"/><circle cx="146" cy="84" r="4"/></g><path d="M82 74 l12 16 M74 90 l12 16" stroke="#e4574a" stroke-width="5"/>`,
  hog: `<path d="M94 118 q30 -30 62 -22 q10 26 -20 42 q-34 12 -42 -20z" fill="#f6b8a5"/><g fill="#fff" stroke-width="2"><circle cx="112" cy="118" r="6"/><circle cx="134" cy="110" r="5"/><circle cx="122" cy="134" r="5"/><circle cx="78" cy="352" r="5"/><circle cx="100" cy="366" r="5"/></g>`
};

// mood: sick | happy | normal, marks: 그릴 표시 이름 목록
function animalInner(sp, look, mood, marks = []) {
  const c = mood === 'happy' && look.fat ? { ...look, fat: false } : look;
  const body = sp === 'parrot' ? parrot(c, mood) : sp === 'turtle' ? turtle(c, mood) : sp === 'hedgehog' ? hedgehog(c, mood) : quad(sp, c, mood);
  return `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${body}${marks.map(m => MARKS[m]).join('')}</g>`;
}
function animalSvg(sp, look, mood, marks, attrs = '') {
  return `<svg viewBox="0 -30 400 430" ${attrs}>${animalInner(sp, look, mood, marks)}</svg>`;
}

// ── 사람 ──
function personSvg(p, attrs = '') {
  const back = { long: `<path d="M58 96 C48 20 192 20 182 96 L190 190 H50 Z" fill="${p.hair}"/>`, bun: `<circle cx="120" cy="24" r="22" fill="${p.hair}"/>`, short: '', curly: `<g fill="${p.hair}"><circle cx="64" cy="84" r="24"/><circle cx="176" cy="84" r="24"/><circle cx="74" cy="118" r="20"/><circle cx="166" cy="118" r="20"/></g>` }[p.style];
  return `<svg viewBox="0 0 240 280" ${attrs}><g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${back}
    <path d="M24 284 C24 206 74 190 120 190 C166 190 216 206 216 284 Z" fill="${p.shirt}"/><path d="M102 170 h36 v26 q-18 18 -36 0z" fill="${p.skin}"/>
    <ellipse cx="120" cy="112" rx="58" ry="62" fill="${p.skin}"/>
    <path d="M62 106 C56 34 184 34 178 106 C166 84 150 76 128 78 C104 80 78 82 62 106Z" fill="${p.hair}"/>
    <g fill="${INK}" stroke="none"><circle cx="98" cy="118" r="7"/><circle cx="142" cy="118" r="7"/></g>
    ${p.glasses ? '<g fill="none" stroke-width="4"><circle cx="98" cy="118" r="19"/><circle cx="142" cy="118" r="19"/><path d="M117 118 h6"/></g>' : ''}
    <path d="M106 146 q14 12 28 0" fill="none" stroke-width="4"/></g></svg>`;
}
const duckSvg = `<svg viewBox="0 0 120 120"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M18 122 C18 84 102 84 102 122Z" fill="#fff"/><circle cx="60" cy="58" r="37" fill="#ffd95a"/><path d="M34 32 q26 -26 52 0 l-4 10 q-22 -10 -44 0z" fill="#fff"/><path d="M60 18 v12 M54 24 h12" stroke="#e4574a"/><circle cx="46" cy="56" r="4" fill="${INK}"/><circle cx="74" cy="56" r="4" fill="${INK}"/><path d="M42 70 q18 -10 36 0 q-18 18 -36 0z" fill="#ff9f43"/></g></svg>`;

// ── 도구와 표시 ──
const ico = s => `<svg viewBox="0 0 64 64" class="ico"><g fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${s}</g></svg>`;
const ICON = {
  thermo: ico('<path d="M26 38 V12 a6 6 0 0 1 12 0 V38 a11 11 0 1 1 -12 0z" fill="#fff"/><circle cx="32" cy="47" r="6" fill="#e4574a"/><path d="M32 46 V24" stroke="#e4574a"/><path d="M45 14 h7 M45 24 h7 M45 34 h7"/>'),
  heart: ico('<path d="M14 8 v14 a12 12 0 0 0 24 0 V8 M26 34 v6 a12 12 0 0 0 24 0 v-6"/><circle cx="50" cy="28" r="7" fill="#7cc6bd"/>'),
  scale: ico('<rect x="8" y="42" width="48" height="13" rx="5" fill="#7cc6bd"/><path d="M14 42 V34 h36 v8 M32 34 V26"/><circle cx="32" cy="16" r="10" fill="#fff"/><path d="M32 16 l5 -5"/>'),
  cam: ico('<rect x="7" y="18" width="50" height="36" rx="7" fill="#ffc94d"/><path d="M22 18 l4 -8 h12 l4 8"/><circle cx="32" cy="36" r="11" fill="#fff"/><circle cx="32" cy="36" r="4" fill="#2b3a55"/>'),
  xray: ico('<rect x="9" y="7" width="46" height="50" rx="6" fill="#2b4a7d"/><path d="M22 20 L42 44 M19 23 a4 4 0 1 1 5 -6 M45 41 a4 4 0 1 1 -5 6" stroke="#fff"/>'),
  scope: ico('<path d="M22 12 l12 -5 l9 21 l-12 5 z" fill="#7cc6bd"/><path d="M42 24 a16 16 0 0 1 -4 30 M14 55 h38 M18 42 h18"/>'),
  lamp: ico('<path d="M16 30 a16 16 0 0 1 32 0z" fill="#ffc94d"/><path d="M32 14 V5 M32 38 v10 M20 38 l-5 9 M44 38 l5 9"/>'),
  bag: ico('<path d="M12 22 h40 l-4 34 H16z" fill="#ffc94d"/><path d="M22 28 V18 a10 10 0 0 1 20 0 v10"/>'),
  book: ico('<path d="M32 14 C24 8 14 8 8 11 V51 C14 48 24 48 32 54 C40 48 50 48 56 51 V11 C50 8 40 8 32 14z M32 14 V54" fill="#fff"/>'),
  soundOn: ico('<path d="M10 25 h10 l14 -12 v38 l-14 -12 H10z" fill="#fff"/><path d="M43 24 q7 8 0 16 M50 17 q13 15 0 30"/>'),
  soundOff: ico('<path d="M10 25 h10 l14 -12 v38 l-14 -12 H10z" fill="#fff"/><path d="M43 25 l13 14 M56 25 l-13 14"/>')
};
const COIN = `<svg viewBox="0 0 40 40" class="coin"><circle cx="20" cy="20" r="17" fill="#ffc94d" stroke="${INK}" stroke-width="3.5"/><path d="M20 28 C6 18 14 10 20 16 C26 10 34 18 20 28z" fill="#e98b2a"/></svg>`;
const star = on => `<svg viewBox="0 0 40 40" class="star"><path d="M20 3 l5 11 12 1.500 -9 8.500 2.500 12 -10.500 -6 -10.500 6 2.500 -12 -9 -8.500 12 -1.500z" fill="${on ? '#ffc94d' : '#e3e9ee'}" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/></svg>`;

// ── 꾸미기 ──
const DECO = {
  plant: '<path d="M-26 0 h52 l-7 52 h-38z" fill="#e98b2a"/><path d="M0 0 C-54 -20 -52 -76 -24 -86 C-10 -60 -4 -30 0 0 C0 -40 8 -84 34 -92 C56 -58 34 -16 0 0z" fill="#5bb381"/>',
  fish: '<rect x="-70" y="-50" width="140" height="92" rx="10" fill="#bfe6f5"/><path d="M-70 24 h140 v8 a10 10 0 0 1 -10 10 h-120 a10 10 0 0 1 -10 -10z" fill="#ffd98a"/><path d="M-30 -14 q18 -16 36 0 l14 -10 v22 l-14 -10 q-18 14 -36 -2z" fill="#f2786d"/><path d="M46 24 q-12 -20 0 -40" fill="none" stroke="#5bb381"/>',
  picture: '<rect x="-60" y="-46" width="120" height="92" fill="#fff"/><path d="M-50 36 L-18 -10 L6 20 L22 0 L50 36z" fill="#7cc6bd"/><circle cx="28" cy="-22" r="10" fill="#ffc94d"/>',
  tower: '<path d="M-10 70 V-90 h20 V70z" fill="#d9b48a"/><rect x="-60" y="62" width="120" height="16" rx="6" fill="#7cc6bd"/><rect x="-10" y="-10" width="76" height="14" rx="6" fill="#7cc6bd"/><rect x="-66" y="-102" width="84" height="14" rx="6" fill="#7cc6bd"/><path d="M54 4 v24" /><circle cx="54" cy="36" r="9" fill="#f2786d"/>',
  flags: '<path d="M-260 0 Q0 60 260 0" fill="none"/><path d="M-220 9 l36 8 -24 32z M-60 28 l36 1 -18 34z M104 24 l36 -5 -12 38z" fill="#f2786d"/><path d="M-140 20 l36 5 -22 33z M22 30 l36 -2 -15 36z M182 14 l34 -7 -10 37z" fill="#ffc94d"/>',
  books: '<rect x="-62" y="-80" width="124" height="150" rx="6" fill="#d9b48a"/><path d="M-62 -6 h124"/><path d="M-48 -64 h18 v54 h-18z M-4 -58 h16 v48 h-16z M-44 12 h20 v52 h-20z" fill="#f2786d"/><path d="M-28 -52 h22 v42 h-22z M20 -66 h18 v56 h-18z M-12 18 h16 v46 h-16z" fill="#7cc6bd"/><path d="M14 10 h22 v54 h-22z" fill="#ffc94d"/>'
};
const decoSvg = id => `<svg viewBox="${id === 'flags' ? '-270 -30 540 110' : '-100 -115 200 205'}"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round">${DECO[id]}</g></svg>`;

function lobbySvg(owned, patients) {
  const at = { flags: [450, 78, 1.35], picture: [560, 210, 1.05], plant: [1110, 440, 1.25], fish: [745, 232, 1], tower: [85, 440, 1.25], books: [980, 250, 1.05] };
  const deco = Object.keys(at).filter(id => owned.includes(id))
    .map(id => `<g transform="translate(${at[id][0]},${at[id][1]}) scale(${at[id][2]})">${DECO[id]}</g>`).join('');
  return `<svg viewBox="0 0 1200 690" class="lobby-bg"><rect width="1200" height="430" fill="#bfe3df"/><rect y="430" width="1200" height="260" fill="#f7d98f"/><rect y="418" width="1200" height="18" fill="#fff"/>
    <g fill="#a9d6d1"><rect x="0" y="290" width="1200" height="128"/></g><g stroke="#93c6c0" stroke-width="4"><path d="M0 290 H1200"/></g>
    <g stroke="${INK}" stroke-width="5" stroke-linejoin="round">
    <rect x="170" y="110" width="280" height="190" rx="12" fill="#e8f7ff"/><path d="M170 250 q70 -60 140 0 q70 -46 140 0 v38 a12 12 0 0 1 -12 12 h-256 a12 12 0 0 1 -12 -12z" fill="#8fcf9f"/><circle cx="392" cy="158" r="22" fill="#ffc94d"/><path d="M310 110 v190"/>
    ${deco}
    <rect x="180" y="440" width="640" height="34" rx="14" fill="#7cc6bd"/><path d="M220 474 v50 M780 474 v50" stroke-width="14"/></g>
    ${patients.map((p, i) => `<svg x="${205 + i * 205}" y="238" width="195" height="210" viewBox="0 -30 400 430">${animalInner(p.c.sp, p.c.look, p.done ? 'happy' : 'sick', p.done ? [] : p.c.marks.filter(m => m !== 'thornItem'))}</svg>`).join('')}</svg>`;
}

// ── 엑스레이 ──
function xraySvg(kind) {
  const ribs = [0, 1, 2, 3, 4, 5].map(i => `<path d="M${168 + i * 20} 118 q-16 36 4 62"/>`).join('');
  const frontLeg = kind === 'broken' ? '<path d="M160 176 L150 214 M164 226 L156 268"/>' : '<path d="M160 176 L152 220 L156 268"/>';
  return `<svg viewBox="0 0 500 320" class="xray"><rect width="500" height="320" rx="16" fill="#12233f"/><path d="M60 110 C70 60 140 60 160 96 C250 84 370 86 400 120 C430 90 470 70 480 84 C470 110 440 130 416 146 C416 190 404 210 396 286 H356 L352 210 H190 L176 288 H138 L132 180 C70 170 50 140 60 110Z" fill="#294a75" opacity=".7"/>
    <g fill="none" stroke="#e8f4ff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="104" cy="112" rx="34" ry="26" fill="#b9d3ea"/><path d="M74 128 l-14 10 h34"/><path d="M140 112 Q260 100 396 128 L462 92" stroke-dasharray="12 11" stroke-width="13"/><g stroke-width="5">${ribs}</g>${frontLeg}<path d="M376 140 L360 200 L380 236 L374 270"/></g>
    ${kind === 'button' ? '<g><circle cx="318" cy="174" r="20" fill="#fff"/><g fill="#12233f"><circle cx="311" cy="167" r="4"/><circle cx="325" cy="167" r="4"/><circle cx="311" cy="181" r="4"/><circle cx="325" cy="181" r="4"/></g></g>' : ''}</svg>`;
}

// ── 현미경 ──
function scopeSvg(n) {
  const at = [[190, 150], [300, 210], [170, 260], [290, 110], [235, 320]];
  const mite = ([x, y], i) => `<g transform="translate(${x},${y}) rotate(${i * 47})" stroke="#6b3a1e" stroke-width="4" stroke-linecap="round"><path d="M-14 -12 l-16 -12 M-20 -4 l-20 -4 M-20 6 l-20 6 M-14 14 l-14 14 M14 -12 l16 -12 M20 -4 l20 -4 M20 6 l20 6 M14 14 l14 14" fill="none"/><ellipse rx="21" ry="25" fill="#d99a63"/><ellipse cy="-24" rx="8" ry="7" fill="#b97845"/></g>`;
  return `<svg viewBox="0 0 470 420" class="scopeview"><circle cx="235" cy="210" r="200" fill="#fdf3dc" stroke="${INK}" stroke-width="10"/><g fill="#f3dcb4"><circle cx="120" cy="190" r="26"/><circle cx="240" cy="240" r="20"/><circle cx="350" cy="150" r="24"/><circle cx="340" cy="300" r="28"/><circle cx="220" cy="70" r="18"/></g>${at.slice(0, n).map(mite).join('')}</svg>`;
}
if (typeof module !== 'undefined') module.exports = { MARKS, DECO, ICON, animalSvg };
