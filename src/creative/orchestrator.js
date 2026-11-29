/**
 * Master AI Creative Director Orchestrator
 * ----------------------------------------
 * Unifies LLM creative direction + deterministic seeded fallback.
 * Generates CreativeBrief v2 and updates slide configurations without destructively
 * overwriting locked user edits.
 */

import { buildCampaignPalette } from '../creative-director.js';
import { createRng, slideImageSeed, hashString } from './rng.js';
import { compileFluxPrompt } from './prompt-compiler.js';
import { runFallbackCreativeDirector } from './fallback-director.js';
import { runLlmCreativeDirector } from './llm-director.js';

export async function orchestrateCreativeDirection({ app, slides, seedOverride = null, forceRemix = false }) {
  const seed = seedOverride || app.creativeSeed || (hashString(`${app.name}:${Date.now()}`) % 900000 + 1000);
  app.creativeSeed = seed;
  const rng = createRng(seed);

  // 1. Build harmonious logo-based campaign palette
  const palette = buildCampaignPalette(app.brandColor, app.accentColor);

  // 2. Try LLM Creative Director first; fall back seamlessly if unavailable
  let llmBrief = null;
  try {
    llmBrief = await runLlmCreativeDirector({ app, slides, palette });
  } catch (e) {
    // Ignore and proceed to fallback
  }

  let finalBrief;
  if (llmBrief && Array.isArray(llmBrief.slides) && llmBrief.slides.length === slides.length) {
    // LLM succeeded
    const isLight = app.themeMode === 'light';
    const themePool = isLight
      ? ['logo-bold', 'logo-light', 'logo-vibrant', 'apple-clean']
      : ['logo-dark', 'logo-midnight', 'logo-bold', 'logo-vibrant'];

    const slideBriefs = slides.map((slide, idx) => {
      const llmSlide = llmBrief.slides[idx];
      const locks = slide.locks || {};
      const layout = locks.layout ? slide.layout : (llmSlide.layout || slide.layout || 'hero-center');
      const theme = locks.theme ? slide.theme : themePool[idx % themePool.length];
      const conceptTitle = locks.concept ? slide.conceptTitle : (llmSlide.conceptTitle || `Feature ${idx + 1}`);
      const visualMetaphor = locks.concept ? slide.visualMetaphor : (llmSlide.visualMetaphor || '');

      const fluxPrompt = locks.prompt && slide.fluxPrompt
        ? slide.fluxPrompt
        : compileFluxPrompt({
            scene: llmSlide.sceneDescription || visualMetaphor,
            medium: llmBrief.campaignWorld || 'editorial daylight photography',
            lighting: isLight ? 'airy natural morning daylight' : 'dramatic cinematic twilight',
            layout
          });

      const slideSeed = slideImageSeed(seed, idx);

      return {
        slideIndex: idx,
        conceptTitle,
        visualMetaphor,
        marketingBenefit: llmSlide.marketingBenefit,
        layout,
        theme,
        fluxPrompt,
        seed: slideSeed,
        locks
      };
    });

    finalBrief = {
      campaignName: `${app.name} — ${llmBrief.campaignWorld}`,
      creativeWorld: llmBrief.campaignWorld,
      visualLanguage: llmBrief.visualLanguage,
      palette,
      slides: slideBriefs,
      isLlmGenerated: true
    };
  } else {
    // Deterministic fallback
    finalBrief = runFallbackCreativeDirector({ app, slides, rng });
    finalBrief.isLlmGenerated = false;
  }

  // 3. Apply to slide models respecting locks
  slides.forEach((slide, idx) => {
    const sb = finalBrief.slides[idx];
    if (!sb) return;

    if (!slide.locks?.layout) slide.layout = sb.layout;
    if (!slide.locks?.theme) slide.theme = sb.theme;
    if (!slide.locks?.concept) {
      slide.conceptTitle = sb.conceptTitle;
      slide.visualMetaphor = sb.visualMetaphor;
    }
    if (!slide.locks?.prompt) {
      slide.fluxPrompt = sb.fluxPrompt;
    }
    slide.aiBackgroundSeed = sb.seed;
    slide.locks = slide.locks || {};
  });

  app.creativeBrief = finalBrief;
  app.artDirectionName = finalBrief.creativeWorld;

  return finalBrief;
}
