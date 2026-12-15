/* Smart Agri — dernière slide « Merci » : portage sans React de Cloud Ledge Hero.
   Le grand mot en italique est posé dans le ciel, entre les calques : la mer de nuages derrière,
   la falaise, le poteau et ses fils devant. Construction en temps (« beats »), lettres qui
   s'allument au passage de la lumière (pointeur, ou balayage lent quand personne ne pointe). */
(() => {
  'use strict';
  const D = window.Deck;
  const slide = document.getElementById('merci');
  if (!D || !slide) return;
  const { W, H } = D;
  const root = slide.querySelector('[data-ledge]');
  const sky = root.querySelector('.cle-sky');
  const land = root.querySelector('.cle-land');
  const landIn = root.querySelector('.cle-landin');
  const wordLayer = root.querySelector('.cle-wordlayer');
  const eyebrow = root.querySelector('.cle-eyebrow');
  const word = root.querySelector('.cle-word');
  const side = root.querySelector('.cle-side');
  const foot = root.querySelector('.cle-foot');
  const glow = root.querySelector('.cle-glow');
  const mist = root.querySelector('.cle-mist');

  // ---------------------------------------------------------------- mise en page (reprise telle quelle)
  const ART_W = 1536;
  const ART_H = 1024;
  const BLEED = 28;
  /** Premier pixel de terre (sur 1024) dans chacune des 48 colonnes de la falaise détourée. */
  const LAND = [
    611, 602, 584, 575, 566, 558, 521, 505, 490, 477, 476, 475, 355, 333, 340, 533, 549, 557, 578, 589, 589, 585, 573, 572, 582, 605, 607,
    625, 633, 639, 643, 638, 644, 653, 673, 743, 823, 839, 869, 958, 978, 1008, 1024, 1024, 1024, 1024, 1024, 1024,
  ];
  const LAPTOP = { x: 634, y: 686 };
  const POLE_COLS = [12, 13, 14];
  const TEXT_GAP = 14;
  const BEAT = { sky: 0, land: 0.35, eyebrow: 0.7, word: 1.0, glow: 1.35, blurb: 1.7, cta: 2.05, chrome: 2.4 };
  const LETTER_STEP = 0.06;
  const INK = [239, 231, 216];
  const WARM = [255, 196, 128];
  const WORD = 'Merci';

  // La peinture couvre la carte (plus une marge) et descend tant que la terre passe sous un texte ;
  // seul le poteau a le droit de monter devant le mot, jusqu'à sa mi-hauteur.
  function artBox(w, h, text, footLine) {
    const cover = Math.max((w + 2 * BLEED) / ART_W, (h + 2 * BLEED) / ART_H);
    const col = ART_W / LAND.length;
    let drop = 0;
    let s = cover;
    let x = 0;
    let y = 0;
    const place = () => {
      s = Math.max(cover, (h + 2 * BLEED + drop) / ART_H);
      y = h + BLEED + drop - ART_H * s;
      x = (w - ART_W * s) / 2;
      x = Math.min(-BLEED, Math.max(w + BLEED - ART_W * s, x));
    };
    place();
    for (let pass = 0; pass < 60; pass++) {
      let need = 0;
      text.forEach((t, k) => {
        const i0 = Math.max(0, Math.floor((t.l - x) / s / col));
        const i1 = Math.min(LAND.length - 1, Math.floor((t.r - x) / s / col));
        for (let i = i0; i <= i1; i++) {
          const floor = k === 0 && POLE_COLS.indexOf(i) >= 0 ? t.t + (t.b - t.t) * 0.5 : t.b + TEXT_GAP;
          need = Math.max(need, floor - (y + LAND[i] * s));
        }
      });
      if (need < 0.5) break;
      drop += need;
      place();
    }
    const maxDrop = drop - Math.max(0, y + LAPTOP.y * s - footLine);
    if (maxDrop < drop) {
      drop = Math.max(0, maxDrop);
      place();
    }
    return { s, x, y, w: ART_W * s, h: ART_H * s };
  }
  const lift = (d) => Math.exp(-d * d * 1.6);
  const easeFor = (dt, k) => 1 - Math.pow(1 - k, Math.min(dt, 64) / 16.67);
  const mix = (t) => `rgb(${INK.map((v, i) => Math.round(v + (WARM[i] - v) * t)).join(',')})`;
  const beat = (node, s, rise, fade) => {
    if (!node) return;
    node.classList.add('cle-in');
    if (fade) node.classList.add('cle-fade');
    node.style.setProperty('--d', `${s.toFixed(2)}s`);
    if (rise) node.style.setProperty('--rise', rise);
  };

  // ---------------------------------------------------------------- construction
  const letters = [];
  word.textContent = '';
  [...WORD].forEach((ch, i) => {
    const outer = document.createElement('span');
    outer.className = 'cle-ch';
    outer.setAttribute('aria-hidden', 'true');
    beat(outer, BEAT.word + i * LETTER_STEP, '0.32em');
    const inner = document.createElement('span');
    inner.className = 'cle-ci';
    inner.textContent = ch;
    outer.append(inner);
    word.append(outer);
    letters.push(inner);
  });
  beat(sky.querySelector('img'), BEAT.sky, null, true);
  beat(mist, BEAT.sky + 0.5, null, true);
  beat(eyebrow, BEAT.eyebrow);
  beat(landIn, BEAT.land, '44px');
  beat(glow, BEAT.glow, null, true);
  beat(side.querySelector('.cle-blurb'), BEAT.blurb);
  beat(side.querySelector('.cle-cta'), BEAT.cta);
  [...foot.children].forEach((node, i) => beat(node, BEAT.chrome + 0.1 * (i + 1)));

  // Position d'un élément dans la scène 1600 × 900 (indépendante de la mise à l'échelle).
  function rectOf(node) {
    let l = 0;
    let t = 0;
    for (let n = node; n && n !== slide; n = n.offsetParent) {
      l += n.offsetLeft;
      t += n.offsetTop;
    }
    return { l, t, r: l + node.offsetWidth, b: t + node.offsetHeight };
  }
  function layout() {
    const wr = rectOf(word);
    const er = rectOf(eyebrow);
    // grille d'origine : le bloc de droite a son bas aligné sur le bas du mot
    side.style.top = `${Math.round(wr.b - side.offsetHeight)}px`;
    const sr = rectOf(side);
    const fr = rectOf(foot);
    const box = artBox(W, H, [wr, er, sr], (fr.t + fr.b) / 2);
    for (const layer of [sky, land]) {
      layer.style.left = `${box.x.toFixed(1)}px`;
      layer.style.top = `${box.y.toFixed(1)}px`;
      layer.style.width = `${box.w.toFixed(1)}px`;
      layer.style.height = `${box.h.toFixed(1)}px`;
    }
    const d = 520 * box.s;
    glow.style.left = `${(LAPTOP.x * box.s - d / 2).toFixed(1)}px`;
    glow.style.top = `${(LAPTOP.y * box.s - d / 2).toFixed(1)}px`;
    glow.style.width = `${d.toFixed(1)}px`;
    glow.style.height = `${d.toFixed(1)}px`;
  }

  // ---------------------------------------------------------------- lumière et parallaxe
  const pointer = { x: W / 2, y: H / 2, tx: W / 2, ty: H / 2, inside: false, last: -1e9 };
  const isHere = () => D.slides[D.index] === slide;
  D.stage.addEventListener('pointermove', (e) => {
    if (!isHere() || e.pointerType === 'touch') return;
    const r = D.stage.getBoundingClientRect();
    const s = D.scale || 1;
    if (!pointer.inside) {
      pointer.x = W / 2;
      pointer.y = H / 2;
    }
    pointer.tx = (e.clientX - r.left) / s;
    pointer.ty = (e.clientY - r.top) / s;
    pointer.inside = true;
    pointer.last = performance.now();
  });
  D.stage.addEventListener('pointerleave', () => {
    pointer.inside = false;
    pointer.tx = pointer.x;
    pointer.ty = pointer.y;
  });

  let raf = 0;
  function run() {
    cancelAnimationFrame(raf);
    const k = letters.map(() => 0);
    let centres = [];
    let wordBox = { l: 0, r: 0, cy: 0, h: 1 };
    let measured = false;
    const start = performance.now();
    let prev = start;
    const measure = () => {
      const base = rectOf(word);
      centres = letters.map((el) => {
        const outer = el.parentElement;
        return base.l + outer.offsetLeft + outer.offsetWidth / 2;
      });
      const a = letters[0].parentElement;
      const b = letters[letters.length - 1].parentElement;
      wordBox = { l: base.l + a.offsetLeft, r: base.l + b.offsetLeft + b.offsetWidth, cy: base.t + a.offsetTop + a.offsetHeight / 2, h: a.offsetHeight };
      measured = true;
    };
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = now - prev;
      prev = now;
      if (!measured && now - start > 2800) measure();
      const p = pointer;
      const e = easeFor(dt, 0.07);
      p.x += (p.tx - p.x) * e;
      p.y += (p.ty - p.y) * e;
      const ax = p.inside ? (p.x / W) * 2 - 1 : 0;
      const ay = p.inside ? (p.y / H) * 2 - 1 : 0;
      sky.style.transform = `translate3d(${(-ax * 6).toFixed(2)}px,${(-ay * 4).toFixed(2)}px,0)`;
      wordLayer.style.transform = `translate3d(${(-ax * 11).toFixed(2)}px,${(-ay * 6).toFixed(2)}px,0)`;
      land.style.transform = `translate3d(${(-ax * 20).toFixed(2)}px,${(-ay * 11).toFixed(2)}px,0)`;
      if (!measured) return;
      let lx = -1e9;
      let strength = 0;
      if (p.inside && now - p.last < 3000) {
        lx = p.x;
        const dy = Math.abs(p.y - wordBox.cy) / (wordBox.h * 1.6);
        strength = Math.max(0, 1 - dy * dy);
      } else {
        const t = ((now - start - 2800) % 9000) / 3600;
        if (t >= 0 && t <= 1) {
          const s = t * t * (3 - 2 * t);
          const span = wordBox.r - wordBox.l;
          lx = wordBox.l - span * 0.15 + s * span * 1.3;
          strength = 0.85 * Math.sin(Math.PI * t);
        }
      }
      const ke = easeFor(dt, 0.09);
      letters.forEach((el, i) => {
        const d = (centres[i] - lx) / (wordBox.h * 0.9);
        const target = lx < -1e8 ? 0 : lift(d) * strength;
        k[i] += (target - k[i]) * ke;
        const v = k[i] < 0.002 ? 0 : k[i];
        const dir = d > 0 ? 1 : -1;
        el.style.transform = v ? `translateY(${(-v * 0.075).toFixed(4)}em) rotate(${(dir * v * 3.2).toFixed(3)}deg)` : '';
        el.style.color = v ? mix(v * 0.9) : '';
        el.style.fontVariationSettings = v ? `'opsz' 144, 'SOFT' ${(v * 100).toFixed(1)}, 'WONK' 1` : '';
      });
    };
    raf = requestAnimationFrame(tick);
  }

  D.scene('merci', {
    init() {
      layout();
    },
    enter() {
      run();
    },
    leave() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  });
})();
