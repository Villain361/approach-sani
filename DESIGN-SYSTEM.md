# SANI — TWO CUPS, ONE STORY

## Design intent
A personal coffee invitation, not a commercial cafe template. The experience should feel intimate, warm, editorial and cinematic. The cup is the main character: one cup becomes two as the visitor scrolls.

## Design tokens
- Background: espresso ink `#130D0A`, dark roast `#21150F`
- Primary text: warm cream `#EEE5D7`
- Secondary text: muted oat `#B9A996`
- Accent: caramel brass `#C49363`
- Ceramic: warm porcelain `#E9DFD0`
- Typography: Playfair Display for expressive headlines; DM Sans for functional copy
- Layout: generous editorial margins, short uppercase metadata, large serif statements, restrained borders

## Experience architecture
1. Hero — personal invitation, “Sani, coffee?”
2. Scroll-pinned 3D stage — a procedural porcelain cup, espresso surface, steam, coffee beans and dust
3. Pour — scroll-controlled stream flows into the cup
4. Split — a second cup appears and the pour branches into two directions
5. Editorial interlude — “Just you, me & coffee.”
6. Invitation card — no fixed time or venue; both are left open for Sani's preference
7. Response — “I'd love to” and “Maybe another time”; both are respectful and non-coercive

## Motion principles
- Scroll is the primary timeline input for the 3D scene.
- The stage is sticky and the scroll distance provides time for the cup transformation.
- Text reveals are staggered and brief.
- Hover/tap interactions are optional enhancements, never required to understand the invitation.
- `prefers-reduced-motion` disables complex choreography and retains readable content.
- Audio is opt-in and synthesized locally; it never autoplays.

## Responsive and accessibility rules
- Mobile-first CSS, safe fluid type, no horizontal overflow.
- WebGL pixel ratio capped on mobile to reduce GPU load.
- Native semantic buttons for the response choices.
- Live region for response feedback.
- Canvas has an accessible label and a visual fallback.
- Keyboard focus remains available through native controls.

## Implementation
Static HTML/CSS/JS with Three.js for procedural 3D, GSAP + ScrollTrigger for scroll-linked timelines, and Lenis for optional smooth scrolling. External libraries and fonts are loaded from CDNs; no build step is required.

## Inspiration and research
- I & Me Coffee — https://onepagelove.com/i-me-coffee (long-scroll coffee storytelling)
- Mount Coffee House — https://www.wexora.io/work/mount (3D coffee studio and disassembling cup)
- KEMEN Coffee — https://github.com/kemenGeek/Kemen-Coffee (Three.js coffee world and scroll choreography)
- Galaxy Cafe — https://sitebyr.com/galaxy-cafe/ (cosmic coffee scroll storytelling)
- MERIDIAN — https://github.com/chinmayDipke/meridian-coffee-3d (real-time WebGL product model, mobile performance and reduced-motion considerations)
