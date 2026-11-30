// Main-thread side of the skewed crop: cropSource for a crop with skew, resampled once in js/skew/worker.js.
import { isSkewed } from './geometry.js';
import { cropSource, skewInput, skewPlan } from '../renderer.js';

// One job at a time. A newer `replaceable` job (a preview) drops waiting previews of another crop (AbortError), so
// dragging a slider builds no backlog. Full-size, export and batch jobs are never dropped.
let worker = null, running = null;
const queue = [];
function pump() {
  if (running || !queue.length) return;
  if (!worker) {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      const job = running; running = null;
      if (data.error) job?.reject(new Error(data.error)); else if (job) job.resolve(data.bitmap);
      pump();
    };
    worker.onerror = event => {
      const error = new Error(event.message || 'Skew worker failed'), jobs = [running, ...queue.splice(0)];
      running = null; worker.terminate(); worker = null;
      for (const job of jobs) job?.reject(error);
    };
  }
  running = queue.shift();
  Promise.resolve(running.prepare()).then(message => worker.postMessage(message, [message.bitmap]))
    .catch(error => { const job = running; running = null; job?.reject(error); pump(); });
}

/** The cropped photo: a canvas right away, or (with skew) a promise of an ImageBitmap that the caller owns.
 *  `preview`: a key naming this preview's crop; waiting previews with another key are dropped. */
export function renderCrop(image, crop, maxEdge = Infinity, patches = null, { preview = null } = {}) {
  if (!isSkewed(crop)) return cropSource(image, crop, maxEdge, patches);
  return new Promise((resolve, reject) => {
    if (preview !== null) for (let i = queue.length - 1; i >= 0; i--) if (queue[i].preview !== null && queue[i].preview !== preview) queue.splice(i, 1)[0].reject(new DOMException('Replaced by a newer preview', 'AbortError'));
    // The input is copied when its turn comes, so waiting jobs hold no full-size pixels; with healing it is drawn now
    // (the patch cache may drop its canvases meanwhile).
    const plan = skewPlan(image.naturalWidth || image.width, image.naturalHeight || image.height, crop, maxEdge), { region } = plan;
    const healed = patches ? skewInput(image, plan, patches) : null;
    const prepare = async () => {
      let bitmap;
      if (plan.scale === 1 && !healed) bitmap = await createImageBitmap(image, region.x, region.y, region.width, region.height);
      else { const canvas = healed || skewInput(image, plan); bitmap = await createImageBitmap(canvas); canvas.width = canvas.height = 0; }
      return { bitmap, matrix: plan.matrix, width: plan.width, height: plan.height };
    };
    queue.push({ preview, prepare, resolve, reject }); pump();
  });
}
