/* Smart Agri — scènes animées.
   · Couverture « Prisma » peinte sur un canvas : vidéo de fond, grain, titre « Smart Agri ».
   · Portail (principe « Coast ») : la caméra plonge dans le contre-poinçon du « A » de Agri
     et l'histoire de Salah apparaît à travers la lettre.
   · Décor vale (bords nuageux), schémas, liste d'API élastique, courbe météo, cartes, compteurs, démo. */
(() => {
  'use strict';
  const D = window.Deck;
  if (!D) return;
  const { W, H } = D;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const outExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

  // Courbe de Bézier CSS (pour reproduire exactement les easings des références).
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1;
    const bx = 3 * (x2 - x1) - cx;
    const ax = 1 - cx - bx;
    const cy = 3 * y1;
    const by = 3 * (y2 - y1) - cy;
    const ay = 1 - cy - by;
    const sx = (t) => ((ax * t + bx) * t + cx) * t;
    const sy = (t) => ((ay * t + by) * t + cy) * t;
    const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) {
        const err = sx(t) - x;
        const d = dx(t);
        if (Math.abs(err) < 1e-6 || Math.abs(d) < 1e-6) break;
        t -= err / d;
      }
      if (t < 0 || t > 1 || Math.abs(sx(t) - x) > 1e-4) {
        let lo = 0;
        let hi = 1;
        t = x;
        for (let i = 0; i < 40; i++) {
          if (sx(t) < x) lo = t;
          else hi = t;
          t = (lo + hi) / 2;
        }
      }
      return sy(t);
    };
  }
  const easeExpo = bezier(0.16, 1, 0.3, 1);
  const easeCss = bezier(0.42, 0, 0.58, 1);
  const easeDive = bezier(0.62, 0, 0.3, 1);
  // Animation CSS « alternate » : 0 → 1 → 0 …
  const pingpong = (t, period) => {
    const p = (((t / period) % 2) + 2) % 2;
    return easeCss(p < 1 ? p : 2 - p);
  };
  const make = (tag, cls, html) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html != null) node.innerHTML = html;
    return node;
  };
  const NS = 'http://www.w3.org/2000/svg';
  const svgNode = (tag, attrs = {}) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    return node;
  };
  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

  // ======================================================================
  // Décor « vale » : la vallée peinte, en calques, aux bords nuageux.
  // ======================================================================
  const VALE = {
    sky: 'vale/sky.webp',
    land: 'vale/land.webp',
    hiker: { src: 'vale/hiker.webp', w: 277, h: 720, x: 0.488, y: 0.86, hh: 0.2 },
    tufts: [
      { src: 'vale/tuft-0.webp', w: 425, h: 371, x: 0.1, y: 0.99, hh: 0.27, d: 0 },
      { src: 'vale/tuft-5.webp', w: 433, h: 325, x: 0.9, y: 0.99, hh: 0.25, d: 1.3 },
      { src: 'vale/tuft-1.webp', w: 415, h: 331, x: 0.31, y: 0.93, hh: 0.12, d: 2.1 },
      { src: 'vale/tuft-2.webp', w: 426, h: 370, x: 0.585, y: 0.885, hh: 0.085, d: 0.6 },
    ],
  };

  // Bord nuageux façon aquarelle : un bloc arrondi déformé par un bruit fractal puis flouté, utilisé
  // comme masque. Dessiné à l'aspect de la scène pour que le bruit reste rond.
  function maskFor(aspect) {
    const MH = 600;
    const MW = Math.round(Math.min(2400, Math.max(300, MH * aspect)) / 50) * 50;
    const sx = Math.max(52, MW * 0.075);
    const push = Math.round(Math.min(140, MW * 0.2));
    const blur = Math.round(Math.min(19, MW * 0.045));
    const rx = Math.min(200, Math.min(MW, MH) * 0.3);
    const svg =
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${MW} ${MH}' preserveAspectRatio='none'>` +
      "<filter id='f' x='-30%' y='-30%' width='160%' height='160%'>" +
      "<feTurbulence type='fractalNoise' baseFrequency='0.013' numOctaves='4' seed='11'/>" +
      `<feDisplacementMap in='SourceGraphic' scale='${push}' xChannelSelector='R' yChannelSelector='G'/>` +
      `<feGaussianBlur stdDeviation='${blur}'/></filter>` +
      `<rect x='${sx}' y='${MH * 0.175}' width='${MW - 2 * sx}' height='${MH * 0.735}' rx='${rx}' fill='#fff' filter='url(#f)'/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }

  function valeImg(name, cls) {
    const img = make('img', cls);
    img.alt = '';
    img.decoding = 'async';
    img.draggable = false;
    const url = D.asset(name);
    if (url) img.src = url;
    return img;
  }
  function placeCut(node, c) {
    node.style.left = `${c.x * 100}%`;
    node.style.top = `${c.y * 100}%`;
    node.style.height = `${c.hh * 100}%`;
    node.style.aspectRatio = `${c.w} / ${c.h}`;
  }
  function buildVale(root) {
    if (root.firstChild) return;
    const scene = make('div', 'vale-scene');
    const build = make('div', 'vale-build');
    const plate = make('div', 'vale-canvas');
    const sky = make('div', 'vale-par');
    sky.append(valeImg(VALE.sky, 'vale-skyimg'));
    const land = make('div', 'vale-par');
    land.append(valeImg(VALE.land, 'vale-landimg'), make('span', 'vale-mist'), make('span', 'vale-mist m2'));
    const people = make('div', 'vale-par');
    const hiker = make('div', 'vale-cut vale-hiker');
    placeCut(hiker, VALE.hiker);
    const inner = make('div', 'vale-hikerin');
    const himg = valeImg(VALE.hiker.src);
    himg.style.position = 'relative';
    inner.append(make('span', 'vale-shadow'), himg);
    hiker.append(inner);
    people.append(hiker);
    const grass = make('div', 'vale-par');
    for (const t of VALE.tufts) {
      const cut = make('div', 'vale-cut vale-tuft');
      placeCut(cut, t);
      const img = valeImg(t.src);
      img.style.animationDelay = `${-t.d}s`;
      cut.append(img);
      grass.append(cut);
    }
    plate.append(sky, land, people, grass);
    build.append(plate);
    scene.append(build);
    root.append(scene);
    const aspect = Math.round((scene.offsetWidth / Math.max(1, scene.offsetHeight)) * 8) / 8 || 2;
    const mask = maskFor(aspect);
    scene.style.setProperty('-webkit-mask-image', mask);
    scene.style.setProperty('mask-image', mask);
  }
  for (const id of ['solution', 'idee', 'fonctions', 'qualite', 'perspectives']) {
    D.scene(id, {
      init(slide) {
        $$('[data-vale]', slide).forEach(buildVale);
      },
    });
  }

  // ======================================================================
  // 01 · Couverture + portail du « A »
  // ======================================================================
  const cover = $('#cover');
  const story = $('#story');
  const film = story ? $('.film', story) : null;
  const cv = cover ? $('.cover-canvas', cover) : null;
  const g = cv ? cv.getContext('2d') : null;
  const TITLE = {
    word: 'Smart Agri',
    portal: 6, // le « A » de Agri
    words: [
      [0, 1, 2, 3, 4],
      [6, 7, 8, 9],
    ],
    weight: 500,
    family: '"Plus Jakarta Sans", Inter, system-ui, sans-serif',
    ink: '#e1e0cc',
    left: 40,
    bottom: 22,
    width: 968, // 8 colonnes sur 12 (1008 px), moins la place de l'astérisque
    max: 240,
    track: -0.07,
  };
  const FRAME = { inset: 0, radius: 32, bg: '#0b0c0a' };
  const st = { q: 0, k: 0, titleAt: 0, holeAt: Infinity, manual: false, lay: null, noise: null, noiseAt: 0, nx: 0, ny: 0, raf: 0 };

  function sizeCanvas() {
    if (!cv) return;
    const q = clamp(D.scale * (window.devicePixelRatio || 1), 1, 2);
    if (Math.abs(q - st.q) < 0.01) return;
    st.q = q;
    cv.width = Math.round(W * q);
    cv.height = Math.round(H * q);
  }

  function convexHull(points) {
    const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lower = [];
    const upper = [];
    for (const pt of p) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], pt) <= 0) lower.pop();
      lower.push(pt);
    }
    for (let i = p.length - 1; i >= 0; i--) {
      const pt = p[i];
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], pt) <= 0) upper.pop();
      upper.push(pt);
    }
    upper.pop();
    lower.pop();
    return lower.concat(upper);
  }

  // Trouve le contre-poinçon (le « trou ») d'une lettre : on la dessine en grand, on remplit le vide sous
  // sa pointe, puis on garde son enveloppe (un triangle pour le A) et le plus grand rectangle 16:9 qu'il
  // contient : c'est la fenêtre qui finira par couvrir l'écran. Tout est rendu en fractions de corps.
  function counterOf(ch, family, weight) {
    const S = 400;
    const N = S * 2;
    const ox = S * 0.5;
    const oy = S * 1.4;
    const c = document.createElement('canvas');
    c.width = N;
    c.height = N;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.font = `${weight} ${S}px ${family}`;
    x.fillText(ch, ox, oy);
    const data = x.getImageData(0, 0, N, N).data;
    const ink = (px, py) => data[(py * N + px) * 4 + 3] > 127;
    let l = N;
    let t = N;
    let r = -1;
    let b = -1;
    for (let py = 0; py < N; py++)
      for (let px = 0; px < N; px++)
        if (ink(px, py)) {
          if (px < l) l = px;
          if (px > r) r = px;
          if (py < t) t = py;
          if (py > b) b = py;
        }
    if (r < 0) return null;
    const em = (px, py) => [(px - ox) / S, (py - oy) / S];
    // Graine : sur la colonne du milieu, le premier vide sous le premier trait (sous la pointe).
    const mx = Math.round((l + r) / 2);
    let sy = t;
    while (sy < b && !ink(mx, sy)) sy++;
    while (sy < b && ink(mx, sy)) sy++;
    const inside = new Uint8Array(N * N);
    const stack = [mx, sy];
    let open = sy >= b;
    let cl = N;
    let cr = -1;
    let ct = N;
    let cb = -1;
    while (stack.length && !open) {
      const py = stack.pop();
      const px = stack.pop();
      if (px <= l || px >= r || py <= t || py >= b) {
        open = true;
        break;
      }
      const i = py * N + px;
      if (inside[i] || ink(px, py)) continue;
      inside[i] = 1;
      if (px < cl) cl = px;
      if (px > cr) cr = px;
      if (py < ct) ct = py;
      if (py > cb) cb = py;
      stack.push(px + 1, py, px - 1, py, px, py + 1, px, py - 1);
    }
    if (open || cr < cl) {
      // Pas de contre-poinçon fermé (police de secours) : petite fenêtre au milieu de la lettre.
      const cx0 = (l + r) / 2;
      const cy0 = t + (b - t) * 0.58;
      const hw = (r - l) * 0.12;
      const hh = (b - t) * 0.1;
      const box = [em(cx0 - hw, cy0 - hh), em(cx0 + hw, cy0 - hh), em(cx0 + hw, cy0 + hh), em(cx0 - hw, cy0 + hh)];
      const rh = (2 * hh) / S;
      return { hull: box, rect: { x: (cx0 - hw) / S - 0.5, y: (cy0 - hh - oy) / S, w: Math.min((2 * hw) / S, (rh * W) / H), h: rh } };
    }
    // Enveloppe convexe, agrandie de 0,02 em : le bord du trou passe sous le trait de la lettre.
    const pts = [];
    for (let py = ct; py <= cb; py++) {
      let a = -1;
      let z = -1;
      for (let px = cl; px <= cr; px++)
        if (inside[py * N + px]) {
          if (a < 0) a = px;
          z = px;
        }
      if (a >= 0) pts.push([a, py], [a, py + 1], [z + 1, py], [z + 1, py + 1]);
    }
    const hull = convexHull(pts);
    const gx = hull.reduce((s, p) => s + p[0], 0) / hull.length;
    const gy = hull.reduce((s, p) => s + p[1], 0) / hull.length;
    const pad = 0.02 * S;
    const grown = hull.map(([px, py]) => {
      const d = Math.hypot(px - gx, py - gy) || 1;
      return em(gx + (px - gx) * (1 + pad / d), gy + (py - gy) * (1 + pad / d));
    });
    // Plus grand rectangle à l'aspect de l'écran entièrement dans le vide (table des sommes + dichotomie).
    const bw = cr - cl + 1;
    const bh = cb - ct + 1;
    const sat = new Int32Array((bw + 1) * (bh + 1));
    for (let yy = 0; yy < bh; yy++) {
      let row = 0;
      for (let xx = 0; xx < bw; xx++) {
        row += inside[(ct + yy) * N + cl + xx] ? 0 : 1;
        sat[(yy + 1) * (bw + 1) + xx + 1] = sat[yy * (bw + 1) + xx + 1] + row;
      }
    }
    const blocked = (x0, y0, w, h) =>
      sat[(y0 + h) * (bw + 1) + x0 + w] - sat[y0 * (bw + 1) + x0 + w] - sat[(y0 + h) * (bw + 1) + x0] + sat[y0 * (bw + 1) + x0];
    const ratio = W / H;
    let lo = 1;
    let hi = bh;
    let best = null;
    while (lo <= hi) {
      const hh = (lo + hi) >> 1;
      const ww = Math.ceil(hh * ratio);
      let found = null;
      if (ww <= bw) {
        for (let y0 = 0; y0 + hh <= bh && !found; y0++)
          for (let x0 = 0; x0 + ww <= bw; x0++)
            if (!blocked(x0, y0, ww, hh)) {
              found = { x: x0, y: y0, w: ww, h: hh };
              break;
            }
      }
      if (found) {
        best = found;
        lo = hh + 1;
      } else hi = hh - 1;
    }
    if (!best) best = { x: Math.floor(bw / 3), y: Math.floor(bh / 2), w: 2, h: 1 };
    const [rx, ry] = em(cl + best.x, ct + best.y);
    return { hull: grown, rect: { x: rx, y: ry, w: best.w / S, h: best.h / S } };
  }

  function measureTitle() {
    const T = TITLE;
    const font = (size) => `${T.weight} ${size}px ${T.family}`;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.font = font(100);
    const n = T.word.length;
    const w100 = g.measureText(T.word).width + T.track * 100 * (n - 1);
    const F = Math.min(T.max, Math.round((T.width / w100) * 100));
    g.font = font(F);
    const track = T.track * F;
    // Position de chaque lettre : avance du préfixe (crénage compris) + approche serrée de -0,07 em.
    const xs = [];
    for (let i = 0; i < n; i++) xs.push(g.measureText(T.word.slice(0, i + 1)).width - g.measureText(T.word[i]).width + i * track);
    const m = g.measureText(T.word);
    const asc = m.actualBoundingBoxAscent;
    const desc = m.actualBoundingBoxDescent;
    const x0 = T.left + m.actualBoundingBoxLeft;
    const base = H - T.bottom - desc;
    const last = n - 1;
    const endX = x0 + xs[last] + g.measureText(T.word[last]).width;
    const cnt = counterOf(T.word[T.portal], T.family, T.weight);
    const ax = x0 + xs[T.portal];
    const hole = cnt.hull.map(([u, v]) => [ax + u * F, base + v * F]);
    const rect = { x: ax + cnt.rect.x * F, y: base + cnt.rect.y * F, w: cnt.rect.w * F, h: cnt.rect.h * F };
    st.lay = {
      F,
      xs,
      x0,
      base,
      capTop: base - asc,
      endX,
      hole,
      rect,
      cx: rect.x + rect.w / 2,
      cy: rect.y + rect.h / 2,
      full: Math.max(W / rect.w, H / rect.h) * 1.05,
    };
  }

  // Vidéo de fond de Prisma (intégrée au fichier ; l'adresse d'origine ne sert que de secours).
  // Deux lecteurs se relaient : les dernières 1,4 s de l'un se fondent dans le début de l'autre,
  // la boucle n'a donc pas de saut visible.
  const VIDEO_URL = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260405_170732_8a9ccda6-5cff-4628-b164-059c500a2b41.mp4';
  const LOOP_FADE = 1.4;
  const vid = { els: [], cur: 0, fading: false, playing: false };
  function makeVideos() {
    const src = D.asset('prisma/hero.mp4') || VIDEO_URL;
    vid.els = [0, 1].map(() => {
      const v = document.createElement('video');
      v.className = 'cover-video';
      v.muted = true;
      v.defaultMuted = true;
      v.playsInline = true;
      v.preload = 'auto';
      v.setAttribute('muted', '');
      v.setAttribute('playsinline', '');
      v.setAttribute('aria-hidden', 'true');
      v.src = src;
      cover.append(v);
      return v;
    });
  }
  function playVideo() {
    vid.playing = true;
    const a = vid.els[vid.cur];
    if (a) a.play().catch(() => {});
    if (vid.fading) vid.els[1 - vid.cur].play().catch(() => {});
  }
  function pauseVideo() {
    vid.playing = false;
    vid.els.forEach((v) => v.pause());
  }
  // Relais entre les deux lecteurs, appelé à chaque image.
  function loopVideo() {
    const a = vid.els[vid.cur];
    const b = vid.els[1 - vid.cur];
    if (!a || !vid.playing || !a.duration) return;
    if (!vid.fading && a.currentTime >= a.duration - LOOP_FADE) {
      vid.fading = true;
      b.currentTime = 0;
      b.play().catch(() => {});
    }
    if (vid.fading && (a.ended || a.currentTime >= a.duration - 0.05 || b.currentTime >= LOOP_FADE)) {
      a.pause();
      vid.cur = 1 - vid.cur;
      vid.fading = false;
    }
  }
  // object-fit: cover, comme la vidéo de Prisma.
  function drawVideo(v, alpha) {
    if (!v || v.readyState < 2 || !v.videoWidth) return false;
    const sc = Math.max(W / v.videoWidth, H / v.videoHeight);
    const w = v.videoWidth * sc;
    const h = v.videoHeight * sc;
    g.globalAlpha = alpha;
    g.drawImage(v, (W - w) / 2, (H - h) / 2, w, h);
    g.globalAlpha = 1;
    return true;
  }
  function paintVideo() {
    loopVideo();
    const a = vid.els[vid.cur];
    const b = vid.els[1 - vid.cur];
    if (!drawVideo(a, 1) && !vid.fading) {
      // Pas encore d'image : fond sombre de la vidéo.
      g.fillStyle = '#1b1712';
      g.fillRect(0, 0, W, H);
    }
    if (vid.fading) drawVideo(b, smooth(clamp(b.currentTime / LOOP_FADE, 0, 1)));
  }

  // Calques « Prisma » : dégradé noir haut/bas (30 % → 0 → 60 %) et grain en incrustation (opacité 0,7).
  function paintOverlays(now) {
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(0,0,0,0.3)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.6)');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    // Ombre douce sous la colonne de droite : les nuages y sont clairs, le texte doit rester lisible.
    g.save();
    g.translate(1310, 880);
    g.scale(1, 0.62);
    const side = g.createRadialGradient(0, 0, 0, 0, 0, 640);
    side.addColorStop(0, 'rgba(0,0,0,0.5)');
    side.addColorStop(0.55, 'rgba(0,0,0,0.26)');
    side.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = side;
    g.fillRect(-700, -700, 1400, 1400);
    g.restore();
    if (st.noise) {
      if (now - st.noiseAt > 80) {
        st.noiseAt = now;
        st.nx = Math.random() * 256;
        st.ny = Math.random() * 256;
      }
      g.save();
      g.globalCompositeOperation = 'overlay';
      g.globalAlpha = 0.7;
      g.translate(-st.nx, -st.ny);
      g.fillStyle = st.noise;
      g.fillRect(st.nx, st.ny, W, H);
      g.restore();
    }
  }

  function makeNoise() {
    const n = document.createElement('canvas');
    n.width = n.height = 256;
    const x = n.getContext('2d');
    const img = x.createImageData(256, 256);
    const r = D.rand(7);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 128 + (r() - 0.5) * 92;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return g.createPattern(n, 'repeat');
  }

  // Titre : chaque mot monte de 20 px en 0,6 s, décalés de 80 ms (WordsPullUp de Prisma).
  const wordRise = (now, wi) => easeExpo(clamp((now - st.titleAt - wi * 80) / 600, 0, 1));
  function paintTitle(now) {
    const L = st.lay;
    const T = TITLE;
    g.fillStyle = T.ink;
    g.textBaseline = 'alphabetic';
    T.words.forEach((idx, wi) => {
      const e = wordRise(now, wi);
      if (e <= 0) return;
      const dy = (1 - e) * 20;
      g.globalAlpha = e;
      g.font = `${T.weight} ${L.F}px ${T.family}`;
      for (const i of idx) g.fillText(T.word[i], L.x0 + L.xs[i], L.base + dy);
      if (wi === T.words.length - 1) {
        g.font = `${T.weight} ${Math.round(L.F * 0.31)}px ${T.family}`;
        g.fillText('*', L.endX + L.F * 0.02, L.capTop + L.F * 0.2 + dy);
      }
    });
    g.globalAlpha = 1;
  }

  function roundRect(x, y, w, h, r) {
    g.beginPath();
    if (g.roundRect) {
      g.roundRect(x, y, w, h, r);
      return;
    }
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  // k : 0 = au repos, 1 = la fenêtre du A couvre tout l'écran (transparence totale).
  function draw(now) {
    if (!st.lay || !g) return;
    const { q, k } = st;
    const L = st.lay;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    if (k >= 0.9995) return;
    const z = k * 0.7 + smooth(k) * 0.3;
    const s = Math.pow(L.full, z);
    const m = smooth(clamp(k * 1.25, 0, 1));
    const tx = L.cx + (W / 2 - L.cx) * m;
    const ty = L.cy + (H / 2 - L.cy) * m;
    const gs = Math.pow(s, 0.42); // la vidéo plonge moins vite que les lettres : profondeur
    const f = 1 - smooth(clamp(k / 0.3, 0, 1));
    const inset = FRAME.inset * f;
    g.setTransform(q, 0, 0, q, 0, 0);
    g.fillStyle = FRAME.bg;
    g.fillRect(0, 0, W, H);
    g.save();
    roundRect(inset, inset, W - 2 * inset, H - 2 * inset, FRAME.radius * f);
    g.clip();
    g.setTransform(q * gs, 0, 0, q * gs, q * (tx - L.cx * gs), q * (ty - L.cy * gs));
    paintVideo();
    g.setTransform(q, 0, 0, q, 0, 0);
    paintOverlays(now);
    g.restore();
    g.setTransform(q * s, 0, 0, q * s, q * (tx - L.cx * s), q * (ty - L.cy * s));
    // Le trou : il s'ouvre une fois le titre posé (on aperçoit alors la parcelle de Salah dans le A).
    const holeA = Math.max(clamp((now - st.holeAt) / 700, 0, 1), smooth(clamp(k / 0.06, 0, 1)));
    if (holeA > 0) {
      const dy = (1 - wordRise(now, 1)) * 20;
      g.save();
      g.globalCompositeOperation = 'destination-out';
      g.globalAlpha = holeA;
      g.beginPath();
      L.hole.forEach(([hx, hy], i) => (i ? g.lineTo(hx, hy + dy) : g.moveTo(hx, hy + dy)));
      g.closePath();
      g.fill();
      g.restore();
    }
    paintTitle(now);
  }

  function startLoop() {
    if (st.raf) return;
    const tick = (now) => {
      st.raf = requestAnimationFrame(tick);
      if (!st.manual) draw(now);
    };
    st.raf = requestAnimationFrame(tick);
  }
  function stopLoop() {
    cancelAnimationFrame(st.raf);
    st.raf = 0;
  }

  // La photo derrière la lettre est « plus profonde » : elle remonte et se resserre pendant la plongée.
  function filmTransform(k) {
    const e = k * 0.6 + smooth(k) * 0.4;
    return `translate3d(0, ${((1 - e) * H * 0.07).toFixed(1)}px, 0) scale(${(1.3 - 0.3 * e).toFixed(4)})`;
  }
  function setK(k) {
    st.k = k;
    if (film) film.style.transform = filmTransform(k);
  }
  function runK(from, to, ms) {
    return new Promise((resolve) => {
      const t0 = performance.now();
      const tick = (now) => {
        const u = clamp((now - t0) / ms, 0, 1);
        setK(lerp(from, to, easeDive(u)));
        draw(now);
        if (u < 1) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });
  }
  // L'histoire attend sous la couverture : on la voit à travers le A.
  function primeStory(reset) {
    if (!story) return;
    if (reset) D.applyStep(story, 0, -1);
    story.classList.add('is-under', 'portal-in');
    if (film) film.style.transform = filmTransform(st.k);
  }
  function restartPlate() {
    const plate = story && $('.shot-1 .plate', story);
    if (!plate) return;
    plate.style.animation = 'none';
    void plate.offsetWidth;
    plate.style.animation = '';
  }

  if (cover && g) {
    D.on('resize', () => {
      sizeCanvas();
      if (st.lay) draw(performance.now());
    });
    D.scene('cover', {
      async init() {
        sizeCanvas();
        makeVideos();
        st.noise = makeNoise();
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
        measureTitle();
      },
      enter(slide, { from }) {
        sizeCanvas();
        const back = from === story;
        const now = performance.now();
        st.titleAt = back ? now - 5000 : now + 260;
        st.holeAt = back ? now - 5000 : st.titleAt + 1150;
        setK(back ? 1 : 0);
        if (!back) primeStory(true);
        if (!from) {
          // Premier affichage : pas de fondu (l'histoire est déjà prête dessous).
          slide.classList.add('cut');
          setTimeout(() => slide.classList.remove('cut'), 60);
        }
        playVideo();
        draw(now);
        startLoop();
      },
      leave(slide) {
        stopLoop();
        pauseVideo();
        slide.classList.remove('portal');
        if (story) story.classList.remove('is-under', 'portal-in');
        if (film) film.style.transform = '';
      },
    });

    D.transition('cover>story', async (from, to) => {
      st.manual = true;
      primeStory(false);
      restartPlate();
      from.classList.add('portal');
      await runK(st.k, 1, 2700);
      to.classList.add('is-active');
      to.classList.remove('is-under');
      from.classList.remove('is-active');
      if (film) film.style.transform = '';
      await nextFrame();
      to.classList.remove('portal-in');
      st.manual = false;
    });

    D.transition('story>cover', async (from, to) => {
      st.manual = true;
      setK(1);
      draw(performance.now());
      to.classList.add('cut', 'portal', 'is-active');
      from.classList.add('is-under', 'portal-in');
      from.classList.remove('is-active');
      await nextFrame();
      to.classList.remove('cut');
      await runK(1, 0, 2200);
      to.classList.remove('portal');
      st.manual = false;
    });
  }

  // ======================================================================
  // Schémas : tracés qui se dessinent (longueur normalisée à 1).
  // ======================================================================
  $$('.archi-wires path, .erd-links path').forEach((p) => p.setAttribute('pathLength', '1'));

  // ======================================================================
  // 09 · API REST : trois groupes de routes, chaque ligne montée sur un ressort.
  // ======================================================================
  const ROUTES = [
    [
      [['POST'], '/api/auth/register', 'inscription (mot de passe haché)'],
      [['POST'], '/api/auth/login', 'connexion → jeton JWT'],
      [['GET', 'PUT'], '/api/auth/profile', 'consulter · modifier son profil'],
      [['GET', 'POST'], '/api/parcelles', 'mes parcelles · en créer une'],
      [['GET', 'PUT', 'DELETE'], '/api/parcelles/:id', 'détail · modifier · supprimer'],
      [['GET'], '/api/parcelles/:id/rentabilite', 'revenus − dépenses'],
    ],
    [
      [['GET', 'POST'], '/api/parcelles/:parcelleId/cultures', 'lister · ajouter'],
      [['PUT', 'DELETE'], '/api/parcelles/:parcelleId/cultures/:id', 'modifier · supprimer'],
      [['GET', 'POST'], '/api/parcelles/:parcelleId/interventions', 'lister · ajouter'],
      [['PUT', 'DELETE'], '/api/parcelles/:parcelleId/interventions/:id', 'modifier · supprimer'],
      [['GET', 'POST'], '/api/parcelles/:parcelleId/recoltes', 'lister · ajouter'],
      [['PUT', 'DELETE'], '/api/parcelles/:parcelleId/recoltes/:id', 'modifier · supprimer'],
      [['GET', 'POST'], '/api/parcelles/:parcelleId/depenses', 'lister · ajouter'],
      [['PUT', 'DELETE'], '/api/parcelles/:parcelleId/depenses/:id', 'modifier · supprimer'],
    ],
    [
      [['GET'], '/api/meteo/:parcelleId/current', 'météo actuelle'],
      [['GET'], '/api/meteo/:parcelleId/forecast', 'prévisions 5 jours'],
      [['GET'], '/api/meteo/:parcelleId/alerts', 'alertes de la parcelle'],
      [['GET'], '/api/meteo/alerts/all', 'toutes mes alertes'],
      [['GET'], '/api/meteo/alerts/history', 'historique des alertes'],
      [['GET'], '/api/dashboard/stats', 'indicateurs'],
      [['GET'], '/api/dashboard/recoltes-evolution', 'récoltes sur 12 mois'],
      [['GET'], '/api/dashboard/depenses-repartition', 'dépenses par catégorie'],
      [['GET'], '/api/dashboard/rentabilite-parcelles', 'comparaison des parcelles'],
      [['GET'], '/api/dashboard/recent-activity', 'activité récente'],
      [['GET'], '/api/export/rentabilite-csv', 'export CSV'],
      [['GET'], '/api/export/interventions-csv', 'export CSV'],
      [['GET'], '/api/admin/users', 'admin · comptes'],
      [['PUT'], '/api/admin/users/:id/role', 'admin · changer un rôle'],
      [['DELETE'], '/api/admin/users/:id', 'admin · supprimer un compte'],
      [['GET'], '/api/admin/stats', 'admin · statistiques'],
      [['GET'], '/api/health', 'état du serveur (public)'],
    ],
  ];
  const apiSlide = $('#api');
  const apiList = apiSlide ? $('[data-api-list]', apiSlide) : null;
  const api = { rows: [], raf: 0, group: -1 };
  if (apiList) {
    const LIST_H = 700;
    ROUTES.forEach((group, gi) => {
      const pitch = Math.min(58, LIST_H / group.length);
      const top0 = (LIST_H - pitch * group.length) / 2;
      group.forEach(([methods, path, label], ri) => {
        const row = make('div', 'api-row');
        const badges = methods.map((m) => `<span class="m m-${m === 'DELETE' ? 'del' : m.toLowerCase()}">${m}</span>`).join('');
        const code = path.replace(/(:[a-zA-Z]+)/g, '<i>$1</i>');
        row.innerHTML = `<span class="ms">${badges}</span><code>${code}</code><em>${label}</em>`;
        row.style.top = `${Math.round(top0 + ri * pitch)}px`;
        row.style.opacity = '0';
        apiList.append(row);
        api.rows.push({ el: row, g: gi, i: ri, x: 160, v: 0, o: 0, vo: 0, tx: 160, to: 0, at: 0 });
      });
    });
  }
  function apiShow(gi, instant) {
    const now = performance.now();
    api.group = gi;
    for (const r of api.rows) {
      if (r.g === gi) {
        if (r.o < 0.05 || instant) {
          r.x = instant ? 0 : 170;
          r.v = 0;
          r.o = instant ? 1 : 0;
        }
        r.tx = 0;
        r.to = 1;
        r.at = now + (instant ? 0 : 120 + r.i * 42);
      } else {
        r.tx = r.o > 0.05 ? -110 : 170;
        r.to = 0;
        r.at = now + r.i * 18;
      }
    }
    apiLoop();
  }
  function apiLoop() {
    if (api.raf) return;
    let prev = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.033, (now - prev) / 1000);
      prev = now;
      let moving = false;
      for (const r of api.rows) {
        if (now >= r.at) {
          // ressort un peu souple (léger dépassement) pour la position, plus ferme pour l'opacité
          const a = -210 * (r.x - r.tx) - 19 * r.v;
          r.v += a * dt;
          r.x += r.v * dt;
          const ao = -260 * (r.o - r.to) - 34 * r.vo;
          r.vo += ao * dt;
          r.o += r.vo * dt;
        }
        const settled = Math.abs(r.x - r.tx) < 0.3 && Math.abs(r.v) < 2 && Math.abs(r.o - r.to) < 0.01;
        if (settled) {
          r.x = r.tx;
          r.v = 0;
          r.o = r.to;
          r.vo = 0;
        } else moving = true;
        const ab = clamp(r.v * 0.012, -6, 6);
        r.el.style.transform = `translate3d(${r.x.toFixed(2)}px,0,0)`;
        r.el.style.opacity = clamp(r.o, 0, 1).toFixed(3);
        r.el.style.textShadow = Math.abs(ab) > 0.25 ? `${ab.toFixed(2)}px 0 rgba(255,70,110,.55), ${(-ab).toFixed(2)}px 0 rgba(70,200,255,.55)` : '';
      }
      api.raf = moving ? requestAnimationFrame(tick) : 0;
    };
    api.raf = requestAnimationFrame(tick);
  }
  if (apiSlide) {
    D.scene('api', {
      enter(slide, { step }) {
        for (const r of api.rows) {
          r.x = 170;
          r.v = 0;
          r.o = 0;
          r.vo = 0;
        }
        apiShow(clamp(step || 0, 0, 2));
        countUp(slide);
      },
      step(slide, n) {
        if (D.index === D.slides.indexOf(slide)) apiShow(clamp(n, 0, 2));
      },
    });
  }

  // ======================================================================
  // Compteurs (data-count) : de 0 à la valeur à l'entrée de la slide.
  // ======================================================================
  function countUp(slide) {
    $$('[data-count]', slide).forEach((node, i) => {
      const target = Number(node.dataset.count);
      const t0 = performance.now() + 450 + i * 120;
      node.textContent = '0';
      const run = (now) => {
        const u = clamp((now - t0) / 1300, 0, 1);
        node.textContent = String(Math.round(target * outExpo(u)));
        if (u < 1) requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    });
  }
  D.scene('qualite', { enter: (slide) => countUp(slide) });

  // ======================================================================
  // 11 · Courbe de température (données de démonstration identiques à la démo enregistrée).
  // ======================================================================
  const chart = $('[data-temp-chart]');
  if (chart) {
    const VW = 900;
    const VH = 382;
    const M = { l: 58, r: 14, t: 12, b: 40 };
    const t0h = 16; // lundi 14 décembre, 16:00
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const abs = t0h + 3 * i;
      const day = Math.floor(abs / 24);
      const hour = abs % 24;
      let v = 8.5 + 6 * Math.sin((2 * Math.PI * (hour - 9)) / 24);
      if (day === 2 && hour >= 1 && hour <= 8) v -= 5.5; // nuit de gel : mercredi
      pts.push({ h: 3 * i, v: v - 0.6, day, hour });
    }
    const vmin = -6;
    const vmax = 22;
    const px = (h) => M.l + (h / 72) * (VW - M.l - M.r);
    const py = (v) => M.t + ((vmax - v) / (vmax - vmin)) * (VH - M.t - M.b);
    chart.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
    const defs = svgNode('defs');
    const lg = svgNode('linearGradient', { id: 'tempFill', x1: '0', y1: '0', x2: '0', y2: '1' });
    lg.append(svgNode('stop', { offset: '0', 'stop-color': '#16a34a', 'stop-opacity': '0.22' }), svgNode('stop', { offset: '1', 'stop-color': '#16a34a', 'stop-opacity': '0' }));
    const cp = svgNode('clipPath', { id: 'belowFrost' });
    cp.append(svgNode('rect', { x: M.l, y: py(2), width: VW - M.l - M.r, height: VH - M.b - py(2) }));
    defs.append(lg, cp);
    chart.append(defs);
    for (const v of [-5, 0, 5, 10, 15, 20]) {
      chart.append(svgNode('line', { class: 'axis', x1: M.l, x2: VW - M.r, y1: py(v), y2: py(v) }));
      const label = svgNode('text', { class: 'tick', x: M.l - 10, y: py(v) + 4, 'text-anchor': 'end' });
      label.textContent = `${v < 0 ? '−' : ''}${Math.abs(v)} °C`;
      chart.append(label);
    }
    // Minuit de chaque jour : un trait ; le nom du jour est centré sur sa portion de courbe.
    const days = ['lun.', 'mar.', 'mer.', 'jeu.'];
    for (let d = 1; d <= 3; d++) {
      const x = px(d * 24 - t0h);
      chart.append(svgNode('line', { class: 'axis', x1: x, x2: x, y1: M.t, y2: VH - M.b + 6 }));
    }
    for (let d = 0; d <= 3; d++) {
      const from = Math.max(0, d * 24 - t0h);
      const to = Math.min(72, (d + 1) * 24 - t0h);
      const label = svgNode('text', { class: 'tick', x: px((from + to) / 2), y: VH - M.b + 24, 'text-anchor': 'middle' });
      label.textContent = `${days[d]} ${14 + d}`;
      chart.append(label);
    }
    // Courbe lissée (Catmull-Rom → Bézier)
    const P = pts.map((p) => [px(p.h), py(p.v)]);
    let d = `M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`;
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[i - 1] || P[i];
      const p1 = P[i];
      const p2 = P[i + 1];
      const p3 = P[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)}, ${c2[0].toFixed(1)} ${c2[1].toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    const last = P[P.length - 1];
    chart.append(svgNode('path', { class: 'area', d: `${d} L${last[0]} ${VH - M.b} L${P[0][0]} ${VH - M.b} Z` }));
    chart.append(svgNode('path', { class: 'cold', d: `${d} L${last[0]} ${py(2)} L${P[0][0]} ${py(2)} Z`, 'clip-path': 'url(#belowFrost)' }));
    chart.append(svgNode('line', { class: 'thr', x1: M.l, x2: VW - M.r, y1: py(2), y2: py(2) }));
    // Étiquette du seuil sous le pic de mardi après-midi : la courbe est loin au-dessus.
    const thr = svgNode('text', { class: 'thr-label', x: px(23), y: py(2) - 9, 'text-anchor': 'middle' });
    thr.textContent = 'seuil de gel · 2 °C';
    chart.append(thr);
    chart.append(svgNode('path', { class: 'curve', d, pathLength: '1' }));
    const min = pts.reduce((a, b) => (b.v < a.v ? b : a));
    chart.append(svgNode('circle', { class: 'min-dot', cx: px(min.h), cy: py(min.v), r: 8 }));
    const ml = svgNode('text', { class: 'min-label', x: px(min.h) + 14, y: py(min.v) + 5 });
    ml.textContent = `${min.v < 0 ? '−' : ''}${Math.abs(min.v).toFixed(1).replace('.', ',')} °C · mer. 04:00`;
    chart.append(ml);
    // L'alerte se place au-dessus du creux.
    const card = chart.parentElement;
    const pop = $('.alert-pop', card);
    const head = $('.chart-title', card);
    if (pop && head) {
      // Le <svg> n'a pas d'offsetLeft : on le situe d'après le titre qui le précède (marge de 14 px).
      const scale = 848 / VW;
      const svgLeft = head.offsetLeft;
      const svgTop = head.offsetTop + head.offsetHeight + 14;
      const left = clamp(svgLeft + px(min.h) * scale - 235, 20, 900 - 20 - 470);
      pop.style.left = `${Math.round(left)}px`;
      pop.style.top = `${Math.round(svgTop + 2)}px`;
    }
  }

  // ======================================================================
  // 12 · Les dix cartes sont distribuées depuis le bas de l'écran.
  // ======================================================================
  D.scene('fonctions', {
    init(slide) {
      const deal = $('.deal', slide);
      if (!deal) return;
      const r = D.rand(1210);
      const ox = 800 - deal.offsetLeft;
      const oy = 1010 - deal.offsetTop;
      $$('.fcard', deal).forEach((card) => {
        card.style.setProperty('--dx', `${Math.round(ox - (card.offsetLeft + card.offsetWidth / 2))}px`);
        card.style.setProperty('--dy', `${Math.round(oy - (card.offsetTop + card.offsetHeight / 2))}px`);
        card.style.setProperty('--rot', `${Math.round((r() - 0.5) * 36)}deg`);
      });
    },
  });

  // ======================================================================
  // 18 · Démo : les captures dérivent en 3D (angle d'or), boucle sans fin.
  // ======================================================================
  const demo = { raf: 0, t0: 0 };
  D.scene('demo', {
    enter(slide) {
      const imgs = $$('.fly img', slide);
      const n = imgs.length;
      demo.t0 = performance.now();
      cancelAnimationFrame(demo.raf);
      const PERIOD = 30000;
      const tick = (now) => {
        demo.raf = requestAnimationFrame(tick);
        imgs.forEach((img, i) => {
          const u = (i / n + (now - demo.t0) / PERIOD) % 1;
          const a = i * 2.39996;
          const rx = 360 + 150 * (i % 3);
          const ry = 190 + 60 * (i % 2);
          const x = Math.cos(a) * rx + 260;
          const y = Math.sin(a) * ry;
          const z = lerp(-2600, 620, u);
          const o = smooth(clamp(u / 0.16, 0, 1)) * (1 - smooth(clamp((u - 0.84) / 0.16, 0, 1)));
          img.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${(-x * 0.018).toFixed(2)}deg) rotateX(${(y * 0.02).toFixed(2)}deg)`;
          img.style.opacity = (o * 0.92).toFixed(3);
          img.style.zIndex = String(Math.round(z + 3000));
        });
      };
      demo.raf = requestAnimationFrame(tick);
    },
    leave() {
      cancelAnimationFrame(demo.raf);
      demo.raf = 0;
    },
  });
})();
