import { app, save } from '../app.js';
import { PIYOS, POOL, chick, egg, icon, piyoById } from '../art.js';
import { PITY, PULL_COST, RATES, REFUND, pull } from '../rules.js';
import { openDialog, toast } from '../ui.js';
import { play } from '../sound.js';

const machine = () => `<svg class="machine" viewBox="0 0 260 230" aria-hidden="true">
<ellipse cx="130" cy="222" rx="104" ry="8" fill="#3b2314" opacity=".25"/><path d="M48 128h164l12 92H36z" fill="#e8432e"/><path d="M176 128h36l12 92h-36z" fill="#b92c1c"/><rect x="40" y="118" width="180" height="20" rx="8" fill="#fff2d6"/>
<circle cx="130" cy="70" r="66" fill="#dff3ff"/><g>${[[92, 96, '#ffc933'], [128, 108, '#e8476a'], [166, 96, '#1f78d1'], [108, 66, '#fff6dc'], [148, 68, '#ffc933'], [128, 34, '#5cb85c'], [84, 60, '#1f78d1'], [172, 58, '#e8476a']].map(([x, y, c]) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="18" fill="${c}"/><path d="M${x - 15} ${y}a15 18 0 0030 0z" fill="#3b2314" opacity=".16"/>`).join('')}</g>
<circle cx="130" cy="70" r="66" fill="none" stroke="#fff" stroke-width="7"/><path d="M82 48c6-14 16-24 30-30" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none"/>
<circle cx="96" cy="176" r="22" fill="#fff2d6"/><g class="knob"><rect x="76" y="171" width="40" height="10" rx="5" fill="#3b2314"/></g><rect x="144" y="158" width="48" height="40" rx="8" fill="#5a1a10"/><path d="M144 178h48v12a8 8 0 01-8 8h-32a8 8 0 01-8-8z" fill="#fff2d6"/></svg>`;

export function gacha() {
  const { state } = app;
  return `<section class="page gacha"><h1>ひよこガチャ</h1>
    <div class="hall">${machine()}<div class="stars-of">${POOL.filter((p) => p.rarity === 'SSR').map((p) => chick(p)).join('')}</div></div>
    <div class="row pulls">${[1, 10].map((n) => `<button class="btn ${n === 10 ? 'go' : 'gold'}" data-act="pull" data-n="${n}" ${state.eggs < PULL_COST[n] ? 'disabled' : ''}>${n}回まわす<span>${egg()}${PULL_COST[n]}</span></button>`).join('')}</div>
    <p class="hint center-text">あと${PITY - state.dry}回以内にSSRが必ず出ます。<button class="link" data-act="odds">提供割合</button></p>
    <h2>相棒ずかん <small>${PIYOS.filter((p) => state.owned[p.id]).length}/${PIYOS.length}</small></h2>
    <div class="dex">${PIYOS.map((p) => state.owned[p.id]
      ? `<button class="${p.rarity}" data-act="partner" data-id="${p.id}" aria-pressed="${state.partner === p.id}">${chick(p)}<b>${p.name}</b><small>${p.starter ? 'はじめの相棒' : p.rarity}</small>${state.partner === p.id ? '<em>相棒</em>' : ''}</button>`
      : `<div class="unknown">${chick(p)}<b>？？？</b><small>${p.rarity}</small></div>`).join('')}</div>
  </section>`;
}

async function turn(n) {
  const got = pull(app.state, n, POOL);
  if (!got) return;
  save();
  play('tap');
  const best = ['SSR', 'SR', 'R', 'N'].find((r) => got.some((g) => g.rarity === r));
  const { root, closed } = openDialog(`<div class="shake ${best}">${egg('giant')}</div>
    <div class="haul n${n}">${got.map((g, i) => `<div class="${g.rarity}" style="animation-delay:${1 + i * 0.09}s">${g.isNew ? '<em>NEW</em>' : ''}${chick(piyoById(g.id))}<b>${piyoById(g.id).name}</b><small>${g.rarity}${g.refund ? `<span>${egg()}+${g.refund}</span>` : ''}</small></div>`).join('')}</div>
    <button class="btn go" data-close>とじる</button>`, { cls: 'draw center', label: 'ガチャの結果' });
  const t = setTimeout(() => play('reward'), 1000);
  root.addEventListener('close', () => clearTimeout(t));
  await closed;
  app.render();
}

const odds = () => openDialog(`<button class="x" data-close aria-label="閉じる">${icon('close')}</button><h2>提供割合</h2>
  <p class="lead">たまごはゲーム内で集めるだけ。現実のお金は使いません。</p>
  <table><thead><tr><th>レア度</th><th>割合</th><th>1羽あたり</th><th>かぶり</th></tr></thead><tbody>${Object.entries(RATES).map(([r, w]) => {
    const n = POOL.filter((p) => p.rarity === r).length;
    return `<tr><th>${r}</th><td>${w}%</td><td>${(w / n).toFixed(2)}%</td><td>${egg()}+${REFUND[r]}</td></tr>`;
  }).join('')}</tbody></table>
  <p class="hint">SSRが${PITY - 1}回続けて出なかったら、次の1回は必ずSSRになります。10回まわしても割合は同じです。</p>`, { label: '提供割合' });

export const gachaActions = {
  pull: (el) => turn(Number(el.dataset.n)),
  odds,
  partner: (el) => {
    app.state.partner = el.dataset.id;
    save();
    play('piyo');
    app.render();
    toast(`${piyoById(el.dataset.id).name}が相棒になった`);
  },
};
