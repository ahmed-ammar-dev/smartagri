/* Smart Agri — l'histoire de Salah et ses papiers.
   · 32 feuilles manuscrites (générées, toujours les mêmes) : elles jaillissent du carnet (histoire),
     restent éparpillées, floues, derrière le constat, puis se rangent dans les modules (solution).
   · Plans de l'histoire : fondus, coupe franche et secousse pour la colère.
   · Images de l'histoire : presentation/assets/story/s1…s4 si elles existent, sinon des peintures
     générées ici (en attendant les images définitives). */
(() => {
  'use strict';
  const D = window.Deck;
  if (!D) return;
  const { W, H } = D;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const outCubic = (t) => 1 - Math.pow(1 - t, 3);
  const outQuart = (t) => 1 - Math.pow(1 - t, 4);

  // ======================================================================
  // Les papiers
  // ======================================================================
  const SIZE = { lined: [230, 290], receipt: [170, 250], note: [165, 160], grid: [250, 210], kraft: [190, 130], cal: [180, 210] };
  const CATS = ['parcelles', 'cultures', 'interventions', 'recoltes', 'depenses', 'meteo'];
  const S = (txt) => `<span class="strike">${txt}</span>`;
  const PAPERS = [
    { t: 'lined', c: 'interventions', ink: `Arrosage\nparcelle nord\n${S('juin')} juillet ?\n… ou août ?`, stain: 1 },
    { t: 'receipt', c: 'depenses', head: 'QUINCAILLERIE\nEL AMEN · SFAX', ink: 'Pompe 1,5 CV\n  1 x     480,000\nTuyau PE 32\n  50 m     95,500\n\nTOTAL     575,500 DT' },
    { t: 'note', c: 'meteo', ink: 'Gel annoncé ?\ncouvrir les\nplants !!' },
    { t: 'grid', c: 'parcelles', ink: 'Parcelle nord', sketch: 'nord' },
    { t: 'kraft', c: 'interventions', ink: 'Engrais :\n3 sacs NPK\n(quand ?)' },
    { t: 'cal', c: 'interventions', month: 'AOÛT', day: '12', note: 'arroser ?' },
    { t: 'lined', c: 'interventions', ink: 'Traitement\ncuivre 2,5 L/ha\noliviers nord\n+ sud ?' },
    { t: 'receipt', c: 'depenses', head: 'STATION AGIL\nROUTE DE GABÈS', ink: 'Gasoil\n 60,00 L x 2,050\n\nTOTAL     123,000 DT' },
    { t: 'receipt', c: 'recoltes', head: 'HUILERIE SFAX\nBON DE PESÉE', ink: 'Olives   1 240 kg\nRendement    21 %\nPrix/kg     1,900\n\nNET     2 356,000 DT' },
    { t: 'note', c: 'cultures', ink: 'Semis tomates\nCap Bon\n15/03 ?' },
    { t: 'lined', c: 'cultures', ink: 'Blé dur Béja\nsemis : nov.\nrécolte : juin\n(à vérifier)' },
    { t: 'kraft', c: 'depenses', ink: 'Taille : 4 jours\n× 45 DT\n= ???' },
    { t: 'note', c: 'interventions', ink: 'Taille\noliviers\nfin janvier' },
    { t: 'grid', c: 'parcelles', ink: 'Palmeraie · 4 ha', sketch: 'palm' },
    { t: 'lined', c: 'recoltes', ink: 'Récolte dattes\nDeglet Nour\n~ 800 kg ?\nprix : ?', stain: 1 },
    { t: 'receipt', c: 'depenses', head: 'PHYTO-SUD\nENGRAIS · SEMENCES', ink: 'NPK 15-15-15\n 3 x 50 kg  210,000\nCuivre 2,5 L  38,500\n\nTOTAL     248,500 DT' },
    { t: 'cal', c: 'meteo', month: 'JUIL.', day: '28', note: 'canicule !' },
    { t: 'note', c: 'depenses', ink: 'Payer la\nfacture\npompe !!' },
    { t: 'kraft', c: 'cultures', ink: 'Chemlali\n120 pieds\n(+ 8 morts ?)' },
    { t: 'lined', c: 'interventions', ink: 'Désherbage\nrangs 3 à 7\nfait ?\npas fait ?' },
    { t: 'note', c: 'meteo', ink: 'Pluie\nmardi ?\n→ pas traiter' },
    { t: 'receipt', c: 'recoltes', head: 'MARCHÉ DE GROS\nNABEUL', ink: 'Tomates   640 kg\n   x 1,200\n\nTOTAL     768,000 DT' },
    { t: 'lined', c: 'depenses', ink: `Dépenses août :\npompe 480\ngasoil 123\n${S('total')} ???` },
    { t: 'grid', c: 'parcelles', ink: 'Maraîchage 2,5 ha', sketch: 'serre' },
    { t: 'kraft', c: 'interventions', ink: 'Labour\nparcelle sud\n(mars ?)' },
    { t: 'note', c: 'cultures', ink: 'Récolte\nprévue :\n???' },
    { t: 'lined', c: 'meteo', ink: 'Météo :\n42° le 3 août\nles arbres\nsouffrent…', stain: 1 },
    { t: 'cal', c: 'interventions', month: 'SEPT.', day: '02', note: 'traitement' },
    { t: 'note', c: 'recoltes', ink: 'Qualité ?\nbonne…\nmoyenne ?' },
    { t: 'kraft', c: 'depenses', ink: 'Électricité\npompage\n86,300 DT' },
    { t: 'lined', c: 'parcelles', ink: 'Sol sableux\nau nord,\nlimoneux\nau sud ?' },
    { t: 'note', c: 'interventions', ink: 'ARROSER\nlundi !!' },
  ];

  const TXT = 'style="fill:#1d3a7a;stroke:none;font:600 19px Caveat, cursive"';
  function sketch(kind) {
    const dots = [];
    if (kind === 'nord') {
      for (let y = 44; y <= 120; y += 15)
        for (let x = 36 + ((y / 15) % 2) * 8; x <= 176; x += 18) if (x > 22 + (y - 30) * 0.08 && x < 168 + (y - 14) * 0.3) dots.push(`<circle cx="${x}" cy="${y}" r="2.6"/>`);
      return `<svg viewBox="0 0 210 150"><path d="M14 30 L170 14 L198 118 L28 136 Z"/>${dots.join('')}<path d="M190 44 V20 M184 28 L190 20 L196 28"/><text x="185" y="60" ${TXT}>N</text><text x="70" y="100" ${TXT}>12,5 ha</text></svg>`;
    }
    if (kind === 'palm') {
      for (let y = 50; y <= 118; y += 22)
        for (let x = 40; x <= 170; x += 26) dots.push(`<path d="M${x} ${y} l-7 -6 M${x} ${y} l7 -6 M${x} ${y} l0 -9 M${x} ${y} l-8 1 M${x} ${y} l8 1"/>`);
      return `<svg viewBox="0 0 210 150"><path d="M18 26 H192 V132 H18 Z"/>${dots.join('')}<circle cx="178" cy="40" r="7"/><text x="146" y="70" ${TXT}>puits</text></svg>`;
    }
    return `<svg viewBox="0 0 210 150"><path d="M12 22 L196 30 L188 134 L20 126 Z"/><path d="M40 40 L36 118 M64 41 L61 119 M88 42 L86 120 M112 43 L111 121"/><rect x="132" y="48" width="48" height="66" rx="18"/><text x="134" y="88" ${TXT}>serre</text><path d="M24 144 C 60 132, 90 150, 130 140"/></svg>`;
  }
  function paperHTML(p, rnd) {
    if (p.t === 'receipt') return `<b>${p.head.replace(/\n/g, '<br>')}</b><p class="ink">${p.ink}</p>`;
    if (p.t === 'cal') return `<div class="cal-head">${p.month}</div><div class="cal-day">${p.day}</div><i class="cal-ring"></i><span class="cal-note">${p.note}</span>`;
    if (p.t === 'grid') return `<p class="ink">${p.ink}</p>${sketch(p.sketch)}`;
    const stain = p.stain ? `<i class="stain" style="left:${Math.round(rnd() * 120)}px;top:${Math.round(120 + rnd() * 110)}px"></i>` : '';
    return `<p class="ink">${p.ink.replace(/\n/g, '<br>')}</p>${stain}`;
  }

  // Positions finales : réparties sur les bords (le centre reste libre pour le visage de Salah,
  // la question de la slide « solution » et les sous-titres).
  function layout() {
    const r = D.rand(140826);
    const placed = [];
    // rad : demi-diagonale de la feuille (elle tourne jusqu'à ±28°), pour juger de son emprise réelle.
    const free = (x, y, rad) => {
      const ex = (x - 800) / (430 + rad * 0.25);
      const ey = (y - 430) / (250 + rad * 0.25);
      if (ex * ex + ey * ey < 1) return false;
      // Bande des sous-titres (bas de l'écran, au centre) : aucune feuille ne doit la recouvrir.
      if (Math.abs(x - 800) < 520 + rad * 0.6 && y + rad * 0.75 > 712) return false;
      return true;
    };
    return PAPERS.map((p) => {
      const [w, h] = SIZE[p.t];
      const rad = 0.5 * Math.hypot(w, h) * 0.92;
      let best = null;
      for (let found = 0, tries = 0; found < 42 && tries < 4000; tries++) {
        const x = -40 + r() * (W + 80);
        const y = -30 + r() * (H + 60);
        if (!free(x, y, rad)) continue;
        found++;
        let d = 1e9;
        for (const q of placed) d = Math.min(d, Math.hypot(q.x - x, (q.y - y) * 1.2));
        if (!best || d > best.d) best = { x, y, d };
      }
      placed.push(best);
      return { x: best.x, y: best.y, rot: (r() - 0.5) * 56, s: 0.82 + r() * 0.2, fold: Math.round(70 + r() * 110) };
    });
  }
  const POS = layout();

  // Paramètres de l'envol : départ dans le carnet, arc vers le haut, vrilles, rotation sur soi.
  const FLY = (() => {
    const r = D.rand(9031);
    return POS.map((p) => {
      const ox = 800 + (r() - 0.5) * 150;
      const oy = 470 + (r() - 0.5) * 150;
      const len = Math.hypot(p.x - 800, p.y - 450) || 1;
      return {
        ox,
        oy,
        mx: (ox + p.x) / 2 + (r() - 0.5) * 260,
        my: (oy + p.y) / 2 - 170 - r() * 260,
        delay: r() * 0.55,
        dur: 1.25 + r() * 0.85,
        r0: (r() - 0.5) * 40,
        spin: (r() < 0.5 ? -1 : 1) * (140 + r() * 380),
        flip: (r() < 0.5 ? -1 : 1) * (200 + r() * 340),
        ph: r() * Math.PI * 2,
        w1: 0.6 + r() * 0.6,
        w2: 0.5 + r() * 0.5,
        gx: (p.x - 800) / len,
        gy: (p.y - 450) / len,
        gr: r() < 0.5 ? -1 : 1,
      };
    });
  })();

  function makePaper(p, pos, rnd) {
    const node = document.createElement('div');
    node.className = 'paper';
    const sheet = document.createElement('div');
    sheet.className = `sheet s-${p.t}`;
    sheet.style.setProperty('--fold', `${pos.fold}deg`);
    sheet.innerHTML = paperHTML(p, rnd);
    node.append(sheet);
    return node;
  }
  const restTransform = (i) => {
    const p = POS[i];
    const [w, h] = SIZE[PAPERS[i].t];
    return `translate3d(${(p.x - w / 2).toFixed(1)}px, ${(p.y - h / 2).toFixed(1)}px, 0) rotate(${p.rot.toFixed(2)}deg) scale(${p.s.toFixed(3)})`;
  };
  const layers = {};
  $$('[data-papers]').forEach((layer) => {
    const rnd = D.rand(555);
    layers[layer.dataset.papers] = PAPERS.map((p, i) => {
      const node = makePaper(p, POS[i], rnd);
      node.style.transform = restTransform(i);
      layer.append(node);
      return node;
    });
  });

  // ======================================================================
  // L'histoire
  // ======================================================================
  const story = $('#story');
  const burstLayer = story ? $('[data-papers="burst"]', story) : null;
  const fx = { mode: 'hidden', t0: 0, gust: 0, raf: 0 };

  function renderBurst(now) {
    const nodes = layers.burst;
    if (!nodes) return;
    const tb = (now - fx.t0) / 1000;
    const t = now / 1000;
    nodes.forEach((node, i) => {
      const P = POS[i];
      const B = FLY[i];
      const [w, h] = SIZE[PAPERS[i].t];
      const u = fx.mode === 'burst' ? clamp((tb - B.delay) / B.dur, 0, 1) : 1;
      const e = outCubic(u);
      const a = 1 - e;
      let x = a * a * B.ox + 2 * a * e * B.mx + e * e * P.x;
      let y = a * a * B.oy + 2 * a * e * B.my + e * e * P.y;
      x += Math.sin(u * 9 + B.ph) * 26 * a;
      let rot = P.rot + (B.r0 - P.rot) * a + B.spin * a * a;
      const sc = lerp(0.3, P.s, outQuart(u));
      const flip = B.flip * a * a;
      // une fois posées, les feuilles respirent encore un peu (courant d'air)
      x += Math.sin(t * B.w1 + B.ph) * 2.4 * e;
      y += Math.sin(t * B.w2 + B.ph * 1.7) * 3.2 * e;
      rot += Math.sin(t * B.w1 * 0.9 + B.ph) * 1.1 * e;
      if (fx.gust) {
        const tg = (now - fx.gust) / 1000;
        const env = tg < 0 ? 0 : tg < 0.16 ? tg / 0.16 : Math.exp(-(tg - 0.16) * 2.4);
        x += B.gx * 80 * env;
        y += B.gy * 60 * env - 18 * env;
        rot += B.gr * 22 * env;
      }
      node.style.opacity = u > 0 ? clamp(u * 9, 0, 1).toFixed(3) : '0';
      node.style.transform = `translate3d(${(x - w / 2).toFixed(1)}px, ${(y - h / 2).toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) perspective(900px) rotateY(${flip.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
    });
  }
  function storyLoop() {
    if (fx.raf) return;
    const tick = (now) => {
      fx.raf = requestAnimationFrame(tick);
      if (fx.mode !== 'hidden') renderBurst(now);
    };
    fx.raf = requestAnimationFrame(tick);
  }
  function stopStoryLoop() {
    cancelAnimationFrame(fx.raf);
    fx.raf = 0;
  }

  // ----------------------------------------------------------------------
  // Peintures de secours (si les images de l'histoire ne sont pas fournies)
  // ----------------------------------------------------------------------
  const canvasOf = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  const toURL = (c) =>
    new Promise((resolve) => {
      if (c.toBlob) c.toBlob((b) => resolve(b ? URL.createObjectURL(b) : c.toDataURL('image/jpeg', 0.88)), 'image/jpeg', 0.88);
      else resolve(c.toDataURL('image/jpeg', 0.88));
    });
  const mixRGB = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',');
  function softEllipse(x, cx, cy, rx, ry, rgba0, rgba1 = 'rgba(0,0,0,0)') {
    x.save();
    x.translate(cx, cy);
    x.scale(rx, ry);
    const gr = x.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, rgba0);
    gr.addColorStop(1, rgba1);
    x.fillStyle = gr;
    x.fillRect(-1, -1, 2, 2);
    x.restore();
  }
  function grain(x, w, h, amount, seed) {
    const r = D.rand(seed);
    const n = canvasOf(256, 256);
    const nx = n.getContext('2d');
    const img = nx.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 128 + (r() - 0.5) * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    nx.putImageData(img, 0, 0);
    x.save();
    x.globalCompositeOperation = 'overlay';
    x.globalAlpha = amount;
    x.fillStyle = x.createPattern(n, 'repeat');
    x.fillRect(0, 0, w, h);
    x.restore();
  }
  function vignette(x, w, h, strength) {
    const gr = x.createRadialGradient(w / 2, h * 0.48, h * 0.25, w / 2, h / 2, Math.hypot(w, h) * 0.62);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, `rgba(0,0,0,${strength})`);
    x.fillStyle = gr;
    x.fillRect(0, 0, w, h);
  }
  function ridge(x, w, h, base, amp, r, color) {
    const ph = [r() * 6, r() * 6, r() * 6];
    x.beginPath();
    x.moveTo(0, h);
    for (let px = 0; px <= w + 8; px += 8) {
      const y = base - amp * (0.55 * Math.sin(px / 340 + ph[0]) + 0.3 * Math.sin(px / 140 + ph[1]) + 0.15 * Math.sin(px / 53 + ph[2]));
      x.lineTo(px, y);
    }
    x.lineTo(w, h);
    x.closePath();
    x.fillStyle = color;
    x.fill();
  }

  // Branche morte récursive (traits plus fins à chaque niveau, liseré de lumière côté soleil).
  function deadBranch(x, r, x0, y0, ang, len, wid, depth, dark, rim, tips) {
    const bend = (r() - 0.5) * 0.9;
    const x1 = x0 + Math.cos(ang + bend * 0.5) * len * 0.5;
    const y1 = y0 + Math.sin(ang + bend * 0.5) * len * 0.5;
    const x2 = x0 + Math.cos(ang + bend) * len;
    const y2 = y0 + Math.sin(ang + bend) * len;
    x.lineCap = 'round';
    x.strokeStyle = `rgb(${dark})`;
    x.lineWidth = wid;
    x.beginPath();
    x.moveTo(x0, y0);
    x.quadraticCurveTo(x1, y1, x2, y2);
    x.stroke();
    if (wid > 1.2) {
      x.strokeStyle = `rgba(${rim},0.55)`;
      x.lineWidth = Math.max(0.6, wid * 0.28);
      x.beginPath();
      x.moveTo(x0 + wid * 0.32, y0);
      x.quadraticCurveTo(x1 + wid * 0.3, y1, x2 + wid * 0.22, y2);
      x.stroke();
    }
    if (depth <= 0 || wid < 0.9) {
      tips.push([x2, y2]);
      return;
    }
    const n = r() < 0.35 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const spread = (i - (n - 1) / 2) * (0.55 + r() * 0.35) + (r() - 0.5) * 0.4;
      deadBranch(x, r, x2, y2, ang + bend + spread, len * (0.6 + r() * 0.2), wid * 0.62, depth - 1, dark, rim, tips);
    }
  }
  function deadOlive(x, r, bx, by, ht, haze) {
    // ombre longue vers la gauche (soleil bas à droite)
    softEllipse(x, bx - ht * 0.85, by + 3, ht * 1.05, ht * 0.07, `rgba(38,22,10,${0.34 * (1 - haze)})`, 'rgba(38,22,10,0)');
    const dark = mixRGB([42, 31, 23], [168, 140, 116], haze);
    const rim = mixRGB([238, 182, 108], [220, 190, 150], haze);
    const th = ht * 0.36;
    const tw = ht * 0.075;
    const lean = (r() - 0.5) * 0.3;
    const n = 9;
    const left = [];
    const right = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const sx = bx + Math.sin(t * 4.2 + r() * 0.6) * tw * 0.35 + lean * th * t;
      const sy = by - th * t;
      const half = tw * (1 - 0.42 * t) * (0.88 + r() * 0.24) * (i === 0 ? 1.4 : 1);
      left.push([sx - half, sy]);
      right.push([sx + half, sy]);
    }
    x.fillStyle = `rgb(${dark})`;
    x.beginPath();
    x.moveTo(left[0][0] - tw * 0.5, by + 2);
    for (const p of left) x.lineTo(p[0], p[1]);
    for (let i = right.length - 1; i >= 0; i--) x.lineTo(right[i][0], right[i][1]);
    x.lineTo(right[0][0] + tw * 0.5, by + 2);
    x.closePath();
    x.fill();
    // écorce : quelques torsions plus sombres et un liseré de lumière
    x.strokeStyle = `rgba(${rim},0.5)`;
    x.lineWidth = Math.max(1, tw * 0.22);
    x.beginPath();
    right.forEach((p, i) => (i ? x.lineTo(p[0] - tw * 0.15, p[1]) : x.moveTo(p[0] - tw * 0.15, p[1])));
    x.stroke();
    const top = [(left[n][0] + right[n][0]) / 2, left[n][1]];
    const tips = [];
    const limbs = 2 + (r() < 0.5 ? 1 : 0);
    for (let i = 0; i < limbs; i++) {
      const ang = -Math.PI / 2 + (i - (limbs - 1) / 2) * 0.75 + (r() - 0.5) * 0.35;
      deadBranch(x, r, top[0], top[1] + tw * 0.4, ang, ht * (0.26 + r() * 0.08), tw * 1.15, 4, dark, rim, tips);
    }
    // rares feuilles sèches accrochées
    x.fillStyle = `rgba(${mixRGB([122, 92, 52], [190, 160, 120], haze)},0.75)`;
    for (const [px, py] of tips) {
      if (r() < 0.55) continue;
      x.save();
      x.translate(px, py);
      x.rotate(r() * Math.PI);
      x.beginPath();
      x.ellipse(0, 0, Math.max(1.2, ht * 0.012), Math.max(0.6, ht * 0.004), 0, 0, Math.PI * 2);
      x.fill();
      x.restore();
    }
  }
  // Salah, de dos, à contre-jour (petite silhouette, liseré de lumière à droite).
  function farmer(x, fx0, fy, hp) {
    const shape = (dx, color, hat) => {
      x.fillStyle = color;
      x.beginPath();
      // jambes
      x.moveTo(fx0 - hp * 0.1 + dx, fy);
      x.lineTo(fx0 - hp * 0.085 + dx, fy - hp * 0.47);
      x.lineTo(fx0 + hp * 0.085 + dx, fy - hp * 0.47);
      x.lineTo(fx0 + hp * 0.1 + dx, fy);
      x.lineTo(fx0 + hp * 0.025 + dx, fy);
      x.lineTo(fx0 + dx, fy - hp * 0.3);
      x.lineTo(fx0 - hp * 0.025 + dx, fy);
      x.closePath();
      x.fill();
      // veste et bras
      x.beginPath();
      x.moveTo(fx0 - hp * 0.11 + dx, fy - hp * 0.44);
      x.quadraticCurveTo(fx0 - hp * 0.16 + dx, fy - hp * 0.62, fx0 - hp * 0.145 + dx, fy - hp * 0.78);
      x.quadraticCurveTo(fx0 + dx, fy - hp * 0.84, fx0 + hp * 0.145 + dx, fy - hp * 0.78);
      x.quadraticCurveTo(fx0 + hp * 0.16 + dx, fy - hp * 0.62, fx0 + hp * 0.11 + dx, fy - hp * 0.44);
      x.closePath();
      x.fill();
      // tête
      x.beginPath();
      x.ellipse(fx0 + dx, fy - hp * 0.87, hp * 0.055, hp * 0.065, 0, 0, Math.PI * 2);
      x.fill();
      // chapeau de paille (mdhalla) : large bord + calotte
      x.fillStyle = hat || color;
      x.beginPath();
      x.ellipse(fx0 + dx, fy - hp * 0.915, hp * 0.17, hp * 0.035, 0, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.ellipse(fx0 + dx, fy - hp * 0.95, hp * 0.075, hp * 0.05, 0, Math.PI, 0);
      x.fill();
    };
    softEllipse(x, fx0 - hp * 0.55, fy + 2, hp * 0.62, hp * 0.05, 'rgba(30,18,8,0.4)', 'rgba(30,18,8,0)');
    shape(hp * 0.018, 'rgba(236,176,98,0.95)', 'rgba(250,214,140,1)');
    shape(0, '#2a2119', '#8f7346');
  }

  function paintGrove(angry) {
    const w = 1920;
    const h = 1080;
    const c = canvasOf(w, h);
    const x = c.getContext('2d');
    const r = D.rand(angry ? 4242 : 1408);
    const hz = Math.round(h * 0.47);
    const vx = w * 0.47;
    let gr = x.createLinearGradient(0, 0, 0, hz);
    gr.addColorStop(0, '#4a5b73');
    gr.addColorStop(0.42, '#968a82');
    gr.addColorStop(0.8, '#dcad77');
    gr.addColorStop(1, '#f1c98b');
    x.fillStyle = gr;
    x.fillRect(0, 0, w, hz + 40);
    for (let i = 0; i < 16; i++) softEllipse(x, r() * w, hz * (0.12 + r() * 0.62), 260 + r() * 640, 8 + r() * 22, `rgba(255,212,168,${0.14 + r() * 0.2})`, 'rgba(255,212,168,0)');
    const sx = w * 0.79;
    const sy = hz - 34;
    gr = x.createRadialGradient(sx, sy, 0, sx, sy, 1000);
    gr.addColorStop(0, 'rgba(255,247,218,1)');
    gr.addColorStop(0.03, 'rgba(255,234,180,0.95)');
    gr.addColorStop(0.11, 'rgba(255,198,122,0.45)');
    gr.addColorStop(0.4, 'rgba(255,170,92,0.12)');
    gr.addColorStop(1, 'rgba(255,160,80,0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, w, h);
    ridge(x, w, h, hz - 28, 42, r, 'rgba(168,138,118,0.55)');
    ridge(x, w, h, hz - 10, 24, r, 'rgba(146,114,90,0.82)');
    ridge(x, w, h, hz + 3, 9, r, '#8a6746');
    gr = x.createLinearGradient(0, hz, 0, h);
    gr.addColorStop(0, '#b38a5b');
    gr.addColorStop(0.3, '#987046');
    gr.addColorStop(1, '#4a311d');
    x.fillStyle = gr;
    x.fillRect(0, hz + 5, w, h - hz);
    softEllipse(x, sx, hz + 30, 1100, 380, 'rgba(255,200,122,0.32)', 'rgba(255,200,122,0)');
    // sillons vers le point de fuite
    x.strokeStyle = 'rgba(60,38,20,0.09)';
    for (let i = -30; i <= 30; i++) {
      x.lineWidth = 2 + Math.abs(i) * 0.15;
      x.beginPath();
      x.moveTo(vx + i * 4, hz + 6);
      x.lineTo(vx + i * 170, h);
      x.stroke();
    }
    // herbe sèche et terre craquelée
    for (let i = 0; i < 11000; i++) {
      const d = Math.pow(r(), 1.7);
      const py = hz + 6 + d * (h - hz);
      const px = r() * w;
      const len = 2 + d * 18 * (0.4 + r());
      const ang = -Math.PI / 2 + (r() - 0.5) * 1.2;
      x.strokeStyle = r() < 0.55 ? `rgba(228,192,128,${0.14 + d * 0.32})` : `rgba(62,40,20,${0.12 + d * 0.3})`;
      x.lineWidth = 0.5 + d * 1.7;
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len);
      x.stroke();
    }
    x.strokeStyle = 'rgba(40,24,12,0.28)';
    for (let i = 0; i < 70; i++) {
      let px = r() * w;
      let py = hz + 160 + r() * (h - hz - 160);
      x.lineWidth = 0.8 + r() * 1.4;
      x.beginPath();
      x.moveTo(px, py);
      for (let k = 0; k < 6; k++) {
        px += (r() - 0.5) * 70;
        py += (r() - 0.5) * 18;
        x.lineTo(px, py);
      }
      x.stroke();
    }
    // oliviers morts en rangs (perspective), Salah au milieu
    const F = 1000;
    const items = [];
    for (let Z = 9; Z <= 118; Z += 7)
      for (const X of [-31.5, -24.5, -17.5, -10.5, -3.5, 3.5, 10.5, 17.5, 24.5, 31.5]) {
        if (r() < 0.12) continue;
        const px = vx + ((X + (r() - 0.5) * 1.4) * F) / Z;
        if (px < -400 || px > w + 400) continue;
        items.push({ Z, px, py: hz + (1.6 * F) / Z, ht: ((3.2 + r() * 1.2) * F) / Z, seed: r() });
      }
    items.push({ Z: 12.5, farmer: true, px: vx - (0.7 * F) / 12.5, py: hz + (1.6 * F) / 12.5, ht: (1.75 * F) / 12.5 });
    items.sort((a, b) => b.Z - a.Z);
    for (const it of items) {
      if (it.farmer) farmer(x, it.px, it.py, it.ht);
      else deadOlive(x, D.rand(Math.floor(it.seed * 1e9)), it.px, it.py, it.ht, clamp((it.Z - 9) / 110, 0, 1) * 0.85);
    }
    // brume chaude sur l'horizon, éclat du soleil
    gr = x.createLinearGradient(0, hz - 90, 0, hz + 200);
    gr.addColorStop(0, 'rgba(250,206,146,0)');
    gr.addColorStop(0.4, 'rgba(250,206,146,0.32)');
    gr.addColorStop(1, 'rgba(250,206,146,0)');
    x.fillStyle = gr;
    x.fillRect(0, hz - 90, w, 290);
    x.save();
    x.globalCompositeOperation = 'screen';
    softEllipse(x, sx, sy, 520, 380, 'rgba(255,196,120,0.45)', 'rgba(255,196,120,0)');
    x.restore();
    if (angry) {
      x.save();
      x.globalCompositeOperation = 'multiply';
      x.fillStyle = 'rgba(150,62,40,0.62)';
      x.fillRect(0, 0, w, h);
      x.restore();
      vignette(x, w, h, 0.85);
    } else vignette(x, w, h, 0.58);
    grain(x, w, h, 0.08, 3);
    return c;
  }

  function paintBranch() {
    const w = 1920;
    const h = 1080;
    const c = canvasOf(w, h);
    const x = c.getContext('2d');
    const r = D.rand(2808);
    // arrière-plan flou : verger brûlé par le soleil, bokeh doré
    const bg = canvasOf(w, h);
    const b = bg.getContext('2d');
    let gr = b.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#5a4a3a');
    gr.addColorStop(0.5, '#b8874f');
    gr.addColorStop(1, '#5c3d22');
    b.fillStyle = gr;
    b.fillRect(0, 0, w, h);
    softEllipse(b, w * 0.82, h * 0.36, 900, 600, 'rgba(255,214,150,0.85)', 'rgba(255,190,110,0)');
    for (let i = 0; i < 9; i++) {
      const tx = r() * w;
      b.fillStyle = `rgba(52,36,24,${0.35 + r() * 0.3})`;
      b.fillRect(tx, h * (0.3 + r() * 0.2), 30 + r() * 70, h);
    }
    for (let i = 0; i < 46; i++) softEllipse(b, r() * w, r() * h * 0.8, 20 + r() * 80, 20 + r() * 80, `rgba(255,${200 + Math.round(r() * 40)},${120 + Math.round(r() * 60)},${0.2 + r() * 0.4})`, 'rgba(255,220,160,0)');
    if ('filter' in x) x.filter = 'blur(18px)';
    x.drawImage(bg, -40, -40, w + 80, h + 80);
    x.filter = 'none';
    // la branche morte, au premier plan
    const dark = '44,31,22';
    const rim = '245,196,128';
    const tips = [];
    const main = [
      [-60, 900],
      [420, 700],
      [900, 560],
      [1420, 430],
      [1760, 300],
    ];
    x.lineCap = 'round';
    x.lineJoin = 'round';
    for (let i = 0; i < main.length - 1; i++) {
      const [ax, ay] = main[i];
      const [bx2, by2] = main[i + 1];
      const wid = lerp(62, 16, i / (main.length - 1));
      x.strokeStyle = `rgb(${dark})`;
      x.lineWidth = wid;
      x.beginPath();
      x.moveTo(ax, ay);
      x.quadraticCurveTo((ax + bx2) / 2 + (r() - 0.5) * 60, (ay + by2) / 2 - 30, bx2, by2);
      x.stroke();
      // écorce : stries et liseré de lumière sur le dessus
      for (let k = 0; k < 14; k++) {
        const t0 = r();
        const px = lerp(ax, bx2, t0);
        const py = lerp(ay, by2, t0) + (r() - 0.5) * wid * 0.6;
        x.strokeStyle = `rgba(20,13,8,${0.3 + r() * 0.3})`;
        x.lineWidth = 1 + r() * 2;
        x.beginPath();
        x.moveTo(px, py);
        x.lineTo(px + 30 + r() * 50, py - 8 - r() * 12);
        x.stroke();
      }
      x.strokeStyle = `rgba(${rim},0.55)`;
      x.lineWidth = wid * 0.16;
      x.beginPath();
      x.moveTo(ax, ay - wid * 0.38);
      x.quadraticCurveTo((ax + bx2) / 2, (ay + by2) / 2 - 30 - wid * 0.38, bx2, by2 - wid * 0.38);
      x.stroke();
      if (i > 0) deadBranch(x, r, ax, ay, -Math.PI / 2 - 0.4 + (r() - 0.5) * 0.6, 220 + r() * 120, wid * 0.42, 4, dark, rim, tips);
    }
    deadBranch(x, r, 1420, 430, -0.9, 240, 12, 4, dark, rim, tips);
    // feuilles d'olivier desséchées, recroquevillées
    const leaf = (px, py, len, ang, col) => {
      x.save();
      x.translate(px, py);
      x.rotate(ang);
      x.fillStyle = col;
      x.beginPath();
      x.moveTo(0, 0);
      x.quadraticCurveTo(len * 0.5, -len * 0.16, len, len * 0.05);
      x.quadraticCurveTo(len * 0.5, len * 0.1, 0, 0);
      x.fill();
      x.strokeStyle = 'rgba(40,28,16,0.55)';
      x.lineWidth = 1.2;
      x.beginPath();
      x.moveTo(0, 0);
      x.quadraticCurveTo(len * 0.5, -len * 0.03, len, len * 0.05);
      x.stroke();
      x.restore();
    };
    const cols = ['#8b7a55', '#6f5c3b', '#a3895a', '#7c6a48', '#5f4d33'];
    tips.forEach(([px, py], i) => {
      if (i % 2) leaf(px, py, 36 + r() * 30, r() * Math.PI * 2, cols[i % cols.length]);
    });
    for (let i = 0; i < 70; i++) softEllipse(x, r() * w, r() * h * 0.7, 1.5 + r() * 2.5, 1.5 + r() * 2.5, 'rgba(255,230,180,0.7)', 'rgba(255,230,180,0)');
    vignette(x, w, h, 0.6);
    grain(x, w, h, 0.07, 5);
    return c;
  }

  function paintTable() {
    const w = 1920;
    const h = 1080;
    const c = canvasOf(w, h);
    const x = c.getContext('2d');
    const r = D.rand(77);
    const planks = 5;
    for (let i = 0; i < planks; i++) {
      const y0 = (i * h) / planks;
      const ph = h / planks;
      const base = [58 + r() * 14, 38 + r() * 10, 24 + r() * 8].map(Math.round);
      x.fillStyle = `rgb(${base.join(',')})`;
      x.fillRect(0, y0, w, ph);
      for (let k = 0; k < 60; k++) {
        const yy = y0 + r() * ph;
        const amp = 2 + r() * 6;
        const fq = 0.002 + r() * 0.006;
        const ph0 = r() * 6;
        x.strokeStyle = r() < 0.5 ? `rgba(20,12,6,${0.15 + r() * 0.25})` : `rgba(130,92,58,${0.1 + r() * 0.2})`;
        x.lineWidth = 0.8 + r() * 2;
        x.beginPath();
        for (let px = 0; px <= w; px += 16) {
          const py = yy + Math.sin(px * fq + ph0) * amp;
          if (px) x.lineTo(px, py);
          else x.moveTo(px, py);
        }
        x.stroke();
      }
      x.fillStyle = 'rgba(8,5,3,0.8)';
      x.fillRect(0, y0 - 2, w, 4);
    }
    softEllipse(x, w * 0.3, h * 0.2, 1300, 900, 'rgba(255,200,130,0.42)', 'rgba(255,190,120,0)');
    vignette(x, w, h, 0.78);
    grain(x, w, h, 0.07, 9);
    return c;
  }

  async function preparePlates() {
    if (!story) return;
    const fallback = { s1: () => paintGrove(false), s2: () => paintBranch(), s3: () => paintTable(), s4: () => paintGrove(true) };
    for (const plate of $$('.plate[data-story]', story)) {
      const key = plate.dataset.story;
      let url = D.asset(`story/${key}`);
      if (!url && fallback[key]) {
        url = await toURL(fallback[key]());
        if (key === 's3') plate.closest('.shot')?.classList.add('drawn');
      }
      if (url) plate.style.backgroundImage = `url("${url}")`;
    }
  }

  if (story) {
    D.scene('story', {
      init: preparePlates,
      enter() {
        storyLoop();
      },
      step(slide, n, { dir, prev }) {
        const shots = $$('.shot', slide);
        const want = n <= 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : 3;
        const hard = n === 4 && prev === 3;
        shots.forEach((shot, i) => {
          shot.classList.toggle('cut', hard);
          shot.classList.toggle('on', i === want);
        });
        if (hard) {
          slide.classList.remove('shake');
          void slide.offsetWidth;
          slide.classList.add('shake');
          setTimeout(() => slide.classList.remove('shake'), 700);
          setTimeout(() => shots.forEach((shot) => shot.classList.remove('cut')), 400);
          fx.gust = performance.now() + 40;
        }
        if (n >= 3) {
          if (n === 3 && prev === 2 && dir > 0) {
            fx.mode = 'burst';
            fx.t0 = performance.now() + 520; // le temps que la couverture s'ouvre
            fx.gust = 0;
          } else if (fx.mode === 'hidden') fx.mode = 'rest';
          if (burstLayer) burstLayer.style.opacity = '1';
          renderBurst(performance.now());
          storyLoop();
        } else {
          fx.mode = 'hidden';
          fx.gust = 0;
          if (burstLayer) burstLayer.style.opacity = '0';
        }
      },
      leave() {
        stopStoryLoop();
      },
    });
  }

  // ======================================================================
  // 04 · Solution : chaque feuille vole vers son module.
  // ======================================================================
  const solution = $('#solution');
  const gather = { timers: [] };
  function clearGather() {
    gather.timers.forEach(clearTimeout);
    gather.timers = [];
    for (const node of layers.gather || []) node.getAnimations().forEach((a) => a.cancel());
  }
  function gatherShow(slide, papersOn, modulesOn) {
    clearGather();
    (layers.gather || []).forEach((node, i) => {
      node.style.transform = restTransform(i);
      node.style.opacity = papersOn ? '1' : '0';
    });
    $$('.module', slide).forEach((m) => m.classList.toggle('in', modulesOn));
  }
  function gatherRun(slide) {
    clearGather();
    const box = $('.modules', slide);
    const mods = Object.fromEntries($$('.module', slide).map((m) => [m.dataset.cat, m]));
    const centre = (m) => [box.offsetLeft + m.offsetLeft + m.offsetWidth / 2, box.offsetTop + m.offsetTop + m.offsetHeight / 2];
    const r = D.rand(4141);
    const first = {};
    (layers.gather || []).forEach((node, i) => {
      const p = PAPERS[i];
      const P = POS[i];
      const [w, h] = SIZE[p.t];
      const [cx, cy] = centre(mods[p.c]);
      const delay = 250 + CATS.indexOf(p.c) * 140 + r() * 320;
      const dur = 950 + r() * 350;
      const mx = (P.x + cx) / 2 + (r() - 0.5) * 120;
      const my = Math.min(P.y, cy) - 60 - r() * 80;
      const tf = (x, y, rot, s) => `translate3d(${(x - w / 2).toFixed(1)}px, ${(y - h / 2).toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${s.toFixed(3)})`;
      node.style.opacity = '1';
      node.animate(
        [
          { transform: tf(P.x, P.y, P.rot, P.s), opacity: 1 },
          { transform: tf(mx, my, P.rot * 0.4, P.s * 0.62), opacity: 1, offset: 0.5 },
          { transform: tf(cx, cy, 0, 0.16), opacity: 0.85, offset: 0.9 },
          { transform: tf(cx, cy, 0, 0.12), opacity: 0 },
        ],
        { duration: dur, delay, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' },
      );
      const at = delay + dur * 0.9;
      first[p.c] = Math.min(first[p.c] ?? Infinity, at);
      gather.timers.push(
        setTimeout(() => {
          const m = mods[p.c];
          m.classList.remove('pulse');
          void m.offsetWidth;
          m.classList.add('pulse');
        }, at),
      );
    });
    for (const [cat, at] of Object.entries(first)) gather.timers.push(setTimeout(() => mods[cat].classList.add('in'), at - 160));
  }
  if (solution) {
    D.scene('solution', {
      step(slide, n, { dir, prev }) {
        if (n === 0) gatherShow(slide, true, false);
        else if (n === 1 && prev === 0 && dir > 0) gatherRun(slide);
        else if (prev === 0 || prev === -1 || n === 1) gatherShow(slide, false, true);
      },
      leave() {
        gather.timers.forEach(clearTimeout);
        gather.timers = [];
      },
    });
  }
})();
