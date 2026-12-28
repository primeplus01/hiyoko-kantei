import { app, reward, save } from '../app.js';
import { egg, sideChick, teacher, wing } from '../art.js';
import { esc } from '../ui.js';
import { play } from '../sound.js';
import { NAME_MAX, hasKey, openSetup } from './setup.js';

const GIFT = 300;

const steps = (name) => [
  { say: 'ようこそ、ひよこ孵化場へ。わたしは鑑定歴50年のコッコ先生。きょうから仕分けを手伝ってくれるのは、あなたね？' },
  { say: 'まずは名札を作りましょう。なんて呼べばいい？', form: true },
  { say: `よろしくね、${name}さん。ひよこのオスとメスは、じつは見た目がそっくり。でも品種によっては、生まれた日に「決め手」が出るの。` },
  { say: 'たとえば、茶色い卵を産む鶏のひよこ。オスは白っぽくて、メスは茶色。では問題。この子はどっち？', art: () => sideChick('buff'), quiz: 'female', right: '正解！ 茶色いからメスね。', wrong: 'おしい。茶色い子はメスなの。白っぽい子がオスよ。' },
  { say: 'つばさで分かる品種もあるわ。長い羽と短い羽が交互ならメス。長さがそろっていればオス。生まれて2日くらいまでの技よ。', art: () => `${wing('longer')}` },
  { say: 'では、品種が分からない黄色い子は？', art: () => sideChick('plain'), quiz: 'hold', right: 'そのとおり！ 根拠がないなら「保留」。それが本物の鑑定人よ。', wrong: 'じつは、これは「保留」が正解。見た目だけでは誰にも決められないの。' },
  { say: 'AIも同じ。このアプリは決め手が写っていれば「根拠あり」、なければ正直に「参考」や「保留」と答えるわ。写真だけで全部のひよこを当てることはできないの。' },
  { say: '真ん中の「鑑定」で写真を見せてね。品種とつばさの写真があるほど、当たりやすくなるわ。', spot: '[data-nav="appraise"]' },
  { say: '「修行」は見分け方の練習。APIキーがなくても遊べるの。', spot: '[data-nav="training"]' },
  { say: 'ログインやミッションで集めたたまごは、「ガチャ」で新しい相棒と交換よ。', spot: '[data-nav="gacha"]' },
  { say: '鑑定には、GeminiかChatGPTのAPIキーが必要なの。いま登録する？', key: true },
  { say: `これは就職祝い。たまご${GIFT}個よ。さあ、ひよこたちが待っているわ！`, gift: true },
];

/** チュートリアル。終わったら解決する。replay のときは贈り物なし。 */
export function runTutorial({ replay = false } = {}) {
  return new Promise((done) => {
    app.go('home');
    let at = 0;
    let picked = null;
    const root = document.createElement('dialog');
    root.className = 'tutorial';
    root.setAttribute('aria-label', 'チュートリアル');
    document.body.append(root);

    const finish = async () => {
      window.removeEventListener('resize', aim);
      root.close();
      root.remove();
      const first = !app.state.tutorial;
      app.state.tutorial = true;
      app.state.name ||= 'ななし';
      save();
      if (first) { play('reward'); await reward({ eggs: GIFT }); }
      app.render();
      done();
    };

    function aim() {
      const hole = root.querySelector('.hole');
      const { spot } = steps('')[at];
      const target = spot && document.querySelector(spot);
      hole.hidden = !target;
      root.classList.toggle('spot', Boolean(target));
      if (!target) return;
      const r = target.getBoundingClientRect();
      Object.assign(hole.style, { left: `${r.left - 6}px`, top: `${r.top - 6}px`, width: `${r.width + 12}px`, height: `${r.height + 12}px` });
    }

    function draw() {
      const s = steps(app.state.name || 'あなた')[at];
      const line = picked ? (picked === s.quiz ? s.right : s.wrong) : s.say;
      const gift = s.gift && app.state.tutorial ? 'おさらいはおしまい。さあ、ひよこたちが待っているわ！' : null;
      root.innerHTML = `<div class="hole"></div><button class="skip" data-skip>スキップ</button>
        <div class="talk">${s.art ? `<div class="board">${s.art()}</div>` : ''}${s.gift && !gift ? `<div class="board egg-gift">${egg('giant')}<b>×${GIFT}</b></div>` : ''}
          <div class="teacher">${teacher()}</div>
          <div class="say"><b class="who">コッコ先生</b><p aria-live="polite">${esc(gift ?? line)}</p>
          ${s.form ? `<form><label for="t-name">なまえ（${NAME_MAX}文字まで）</label><div class="field"><input id="t-name" type="text" maxlength="${NAME_MAX}" value="${esc(app.state.name)}" placeholder="ななし" autocomplete="off"><button class="btn go small">決定</button></div></form>`
            : s.quiz && !picked ? `<div class="sorters"><button class="male" data-pick="male">オス</button><button class="hold" data-pick="hold">保留</button><button class="female" data-pick="female">メス</button></div>`
            : s.key && !hasKey() ? '<div class="row"><button class="btn ghost" data-next>あとで</button><button class="btn go" data-key>登録する</button></div>'
            : `<button class="btn go" data-next autofocus>${s.gift ? 'はじめる' : 'つぎへ'}</button>`}</div></div>`;
      aim();
      root.querySelector('#t-name, [data-next]:only-of-type')?.focus({ preventScroll: true });
    }

    const next = () => {
      picked = null;
      at += 1;
      if (at >= steps('').length) return finish();
      draw();
    };
    root.addEventListener('cancel', (e) => e.preventDefault());
    root.addEventListener('submit', (e) => {
      e.preventDefault();
      app.state.name = root.querySelector('#t-name').value.trim() || 'ななし';
      save();
      app.render();
      play('piyo');
      next();
    });
    root.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b || b.form) return;
      if ('skip' in b.dataset) return finish();
      if (b.dataset.pick) { picked = b.dataset.pick; play(picked === steps('')[at].quiz ? 'ok' : 'ng'); return draw(); }
      if ('key' in b.dataset) { await openSetup({ firstTime: true }); if (hasKey()) next(); return; }
      if ('next' in b.dataset) { play('tap'); next(); }
    });
    window.addEventListener('resize', aim);
    root.showModal();
    draw();
  });
}
