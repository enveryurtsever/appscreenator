import express from 'express';
import multer from 'multer';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { DEVICE_FRAMES, LANGUAGES, LAYOUTS, STORE_TARGETS, THEMES } from './presets.js';
import {
  PROJECTS_DIR,
  ROOT_DIR,
  buildInitialSlides,
  ensureAppDirs,
  generateForApp,
  generatePreviewBoard,
  getAppPaths,
  loadAppConfig,
  saveAppConfig,
  slugifyAppName
} from './generate.js';
import { extractLogoPaletteSync, generateAiBackdrops, isLocalAiReady, translateSlidesOffline } from './ai-engine.js';
import { detectCopyOverflow } from './overflow-detector.js';
import { ART_DIRECTIONS, applyCreativeDirection } from './art-director.js';
import { runCreativeDirector } from './creative-director.js';
import { orchestrateCreativeDirection } from './creative/orchestrator.js';

const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const PORT = Number(process.env.PORT) || 4173;

const app = express();
app.use(express.json({ limit: '15mb' }));
app.use(express.static(PUBLIC_DIR));
app.use('/projects', express.static(PROJECTS_DIR));

const upload = multer({ storage: multer.memoryStorage() });

// 1. Presets for UI dropdowns
app.get('/api/presets', async (_req, res) => {
  const aiReady = await isLocalAiReady();
  res.json({
    targets: STORE_TARGETS,
    themes: Object.entries(THEMES).map(([id, t]) => ({ id, name: t.name, isLight: Boolean(t.isLight) })),
    layouts: LAYOUTS,
    languages: LANGUAGES,
    aiReady,
    deviceFrames: Object.entries(DEVICE_FRAMES).map(([id, f]) => ({ id, name: f.name }))
  });
});

// 2. List existing apps inside /projects
app.get('/api/apps', async (_req, res) => {
  try {
    await fs.mkdir(PROJECTS_DIR, { recursive: true });
    const entries = await fs.readdir(PROJECTS_DIR, { withFileTypes: true });
    const apps = [];
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      try {
        const cfg = await loadAppConfig(entry.name);
        apps.push({
          slug: entry.name,
          name: cfg.app?.name || entry.name,
          slideCount: cfg.slides?.length || 0,
          logo: cfg.app?.logo ? `/projects/${entry.name}/${cfg.app.logo}` : null
        });
      } catch {
        // Ignore folders without config.json
      }
    }
    res.json({ apps });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Load an existing app's config + assets
app.get('/api/apps/:slug', async (req, res) => {
  try {
    const slug = slugifyAppName(req.params.slug);
    const config = await loadAppConfig(slug);
    const assets = await listAppAssets(slug);
    res.json({ slug, config, assets });
  } catch (err) {
    res.status(404).json({ error: 'Uygulama bulunamadı: ' + err.message });
  }
});

async function listAppAssets(slug) {
  const p = getAppPaths(slug);
  async function readImgs(dir, prefix) {
    try {
      const files = await fs.readdir(dir);
      return files
        .filter((f) => /\.(png|jpe?g|webp|svg)$/i.test(f))
        .sort()
        .map((f) => `${prefix}/${f}`);
    } catch {
      return [];
    }
  }
  const [phone, ipad] = await Promise.all([
    readImgs(p.phoneDir, 'assets/phone'),
    readImgs(p.ipadDir, 'assets/ipad')
  ]);
  return { phone, ipad };
}

// 4. STEP 1 -> Create App Folder, Save Uploads, Build Scenarios, and Generate ONLY App Store Previews
app.post(
  '/api/wizard/start',
  upload.fields([
    { name: 'logo', maxCount: 1 },
    { name: 'phoneScreenshots', maxCount: 20 },
    { name: 'ipadScreenshots', maxCount: 20 }
  ]),
  async (req, res) => {
    try {
      const appName = (req.body.appName || '').trim();
      if (!appName) {
        res.status(400).json({ ok: false, error: 'Uygulama adı boş bırakılamaz.' });
        return;
      }

      const logoFile = req.files?.logo?.[0];
      if (!logoFile) {
        res.status(400).json({ ok: false, error: 'Uygulama logosu yüklenmelidir.' });
        return;
      }

      const phoneFiles = req.files?.phoneScreenshots || [];
      if (phoneFiles.length === 0) {
        res.status(400).json({ ok: false, error: 'En az bir telefon ekran görüntüsü yüklenmelidir.' });
        return;
      }

      // Parse highlights & slide count
      let highlights = [];
      try {
        highlights = JSON.parse(req.body.highlights || '[]');
      } catch {
        highlights = String(req.body.highlights || '')
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
      }

      if (highlights.length === 0) {
        res.status(400).json({ ok: false, error: 'En az bir pazarlama vurgusu (highlight) girilmelidir.' });
        return;
      }

      const slug = slugifyAppName(appName);
      const paths = await ensureAppDirs(slug);

      // Save logo if uploaded & always extract exact dominant logo colors server-side
      let logoRel = '';
      let extractedPalette = null;
      if (logoFile) {
        const ext = path.extname(logoFile.originalname || '.png').toLowerCase() || '.png';
        const logoName = `logo${ext}`;
        const logoAbsPath = path.join(paths.assetsDir, logoName);
        await fs.writeFile(logoAbsPath, logoFile.buffer);
        logoRel = `assets/${logoName}`;
        extractedPalette = extractLogoPaletteSync(logoAbsPath);
      }

      // Save phone screenshots
      const phoneRelPaths = [];
      for (let i = 0; i < phoneFiles.length; i++) {
        const f = phoneFiles[i];
        const ext = path.extname(f.originalname || '.png').toLowerCase() || '.png';
        const cleanBase = path
          .basename(f.originalname || `phone-${i + 1}`, ext)
          .replace(/[^a-zA-Z0-9_-]/g, '-')
          .slice(0, 40);
        const filename = `${String(i + 1).padStart(2, '0')}-${cleanBase}${ext}`;
        await fs.writeFile(path.join(paths.phoneDir, filename), f.buffer);
        phoneRelPaths.push(`assets/phone/${filename}`);
      }

      // Save optional iPad screenshots
      const ipadFiles = req.files?.ipadScreenshots || [];
      const ipadRelPaths = [];
      for (let i = 0; i < ipadFiles.length; i++) {
        const f = ipadFiles[i];
        const ext = path.extname(f.originalname || '.png').toLowerCase() || '.png';
        const cleanBase = path
          .basename(f.originalname || `ipad-${i + 1}`, ext)
          .replace(/[^a-zA-Z0-9_-]/g, '-')
          .slice(0, 40);
        const filename = `${String(i + 1).padStart(2, '0')}-${cleanBase}${ext}`;
        await fs.writeFile(path.join(paths.ipadDir, filename), f.buffer);
        ipadRelPaths.push(`assets/ipad/${filename}`);
      }

      // Slide count & options
      const slideCount = Math.max(1, Math.min(10, Number(req.body.slideCount) || Math.max(phoneRelPaths.length, 4)));
      const themeMode = req.body.themeMode === 'light' ? 'light' : 'dark';
      const language = (req.body.language || 'en').toLowerCase().slice(0, 5);
      const designPrompt = (req.body.designPrompt || '').trim();
      const brandColor = extractedPalette?.brandColor || req.body.brandColor || '#4F46E5';
      const accentColor = extractedPalette?.accentColor || req.body.accentColor || '#06B6D4';
      const deviceFrame = themeMode === 'light' ? 'silver-pro' : 'titanium-dark';

      const slides = buildInitialSlides({
        appName,
        highlights,
        slideCount,
        themeMode,
        language,
        phoneScreenshots: phoneRelPaths,
        ipadScreenshots: ipadRelPaths
      });

      const hasIpad = ipadRelPaths.length > 0;
      const config = {
        app: {
          name: appName,
          slug,
          logo: logoRel,
          brandColor,
          accentColor,
          deviceFrame,
          themeMode,
          language,
          designPrompt
        },
        targets: {
          iphone69: true,
          iphone67: true,
          iphone65: false,
          googlePlay: true,
          googlePlayHd: false,
          ipad13: hasIpad,
          ipad129: false
        },
        slides
      };

      // 1. Run AI Creative Director with benefit taxonomy & prompt compiler
      const brief = await orchestrateCreativeDirection({ app: config.app, slides: config.slides });

      await saveAppConfig(slug, config);
      await fs.writeFile(path.join(paths.baseDir, 'creative-brief.json'), JSON.stringify(brief, null, 2), 'utf-8');

      // 2. Generate independent bespoke FLUX scene per slide using the Creative Director's custom prompts
      const useAi = req.body.useAi === 'true';
      if (useAi && (await isLocalAiReady())) {
        await generateAiBackdrops({ appSlug: slug, config, forceRegenerate: true });
        await saveAppConfig(slug, config);
      }

      // Generate a SINGLE composite preview board PNG showing all App Store slides at once!
      const previewBoard = await generatePreviewBoard({ appSlug: slug, config });
      const assets = await listAppAssets(slug);

      res.json({
        ok: true,
        slug,
        folderPath: paths.baseDir,
        config,
        assets,
        previewBoard
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  }
);

// Roll a brand-new Creative Concept from 1..100 + re-run AI Creative Director!
app.post('/api/wizard/:slug/remix-direction', async (req, res) => {
  try {
    const slug = slugifyAppName(req.params.slug);
    const paths = await ensureAppDirs(slug);
    const { config, regenerateAi = false } = req.body;

    const nextSeed = (config.app.creativeSeed || 1000) + 7919;
    const brief = await orchestrateCreativeDirection({
      app: config.app,
      slides: config.slides,
      seedOverride: nextSeed,
      forceRemix: true
    });
    await fs.writeFile(path.join(paths.baseDir, 'creative-brief.json'), JSON.stringify(brief, null, 2), 'utf-8');

    if (regenerateAi && (await isLocalAiReady())) {
      await generateAiBackdrops({ appSlug: slug, config, forceRegenerate: true });
    }

    await saveAppConfig(slug, config);
    const previewBoard = await generatePreviewBoard({ appSlug: slug, config });
    res.json({
      ok: true,
      slug,
      direction: config.app.artDirectionName || brief.campaignName,
      config,
      previewBoard
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Regenerate local AI 3D scene for 1 slide (or all slides)
app.post('/api/wizard/:slug/regenerate-ai', async (req, res) => {
  try {
    const slug = slugifyAppName(req.params.slug);
    const { config, slideIndices } = req.body;
    await generateAiBackdrops({
      appSlug: slug,
      config,
      slideIndices,
      forceRegenerate: true
    });
    await saveAppConfig(slug, config);
    const previewBoard = await generatePreviewBoard({ appSlug: slug, config });
    res.json({ ok: true, slug, config, previewBoard });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// 5. STEP 2 -> Edit any slide and regenerate the SINGLE preview board image fast
app.post('/api/wizard/:slug/update-preview', async (req, res) => {
  try {
    const slug = slugifyAppName(req.params.slug);
    const { config } = req.body;
    if (!config || !Array.isArray(config.slides) || config.slides.length === 0) {
      res.status(400).json({ ok: false, error: 'En az bir slayt bulunmalıdır.' });
      return;
    }

    for (let i = 0; i < config.slides.length; i++) {
      const s = config.slides[i];
      if (!s.headline || !s.headline.trim()) {
        res.status(400).json({ ok: false, error: `Slayt #${i + 1} için başlık (headline) boş bırakılamaz.` });
        return;
      }
      if (!s.phoneScreenshot || !s.phoneScreenshot.trim()) {
        res.status(400).json({ ok: false, error: `Slayt #${i + 1} için telefon ekran görüntüsü seçilmelidir.` });
        return;
      }
    }

    await saveAppConfig(slug, config);

    const previewBoard = await generatePreviewBoard({ appSlug: slug, config });

    res.json({
      ok: true,
      slug,
      previewBoard
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Upload additional screenshot inside Step 2
app.post('/api/wizard/:slug/upload/:kind', upload.single('file'), async (req, res) => {
  try {
    const slug = slugifyAppName(req.params.slug);
    const paths = await ensureAppDirs(slug);
    const file = req.file;
    if (!file) {
      res.status(400).json({ ok: false, error: 'Dosya seçilmedi.' });
      return;
    }
    const kind = req.params.kind;
    const ext = path.extname(file.originalname || '.png').toLowerCase() || '.png';
    let targetPath;
    let relPath;

    if (kind === 'logo') {
      const name = `logo${ext}`;
      targetPath = path.join(paths.assetsDir, name);
      relPath = `assets/${name}`;
    } else {
      const dir = kind === 'ipad' ? paths.ipadDir : paths.phoneDir;
      const cleanBase = path
        .basename(file.originalname || 'shot', ext)
        .replace(/[^a-zA-Z0-9_-]/g, '-')
        .slice(0, 40);
      const name = `${Date.now().toString().slice(-4)}-${cleanBase}${ext}`;
      targetPath = path.join(dir, name);
      relPath = `assets/${kind === 'ipad' ? 'ipad' : 'phone'}/${name}`;
    }

    await fs.writeFile(targetPath, file.buffer);
    const assets = await listAppAssets(slug);
    res.json({ ok: true, path: relPath, assets });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Pre-export copy overflow check (detects localized captions wrapping over phone frame)
app.post('/api/wizard/:slug/check-overflow', async (req, res) => {
  try {
    const slug = slugifyAppName(req.params.slug);
    const { config, targetIds, exportLanguages } = req.body || {};
    const finalConfig = config || (await loadAppConfig(slug));

    const sourceLang = (finalConfig.app?.language || 'en').toLowerCase();
    const langs =
      Array.isArray(exportLanguages) && exportLanguages.length > 0
        ? [...new Set(exportLanguages.map((l) => String(l).toLowerCase()))]
        : [sourceLang];

    const result = await detectCopyOverflow({
      appSlug: slug,
      config: finalConfig,
      exportLanguages: langs,
      targetIds,
      generatePreviews: true
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// 6. STEP 3 -> User Approved! Generate ALL selected store sizes × ALL selected languages (offline auto-translated!)
app.post('/api/wizard/:slug/approve-all', async (req, res) => {
  try {
    const slug = slugifyAppName(req.params.slug);
    const { config, targetIds, exportLanguages } = req.body || {};
    const finalConfig = config || (await loadAppConfig(slug));
    await saveAppConfig(slug, finalConfig);

    const sourceLang = (finalConfig.app?.language || 'en').toLowerCase();
    const langs =
      Array.isArray(exportLanguages) && exportLanguages.length > 0
        ? [...new Set(exportLanguages.map((l) => String(l).toLowerCase()))]
        : [sourceLang];

    const allGenerated = [];
    const allSkipped = [];
    let outputDir = getAppPaths(slug).outputDir;

    for (const lang of langs) {
      const translatedSlides =
        lang === sourceLang
          ? finalConfig.slides
          : await translateSlidesOffline({
              appSlug: slug,
              slides: finalConfig.slides,
              fromLang: sourceLang,
              toLang: lang
            });

      const mergedSlides = translatedSlides.map((slide, idx) => {
        const sourceSlide = finalConfig.slides[idx] || {};
        const override = sourceSlide.localeOverrides?.[lang];
        if (override) {
          return { ...slide, ...override };
        }
        return slide;
      });

      const langConfig = {
        ...finalConfig,
        app: { ...finalConfig.app, language: lang },
        slides: mergedSlides
      };

      const result = await generateForApp({
        appSlug: slug,
        config: langConfig,
        targetIds
      });
      outputDir = result.outputDir;

      result.generatedFiles.forEach((f) => {
        allGenerated.push({ ...f, language: lang.toUpperCase() });
      });
      allSkipped.push(...result.skipped);
    }

    res.json({
      ok: true,
      slug,
      languages: langs,
      outputDir,
      generatedFiles: allGenerated,
      skipped: allSkipped
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// 7. Open the generated output folder natively (macOS Finder / Windows Explorer / Linux)
app.post('/api/wizard/:slug/open-output', async (req, res) => {
  try {
    const slug = slugifyAppName(req.params.slug);
    const paths = await ensureAppDirs(slug);
    const dir = paths.outputDir;

    const cmd =
      process.platform === 'darwin'
        ? 'open'
        : process.platform === 'win32'
        ? 'explorer'
        : 'xdg-open';

    const child = spawn(cmd, [dir], { detached: true, stdio: 'ignore' });
    child.unref();
    res.json({ ok: true, path: dir });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`\n✨ AppScreenator Sihirbazı hazır: http://localhost:${PORT}`);
  console.log(`📁 Uygulama projeleri klasörü: ${PROJECTS_DIR}\n`);
});
