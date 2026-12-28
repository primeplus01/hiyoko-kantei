// 画面づくりの小道具
const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ENT[c]);
export const pct = (p) => `${Math.round(p * 100)}%`;

/**
 * ダイアログを開く。data-close の要素か Esc で閉じる。
 * closed は閉じたときの値（close(value)）で解決する。
 */
export function openDialog(html, { cls = '', dismissable = true, label = '' } = {}) {
  const root = document.createElement('dialog');
  root.className = cls;
  if (label) root.setAttribute('aria-label', label);
  root.innerHTML = `<div class="sheet">${html}</div>`;
  document.body.append(root);
  let value = null;
  const close = (v = null) => { value = v; root.close(); };
  const closed = new Promise((done) => {
    root.addEventListener('close', () => { root.remove(); done(value); }, { once: true });
  });
  root.addEventListener('cancel', (e) => { if (!dismissable) e.preventDefault(); });
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]') || (dismissable && e.target === root)) close();
  });
  root.showModal();
  return { root, close, closed };
}

export function confirmDialog(title, body, yes) {
  const { root, close, closed } = openDialog(`<h2>${esc(title)}</h2><p class="lead">${esc(body)}</p>
    <div class="row"><button class="btn ghost" data-close>やめる</button><button class="btn danger" id="yes">${esc(yes)}</button></div>`);
  root.querySelector('#yes').addEventListener('click', () => close(true));
  return closed.then(Boolean);
}

let toastTimer;
/** 画面下の短いお知らせ。ダイアログの上にも出るよう popover を使う。 */
export function toast(html) {
  const el = document.getElementById('toast');
  el.innerHTML = html;
  clearTimeout(toastTimer);
  try { if (el.matches(':popover-open')) el.hidePopover(); el.showPopover(); } catch { /* 非対応でも通常表示される */ }
  el.classList.add('on');
  toastTimer = setTimeout(() => {
    el.classList.remove('on');
    try { el.hidePopover(); } catch { /* 同上 */ }
  }, 2600);
}
