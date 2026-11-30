// The tutorial's steps, in order (shown by js/tutorial.js). Pure data: tools/tutorial-shots.mjs reads it too.
// Each step's picture is images/tutorial/<tour>-<id>-<desktop|phone>-<dark|light>.webp, a real screenshot.
// When the interface or a step changes, retake the pictures: docs/TUTORIAL.md says how.
export const tours = {
  edit: { name: 'Photo Editor', steps: [
    { id: 'looks', title: 'Start with a look', text: 'Tap any picture to try that look on your photo. The buttons above the pictures narrow the list: Basic, Film, B&W or Creative.', alt: 'The Looks panel, with the look pictures outlined.' },
    { id: 'surprise', title: 'Can’t decide? Surprise me', text: 'The sparkle button picks a random look for you. Press it again for another one. Undo takes you back.', alt: 'The Surprise me sparkle button, outlined.' },
    { id: 'film-settings', title: 'Open Film settings', text: 'With a film look on, the gear opens the film engine’s own controls. Save your version as one of My looks to use it again. The engine downloads once, the first time you use a film look.', alt: 'The gear button that opens Film settings, outlined.' },
    { id: 'tools', title: 'All the editing tools', text: 'Use these tabs for looks, light and colour, lens effects, cropping, healing spots, frames and text.', alt: 'The row of tool tabs, outlined: Looks, Adjust, Lens, Crop, Heal, Frames and Text.' },
    { id: 'compare', title: 'Compare with the original', text: 'Press and hold to see your photo without edits. Let go to see your edit again.', alt: 'The Hold to compare button, outlined.' },
    { id: 'photos', title: 'Work on many photos', text: 'Press + to add more photos. Tick the ones you want, then use Apply to give them all the same look.', alt: 'The + button after the open photos, outlined.' },
    { id: 'collage', title: 'Make a collage', text: 'This button opens your photos in Collage Studio. It uses the photos you ticked, or all of them. You need at least two.', alt: 'The Create collage button next to the open photos, outlined.' },
    { id: 'save', title: 'Save your photo', text: 'Press the green button at the top right, choose the file type and size, then download. Your photos never leave this device. To see this tutorial again, press the ? button at the top.', alt: 'The button that saves the photo, outlined in the top bar.' }
  ] },
  collage: { name: 'Collage Studio', steps: [
    { id: 'layouts', title: 'Choose a layout', text: 'Scroll through scrapbook pages, polaroids, framed pairs, ready-made styles and plain grids. Tap one and your photos fill it.', alt: 'The collage layouts, outlined.' },
    { id: 'photo', title: 'Place each photo', text: 'Tap a photo in the collage, then drag to move it. Its zoom, angle and swap controls appear in the panel. Edit this photo opens it in Photo Editor.', alt: 'A collage with one photo selected and outlined.' },
    { id: 'paper', title: 'Pick the paper', text: 'The Paper tab sets the colour behind your photos. Border Settings, the tab after it, sets spacing and corners.', alt: 'The Paper tab, outlined, with the paper colours below it.' },
    { id: 'stickers', title: 'Add text and stickers', text: 'The last tab adds titles, captions and stickers. Drag them anywhere on the page.', alt: 'The Stickers tab, outlined, with the text and sticker controls below it.' },
    { id: 'save', title: 'Save your collage', text: 'Save the finished page as one picture. To see this tutorial again, press the ? button at the top.', alt: 'The button that saves the collage, outlined in the top bar.' }
  ] }
};
export const pictureName = (tour, id, layout, theme) => `images/tutorial/${tour}-${id}-${layout}-${theme}.webp`;
