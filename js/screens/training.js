import { app, progress, reward, save, today } from '../app.js';
import { chick, egg, piyoById, sideChick, wing } from '../art.js';
import { rollDaily } from '../rules.js';
import { play } from '../sound.js';
import { openGuide } from './guide.js';

const ROUNDS = 10;
const PAID_PLAYS = 3;
const EGGS_EACH = 3;

const DECK = [
  { who: '茶色い卵の鶏', art: () => sideChick('pale'), sex: 'male', why: '茶色い卵の鶏は、白っぽければオス。' },
  { who: '茶色い卵の鶏', art: () => sideChick('buff'), sex: 'female', why: '茶色い卵の鶏は、茶色ければメス。' },
  { who: '羽毛鑑別の鶏（1日目）', art: () => wing('even'), sex: 'male', why: '羽の長さがそろっていればオス。' },
  { who: '羽毛鑑別の鶏（1日目）', art: () => wing('longer'), sex: 'female', why: '長い羽と短い羽が交互ならメス。' },
  { who: '黒い交配種', art: () => sideChick('black_spot'), sex: 'male', why: '頭に白い点があればオス。' },
  { who: '黒い交配種', art: () => sideChick('black_plain'), sex: 'female', why: '頭が真っ黒ならメス。' },
  { who: 'クリームレグバー', art: () => sideChick('stripe_soft'), sex: 'male', why: 'しまがぼんやり淡ければオス。' },
  { who: 'クリームレグバー', art: () => sideChick('stripe_sharp'), sex: 'female', why: 'しまがくっきり濃ければメス。' },
  { who: '品種が分からない', art: () => sideChick('plain'), sex: 'hold', why: '品種が不明の黄色いひよこは、見た目では決められない。' },
  { who: '羽毛鑑別の鶏（5日目）', art: () => wing('even'), sex: 'hold', why: '羽の長さで分かるのは2日ほどまで。5日目では決められない。' },
];
const SEX = { male: 'オス', female: 'メス', hold: '保留' };
const shuffle = (a) => {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

let game = null; // { cards, at, score, combo, best, answer }
export const leaveTraining = () => { game = null; };

export function training() {
  if (!game) return intro();
  if (game.at >= ROUNDS) return result();
  const card = game.cards[game.at];
  const { answer } = game;
  return `<section class="page training play">
    <div class="score"><span>${game.at + 1}/${ROUNDS}羽目</span><span>正解 <b>${game.score}</b></span><span>${game.combo > 1 ? `${game.combo}連続！` : ''}</span></div>
    <div class="conveyor ${answer ? `to-${answer.pick}` : 'enter'}"><div class="ticket"><span>品種</span><b>${card.who}</b></div><div class="subject">${card.art()}</div><div class="rollers"></div></div>
    <p class="verdict-line ${answer ? (answer.ok ? 'good' : 'bad') : ''}" role="status">${answer ? `<b>${answer.ok ? '正解！' : `残念、${SEX[card.sex]}`}</b>${card.why}` : 'どの箱に入れる？'}</p>
    ${answer
      ? `<button class="btn go big" data-act="train-next">${game.at + 1 < ROUNDS ? '次のひよこ' : '結果を見る'}</button>`
      : `<div class="sorters">${Object.entries(SEX).map(([id, label]) => `<button class="${id}" data-act="sort" data-pick="${id}">${label}</button>`).join('')}</div>`}
  </section>`;
}

function intro() {
  rollDaily(app.state, today());
  const left = Math.max(0, PAID_PLAYS - app.state.daily.trained);
  return `<section class="page training intro"><h1>仕分け修行</h1>
    <p class="lead">流れてくる10羽を、オス・メス・保留の箱へ。根拠がないひよこを「保留」にできるかが、腕の見せどころです。</p>
    <div class="show">${sideChick('pale')}${wing('longer')}${sideChick('black_spot')}${sideChick('stripe_sharp')}</div>
    <p class="hint">1問正解ごとに${egg()}${EGGS_EACH}。${left ? `今日はあと${left}回もらえます。` : '今日の分は受け取り済みです。練習は何度でもできます。'}APIキーは使いません。</p>
    <button class="btn go big" data-act="train-start">修行をはじめる</button>
    <button class="link" data-act="guide">先に見分け方を確認する</button></section>`;
}

function result() {
  const { score, paid } = game;
  const word = score === ROUNDS ? '満点！ 名人級ぴよ' : score >= 7 ? 'いい目をしてるぴよ' : 'もう一度、見分け方を見てみるぴよ';
  return `<section class="page training intro"><h1>修行おわり</h1><div class="party">${chick(piyoById(app.state.partner))}</div>
    <p class="big-score"><b>${score}</b>/${ROUNDS}羽 正解</p><p class="lead">${word}。いちばん長い連続正解は${game.best}羽でした。</p>
    <p class="gain">${egg()}+${paid.eggs}<small>経験値 +${paid.exp}</small></p>
    <button class="btn go big" data-act="train-start">もう一度</button>
    <button class="link" data-act="guide">見分け方を見る</button></section>`;
}

function answer(pick) {
  if (!game || game.answer || game.at >= ROUNDS) return;
  const ok = game.cards[game.at].sex === pick;
  game.answer = { pick, ok };
  if (ok) { game.score += 1; game.combo += 1; game.best = Math.max(game.best, game.combo); } else game.combo = 0;
  play(ok ? 'ok' : 'ng');
  app.render();
  document.querySelector('[data-act="train-next"]')?.focus({ preventScroll: true });
}

async function next() {
  if (!game?.answer) return;
  game.at += 1;
  game.answer = null;
  if (game.at < ROUNDS) return app.render();
  rollDaily(app.state, today());
  const pays = app.state.daily.trained < PAID_PLAYS;
  app.state.daily.trained += 1;
  const paid = { eggs: pays ? game.score * EGGS_EACH : 0, exp: pays ? game.score * 2 : 0 };
  game.paid = paid;
  save();
  play('reward');
  progress('train');
  await reward(paid);
}

export const trainingActions = {
  'train-start': () => { game = { cards: shuffle(DECK), at: 0, score: 0, combo: 0, best: 0, answer: null }; play('piyo'); app.render(); },
  'train-next': next,
  sort: (el) => answer(el.dataset.pick),
  guide: openGuide,
};

/** 左 = オス、下 = 保留、右 = メス */
export function trainingKey(e) {
  if (app.screen !== 'training' || !game || document.querySelector('dialog[open]')) return;
  const pick = { ArrowLeft: 'male', ArrowRight: 'female', ArrowDown: 'hold' }[e.key];
  if (pick) { e.preventDefault(); answer(pick); }
}
