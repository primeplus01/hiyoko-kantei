import { app, progress, save, today } from './app.js';
import { egg, icon } from './art.js';
import { claimLogin, claimable, levelOf, rollDaily } from './rules.js';
import { SAVE_KEY, loadState } from './store.js';
import { esc } from './ui.js';
import { play, setSound } from './sound.js';
import { home, homeActions, openLoginCard, resetBubble } from './screens/home.js';
import { appraise, appraiseActions, onPhotoChosen } from './screens/appraise.js';
import { records, recordsActions } from './screens/records.js';
import { leaveTraining, training, trainingActions, trainingKey } from './screens/training.js';
import { gacha, gachaActions } from './screens/gacha.js';
import { openSetup } from './screens/setup.js';
import { runTutorial } from './screens/tutorial.js';

const SCREENS = { home, records, appraise, training, gacha };
const NAV = [['home', 'ホーム', 'home'], ['records', '仕分け箱', 'crate'], ['appraise', '鑑定', 'scope'], ['training', '修行', 'train'], ['gacha', 'ガチャ', 'capsule']];
const actions = {
  ...homeActions, ...appraiseActions, ...recordsActions, ...trainingActions, ...gachaActions,
  setup: () => openSetup(),
};
const $ = (id) => document.getElementById(id);

function header() {
  const { level, into, need, rank } = levelOf(app.state.exp);
  return `<div class="plate"><span class="lv">Lv<b>${level}</b></span><div><b>${esc(app.state.name || 'ななし')}</b><small>${rank}</small><div class="bar" title="次のレベルまで ${need - into}"><i style="width:${(into / need) * 100}%"></i></div></div></div>
    <span class="purse" aria-label="たまご ${app.state.eggs}個">${egg()}<b>${app.state.eggs.toLocaleString('ja-JP')}</b></span>
    <button class="gear" data-act="setup" aria-label="設定">${icon('gear')}</button>`;
}

app.render = () => {
  const main = $('main');
  const { scrollTop } = main;
  $('top').innerHTML = header();
  main.innerHTML = SCREENS[app.screen]();
  main.scrollTop = scrollTop;
  document.querySelectorAll('#nav a').forEach((a) => {
    const on = a.dataset.nav === app.screen;
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  const gifts = claimable(app.state);
  const dot = document.querySelector('#nav [data-nav="home"] .badge');
  dot.hidden = !gifts;
  dot.textContent = gifts;
};

function route() {
  const id = location.hash.slice(1);
  const next = Object.hasOwn(SCREENS, id) ? id : 'home';
  if (next !== app.screen) {
    if (app.screen === 'training') leaveTraining();
    resetBubble();
    app.screen = next;
    $('main').scrollTop = 0;
  }
  app.render();
}

let busy = false;
/** 日付が変わっていればログインボーナスを渡す */
async function dailyCheck() {
  if (busy || !app.state.tutorial || document.querySelector('dialog[open]')) return;
  busy = true;
  try {
    rollDaily(app.state, today());
    const gained = claimLogin(app.state, today());
    if (gained) {
      save();
      app.render();
      await openLoginCard(gained);
      progress('login');
    }
    app.render();
  } finally {
    busy = false;
  }
}

app.startTutorial = async (options) => {
  await runTutorial(options);
  await dailyCheck();
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (el && !el.disabled) actions[el.dataset.act]?.(el);
  else if (e.target.closest('#nav a')) play('tap');
});
$('picker').addEventListener('change', (e) => onPhotoChosen(e.target));
document.addEventListener('keydown', trainingKey);
document.addEventListener('visibilitychange', () => { if (!document.hidden) dailyCheck(); });
window.addEventListener('hashchange', route);
// 別のタブで遊んだ内容を取り込み、古い内容で上書きしないようにする
window.addEventListener('storage', (e) => { if (e.key === SAVE_KEY && e.newValue) { app.state = loadState(); app.render(); } });

$('nav').innerHTML = NAV.map(([id, label, art]) => `<a href="#${id}" data-nav="${id}">${icon(art)}<span>${label}</span>${id === 'home' ? '<b class="badge" hidden></b>' : ''}</a>`).join('');
setSound(app.state.settings.sound);
route();
if (app.state.tutorial) dailyCheck();
else app.startTutorial();
