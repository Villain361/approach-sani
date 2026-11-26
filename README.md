# TWO CUPS, ONE STORY — a coffee invitation for Sani

A mobile-first, scroll-driven 3D coffee invitation. The 3D cup is procedurally modelled in Three.js (no external 3D model required). Scroll progress drives the cup's movement, the coffee pour and the split into two cups.

## Run it

This is a static site. You can open `index.html` directly in a modern browser, but a local server is recommended:

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

The page loads Three.js, GSAP, ScrollTrigger, Lenis and Google Fonts from CDNs, so an internet connection is needed for the full 3D/smooth-scroll experience. If the 3D library cannot load, a simple cup fallback is shown.

## Before sharing with Sani

1. Open `index.html` and preview on a phone-sized viewport.
2. Edit the invitation details in `index.html` (especially where/when).
3. Change the signature `Fahad` if you want a nickname.
4. The ambient tone is synthesized in the browser and only starts after the sound button is tapped.
5. Test both final responses. Neither answer is stored or sent anywhere.

## Main files

- `index.html` — page content and structure
- `styles.css` — design system, responsive layout and visual styling
- `script.js` — procedural Three.js cup, scroll choreography, interactions
- `universe.js` — scroll-linked particle universe (orbs, heart, rings, petals), parallax, card tilt, star messages, flower bloom, back-to-top
- `DESIGN-SYSTEM.md` — design decisions and UI/UX notes

## Design and motion references

This concept takes inspiration from coffee scrollytelling and 3D product experiences, not copied assets: I & Me Coffee (One Page Love), Mount Coffee House (Wexora), KEMEN Coffee (Three.js/GSAP), and Galaxy Cafe (Sitebyr). Links are included in the project notes.

## Libraries
Three.js (r152), GSAP + ScrollTrigger and Lenis are bundled in `vendor/`, so the site works without any CDN. Keep the `vendor` folder next to `index.html` when you upload it.

## Fix log
- The 3D cup now loads (the old Three.js CDN link failed silently); lights set for r152.
- Added the missing `.section-pad` padding (the manifesto label was cut off at the left edge).
- Hero ring and manifesto left column now have illustrations.
- Particle heart stays front-facing and sits behind the text instead of on top of it.
