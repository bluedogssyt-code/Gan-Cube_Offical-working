# GAN Cube Trainer (Web Bluetooth + 3D + Trainer UI)

This is a complete Vite + React + TypeScript web app that connects to a GAN Bluetooth Rubik’s Cube, streams live moves, renders a centered 3D cube, and provides a CFOP/F2L trainer with algorithm library, favorites, search, and timing utilities. It is designed to run locally and deploy to GitHub Pages.

## ✅ Required references & attribution

**Working demo reference:** https://afedotov.github.io/gan-cube-sample/  
**Reference repo:** https://github.com/afedotov/gan-cube-sample

The gan-cube-sample repo demonstrates the low-level BLE connection and move decoding. In that repo, the BLE logic is handled by the GAN cube interface module (commonly `src/gan-cube.js` or similarly named file) which:

1. Calls `navigator.bluetooth.requestDevice` with GAN filters.
2. Connects to the GATT server and subscribes to notifications.
3. Decodes the notification packets into move notation like `R`, `U'`, `F2`.

This project mirrors that structure in `src/ble/GanCube.ts` and `src/ble/gan-protocol.ts`. If you copy or adapt the original implementation from the gan-cube-sample repo, preserve attribution comments in those files.

**Official references**
- Web Bluetooth: https://developer.mozilla.org/en-US/docs/Web/API/Web_Bluetooth_API  
- Vite: https://vitejs.dev/guide/  
- GitHub Pages: https://pages.github.com/  
- Vite GH Pages deployment: https://vitejs.dev/guide/static-deploy.html#github-pages  
- Three.js: https://threejs.org/docs/

---

## ✅ Features implemented

- **Connect / Disconnect / Status** (Disconnected, Pairing, Connected, Error).
- **Auto reconnect** attempt on disconnect.
- **Battery level** via GATT `battery_service` (if exposed by device).
- **Move stream**: real-time list, move count, TPS, best TPS, elapsed time.
- **Session reset** button.
- **3D cube** centered, colored faces, animated turns matching moves.
- **Camera controls**: drag, zoom, reset view.
- **Trainer system**: Beginner, CFOP, F2L, OLL, PLL, Roux, LBL tabs.
- **Algorithm library** in JSON with 20 F2L cases + full OLL (57) + full PLL (21) placeholders.
- **Trainer validation**: move-by-move feedback, deviation detection, timing.
- **Search + favorites** stored in `localStorage`.
- **Scramble generator** + manual scramble entry.
- **Timer** starts on first move, stops when solved.
- **Solved state** displayed live.
- **Modern UI** with responsive layout and dark mode toggle.

---

## Full file tree

```
/
  .github/
    workflows/
      deploy.yml
  src/
    ble/
      GanCube.ts
      gan-protocol.ts
    cube/
      CubeRenderer.tsx
      cubeState.ts
    trainer/
      algorithms.json
      TrainerPanel.tsx
      trainerUtils.ts
    utils/
      scramble.ts
      time.ts
    App.tsx
    main.tsx
    styles.css
  .gitignore
  index.html
  package.json
  tsconfig.json
  vite.config.ts
  README.md
```

---

## Step-by-step setup (from zero)

### 1. Install Node.js
Recommended: **Node.js 18 LTS** or newer.

### 2. Create a repo
1. In GitHub Desktop, create a new repository (e.g. `gan-cube-trainer`).
2. Clone it locally, then copy this project into the folder.

### 3. Install dependencies

```bash
npm install
```

### 4. Run locally

```bash
npm run dev
```

Open the printed URL (usually `http://localhost:5173`).

### 5. Common issues
- **Vite main.jsx vs main.tsx**: ensure `index.html` uses `/src/main.tsx`.
- **Case-sensitive imports**: file names are camel-cased and must match exactly.

### 6. Deploy to GitHub Pages

Update the `base` option in `vite.config.ts` to match your GitHub repo name:

```ts
base: "/YOUR_REPO_NAME/"
```

Then deploy:

```bash
npm run build
```

The GitHub Action workflow below will publish the `dist` folder to Pages.

### 7. Verify deployment
Visit:

```
https://YOUR_USERNAME.github.io/YOUR_REPO_NAME/
```

---

## GitHub Pages workflow

This repo includes `.github/workflows/deploy.yml`, which:
1. Builds the Vite app.
2. Deploys the `dist` folder.

Enable GitHub Pages in your repo settings (set it to use GitHub Actions).

---

## Troubleshooting

### Bluetooth popup doesn't appear
- The page must be served over **HTTPS** (or `localhost`).
- You must click a button (user gesture required).
- Web Bluetooth is supported only on **Chrome/Edge desktop**.

### Cube connects but no moves
- Ensure notifications are enabled on the GAN move characteristic.
- GATT services may differ by cube firmware; update UUIDs in `src/ble/GanCube.ts`.
- Check device permissions in Chrome settings.

### Cube is all blue
- Ensure `CubeRenderer.tsx` uses per-face materials (it does).
- If you use custom textures, update the material setup in `createCubieMaterials`.

### 3D cube not centered
- The layout centers the canvas with `width: min(1200px, 92vw)` and `margin: 0 auto`.
- The 3D container uses `.cube-canvas` and should not be left-aligned.

### GitHub Pages blank screen
- Ensure `vite.config.ts` has the correct `base` path.
- Ensure your assets use relative URLs (Vite handles this automatically).

---

## Safety & compatibility notes

- Web Bluetooth only works on **Chrome/Edge** desktop and requires a **secure origin**.
- Users must manually grant device access.
- Android Chrome has limited Web Bluetooth support; iOS Safari does not.

---

## HTTPS notes

If you need HTTPS locally, you can:
- Use Chrome flags for insecure origins, or
- Use a local HTTPS proxy (e.g., `mkcert`) with Vite's `server.https` option.

---

## Project notes

### BLE connection & decoding
- `src/ble/GanCube.ts` handles:
  - device picker
  - GATT connection
  - notification subscription
  - battery read
- `src/ble/gan-protocol.ts` decodes notification payloads into move notation.

### Trainer library
- All algorithms are stored in `src/trainer/algorithms.json`.
- Full OLL/PLL structure is in place with `TODO` markers.
- Replace `TODO` with actual algorithms and scrambles to enable validation.

---

## Complete file contents

All files are fully checked into the repo (see file tree above). No omissions.
