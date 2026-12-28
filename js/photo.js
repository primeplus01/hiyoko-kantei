// 写真の読み込みと切り抜き。描き直すので、位置情報などの付帯情報はここで消える。
import { esc, openDialog } from './ui.js';

const OUT = 1536;
const THUMB = 220;

async function decode(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('この画像は読み込めませんでした。JPEGかPNGの写真を選んでください。');
  }
}

function render(bitmap, view, size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d'), bitmap, view, size);
  return canvas;
}

/** view: { x, y } = 中心（元画像の座標）、span = 正方形の一辺（元画像の画素数） */
function paint(g, bitmap, { x, y, span }, size) {
  const k = size / span;
  g.imageSmoothingQuality = 'high';
  g.fillStyle = '#808080';
  g.fillRect(0, 0, size, size);
  g.drawImage(bitmap, size / 2 - x * k, size / 2 - y * k, bitmap.width * k, bitmap.height * k);
}

/** 写真を選んだあとの切り抜き画面。{ dataUrl, thumb } か、やめたら null を返す。 */
export async function cropPhoto(file, guide) {
  const bitmap = await decode(file);
  const { width: w, height: h } = bitmap;
  const widest = Math.max(w, h);
  const closest = Math.max(64, Math.min(w, h) / 8);
  const view = { x: w / 2, y: h / 2, span: Math.min(w, h) };

  const { root, closed, close } = openDialog(`
    <h2>1羽を大きく写す</h2>
    <p class="lead">${esc(guide)}</p>
    <canvas id="crop" width="640" height="640" tabindex="0" role="img" aria-label="切り抜く範囲。ドラッグか矢印キーで動かせます"></canvas>
    <label class="zoom" for="crop-zoom">拡大<input id="crop-zoom" type="range" min="0" max="100"></label>
    <div class="row"><button class="btn ghost" data-close>やめる</button><button class="btn go" id="crop-ok">これで決定</button></div>`, { cls: 'crop' });

  const canvas = root.querySelector('#crop');
  const zoom = root.querySelector('#crop-zoom');
  const g = canvas.getContext('2d');
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const draw = () => {
    view.x = clamp(view.x, 0, w);
    view.y = clamp(view.y, 0, h);
    paint(g, bitmap, view, canvas.width);
  };
  const ratio = Math.log(widest / closest);
  const syncZoom = () => { zoom.value = (Math.log(widest / view.span) / ratio) * 100; };
  const setSpan = (span) => { view.span = clamp(span, closest, widest); syncZoom(); draw(); };
  zoom.addEventListener('input', () => { view.span = widest / Math.exp((zoom.value / 100) * ratio); draw(); });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); setSpan(view.span * Math.exp(e.deltaY / 600)); }, { passive: false });
  canvas.addEventListener('keydown', (e) => {
    const step = view.span / 20;
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!move) return;
    e.preventDefault();
    view.x += move[0]; view.y += move[1];
    draw();
  });

  const fingers = new Map();
  const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
  canvas.addEventListener('pointermove', (e) => {
    const last = fingers.get(e.pointerId);
    if (!last) return;
    const before = fingers.size === 2 ? gap() : 0;
    const k = view.span / canvas.clientWidth / fingers.size;
    view.x -= (e.clientX - last.x) * k;
    view.y -= (e.clientY - last.y) * k;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (before) setSpan(view.span * (before / Math.max(1, gap())));
    else draw();
  });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, (e) => fingers.delete(e.pointerId));

  root.querySelector('#crop-ok').addEventListener('click', () => {
    const size = Math.round(Math.min(OUT, Math.max(512, view.span)));
    close({
      dataUrl: render(bitmap, view, size).toDataURL('image/jpeg', 0.92),
      thumb: render(bitmap, view, THUMB).toDataURL('image/jpeg', 0.72),
    });
  });

  syncZoom();
  draw();
  const result = await closed;
  bitmap.close();
  return result;
}
