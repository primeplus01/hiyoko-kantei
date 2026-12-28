import { app, reward, save } from '../app.js';
import { chick, icon, piyoById } from '../art.js';
import { AGES, LINES, TIERS, hitRates } from '../judge.js';
import { PROVIDERS } from '../providers.js';
import { confirmDialog, esc, openDialog } from '../ui.js';
import { play } from '../sound.js';
import { verdictBody } from './appraise.js';

const TABS = [['all', 'すべて'], ['male', 'オス'], ['female', 'メス'], ['hold', '保留']];
const SEX = { male: 'オス', female: 'メス', hold: '保留' };
const day = (at) => new Date(at).toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' });
const face = (r) => (r.thumb ? `<img src="${esc(r.thumb)}" alt="" loading="lazy">` : `<span class="noimg">${icon('camera')}</span>`);

export function records() {
  const all = app.state.records;
  const now = app.box ?? 'all';
  const list = now === 'all' ? all : all.filter((r) => r.sex === now);
  const rates = hitRates(all);
  const known = Object.values(rates).reduce((n, r) => n + r.all, 0);
  return `<section class="page records"><h1>仕分け箱</h1>
    <div class="tabs" role="tablist">${TABS.map(([id, label]) => `<button role="tab" class="${id}" aria-selected="${id === now}" data-act="tab" data-value="${id}">${label}<b>${id === 'all' ? all.length : all.filter((r) => r.sex === id).length}</b></button>`).join('')}</div>
    ${list.length
      ? `<div class="grid">${list.map((r) => `<button class="card ${r.sex}" data-act="open-record" data-id="${esc(r.id)}" aria-label="${day(r.at)} ${SEX[r.sex]} ${TIERS[r.tier].label}">${face(r)}<b>${SEX[r.sex]}</b><small>${TIERS[r.tier].label}・${day(r.at)}</small>${r.truth ? `<i class="${r.sex === 'hold' ? 'late' : r.truth === r.sex ? 'hit' : 'miss'}">${r.sex === 'hold' ? '判明' : r.truth === r.sex ? '的中' : 'はずれ'}</i>` : ''}</button>`).join('')}</div>`
      : `<div class="empty">${chick(piyoById(app.state.partner))}<p>${all.length ? 'この箱はまだ空っぽです' : '鑑定したひよこが、ここに並びます'}</p><button class="btn go" data-act="to-appraise">ひよこを鑑定する</button></div>`}
    ${all.length ? `<h2>答え合わせの成績</h2>
      <p class="hint">育って性別が分かったら、カードを開いて登録してください。あなたの環境で本当に当たっているかが分かります。</p>
      <div class="rates">${[3, 2, 1].map((t) => `<div><span>${TIERS[t].label}</span><b>${rates[t].all ? `${rates[t].hit}/${rates[t].all}` : '—'}</b><small>${rates[t].all ? `的中 ${Math.round((rates[t].hit / rates[t].all) * 100)}%` : '未登録'}</small></div>`).join('')}</div>
      ${known && known < 20 ? '<p class="hint">まだ件数が少ないので、割合は目安です。</p>' : ''}` : ''}
  </section>`;
}

function openRecord(id) {
  const r = app.state.records.find((x) => x.id === id);
  if (!r) return;
  const { root, close } = openDialog(`<button class="x" data-close aria-label="閉じる">${icon('close')}</button>
    <div class="photo ${r.sex}">${face(r)}<span class="seal">${SEX[r.sex]}</span></div>
    ${verdictBody(r)}
    <p class="meta">${new Date(r.at).toLocaleString('ja-JP', { dateStyle: 'medium', timeStyle: 'short' })}／${LINES[r.line].label}／${AGES[r.age].label}／${PROVIDERS[r.provider].label}（${esc(r.model)}）</p>
    <h3>本当の性別は？</h3>
    <div class="truth">${[['male', 'オスだった'], ['female', 'メスだった'], ['', 'まだ不明']].map(([v, l]) => `<button class="${v || 'none'}" aria-pressed="${(r.truth ?? '') === v}" data-truth="${v}">${l}</button>`).join('')}</div>
    <button class="link del" id="del">${icon('trash')}この記録を消す</button>`, { cls: `verdict ${r.sex}`, label: '鑑定の記録' });
  root.addEventListener('click', async (e) => {
    const pick = e.target.closest('[data-truth]');
    if (pick) {
      const first = !r.paid && pick.dataset.truth;
      r.truth = pick.dataset.truth || null;
      if (first) r.paid = true;
      save();
      play(r.truth ? 'ok' : 'tap');
      root.querySelectorAll('[data-truth]').forEach((b) => b.setAttribute('aria-pressed', b === pick));
      app.render();
      if (first) { close(); await reward({ exp: 30, eggs: 30 }); }
    } else if (e.target.closest('#del') && (await confirmDialog('この記録を消しますか？', '写真と判定が、この端末から消えます。', '消す'))) {
      app.state.records = app.state.records.filter((x) => x !== r);
      save(); close(); app.render();
    }
  });
}

export const recordsActions = {
  tab: (el) => { app.box = el.dataset.value; app.render(); document.querySelector(`.tabs .${el.dataset.value}`)?.focus({ preventScroll: true }); },
  'open-record': (el) => openRecord(el.dataset.id),
  'to-appraise': () => app.go('appraise'),
};
