// イラスト（すべてSVG）。ひよこは色・模様・小物の組み合わせで描き分ける。

let uid = 0;
const BODY = 'M100 30C136 30 156 58 163 98C171 146 144 178 100 178C56 178 29 146 37 98C44 58 64 30 100 30Z';

const ACC = {
  flower: `<g transform="translate(138 46)">${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-11" r="8.5" fill="#ff8fb0" transform="rotate(${a})"/>`).join('')}<circle r="6" fill="#ffe27a"/></g>`,
  band: '<path d="M47 72C78 58 122 58 153 72L156 86C122 71 78 71 44 86Z" fill="#e8432e"/><path d="M152 74l22-12-4 16 12 10-26 0z" fill="#c43320"/><circle cx="100" cy="69" r="7" fill="#fff"/>',
  glasses: '<g fill="#fff" fill-opacity=".35" stroke="#3b2314" stroke-width="4.5"><circle cx="72" cy="94" r="17"/><circle cx="128" cy="94" r="17"/><path d="M89 92c6-4 16-4 22 0" fill="none"/></g>',
  ribbon: '<g transform="translate(134 48) rotate(18)"><path d="M0 0C-10-16-28-14-26 0S-10 14 0 0C10-16 28-14 26 0S10 14 0 0Z" fill="#e8476a"/><circle r="6.5" fill="#b92c4e"/></g>',
  leek: '<g transform="translate(168 118) rotate(24)"><path d="M-5 40V-22c0-14-10-22-14-36 10 4 14 12 17 20 0-12 2-22 8-32 4 12 3 22 1 32 4-8 9-14 18-18-4 14-15 22-15 34v62z" fill="#4f9d45"/><path d="M-5 44V4H10v40c0 6-15 6-15 0z" fill="#fbfdf2"/></g>',
  samurai: '<path d="M84 34c2-20 8-26 16-26s14 6 16 26c-10 6-22 6-32 0z" fill="#2c2422"/><path d="M80 32h40v8H80z" fill="#e8432e"/><path d="M58 76l26 6M142 76l-26 6" stroke="#2c2422" stroke-width="7" stroke-linecap="round"/><path d="M46 136c34 22 74 22 108 0l4 20c-36 22-80 22-116 0z" fill="#33508f"/><path d="M100 150l-14 26h28z" fill="#fff" opacity=".9"/>',
  idol: '<g transform="translate(66 44) rotate(-14)"><path d="M0-17l5 11 12 1-9 8 3 12L0 9l-11 6 3-12-9-8 12-1z" fill="#ff5c8a" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></g><path d="M52 148c30 18 66 18 96 0l8 18c-34 24-78 24-112 0z" fill="#ff8fb0"/><g transform="translate(160 122) rotate(28)"><rect x="-5" y="0" width="10" height="34" rx="4" fill="#4a3a68"/><circle cy="-6" r="13" fill="#d9d4ea"/><path d="M-12-6h24" stroke="#4a3a68" stroke-width="3"/></g>',
  pilot: '<path d="M44 80C48 44 70 26 100 26s52 18 56 54c-36-14-76-14-112 0z" fill="#8a5630"/><g stroke="#5c3518" stroke-width="5"><rect x="58" y="40" width="38" height="28" rx="13" fill="#a8dcf0"/><rect x="104" y="40" width="38" height="28" rx="13" fill="#a8dcf0"/></g><path d="M66 48l10-3M112 48l10-3" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M58 142c26 18 58 18 84 0l4 14c-28 18-64 18-92 0z" fill="#e8432e"/>',
  crown: '<path d="M46 128c-20 16-22 38-18 52 48 12 96 12 144 0 4-14 2-36-18-52-30 20-78 20-108 0z" fill="#c8263f"/><path d="M50 132c30 22 70 22 100 0" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round"/><path d="M66 46L60 8l22 18L100 0l18 26 22-18-6 38c-22 8-46 8-68 0z" fill="#ffc21a" stroke="#d98a00" stroke-width="4" stroke-linejoin="round"/><circle cx="100" cy="34" r="6.5" fill="#e8476a"/><circle cx="78" cy="37" r="4.5" fill="#4fb0e8"/><circle cx="122" cy="37" r="4.5" fill="#4fb0e8"/>',
  space: '<path d="M44 140c34 20 78 20 112 0l6 26c-36 24-88 24-124 0z" fill="#eef2fa"/><circle cx="100" cy="164" r="8" fill="#e8432e"/><circle cx="100" cy="86" r="74" fill="#bfe6ff" fill-opacity=".28" stroke="#eef2fa" stroke-width="9"/><path d="M48 58c8-16 20-26 36-32" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none"/>',
};

const PATTERN = {
  stripes: '<path d="M88 26h24l6 34-18 12-18-12z" fill="#6b3f1d"/><path d="M40 78c-6 30-6 62 2 84M160 78c6 30 6 62-2 84" stroke="#6b3f1d" stroke-width="13" fill="none" opacity=".75"/>',
  spot: '<ellipse cx="100" cy="42" rx="24" ry="15" fill="#fff6dc"/>',
  frost: '<g fill="#fff" opacity=".6"><circle cx="70" cy="60" r="5"/><circle cx="120" cy="50" r="4"/><circle cx="142" cy="80" r="5"/><circle cx="54" cy="130" r="5"/><circle cx="148" cy="134" r="4"/><circle cx="96" cy="40" r="4"/></g>',
};

const T = {
  yolk: ['#ffd540', '#f0a91a', '#fff0a3'],
  buff: ['#e3a35c', '#bd7635', '#f8d6a6'],
  white: ['#fffaf0', '#e4d5bb', '#ffffff'],
  black: ['#4a4048', '#2c2430', '#847783'],
  brown: ['#c08a55', '#8f5c31', '#ecc894'],
  grey: ['#bcc3cf', '#8b94a6', '#e6eaf1'],
  pink: ['#ffb7c9', '#ec7f9d', '#ffe3ea'],
  night: ['#6a7fd0', '#4152a0', '#b3c0f2'],
};

export const PIYOS = [
  { id: 'piyosuke', name: 'ぴよすけ', rarity: 'N', starter: true, tone: 'yolk', line: 'きょうから相棒ぴよ！ よろしくぴよ' },
  { id: 'kinako', name: 'きなこ', rarity: 'N', tone: 'buff', line: 'お昼寝しながら仕分けるぴよ' },
  { id: 'shiratama', name: 'しらたま', rarity: 'N', tone: 'white', line: '白いからって、オスとは限らないぴよ' },
  { id: 'kurogoma', name: 'くろごま', rarity: 'N', tone: 'black', pattern: 'spot', line: '頭の白い点、見えるぴよ？' },
  { id: 'shimaji', name: 'しまじ', rarity: 'N', tone: 'brown', pattern: 'stripes', line: 'しましまは、くっきりが自慢ぴよ' },
  { id: 'mizore', name: 'みぞれ', rarity: 'N', tone: 'grey', pattern: 'frost', line: 'ヒーターの前、ゆずってほしいぴよ' },
  { id: 'tampopo', name: 'たんぽぽ', rarity: 'R', tone: 'yolk', acc: 'flower', line: '自然光で撮ると、かわいく写るぴよ' },
  { id: 'hachimaki', name: 'はちまき', rarity: 'R', tone: 'buff', acc: 'band', line: '仕分けは気合いぴよ！' },
  { id: 'hakase', name: 'こはかせ', rarity: 'R', tone: 'white', acc: 'glasses', line: '根拠のない断言は、しない主義ぴよ' },
  { id: 'ribbon', name: 'リボン', rarity: 'R', tone: 'pink', acc: 'ribbon', line: 'リボンでは性別は決まらないぴよ' },
  { id: 'negi', name: 'ねぎお', rarity: 'R', tone: 'yolk', acc: 'leek', line: '……これは食べ物じゃなくて武器ぴよ' },
  { id: 'samurai', name: 'ぴよ侍', rarity: 'SR', tone: 'brown', acc: 'samurai', line: '拙者、保留も武士の情けでござるぴよ' },
  { id: 'idol', name: 'ぴよドル', rarity: 'SR', tone: 'pink', acc: 'idol', line: 'みんなー！ 今日も仕分けてるー？' },
  { id: 'pilot', name: 'そらとび', rarity: 'SR', tone: 'yolk', acc: 'pilot', line: 'いつか飛ぶぴよ。たぶん' },
  { id: 'king', name: 'ひよこ大王', rarity: 'SSR', tone: 'yolk', acc: 'crown', line: '余の仕分け箱を、いっぱいにするぴよ' },
  { id: 'niji', name: 'にじぴよ', rarity: 'SSR', tone: 'rainbow', pattern: 'frost', line: '見られたら、いいことあるぴよ' },
  { id: 'space', name: '宇宙ひよこ', rarity: 'SSR', tone: 'night', acc: 'space', line: 'ワレワレハ、ヒヨコダぴよ' },
];
export const POOL = PIYOS.filter((p) => !p.starter);
export const piyoById = (id) => PIYOS.find((p) => p.id === id) ?? PIYOS[0];

export function chick(piyo, { cls = '' } = {}) {
  const id = `k${++uid}`;
  const rainbow = piyo.tone === 'rainbow';
  const [body, shade, light] = rainbow ? [`url(#${id}g)`, '#b56bd0', '#ffffff'] : T[piyo.tone];
  return `<svg class="chick ${cls}" viewBox="0 -6 200 200" aria-hidden="true">
<defs><clipPath id="${id}"><path d="${BODY}"/></clipPath>${rainbow ? `<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff9db4"/><stop offset=".3" stop-color="#ffd86b"/><stop offset=".6" stop-color="#8fe0a8"/><stop offset="1" stop-color="#86b8ff"/></linearGradient>` : ''}</defs>
<ellipse cx="100" cy="185" rx="58" ry="8" fill="#3b2314" opacity=".2"/>
<path d="M80 172v11m0 0l-11 4m11-4l8 5M120 172v11m0 0l-8 5m8-5l11 4" fill="none" stroke="#e8791a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
<g class="bob"><path d="M99 36C88 30 84 19 88 10c5 4 8 7 10 12 1-8 6-14 13-17 2 10-1 22-9 31z" fill="${shade}"/>
<path d="${BODY}" fill="${body}"/><g clip-path="url(#${id})">
<path d="M150 40C176 100 158 160 84 170L100 190H180V40Z" fill="${shade}" opacity=".55"/>
<ellipse cx="96" cy="146" rx="42" ry="34" fill="${light}" opacity=".5"/><ellipse cx="70" cy="58" rx="22" ry="13" fill="${light}" opacity=".7" transform="rotate(-32 70 58)"/>${PATTERN[piyo.pattern] ?? ''}</g>
<path d="M39 106C22 118 20 140 32 154c12-4 20-18 19-34zM161 106c17 12 19 34 7 48-12-4-20-18-19-34z" fill="${shade}"/>
<g fill="#2c1a10"><ellipse cx="72" cy="95" rx="8.5" ry="10.5"/><ellipse cx="128" cy="95" rx="8.5" ry="10.5"/></g><g fill="#fff"><circle cx="75" cy="91" r="3.4"/><circle cx="131" cy="91" r="3.4"/></g>
<g fill="#ff7a6b" opacity=".5"><ellipse cx="54" cy="113" rx="10" ry="6.5"/><ellipse cx="146" cy="113" rx="10" ry="6.5"/></g>
<path d="M85 107c8-9 22-9 30 0-4 5-9 7-15 7s-11-2-15-7z" fill="#ff9d2e"/><path d="M85 107c10 4 20 4 30 0-3 8-9 13-15 13s-12-5-15-13z" fill="#d9691a"/>
${ACC[piyo.acc] ?? ''}</g></svg>`;
}

/** 修行・説明用の横向きひよこ。look は決め手の見え方。特徴は大げさに描いてある。 */
export function sideChick(look) {
  const id = `s${++uid}`;
  const [body, shade, light] = {
    pale: ['#fff3c4', '#e9cf83', '#fffdf0'], buff: ['#d68f4c', '#a9642a', '#f1c795'],
    black_spot: T.black, black_plain: T.black,
    stripe_sharp: ['#c99a63', '#96673a', '#f0d6aa'], stripe_soft: ['#d9cdb9', '#b3a48b', '#f3ecdf'],
    plain: T.yolk,
  }[look];
  const back = 'M170 22C140 14 118 34 104 58C74 66 42 78 22 104';
  const mark = {
    black_spot: '<ellipse cx="146" cy="29" rx="19" ry="11" fill="#fffaf0"/>',
    stripe_sharp: `<path d="${back}" stroke="#4e2b12" stroke-width="22" fill="none"/><path d="M30 116C60 92 92 84 116 78" stroke="#4e2b12" stroke-width="7" fill="none"/><path d="M138 54c10-6 22-6 34-2" stroke="#4e2b12" stroke-width="7" fill="none"/>`,
    stripe_soft: `<path d="${back}" stroke="#8b7a62" stroke-width="20" fill="none" opacity=".35"/><ellipse cx="146" cy="30" rx="17" ry="10" fill="#fffdf0"/>`,
  }[look] ?? '';
  return `<svg viewBox="0 0 210 180" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="148" cy="56" r="37"/><path d="M14 96C40 64 84 66 112 66c34 0 50 20 46 48-4 30-32 46-68 46-42 0-68-22-76-64z"/></clipPath></defs>
<ellipse cx="96" cy="171" rx="64" ry="7" fill="#3b2314" opacity=".2"/><path d="M84 152v17m0 0l12 1m-12-1l-9 2M112 152v17m0 0l12 1m-12-1l-9 2" stroke="#e8791a" stroke-width="6" stroke-linecap="round" fill="none"/>
<path d="M182 52l22 9-23 8z" fill="#ff9d2e"/><path d="M183 61l21 0-23 8z" fill="#d9691a"/>
<g clip-path="url(#${id})"><path d="M0 0h210v180H0z" fill="${body}"/><path d="M8 130c40 34 120 30 156-24v60H8z" fill="${shade}" opacity=".6"/><ellipse cx="136" cy="80" rx="26" ry="20" fill="${light}" opacity=".5"/>${mark}</g>
<path d="M58 100c22-12 48-8 58 8-10 22-38 28-60 14-6-6-4-16 2-22z" fill="${shade}"/><ellipse cx="160" cy="50" rx="6.5" ry="7.5" fill="#1d100a"/><circle cx="162" cy="47" r="2.4" fill="#fff"/></svg>`;
}

/** 開いたつばさの拡大図。longer = 主翼羽が長い（メス）/ even = 長さがそろう（オス） */
export function wing(kind) {
  const n = 13;
  const feathers = Array.from({ length: n }, (_, i) => {
    const primary = i % 2 === 0;
    const len = kind === 'longer' ? (primary ? 82 : 42) : 54;
    const x = 36 + i * 11.5;
    const y = 88 - Math.sin((i / (n - 1)) * 2.4) * 12;
    return `<g transform="translate(${x} ${y}) rotate(${26 - i * 3.6})"><path d="M-4 0h8l1 ${len - 14}c0 10-3 14-5 14s-5-4-5-14z" fill="${primary ? '#fff8e2' : '#ffd987'}" stroke="#a9762c" stroke-width="2.5"/><path d="M0 4v${len - 14}" stroke="#a9762c" stroke-width="1.5"/></g>`;
  }).join('');
  return `<svg viewBox="0 0 210 180" aria-hidden="true">${feathers}<path d="M18 92C24 52 62 34 112 34c42 0 74 14 82 40 2 14-14 22-30 18-40-14-84-14-118 6-14 6-30 6-28-6z" fill="#ffd540"/><path d="M18 92c2-10 6-18 12-24 34 16 110 12 164 6 2 14-14 22-30 18-40-14-84-14-118 6-14 6-30 6-28-6z" fill="#f0a91a" opacity=".55"/></svg>`;
}

/** 案内役のコッコ先生 */
export const teacher = () => `<svg viewBox="0 0 220 230" aria-hidden="true">
<path d="M30 230C26 160 58 128 110 128s84 32 80 102z" fill="#fffaf0"/><path d="M150 138c30 16 42 50 40 92h-50c18-24 20-62 10-92z" fill="#e4d5bb"/>
<path d="M74 230c-4-40 10-70 36-70s40 30 36 70z" fill="#8a3b2a"/><path d="M110 164l-13 16 13 40 13-40z" fill="#ffc933"/>
<path d="M60 92C60 50 82 34 110 34s50 16 50 58c0 40-22 62-50 62S60 132 60 92z" fill="#fffaf0"/><path d="M142 48c14 12 18 28 18 44 0 40-22 62-50 62 34-14 44-60 32-106z" fill="#e4d5bb"/>
<path d="M80 42C68 22 82 8 94 20c0-18 24-20 26-2 14-12 28 4 16 22-16-8-40-8-56 2z" fill="#e8432e"/>
<path d="M96 116c-8 20 0 34 12 32 4 6 18 4 18-12 0-8-4-14-6-20z" fill="#e8432e"/>
<path d="M92 98c10-10 28-10 38 0l-19 24z" fill="#ff9d2e"/><path d="M92 98c12 5 26 5 38 0l-19 24z" fill="#d9691a"/>
<g fill="#2c1a10"><circle cx="86" cy="82" r="7"/><circle cx="134" cy="82" r="7"/></g><g fill="#fff"><circle cx="88" cy="79" r="2.6"/><circle cx="136" cy="79" r="2.6"/></g>
<g fill="#fff" fill-opacity=".3" stroke="#3b2314" stroke-width="4"><circle cx="86" cy="82" r="17"/><circle cx="134" cy="82" r="17"/><path d="M103 80q7-5 14 0" fill="none"/></g></svg>`;

/** 仕分け箱から顔を出すひよこ */
export const crate = (tone, count) => {
  const heads = Math.min(count, 3);
  const at = [[60], [40, 80], [28, 60, 92]][heads - 1] ?? [];
  const [body, shade] = T.yolk;
  return `<svg viewBox="0 0 120 92" aria-hidden="true">
<path d="M10 34h100l-6 16H16z" fill="#6b4220"/>${at.map((x, i) => `<g transform="translate(${x} ${i % 2 ? 24 : 28})"><g class="peek" style="animation-delay:${i * -0.7}s"><path d="M0-18c-5-3-5-8-3-11 3 2 4 4 4 5 1-3 3-5 5-6 1 5-2 9-6 12z" fill="${shade}"/><circle r="19" fill="${body}"/><path d="M10-16a19 19 0 01-6 35c16-6 16-26 6-35z" fill="${shade}" opacity=".6"/><circle cx="-7" cy="-2" r="2.6" fill="#2c1a10"/><circle cx="7" cy="-2" r="2.6" fill="#2c1a10"/><path d="M-5 3h10l-5 6z" fill="#e8791a"/></g></g>`).join('')}
<path d="M6 42h108l-5 46H11z" fill="#c98b4a"/><path d="M6 42h108l-1.6 14H7.600zM9 62h102l-1.4 12H10.400z" fill="#e0a764"/><path d="M8 58h104M10 76h100" stroke="#8f5c31" stroke-width="2.5"/><rect x="24" y="50" width="72" height="28" rx="5" fill="${tone}"/></svg>`;
};

/** ホームの背景: 朝の孵化場 */
export const farm = () => `<svg class="farm" viewBox="0 0 480 720" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop class="sky-a"/><stop offset="1" class="sky-b"/></linearGradient></defs>
<path d="M0 0h480v720H0z" fill="url(#sky)"/><circle class="sun" cx="372" cy="176" r="52"/>
<g class="cloud"><path d="M40 190c0-20 28-26 38-10 8-22 46-18 48 6 20-4 30 20 10 26H52c-14 0-18-14-12-22z"/><path d="M256 122c0-14 20-18 28-8 6-16 34-12 34 4 16-2 20 16 6 20h-60c-10 0-12-10-8-16z" opacity=".8"/></g>
<path class="hill-far" d="M0 360C70 300 150 296 220 336C290 282 400 278 480 340V720H0Z"/>
<path class="hill-mid" d="M0 424C90 372 210 380 290 410C360 384 430 384 480 400V720H0Z"/>
<g transform="translate(20 268)"><path d="M10 70L70 16l60 54v96H10z" fill="#c8402c"/><path d="M96 40l34 30v96H96z" fill="#9c2b1c"/><path d="M0 74L70 8l70 66-8 9-62-57L8 83z" fill="#fff2d6"/><path d="M46 166v-50h48v50z" fill="#fff2d6"/><path d="M52 166v-44h36v44z" fill="#7a2013"/><path d="M52 122l36 44M88 122l-36 44" stroke="#fff2d6" stroke-width="5"/><circle cx="70" cy="70" r="13" fill="#fff2d6"/><circle cx="70" cy="70" r="8" fill="#5a1a10"/></g>
<path class="field" d="M0 446C120 414 330 416 480 446V720H0Z"/>
<g fill="none" stroke="#fff2d6" stroke-width="9" stroke-linecap="round"><path d="M206 398v52M262 394v54M318 394v54M374 396v54M430 398v56M196 412c90-8 180-8 284 2M196 432c90-8 180-8 284 2"/></g>
<path class="straw" d="M0 520C130 482 350 482 480 520V720H0Z"/>
<g stroke="#b8801a" stroke-width="4" stroke-linecap="round" opacity=".6"><path d="M40 560l26-8M92 612l22 8M150 540l20 6M400 556l28 8M352 610l24-8M430 640l22-6M60 660l26 4M210 640l24-6M300 560l18 8"/></g></svg>`;

const P = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  crate: '<path d="M3 8h18l-1.5 12h-15zM3 12.500h18M3.5 16.500h17M7 8a5 5 0 0110 0"/>',
  scope: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.500L21 21M8 10.500a2.5 2.5 0 012.5-2.5"/>',
  train: '<path d="M2 16h20M5 20a2 2 0 100-4 2 2 0 000 4zM12 20a2 2 0 100-4 2 2 0 000 4zM19 20a2 2 0 100-4 2 2 0 000 4zM8 13a4 5 0 018 0"/>',
  capsule: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M10 12a2 2 0 104 0"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.500v3M12 18.500v3M2.5 12h3M18.5 12h3M5.3 5.300l2.1 2.100M16.6 16.600l2.1 2.100M18.7 5.300l-2.1 2.100M7.4 16.600l-2.1 2.1"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/>',
  scroll: '<path d="M6 3h11v15a3 3 0 003 3H8a3 3 0 01-3-3V5a2 2 0 10-3 1h3M9 8h5M9 12h5"/>',
  book: '<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>',
  camera: '<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13.5" r="3.8"/>',
  wing: '<path d="M3 5c8-2 16 0 18 6-1 6-6 9-9 9 1-2 1-3 0-4-2 1-4 0-4-2-3 0-5-4-5-9zM8 9c3 0 6 1 8 3"/>',
  head: '<path d="M5 20c0-10 1-15 8-15 4 0 6 3 6 6l3 2-3 1c-1 3-3 4-5 6"/><circle cx="14" cy="10" r="1"/>',
  close: '<path d="M5 5l14 14M19 5L5 19"/>',
  check: '<path d="M4 12.500l5.5 5.500L20 6.5"/>',
  star: '<path d="M12 2.500l2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.3-6 3.3 1.3-6.7-5-4.6 6.8-.8z" fill="currentColor"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
};
export const icon = (name, cls = '') =>
  `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name]}</svg>`;
export const egg = (cls = '') =>
  `<svg class="egg ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500c5 0 8.5 7 8.5 12.200A8.5 8.5 0 0112 22.500a8.5 8.5 0 01-8.5-8.800C3.5 8.5 7 1.5 12 1.500z" fill="#fffaf0" stroke="#3b2314" stroke-width="1.6"/><path d="M17.5 7c3 6 1 13-7.5 14.5 9 1.5 11-7 7.5-14.500z" fill="#e4d5bb"/><circle cx="11.5" cy="14" r="4" fill="#ffc21a"/></svg>`;
