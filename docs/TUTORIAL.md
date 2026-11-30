# Tutorial: how to keep the pictures up to date

The tutorial popup shows real screenshots of PhotoKamo. They do not update themselves. When the interface changes, retake the pictures it affects and commit them with the change.

## Where things are
| What | Where |
|---|---|
| Steps: order, titles, text, picture descriptions | `js/tutorial-steps.js` |
| Popup behaviour (shown once, Next/Back, ? buttons) | `js/tutorial.js`, `#tutorialDialog` in `index.html`, end of `css/styles.css` |
| How each picture is taken | `recipes` in `tools/tutorial-shots.mjs` |
| Pictures | `images/tutorial/<tour>-<step>-<desktop or phone>-<dark or light>.webp` |

## Retake the pictures
Set up once, outside the repo:
```
mkdir /tmp/pw && cd /tmp/pw && npm i playwright && npx playwright install chromium
```
Then from the repo (no server needed):
```
export PLAYWRIGHT=/tmp/pw/node_modules/playwright/index.mjs
node tools/tutorial-shots.mjs                  # all of them
node tools/tutorial-shots.mjs collage          # one tour
node tools/tutorial-shots.mjs edit-surprise    # one step
node tools/tutorial-shots.mjs --check          # no browser: every step has a recipe and all its pictures
```
The tool opens the app with four copies of the sample photo, sets up the step, draws the orange outline round its target and saves desktop and phone pictures in both themes. It names the step and fails if the target is no longer on screen. Look at every new picture before committing it: `--check` cannot tell that a picture is out of date.

## Which pictures to retake
| If you change… | Retake |
|---|---|
| Colours, fonts, spacing, the top bar, or the tab bar | everything |
| Looks panel, look pictures, style buttons | `edit-looks` `edit-surprise` `edit-film-settings` (other editor pictures show part of it) |
| Surprise me button | `edit-surprise` |
| Film settings gear | `edit-film-settings` |
| Tool tabs, Adjust panel | `edit-tools` |
| Compare, Split and zoom controls | `edit-compare` |
| Filmstrip, add button, Apply buttons | `edit-photos` `edit-collage` |
| Create collage button | `edit-collage` |
| Export / Save button | `edit-save` `collage-save` |
| Collage layouts | `collage-layouts` |
| Selected photo controls in a collage | `collage-photo` |
| Paper tab | `collage-paper` |
| Text and sticker tab | `collage-stickers` |
| The sample photo or a Basic look | everything |

Check the step's text and `alt` in `js/tutorial-steps.js` at the same time: they name buttons and tabs.

## Add, change or remove a step
1. Edit `js/tutorial-steps.js`. The `id` is part of the picture's file name.
2. Add or remove the matching recipe, `<tour>-<id>`, in `tools/tutorial-shots.mjs`.
3. Take the new pictures and delete the old ones. `--check` lists missing and unused files.

## See it again
The ? button in the top bar or on the home page opens it. To test the first visit, run `localStorage.removeItem('photokamo:tutorial-seen')` in the console and reload. Browser scripts that drive the app must set that key to `edit,collage` first, or the popup covers the page (`tools/v3-baseline.mjs` does).
