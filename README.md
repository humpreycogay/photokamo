# PhotoKamo

PhotoKamo is a privacy-first, browser-native photo editor for camera-inspired color, film looks, manual adjustments, physical film simulation, cropping, print frames, and multi-photo collages. Images are processed locally and are never uploaded.

## Run locally

This project has no build step or runtime dependencies. ES modules and the film engine's Web Workers need the files served over HTTP (opening `index.html` from disk does not work). From the repository folder:

```sh
python3 -m http.server 8080   # macOS / Linux
py -m http.server 8080        # Windows (or: python -m http.server 8080)
```

Open <http://localhost:8080>.

## Features

- Open several photos at once (file picker, drag-and-drop, sample photo, live camera or mobile capture); a filmstrip to switch between them, with Ctrl/Cmd-click, Shift-click, keyboard or long-press selection, and Remove (or the Delete key) to take photos off the strip
- One Looks grid: **Basic** (17 camera, film and creative looks with strength and favorites) and **Kamo**, the film engine (see below), with 81 one-tap film looks: 20 calibrated colour stocks, 30 lab/cinema pairings, push/pull, CineStill and look-alike recipes, and 31 B&W, instant, creative and extreme looks (infrared, negatives, cross-processing, redscale, cyanotype…)
- Adjust (light, color, character) on top of every engine
- Crop: 10 aspect ratios with Swap W×H, zoom, drag and resize, straighten (no empty corners), vertical and horizontal skew (perspective correction), rotate 90°, flip, and the output size in pixels
- Frames: Paper print (border width, extra at the bottom, paper colour, match the print paper), classic, instant and film strip, all drawn into the exported image
- Apply the look, adjustments, frame or crop ratio of the photo in view to the other selected photos, or edit them together live
- Collages of 2–9 photos, plus contact sheets up to 36: grids, adjustable diptychs/triptychs, transparent shapes, film contact sheets and scrapbook layouts; per-slot framing and masks, overlapping movable/rotatable prints, text, borders, shadows, generated tape and paper fibres; reopen or delete collages from the photo menu during the session; export for Share, Full or 300 dpi Print (capped to what the device can draw)
- Per-photo undo/redo, hold to compare, and saved looks
- JPEG, PNG and WebP export, a size for sharing, Web Share on supported phones, and batch export of the selected photos as one ZIP or separate files
- Dark, responsive and keyboard-accessible UI

## Privacy and accuracy

There is no backend, account, telemetry, or image upload. Camera and film names describe creative approximations rather than measured emulations.

Collage layouts, shape paths, film markings, paper fibres and tape are original or generated in code. No third-party collage images or textures are bundled; see [`docs/collage/REFERENCES.md`](docs/collage/REFERENCES.md). Saved collage documents currently last for the open photo session. Cross-reload recovery will use the planned IndexedDB photo-session store, because collage slots reference those recovered photos.

Among the Basic looks, the **Spektrafilm-inspired** ones are approximations made with PhotoKamo's own renderer, informed by Andrea Volpato's [spektrafilm](https://github.com/andreavolpato/spektrafilm); RawTherapee-inspired labels likewise describe workflow inspiration, not bundled profiles.

**Film looks use Kamo**, PhotoKamo's calibrated spectral film engine. It runs on your device in a Web Worker and its calibration assets download only when a film look is selected. Its controls, licence and credits are available from the film settings (ⓘ beside the engine controls). Kamo also includes an uncalibrated RGB look model for the B&W, instant and creative looks, which the calibration data does not cover. Retired engines (Spektrafilm-rs, Negs, DuXun) are kept for provenance in [`Archive/engines/`](Archive/engines/) and [`Archive/engine-adapters/`](Archive/engine-adapters/); the app does not load them.

| Engine | What it is | Version (our copy) | Licence | Folder |
|---|---|---|---|---|
| Kamo | PhotoKamo’s dependency-free spectral engine: 20 datasheet-derived colour stocks with negative scans, photographic paper, cinema print and reversal viewing, plus an uncalibrated RGB look model for B&W, instant and creative looks. | 0.1.0 | Engine code proprietary: all rights reserved, not covered by the GPL ([`LICENSE.md`](engines/kamo-film-engine/LICENSE.md)); calibration data CC BY 4.0; standards tables retain third-party rights | [`engines/kamo-film-engine/`](engines/kamo-film-engine/README.md) |

## Licence

PhotoKamo is free software under the [GNU General Public License v3](LICENSE), except the Kamo engine code in `engines/kamo-film-engine/`, which is proprietary: © the PhotoKamo author, all rights reserved, not covered by the GPL, and included only so PhotoKamo can run ([`LICENSE.md`](engines/kamo-film-engine/LICENSE.md)). Credits: Film Scan Calibration by OwlMightyCh (CC BY 4.0); Inter, Playfair Display and Caveat fonts (SIL Open Font License). Retired third-party engine copies retain the licences and credits recorded in their source directories.

## Browser support

Use a current version of Chrome, Edge, Firefox, or Safari. Mobile camera behavior depends on browser and operating-system support for the HTML file capture hint.

Live camera preview uses `getUserMedia()` and therefore requires user permission plus HTTPS or `localhost`. Opening `index.html` directly from disk does not provide a secure camera context.