// 画面どうしで共有する状態と、進行・報酬の共通処理
import { loadState, saveState, loadKeys } from './store.js';
import { dayKey, track, addExp, levelOf, LEVEL_UP_EGGS } from './rules.js';
import { play } from './sound.js';
import { openDialog, toast } from './ui.js';
import { chick, egg, piyoById, icon } from './art.js';
import { PROVIDERS } from './providers.js';

export const app = {
  state: loadState(),
  /** main.js が差し替える */
  render: () => {},
  go: (screen) => { location.hash = screen; },
};

let warned = false;
export function save() {
  if (saveState(app.state) || warned) return;
  warned = true;
  toast('この端末にデータを保存できません。ページを閉じると記録が消えます。');
}

export const today = () => dayKey();

/** いま使う会社・モデル・キー */
export function connection() {
  const { provider, models } = app.state.settings;
  return { provider, model: models[provider] || PROVIDERS[provider].model, key: loadKeys()[provider] ?? '' };
}

/** ミッションの進行。達成したら知らせる。 */
export function progress(event) {
  for (const m of track(app.state, event, today())) toast(`${icon('check')}ミッション達成「${m.label}」`);
  save();
}

/** 経験値とたまごを渡す。レベルが上がったらお祝いを出し、閉じるまで待つ。 */
export async function reward({ exp = 0, eggs = 0 }) {
  app.state.eggs += eggs;
  const gained = addExp(app.state, exp);
  save();
  app.render();
  if (!gained) return;
  play('reward');
  const { level, rank } = levelOf(app.state.exp);
  await openDialog(`<div class="party">${chick(piyoById(app.state.partner))}</div>
    <h2>レベル${level}になった！</h2><p class="lead">いまの肩書きは「${rank}」</p>
    <p class="gain">${egg()}+${gained * LEVEL_UP_EGGS}</p>
    <button class="btn go" data-close>やったぴよ</button>`, { cls: 'center' }).closed;
}
