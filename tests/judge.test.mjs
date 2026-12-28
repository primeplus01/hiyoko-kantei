import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judge, hitRates, QUESTIONS, CUES, LINES, AGES, buildContext } from '../js/judge.js';

const spread = (id, picks) => {
  const q = QUESTIONS.find((x) => x.id === id);
  return Object.fromEntries(Object.keys(q.options).map((o) => [o, picks[o] ?? 0]));
};
const answers = (over = {}) => ({
  subject: spread('subject', over.subject ?? { one_chick: 1 }),
  clarity: spread('clarity', over.clarity ?? { clear: 1 }),
  down: spread('down', over.down ?? { not_visible: 1 }),
  wing: spread('wing', over.wing ?? { not_visible: 1 }),
  sex: spread('sex', over.sex ?? { undeterminable: 1 }),
});

test('決め手の選択肢は、質問の選択肢に必ず存在する', () => {
  for (const cue of Object.values(CUES)) {
    const q = QUESTIONS.find((x) => x.id === cue.ask);
    assert.ok(q.options[cue.male] && q.options[cue.female]);
    assert.deepEqual(Object.keys(cue.cap).sort(), Object.keys(AGES).sort());
  }
  for (const line of Object.keys(LINES)) {
    for (const age of Object.keys(AGES)) assert.doesNotMatch(buildContext({ line, age }), /undefined/);
  }
});

test('品種と決め手がそろえば「根拠あり」になる', () => {
  const cases = [
    ['red', 'd2', { down: { pale: 0.95, buff: 0.05 } }, 'male'],
    ['red', 'd2', { down: { buff: 0.95, pale: 0.05 } }, 'female'],
    ['black', 'd2', { down: { black_spot: 0.9, black_plain: 0.1 } }, 'male'],
    ['black', 'd2', { down: { black_plain: 0.9, black_spot: 0.1 } }, 'female'],
    ['auto', 'd2', { down: { stripe_soft: 0.9, stripe_sharp: 0.1 } }, 'male'],
    ['auto', 'd2', { down: { stripe_sharp: 0.9, stripe_soft: 0.1 } }, 'female'],
    ['feather', 'd2', { wing: { even: 0.9, longer: 0.1 } }, 'male'],
    ['feather', 'd2', { wing: { longer: 0.9, even: 0.1 } }, 'female'],
  ];
  for (const [line, age, over, sex] of cases) {
    const v = judge(answers(over), { line, age });
    assert.equal(v.sex, sex, `${line} ${sex}`);
    assert.equal(v.tier, 3);
  }
});

test('品種が不明なら、AIが断言しても「参考」どまり', () => {
  const v = judge(answers({ down: { pale: 1 }, sex: { male: 0.99, female: 0.01 } }), { line: 'unknown', age: 'd2' });
  assert.equal(v.sex, 'male');
  assert.equal(v.tier, 1);
});

test('見た目に差が出ない品種で証拠がなければ保留', () => {
  const v = judge(answers(), { line: 'plain', age: 'd2' });
  assert.equal(v.sex, 'hold');
  assert.equal(v.reason, 'no_method');
});

test('羽毛鑑別は3日目以降は使わない', () => {
  const over = { wing: { longer: 1 } };
  assert.equal(judge(answers(over), { line: 'feather', age: 'd7' }).reason, 'expired');
  assert.equal(judge(answers(over), { line: 'feather', age: 'd7' }).sex, 'hold');
  assert.equal(judge(answers(over), { line: 'feather', age: 'unknown' }).tier, 2);
});

test('決め手が見えない・あいまい・食い違う場合は保留', () => {
  const at = { line: 'red', age: 'd2' };
  assert.equal(judge(answers(), at).reason, 'cue_hidden');
  assert.equal(judge(answers({ down: { pale: 0.5, buff: 0.5 } }), at).reason, 'cue_ambiguous');
  assert.equal(judge(answers({ down: { pale: 0.9, buff: 0.1 }, sex: { female: 0.8, male: 0.2 } }), at).reason, 'cue_ambiguous');
  assert.equal(judge(answers({ clarity: { unusable: 0.7, soft: 0.3 }, down: { pale: 1 } }), at).reason, 'blurry');
});

test('中くらいの確率は「有力」', () => {
  assert.equal(judge(answers({ down: { pale: 0.7, buff: 0.3 } }), { line: 'red', age: 'd2' }).tier, 2);
});

test('ひよこ1羽でなければ鑑定しない', () => {
  for (const seen of ['several_chicks', 'grown_chicken', 'other']) {
    const v = judge(answers({ subject: { [seen]: 0.9, one_chick: 0.1 } }), { line: 'red', age: 'd2' });
    assert.equal(v.kind, 'reject');
    assert.ok(v.why && v.tip);
  }
});

test('答え合わせは保留と未確認を数えない', () => {
  const r = hitRates([
    { tier: 3, sex: 'male', truth: 'male' },
    { tier: 3, sex: 'male', truth: 'female' },
    { tier: 0, sex: 'hold', truth: 'male' },
    { tier: 1, sex: 'female', truth: null },
  ]);
  assert.deepEqual(r[3], { hit: 1, all: 2 });
  assert.deepEqual(r[1], { hit: 0, all: 0 });
});
