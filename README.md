# Praveenaa
# The Magical Birthday Museum 🎂✨
A 3D birthday gift for Praveenaa M J. It is a static website (plain HTML, CSS and JavaScript modules, with Three.js loaded from a CDN). There is no build step, no backend and no tracking.

## Folder layout
```
index.html  style.css  config.js  README.md  CREDITS.md  .nojekyll
js/        main.js engine.js world.js cinematic.js ui.js audio.js storage.js utils.js
           path.js sky.js lake.js scenery.js castle.js props.js boat.js character.js dog.js particles.js
           grounds.js village.js museum.js hall.js rooms.js mtex.js overlays.js
           gallery.js letterroom.js gameshell.js stargame.js hunt.js quiz.js gamesroom.js
           roomkit.js wishroom.js treasureroom.js chocoroom.js sleepyroom.js
           journey.js voyage.js finale.js
assets/    music.mp3 (optional)  celebration.mp3 (optional)
assets/photos/  photo1.jpg photo2.jpg ...
```
Folder and file names are **case-sensitive** on GitHub Pages. Keep everything lowercase.

## Run it locally
ES modules do not work from `file://`. Use one of these:
- VS Code with the **Live Server** extension, then right-click `index.html` and choose Open with Live Server.
- Or in a terminal inside the folder, run `python -m http.server 8000` and open http://localhost:8000.

You need internet for Three.js and Google Fonts (both load from CDNs).

## Deploy on GitHub Pages
1. Create a repository (for example `Praveenaa`). Public is simplest.
2. Upload **every file and folder** at the repo root. `index.html` must be in the root, not in a subfolder.
3. Add an empty file named `.nojekyll` to the root.
4. Go to **Settings → Pages → Build and deployment → Source: Deploy from a branch**. Choose the `main` branch and the `/ (root)` folder, then Save.
5. Wait 1 to 2 minutes. Your link will be `https://YOUR-USERNAME.github.io/REPO-NAME/`.
6. After every update, **hard refresh** (Ctrl+Shift+R) or open the link in a private window. Pages caches for a few minutes.

Tip: the repository name is part of the link. Pick something that doesn't spoil the surprise.

## Prepare photos
- 4 to 12 photos, JPG, about **1600 px wide**, each under about 400 KB. Free tools: squoosh.app, or "Resize" in your phone's photo editor.
- Save them as `assets/photos/photo1.jpg`, `photo2.jpg`, and so on, then match `photos` in `config.js`.
- A missing photo shows a painted placeholder, so the site never looks broken.

## Prepare music
- `assets/music.mp3`: soft romantic instrumental, under about 6 MB (128 kbps is fine). It plays when she presses the dock button.
- `assets/celebration.mp3`: the finale track, under about 6 MB.
- Use music you have the right to use (your own recording, or royalty-free or Creative Commons with the licence noted in CREDITS.md). If a file is missing, a gentle built-in melody plays instead.

## URL shortcuts for testing
Add these after the link, for example `…/Praveenaa/?skip=1`.

| Shortcut | What it does |
|---|---|
| `?skip=1` | go straight to the dock screen |
| `?walk=1` | skip the boat ride and start walking |
| `?hall=1` | go straight into the Great Hall |
| `?room=gallery` (or `letter`, `games`, `wish`, `treasure`, `chocolate`, `sleepy`) | open that room |
| `?voyage=1` | start the Lake Voyage |
| `?finale=1` | start the Grand Celebration |
| `?unlock=1` | ignore the finale lock |
| `?low=1` | force Low graphics |
| `?start=40` | jump 40 seconds into the boat cinematic |

Press **S** during the boat ride to skip it. The ⚙️ button resets all saved progress. **Do this before sending her the link**, or open the link in a private window on your own device.

## Troubleshooting
- **Loading bar stuck at "Waking the stars…":** a file is missing or misnamed (often `js/main.js`). Check names, folders and capital letters. Open F12 → Console for the red message.
- **Black screen after loading:** your browser may not support WebGL. Try the latest Chrome, Edge or Safari.
- **Slow on a phone:** press ⚙️ and set **Graphics: Low**. Close other tabs. It starts on Low automatically on phones.
- **No sound:** browsers only allow sound after a tap. Check the 🔊 button and the phone's silent switch.
- **Interiors too dark or bright:** set `museum.brightness` in `config.js` (try 0.7 or 1.4).
- **Photos don't show:** check the file names and that they are in `assets/photos/` in lowercase.
