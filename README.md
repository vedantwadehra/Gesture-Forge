# Gesture Forge

Gesture Forge is a real-time hand gesture instrument. It uses MediaPipe Hand Landmarker to recognize hand shapes locally on your device, with no camera frames uploaded.

Recognized gestures include open palm, fist, peace, point, thumbs up, ILY 🤟, middle finger 🖕, shaka 🤙, OK 👌, thumbs down 👎, and crossed fingers 🤞.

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

The app intentionally ships without screenshot or video assets. To make a demo, run `npm run dev`, open the local URL, start the camera, and record the browser window with your OS screen recorder. The `CAPTURE` control downloads a single locally processed PNG (`gesture-forge-<timestamp>.png`) when a still frame is useful. No camera footage is uploaded or persisted by the app.
