// 画面の通し確認。両社のAPIは偽の応答に差し替える（実際のAPIは呼ばない）。
// 実行: node tests/e2e.mjs （playwright と Chromium が必要）
import { createRequire } from 'node:module';
import { spawn, execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = require(`${execSync('npm root -g').toString().trim()}/playwright`); }
const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });

const PORT = 5199;
const server = spawn(process.execPath, ['server.mjs'], { env: { ...process.env, PORT }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => server.stdout.once('data', r));
const base = `http://localhost:${PORT}/`;
const browser = await playwright.chromium.launch();

const PICKS = {
  male: { subject: 'one_chick', clarity: 'clear', down: 'pale', wing: 'not_visible', sex: 'male' },
  female: { subject: 'one_chick', clarity: 'clear', down: 'buff', wing: 'not_visible', sex: 'female' },
  hold: { subject: 'one_chick', clarity: 'clear', down: 'pale', wing: 'not_visible', sex: 'undeterminable' },
  reject: { subject: 'other', clarity: 'clear', down: 'not_visible', wing: 'not_visible', sex: 'undeterminable' },
};
const dist = (options, pick) => options.map((o) => [o, o === pick ? 0.92 : 0.08 / (options.length - 1)]);

const errors = [];
async function open(viewport, { reduced = false } = {}) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: shots ? 2 : 1, hasTouch: viewport.width < 600, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const api = { mode: 'male', sent: [], status: 200 };
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|fonts\.g/.test(m.text())) errors.push(m.text()); });
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  const answer = (route, make) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const body = req.postDataJSON();
    api.sent.push({ url: req.url(), headers: req.headers(), body });
    if (api.status !== 200) return route.fulfill({ status: api.status, headers: cors, json: { error: { message: '<b>denied</b>', code: 'invalid_api_key' } } });
    return route.fulfill({ headers: cors, json: make(body) });
  };
  const want = (id, options) => PICKS[api.mode][id] ?? options[0];
  await page.route('https://generativelanguage.googleapis.com/**', (r) => answer(r, (b) => ({
    answers: Object.fromEntries(Object.entries(b.questions).map(([id, q]) => {
      const o = Object.keys(q.criteria);
      return [id, { type: 'choice', choice: want(id, o), confidence: 0.92, probabilities: Object.fromEntries(dist(o, want(id, o))) }];
    })),
  })));
  await page.route('https://api.openai.com/**', (r) => answer(r, (b) => ({
    model: b.model, usage: {},
    answers: b.questions.map((q) => {
      const o = q.choices.map((c) => c.value);
      return { type: 'choice', name: q.name, choice: want(q.name, o), confidence: 0.92, probabilities: dist(o, want(q.name, o)).map(([value, probability]) => ({ value, probability })) };
    }),
  })));
  return { page, api, context };
}
const shot = async (page, name) => { if (shots) { await page.waitForTimeout(700); await page.screenshot({ path: `${shots}/${name}.png` }); } };
const state = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('hiyoko.save.v1')));
const noOverflow = async (page, name) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('#main').scrollWidth <= document.querySelector('#main').clientWidth), `横にはみ出し: ${name}`);

// ひよこ風のテスト画像をブラウザで描いて使う
async function photo(page) {
  const url = await page.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 1600; c.height = 1200;
    const g = c.getContext('2d');
    g.fillStyle = '#dfe8ec'; g.fillRect(0, 0, 1600, 1200);
    g.fillStyle = '#f4dc84'; g.beginPath(); g.ellipse(780, 720, 340, 280, 0, 0, 7); g.fill(); g.beginPath(); g.arc(1010, 420, 190, 0, 7); g.fill();
    g.fillStyle = '#222'; g.beginPath(); g.arc(1070, 390, 24, 0, 7); g.fill();
    g.fillStyle = '#e8791a'; g.beginPath(); g.moveTo(1190, 400); g.lineTo(1290, 440); g.lineTo(1185, 480); g.fill();
    return c.toDataURL('image/png');
  });
  return { name: 'chick.png', mimeType: 'image/png', buffer: Buffer.from(url.split(',')[1], 'base64') };
}
async function addPhoto(page, slot, file) {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click(`[data-act="choose"][data-slot="${slot}"]`)]);
  // スマホではカメラから戻った瞬間に画面が描き直される。それでも写真を受け取れること
  await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); dispatchEvent(new Event('hashchange')); });
  await chooser.setFiles(file);
  await page.waitForSelector('#crop');
  if (slot === 'body') await shot(page, 'crop');
  await page.click('#crop-ok');
  await page.waitForSelector(`.slot.${slot} img`);
}

/** ひととおり遊ぶ */
async function story() {
  const { page, api, context } = await open({ width: 390, height: 844 });
  await page.goto(base);

  // チュートリアル
  await page.waitForSelector('.tutorial');
  await shot(page, 'tutorial-1');
  await page.click('[data-next]');
  await page.fill('#t-name', '<i>たろ</i>');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('.say p').textContent.includes('さん'));
  assert.equal(await page.locator('.plate i:not(.bar i)').count(), 0, '名前がHTMLとして解釈されない');
  await page.click('[data-next]');
  await shot(page, 'tutorial-quiz');
  await page.click('.say [data-pick="female"]');
  assert.match(await page.textContent('.say p'), /正解/);
  await page.click('[data-next]'); await page.click('[data-next]');
  await page.click('.say [data-pick="male"]');
  assert.match(await page.textContent('.say p'), /保留/);
  await page.click('[data-next]'); await page.click('[data-next]');
  await shot(page, 'tutorial-spot');
  for (let i = 0; i < 3; i++) await page.click('[data-next]');
  // キーの登録（Gemini・保存なし）
  await page.click('[data-key]');
  await shot(page, 'key');
  await page.fill('#api-key', 'gem-test');
  await page.click('#test');
  await page.waitForSelector('.result.good');
  await page.click('.setup .btn.go');
  await page.waitForSelector('.egg-gift');
  await page.click('.tutorial [data-next]');

  // ログインボーナス
  await page.waitForSelector('.login');
  await shot(page, 'login');
  await page.click('.login [data-close]');
  let s = await state(page);
  assert.equal(s.eggs, 350); assert.equal(s.login.count, 1); assert.equal(s.tutorial, true);
  assert.equal(await page.evaluate(() => localStorage.getItem('hiyoko.keys.v1')), null, '保存しない設定ならlocalStorageに残らない');
  assert.ok(!JSON.stringify(s).includes('gem-test'), 'セーブデータにキーが混ざらない');

  // 鑑定
  const file = await photo(page);
  await page.click('[data-nav="appraise"]');
  assert.ok(await page.isDisabled('[data-act="run"]'));
  await page.click('[data-value="red"]'); await page.click('[data-value="d2"]');
  await addPhoto(page, 'body', file); await addPhoto(page, 'wing', file);
  await shot(page, 'appraise'); await noOverflow(page, 'appraise');
  await page.click('[data-act="run"]');
  await page.waitForSelector('.verdict .seal');
  assert.equal(await page.textContent('.seal'), 'オス'); assert.match(await page.textContent('.tier'), /根拠あり/);
  await shot(page, 'verdict-male');
  const g = api.sent.at(-1);
  assert.equal(g.headers['x-goog-api-key'], 'gem-test'); assert.equal(g.body.model, 'gemini-decision-2');
  assert.equal(g.body.input.filter((x) => x.type === 'image').length, 2);
  await page.click('.verdict [data-close]');

  // 品種不明 → 保留
  api.mode = 'hold';
  await page.click('[data-value="unknown"][data-field="line"]');
  await addPhoto(page, 'body', file); await page.click('[data-act="run"]');
  await page.waitForSelector('.seal'); assert.equal(await page.textContent('.seal'), '保留');
  await shot(page, 'verdict-hold');
  await page.click('.verdict [data-close]');

  // ひよこ以外は記録しない
  api.mode = 'reject';
  await addPhoto(page, 'body', file); await page.click('[data-act="run"]');
  await page.click('text=写真を選び直す');
  assert.equal((await state(page)).records.length, 2);

  // ChatGPTに切り替え、保存あり
  await page.click('[data-act="setup"]'); await page.click('[data-provider="openai"]');
  await page.fill('#api-key', 'sk-test'); await page.check('#remember'); await page.click('#key-form .btn.go');
  api.status = 401;
  await page.click('[data-act="run"]');
  await page.waitForSelector('text=APIキーが正しくない');
  assert.equal(await page.locator('.raw b').count(), 0, 'APIのエラー文がHTMLとして解釈されない');
  await page.click('dialog [data-close]');
  assert.ok(await page.isVisible('.slot.body img'), '失敗しても写真は残る');
  api.status = 200; api.mode = 'female';
  await page.click('[data-value="red"]'); await page.click('[data-act="run"]');
  await page.waitForSelector('.seal'); assert.equal(await page.textContent('.seal'), 'メス');
  assert.equal(api.sent.at(-1).headers.authorization, 'Bearer sk-test');
  assert.match(api.sent.at(-1).body.input[1].content[1].image_url, /^data:image\/jpeg;base64,/);
  await page.click('.verdict [data-close]');
  await page.waitForSelector('text=レベル2になった'); await page.click('dialog [data-close]');

  // 仕分け箱と答え合わせ
  await page.click('[data-nav="records"]');
  await page.waitForSelector('.card'); assert.equal(await page.locator('.card').count(), 3);
  await page.click('.card.female'); await page.click('[data-truth="female"]');
  await page.waitForSelector('.card .hit');
  await shot(page, 'records'); await noOverflow(page, 'records');

  // 修行（正解を選び続ける）
  await page.click('[data-nav="training"]'); await shot(page, 'training-intro'); await page.click('[data-act="train-start"]');
  for (let i = 0; i < 10; i++) {
    if (i === 0) await shot(page, 'training');
    await page.keyboard.press(['ArrowLeft', 'ArrowRight', 'ArrowDown'][i % 3]);
    if (i === 0) await shot(page, 'training-answer');
    await page.click('[data-act="train-next"]');
  }
  while (!(await page.isVisible('.big-score'))) await page.click('dialog [data-close]');

  // ガチャ
  await page.evaluate(() => { const k = 'hiyoko.save.v1'; const v = JSON.parse(localStorage.getItem(k)); v.eggs = 1500; localStorage.setItem(k, JSON.stringify(v)); });
  await page.reload();
  await page.click('[data-nav="gacha"]'); await page.click('[data-n="10"]');
  await page.waitForTimeout(2300); await shot(page, 'gacha-draw');
  assert.equal(await page.locator('.haul > div').count(), 10);
  await page.click('.draw [data-close]');
  s = await state(page); assert.ok(s.eggs >= 600 && s.eggs < 1500);
  await shot(page, 'gacha'); await noOverflow(page, 'gacha');

  // ミッションと相棒
  await page.click('[data-nav="home"]');
  for (let i = 0; i < 5; i++) await page.click('.partner');
  await page.click('.banner'); await shot(page, 'missions');
  while (await page.locator('[data-claim]').count()) await page.locator('[data-claim]').first().click();
  s = await state(page); assert.ok(s.daily.claimed.all, '全達成のごほうびまで受け取れる');
  await page.click('.missions [data-close]');
  await page.waitForTimeout(2800); await shot(page, 'home'); await noOverflow(page, 'home');
  await page.click('[data-act="guide"]'); await shot(page, 'guide'); await page.click('.guide .x');

  // 翌日: 2日目のログインボーナスとミッションの更新
  await page.clock.install({ time: new Date(Date.now() + 864e5) });
  await page.reload(); await page.waitForSelector('.login .now');
  assert.equal(await page.locator('.stamps .on').count(), 2);
  await page.click('.login [data-close]');
  s = await state(page); assert.equal(s.login.count, 2); assert.deepEqual(s.daily.claimed, {}); assert.equal(s.records.length, 3);
  await context.close();
}

/** 画面サイズごとの崩れと、設定まわり */
async function sized(name, viewport) {
  const t = await open(viewport, { reduced: true });
  await t.page.goto(base); await t.page.click('[data-skip]');
  await t.page.click('.login [data-close]');
  await t.page.waitForTimeout(100);
  for (const id of ['home', 'records', 'appraise', 'training', 'gacha']) {
    await t.page.click(`[data-nav="${id}"]`); await t.page.waitForSelector(`#nav .on[data-nav="${id}"]`); await noOverflow(t.page, `${name}-${id}`);
    if (id === 'home' || id === 'gacha') await shot(t.page, `${name}-${id}`);
  }
  if (name === 'desktop') {
    // チュートリアルの見直しでは贈り物を配らない。全消去で最初の状態に戻る
    const before = (await state(t.page)).eggs;
    await t.page.click('[data-act="setup"]'); await t.page.click('#replay'); await t.page.click('[data-skip]');
    assert.equal((await state(t.page)).eggs, before);
    await t.page.click('[data-act="setup"]'); await t.page.fill('#api-key', 'k'); await t.page.check('#remember'); await t.page.click('#key-form .btn.go');
    await t.page.click('[data-act="setup"]'); await t.page.click('#wipe'); await t.page.click('#yes');
    await t.page.waitForSelector('.tutorial');
    assert.equal(await t.page.evaluate(() => localStorage.getItem('hiyoko.keys.v1')), null);
    await t.page.clock.install({ time: new Date(new Date().setHours(21)) });
    await t.page.reload(); await t.page.click('[data-skip]'); await t.page.click('.login [data-close]');
    await t.page.clock.runFor(4000); await shot(t.page, 'night');
  }
  await t.context.close();
}

try {
  await Promise.all([
    story(),
    sized('small', { width: 320, height: 568 }),
    sized('tablet', { width: 720, height: 900 }),
    sized('desktop', { width: 1280, height: 800 }),
  ]);
  assert.deepEqual(errors, []);
  console.log('E2E OK');
} catch (e) {
  console.error(e, errors);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.kill();
}
