import { app, connection, progress, reward, save } from '../app.js';
import { chick, egg, icon, piyoById } from '../art.js';
import { AGES, CUES, LINES, QUESTIONS, TIERS, buildContext, judge } from '../judge.js';
import { decide, PROVIDERS, ApiError } from '../providers.js';
import { cropPhoto } from '../photo.js';
import { esc, openDialog, pct, toast } from '../ui.js';
import { play } from '../sound.js';
import { openSetup } from './setup.js';

const SLOTS = [
  { id: 'body', name: '全身', must: true, icon: 'camera', guide: 'ひよこの全身が入るように合わせてください。', label: 'Photo: whole body of the chick' },
  { id: 'wing', name: 'つばさ', icon: 'wing', guide: 'そっと広げたつばさの、羽先がはっきり見えるように合わせてください。', label: 'Photo: the same chick, close-up of a spread wing' },
  { id: 'head', name: '頭と背中', icon: 'head', guide: '上から見た頭と背中が大きく入るように合わせてください。', label: 'Photo: the same chick, top of the head and back seen from above' },
];
const fresh = () => ({ photos: {}, line: draft?.line ?? 'unknown', age: draft?.age ?? 'unknown' });
let draft = null;
draft = fresh();

/** 選んだ品種タイプの決め手が写る写真欄 */
const KEY_SLOT = { red: 'body', feather: 'wing', black: 'head', auto: 'head' };

const chips = (name, table, now) => `<div class="chips" role="radiogroup" aria-label="${name === 'line' ? '品種タイプ' : 'ふ化からの日数'}">${Object.entries(table)
  .map(([id, v]) => `<button role="radio" aria-checked="${id === now}" data-act="pick" data-field="${name}" data-value="${id}">${v.label}</button>`).join('')}</div>`;

export function appraise() {
  const { photos, line, age } = draft;
  const { provider, key } = connection();
  const expired = CUES[line] && CUES[line].cap[age] === 0;
  return `<section class="page appraise">
    <h1>ひよこ鑑定台</h1>
    <div class="slots">${SLOTS.map((s) => {
      const photo = photos[s.id];
      const star = KEY_SLOT[line] === s.id;
      return `<div class="slot ${s.id} ${star ? 'star' : ''}">
        <button class="pick" data-act="choose" data-slot="${s.id}" aria-label="${s.name}の写真を${photo ? '選び直す' : '選ぶ'}">${photo ? `<img src="${photo.thumb}" alt="">` : icon(s.icon)}<span>${s.name}${s.must ? '（必須）' : ''}</span></button>
        ${star ? '<em>決め手</em>' : ''}
        ${photo ? `<button class="x" data-act="drop-photo" data-slot="${s.id}" aria-label="${s.name}の写真を外す">${icon('close')}</button>` : ''}</div>`;
    }).join('')}</div>
    <h2>品種タイプ</h2>${chips('line', LINES, line)}
    <p class="hint">${LINES[line].note} <button class="link" data-act="guide">見分け方を見る</button></p>
    <h2>ふ化からの日数</h2>${chips('age', AGES, age)}
    ${expired ? '<p class="hint warn">この日数では、この品種の決め手はもう使えません。「参考」か「保留」になります。</p>' : ''}
    ${key ? '' : `<button class="keyless" data-act="setup"><b>先にAPIキーを設定してください</b><span>GeminiかChatGPTのキーが必要です</span></button>`}
    <button class="btn go big" data-act="run" ${photos.body ? '' : 'disabled'}>${icon('scope')}鑑定する</button>
    <p class="fine">写真は${PROVIDERS[provider].maker}のAPIへ直接送られます。AIの判定は間違うことがあります。引き取りや出荷など、大事な判断には使わないでください。</p>
  </section>`;
}

const SEX = { male: 'オス', female: 'メス', hold: '保留' };
const stars = (tier) => `<span class="stars" aria-hidden="true">${[1, 2, 3].map((i) => icon('star', i <= tier ? 'on' : '')).join('')}</span>`;

export function verdictBody(v) {
  const bars = [['male', 'オス', v.probs.male], ['female', 'メス', v.probs.female], ['hold', '決められない', v.probs.unsure]];
  return `<p class="tier t${v.tier}">${stars(v.tier)}<b>${TIERS[v.tier].label}</b></p>
    <p class="lead">${TIERS[v.tier].note}</p>
    <dl class="facts"><div><dt>理由</dt><dd>${v.why}</dd></div>
    ${v.confidence == null ? '' : `<div><dt>AIの確信度</dt><dd>${pct(v.confidence)}（${v.basis}）<small>正答率ではありません</small></dd></div>`}
    ${v.tip ? `<div><dt>次の一手</dt><dd>${v.tip}</dd></div>` : ''}</dl>
    <details><summary>AIの総合回答の内訳</summary><div class="split">${bars.map(([c, l, p]) => `<div class="${c}"><span>${l}</span><div class="bar"><i style="width:${p * 100}%"></i></div><b>${pct(p)}</b></div>`).join('')}</div></details>`;
}

function showError(e) {
  const known = e instanceof ApiError;
  const { root, close } = openDialog(`<h2>鑑定できませんでした</h2>
    <p class="lead">${esc(known ? e.message : '予期しないエラーが起きました。')}</p>
    ${(known ? e.detail : e.message) ? `<details><summary>くわしい内容</summary><p class="raw">${esc(known ? e.detail : e.message)}</p></details>` : ''}
    <div class="row"><button class="btn ghost" data-close>閉じる</button>${['key', 'model', 'quota'].includes(e.kind) ? '<button class="btn go" id="fix">設定を開く</button>' : ''}</div>`);
  root.querySelector('#fix')?.addEventListener('click', () => { close(); openSetup(); });
}

let running = false;
async function run() {
  if (running || !draft.photos.body) return;
  const conn = connection();
  if (!conn.key) return openSetup();
  running = true;
  const { photos, line, age } = draft;
  const shots = SLOTS.filter((s) => photos[s.id]);
  play('tap');
  const wait = openDialog(`<div class="belt"><div class="lamp"></div><img src="${photos.body.thumb}" alt=""><div class="rollers"></div></div>
    <h2>鑑定中……</h2><p class="lead" aria-live="polite">${PROVIDERS[conn.provider].label}が羽の特徴を調べています</p>`, { cls: 'waiting center', dismissable: false, label: '鑑定中' });
  let verdict;
  try {
    const answers = await decide(conn.provider, {
      ...conn,
      context: buildContext({ line, age }),
      images: shots.map((s) => ({ label: s.label, dataUrl: photos[s.id].dataUrl })),
      questions: QUESTIONS,
    });
    verdict = judge(answers, { line, age });
  } catch (e) {
    wait.close();
    play('ng');
    showError(e);
    return;
  } finally {
    running = false;
  }
  wait.close();

  if (verdict.kind === 'reject') {
    play('ng');
    openDialog(`<h2>ひよこ1羽の写真をください</h2><p class="lead">${verdict.why}${verdict.tip}</p><button class="btn go" data-close>写真を選び直す</button>`);
    return;
  }

  const { kind: _, ...kept } = verdict;
  app.state.records.unshift({
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    at: Date.now(), thumb: photos.body.thumb, line, age, provider: conn.provider, model: conn.model, truth: null, ...kept,
  });
  draft = fresh();
  save();
  await showVerdict(verdict, photos.body.thumb);
  progress('appraise');
  await reward({ exp: 40, eggs: 20 });
  app.render();
}

async function showVerdict(v, thumb) {
  play('stamp');
  const { root, closed, close } = openDialog(`<div class="photo ${v.sex}"><img src="${thumb}" alt="鑑定したひよこ"><span class="seal">${SEX[v.sex]}</span></div>
    ${verdictBody(v)}<p class="gain">${egg()}+20<small>経験値 +40</small></p>
    <div class="row"><button class="btn ghost" id="to-box">仕分け箱へ</button><button class="btn go" data-close>次のひよこ</button></div>`, { cls: `verdict ${v.sex}`, label: '鑑定結果' });
  root.querySelector('#to-box').addEventListener('click', () => { app.box = v.sex; close(); app.go('records'); });
  await closed;
}

let slot = null; // 写真を選んでいる最中の欄
export const appraiseActions = {
  run,
  choose: (el) => {
    slot = SLOTS.find((s) => s.id === el.dataset.slot);
    document.getElementById('picker').click();
  },
  pick: (el) => {
    const { field, value } = el.dataset;
    draft[field] = value;
    app.render();
    document.querySelector(`[data-field="${field}"][data-value="${value}"]`)?.focus({ preventScroll: true });
  },
  'drop-photo': (el) => { delete draft.photos[el.dataset.slot]; app.render(); },
};

export async function onPhotoChosen(input) {
  const file = input.files[0];
  const target = slot;
  if (!file || !target) return;
  try {
    const photo = await cropPhoto(file, target.guide);
    if (photo) draft.photos[target.id] = photo;
    app.render();
  } catch (e) {
    toast(esc(e.message));
  } finally {
    input.value = ''; // 同じ写真をもう一度選べるようにする
  }
}
