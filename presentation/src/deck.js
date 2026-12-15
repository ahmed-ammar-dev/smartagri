/* Smart Agri — moteur de présentation.
   Scène fixe 1600 × 900 mise à l'échelle ; chaque <section class="slide"> peut avoir des étapes
   (.step, data-step, data-steps) et une « scène » JavaScript (Deck.scene) pour ses animations. */
(() => {
  'use strict';

  const W = 1600;
  const H = 900;
  const CONFIG = Object.assign(
    { team: [], speakers: {}, demoUrl: 'http://localhost:3000', minutes: 15 },
    window.DECK_CONFIG || {},
  );
  const deck = document.getElementById('deck');
  const stage = document.getElementById('stage');
  const slides = [...stage.querySelectorAll(':scope > .slide')];
  const scenes = {};
  const transitions = {};
  const listeners = {};
  let index = -1;
  let step = 0;
  let busy = false;
  let queued = null;
  let scale = 1;

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const emit = (name, ...args) => (listeners[name] || []).forEach((fn) => fn(...args));
  // Générateur pseudo-aléatoire déterministe (mêmes papiers à chaque ouverture).
  function rand(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------------------------------------------------------------- icônes
  const ICONS = {
    fileX: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m14.5 12.5-5 5"/><path d="m9.5 12.5 5 5"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    cloudRain: '<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/>',
    map: '<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/>',
    sprout: '<path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>',
    droplets: '<path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z"/><path d="M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97"/>',
    wheat: '<path d="M2 22 16 8"/><path d="M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"/><path d="M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"/><path d="M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"/><path d="M20 2h2v2a4 4 0 0 1-4 4h-2V6a4 4 0 0 1 4-4Z"/><path d="M11.47 17.47 13 19l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L5 19l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z"/><path d="M15.47 13.47 17 15l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L9 15l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z"/><path d="M19.47 9.47 21 11l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L13 11l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z"/>',
    cloudSun: '<path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="M20 12h2"/><path d="m19.07 4.93-1.41 1.41"/><path d="M15.947 12.65a4 4 0 0 0-5.925-4.128"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/>',
    leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
    layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    wifiOff: '<path d="M12 20h.01"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/><path d="M5 12.859a10 10 0 0 1 5.17-2.69"/><path d="M19 12.859a10 10 0 0 0-2.007-1.523"/><path d="M2 8.82a15 15 0 0 1 4.177-2.643"/><path d="M22 8.82a15 15 0 0 0-11.288-3.764"/><path d="m2 2 20 20"/>',
    wifi: '<path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.859a10 10 0 0 1 14 0"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/>',
    phone: '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>',
    server: '<rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><path d="M6 6h.01"/><path d="M6 18h.01"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    key: '<path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/><path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/>',
    userCheck: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    mapPin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    cpu: '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/>',
    snowflake: '<path d="m10 20-1.25-2.5L6 18"/><path d="M10 4 8.75 6.5 6 6"/><path d="m14 20 1.25-2.5L18 18"/><path d="m14 4 1.25 2.5L18 6"/><path d="m17 21-3-6h-4"/><path d="m17 3-3 6 1.5 3"/><path d="M2 12h6.5L10 9"/><path d="m20 10-1.5 2 1.5 2"/><path d="M22 12h-6.5L14 15"/><path d="m4 10 1.5 2L4 14"/><path d="m7 21 3-6-1.5-3"/><path d="m7 3 3 6h4"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    trending: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    flask: '<path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/>',
    filter: '<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>',
    scissors: '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
    shovel: '<path d="M2 22v-5l5-5 5 5-5 5z"/><path d="M9.5 14.5 16 8"/><path d="m17 2 5 5-.5.5a3.53 3.53 0 0 1-5 0a3.53 3.53 0 0 1 0-5L17 2"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    package: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/><path d="m7.5 4.27 9 5.15"/>',
    external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    thermometer: '<path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  };
  const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  function fillIcons(root) {
    root.querySelectorAll('i.ic[data-ic]').forEach((el) => {
      if (!el.firstChild) el.innerHTML = icon(el.dataset.ic);
    });
  }

  // ---------------------------------------------------------------- images
  // Les images arrivent en data URI (fichier autonome) ; on les convertit une fois en URL blob
  // pour ne pas recopier de longues chaînes dans le DOM et pour que le navigateur les décode une fois.
  const RAW = window.__ASSETS__ || {};
  const urls = {};
  // Décodage local du base64 (sans fetch : certains cadres isolés interdisent fetch sur data:).
  function blobUrl(data) {
    const comma = data.indexOf(',');
    const meta = data.slice(5, comma);
    if (!data.startsWith('data:') || !/;base64$/i.test(meta)) return data;
    const bin = atob(data.slice(comma + 1));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return URL.createObjectURL(new Blob([bytes], { type: meta.split(';')[0] }));
  }
  async function prepareAssets() {
    for (const [name, data] of Object.entries(RAW)) {
      try {
        urls[name] = blobUrl(data);
      } catch {
        urls[name] = data;
      }
    }
  }
  const asset = (name) => urls[name] || null;
  const imageCache = {};
  function image(name) {
    if (!imageCache[name]) {
      imageCache[name] = new Promise((resolve) => {
        const url = asset(name);
        if (!url) return resolve(null);
        const img = new Image();
        img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => resolve(img));
        img.onerror = () => resolve(null);
        img.src = url;
      });
    }
    return imageCache[name];
  }

  // ---------------------------------------------------------------- mise à l'échelle
  function fit() {
    scale = Math.min(innerWidth / W, innerHeight / H);
    stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
    emit('resize', scale);
  }

  // ---------------------------------------------------------------- étapes
  function stepItems(slide) {
    if (!slide._steps) {
      let auto = 0;
      slide._steps = [...slide.querySelectorAll('.step')].map((el) => ({
        el,
        n: el.dataset.step ? Number(el.dataset.step) : ++auto,
      }));
      const fromItems = Math.max(0, ...slide._steps.map((s) => s.n));
      slide._max = Math.max(fromItems, Number(slide.dataset.steps || 0));
    }
    return slide._steps;
  }
  const maxStep = (slide) => (stepItems(slide), slide._max);

  function placeCallouts(slide) {
    slide.querySelectorAll('.callout[data-frame]').forEach((el) => {
      const holder = el.parentElement;
      const fig = holder.querySelector(`.f-${el.dataset.frame}`);
      if (!fig) return;
      const img = fig.querySelector('img');
      const bar = fig.querySelector('.frame-bar');
      const x = fig.offsetLeft + Number(el.dataset.fx) * img.offsetWidth;
      const y = fig.offsetTop + (bar ? bar.offsetHeight : 0) + Number(el.dataset.fy) * img.offsetHeight;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
    });
  }

  function applyStep(slide, n, dir) {
    const prev = slide.dataset.at === undefined ? -1 : Number(slide.dataset.at);
    slide.dataset.at = n;
    for (const s of stepItems(slide)) s.el.classList.toggle('on', s.n <= n);
    slide.querySelectorAll('[data-show]').forEach((el) => el.classList.toggle('on', Number(el.dataset.show) === n));
    slide.querySelectorAll('.shots').forEach((el) => {
      [...el.classList].filter((c) => /^at-\d+$/.test(c)).forEach((c) => el.classList.remove(c));
      el.classList.add(`at-${n}`);
    });
    slide.querySelectorAll('.subs [data-for]').forEach((el) => el.classList.toggle('on', Number(el.dataset.for) === n));
    try {
      scenes[slide.id]?.step?.(slide, n, { dir, prev });
    } catch (error) {
      console.error(error);
    }
  }

  // ---------------------------------------------------------------- navigation
  let started = 0;
  async function go(target, s = 0, opts = {}) {
    if (busy) {
      queued = () => go(target, s, opts);
      return;
    }
    const i = clamp(target, 0, slides.length - 1);
    if (i === index) {
      setStep(s, s >= step ? 1 : -1);
      return;
    }
    const dir = opts.dir ?? (i > index ? 1 : -1);
    const from = slides[index];
    const to = slides[i];
    busy = true;
    if (opts.instant) stage.classList.add('instant');
    try {
      applyStep(to, clamp(s, 0, maxStep(to)), dir);
      const custom = from && !opts.instant ? transitions[`${from.id}>${to.id}`] : null;
      try {
        scenes[to.id]?.enter?.(to, { dir, step: s, from });
      } catch (error) {
        console.error(error);
      }
      if (custom) {
        await custom(from, to, { dir });
      } else {
        // La slide sortante garde is-active sous la nouvelle (is-leaving la passe dessous) :
        // ses animations restent figées à leur état final pendant le fondu.
        if (from) from.classList.add('is-leaving');
        to.classList.add('is-active');
        if (from && !opts.instant) await wait(880);
        if (from) from.classList.remove('is-leaving', 'is-active');
      }
      if (from) {
        try {
          scenes[from.id]?.leave?.(from, { dir, to });
        } catch (error) {
          console.error(error);
        }
      }
      index = i;
      step = clamp(s, 0, maxStep(to));
      updateChrome();
      updateHash();
      if (opts.instant) {
        await frame();
        await frame();
        stage.classList.remove('instant');
      }
    } finally {
      busy = false;
    }
    if (queued) {
      const run = queued;
      queued = null;
      run();
    }
  }

  function setStep(s, dir) {
    const slide = slides[index];
    const n = clamp(s, 0, maxStep(slide));
    if (n === step) return;
    step = n;
    applyStep(slide, n, dir);
    updateChrome();
    updateHash();
  }

  function next() {
    if (!started) started = performance.now();
    if (busy) {
      queued = next;
      return;
    }
    const slide = slides[index];
    if (step < maxStep(slide)) setStep(step + 1, 1);
    else if (index < slides.length - 1) go(index + 1, 0, { dir: 1 });
  }
  function prev() {
    if (busy) {
      queued = prev;
      return;
    }
    if (step > 0) setStep(step - 1, -1);
    else if (index > 0) go(index - 1, maxStep(slides[index - 1]), { dir: -1 });
  }

  // ---------------------------------------------------------------- habillage
  const progress = deck.querySelector('.deck-progress');
  const counter = deck.querySelector('.deck-counter');
  const notesBox = deck.querySelector('.deck-notes');
  const timerBox = deck.querySelector('.deck-timer');
  const overview = deck.querySelector('.deck-overview');
  const help = deck.querySelector('.deck-help');
  stage.append(progress, counter);

  const speakerName = (n) => CONFIG.speakers[n] || `Orateur ${n}`;
  const titleOf = (slide) => slide?.dataset.title || slide?.id || '';
  const pad = (n) => String(n).padStart(2, '0');
  const clock = (ms) => {
    const t = Math.max(0, Math.floor(ms / 1000));
    return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
  };
  const elapsed = () => (started ? performance.now() - started : 0);

  function notesHtml(slide) {
    return slide.querySelector('.notes')?.innerHTML || '<p>(pas de notes)</p>';
  }

  function updateChrome() {
    const slide = slides[index];
    stage.dataset.chrome = slide.dataset.chrome || 'on';
    progress.firstElementChild.style.width = `${(index / (slides.length - 1)) * 100}%`;
    counter.querySelector('.dc-n').textContent = `${pad(index + 1)} / ${slides.length}`;
    if (!notesBox.hidden) renderNotes();
    renderPresenter();
    overview.querySelectorAll('li').forEach((li, k) => li.classList.toggle('current', k === index));
    emit('change', { index, step, slide });
  }

  function renderNotes() {
    const slide = slides[index];
    notesBox.querySelector('.dn-speaker').textContent = speakerName(slide.dataset.speaker);
    notesBox.querySelector('.dn-title').textContent = `${pad(index + 1)} · ${titleOf(slide)}`;
    const max = maxStep(slide);
    notesBox.querySelector('.dn-step').textContent = max ? `étape ${step + 1}/${max + 1}` : '';
    notesBox.querySelector('.dn-time').textContent = clock(elapsed());
    notesBox.querySelector('.dn-body').innerHTML = notesHtml(slide);
    const nextSlide = slides[index + 1];
    notesBox.querySelector('.dn-next').textContent = nextSlide
      ? `Ensuite : ${titleOf(nextSlide)} (${speakerName(nextSlide.dataset.speaker)})`
      : 'Fin de la présentation.';
  }

  // Fenêtre orateur (touche P) : notes, slide suivante et minuteur sur un second écran.
  let presenter = null;
  function openPresenter() {
    if (presenter && !presenter.closed) {
      presenter.focus();
      return;
    }
    try {
      presenter = window.open('', 'smartagri-orateur', 'width=1000,height=680');
    } catch {
      presenter = null; // cadre isolé : fenêtres surgissantes interdites
    }
    if (!presenter) return toast('Fenêtre bloquée : autorisez les fenêtres surgissantes.');
    const d = presenter.document;
    d.open();
    d.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Smart Agri — orateur</title>
<style>body{margin:0;font:16px/1.5 system-ui,sans-serif;background:#0c0f0c;color:#e8efe8;display:grid;grid-template-rows:auto 1fr auto;height:100vh}
header{display:flex;gap:16px;align-items:baseline;padding:14px 22px;background:#141a14}
#sp{color:#86efac;font-weight:700;font-size:20px}#ti{font-weight:600}#clock{margin-left:auto;font:700 28px ui-monospace,monospace}
main{padding:18px 26px;overflow:auto;font-size:20px}main p{margin:0 0 12px}
footer{display:flex;gap:12px;align-items:center;padding:12px 22px;background:#141a14;color:#9ca3af}
button{font:600 16px system-ui;padding:10px 18px;border-radius:10px;border:0;background:#22c55e;color:#052e16;cursor:pointer}
button.alt{background:#2a332a;color:#e8efe8}#nx{margin-left:auto}</style></head>
<body><header><span id="sp"></span><span id="ti"></span><span id="st"></span><span id="clock">00:00</span></header>
<main id="nt"></main><footer><span id="ne"></span><button class="alt" id="pv">◀ Précédent</button><button id="nx">Suivant ▶</button></footer></body></html>`);
    d.close();
    d.getElementById('nx').onclick = () => next();
    d.getElementById('pv').onclick = () => prev();
    d.addEventListener('keydown', onKey);
    renderPresenter();
  }
  function renderPresenter() {
    if (!presenter || presenter.closed) return;
    try {
      const d = presenter.document;
      const slide = slides[index];
      const max = maxStep(slide);
      d.getElementById('sp').textContent = speakerName(slide.dataset.speaker);
      d.getElementById('ti').textContent = `${pad(index + 1)} / ${slides.length} · ${titleOf(slide)}`;
      d.getElementById('st').textContent = max ? `étape ${step + 1}/${max + 1}` : '';
      d.getElementById('nt').innerHTML = notesHtml(slide);
      const nextSlide = slides[index + 1];
      d.getElementById('ne').textContent = nextSlide ? `Ensuite : ${titleOf(nextSlide)}` : 'Fin';
    } catch {
      presenter = null;
    }
  }

  // Minuteur : démarre au premier « suivant ».
  setInterval(() => {
    const ms = elapsed();
    const late = ms > CONFIG.minutes * 60000;
    if (!timerBox.hidden) {
      timerBox.querySelector('b').textContent = clock(ms);
      timerBox.querySelector('span').textContent = `/ ${pad(CONFIG.minutes)}:00`;
      timerBox.classList.toggle('late', late);
    }
    if (!notesBox.hidden) notesBox.querySelector('.dn-time').textContent = clock(ms);
    if (presenter && !presenter.closed) {
      try {
        const el = presenter.document.getElementById('clock');
        el.textContent = `${clock(ms)} / ${pad(CONFIG.minutes)}:00`;
        el.style.color = late ? '#fca5a5' : '';
      } catch {
        presenter = null;
      }
    }
  }, 500);

  function buildOverview() {
    const list = overview.querySelector('ol');
    list.innerHTML = slides
      .map((s) => `<li>${titleOf(s)}<small>${speakerName(s.dataset.speaker)}</small></li>`)
      .join('');
    list.querySelectorAll('li').forEach((li, k) =>
      li.addEventListener('click', () => {
        overview.hidden = true;
        go(k, 0, { instant: Math.abs(k - index) > 1 });
      }),
    );
  }

  let toastTimer = 0;
  function toast(text) {
    let el = deck.querySelector('.deck-toast');
    if (!el) {
      el = document.createElement('p');
      el.className = 'deck-toast';
      el.style.cssText =
        'position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:99;padding:10px 16px;border-radius:10px;background:rgba(12,14,12,.92);color:#e9efe9;font:500 14px/1.3 Inter,system-ui,sans-serif;';
      deck.append(el);
    }
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (el.hidden = true), 2600);
  }

  // ---------------------------------------------------------------- adresse (#numéro.étape)
  function updateHash() {
    const h = `#${index + 1}${step ? `.${step}` : ''}`;
    if (location.hash === h) return;
    try {
      history.replaceState(null, '', h);
    } catch {
      /* cadre isolé : l'adresse ne suit pas la position */
    }
  }
  function parseHash() {
    const m = /^#(\d+)(?:\.(\d+))?$/.exec(location.hash);
    if (!m) return { i: 0, s: 0 };
    return { i: clamp(Number(m[1]) - 1, 0, slides.length - 1), s: Number(m[2] || 0) };
  }

  // ---------------------------------------------------------------- clavier, souris, tactile
  let digits = '';
  let digitTimer = 0;
  function onKey(e) {
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (!overview.hidden) {
      if (k === 'Escape' || k === 'o' || k === 'O') overview.hidden = true;
      return;
    }
    if (/^[0-9]$/.test(k)) {
      digits += k;
      clearTimeout(digitTimer);
      digitTimer = setTimeout(() => (digits = ''), 1600);
      toast(`Aller à la slide ${digits}… (Entrée)`);
      return;
    }
    if (k === 'Enter' && digits) {
      e.preventDefault();
      const n = Number(digits) - 1;
      digits = '';
      go(n, 0, { instant: Math.abs(n - index) > 1 });
      return;
    }
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) {
      e.preventDefault();
      next();
    } else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) {
      e.preventDefault();
      prev();
    } else if (k === 'Home') go(0, 0, { instant: true });
    else if (k === 'End') go(slides.length - 1, 0, { instant: true });
    else if (k === 'n' || k === 'N') {
      notesBox.hidden = !notesBox.hidden;
      if (!notesBox.hidden) renderNotes();
    } else if (k === 'p' || k === 'P') openPresenter();
    else if (k === 't' || k === 'T') {
      if (!started) started = performance.now();
      timerBox.hidden = !timerBox.hidden;
    } else if (k === 'o' || k === 'O' || k === 'g' || k === 'G') overview.hidden = false;
    else if (k === 'f' || k === 'F') {
      if (document.fullscreenElement) Promise.resolve(document.exitFullscreen?.()).catch(() => {});
      else document.documentElement.requestFullscreen?.().catch(() => {});
    } else if (k === 'h' || k === 'H' || k === '?') help.hidden = !help.hidden;
    else if (k === 'Escape') {
      help.hidden = true;
      notesBox.hidden = true;
    }
  }
  addEventListener('keydown', onKey);
  stage.addEventListener('click', (e) => {
    const target = e.target.closest('a, button, [data-no-advance]');
    if (target) {
      if (target.matches('[data-next]')) {
        e.preventDefault();
        next();
      }
      target.blur?.();
      return;
    }
    next();
  });
  let touchX = null;
  stage.addEventListener('touchstart', (e) => (touchX = e.touches[0].clientX), { passive: true });
  stage.addEventListener('touchend', (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 50) (dx < 0 ? next : prev)();
  });
  addEventListener('hashchange', () => {
    const { i, s } = parseHash();
    if (i !== index || s !== step) go(i, s, { instant: true });
  });

  // ---------------------------------------------------------------- démarrage
  function fillConfig() {
    const team = CONFIG.team.filter(Boolean);
    document.querySelectorAll('[data-team="names"]').forEach((el) => {
      el.textContent = team.length > 1 ? `${team.slice(0, -1).join(', ')} et ${team[team.length - 1]}` : team.join('');
    });
    document.querySelectorAll('[data-team="dots"]').forEach((el) => {
      el.innerHTML = team.map((n) => `<span>${n}</span>`).join('<i aria-hidden="true"></i>');
    });
    document.querySelectorAll('[data-speaker-name]').forEach((el) => (el.textContent = speakerName(el.dataset.speakerName)));
    document.querySelectorAll('[data-demo-link]').forEach((el) => (el.href = CONFIG.demoUrl));
  }

  async function start() {
    fit();
    addEventListener('resize', fit);
    fillConfig();
    fillIcons(document);
    buildOverview();
    await prepareAssets();
    document.querySelectorAll('img[data-asset]').forEach((img) => {
      const url = asset(img.dataset.asset);
      if (url) img.src = url;
    });
    const faces = [
      '500 100px "Plus Jakarta Sans"',
      '800 60px "Plus Jakarta Sans"',
      '400 20px Inter',
      '700 20px Inter',
      '400 30px Caveat',
      '600 30px Caveat',
      '500 16px "JetBrains Mono"',
      'italic 340 100px Fraunces',
      '500 16px Manrope',
    ];
    await Promise.race([Promise.all(faces.map((f) => document.fonts.load(f).catch(() => {}))), wait(4000)]);
    for (const slide of slides) {
      try {
        await scenes[slide.id]?.init?.(slide);
      } catch (error) {
        console.error(`init ${slide.id}`, error);
      }
    }
    slides.forEach((slide) => placeCallouts(slide));
    stage.querySelectorAll('.card-step').forEach((card) => card.style.setProperty('--k', Number(card.style.getPropertyValue('--n')) % 2));
    const { i, s } = parseHash();
    deck.classList.add('ready');
    await go(i, s, {});
    emit('ready');
  }

  window.Deck = {
    W,
    H,
    stage,
    slides,
    config: CONFIG,
    scene(id, handlers) {
      const prev = scenes[id];
      if (!prev) {
        scenes[id] = handlers;
        return;
      }
      const merged = {};
      for (const key of new Set([...Object.keys(prev), ...Object.keys(handlers)])) {
        const a = prev[key];
        const b = handlers[key];
        merged[key] =
          a && b
            ? (...args) => {
                const r = a(...args);
                return r && typeof r.then === 'function' ? r.then(() => b(...args)) : b(...args);
              }
            : a || b;
      }
      scenes[id] = merged;
    },
    transition(key, fn) {
      transitions[key] = fn;
    },
    on(name, fn) {
      (listeners[name] ||= []).push(fn);
    },
    get scale() {
      return scale;
    },
    get index() {
      return index;
    },
    get step() {
      return step;
    },
    applyStep(slide, n, dir = 1) {
      applyStep(slide, clamp(n, 0, maxStep(slide)), dir);
    },
    maxStep,
    asset,
    image,
    icon,
    rand,
    wait,
    next,
    prev,
    go,
    speakerName,
  };

  document.addEventListener('DOMContentLoaded', start);
})();
