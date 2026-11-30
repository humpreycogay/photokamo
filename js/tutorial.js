// The tutorial popup: a tour of the Photo Editor and one of Collage Studio (js/tutorial-steps.js). Each opens by itself
// once, the first time that mode opens on this device; the ? buttons open it again.
import { $, mobileQuery } from './state.js';
import { pictureName, tours } from './tutorial-steps.js';

const SEEN_KEY = 'photokamo:tutorial-seen';
const dialog = $('#tutorialDialog'), picture = $('#tutorialPicture');
const view = { tour: 'edit', step: 0 };
let held = false;
let seen = (() => { try { return (localStorage.getItem(SEEN_KEY) || '').split(',').filter(id => tours[id]); } catch { return []; } })();
function markSeen(tour) {
  if (seen.includes(tour)) return;
  seen = [...seen, tour];
  try { localStorage.setItem(SEEN_KEY, seen.join(',')); } catch { /* remembered for this visit only */ }
}
const currentTour = () => (document.body.classList.contains('collage-mode') ? 'collage' : 'edit');
const pictureFor = step => pictureName(view.tour, step.id, mobileQuery.matches ? 'phone' : 'desktop', document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

function sync() {
  const { steps } = tours[view.tour], step = steps[view.step], last = view.step === steps.length - 1, src = pictureFor(step);
  if (picture.getAttribute('src') !== src) picture.src = src;
  picture.alt = step.alt;
  $('#tutorialTitle').textContent = step.title; $('#tutorialText').textContent = step.text;
  $('#tutorialCount').textContent = `${view.step + 1} of ${steps.length}`;
  $('#tutorialBar').style.width = `${(view.step + 1) / steps.length * 100}%`;
  $('#tutorialBack').disabled = view.step === 0;
  $('#tutorialNext').textContent = last ? 'Done' : 'Next';
  dialog.querySelectorAll('[data-tour]').forEach(button => button.setAttribute('aria-pressed', button.dataset.tour === view.tour));
  if (!last) new Image().src = pictureFor(steps[view.step + 1]); // ready when Next is pressed
}
/** Shows step `step` of `tour` (clamped), from the top. */
function show(tour, step) {
  view.tour = tour; view.step = Math.max(0, Math.min(tours[tour].steps.length - 1, step));
  sync();
  $('#tutorialScroll').scrollTop = 0;
}
function next() { if (view.step === tours[view.tour].steps.length - 1) dialog.close(); else show(view.tour, view.step + 1); }
function back() {
  const onBack = document.activeElement === $('#tutorialBack');
  show(view.tour, view.step - 1);
  if (onBack && !view.step) $('#tutorialNext').focus(); // Back is disabled now
}
function openTutorial(tour = currentTour()) {
  markSeen(tour);
  show(tour, 0);
  if (!dialog.open) dialog.showModal();
  $('#tutorialNext').focus();
}
/** Opens the tour of the mode on screen if this device has not seen it. Called whenever a mode opens. */
function offerTutorial() {
  if (held || dialog.open || !document.body.classList.contains('has-image') || seen.includes(currentTour())) return;
  openTutorial();
}
/** On the way into a collage the editor opens first: hold its tour back. Released, the mode on screen gets its own. */
function holdTutorial(on) { held = on; if (!on) offerTutorial(); }

function initTutorial() {
  for (const button of document.querySelectorAll('[data-tutorial]')) button.addEventListener('click', () => openTutorial());
  $('#tutorialClose').addEventListener('click', () => dialog.close());
  $('#tutorialNext').addEventListener('click', next);
  $('#tutorialBack').addEventListener('click', back);
  $('#tutorialTours').addEventListener('click', event => { const button = event.target.closest('[data-tour]'); if (button) { markSeen(button.dataset.tour); show(button.dataset.tour, 0); } });
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', event => {
    event.stopPropagation(); // the editor's keys (compare, zoom) wait until the tutorial closes
    if (event.key === 'ArrowRight' && view.step < tours[view.tour].steps.length - 1) { event.preventDefault(); next(); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); back(); }
  });
  mobileQuery.addEventListener('change', () => { if (dialog.open) sync(); });
}

export { holdTutorial, initTutorial, offerTutorial };
