import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRequest, parseResponse, explainHttpError, decide, PROVIDERS } from '../js/providers.js';
import { QUESTIONS } from '../js/judge.js';

const images = [{ label: 'Photo 1', dataUrl: 'data:image/jpeg;base64,QUJD' }];
const params = (p) => ({ key: 'test-key', model: PROVIDERS[p].model, context: 'ctx', images, questions: QUESTIONS });
const even = (q) => Object.keys(q.options).map((o, i, a) => [o, 1 / a.length]);

test('OpenAI: 公式の形式でリクエストを組み立てる', () => {
  const { url, headers, body } = buildRequest('openai', params('openai'));
  assert.equal(url, 'https://api.openai.com/v1/decisions');
  assert.equal(headers.authorization, 'Bearer test-key');
  assert.equal(body.model, 'gpt-6-luna');
  assert.deepEqual(body.input[1].content[1], { type: 'input_image', image_url: 'data:image/jpeg;base64,QUJD', detail: 'high' });
  assert.equal(body.questions.length, QUESTIONS.length);
  assert.ok(body.questions.every((q) => q.type === 'choice' && q.name && q.choices.length >= 2));
});

test('Gemini: 公式の形式でリクエストを組み立てる', () => {
  const { url, headers, body } = buildRequest('gemini', params('gemini'));
  assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/decisions');
  assert.equal(headers['x-goog-api-key'], 'test-key');
  assert.deepEqual(body.input.at(-1), { type: 'image', mime_type: 'image/jpeg', data: 'QUJD', resolution: 'ultra_high' });
  assert.equal(body.questions.sex.type, 'choice');
  assert.ok(body.questions.sex.criteria.undeterminable);
});

test('両社の回答が同じ形にそろう', () => {
  const g = { answers: Object.fromEntries(QUESTIONS.map((q) => [q.id, { type: 'choice', choice: 'x', confidence: 1, probabilities: Object.fromEntries(even(q)) }])) };
  const o = { answers: QUESTIONS.map((q) => ({ type: 'choice', name: q.id, choice: 'x', confidence: 1, probabilities: even(q).map(([value, probability]) => ({ value, probability })) })) };
  assert.deepEqual(parseResponse('gemini', g, QUESTIONS), parseResponse('openai', o, QUESTIONS));
});

test('回答拒否と壊れた返事を区別する', () => {
  const kind = (k) => (e) => e.kind === k;
  assert.throws(() => parseResponse('gemini', { prompt_feedback: { block_reason: 'SAFETY' } }, QUESTIONS), kind('refused'));
  assert.throws(() => parseResponse('openai', { answers: [{ type: 'refusal', name: 'subject' }] }, QUESTIONS), kind('refused'));
  assert.throws(() => parseResponse('openai', { answers: [] }, QUESTIONS), kind('response'));
  assert.throws(() => parseResponse('gemini', null, QUESTIONS), kind('response'));
});

test('HTTPエラーの読み分け', () => {
  // Gemini に無効なキーを送ったときの実際の応答
  const g = { error: { code: 400, status: 'INVALID_ARGUMENT', message: 'API key not valid. Please pass a valid API key.', details: [{ reason: 'API_KEY_INVALID' }] } };
  assert.equal(explainHttpError('gemini', 400, g).kind, 'key');
  assert.equal(explainHttpError('openai', 401, { error: { code: 'invalid_api_key' } }).kind, 'key');
  assert.match(explainHttpError('openai', 429, { error: { code: 'insufficient_quota' } }).message, /残高/);
  assert.equal(explainHttpError('gemini', 429, null).kind, 'quota');
  assert.equal(explainHttpError('gemini', 404, null).kind, 'model');
  assert.equal(explainHttpError('openai', 503, null).kind, 'server');
});

test('キーの不備は送信前に止める', async () => {
  const never = () => assert.fail('送信してはいけない');
  await assert.rejects(decide('gemini', { ...params('gemini'), key: ' ' }, { fetchFn: never }), (e) => e.kind === 'key');
  await assert.rejects(decide('gemini', { ...params('gemini'), key: 'ひよこ' }, { fetchFn: never }), (e) => e.kind === 'key');
});

test('返事が読めなくてもサーバーに届くなら、キーの確認を促す', async () => {
  const calls = [];
  const noCors = async (_, init) => {
    calls.push(init);
    if (init.mode !== 'no-cors') throw new TypeError('Failed to fetch');
    return {};
  };
  await assert.rejects(decide('openai', params('openai'), { fetchFn: noCors }), (e) => e.kind === 'key');
  assert.equal(calls[1].headers, undefined, '確認の通信にキーを付けない');
  assert.equal(calls[1].body, undefined);
});

test('時間切れと通信失敗', async () => {
  const hang = (_, { signal }) => new Promise((_, no) => signal.addEventListener('abort', () => no(signal.reason)));
  await assert.rejects(decide('gemini', params('gemini'), { timeout: 10, fetchFn: hang }), (e) => e.kind === 'timeout');
  await assert.rejects(decide('openai', params('openai'), { fetchFn: async () => { throw new TypeError('Failed to fetch'); } }), (e) => e.kind === 'network');
});
