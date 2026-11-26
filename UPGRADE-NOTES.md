# SANI motion upgrade

## Added
- Scroll-linked 3D particle universe canvas.
- Perspective starfield, twinkle and gentle camera drift.
- Two approaching luminous orbs and connecting light bridge.
- Particle heart assembly and heartbeat pulse.
- Expanding shockwave rings and drifting petals.
- Staggered section reveals and depth parallax.
- Desktop-only pointer tilt for editorial cards.
- Animated star-message transitions and richer flower bloom.
- Floating back-to-top control.

## Based on the supplied Python reference
The uploaded renderer's visual concepts (stars, particle heart, orbs, bloom, petals, camera movement, rings and glow) were translated into a scroll-driven browser Canvas scene. The Python renderer itself is a fixed-duration offline video renderer, so the site does not run that Python script in the browser.

## Run
Open `index.html` in a modern browser, or run `python -m http.server 8000` in this folder and open `http://localhost:8000`.

## Validation
- `node --check script.js`
- HTML parser smoke check
- Full real-device testing is still recommended, especially on lower-powered phones.

## Where it lives
Everything above is implemented in `universe.js` (loaded after `script.js`), with its markup in `index.html` and its styles at the end of `styles.css`.
- Particle universe phases follow scroll: hero (orbs far apart) -> invitation card (orbs spiral together with a light bridge) -> final section (shockwave, petals, particle heart).
- Pressing "Yes, let's have coffee" blooms the flower and gives the heart a pulse, rings and petals.
- The universe fades out over the cream manifesto section and stays quiet behind the 3D cup.
