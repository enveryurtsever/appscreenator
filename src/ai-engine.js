import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { ROOT_DIR, ensureAppDirs } from './generate.js';
import { getArtDirection } from './art-director.js';
import { gpuQueue } from './gpu-queue.js';
import { compileFluxPrompt } from './creative/prompt-compiler.js';

const AI_SCRIPT = path.join(ROOT_DIR, 'ai', 'generate_bg.py');
const PALETTE_SCRIPT = path.join(ROOT_DIR, 'ai', 'extract_palette.py');
const TRANSLATE_SCRIPT = path.join(ROOT_DIR, 'ai', 'translate.py');

export async function translateSlidesOffline({ appSlug, slides, fromLang = 'en', toLang = 'en' }) {
  if (!toLang || fromLang === toLang) return slides;
  const ready = await isLocalAiReady();
  if (!ready) return slides;

  const paths = await ensureAppDirs(appSlug);
  const inPath = path.join(paths.baseDir, `_tr_in_${toLang}.json`);
  const outPath = path.join(paths.baseDir, `_tr_out_${toLang}.json`);
  await fs.writeFile(inPath, JSON.stringify({ fromLang, toLang, slides }), 'utf-8');

  const py = getPythonBin();
  const cacheDir = path.join(ROOT_DIR, '.local-cache');
  await fs.mkdir(path.join(cacheDir, 'data'), { recursive: true });
  await fs.mkdir(path.join(cacheDir, 'config'), { recursive: true });

  await new Promise((resolve, reject) => {
    const proc = spawn(py, [TRANSLATE_SCRIPT, '--input', inPath, '--output', outPath], {
      cwd: ROOT_DIR,
      env: {
        ...process.env,
        XDG_DATA_HOME: path.join(cacheDir, 'data'),
        XDG_CONFIG_HOME: path.join(cacheDir, 'config')
      },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let stderr = '';
    proc.stderr.on('data', (d) => {
      stderr += d.toString();
      process.stderr.write(d);
    });
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Offline translator exited (${code}): ${stderr.slice(-300)}`));
    });
  });

  const translated = JSON.parse(await fs.readFile(outPath, 'utf-8'));
  await Promise.all([fs.rm(inPath, { force: true }), fs.rm(outPath, { force: true })]);
  return translated;
}

export function extractLogoPaletteSync(logoAbsPath) {
  if (!logoAbsPath) return null;
  try {
    const py = getPythonBin();
    const res = spawnSync(py, [PALETTE_SCRIPT, logoAbsPath], { encoding: 'utf-8', timeout: 8000 });
    if (res.status === 0 && res.stdout) {
      const parsed = JSON.parse(res.stdout.trim());
      if (parsed.brandColor && parsed.accentColor) return parsed;
    }
  } catch {
    // Fallback to client colors
  }
  return null;
}

function getPythonBin() {
  const isWin = process.platform === 'win32';
  const venvPy = isWin
    ? path.join(ROOT_DIR, '.venv', 'Scripts', 'python.exe')
    : path.join(ROOT_DIR, '.venv', 'bin', 'python3');
  return venvPy;
}

export async function isLocalAiReady() {
  try {
    await fs.access(getPythonBin());
    return true;
  } catch {
    return false;
  }
}

function hexToColorName(hex = '#10B981') {
  const clean = String(hex).replace('#', '').padEnd(6, '0').slice(0, 6);
  const n = parseInt(clean, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max - min < 22) return 'slate silver';
  let h = 0;
  if (max === r) h = ((g - b) / (max - min)) * 60;
  else if (max === g) h = (2 + (b - r) / (max - min)) * 60;
  else h = (4 + (r - g) / (max - min)) * 60;
  if (h < 0) h += 360;

  if (h < 20 || h >= 340) return 'crimson coral red';
  if (h < 48) return 'warm amber orange';
  if (h < 72) return 'golden sunlight yellow';
  if (h < 155) return 'emerald mint green';
  if (h < 195) return 'teal turquoise cyan';
  if (h < 250) return 'cobalt sapphire blue';
  if (h < 295) return 'royal indigo violet';
  return 'magenta rose pink';
}

/**
 * Crafts art-directed, text-free FLUX prompts tailored to the app's topic,
 * logo color palette, theme mode (light/dark), and each slide's story.
 */
export function buildSlidePrompt({ app, slide, slideIndex }) {
  const colorName = hexToColorName(app.brandColor);
  const accentName = hexToColorName(app.accentColor);
  const isLight = app.themeMode === 'light';
  const topic = `${app.name || ''} ${slide.headline || ''} ${slide.subtitle || ''}`
    .replace(/\n/g, ' ')
    .trim();

  // Real-world cinematic photographic & editorial scenes tailored to the app's actual subject!
  const lower = topic.toLowerCase();
  let sceneSubject =
    'breathtaking minimalist architectural photography with sunlit glass atrium, airy sky clouds, and sculpted geometric light reflections';
  if (/immigr|visa|passport|citizen|uscis|green card|usa|america/.test(lower)) {
    sceneSubject =
      'breathtaking cinematic golden-hour aerial photograph of New York City Manhattan skyline and Statue of Liberty with Brooklyn Bridge in soft distance, warm sunlit clouds in upper sky, luminous emerald harbor reflections, National Geographic editorial photography, ultra sharp, vibrant natural colors';
  } else if (/travel|flight|trip|world|hotel|tour/.test(lower)) {
    sceneSubject =
      'breathtaking cinematic travel photograph of sunlit European landmarks and scenic coastline at golden hour, airplane silhouette in airy upper sky, crisp National Geographic editorial photography';
  } else if (/finance|budget|crypto|money|bank|invest|pay/.test(lower)) {
    sceneSubject =
      'sleek architectural photograph of modern sunlit glass financial skyline at golden hour, dramatic luminous reflections, luxury editorial photography';
  } else if (/health|fit|habit|focus|meditat|sleep|calm|mind/.test(lower)) {
    sceneSubject =
      'serene sunlit modern architectural sanctuary overlooking misty mountains at sunrise, warm golden morning rays, peaceful editorial lifestyle photography';
  } else if (/learn|english|language|quiz|study|book|school/.test(lower)) {
    sceneSubject =
      'bright airy sunlit modern studio desk and architectural library window with soft golden bokeh, warm editorial lifestyle photography';
  }

  const direction = getArtDirection(app.artDirection);
  const customDesignPrompt = (app.designPrompt || '').trim();
  const colorGrade = isLight
    ? `airy sunlit ${colorName} and warm ${accentName} editorial color grading, bright clean open sky in top third for headline readability`
    : `cinematic twilight ${colorName} and glowing ${accentName} color grading, clean atmospheric dark sky in top third for headline readability`;

  if (customDesignPrompt) {
    return [
      'Award-winning commercial Apple App Store promotional scene,',
      `USER DESIGN DIRECTION: ${customDesignPrompt},`,
      colorGrade + ',',
      'ultra-crisp editorial photography, magazine cover composition,',
      'STRICTLY NO TEXT, NO LETTERS, NO NUMBERS, NO WORDS, NO PHONE, NO SMARTPHONE, NO SCREEN, NO WATERMARK'
    ].join(' ');
  }

  return [
    'Award-winning commercial Apple App Store promotional artwork,',
    sceneSubject + ',',
    colorGrade + ',',
    direction.aiStylePrompt + ',',
    'magazine cover composition, 8k crisp detail,',
    'STRICTLY NO TEXT, NO LETTERS, NO NUMBERS, NO WORDS, NO PHONE, NO SMARTPHONE, NO SCREEN, NO WATERMARK'
  ].join(' ');
}

/**
 * Runs the local Python AI script (mflux FLUX.1-schnell on Mac, diffusers on Win/Linux)
 * to generate bespoke art-directed backdrops for the requested slides.
 */
export async function generateAiBackdrops({ appSlug, config, slideIndices, forceRegenerate = false, onProgress = null }) {
  const ready = await isLocalAiReady();
  if (!ready) {
    throw new Error('Local AI environment (.venv) is not installed yet.');
  }

  const paths = await ensureAppDirs(appSlug);
  const aiBgDir = path.join(paths.assetsDir, 'ai-bg');
  await fs.mkdir(aiBgDir, { recursive: true });

  const slides = config.slides || [];
  const isFullSet = !Array.isArray(slideIndices) || slideIndices.length === 0;
  const indices = isFullSet ? slides.map((_, idx) => idx) : slideIndices;

  const jobs = [];
  for (const idx of indices) {
    const slide = slides[idx];
    if (!slide) continue;
    const filename = `bg-${String(idx + 1).padStart(2, '0')}.png`;
    const outPath = path.join(aiBgDir, filename);
    const relPath = `assets/ai-bg/${filename}`;

    if (!forceRegenerate) {
      try {
        await fs.access(outPath);
        slide.aiBackground = relPath;
        continue;
      } catch {
        // Needs generation
      }
    }

    const prompt =
      (slide.fluxPrompt && slide.fluxPrompt.trim()) ||
      buildSlidePrompt({ app: config.app || {}, slide, slideIndex: idx });
    const seed =
      (slide.aiBackgroundSeed || (config.app?.creativeSeed || 1000) + idx * 137) +
      (forceRegenerate ? Math.floor(Math.random() * 9000) : 0);

    // Exact portrait aspect 0.459 (448x976), multiple of 16
    jobs.push({
      slideIndex: idx,
      prompt,
      seed,
      width: 448,
      height: 976,
      output: outPath,
      relPath
    });
  }

  if (jobs.length === 0) {
    return { generatedCount: 0 };
  }

  // Run through GPU Concurrency Queue to avoid multi-process VRAM spikes on Apple Silicon 16GB
  return await gpuQueue.enqueue(async (updateProgress) => {
    const jobId = `jobs_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const jobsFile = path.join(aiBgDir, `_${jobId}.json`);
    await fs.writeFile(jobsFile, JSON.stringify(jobs, null, 2), 'utf-8');

    const py = getPythonBin();
    try {
      await new Promise((resolve, reject) => {
        const proc = spawn(py, [AI_SCRIPT, '--jobs', jobsFile, '--steps', '3'], {
          cwd: ROOT_DIR,
          stdio: ['ignore', 'pipe', 'pipe']
        });

        let stderr = '';
        proc.stdout.on('data', (d) => {
          const str = d.toString();
          process.stdout.write(d);
          if (updateProgress && str.includes('Generating')) {
            updateProgress(50, str.trim());
          }
        });
        proc.stderr.on('data', (d) => {
          stderr += d.toString();
          process.stderr.write(d);
        });
        proc.on('error', reject);
        proc.on('close', (code) => {
          if (code === 0) resolve();
          else reject(new Error(`AI generator exited with code ${code}: ${stderr.slice(-400)}`));
        });
      });

      for (const j of jobs) {
        if (slides[j.slideIndex]) {
          slides[j.slideIndex].aiBackground = j.relPath;
        }
      }

      return { generatedCount: jobs.length };
    } finally {
      await fs.rm(jobsFile, { force: true });
    }
  }, { appSlug, slideCount: jobs.length });
}
