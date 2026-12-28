// セーブデータとAPIキーの保存。APIキーはセーブデータと別の場所に置く。

const SAVE = 'hiyoko.save.v1';
const KEYS = 'hiyoko.keys.v1';
export const MAX_RECORDS = 300;

export const freshState = () => ({
  name: '',
  tutorial: false,
  exp: 0,
  eggs: 0,
  partner: 'piyosuke',
  owned: { piyosuke: 1 },
  dry: 0,
  login: { last: null, count: 0 },
  daily: { date: null, progress: {}, claimed: {}, trained: 0 },
  records: [],
  settings: { provider: 'gemini', models: {}, sound: true },
});

function read(area, key) {
  try {
    const v = JSON.parse(area().getItem(key));
    return v && typeof v === 'object' ? v : null;
  } catch {
    return null;
  }
}
function write(area, key, value) {
  try {
    if (value == null) area().removeItem(key);
    else area().setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
const local = () => localStorage;
const session = () => sessionStorage;

export function loadState() {
  const base = freshState();
  const saved = read(local, SAVE) ?? {};
  return {
    ...base,
    ...saved,
    login: { ...base.login, ...saved.login },
    daily: { ...base.daily, ...saved.daily },
    settings: { ...base.settings, ...saved.settings },
    records: Array.isArray(saved.records) ? saved.records : [],
  };
}

export function saveState(state) {
  state.records.length = Math.min(state.records.length, MAX_RECORDS);
  if (write(local, SAVE, state)) return true;
  // 容量不足なら、古い記録の写真だけを消して保存し直す（判定の記録は残す）
  for (const r of [...state.records].reverse()) {
    if (!r.thumb) continue;
    r.thumb = '';
    if (write(local, SAVE, state)) return true;
  }
  return false;
}
export const clearState = () => write(local, SAVE, null);
export const SAVE_KEY = SAVE;

// 保存できない環境（プライベートブラウズなど）でも、開いている間は使えるようにする
let memory = {};
export const loadKeys = () => ({ ...read(local, KEYS), ...read(session, KEYS), ...memory });
export const keyIsRemembered = (provider) => Boolean(read(local, KEYS)?.[provider]);

export function saveKey(provider, key, remember) {
  for (const area of [local, session]) {
    const rest = { ...read(area, KEYS) };
    delete rest[provider];
    write(area, KEYS, Object.keys(rest).length ? rest : null);
  }
  delete memory[provider];
  if (!key) return;
  memory = { ...memory, [provider]: key };
  const area = remember ? local : session;
  write(area, KEYS, { ...read(area, KEYS), [provider]: key });
}
