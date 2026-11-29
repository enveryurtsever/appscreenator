/**
 * Domain-Agnostic Creative Art Direction & Benefit Taxonomy
 * --------------------------------------------------------
 * Translates user marketing highlights into genuine benefit-driven visual metaphors
 * WITHOUT hardcoded industry-to-city/building mappings!
 */

import { createRng, slideImageSeed } from './rng.js';
import { compileFluxPrompt } from './prompt-compiler.js';

// Benefit archetypes mapped from natural language verbs & concepts
const BENEFIT_TAXONOMY = [
  {
    key: 'clarity-guidance',
    matches: /guide|advisor|step|path|answer|consult|clarity|clear|direction|learn|smart|ai/i,
    conceptTitle: 'Clear Horizon & Illumination',
    metaphor: 'Luminous open space, calm morning light, gentle prism refraction, guiding line of vision',
    sceneGenerator: (p, mood) => `serene minimalist sunlit space with soft morning sunbeams illuminating a clear polished pathway, subtle warm ${p.accentWord} and airy ${p.brandWord} atmospheric hues, peaceful open expanse`
  },
  {
    key: 'speed-momentum',
    matches: /fast|instant|quick|second|minute|speed|accelerat|rapid|flow|streak|momentum|launch/i,
    conceptTitle: 'Dynamic Momentum & Flow',
    metaphor: 'Graceful kinetic light streak, sculptural aerodynamic curve, airy wind motion across open space',
    sceneGenerator: (p, mood) => `sculptural fluid ribbons of light sweeping across a calm architectural surface, soft motion atmosphere with translucent ${p.brandWord} and vibrant ${p.accentWord} highlights, airy sunlit velocity`
  },
  {
    key: 'trust-security',
    matches: /trust|secure|safe|privacy|encrypt|reliable|verif|protect|check|validator|official/i,
    conceptTitle: 'Architectural Stature & Balance',
    metaphor: 'Timeless balanced stone arches, solid sculptural geometry, tranquil stability in gentle light',
    sceneGenerator: (p, mood) => `grand tranquil architectural archway in soft natural daylight, refined limestone and frosted glass reflecting soothing ${p.brandWord} tones and warm ${p.accentWord} ambient warmth, solid serene foundation`
  },
  {
    key: 'connection-community',
    matches: /connect|community|network|share|team|people|chat|social|group|match|family/i,
    conceptTitle: 'Harmonious Convergence',
    metaphor: 'Concentric ripples in tranquil water, interlocking sculptural geometry, warm ambient harmony',
    sceneGenerator: (p, mood) => `peaceful tranquil water surface with gentle luminous circular ripples overlapping harmoniously, soft sunlit reflections blending ${p.brandWord} and warm ${p.accentWord} light, airy organic calm`
  },
  {
    key: 'growth-achievement',
    matches: /grow|goal|track|habit|quiz|test|milestone|achiev|success|result|stat|analytics|progress/i,
    conceptTitle: 'Ascending Vista & Elevation',
    metaphor: 'Tiered sunlit natural terraces, ascending gentle elevation, crisp morning vista expanding into the distance',
    sceneGenerator: (p, mood) => `sweeping panoramic sunlit mountain ridge bathed in early golden-hour atmosphere, gentle mist lifting above calm valleys, luminous ${p.brandWord} and ${p.accentWord} morning glow`
  },
  {
    key: 'organization-focus',
    matches: /organi|all-in-one|hub|manage|sync|routine|schedule|calendar|task|tool|overview/i,
    conceptTitle: 'Effortless Equilibrium',
    metaphor: 'Pristine minimalist surface, zen rock and glass balance, spacious negative space, uncluttered serenity',
    sceneGenerator: (p, mood) => `minimalist sculptural arrangement of smooth natural river stone and glass prism on a clean surface, gentle side window shadows, subtle ${p.brandWord} reflection and ${p.accentWord} amber warmth, total calm`
  }
];

// Diverse creative visual worlds (cinematic photo, refined 3D, ethereal surreal, editorial, minimalist product)
export const CREATIVE_WORLDS = [
  {
    id: 'cinematic-editorial-day',
    world: 'Cinematic Daylight Editorial',
    visualLanguage: 'photography',
    medium: 'fine-art editorial daylight photography, shot on medium format Hasselblad with natural atmospheric depth',
    lightingLight: 'bright airy morning sunlight, crisp high-key luminous atmosphere, soft clean fill',
    lightingDark: 'golden-hour sunset warmth, rich amber rim light, deep velvety shadows'
  },
  {
    id: 'refined-studio-sculpture',
    world: 'Contemporary Spatial Design',
    visualLanguage: '3D-architectural',
    medium: 'high-end architectural studio installation, frosted optical glass, honed travertine stone, soft caustics',
    lightingLight: 'diffused museum gallery daylight, gentle clean shadows, soft ambient luminance',
    lightingDark: 'dramatic sculpted studio spotlighting, warm iridescent rim glow, atmospheric contrast'
  },
  {
    id: 'ethereal-nature-calm',
    world: 'Serene Nature & Horizon',
    visualLanguage: 'landscape',
    medium: 'breathtaking landscape fine-art photography, majestic natural elements, vast tranquil sky',
    lightingLight: 'gentle dawn sunrise breaking through airy clouds, soft volumetric sun rays, pristine clarity',
    lightingDark: 'twilight dusk horizon, subtle star-dusted atmospheric haze, serene luminous waters'
  },
  {
    id: 'minimal-product-void',
    world: 'Pure Minimalist Spatial Geometry',
    visualLanguage: 'minimalist',
    medium: 'pure spatial geometry with sculptural paper-like curves and translucent color planes',
    lightingLight: 'pristine high-key white studio lighting, whisper-soft gradients, luminous edge highlight',
    lightingDark: 'deep obsidian spatial void with luminous glowing gradient planes, ultra clean focus'
  }
];

export function classifyHighlightBenefit(highlightText = '') {
  for (const b of BENEFIT_TAXONOMY) {
    if (b.matches.test(highlightText)) {
      return b;
    }
  }
  // Default fallback if no match
  return BENEFIT_TAXONOMY[0];
}

/**
 * Deterministic Fallback Creative Director
 * Produces a complete CreativeBrief v2 using the seeded RNG.
 */
export function runFallbackCreativeDirector({ app, slides, rng }) {
  const isLight = app.themeMode === 'light';
  const world = rng.pick(CREATIVE_WORLDS);
  const palette = app.creativeBrief?.palette || {
    brandWord: 'emerald mint',
    accentWord: 'warm amber',
    primary: app.brandColor || '#10B981',
    accent: app.accentColor || '#F59E0B'
  };

  const layouts = rng.shuffle([
    'hero-center',
    'tilt-left',
    'tilt-right',
    'cinematic-poster',
    'split-horizon',
    'dual-phones',
    'closeup-bleed',
    'top-peek'
  ]);

  const lightThemes = ['logo-bold', 'logo-light', 'logo-vibrant', 'apple-clean'];
  const darkThemes = ['logo-dark', 'logo-midnight', 'logo-bold', 'logo-vibrant'];
  const themePool = isLight ? lightThemes : darkThemes;

  const slideBriefs = slides.map((slide, idx) => {
    // If slide has locks, respect them!
    const locks = slide.locks || {};
    const text = `${slide.headline || ''} ${slide.subtitle || ''} ${slide.scenario || ''}`;
    const benefit = classifyHighlightBenefit(text);

    const layout = locks.layout ? slide.layout : layouts[idx % layouts.length];
    const theme = locks.theme ? slide.theme : themePool[idx % themePool.length];
    const conceptTitle = locks.concept ? slide.conceptTitle : `${benefit.conceptTitle} #${idx + 1}`;
    const visualMetaphor = locks.concept ? slide.visualMetaphor : benefit.metaphor;

    const baseScene = benefit.sceneGenerator(palette, isLight);
    const lighting = isLight ? world.lightingLight : world.lightingDark;

    const fluxPrompt = locks.prompt && slide.fluxPrompt
      ? slide.fluxPrompt
      : compileFluxPrompt({
          scene: baseScene,
          medium: world.medium,
          lighting,
          layout
        });

    const seed = slideImageSeed(app.creativeSeed || 1000, idx);

    return {
      slideIndex: idx,
      conceptTitle,
      visualMetaphor,
      benefitKey: benefit.key,
      layout,
      theme,
      fluxPrompt,
      seed,
      locks
    };
  });

  return {
    campaignName: `${app.name || 'App'} — ${world.world}`,
    creativeWorld: world.world,
    visualLanguage: world.visualLanguage,
    palette,
    worldId: world.id,
    slides: slideBriefs
  };
}
