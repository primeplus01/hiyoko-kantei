import { app, progress, today, save } from '../app.js';
import { chick, crate, egg, farm, icon, piyoById } from '../art.js';
import { MISSIONS, ALL_CLEAR_EGGS, LOGIN_REWARDS, allClear, claimable, claimMission, missionDone, rollDaily } from '../rules.js';
import { openDialog, toast } from '../ui.js';
import { play } from '../sound.js';
import { openGuide } from './guide.js';

const greet = () => {
  const h = new Date().getHours();
  const { state } = app;
  if (claimable(state)) return 'ミッションのごほうび、届いてるぴよ！';
  if (!state.records.length) return '下の「鑑定」から、写真を見せてほしいぴよ';
  if (h < 5) return 'こんな時間まで……はやく寝るぴよ';
  if (h < 11) return 'おはようぴよ！ 朝の光は写真向きぴよ';
  return piyoById(state.partner).line;
};
let bubble = null;

export const sky = () => {
  const h = new Date().getHours();
  return h < 5 || h >= 19 ? 'night' : h >= 16 ? 'dusk' : 'day';
};

const BOXES = [['male', 'オス', 'var(--male)'], ['female', 'メス', 'var(--female)'], ['hold', '保留', 'var(--hold)']];

export function home() {
  const { state } = app;
  rollDaily(state, today());
  const done = MISSIONS.filter((m) => missionDone(state, m)).length;
  const gifts = claimable(state);
  return `<section class="home ${sky()}">${farm()}
    <div class="side">
      <button data-act="login-card">${icon('calendar')}<span>ログボ</span></button>
      <button data-act="missions">${icon('scroll')}<span>ミッション</span>${gifts ? `<b class="badge">${gifts}</b>` : ''}</button>
      <button data-act="guide">${icon('book')}<span>見分け方</span></button>
    </div>
    <div class="stage">
      <p class="bubble" aria-live="polite">${bubble ?? greet()}</p>
      <button class="partner" data-act="pet" aria-label="${piyoById(state.partner).name}をなでる">
        ${chick(piyoById(state.partner))}
        <svg class="nest" viewBox="0 0 240 70" aria-hidden="true"><path d="M6 14c30 18 198 18 228 0 2 34-30 54-114 54S4 48 6 14z" fill="#d99a2b"/><path d="M12 26c40 20 176 20 216 0M20 40c50 18 150 18 200 0M44 54c50 10 102 10 152 0" stroke="#9c6413" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M8 16l-8-10M30 26L16 8M232 16l8-10M208 26l16-16M120 28l-8-12M160 28l12-14M76 27L62 14" stroke="#f0bf55" stroke-width="5" stroke-linecap="round"/></svg>
      </button>
    </div>
    <div class="boxes">${BOXES.map(([sex, label, color]) => {
      const n = state.records.filter((r) => r.sex === sex).length;
      return `<button data-act="open-box" data-sex="${sex}" aria-label="${label}の仕分け箱 ${n}羽">${crate(color, n)}<span>${label} <b>${n}</b></span></button>`;
    }).join('')}</div>
    <button class="banner" data-act="missions"><span>デイリーミッション</span>
      <span class="pips">${MISSIONS.map((_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('')}</span><b>${done}/${MISSIONS.length}</b></button>
  </section>`;
}

export function openMissions() {
  const { root, close } = openDialog('', { cls: 'missions', label: 'デイリーミッション' });
  const sheet = root.querySelector('.sheet');
  const draw = () => {
    const { state } = app;
    rollDaily(state, today());
    const row = (id, label, eggs, now, goal, go) => {
      const got = state.daily.claimed[id];
      const button = got
        ? `<span class="got">${icon('check')}受取済み</span>`
        : now >= goal
          ? `<button class="btn go small" data-claim="${id}">受け取る</button>`
          : go ? `<button class="btn ghost small" data-jump="${go}">行く</button>` : '<span class="got">挑戦中</span>';
      return `<li class="${got ? 'dim' : ''}"><div><b>${label}</b><div class="bar"><i style="width:${(now / goal) * 100}%"></i></div><small>${now}/${goal}</small></div><span class="prize">${egg()}${eggs}</span>${button}</li>`;
    };
    const done = MISSIONS.filter((m) => missionDone(state, m)).length;
    sheet.innerHTML = `<button class="x" data-close aria-label="閉じる">${icon('close')}</button><h2>デイリーミッション</h2>
      <p class="lead">毎日0時に新しくなります</p>
      <ul>${MISSIONS.map((m) => row(m.id, m.label, m.eggs, state.daily.progress[m.id] ?? 0, m.goal, m.go)).join('')}
      ${row('all', 'ぜんぶ達成する', ALL_CLEAR_EGGS, done, MISSIONS.length)}</ul>`;
  };
  draw();
  root.addEventListener('click', (e) => {
    const { claim, jump } = e.target.closest('button')?.dataset ?? {};
    if (claim) {
      const eggs = claimMission(app.state, claim);
      if (!eggs) return;
      save(); play('reward'); app.render(); draw();
      toast(`${egg()}たまごを${eggs}個もらった`);
    } else if (jump) { close(); app.go(jump); }
  });
}

/** ログインボーナスのカード。gained があれば、その日のスタンプを押す演出をつける。 */
export function openLoginCard(gained = null) {
  const { count } = app.state.login;
  const stamped = count === 0 ? 0 : ((count - 1) % 7) + 1;
  const { root, closed } = openDialog(`<h2>ログインボーナス</h2>
    <p class="lead">${gained ? `${gained.slot + 1}日目！ おかえりなさい` : '1日1回、続きから1マス進みます'}</p>
    <ol class="stamps">${LOGIN_REWARDS.map((n, i) => `<li class="${i < stamped ? 'on' : ''} ${gained?.slot === i ? 'now' : ''}"><small>${i + 1}日目</small>${egg()}<b>${n}</b>${i < stamped ? `<span class="stamp">${icon('check')}</span>` : ''}</li>`).join('')}</ol>
    ${gained ? `<p class="gain">${egg()}+${gained.eggs}</p>` : ''}
    <button class="btn go" data-close>${gained ? '受け取る' : '閉じる'}</button>`, { cls: 'login center', label: 'ログインボーナス' });
  if (gained) {
    root.querySelector('[data-close]').addEventListener('click', () => play('reward'));
  }
  return closed;
}

export const homeActions = {
  missions: openMissions,
  'login-card': () => openLoginCard(),
  guide: openGuide,
  'open-box': (el) => { app.box = el.dataset.sex; app.go('records'); },
  pet: () => {
    const lines = [piyoById(app.state.partner).line, 'ぴよぴよ……そこ、いいぴよ', 'くすぐったいぴよ！', '羽がふわふわになるぴよ', 'もっとなでるぴよ'];
    bubble = lines[Math.floor(Math.random() * lines.length)];
    play('piyo');
    progress('pet');
    app.render();
    const el = document.querySelector('.partner');
    el?.classList.add('hop');
    el?.focus({ preventScroll: true });
  },
};
export const resetBubble = () => { bubble = null; };
