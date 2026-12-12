// The How to popup: a tour of the Photo Editor and one of Collage Studio (js/tutorial-steps.js). The ? buttons
// open the one for the mode on screen; it never opens by itself.
import { $, mobileQuery } from './state.js';
import { pictureName, tours } from './tutorial-steps.js';

const dialog = $('#tutorialDialog'), picture = $('#tutorialPicture');
const view = { tour: 'edit', step: 0 };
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
  show(tour, 0);
  if (!dialog.open) dialog.showModal();
  $('#tutorialNext').focus();
}

function initTutorial() {
  for (const button of document.querySelectorAll('[data-tutorial]')) button.addEventListener('click', () => openTutorial());
  $('#tutorialClose').addEventListener('click', () => dialog.close());
  $('#tutorialNext').addEventListener('click', next);
  $('#tutorialBack').addEventListener('click', back);
  $('#tutorialTours').addEventListener('click', event => { const button = event.target.closest('[data-tour]'); if (button) show(button.dataset.tour, 0); });
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', event => {
    event.stopPropagation(); // the editor's keys (compare, zoom) wait until the tutorial closes
    if (event.key === 'ArrowRight' && view.step < tours[view.tour].steps.length - 1) { event.preventDefault(); next(); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); back(); }
  });
  mobileQuery.addEventListener('change', () => { if (dialog.open) sync(); });
}

export { initTutorial };
