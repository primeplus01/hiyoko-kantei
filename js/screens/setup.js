import { app, connection, save } from '../app.js';
import { icon } from '../art.js';
import { PROVIDERS, testConnection } from '../providers.js';
import { clearState, freshState, keyIsRemembered, loadKeys, saveKey } from '../store.js';
import { confirmDialog, esc, openDialog, toast } from '../ui.js';
import { play, setSound } from '../sound.js';

export const NAME_MAX = 10;

/** 設定。firstTime のときはチュートリアル中なので、キーの欄だけを見せる。 */
export function openSetup({ firstTime = false } = {}) {
  const { settings } = app.state;
  let provider = settings.provider;
  const { root, close, closed } = openDialog('', { cls: 'setup', label: '設定' });
  const sheet = root.querySelector('.sheet');
  const $ = (id) => sheet.querySelector(`#${id}`);

  const draw = () => {
    const p = PROVIDERS[provider];
    sheet.innerHTML = `<button class="x" data-close aria-label="閉じる">${icon('close')}</button>
      <h2>${firstTime ? 'APIキーの登録' : '設定'}</h2>
      <form id="key-form" autocomplete="off">
        <fieldset><legend>鑑定に使うAI</legend><div class="chips" role="radiogroup" aria-label="鑑定に使うAI">${Object.entries(PROVIDERS).map(([id, x]) => `<button type="button" role="radio" aria-checked="${id === provider}" data-provider="${id}">${x.label}<small>${x.maker}</small></button>`).join('')}</div></fieldset>
        <label for="api-key">${p.label}のAPIキー</label>
        <div class="field"><input id="api-key" type="password" spellcheck="false" autocapitalize="off" autocomplete="off" value="${esc(loadKeys()[provider] ?? '')}" placeholder="ここに貼り付け"><button type="button" id="peek" aria-pressed="false">表示</button></div>
        <p class="hint">${p.keyHint}。<a href="${p.keyUrl}" target="_blank" rel="noopener noreferrer">キーの発行ページを開く</a></p>
        <label class="check"><input type="checkbox" id="remember" ${keyIsRemembered(provider) ? 'checked' : ''}>この端末にキーを保存する</label>
        <p class="hint">保存しない場合は、タブを閉じると消えます。共用の端末では保存しないでください。キーは${p.maker}のAPIにだけ送られます。利用料はキーの持ち主にかかるので、利用上限の設定をおすすめします。</p>
        <details><summary>モデル名を変える</summary><label for="model">モデル名</label><input id="model" type="text" spellcheck="false" autocapitalize="off" value="${esc(settings.models[provider] ?? '')}" placeholder="${p.model}"><p class="hint">空欄なら ${p.model} を使います。Decisions API対応モデルだけが使えます。</p></details>
        <p id="result" class="result" role="status"></p>
        <div class="row"><button type="button" class="btn ghost" id="test">接続テスト</button><button class="btn go">保存する</button></div>
      </form>
      ${firstTime ? '' : `<form id="name-form"><label for="player">なまえ</label><div class="field"><input id="player" type="text" maxlength="${NAME_MAX}" value="${esc(app.state.name)}"><button>変更</button></div></form>
      <label class="check"><input type="checkbox" id="sound" ${settings.sound ? 'checked' : ''}>効果音を鳴らす</label>
      <div class="links"><button class="link" id="replay">チュートリアルをもう一度見る</button><button class="link del" id="forget">${p.label}のAPIキーを消す</button><button class="link del" id="wipe">すべてのデータを消す</button></div>`}`;
  };
  draw();

  const store = () => {
    const key = $('api-key').value.trim();
    const model = $('model').value.trim();
    settings.provider = provider;
    if (model) settings.models[provider] = model;
    else delete settings.models[provider];
    saveKey(provider, key, $('remember').checked);
    save();
    app.render();
    return key;
  };

  root.addEventListener('submit', (e) => {
    e.preventDefault();
    if (e.target.id === 'name-form') {
      app.state.name = $('player').value.trim() || app.state.name;
      save(); app.render(); toast('なまえを変更しました');
      return;
    }
    const key = store();
    toast(key ? '保存しました' : 'キーは未登録です');
    close(Boolean(key));
  });

  root.addEventListener('change', (e) => {
    if (e.target.id !== 'sound') return;
    settings.sound = e.target.checked;
    setSound(settings.sound);
    save();
    play('piyo');
  });

  root.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.provider) {
      provider = b.dataset.provider;
      draw();
      sheet.querySelector('[aria-checked="true"]').focus();
    } else if (b.id === 'peek') {
      const show = $('api-key').type === 'password';
      $('api-key').type = show ? 'text' : 'password';
      b.textContent = show ? '隠す' : '表示';
      b.setAttribute('aria-pressed', show);
    } else if (b.id === 'test') {
      const out = $('result');
      const asked = provider;
      b.disabled = true;
      out.className = 'result';
      out.textContent = '確認しています……';
      let text = '接続できました。鑑定に使えます。';
      let good = true;
      try {
        await testConnection(provider, { key: $('api-key').value, model: $('model').value.trim() || PROVIDERS[provider].model });
      } catch (err) {
        good = false;
        text = err.message + (err.detail ? `（${err.detail}）` : '');
      }
      if (!out.isConnected || asked !== provider) return;
      out.className = `result ${good ? 'good' : 'bad'}`;
      out.textContent = text;
      b.disabled = false;
      play(good ? 'ok' : 'ng');
    } else if (b.id === 'forget') {
      if (await confirmDialog('APIキーを消しますか？', 'この端末から消えます。発行元のキーは無効になりません。', '消す')) {
        saveKey(provider, '', false); draw(); app.render(); toast('APIキーを消しました');
      }
    } else if (b.id === 'wipe') {
      if (await confirmDialog('すべてのデータを消しますか？', '鑑定の記録、たまご、相棒、APIキーが消えます。元に戻せません。', 'すべて消す')) {
        for (const id of Object.keys(PROVIDERS)) saveKey(id, '', false);
        clearState();
        app.state = freshState();
        location.hash = 'home';
        location.reload();
      }
    } else if (b.id === 'replay') {
      close();
      app.startTutorial({ replay: true });
    }
  });
  return closed;
}

export const hasKey = () => Boolean(connection().key);
