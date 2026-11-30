// The phone ruler dial, shared by Film settings (film-sheet.js) and Adjust (adjust.js): tick layout, dragging the
// ruler under the fixed needle, and typing a value. It knows no settings; its callers read, set and commit them.
const stepDecimals = step => { const text = String(step); return text.includes('.') ? text.length - text.indexOf('.') - 1 : 0; };
/** Clamps to the control's range and snaps to its step. */
function snapToStep(control, raw) {
  const value = Math.min(control.max, Math.max(control.min, raw));
  return Number((Math.round((value - control.min) / control.step) * control.step + control.min).toFixed(stepDecimals(control.step)));
}
/** Pixels per step: ≥1px, the whole range at least ~320px. */
const stepPixels = control => Math.min(12, Math.max(1, 320 / Math.max(1, Math.round((control.max - control.min) / control.step))));
/** Moves the scale so `value` is under the needle and marks `fallback`; minor ticks ≥8px apart, a major tick every 5. */
function layoutRuler(scale, mark, control, value, fallback) {
  const px = stepPixels(control);
  const minor = Math.ceil(8 / px) * px;
  const offset = v => (v - control.min) / control.step * px;
  scale.style.width = `${offset(control.max) + 2}px`;
  scale.style.setProperty('--minor', `${minor}px`); scale.style.setProperty('--major', `${minor * 5}px`);
  mark.style.left = `${offset(fallback)}px`;
  scale.style.transform = `translateX(${-offset(value) - 1}px)`; // from the ruler's centre (CSS left:50%)
}
/** Drag: left raises the value, one step per stepPixels. `begin()` gives { control, value, set, end } or null. */
function bindRuler(ruler, begin) {
  let drag = null;
  ruler.addEventListener('pointerdown', event => {
    if (drag) return;
    const gesture = begin(); if (!gesture) return;
    drag = { ...gesture, id: event.pointerId, x: event.clientX, last: gesture.value };
    ruler.setPointerCapture(event.pointerId);
  });
  ruler.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const value = snapToStep(drag.control, drag.value + Math.round((drag.x - event.clientX) / stepPixels(drag.control)) * drag.control.step);
    if (value === drag.last) return;
    drag.last = value; drag.set(value);
  });
  const end = event => { if (drag?.id !== event.pointerId) return; const { end: finish } = drag; drag = null; finish(); };
  ruler.addEventListener('pointerup', end);
  ruler.addEventListener('pointercancel', end);
}
/** Value button → inline numeric input. Enter / leaving the field saves the snapped value, Esc cancels. */
function typeValue(button, control, value, save) {
  const input = document.createElement('input');
  input.className = 'adv-chip-input'; input.type = 'text'; input.inputMode = 'decimal'; input.enterKeyHint = 'done'; input.autocomplete = 'off';
  input.setAttribute('aria-label', `${control.label}, from ${control.min} to ${control.max}`);
  input.value = String(value);
  button.hidden = true; button.after(input); input.focus(); input.select();
  let done = false;
  const finish = (keep, refocus) => {
    if (done) return; done = true;
    const number = parseFloat(input.value.replace(',', '.').replace(/[^\d.+-]/g, ''));
    input.remove(); button.hidden = false;
    if (keep && Number.isFinite(number)) save(snapToStep(control, number));
    if (refocus) button.focus();
  };
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); finish(true, true); }
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); finish(false, true); }
  });
  input.addEventListener('blur', () => finish(true, false));
}

export { bindRuler, layoutRuler, snapToStep, typeValue };
