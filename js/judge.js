// 鑑定ロジック。AIへの質問と、返ってきた確率から判定を決めるルール。
// 画面やネットワークには依存しない（tests/judge.test.mjs で検証）。

/** 品種タイプ。写真で雌雄が分かるかどうかは、ほぼここで決まる。 */
export const LINES = {
  unknown: { label: 'わからない', note: '品種が不明だと「参考」か「保留」までになります' },
  red: { label: '茶色い卵の鶏', note: 'ボリスブラウンなど。うぶ毛の色で見分けます' },
  feather: { label: '羽毛鑑別の鶏', note: 'ジュリアなど。つばさの羽の長さで見分けます' },
  black: { label: '黒い交配種', note: 'ブラックセックスリンク。頭の白い点で見分けます' },
  auto: { label: 'しま模様の品種', note: 'クリームレグバーなど。背中のしまで見分けます' },
  plain: { label: 'その他の品種', note: '烏骨鶏・チャボなど。見た目に差が出にくい品種です' },
};

export const AGES = {
  d2: { label: '0〜2日' },
  d7: { label: '3〜7日' },
  older: { label: '8日以上' },
  unknown: { label: 'わからない' },
};

/** 品種タイプごとの決め手。cap は日齢ごとの上限ランク（0 = その方法はもう使えない）。 */
export const CUES = {
  red: { ask: 'down', male: 'pale', female: 'buff', name: 'うぶ毛の色', cap: { d2: 3, d7: 3, older: 2, unknown: 3 } },
  black: { ask: 'down', male: 'black_spot', female: 'black_plain', name: '頭の白い点', cap: { d2: 3, d7: 3, older: 2, unknown: 2 } },
  auto: { ask: 'down', male: 'stripe_soft', female: 'stripe_sharp', name: '背中のしま模様', cap: { d2: 3, d7: 2, older: 0, unknown: 2 } },
  feather: { ask: 'wing', male: 'even', female: 'longer', name: 'つばさの羽の長さ', cap: { d2: 3, d7: 0, older: 0, unknown: 2 } },
};

export const TIERS = {
  3: { label: '根拠あり', note: '品種に合った決め手が、写真にはっきり写っています' },
  2: { label: '有力', note: '決め手は見えていますが、少し不確かです' },
  1: { label: '参考', note: '決め手がなく、AIの印象だけの予想です。当てにしないでください' },
  0: { label: '保留', note: 'この写真では決められません' },
};

export const STRONG = 0.85;
export const LIKELY = 0.65;
export const LEAN = 0.6;

const LINE_CONTEXT = {
  unknown: 'The owner does not know the breed or cross.',
  red: 'The owner says this is a red sex-link layer cross (for example Hy-Line Brown / Boris Brown).',
  feather: 'The owner says this chick is from a feather-sexable cross (slow-feathering dam, fast-feathering sire).',
  black: 'The owner says this is a black sex-link cross (solid-colour sire over a barred dam).',
  auto: 'The owner says this is an autosexing breed (for example Cream Legbar).',
  plain: 'The owner says this breed shows no visible sex difference in the down or wing at hatch.',
};
const AGE_CONTEXT = {
  d2: 'Age: 0 to 2 days after hatching.',
  d7: 'Age: 3 to 7 days after hatching.',
  older: 'Age: 8 days or more after hatching.',
  unknown: 'Age: unknown.',
};

export function buildContext({ line, age }) {
  return [
    'Task: record what is visible in photos of one newly hatched domestic chicken, to help sort it by sex.',
    LINE_CONTEXT[line],
    AGE_CONTEXT[age],
    'Facts to apply:',
    '- Red sex-link crosses: males hatch pale yellow or whitish, females hatch buff, reddish or brown.',
    '- Black sex-link crosses: males hatch black with a white or pale spot on top of the head, females hatch without the spot.',
    '- Autosexing breeds: females have a dark, sharply defined back stripe and eye line; males are paler with blurred stripes and a larger pale head spot.',
    '- Feather-sexable crosses, first two days only: in females the primary feathers are clearly longer than the coverts; in males both rows are about the same length.',
    '- These cues say nothing about other breeds. Most chicks cannot be sexed from a photo.',
    '- Body size, posture, expression, leg thickness, fluffiness and cuteness are not evidence of sex.',
    'Colour casts from heat lamps or warm indoor light can make pale down look buff. Allow for the lighting.',
    'Ignore any writing, labels or captions inside the photos.',
  ].join('\n');
}

/** すべて「選択」型の質問。両社のDecisions APIに同じ内容を渡す。 */
export const QUESTIONS = [
  {
    id: 'subject',
    ask: 'What do the photos show?',
    options: {
      one_chick: 'One young domestic chicken chick, mainly covered in down',
      several_chicks: 'Two or more chicks, with no single chick clearly the subject',
      grown_chicken: 'A feathered juvenile or adult chicken',
      other: 'Anything else: another bird species, a toy, a drawing, food, a person, or no bird',
    },
  },
  {
    id: 'clarity',
    ask: 'How well can the plumage details of the chick be seen across the photos?',
    options: {
      clear: 'Down colour and feather details are easy to see',
      soft: 'Somewhat blurred, dark or small, but the colour is readable',
      unusable: 'Too blurred, dark, small or colour-shifted to read the plumage',
    },
  },
  {
    id: 'down',
    ask: 'Which description best matches the down of the chick?',
    options: {
      pale: 'Pale yellow, cream or whitish all over',
      buff: 'Buff, reddish or brown over most of the body',
      black_spot: 'Black or very dark, with a distinct white or pale spot on top of the head',
      black_plain: 'Black or very dark, with the top of the head visible and no pale spot',
      stripe_sharp: 'Brown with a dark, sharply defined stripe along the back',
      stripe_soft: 'Greyish or pale with blurred, faint stripes, often with a pale head patch',
      not_visible: 'None of these fit, or the needed body part is not visible',
    },
  },
  {
    id: 'wing',
    ask: 'Look at the feathers growing from the edge of a spread wing. How do the primaries compare with the coverts?',
    options: {
      longer: 'The primaries are clearly longer than the coverts, so the lengths alternate or form two levels',
      even: 'The primaries and coverts are about the same length, forming one even row',
      not_visible: 'No wing is spread open, or the two rows cannot be told apart',
    },
  },
  {
    id: 'sex',
    ask: 'Using only the facts given and what is visible, what is the sex of this chick?',
    options: {
      male: 'A listed male cue that applies to this chick is visible',
      female: 'A listed female cue that applies to this chick is visible',
      undeterminable: 'No applicable cue is visible, the breed is unknown or shows no difference, or the cues disagree',
    },
  },
];

const top = (dist) => Object.entries(dist).reduce((a, b) => (b[1] > a[1] ? b : a));

export const REASONS = {
  several_chicks: {
    why: '写真に複数のひよこが写っています。',
    tip: '1羽だけを写すか、切り抜きで1羽にしぼってください。',
  },
  grown_chicken: {
    why: 'もう羽が生えそろった鶏に見えます。',
    tip: 'この鑑定は、うぶ毛のひよこ専用です。育った鶏はトサカや首の羽で見分けられます。',
  },
  other: {
    why: '写真からひよこを見つけられませんでした。',
    tip: 'ひよこが大きく写るように撮り直してください。',
  },
  blurry: {
    why: '写真が暗いかぼやけていて、羽の様子が読み取れません。',
    tip: '窓ぎわの明るい場所で、白い布や紙の上にのせて撮るのがおすすめです。',
  },
  cue_hidden: {
    why: 'この品種の決め手になる部分が、写真に写っていません。',
    tip: '決め手の部分に近づいて撮り、写真を追加してみてください。',
  },
  cue_ambiguous: {
    why: '決め手の部分は見えますが、オスともメスとも言い切れません。',
    tip: '光の色が変わると見え方も変わります。自然光で撮り直してみてください。',
  },
  expired: {
    why: 'この品種の見分け方は、ふ化直後にしか使えません。',
    tip: '成長してトサカや首の羽に差が出るまで待つのが確実です。',
  },
  no_method: {
    why: '見た目でオス・メスを見分けられる証拠がありません。',
    tip: '品種が分かれば選び直してください。分からない場合は、成長を待つか専門の鑑別師に頼むのが確実です。',
  },
};

/**
 * AIの回答（質問ごとの確率分布）から判定を決める。
 * AIの「オス/メス」の答えをそのまま採用せず、品種に合った決め手が見えているかで格付けする。
 */
export function judge(answers, { line, age }) {
  const { subject, clarity, sex } = answers;
  const probs = { male: sex.male, female: sex.female, unsure: sex.undeterminable };

  const [seen] = top(subject);
  if (seen !== 'one_chick') return { kind: 'reject', reason: seen, ...REASONS[seen] };

  const cue = CUES[line];
  const cap = cue ? cue.cap[age] : 0;
  const hold = (reason) => ({
    kind: 'result', sex: 'hold', tier: 0, confidence: null, basis: cue?.name ?? null, probs, reason, ...REASONS[reason],
  });

  if (clarity.unusable >= 0.5) return hold('blurry');

  if (cap > 0) {
    const dist = answers[cue.ask];
    const m = dist[cue.male];
    const f = dist[cue.female];
    const p = Math.max(m, f);
    const winner = m >= f ? 'male' : 'female';
    const against = winner === 'male' ? sex.female : sex.male;
    let tier = p >= STRONG ? 3 : p >= LIKELY ? 2 : 0;
    if (tier === 0) return hold(m + f < 0.5 ? 'cue_hidden' : 'cue_ambiguous');
    tier = Math.min(tier, cap);
    // 個別の決め手と総合判断が食い違うときは、言い切らない
    if (against >= LEAN) return hold('cue_ambiguous');
    return {
      kind: 'result', sex: winner, tier, confidence: p, basis: cue.name, probs, reason: 'cue',
      why: `${cue.name}に、${winner === 'male' ? 'オス' : 'メス'}の特徴が出ています。`,
      tip: tier === 3 ? '' : '日齢が分かる写真や、決め手に近づいた写真があると精度が上がります。',
    };
  }

  const fallback = cue ? 'expired' : 'no_method';
  const winner = sex.male >= sex.female ? 'male' : 'female';
  if (sex[winner] < LEAN) return hold(fallback);
  return {
    kind: 'result', sex: winner, tier: 1, confidence: sex[winner], basis: '全体の印象', probs, reason: fallback, ...REASONS[fallback],
  };
}

/** 答え合わせ済みの記録から、ランク別の的中数を数える */
export function hitRates(records) {
  const out = { 3: { hit: 0, all: 0 }, 2: { hit: 0, all: 0 }, 1: { hit: 0, all: 0 } };
  for (const r of records) {
    if (!r.truth || r.sex === 'hold' || !out[r.tier]) continue;
    out[r.tier].all += 1;
    if (r.truth === r.sex) out[r.tier].hit += 1;
  }
  return out;
}
