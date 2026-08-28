# Gesture Forge

Gesture Forge is a local-first, real-time hand gesture instrument. It uses your camera and MediaPipe Hand Landmarker to recognize hand shapes on-device, with no camera frames uploaded or stored.

## Website

Visit the landing page: [gesture-forge-iota.vercel.app](https://gesture-forge-iota.vercel.app/)

The site includes a product overview, demo recording, browser launch link, and the latest Windows and macOS release links.

Recognized gestures include open palm, fist, peace, point, thumbs up, ILY 🤟, middle finger 🖕, shaka 🤙, OK 👌, thumbs down 👎, and crossed fingers 🤞.

## What the app can do

- Detect hand landmarks in real time using the device camera.
- Recognize 11 common hand shapes and gestures.
- Render a live overlay with 21 tracked points per hand.
- Display the current shape, confidence score, FPS, landmark count, and shape history.
- Mirror the camera feed, toggle landmarks, and capture a local PNG frame.
- Run as a browser app or a sandboxed Electron desktop app.
- Fall back from GPU inference to CPU inference when needed.

## Tech stack

- **Frontend:** HTML, CSS, and modern browser JavaScript with a responsive custom visual design.
- **Build tool:** Vite 6 with a relative base path for Vercel and GitHub Pages.
- **Computer vision:** MediaPipe Tasks Vision `HandLandmarker` in `VIDEO` mode.
- **Local runtime assets:** Bundled MediaPipe WASM files and `hand_landmarker.task` model.
- **Desktop:** Electron 44 with context isolation, sandboxing, disabled Node integration, and controlled camera permissions.
- **Packaging:** electron-builder for macOS DMG/ZIP and Windows NSIS/portable installers.
- **Automation:** GitHub Actions workflows for GitHub Pages deployment and tagged desktop releases.

## Project structure

```text
index.html              Static landing page
landing.css             Landing page styles and animations
landing.js              Demo fallback and release-link logic
app.html                Live browser instrument
app.js                  Camera, MediaPipe, gesture classification, and controls
styles.css              Instrument UI styles
electron/main.cjs       Electron window, protocol, and camera permissions
public/models/          MediaPipe hand-landmarker model
public/wasm/            MediaPipe WebAssembly runtime
public/demo/            Landing-page demo recording
```

## Run in the browser

```bash
npm install
npm run dev
```

Open the local URL in a modern browser for the static landing page. Launch the instrument at `/app.html`; camera access requires `localhost` or HTTPS.

## Run as a desktop app

```bash
npm run electron:dev
```

The desktop wrapper grants camera permission to the app and loads the bundled model and WASM assets locally. It opens the instrument directly, while the browser entrypoint remains the landing page.

## Build installers

Build for the current computer:

```bash
npm run dist
```

Build platform-specific installers:

```bash
npm run dist:mac   # DMG + ZIP
npm run dist:win   # NSIS installer + portable EXE
```

Installers are written to `release/`. macOS builds include the camera usage description required by macOS. Unsigned macOS builds may require right-clicking the app and choosing Open the first time.

## GitHub releases

The workflow in `.github/workflows/release.yml` builds macOS (Intel + Apple Silicon) and Windows installers on version tags. After pushing this repository to GitHub:

```bash
git tag v1.0.0
git push origin main --tags
```

GitHub Actions then creates a release and attaches the installers. For a trusted macOS app, add Apple signing/notarization secrets (`CSC_LINK`, `CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, and `APPLE_TEAM_ID`) to the repository.

The stable installer download link is [GitHub Releases](https://github.com/vedantwadehra/Gesture-Forge/releases/latest). The release workflow keeps the platform artifacts named `Gesture-Forge-<version>-<os>-<arch>.<ext>`; link to the latest release page rather than a versioned asset URL so links continue working after each tag.

## Deploy the web app

The web build is static and can be deployed to Vercel with the repository defaults (`npm run build`, output `dist`). A GitHub Pages workflow is included at `.github/workflows/pages.yml`; enable Pages for the repository with **GitHub Actions** as the source, then pushes to `main` publish the same `dist` output. Vite is configured with a relative base path so the app also works when Pages serves it from `/Gesture-Forge/`.

## Privacy

Camera frames are processed on-device in the browser or desktop app. Gesture Forge does not upload or store camera footage.

## Recording a demo

The landing page uses `public/demo/gesture-forge-demo.mp4`. Keep the recording short and web-optimized. If the file is omitted, the landing page displays an animated preview fallback. The instrument's `CAPTURE` control downloads a single locally processed PNG (`gesture-forge-<timestamp>.png`).
