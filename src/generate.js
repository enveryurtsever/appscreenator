import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { STORE_TARGETS } from './presets.js';
import { renderSlideHtml } from './renderer.js';
import { readImageSize } from './image-meta.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ROOT_DIR = path.resolve(__dirname, '..');
export const PROJECTS_DIR = path.join(ROOT_DIR, 'projects');
export const LEGACY_PROJECT_DIR = path.join(ROOT_DIR, 'project');

const MIME_BY_EXT = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml'
};

export function slugifyAppName(name = 'my-app') {
  const trMap = {
    ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u',
    Ç: 'c', Ğ: 'g', İ: 'i', I: 'i', Ö: 'o', Ş: 's', Ü: 'u'
  };
  const replaced = String(name).replace(/[çğıöşüÇĞİIÖŞÜ]/g, (c) => trMap[c] || c);
  const slug = replaced
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'my-app';
}

export function getAppPaths(appSlug) {
  const baseDir = path.join(PROJECTS_DIR, appSlug);
  return {
    baseDir,
    assetsDir: path.join(baseDir, 'assets'),
    phoneDir: path.join(baseDir, 'assets', 'phone'),
    ipadDir: path.join(baseDir, 'assets', 'ipad'),
    configPath: path.join(baseDir, 'config.json'),
    outputDir: path.join(baseDir, 'output')
  };
}

export async function ensureAppDirs(appSlug) {
  const p = getAppPaths(appSlug);
  await fs.mkdir(p.phoneDir, { recursive: true });
  await fs.mkdir(p.ipadDir, { recursive: true });
  await fs.mkdir(p.outputDir, { recursive: true });
  return p;
}

export async function fileToDataUri(filePath, baseDir = LEGACY_PROJECT_DIR) {
  if (!filePath) return null;
  const resolved = path.isAbsolute(filePath) ? filePath : path.join(baseDir, filePath);
  try {
    const buf = await fs.readFile(resolved);
    const ext = path.extname(resolved).toLowerCase();
    const mime = MIME_BY_EXT[ext] || 'image/png';
    return `data:${mime};base64,${buf.toString('base64')}`;
  } catch {
    return null;
  }
}

/**
 * Loads an image as a data URI together with its real pixel size (for aspect-exact device screens).
 * Results are memoized per render batch via the optional cache Map.
 */
export async function loadImageAsset(filePath, baseDir = LEGACY_PROJECT_DIR, cache = null) {
  if (!filePath) return { src: null, size: null };
  const resolved = path.isAbsolute(filePath) ? filePath : path.join(baseDir, filePath);
  if (cache && cache.has(resolved)) return cache.get(resolved);
  let asset = { src: null, size: null };
  try {
    const buf = await fs.readFile(resolved);
    const ext = path.extname(resolved).toLowerCase();
    const mime = MIME_BY_EXT[ext] || 'image/png';
    asset = { src: `data:${mime};base64,${buf.toString('base64')}`, size: readImageSize(buf) };
  } catch {
    // Missing file -> placeholder
  }
  if (cache) cache.set(resolved, asset);
  return asset;
}

export async function loadAppConfig(appSlug) {
  const { configPath } = getAppPaths(appSlug);
  const raw = await fs.readFile(configPath, 'utf-8');
  return JSON.parse(raw);
}

export async function saveAppConfig(appSlug, config) {
  const { configPath } = await ensureAppDirs(appSlug);
  await fs.writeFile(configPath, JSON.stringify(config, null, 2), 'utf-8');
  return configPath;
}

/**
 * Automatically builds smart slide scenarios from user-provided app info,
 * highlights, screenshot list, desired slide count, and style preset.
 */
export function buildInitialSlides({
  appName,
  highlights = [],
  slideCount = 5,
  themeMode = 'light',
  language = 'en',
  phoneScreenshots = [],
  ipadScreenshots = []
}) {
  const count = Math.max(1, Math.min(10, Number(slideCount) || 5));

  // Cohesive multi-slide brand rhythm!
  // Light mode alternates bold brand hero + crisp soft-tinted studio + vibrant accent so light app UIs POP!
  const themeRhythm =
    themeMode === 'light'
      ? ['logo-bold', 'logo-light', 'logo-vibrant', 'apple-clean', 'logo-light', 'logo-bold']
      : ['logo-dark', 'logo-midnight', 'logo-bold', 'logo-dark', 'logo-midnight', 'logo-vibrant'];

  const layoutCycle = ['hero-center', 'tilt-left', 'tilt-right', 'editorial-left', 'bottom-peek', 'top-peek'];

  const cleanHighlights = (Array.isArray(highlights) ? highlights : String(highlights || '').split(/\n|,/))
    .map((h) => h.trim())
    .filter(Boolean);

  const COPY_BY_LANG = {
    en: {
      featured: 'FEATURED',
      featurePrefix: 'FEATURE',
      discoverSub: (hl) => `Experience ${hl.toLowerCase()} effortlessly with ${appName}.`,
      defaults: [
        { eyebrow: 'WELCOME', headline: `Everything You Need\nWith ${appName}`, subtitle: 'Fast, clean, and modern experience built to simplify your daily workflow.', badges: ['Easy to Use', 'Fast & Secure'] },
        { eyebrow: 'SMART FEATURES', headline: 'All Your Tools\nIn One Place', subtitle: 'Stay focused with an intuitive interface designed for clarity and speed.', badges: ['Real-Time', 'Modern UI'] },
        { eyebrow: 'PERFORMANCE', headline: 'Get Things Done\nIn Seconds', subtitle: 'Smart shortcuts and tailored flows keep your momentum going all day.', badges: ['One Tap', 'Seamless Flow'] },
        { eyebrow: 'PERSONALIZED', headline: 'Tailored Around\nYour Routine', subtitle: 'Set your goals and preferences — the app adapts to how you work.', badges: ['Custom Goals', 'Smart Alerts'] },
        { eyebrow: 'EVERYWHERE', headline: 'Private, Synced\nAlways Ready', subtitle: 'Stay effortlessly in sync across all your devices with encrypted storage.', badges: ['Privacy First', 'Instant Sync'] }
      ]
    },
    tr: {
      featured: 'ÖNE ÇIKAN',
      featurePrefix: 'ÖZELLİK',
      discoverSub: (hl) => `${appName} ile ${hl.toLowerCase()} deneyimini hemen keşfet.`,
      defaults: [
        { eyebrow: 'HOŞ GELDİN', headline: `${appName} ile\nHer Şey Kontrolünde`, subtitle: 'Hızlı, sade ve modern deneyimle günlük işlerini zahmetsizce yönet.', badges: ['Kolay Kullanım', 'Hızlı & Güvenli'] },
        { eyebrow: 'AKILLI ÖZELLİKLER', headline: 'İhtiyacın Olan\nHer Şey Tek Yerde', subtitle: 'Karmaşadan uzak, net ve sezgisel arayüzle zamandan tasarruf et.', badges: ['Anlık Takip', 'Modern Tasarım'] },
        { eyebrow: 'PERFORMANS', headline: 'Saniyeler İçinde\nSonuca Ulaş', subtitle: 'Akıllı kısayollar ve kişiselleştirilmiş akışla ritmini hiç kaybetme.', badges: ['Tek Dokunuş', 'Kesintisiz Akış'] },
        { eyebrow: 'KİŞİSELLEŞTİRME', headline: 'Tamamen Sana Özel\nBir Deneyim', subtitle: 'Hedeflerini ve tercihlerini belirle, uygulama sana uyum sağlasın.', badges: ['Esnek Ayarlar', 'Akıllı Bildirimler'] },
        { eyebrow: 'HER YERDE SENİNLE', headline: 'Güvenli, Hızlı ve\nHer Zaman Hazır', subtitle: 'Tüm cihazlarında senkronize çalış, verilerin her an güvende kalsın.', badges: ['Gizlilik Odaklı', 'Anında Senkron'] }
      ]
    },
    de: {
      featured: 'HIGHLIGHT',
      featurePrefix: 'FUNKTION',
      discoverSub: (hl) => `Erlebe ${hl} mühelos mit ${appName}.`,
      defaults: [
        { eyebrow: 'WILLKOMMEN', headline: `Alles im Griff\nMit ${appName}`, subtitle: 'Schnell, klar und modern — gemacht für deinen produktiven Alltag.', badges: ['Intuitiv', 'Schnell & Sicher'] },
        { eyebrow: 'SMART', headline: 'Alle Funktionen\nAn Einem Ort', subtitle: 'Behalte den Überblick mit einer klaren, modernen Oberfläche.', badges: ['Echtzeit', 'Klares Design'] },
        { eyebrow: 'LEISTUNG', headline: 'Ergebnisse in\nSekundenschnelle', subtitle: 'Intelligente Abläufe sparen dir jeden Tag wertvolle Zeit.', badges: ['Ein Tipp', 'Flüssig'] },
        { eyebrow: 'INDIVIDUELL', headline: 'Perfekt Auf Dich\nAbgestimmt', subtitle: 'Setze deine Ziele und passe alles flexibel an deinen Alltag an.', badges: ['Eigene Ziele', 'Smarte Hinweise'] },
        { eyebrow: 'ÜBERALL', headline: 'Sicher & Synchron\nAuf Allen Geräten', subtitle: 'Deine Daten bleiben geschützt und überall sofort aktuell.', badges: ['Datenschutz', 'Sofort-Sync'] }
      ]
    },
    es: {
      featured: 'DESTACADO',
      featurePrefix: 'FUNCIÓN',
      discoverSub: (hl) => `Disfruta de ${hl.toLowerCase()} fácilmente con ${appName}.`,
      defaults: [
        { eyebrow: 'BIENVENIDO', headline: `Todo Bajo Control\nCon ${appName}`, subtitle: 'Una experiencia rápida, limpia y moderna para tu día a día.', badges: ['Fácil de Usar', 'Rápido y Seguro'] },
        { eyebrow: 'INTELIGENTE', headline: 'Todo Lo Que Buscas\nEn Un Solo Lugar', subtitle: 'Diseño claro e intuitivo pensado para ahorrarte tiempo.', badges: ['Tiempo Real', 'Diseño Moderno'] },
        { eyebrow: 'VELOCIDAD', headline: 'Resultados en\nCuestión de Segundos', subtitle: 'Flujos ágiles y atajos inteligentes para avanzar sin fricción.', badges: ['Un Toque', 'Sin Distracciones'] },
        { eyebrow: 'A TU MEDIDA', headline: 'Adaptado a Tu\nRutina Diaria', subtitle: 'Define tus objetivos y deja que la app trabaje a tu ritmo.', badges: ['Metas Propias', 'Avisos Inteligentes'] },
        { eyebrow: 'SIEMPRE CONTIGO', headline: 'Privado y Sincronizado\nEn Cada Dispositivo', subtitle: 'Tus datos siempre protegidos y actualizados al instante.', badges: ['Privacidad', 'Sync Instantáneo'] }
      ]
    },
    fr: {
      featured: 'À LA UNE',
      featurePrefix: 'ATOUT',
      discoverSub: (hl) => `Profitez de ${hl.toLowerCase()} simplement avec ${appName}.`,
      defaults: [
        { eyebrow: 'BIENVENUE', headline: `Gardez le Contrôle\nAvec ${appName}`, subtitle: 'Une expérience rapide, fluide et élégante pour votre quotidien.', badges: ['Simple', 'Rapide & Sûr'] },
        { eyebrow: 'INTELLIGENT', headline: 'Tous Vos Outils\nAu Même Endroit', subtitle: 'Une interface claire et moderne conçue pour aller à l’essentiel.', badges: ['Temps Réel', 'Design Épuré'] },
        { eyebrow: 'EFFICACITÉ', headline: 'Accomplissez Plus\nEn Quelques Secondes', subtitle: 'Des raccourcis intelligents pour garder le rythme sans effort.', badges: ['Un Geste', 'Fluide'] },
        { eyebrow: 'SUR MESURE', headline: 'Pensé Pour Votre\nRythme Quotidien', subtitle: 'Personnalisez vos objectifs et recevez des rappels utiles.', badges: ['Objectifs', 'Rappels Malins'] },
        { eyebrow: 'PARTOUT', headline: 'Privé et Synchronisé\nSur Tous Vos Écrans', subtitle: 'Vos données restent chiffrées et à jour à tout moment.', badges: ['Vie Privée', 'Synchro Instantanée'] }
      ]
    }
  };

  const pack = COPY_BY_LANG[language] || COPY_BY_LANG.en;
  const defaultCopy = pack.defaults;

  const slides = [];
  for (let i = 0; i < count; i++) {
    const num = String(i + 1).padStart(2, '0');
    const fallback = defaultCopy[i % defaultCopy.length];
    const hl = cleanHighlights[i];

    // Turn user highlight into crisp 2-line headline if provided
    let headline = fallback.headline;
    let subtitle = fallback.subtitle;
    let eyebrow = fallback.eyebrow;

    if (hl) {
      if (hl.includes(':') || hl.includes(' - ')) {
        const sep = hl.includes(':') ? ':' : ' - ';
        const [titlePart, ...rest] = hl.split(sep);
        headline = splitTwoLines(titlePart.trim());
        subtitle = rest.join(sep).trim() || fallback.subtitle;
      } else {
        headline = splitTwoLines(hl);
        subtitle = i === 0 ? pack.discoverSub(hl) : fallback.subtitle;
      }
      eyebrow = i === 0 ? pack.featured : `${pack.featurePrefix} ${num}`;
    }

    const phoneShot = phoneScreenshots.length > 0
      ? phoneScreenshots[i % phoneScreenshots.length]
      : '';
    const ipadShot = ipadScreenshots.length > 0
      ? ipadScreenshots[i % ipadScreenshots.length]
      : '';

    slides.push({
      id: `${num}-screen`,
      scenario: hl || `Slide ${i + 1}`,
      layout: layoutCycle[i % layoutCycle.length],
      theme: themeRhythm[i % themeRhythm.length],
      eyebrow,
      headline,
      subtitle,
      showLogo: i === 0,
      // Never invent marketing claims or truncate copy: laurels & callouts are user opt-in only
      laurelText: '',
      calloutTitle: '',
      calloutSub: '',
      badges: [],
      phoneScreenshot: phoneShot,
      ipadScreenshot: ipadShot,
      aiBackground: ''
    });
  }

  return slides;
}

function splitTwoLines(text) {
  const words = text.trim().split(/\s+/);
  if (words.length <= 2) return text.trim();
  const mid = Math.ceil(words.length / 2);
  return `${words.slice(0, mid).join(' ')}\n${words.slice(mid).join(' ')}`;
}

/**
 * Generates store screenshots for a specific app project (or legacy project).
 * Supports filtering by targetIds and/or slideIndices (for fast single-slide regeneration!).
 */
export async function generateForApp({
  appSlug,
  config: providedConfig,
  targetIds,
  slideIndices,
  onProgress
} = {}) {
  const paths = appSlug
    ? await ensureAppDirs(appSlug)
    : {
        baseDir: LEGACY_PROJECT_DIR,
        outputDir: path.join(ROOT_DIR, 'output'),
        configPath: path.join(LEGACY_PROJECT_DIR, 'config.json')
      };

  const config = providedConfig || JSON.parse(await fs.readFile(paths.configPath, 'utf-8'));
  const app = config.app || {};
  const allSlides = Array.isArray(config.slides) ? config.slides : [];

  const targetList = Object.values(STORE_TARGETS).filter((t) => {
    if (Array.isArray(targetIds) && targetIds.length > 0) {
      return targetIds.includes(t.id);
    }
    return Boolean(config.targets?.[t.id]);
  });

  if (allSlides.length === 0) {
    throw new Error('Slayt bulunamadı.');
  }
  if (targetList.length === 0) {
    throw new Error('En az bir hedef cihaz seçilmelidir.');
  }

  const indicesToRender = Array.isArray(slideIndices) && slideIndices.length > 0
    ? slideIndices
    : allSlides.map((_, idx) => idx);

  const assetCache = new Map();
  const logoSrc = (await loadImageAsset(app.logo, paths.baseDir, assetCache)).src;

  const browser = await chromium.launch({ headless: true });
  const generatedFiles = [];
  const skipped = [];

  try {
    const context = await browser.newContext({ deviceScaleFactor: 1 });
    const page = await context.newPage();

    for (const target of targetList) {
      const langFolder = app.language ? app.language.toLowerCase() : 'en';
      const targetDir = path.join(paths.outputDir, langFolder, ...target.folder.split('/'));
      let createdDir = false;

      await page.setViewportSize({ width: target.width, height: target.height });

      for (const i of indicesToRender) {
        const slide = allSlides[i];
        if (!slide) continue;

        const rawShotPath = slide[target.screenshotField];

        if (target.deviceType === 'ipad' && !rawShotPath) {
          skipped.push({ target: target.id, slide: slide.id, reason: 'iPad ekran görüntüsü yok' });
          continue;
        }

        const shotAsset = await loadImageAsset(rawShotPath, paths.baseDir, assetCache);
        const screenshotSrc = shotAsset.src;
        if (target.deviceType === 'ipad' && !screenshotSrc) {
          skipped.push({ target: target.id, slide: slide.id, reason: `Eksik dosya: ${rawShotPath}` });
          continue;
        }

        if (!createdDir) {
          await fs.mkdir(targetDir, { recursive: true });
          createdDir = true;
        }

        const nextSlide = allSlides[(i + 1) % allSlides.length];
        const secondaryShotSrc =
          nextSlide && nextSlide !== slide
            ? (await loadImageAsset(nextSlide[target.screenshotField], paths.baseDir, assetCache)).src
            : null;
        const aiBgSrc = (await loadImageAsset(slide.aiBackground, paths.baseDir, assetCache)).src;
        const html = renderSlideHtml({
          slide,
          app,
          target,
          screenshotSrc,
          screenshotSize: shotAsset.size,
          secondaryScreenshotSrc: secondaryShotSrc,
          logoSrc,
          aiBgSrc,
          slideIndex: i
        });

        await page.setContent(html, { waitUntil: 'load' });
        const safeId = (slide.id || `slide-${String(i + 1).padStart(2, '0')}`).replace(/[^a-zA-Z0-9_-]/g, '-');
        const outFile = path.join(targetDir, `${safeId}.png`);

        await page.screenshot({
          path: outFile,
          type: 'png',
          clip: { x: 0, y: 0, width: target.width, height: target.height }
        });

        const relFromRoot = path.relative(ROOT_DIR, outFile).split(path.sep).join('/');
        const urlPath = appSlug
          ? `/projects/${appSlug}/output/${langFolder}/${target.folder}/${safeId}.png`
          : `/output/${langFolder}/${target.folder}/${safeId}.png`;

        generatedFiles.push({
          target: target.id,
          store: target.store,
          label: target.shortLabel,
          fullLabel: target.label,
          slideIndex: i,
          slideId: slide.id,
          width: target.width,
          height: target.height,
          path: relFromRoot,
          url: urlPath
        });

        if (onProgress) {
          onProgress({ target: target.shortLabel, slide: slide.id, path: relFromRoot });
        }
      }
    }
  } finally {
    await browser.close();
  }

  return {
    appSlug: appSlug || 'default',
    outputDir: paths.outputDir,
    generatedFiles,
    skipped
  };
}

// Keep backwards-compatible export name
export const generateAll = generateForApp;

/**
 * Generates a SINGLE composite preview image (preview-board.png) showing all
 * App Store slides side-by-side so the user can review the entire story at once
 * before approving full high-resolution multi-device export.
 */
export async function generatePreviewBoard({ appSlug, config: providedConfig } = {}) {
  const paths = await ensureAppDirs(appSlug);
  const config = providedConfig || JSON.parse(await fs.readFile(paths.configPath, 'utf-8'));
  const app = config.app || {};
  const slides = Array.isArray(config.slides) ? config.slides : [];
  if (slides.length === 0) {
    throw new Error('Önizleme için en az 1 slayt gerekli.');
  }

  const target = STORE_TARGETS.iphone69;
  const assetCache = new Map();
  const logoSrc = (await loadImageAsset(app.logo, paths.baseDir, assetCache)).src;

  // Keep up to 6 slides in ONE clean horizontal App Store strip (no awkward orphan slide!)
  const cols = slides.length <= 6 ? slides.length : Math.ceil(slides.length / 2);
  const rows = Math.ceil(slides.length / cols);
  const scale = cols >= 6 ? 0.21 : 0.24;
  const cardW = Math.round(target.width * scale);
  const cardH = Math.round(target.height * scale);
  const gap = 22;
  const padX = 36;
  const headerH = 88;
  const labelH = 40;
  const padBottom = 36;

  const boardW = padX * 2 + cols * cardW + (cols - 1) * gap;
  const boardH = headerH + rows * (cardH + labelH) + (rows - 1) * gap + padBottom;

  const slideDocs = await Promise.all(
    slides.map(async (slide, idx) => {
      const nextSlide = slides[(idx + 1) % slides.length];
      const [shot, secondaryShot, aiBg] = await Promise.all([
        loadImageAsset(slide.phoneScreenshot, paths.baseDir, assetCache),
        nextSlide && nextSlide !== slide
          ? loadImageAsset(nextSlide.phoneScreenshot, paths.baseDir, assetCache)
          : Promise.resolve({ src: null }),
        loadImageAsset(slide.aiBackground, paths.baseDir, assetCache)
      ]);
      const shotSrc = shot.src;
      const secondaryShotSrc = secondaryShot.src;
      const aiBgSrc = aiBg.src;
      const html = renderSlideHtml({
        slide,
        app,
        target,
        screenshotSrc: shotSrc,
        screenshotSize: shot.size,
        secondaryScreenshotSrc: secondaryShotSrc,
        logoSrc,
        aiBgSrc,
        slideIndex: idx
      });
      return html.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    })
  );

  const safeAppName = String(app.name || appSlug).replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const langUpper = String(app.language || 'en').toUpperCase();
  const boardHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: ${boardW}px;
    height: ${boardH}px;
    background: radial-gradient(circle at 50% 0%, #171c2e 0%, #090b12 72%);
    color: #f8fafc;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", "Segoe UI", sans-serif;
    overflow: hidden;
  }
  .header {
    height: ${headerH}px;
    padding: 0 ${padX}px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid rgba(255,255,255,0.08);
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .brand img {
    width: 40px;
    height: 40px;
    border-radius: 10px;
    object-fit: cover;
    box-shadow: 0 4px 14px rgba(0,0,0,0.4);
  }
  .brand-title { font-size: 22px; font-weight: 800; letter-spacing: -0.02em; }
  .brand-sub { font-size: 13px; color: #94a3b8; margin-top: 2px; }
  .pill {
    padding: 8px 16px;
    border-radius: 999px;
    background: rgba(99,102,241,0.18);
    border: 1px solid rgba(129,140,248,0.35);
    color: #c7d2fe;
    font-size: 13px;
    font-weight: 700;
  }
  .grid {
    padding: 24px ${padX}px ${padBottom}px;
    display: grid;
    grid-template-columns: repeat(${cols}, ${cardW}px);
    gap: ${gap}px;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .frame {
    width: ${cardW}px;
    height: ${cardH}px;
    border-radius: 18px;
    overflow: hidden;
    box-shadow: 0 18px 46px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.14);
    background: #000;
  }
  .frame iframe {
    width: ${target.width}px;
    height: ${target.height}px;
    border: none;
    transform: scale(${scale});
    transform-origin: top left;
    display: block;
  }
  .meta {
    height: 30px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 13px;
    color: #94a3b8;
    padding: 0 4px;
  }
  .meta strong { color: #f1f5f9; font-weight: 700; }
</style>
</head>
<body>
  <div class="header">
    <div class="brand">
      ${logoSrc ? `<img src="${logoSrc}" alt="logo" />` : ''}
      <div>
        <div class="brand-title">${safeAppName} — App Store Preview (${langUpper})</div>
        <div class="brand-sub">${slides.length} Screens • Approve to generate full high-resolution images for all devices</div>
      </div>
    </div>
    <div class="pill">${app.artDirectionName ? `Style: ${String(app.artDirectionName).replace(/</g, '&lt;')}` : 'Quick Preview Board'}</div>
  </div>
  <div class="grid">
    ${slides
      .map(
        (s, idx) => `
      <div class="card">
        <div class="frame">
          <iframe srcdoc="${slideDocs[idx]}"></iframe>
        </div>
        <div class="meta">
          <strong>#${String(idx + 1).padStart(2, '0')}</strong>
          <span>${s.layout || 'hero-center'} · ${s.theme || 'midnight-aurora'}</span>
        </div>
      </div>`
      )
      .join('')}
  </div>
</body>
</html>`;

  const outFile = path.join(paths.outputDir, 'preview-board.png');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: boardW, height: boardH }, deviceScaleFactor: 1 });
    await page.setContent(boardHtml, { waitUntil: 'load' });
    // Ensure nested srcdoc iframes finish painting
    await page.waitForTimeout(250);
    await page.screenshot({ path: outFile, type: 'png', clip: { x: 0, y: 0, width: boardW, height: boardH } });
  } finally {
    await browser.close();
  }

  return {
    appSlug,
    width: boardW,
    height: boardH,
    path: path.relative(ROOT_DIR, outFile).split(path.sep).join('/'),
    url: `/projects/${appSlug}/output/preview-board.png`
  };
}

// CLI entry: `npm run generate` or `npm run generate -- --app pulseflow`
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const appFlagIdx = process.argv.indexOf('--app');
  const appSlug = appFlagIdx !== -1 ? process.argv[appFlagIdx + 1] : undefined;
  const start = Date.now();
  console.log(`\n🚀 AppScreenator — Export başlıyor (${appSlug ? `projects/${appSlug}` : 'project/'})...\n`);
  generateForApp({
    appSlug,
    onProgress: ({ target, slide, path: relPath }) => {
      console.log(`  ✓ [${target}] ${slide} -> ${relPath}`);
    }
  })
    .then(({ generatedFiles, skipped, outputDir }) => {
      const secs = ((Date.now() - start) / 1000).toFixed(2);
      console.log(`\n✅ Tamamlandı! ${generatedFiles.length} görsel ${secs} saniyede üretildi.`);
      if (skipped.length > 0) {
        console.log(`ℹ️  ${skipped.length} slayt atlandı (iPad görseli eklenmemiş).`);
      }
      console.log(`📁 Çıktı klasörü: ${outputDir}\n`);
    })
    .catch((err) => {
      console.error('\n❌ Export hatası:', err.message);
      process.exit(1);
    });
}
