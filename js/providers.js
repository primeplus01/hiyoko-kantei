// OpenAI / Gemini の Decisions API クライアント。
// 形式の出典: openai 7.82.1 の resources/decisions、@google/genai 3.12.0 の CreateDecisionRequest。
// キーはブラウザから各社のAPIへ直接送り、ほかのサーバーは経由しない。

export const PROVIDERS = {
  gemini: {
    label: 'Gemini',
    maker: 'Google',
    model: 'gemini-decision-2',
    keyUrl: 'https://aistudio.google.com/apikey',
    keyHint: 'Google AI Studioで発行したキー',
  },
  openai: {
    label: 'ChatGPT',
    maker: 'OpenAI',
    model: 'gpt-6-luna',
    keyUrl: 'https://platform.openai.com/api-keys',
    keyHint: 'OpenAI Platformで発行したキー（sk- で始まる）',
  },
};

export class ApiError extends Error {
  constructor(kind, message, detail = '') {
    super(message);
    this.kind = kind;
    this.detail = detail;
  }
}

/**
 * @param images [{ label, dataUrl }] dataUrl は image/jpeg の data URL
 * @param questions [{ id, ask, options: { 選択肢ID: 説明 } }]
 */
export function buildRequest(provider, { key, model, context, images = [], questions }) {
  if (provider === 'openai') {
    return {
      url: 'https://api.openai.com/v1/decisions',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: {
        model,
        input: [
          { role: 'developer', content: context },
          ...(images.length
            ? [{
                role: 'user',
                content: images.flatMap((img) => [
                  { type: 'input_text', text: img.label },
                  { type: 'input_image', image_url: img.dataUrl, detail: 'high' },
                ]),
              }]
            : [{ role: 'user', content: 'ping' }]),
        ],
        questions: questions.map((q) => ({
          type: 'choice',
          name: q.id,
          instructions: q.ask,
          choices: Object.entries(q.options).map(([value, description]) => ({ value, description })),
        })),
      },
    };
  }
  return {
    url: 'https://generativelanguage.googleapis.com/v1beta/decisions',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: {
      model,
      input: [
        { type: 'text', text: context },
        ...images.flatMap((img) => [
          { type: 'text', text: img.label },
          {
            type: 'image',
            mime_type: 'image/jpeg',
            data: img.dataUrl.slice(img.dataUrl.indexOf(',') + 1),
            resolution: 'ultra_high',
          },
        ]),
      ],
      questions: Object.fromEntries(
        questions.map((q) => [q.id, { type: 'choice', instructions: q.ask, criteria: q.options }]),
      ),
    },
  };
}

/** 両社の回答を { 質問ID: { 選択肢ID: 確率 } } にそろえる */
export function parseResponse(provider, json, questions) {
  const refused = () =>
    new ApiError('refused', 'AIがこの写真への回答を控えました。別の写真で試してください。');
  const broken = (what) => new ApiError('response', 'AIからの返事を読み取れませんでした。もう一度お試しください。', what);

  if (provider === 'gemini' && json?.prompt_feedback?.block_reason) throw refused();

  const out = {};
  for (const q of questions) {
    const answer =
      provider === 'openai' ? json?.answers?.find?.((a) => a.name === q.id) : json?.answers?.[q.id];
    if (answer?.type === 'refusal') throw refused();
    if (answer?.type !== 'choice' || !answer.probabilities) throw broken(`missing answer: ${q.id}`);
    const table =
      provider === 'openai'
        ? Object.fromEntries(answer.probabilities.map((p) => [p.value, p.probability]))
        : answer.probabilities;
    out[q.id] = {};
    for (const option of Object.keys(q.options)) {
      const p = table[option] ?? 0;
      if (typeof p !== 'number' || !(p >= 0 && p <= 1)) throw broken(`bad probability: ${q.id}.${option}`);
      out[q.id][option] = p;
    }
    if (!Object.values(out[q.id]).some((p) => p > 0)) throw broken(`empty answer: ${q.id}`);
  }
  return out;
}

export function explainHttpError(provider, status, json) {
  const name = PROVIDERS[provider].label;
  const err = json?.error ?? {};
  const detail = [status, err.code, err.status, err.message].filter((x) => x && x !== status).join(' / ');
  const badKey =
    status === 401 || err.code === 'invalid_api_key' || err.details?.some?.((d) => d.reason === 'API_KEY_INVALID');
  if (badKey) return new ApiError('key', `${name}のAPIキーが正しくないようです。設定を確認してください。`, detail);
  if (status === 403) {
    return new ApiError('key', `このAPIキーでは${name}のDecisions APIを使えません。キーの権限や制限を確認してください。`, detail);
  }
  if (err.code === 'insufficient_quota') {
    return new ApiError('quota', `${name}の利用残高がありません。課金設定を確認してください。`, detail);
  }
  if (status === 429) {
    return new ApiError('quota', `${name}の利用上限に達しました。時間をおいて試すか、利用枠を確認してください。`, detail);
  }
  if (status === 404 || err.code === 'model_not_found') {
    return new ApiError('model', 'モデルが見つかりません。設定のモデル名を確認してください。', detail);
  }
  if (status === 413) return new ApiError('request', '写真が大きすぎます。枚数を減らしてください。', detail);
  if (status >= 500) return new ApiError('server', `${name}側が混み合っています。少し待ってから試してください。`, detail);
  return new ApiError('request', `${name}がリクエストを受け付けませんでした。`, detail);
}

/**
 * サーバーまで届くかだけを調べる（キーも写真も送らない）。
 * OpenAIは無効なキーへの401応答にCORSヘッダーを付けないため、ブラウザでは通信失敗と区別がつかない。
 */
async function reachable(url, fetchFn) {
  try {
    await fetchFn(url, { mode: 'no-cors', credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(8000) });
    return true;
  } catch {
    return false;
  }
}

export async function decide(provider, params, { timeout = 60000, fetchFn = fetch } = {}) {
  const key = (params.key ?? '').trim();
  if (!key) throw new ApiError('key', 'APIキーが設定されていません。');
  if (!/^[\x21-\x7e]+$/.test(key)) {
    throw new ApiError('key', 'APIキーに使えない文字が入っています。コピーし直してください。');
  }
  const { url, headers, body } = buildRequest(provider, { ...params, key });

  // 埋め込み先のページが外部通信を禁止している場合を見分ける
  let blocked = false;
  const onBlocked = (e) => { if (e.blockedURI && url.startsWith(e.blockedURI)) blocked = true; };
  globalThis.document?.addEventListener('securitypolicyviolation', onBlocked);

  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeout);
  try {
    const res = await fetchFn(url, {
      method: 'POST', headers, body: JSON.stringify(body), signal: abort.signal, credentials: 'omit',
    });
    const json = await res.json().catch((e) => { if (abort.signal.aborted) throw e; return null; });
    if (!res.ok) throw explainHttpError(provider, res.status, json);
    return parseResponse(provider, json, params.questions);
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (abort.signal.aborted) throw new ApiError('timeout', '時間切れです。通信の良い場所でもう一度お試しください。');
    await new Promise((r) => setTimeout(r)); // 違反イベントの到着を待つ
    if (blocked) {
      throw new ApiError('blocked', 'このプレビュー環境では外部のAPIに接続できません。アプリ本体を開いて鑑定してください。');
    }
    if (await reachable(url, fetchFn)) {
      throw new ApiError('key', `${PROVIDERS[provider].maker}から返事を受け取れませんでした。APIキーが間違っている可能性が高いので、確認してください。`, String(e?.message ?? e));
    }
    throw new ApiError('network', '通信できませんでした。インターネット接続を確認してください。', String(e?.message ?? e));
  } finally {
    clearTimeout(timer);
    globalThis.document?.removeEventListener('securitypolicyviolation', onBlocked);
  }
}

/** キー・モデル・Decisions APIの利用可否を、文字だけの最小の質問で確かめる */
export const testConnection = (provider, { key, model }) =>
  decide(provider, {
    key,
    model,
    context: 'Connection check. The word is "chick".',
    questions: [{ id: 'ok', ask: 'Which word is given?', options: { chick: 'The word is chick', egg: 'The word is egg' } }],
  }, { timeout: 20000 });
