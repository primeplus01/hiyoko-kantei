// ゲーム側のルール（ログインボーナス・ミッション・経験値・ガチャ）。画面には依存しない。

const pad = (n) => String(n).padStart(2, '0');
/** 端末の地域での日付。日付変更はその土地の0時。 */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const LOGIN_REWARDS = [50, 50, 80, 50, 80, 80, 300];

/** その日最初のログインなら受け取って { slot, eggs } を返す。連続でなくても続きから進む。 */
export function claimLogin(state, today) {
  if (state.login.last && state.login.last >= today) return null;
  const slot = state.login.count % LOGIN_REWARDS.length;
  state.login = { last: today, count: state.login.count + 1 };
  state.eggs += LOGIN_REWARDS[slot];
  return { slot, eggs: LOGIN_REWARDS[slot] };
}

export const MISSIONS = [
  { id: 'login', label: 'ログインする', goal: 1, eggs: 20 },
  { id: 'appraise1', label: 'ひよこを1羽鑑定する', goal: 1, eggs: 30, go: 'appraise' },
  { id: 'appraise3', label: 'ひよこを3羽鑑定する', goal: 3, eggs: 50, go: 'appraise' },
  { id: 'train', label: '仕分け修行を1回やりきる', goal: 1, eggs: 30, go: 'training' },
  { id: 'pet', label: '相棒を5回なでる', goal: 5, eggs: 20, go: 'home' },
];
export const ALL_CLEAR_EGGS = 100;
const EVENTS = { login: ['login'], appraise: ['appraise1', 'appraise3'], train: ['train'], pet: ['pet'] };

export function rollDaily(state, today) {
  if (state.daily.date !== today) state.daily = { date: today, progress: {}, claimed: {}, trained: 0 };
}

/** 進行を記録し、ちょうど今達成したミッションを返す */
export function track(state, event, today) {
  rollDaily(state, today);
  const done = [];
  for (const id of EVENTS[event]) {
    const m = MISSIONS.find((x) => x.id === id);
    const now = state.daily.progress[id] ?? 0;
    if (now >= m.goal) continue;
    state.daily.progress[id] = now + 1;
    if (now + 1 === m.goal) done.push(m);
  }
  return done;
}

export const missionDone = (state, m) => (state.daily.progress[m.id] ?? 0) >= m.goal;
export const allClear = (state) => MISSIONS.every((m) => missionDone(state, m));
export const claimable = (state) =>
  MISSIONS.filter((m) => missionDone(state, m) && !state.daily.claimed[m.id]).length +
  (allClear(state) && !state.daily.claimed.all ? 1 : 0);

export function claimMission(state, id) {
  if (state.daily.claimed[id]) return 0;
  const m = MISSIONS.find((x) => x.id === id);
  if (id === 'all' ? !allClear(state) : !m || !missionDone(state, m)) return 0;
  const eggs = id === 'all' ? ALL_CLEAR_EGGS : m.eggs;
  state.daily.claimed[id] = true;
  state.eggs += eggs;
  return eggs;
}

const RANKS = [
  [1, '見習い仕分け人'], [3, 'かけだし仕分け人'], [6, '一人前の仕分け人'],
  [10, '熟練の仕分け人'], [15, '名人'], [22, '伝説の仕分け人'],
];
const need = (level) => 60 + level * 40;

export function levelOf(exp) {
  let level = 1;
  let into = exp;
  while (into >= need(level)) into -= need(level++);
  const rank = RANKS.findLast(([l]) => level >= l)[1];
  return { level, into, need: need(level), rank };
}

export const LEVEL_UP_EGGS = 100;
export function addExp(state, amount) {
  const before = levelOf(state.exp).level;
  state.exp += amount;
  const gained = levelOf(state.exp).level - before;
  state.eggs += gained * LEVEL_UP_EGGS;
  return gained;
}

export const RATES = { SSR: 3, SR: 12, R: 30, N: 55 };
export const REFUND = { SSR: 150, SR: 60, R: 25, N: 10 };
export const PULL_COST = { 1: 100, 10: 900 };
export const PITY = 40;

/** ガチャを count 回まわす。たまごが足りなければ null。 */
export function pull(state, count, pool, rng = Math.random) {
  const cost = PULL_COST[count];
  if (state.eggs < cost) return null;
  state.eggs -= cost;
  return Array.from({ length: count }, () => {
    state.dry += 1;
    let rarity = 'SSR';
    if (state.dry < PITY) {
      let roll = rng() * 100;
      for (const [r, w] of Object.entries(RATES)) {
        rarity = r;
        if ((roll -= w) < 0) break;
      }
    }
    if (rarity === 'SSR') state.dry = 0;
    const group = pool.filter((c) => c.rarity === rarity);
    const { id } = group[Math.floor(rng() * group.length)];
    const isNew = !state.owned[id];
    state.owned[id] = (state.owned[id] ?? 0) + 1;
    const refund = isNew ? 0 : REFUND[rarity];
    state.eggs += refund;
    return { id, rarity, isNew, refund };
  });
}
