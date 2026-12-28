import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/rules.js';
import { freshState } from '../js/store.js';

const pool = ['SSR', 'SR', 'R', 'N'].map((rarity) => ({ id: rarity.toLowerCase(), rarity }));

test('日付は端末の地域の日付になる', () => {
  assert.equal(R.dayKey(new Date(2026, 0, 5, 0, 1)), '2026-01-05');
  assert.equal(R.dayKey(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
});

test('ログインボーナスは1日1回、7日で一周する', () => {
  const s = freshState();
  const got = [];
  for (let d = 1; d <= 8; d++) {
    const day = `2026-01-0${d}`;
    got.push(R.claimLogin(s, day).eggs);
    assert.equal(R.claimLogin(s, day), null);
  }
  assert.deepEqual(got, [...R.LOGIN_REWARDS, R.LOGIN_REWARDS[0]]);
  assert.equal(R.claimLogin(s, '2026-01-01'), null, '時計を戻しても受け取れない');
});

test('ミッションは達成後に1回だけ受け取れ、翌日に戻る', () => {
  const s = freshState();
  assert.equal(R.track(s, 'appraise', 'a')[0].id, 'appraise1');
  assert.equal(R.claimMission(s, 'appraise3'), 0);
  assert.equal(R.claimMission(s, 'appraise1'), 30);
  assert.equal(R.claimMission(s, 'appraise1'), 0);
  assert.equal(R.claimMission(s, 'all'), 0);
  R.track(s, 'appraise', 'a'); R.track(s, 'appraise', 'a'); R.track(s, 'login', 'a'); R.track(s, 'train', 'a');
  for (let i = 0; i < 9; i++) R.track(s, 'pet', 'a');
  assert.equal(s.daily.progress.pet, 5);
  assert.equal(R.claimable(s), 5);
  assert.equal(R.claimMission(s, 'all'), 100);
  R.rollDaily(s, 'b');
  assert.equal(R.claimable(s), 0);
});

test('経験値でレベルが上がり、たまごがもらえる', () => {
  const s = freshState();
  assert.equal(R.addExp(s, 99), 0);
  assert.equal(R.addExp(s, 1), 1);
  assert.equal(R.levelOf(s.exp).level, 2);
  assert.equal(s.eggs, R.LEVEL_UP_EGGS);
});

test('ガチャ: 不足なら引けず、40回以内に必ずSSRが出る', () => {
  const s = freshState();
  s.eggs = 99;
  assert.equal(R.pull(s, 1, pool), null);
  assert.equal(s.eggs, 99);
  s.eggs = 900 * 4;
  const all = [0, 1, 2, 3].flatMap(() => R.pull(s, 10, pool, () => 0.9999));
  assert.equal(all.findIndex((x) => x.rarity === 'SSR'), 39);
  assert.equal(all.length, 40);
  assert.equal(s.owned.n, 39);
});

test('ガチャ: 表示どおりの確率で出る', () => {
  const s = freshState();
  let seed = 7;
  const rng = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const count = { SSR: 0, SR: 0, R: 0, N: 0 };
  for (let i = 0; i < 40000; i++) { s.eggs = 100; s.dry = 0; count[R.pull(s, 1, pool, rng)[0].rarity]++; }
  for (const [r, w] of Object.entries(R.RATES)) assert.ok(Math.abs(count[r] / 400 - w) < 1, `${r}: ${count[r] / 400}%`);
});
