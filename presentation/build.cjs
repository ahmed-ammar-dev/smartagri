// Assemble la présentation en UN seul fichier HTML autonome (polices, images et scripts intégrés).
// Usage : node presentation/build.cjs   →   presentation/SmartAgri-presentation.html
//
// Images de l'histoire (facultatives) : déposez-les dans presentation/assets/story/
// avec un nom qui commence par s1, s2, s3 ou s4 (ex. s1-parcelle.png, s3-carnet.jpg).
// Sans image, la présentation utilise un décor dessiné à la place.
//
// Variante web : node presentation/build.cjs --web=<dossier>
//   écrit <dossier>/index.html et copie les vidéos à côté (référencées par chemin relatif)
//   au lieu de les intégrer : utile pour un hébergement limité à 16 Mo par page.
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const ASSETS = path.join(ROOT, 'assets');
const WEB = (process.argv.find((a) => a.startsWith('--web=')) || '').slice(6);
const OUT = WEB ? path.resolve(WEB, 'index.html') : path.join(ROOT, 'SmartAgri-presentation.html');
const MIME = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
};
const toDataUri = (buffer, ext) => `data:${MIME[ext]};base64,${buffer.toString('base64')}`;
const fileUri = (file) => toDataUri(fs.readFileSync(file), path.extname(file).toLowerCase());

let sharp = null;
try {
  sharp = require('sharp');
} catch {
  // sharp absent : les images de l'histoire sont intégrées telles quelles (fichier plus lourd).
}

async function storyImages() {
  const dir = path.join(ASSETS, 'story');
  const found = {};
  if (!fs.existsSync(dir)) return found;
  for (const file of fs.readdirSync(dir).sort()) {
    const match = /^(s[1-4])[^/]*\.(png|jpe?g|webp)$/i.exec(file);
    if (!match || found[`story/${match[1].toLowerCase()}`]) continue;
    const full = path.join(dir, file);
    let uri;
    if (sharp) {
      const buffer = await sharp(full).resize({ width: 2200, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
      uri = toDataUri(buffer, '.webp');
    } else {
      uri = fileUri(full);
    }
    found[`story/${match[1].toLowerCase()}`] = uri;
    console.log(`  histoire : ${file} → story/${match[1].toLowerCase()} (${Math.round(uri.length / 1024)} Ko)`);
  }
  return found;
}

(async () => {
  let html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');

  // Feuilles de style (les url(../assets/...) deviennent des data URI).
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, href) => {
    let css = fs.readFileSync(path.resolve(SRC, href), 'utf8');
    css = css.replace(/url\((\.\.\/assets\/[^)]+)\)/g, (m, rel) => `url(${fileUri(path.resolve(SRC, rel))})`);
    return `<style>\n${css}\n</style>`;
  });

  // Images : une seule copie de chaque, référencée par son nom depuis les scripts.
  const map = {};
  let media = 0;
  for (const dir of ['vale', 'ledge', 'shots', 'prisma']) {
    if (!fs.existsSync(path.join(ASSETS, dir))) continue;
    for (const file of fs.readdirSync(path.join(ASSETS, dir))) {
      const ext = path.extname(file).toLowerCase();
      if (!MIME[ext]) continue;
      const name = `${dir}/${file}`;
      if (WEB && ext === '.mp4') {
        // Variante web : la vidéo reste un fichier à côté de la page.
        fs.mkdirSync(path.resolve(WEB, dir), { recursive: true });
        fs.copyFileSync(path.join(ASSETS, dir, file), path.resolve(WEB, name));
        map[name] = name;
      } else map[name] = fileUri(path.join(ASSETS, dir, file));
      if (ext === '.mp4') media++;
    }
  }
  Object.assign(map, await storyImages());
  html = html.replace('<!-- ASSETS -->', () => `<script>window.__ASSETS__=${JSON.stringify(map)};</script>`);

  // Scripts.
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, src) => {
    const code = fs.readFileSync(path.resolve(SRC, src), 'utf8').replace(/<\/script/gi, '<\\/script');
    return `<script>\n${code}\n</script>`;
  });

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, html);
  const size = fs.statSync(OUT).size;
  console.log(`✓ ${path.relative(process.cwd(), OUT)} (${(size / 1024 / 1024).toFixed(1)} Mo, ${Object.keys(map).length - media} images, ${media} vidéo${media > 1 ? 's' : ''}${WEB ? ' à côté' : ''})`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
