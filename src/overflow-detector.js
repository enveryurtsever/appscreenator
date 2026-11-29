import path from 'node:path';
import fs from 'node:fs/promises';
import { chromium } from 'playwright';
import { ROOT_DIR, ensureAppDirs, loadImageAsset } from './generate.js';
import { STORE_TARGETS, LANGUAGES } from './presets.js';
import { renderSlideHtml } from './renderer.js';
import { translateSlidesOffline, isLocalAiReady } from './ai-engine.js';

export function getLanguageName(code = 'en') {
  const match = LANGUAGES.find((l) => l.code === String(code).toLowerCase());
  return match ? match.name : String(code).toUpperCase();
}

/**
 * Checks all slides across target export languages for copy wrapping over phone frames
 * or canvas overflow.
 * If overflow is found, generates a visual screenshot preview of that exact slide.
 */
export async function detectCopyOverflow({
  appSlug,
  config,
  exportLanguages = ['en'],
  targetIds,
  generatePreviews = true
} = {}) {
  const paths = appSlug
    ? await ensureAppDirs(appSlug)
    : {
        baseDir: path.join(ROOT_DIR, 'project'),
        outputDir: path.join(ROOT_DIR, 'output')
      };

  const app = config.app || {};
  const slides = Array.isArray(config.slides) ? config.slides : [];
  if (slides.length === 0) {
    return { ok: true, hasOverflow: false, overflowCount: 0, issues: [] };
  }

  // Select representative phone target for overflow measurement (default: iPhone 6.9" 1320x2868)
  const phoneTargets = Object.values(STORE_TARGETS).filter((t) => t.deviceType === 'iphone' || t.deviceType === 'android');
  let testTarget = STORE_TARGETS.iphone69;
  if (Array.isArray(targetIds) && targetIds.length > 0) {
    const selectedPhone = phoneTargets.find((t) => targetIds.includes(t.id));
    if (selectedPhone) testTarget = selectedPhone;
  }

  const sourceLang = (app.language || 'en').toLowerCase();
  const langs = Array.isArray(exportLanguages) && exportLanguages.length > 0
    ? [...new Set(exportLanguages.map((l) => String(l).toLowerCase()))]
    : [sourceLang];

  const assetCache = new Map();
  const logoSrc = (await loadImageAsset(app.logo, paths.baseDir, assetCache)).src;

  const overflowDir = path.join(paths.outputDir, '_overflow');
  if (generatePreviews) {
    await fs.mkdir(overflowDir, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const issues = [];

  try {
    const context = await browser.newContext({ deviceScaleFactor: 1 });
    const page = await context.newPage();
    await page.setViewportSize({ width: testTarget.width, height: testTarget.height });

    for (const lang of langs) {
      // 1. Get slides for this language (offline translation if target differs from source)
      let langSlides = config.slides;
      if (lang !== sourceLang) {
        try {
          langSlides = await translateSlidesOffline({
            appSlug,
            slides: config.slides,
            fromLang: sourceLang,
            toLang: lang
          });
        } catch {
          langSlides = config.slides;
        }
      }

      // Merge per-slide locale overrides if user previously customized this language
      const mergedSlides = langSlides.map((s, idx) => {
        const sourceSlide = config.slides[idx] || {};
        const override = sourceSlide.localeOverrides?.[lang];
        if (override) {
          return { ...s, ...override };
        }
        return s;
      });

      // 2. Test each slide for layout / copy collision
      for (let idx = 0; idx < mergedSlides.length; idx++) {
        const slide = mergedSlides[idx];
        if (!slide) continue;

        const rawShotPath = slide[testTarget.screenshotField] || slide.phoneScreenshot;
        const shotAsset = await loadImageAsset(rawShotPath, paths.baseDir, assetCache);
        const screenshotSrc = shotAsset.src;

        const nextSlide = mergedSlides[(idx + 1) % mergedSlides.length];
        const secondaryShotSrc =
          nextSlide && nextSlide !== slide
            ? (await loadImageAsset(nextSlide[testTarget.screenshotField] || nextSlide.phoneScreenshot, paths.baseDir, assetCache)).src
            : null;
        const aiBgSrc = (await loadImageAsset(slide.aiBackground, paths.baseDir, assetCache)).src;

        const html = renderSlideHtml({
          slide,
          app: { ...app, language: lang },
          target: testTarget,
          screenshotSrc,
          screenshotSize: shotAsset.size,
          secondaryScreenshotSrc: secondaryShotSrc,
          logoSrc,
          aiBgSrc,
          slideIndex: idx
        });

        await page.setContent(html, { waitUntil: 'load' });

        // Evaluate bounding box collision and canvas boundaries
        const evalResult = await page.evaluate(() => {
          function r(el) { return el.getBoundingClientRect(); }
          function overlaps(a, b) {
            return a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
          }

          const copy = document.querySelector('.copy-block');
          const headline = document.querySelector('.headline');
          const subtitle = document.querySelector('.subtitle');
          const shell = document.querySelector('.device-shell:not(.dual-back)');
          const screen = document.querySelector('.device-shell:not(.dual-back) .device-screen');
          const canvas = document.querySelector('.canvas');

          if (!copy) return { hasOverflow: false };

          const cb = r(copy);
          const canB = canvas
            ? r(canvas)
            : { width: window.innerWidth, height: window.innerHeight, top: 0, bottom: window.innerHeight, left: 0, right: window.innerWidth };

          let frameCollision = false;
          let frameCollisionPx = 0;
          let screenCollision = false;
          let screenCollisionPx = 0;
          let canvasOverflowPx = 0;
          let pushedOffCanvasPx = 0;
          const details = [];

          if (shell) {
            const sb = r(shell);
            const isTopPeek = sb.top < cb.top;

            if (overlaps(cb, sb)) {
              frameCollision = true;
              frameCollisionPx = Math.round(isTopPeek ? (sb.bottom - cb.top) : (cb.bottom - sb.top));
              details.push(`Caption wraps over phone frame by ${frameCollisionPx}px`);
            }

            if (screen && overlaps(cb, r(screen))) {
              screenCollision = true;
              const scb = r(screen);
              screenCollisionPx = Math.round(isTopPeek ? (scb.bottom - cb.top) : (cb.bottom - scb.top));
              details.push(`Caption overlaps app screen by ${screenCollisionPx}px`);
            }

            // Caption height pushes device off bottom of canvas
            if (sb.bottom > canB.bottom + 20) {
              pushedOffCanvasPx = Math.round(sb.bottom - canB.bottom);
              details.push(`Caption wraps over safe area and pushes phone frame off screen by ${pushedOffCanvasPx}px`);
            }
          }

          // Safe copy budget (copy should not exceed ~26% of slide canvas height)
          const maxSafeCopyHeight = Math.round(canB.height * 0.26);
          let budgetOverflowPx = 0;
          if (cb.height > maxSafeCopyHeight) {
            budgetOverflowPx = Math.round(cb.height - maxSafeCopyHeight);
            if (!details.length) {
              details.push(`Caption wraps over safe copy budget by ${budgetOverflowPx}px`);
            }
          }

          if (cb.bottom > canB.bottom - 4) {
            canvasOverflowPx = Math.round(cb.bottom - canB.bottom);
            details.push(`Caption overflows canvas bottom by ${canvasOverflowPx}px`);
          }
          if (cb.top < canB.top - 2) {
            details.push(`Caption overflows canvas top by ${Math.round(canB.top - cb.top)}px`);
          }

          let headlineLines = 1;
          if (headline) {
            const rects = headline.getClientRects();
            headlineLines = rects && rects.length > 0 ? rects.length : 1;
          }

          const hasOverflow = frameCollision || screenCollision || pushedOffCanvasPx > 0 || budgetOverflowPx > 0 || canvasOverflowPx > 0;
          const overlapPx = frameCollisionPx || screenCollisionPx || pushedOffCanvasPx || budgetOverflowPx || canvasOverflowPx;

          return {
            hasOverflow,
            overlapPx,
            frameCollision,
            frameCollisionPx,
            screenCollision,
            screenCollisionPx,
            pushedOffCanvasPx,
            budgetOverflowPx,
            canvasOverflowPx,
            headlineLines,
            details,
            text: {
              headline: headline ? headline.innerText.trim() : '',
              subtitle: subtitle ? subtitle.innerText.trim() : ''
            }
          };
        });

        if (evalResult.hasOverflow) {
          const safeId = (slide.id || `slide-${String(idx + 1).padStart(2, '0')}`).replace(/[^a-zA-Z0-9_-]/g, '-');
          let previewUrl = null;

          if (generatePreviews) {
            const previewFileName = `overflow-${lang}-${safeId}.png`;
            const previewFilePath = path.join(overflowDir, previewFileName);
            await page.screenshot({ path: previewFilePath, type: 'png' });
            previewUrl = appSlug
              ? `/projects/${appSlug}/output/_overflow/${previewFileName}`
              : `/output/_overflow/${previewFileName}`;
          }

          const overlapPx = evalResult.overlapPx || 0;
          issues.push({
            slideIndex: idx,
            slideNumber: idx + 1,
            slideId: slide.id || `slide-${idx + 1}`,
            locale: lang,
            localeName: getLanguageName(lang),
            headline: evalResult.text?.headline || slide.headline || '',
            subtitle: evalResult.text?.subtitle || slide.subtitle || '',
            target: testTarget.id,
            targetLabel: testTarget.shortLabel,
            overlapPx,
            headlineLines: evalResult.headlineLines,
            issueType: evalResult.frameCollision ? 'frame_collision' : evalResult.screenCollision ? 'screen_collision' : 'canvas_overflow',
            description: evalResult.details.join(', '),
            previewUrl
          });
        }
      }
    }
  } finally {
    await browser.close();
  }

  return {
    ok: true,
    hasOverflow: issues.length > 0,
    overflowCount: issues.length,
    issues,
    checkedLanguages: langs,
    checkedSlideCount: slides.length
  };
}
