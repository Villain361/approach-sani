/* SANI motion upgrade: the pieces listed in UPGRADE-NOTES.md.
   - scroll-linked 3D particle universe (stars, two orbs, light bridge, heart, rings, petals)
   - depth parallax, desktop card tilt, staggered card rows
   - animated star messages, flower bloom on "Yes", floating back-to-top
   Pure Canvas 2D, no extra libraries. Works alongside script.js. */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (k) => k * k * (3 - 2 * k);
  const lerp = (a, b, k) => a + (b - a) * k;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const rand = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  let burstAt = -1e9;                       // time of the last "Yes" click
  const burst = () => { burstAt = performance.now(); };

  /* ------------------------------------------------------------------ universe canvas */
  function initUniverse(cv) {
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const R = rand(2026);
    const K = innerWidth < 760 ? .55 : 1;          // fewer particles on phones
    let W = 1, H = 1, dpr = 1, FOC = 1;

    // stars
    const NS = Math.round(700 * K);
    const stars = new Float32Array(NS * 3), sB = new Float32Array(NS), sPh = new Float32Array(NS), sCls = new Uint8Array(NS);
    for (let i = 0; i < NS; i++) {
      stars[i * 3] = (R() * 2 - 1) * 240; stars[i * 3 + 1] = (R() * 2 - 1) * 150; stars[i * 3 + 2] = (R() * 2 - 1) * 260;
      sB[i] = .25 + .75 * R() * R(); sPh[i] = R() * 6.28; sCls[i] = (R() * 3) | 0;
    }
    const STAR = ['rgb(214,224,255)', 'rgb(255,214,224)', 'rgb(255,228,190)'];

    // inflated 3D heart
    const NH = Math.round(1700 * K);
    const hT = new Float32Array(NH * 3), hS = new Float32Array(NH * 3), hD = new Float32Array(NH), hC = new Uint8Array(NH), hP = new Float32Array(NH);
    for (let i = 0; i < NH; i++) {
      const a = R() * 6.2832, rad = Math.pow(R(), .38);
      const x = 16 * Math.pow(Math.sin(a), 3);
      const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
      const z = (R() < .5 ? -1 : 1) * Math.sqrt(Math.max(0, 1 - rad * rad)) * 9 * (.55 + .45 * R());
      hT[i * 3] = rad * x * .95; hT[i * 3 + 1] = (rad * y + 2.5) * .95; hT[i * 3 + 2] = z * .95;
      const u = R() * 2 - 1, th = R() * 6.2832, s = Math.sqrt(1 - u * u), r = 22 + R() * 53;
      hS[i * 3] = r * s * Math.cos(th); hS[i * 3 + 1] = r * u; hS[i * 3 + 2] = r * s * Math.sin(th);
      hD[i] = R() * .45; const c = R(); hC[i] = c < .12 ? 2 : (c < .56 ? 0 : 1); hP[i] = R() * 6.28;
    }

    // trails, bridge, rings, petals
    const NT = Math.round(240 * K), tAge = new Float32Array(NT), tN = new Float32Array(NT * 3), tP = new Float32Array(NT);
    for (let i = 0; i < NT; i++) { tAge[i] = Math.pow(R(), 1.5) * .05; tN[i * 3] = R() * 2 - 1; tN[i * 3 + 1] = R() * 2 - 1; tN[i * 3 + 2] = R() * 2 - 1; tP[i] = R() * 6.28; }
    const NB = Math.round(260 * K), bU = new Float32Array(NB), bN = new Float32Array(NB * 3);
    for (let i = 0; i < NB; i++) { bU[i] = R(); bN[i * 3] = (R() - .5) * .5; bN[i * 3 + 1] = (R() - .5) * .5; bN[i * 3 + 2] = (R() - .5) * .5; }
    const NR = Math.round(240 * K), rT = new Float32Array(NR);
    for (let i = 0; i < NR; i++) rT[i] = R() * 6.2832;
    const NP = Math.round(130 * K), pD = new Float32Array(NP * 3), pSp = new Float32Array(NP), pPh = new Float32Array(NP), pC = new Uint8Array(NP);
    for (let i = 0; i < NP; i++) {
      const u = R() * 2 - 1, th = R() * 6.2832, s = Math.sqrt(1 - u * u);
      pD[i * 3] = s * Math.cos(th); pD[i * 3 + 1] = u; pD[i * 3 + 2] = s * Math.sin(th);
      pSp[i] = 6 + R() * 26; pPh[i] = R() * 6.28; pC[i] = (R() * 3) | 0;
    }

    const sprite = (rgb) => {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'); if (!g) return c;
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(.25, `rgba(${rgb},.55)`); gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c;
    };
    const GLOW_A = sprite('240,150,130'), GLOW_B = sprite('246,206,140'), GLOW_W = sprite('255,240,224');
    const HEART_SPR = [GLOW_A, sprite('222,170,118'), GLOW_W], PET_SPR = [GLOW_A, GLOW_W, GLOW_B];

    // camera
    let cY = 1, sY = 0, cP = 1, sP = 0, CR = 80, PX = 0, PY = 0, PZ = 0;
    const setCam = (yaw, pitch, r) => { cY = Math.cos(yaw); sY = Math.sin(yaw); cP = Math.cos(pitch); sP = Math.sin(pitch); CR = r; };
    const proj = (x, y, z) => {
      const x1 = x * cY - z * sY, z1 = x * sY + z * cY, y2 = y * cP - z1 * sP, z2 = y * sP + z1 * cP;
      PZ = z2 + CR; if (PZ < 3) return false;
      PX = W / 2 + FOC * x1 / PZ; PY = H / 2 - FOC * y2 / PZ;
      return PX > -40 && PX < W + 40 && PY > -40 && PY < H + 40;
    };
    let ox = 0, oy = 0, oz = 0;
    const orbPos = (side, pp) => {
      const q = 1 - pp, phi = Math.PI * 4 * pp + (side > 0 ? 0 : Math.PI), rh = 10 * Math.pow(q, .9);
      ox = -30 * side * q; oy = rh * Math.sin(phi) - 3 * side * q; oz = rh * Math.cos(phi);
    };
    const ptime = (u) => ease(clamp((u - .12) / .46));
    let px = 0, py = 0, pxT = 0, pyT = 0;

    const dot = (s) => ctx.fillRect(PX - s / 2, PY - s / 2, s, s);
    const glow = (img, r) => ctx.drawImage(img, PX - r, PY - r, r * 2, r * 2);

    function petals(tau, a) {
      if (tau <= 0 || a <= 0) return;
      const fade = a * (1 - ease(clamp((tau - 6) / 2.2)));
      if (fade <= .01) return;
      for (let c = 0; c < 3; c++) {
        const spr = PET_SPR[c];
        for (let i = 0; i < NP; i++) {
          if (pC[i] !== c) continue;
          const d = pSp[i] * (1 - Math.exp(-1.1 * tau)) / 1.1;
          const x = pD[i * 3] * d + 1.4 * Math.sin(2 * tau + pPh[i]);
          const y = pD[i * 3 + 1] * d - .9 * Math.pow(tau, 1.5);
          const z = pD[i * 3 + 2] * d + 1.4 * Math.cos(1.7 * tau + pPh[i]);
          if (!proj(x, y, z)) continue;
          ctx.globalAlpha = fade * .85 * (.6 + .4 * Math.sin(5 * tau + pPh[i]));
          glow(spr, Math.max(2, Math.min(7, FOC * .45 / PZ)) * dpr);
        }
      }
    }
    function rings(tau, a) {
      if (tau <= 0) return;
      const f = Math.max(0, 1 - tau / 2.8) * a; if (f <= .01) return;
      const r1 = tau * 26, r2 = tau * 19;
      ctx.fillStyle = 'rgb(246,226,208)'; ctx.globalAlpha = f * .6;
      for (let i = 0; i < NR; i++) { if (proj(r1 * Math.cos(rT[i]), r1 * Math.sin(rT[i]) * .57, r1 * Math.sin(rT[i]) * .82)) dot(1.6 * dpr); }
      ctx.fillStyle = 'rgb(236,150,138)'; ctx.globalAlpha = f * .5;
      for (let i = 0; i < NR; i++) { if (proj(r2 * Math.cos(rT[i]), r2 * Math.sin(rT[i]), 0)) dot(1.6 * dpr); }
    }

    function draw(t, us) {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      const rr = us < .58 ? lerp(92, 52, ease(us / .58)) : lerp(52, 66, ease(clamp((us - .58) / .42)));
      const yaw = lerp(-.28, .08, clamp(us / .58)) + .2 * Math.sin(t * .45) * ease(clamp((us - .62) / .3)) + px * .1 + .012 * Math.sin(t * .7);
      setCam(yaw, .06 + .02 * Math.sin(t * .5) + py * .05, rr);
      const sinceBurst = (performance.now() - burstAt) / 1000;

      // stars
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = STAR[c];
        for (let i = 0; i < NS; i++) {
          if (sCls[i] !== c) continue;
          const z = ((stars[i * 3 + 2] + t * 3 + 260) % 520) - 260;
          if (!proj(stars[i * 3], stars[i * 3 + 1], z)) continue;
          ctx.globalAlpha = sB[i] * (.55 + .45 * Math.sin(t * 1.7 + sPh[i])) * clamp((PZ - 3) / 10);
          dot(dpr * (1 + sB[i]));
        }
      }

      // the two orbs, their trails and the bridge of light
      const oa = ease(clamp(us / .04)) * (1 - ease(clamp((us - .58) / .05)));
      if (oa > .01) {
        const pp = ptime(us);
        for (let s = 1; s >= -1; s -= 2) {
          ctx.fillStyle = s > 0 ? 'rgb(240,150,130)' : 'rgb(246,206,140)';
          for (let i = 0; i < NT; i++) {
            orbPos(s, ptime(us - tAge[i]));
            const n = .25 + 1.1 * (tAge[i] / .05);
            if (!proj(ox + tN[i * 3] * n, oy + tN[i * 3 + 1] * n, oz + tN[i * 3 + 2] * n)) continue;
            const k = 1 - tAge[i] / .05;
            ctx.globalAlpha = oa * k * k * .9 * (.6 + .4 * Math.sin(t * 9 + tP[i]));
            dot(1.7 * dpr);
          }
        }
        const ta = ease(clamp((us - .2) / .12)) * (1 - ease(clamp((us - .54) / .04))) * oa;
        if (ta > .01) {
          orbPos(1, pp); const ax = ox, ay = oy, az = oz; orbPos(-1, pp);
          const bx = ox, by = oy, bz = oz, len = Math.hypot(ax - bx, ay - by, az - bz);
          for (let i = 0; i < NB; i++) {
            const u = bU[i];
            const x = ax * (1 - u) + bx * u + bN[i * 3], y = ay * (1 - u) + by * u - .1 * len * Math.sin(Math.PI * u) + bN[i * 3 + 1], z = az * (1 - u) + bz * u + bN[i * 3 + 2];
            if (!proj(x, y, z)) continue;
            ctx.fillStyle = u < .5 ? 'rgb(240,150,130)' : 'rgb(246,206,140)';
            ctx.globalAlpha = .55 * ta; dot(1.5 * dpr);
          }
        }
        for (let s = 1; s >= -1; s -= 2) {
          orbPos(s, pp);
          if (!proj(ox, oy, oz)) continue;
          const r = FOC * 5 / PZ;
          ctx.globalAlpha = oa * .85; glow(s > 0 ? GLOW_A : GLOW_B, r);
          ctx.globalAlpha = oa; glow(GLOW_W, r * .38);
        }
      }

      // meeting: flash, shockwaves, petals
      const tau = Math.max(0, (us - .58) * 30);
      if (us > .58) {
        const fl = Math.exp(-(us - .58) * 45);
        if (fl > .02) {
          const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * .6);
          g.addColorStop(0, `rgba(255,214,186,${(.38 * fl).toFixed(3)})`); g.addColorStop(1, 'rgba(255,214,186,0)');
          ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        }
        rings(tau, 1); petals(tau, 1);
      }
      if (sinceBurst < 9) { rings(sinceBurst * 1.4, 1); petals(sinceBurst, 1); }

      // the heart assembles and beats
      const g = clamp((us - .62) / .30);
      if (g > 0) {
        const boost = sinceBurst < 4 ? .14 * Math.exp(-sinceBurst * 2.2) * (.5 + .5 * Math.cos(sinceBurst * 9)) : 0;
        const beat = 1 + .05 * Math.pow(Math.max(0, Math.sin(Math.PI * 2 * 1.15 * t)), 3) * ease(clamp((us - .8) / .1)) + boost;
        if (proj(0, 0, 0)) {
          const r = FOC * 24 / PZ, gr = ctx.createRadialGradient(PX, PY, 0, PX, PY, r);
          gr.addColorStop(0, `rgba(226,140,120,${(.16 * g * (beat * .9 + .1)).toFixed(3)})`); gr.addColorStop(1, 'rgba(226,140,120,0)');
          ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.fillRect(PX - r, PY - r, r * 2, r * 2);
        }
        const fadeIn = ease(clamp((us - .6) / .06));
        for (let c = 0; c < 3; c++) {
          const spr = HEART_SPR[c];
          for (let i = 0; i < NH; i++) {
            if (hC[i] !== c) continue;
            const k = ease(clamp((g - hD[i]) / (1 - hD[i])));
            let x = hT[i * 3] * k + hS[i * 3] * (1 - k), y = hT[i * 3 + 1] * k + hS[i * 3 + 1] * (1 - k), z = hT[i * 3 + 2] * k + hS[i * 3 + 2] * (1 - k);
            const m = 1 + (beat - 1) * k; x *= m; y *= m; z *= m;
            const br = k * .16; x += Math.sin(t * .8 + hP[i]) * br; y += Math.cos(t * .7 + hP[i] * 1.3) * br;
            const a = (1 - k) * 2.6, cs = Math.cos(a), sn = Math.sin(a), xr = x * cs - z * sn; z = x * sn + z * cs; x = xr;
            if (!proj(x, y, z)) continue;
            ctx.globalAlpha = Math.min(1, (.3 + .7 * k) * fadeIn * (.8 + .2 * Math.sin(t * 6 + hP[i])) * .72);
            glow(spr, dpr * (2.6 + (c === 2 ? 1.6 : 0) + k * .9));
          }
        }
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, innerWidth < 760 ? 1.5 : 2);
      W = cv.width = Math.max(1, Math.round(innerWidth * dpr)); H = cv.height = Math.max(1, Math.round(innerHeight * dpr));
      FOC = Math.min(W, H * 1.15) * 1.1;
      if (reduced) draw(0, .12);
    };
    addEventListener('resize', resize); resize();

    if (reduced) { cv.style.opacity = '.45'; return; }   // one calm still frame, no animation

    const secs = ['.hero', '.pour-story', '.manifesto', '.details-section', '.final-section'].map($);
    const GATE = [1, .3, 0, .7, 1];                       // how visible the universe is per section
    if (finePointer) addEventListener('pointermove', (e) => { pxT = e.clientX / innerWidth - .5; pyT = e.clientY / innerHeight - .5; }, { passive: true });
    let us = 0, vis = 0;
    const frame = (now) => {
      requestAnimationFrame(frame);
      if (document.hidden || secs.some((s) => !s)) return;
      const vh = innerHeight, cy = vh / 2, rc = secs.map((s) => s.getBoundingClientRect());
      let target = 0; rc.forEach((r, i) => { if (r.top <= cy && r.bottom > cy) target = GATE[i]; });
      vis += (target - vis) * .06;
      if (vis < .01 && target === 0) { cv.style.opacity = '0'; return; }
      const [hero, , , det, fin] = rc;
      const h = clamp(-hero.top / hero.height), d = clamp((vh - det.top) / det.height), f = clamp((vh - fin.top) / fin.height);
      const usT = Math.max(.12 * h, d > 0 ? .12 + .46 * d : 0, f > 0 ? .58 + .42 * f : 0);
      us += (usT - us) * .08; px += (pxT - px) * .05; py += (pyT - py) * .05;
      cv.style.opacity = vis.toFixed(3);
      draw(now / 1000, us);
    };
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ the rest of the upgrade */
  const hero = $('.hero'), pour = $('.pour-story'), toTop = $('#toTop'), sm = $('#starMessage');
  const depthEls = [...document.querySelectorAll('[data-depth]')].map((el) => ({ el, d: parseFloat(el.dataset.depth) || 0, sec: el.closest('section') || el.parentElement }));
  let smKey = null, smTimer = 0, ticking = false;

  const setMessage = (txt) => {
    if (!sm || txt === smKey) return;
    const hadText = smKey !== null && smKey !== '';
    smKey = txt; sm.classList.remove('on'); clearTimeout(smTimer);
    smTimer = setTimeout(() => {
      sm.textContent = '';
      [...txt].forEach((ch, i) => { const s = document.createElement('span'); s.textContent = ch === ' ' ? '\u00a0' : ch; s.style.setProperty('--i', i); sm.appendChild(s); });
      if (txt) requestAnimationFrame(() => requestAnimationFrame(() => sm.classList.add('on')));
    }, hadText ? 360 : 0);
  };

  const onScroll = () => {
    ticking = false;
    const vh = innerHeight, cy = vh / 2;
    if (!reduced) for (const o of depthEls) {
      const r = o.sec.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) continue;
      o.el.style.setProperty('--py', ((r.top + r.height / 2 - vh / 2) * o.d).toFixed(1) + 'px');
    }
    if (toTop) toTop.classList.toggle('show', scrollY > vh * 1.2);
    let msg = '';
    if (hero && hero.getBoundingClientRect().bottom > cy && scrollY < vh * .6) msg = 'Two cups. One question.';
    else if (pour) {
      const r = pour.getBoundingClientRect();
      if (r.top <= cy && r.bottom > cy) msg = clamp(-r.top / (r.height - vh)) < .45 ? 'A little warmth, poured slowly.' : 'Room for two, and no rush.';
    }
    setMessage(msg);
  };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', request, { passive: true }); addEventListener('resize', request); onScroll();

  // desktop-only pointer tilt on the invitation card (GSAP keeps its entrance tween intact)
  const card = $('.invitation-card');
  if (card && finePointer && !reduced && window.gsap) {
    card.addEventListener('pointermove', (e) => {
      if (+gsap.getProperty(card, 'opacity') < .99) return;
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      gsap.to(card, { rotationY: x * 9, rotationX: -y * 7, transformPerspective: 900, duration: .45, ease: 'power2.out', overwrite: 'auto' });
    });
    card.addEventListener('pointerleave', () => gsap.to(card, { rotationX: 0, rotationY: 0, duration: .8, ease: 'power3.out', overwrite: 'auto' }));
  }
  if (window.gsap && window.ScrollTrigger && !reduced) {
    gsap.from('.card-meta', { opacity: 0, y: 14, stagger: .12, duration: .7, ease: 'power2.out', scrollTrigger: { trigger: '.invitation-card', start: 'top 70%', once: true } });
  }

  // "Yes": the flower blooms and the heart answers with a pulse, rings and petals
  $('#yesButton')?.addEventListener('click', () => { $('#bloom')?.classList.add('open'); burst(); });

  const cv = $('#universe');
  if (cv && cv.getContext) initUniverse(cv);
})();
