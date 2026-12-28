import { openDialog } from '../ui.js';
import { icon, sideChick, wing } from '../art.js';

const pair = (male, female) => `<div class="pair"><figure>${male}<figcaption class="m">オス</figcaption></figure><figure>${female}<figcaption class="f">メス</figcaption></figure></div>`;

export const CUE_CARDS = [
  { id: 'red', title: 'うぶ毛の色', who: 'ボリスブラウンなど、茶色い卵の鶏', art: () => pair(sideChick('pale'), sideChick('buff')), text: 'オスは白っぽい黄色、メスは茶色。' },
  { id: 'feather', title: 'つばさの羽の長さ', who: 'ジュリアなど、羽毛鑑別できる鶏', art: () => pair(wing('even'), wing('longer')), text: 'オスは羽の長さがそろい、メスは長い羽と短い羽が交互に並ぶ。ふ化から2日ほどまで。' },
  { id: 'black', title: '頭の白い点', who: 'ブラックセックスリンク', art: () => pair(sideChick('black_spot'), sideChick('black_plain')), text: 'オスは頭のてっぺんに白い点がある。' },
  { id: 'auto', title: '背中のしま模様', who: 'クリームレグバーなど', art: () => pair(sideChick('stripe_soft'), sideChick('stripe_sharp')), text: 'オスは全体に淡くしまがぼんやり、メスは濃くくっきり。' },
];

export function openGuide() {
  openDialog(`<button class="x" data-close aria-label="閉じる">${icon('close')}</button><h2>ひよこの見分け方</h2>
    <p class="lead">写真で分かるのは、オスとメスで見た目が変わるように生まれる鶏だけ。下の4つがその決め手です。イラストは特徴を強調しています。</p>
    ${CUE_CARDS.map((c) => `<article class="cue"><h3>${c.title}</h3><p class="who">${c.who}</p>${c.art()}<p>${c.text}</p></article>`).join('')}
    <article class="cue note"><h3>それ以外の品種は？</h3><p>ふ化直後の見た目では、ほとんど差がありません。体の大きさ、性格、脚の太さでは見分けられないので、アプリは「参考」か「保留」と答えます。</p>
    <p>プロの肛門鑑別は、訓練なしにまねするとひよこを傷つけます。絶対に試さないでください。</p></article>
    <article class="cue note"><h3>きれいに撮るコツ</h3><p>窓ぎわの自然光で、白い布の上に。保温ランプの赤い光は、白いひよこを茶色に見せます。ひよこは冷えやすいので、撮影は手早く。</p></article>
    <button class="btn go" data-close>わかった</button>`, { cls: 'guide', label: 'ひよこの見分け方' });
}
