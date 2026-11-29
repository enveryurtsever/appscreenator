/**
 * 100-Concept Creative Art Direction Engine
 * Generates 100 distinct, numbered agency-grade creative concepts (#1..#100),
 * tracked via a non-repeating shuffle bag per app. Once all 100 have been tried,
 * the bag resets automatically and starts a fresh random cycle.
 */

const TYPO_FAMILIES = [
  {
    key: 'editorial-serif',
    label: 'Editorial',
    fontDisplay: '"SF Pro Display", -apple-system, BlinkMacSystemFont, "Inter", sans-serif',
    fontAccent: 'Georgia, "Times New Roman", serif',
    accentStyle: 'italic-serif',
    headlineScale: 1.02,
    headlineWeight: 800
  },
  {
    key: 'kinetic-pill',
    label: 'Kinetic Pop',
    fontDisplay: '"SF Pro Rounded", "SF Pro Display", -apple-system, sans-serif',
    fontAccent: '"SF Pro Rounded", "SF Pro Display", sans-serif',
    accentStyle: 'pill-highlight',
    headlineScale: 1.05,
    headlineWeight: 900
  },
  {
    key: 'swiss-underline',
    label: 'Swiss Modern',
    fontDisplay: '-apple-system, BlinkMacSystemFont, "Inter", "Helvetica Neue", sans-serif',
    fontAccent: '"SF Mono", ui-monospace, Menlo, monospace',
    accentStyle: 'underline-glow',
    headlineScale: 0.98,
    headlineWeight: 800
  },
  {
    key: 'luxe-gradient',
    label: 'Luxe Scenic',
    fontDisplay: '"SF Pro Display", -apple-system, BlinkMacSystemFont, sans-serif',
    fontAccent: 'Georgia, serif',
    accentStyle: 'gradient-accent',
    headlineScale: 1.04,
    headlineWeight: 800
  },
  {
    key: 'vision-glass',
    label: 'Vision Glass',
    fontDisplay: '"SF Pro Display", -apple-system, BlinkMacSystemFont, sans-serif',
    fontAccent: '"SF Pro Display", sans-serif',
    accentStyle: 'glass-tag',
    headlineScale: 1.0,
    headlineWeight: 700
  },
  {
    key: 'poster-pop',
    label: 'Bold Poster',
    fontDisplay: '"SF Pro Display", "Arial Black", -apple-system, sans-serif',
    fontAccent: '"SF Pro Display", sans-serif',
    accentStyle: 'color-pop',
    headlineScale: 1.08,
    headlineWeight: 900
  },
  {
    key: 'minimal-tracked',
    label: 'Nordic Minimal',
    fontDisplay: '"Helvetica Neue", -apple-system, BlinkMacSystemFont, sans-serif',
    fontAccent: 'Georgia, serif',
    accentStyle: 'italic-serif',
    headlineScale: 0.96,
    headlineWeight: 700
  },
  {
    key: 'bold-italic',
    label: 'Dynamic Italic',
    fontDisplay: '"SF Pro Display", -apple-system, sans-serif',
    fontAccent: '"SF Pro Display", sans-serif',
    accentStyle: 'bold-italic',
    headlineScale: 1.05,
    headlineWeight: 800
  },
  {
    key: 'outlined-display',
    label: 'Studio Outline',
    fontDisplay: '"SF Pro Display", "Inter", -apple-system, sans-serif',
    fontAccent: '"SF Pro Display", sans-serif',
    accentStyle: 'outline-accent',
    headlineScale: 1.06,
    headlineWeight: 900
  },
  {
    key: 'mono-accent',
    label: 'Tech Studio',
    fontDisplay: '-apple-system, BlinkMacSystemFont, "Inter", sans-serif',
    fontAccent: '"SF Mono", ui-monospace, Menlo, monospace',
    accentStyle: 'mono-pill',
    headlineScale: 1.0,
    headlineWeight: 800
  }
];

const DECOR_FAMILIES = [
  { key: 'editorial-lines', label: 'Gallery' },
  { key: 'floating-orbs', label: '3D Orbs' },
  { key: 'swiss-grid', label: 'Grid' },
  { key: 'soft-rings', label: 'Halo' },
  { key: 'glass-cards', label: 'Prism' },
  { key: 'poster-watermark', label: 'Poster' },
  { key: 'diagonal-beams', label: 'Beams' },
  { key: 'corner-brackets', label: 'Frame' },
  { key: 'radial-sunburst', label: 'Aura' },
  { key: 'minimal-clean', label: 'Pure' }
];

const LAYOUT_CHOREOGRAPHIES = [
  ['cinematic-poster', 'tilt-left', 'dual-phones', 'split-horizon', 'tilt-right', 'closeup-bleed'],
  ['cinematic-poster', 'dual-phones', 'hero-center', 'tilt-left', 'split-horizon', 'top-peek'],
  ['split-horizon', 'cinematic-poster', 'closeup-bleed', 'dual-phones', 'tilt-right', 'hero-center'],
  ['cinematic-poster', 'closeup-bleed', 'tilt-right', 'dual-phones', 'split-horizon', 'top-peek'],
  ['hero-center', 'split-horizon', 'dual-phones', 'tilt-left', 'cinematic-poster', 'closeup-bleed'],
  ['cinematic-poster', 'tilt-right', 'split-horizon', 'closeup-bleed', 'dual-phones', 'top-peek'],
  ['split-horizon', 'tilt-left', 'cinematic-poster', 'dual-phones', 'closeup-bleed', 'hero-center'],
  ['cinematic-poster', 'hero-center', 'dual-phones', 'tilt-right', 'split-horizon', 'closeup-bleed'],
  ['dual-phones', 'cinematic-poster', 'tilt-left', 'split-horizon', 'closeup-bleed', 'top-peek'],
  ['cinematic-poster', 'split-horizon', 'tilt-right', 'hero-center', 'dual-phones', 'closeup-bleed']
];

const LIGHT_THEME_RHYTHMS = [
  ['logo-bold', 'apple-clean', 'logo-light', 'logo-vibrant', 'apple-clean', 'logo-bold'],
  ['logo-vibrant', 'logo-light', 'logo-bold', 'apple-clean', 'logo-vibrant', 'logo-light'],
  ['logo-bold', 'logo-light', 'logo-vibrant', 'logo-bold', 'apple-clean', 'logo-light'],
  ['apple-clean', 'logo-bold', 'logo-light', 'logo-vibrant', 'logo-bold', 'apple-clean'],
  ['logo-vibrant', 'apple-clean', 'logo-bold', 'logo-light', 'logo-vibrant', 'logo-bold']
];

const DARK_THEME_RHYTHMS = [
  ['logo-dark', 'logo-midnight', 'logo-bold', 'logo-dark', 'logo-vibrant', 'logo-midnight'],
  ['logo-bold', 'logo-dark', 'logo-vibrant', 'logo-midnight', 'logo-bold', 'logo-dark'],
  ['logo-midnight', 'logo-vibrant', 'logo-dark', 'logo-bold', 'logo-midnight', 'logo-vibrant'],
  ['logo-dark', 'logo-bold', 'logo-midnight', 'logo-vibrant', 'logo-dark', 'logo-bold'],
  ['logo-vibrant', 'logo-midnight', 'logo-bold', 'logo-dark', 'logo-vibrant', 'logo-midnight']
];

const AI_STYLE_DIRECTIONS = [
  'golden-hour National Geographic editorial photography, sunlit atmospheric haze, crisp architectural depth',
  'playful Cinema4D glossy 3D clay and translucent glass floating accents, dreamy sunlit clouds, Behance featured',
  'precision geometric glass prisms, subtle light refraction caustics, Stripe and Linear architectural minimalism',
  'dreamy cinematic illustrated sky vista, volumetric morning sunbeams, painterly soft horizon clouds',
  'Apple VisionOS liquid glass sculpture, iridescent pearlescent light waves, ultra-smooth luxury studio bokeh',
  'bold contemporary graphic art poster aesthetic, sculpted luminous ribbons, high-fashion tech campaign',
  'warm 35mm analog editorial film photography, soft lens flare, sunlit modern urban architecture',
  'airy Scandinavian daylight studio photography, clean travertine stone and soft frosted glass shadows',
  'dramatic twilight skyline photography, glowing city lights reflecting on serene water, crisp cinematic framing',
  'vibrant neo-modernist editorial art direction, layered translucent light planes and crisp studio rim light'
];

const FRAMES_LIGHT = ['titanium-dark', 'titanium-natural', 'silver-pro', 'midnight-glass'];
const FRAMES_DARK = ['titanium-natural', 'silver-pro', 'titanium-dark', 'midnight-glass'];

// Build deterministic 100 unique creative concepts (#1 .. #100)
export const ART_DIRECTIONS = Array.from({ length: 100 }, (_, idx) => {
  const num = idx + 1;
  const typo = TYPO_FAMILIES[idx % 10];
  const decor = DECOR_FAMILIES[Math.floor(idx / 10) % 10];
  const layoutSeq = LAYOUT_CHOREOGRAPHIES[(idx + Math.floor(idx / 10) * 3) % 10];
  const aiStyle = AI_STYLE_DIRECTIONS[(idx * 7 + Math.floor(idx / 10)) % 10];
  const lightThemes = LIGHT_THEME_RHYTHMS[idx % LIGHT_THEME_RHYTHMS.length];
  const darkThemes = DARK_THEME_RHYTHMS[idx % DARK_THEME_RHYTHMS.length];

  return {
    number: num,
    id: `concept-${String(num).padStart(3, '0')}`,
    name: `#${String(num).padStart(3, '0')} ${typo.label} × ${decor.label}`,
    fontDisplay: typo.fontDisplay,
    fontAccent: typo.fontAccent,
    accentStyle: typo.accentStyle,
    headlineScale: typo.headlineScale,
    headlineWeight: typo.headlineWeight,
    decorType: decor.key,
    frameLight: FRAMES_LIGHT[idx % FRAMES_LIGHT.length],
    frameDark: FRAMES_DARK[idx % FRAMES_DARK.length],
    layouts: layoutSeq,
    lightThemes,
    darkThemes,
    aiStylePrompt: aiStyle
  };
});

export function getArtDirection(id) {
  return ART_DIRECTIONS.find((d) => d.id === id) || ART_DIRECTIONS[0];
}

/**
 * Picks a random concept from 1..100 that has NOT been tried yet for this app.
 * Once all 100 have been tried, resets the history and starts a fresh random cycle!
 */
export function pickUnusedConcept(usedNumbers = []) {
  const usedSet = new Set((Array.isArray(usedNumbers) ? usedNumbers : []).map(Number));
  let remaining = ART_DIRECTIONS.filter((d) => !usedSet.has(d.number));

  let resetCycle = false;
  if (remaining.length === 0) {
    // All 100 concepts tried! Reset and start fresh randomly
    remaining = ART_DIRECTIONS;
    resetCycle = true;
  }

  const chosen = remaining[Math.floor(Math.random() * remaining.length)];
  const nextUsed = resetCycle ? [chosen.number] : [...usedSet, chosen.number];

  return { chosen, nextUsed, resetCycle };
}

/**
 * Applies a fresh, unused concept from #1..#100 to the app & slides.
 */
export function applyCreativeDirection({ app, slides }) {
  const { chosen, nextUsed, resetCycle } = pickUnusedConcept(app.usedConcepts);
  const isLight = app.themeMode === 'light';
  const themePool = isLight ? chosen.lightThemes : chosen.darkThemes;

  // Pick a laurel slide and 1-2 callout slides variably based on concept number
  const laurelIdx = chosen.number % 3 === 0 ? slides.length - 1 : 0;

  app.artDirection = chosen.id;
  app.artDirectionNumber = chosen.number;
  app.artDirectionName = chosen.name;
  app.usedConcepts = nextUsed;
  app.deviceFrame = isLight ? chosen.frameLight : chosen.frameDark;
  app.creativeSeed = Math.floor(Math.random() * 900000) + 1000;

  slides.forEach((slide, i) => {
    slide.layout = chosen.layouts[i % chosen.layouts.length];
    slide.theme = themePool[i % themePool.length];
    slide.showLogo = i === 0;
    slide.laurelText = i === laurelIdx ? (slide.laurelText || 'Top Rated') : '';

    // Add floating callout card on 1-2 slides (not on widget-collage or phone-zoom-popout which already have rich snippets)
    const canCallout =
      i !== laurelIdx &&
      slide.layout !== 'widget-collage' &&
      slide.layout !== 'phone-zoom-popout' &&
      (i + chosen.number) % 3 === 0;

    if (canCallout) {
      const cleanHead = (slide.headline || '').replace(/\n/g, ' ').trim();
      slide.calloutTitle = cleanHead.split(/\s+/).slice(0, 3).join(' ');
      slide.calloutSub = (slide.subtitle || '').slice(0, 42);
    } else {
      slide.calloutTitle = '';
      slide.calloutSub = '';
    }
  });

  return { ...chosen, triedCount: nextUsed.length, resetCycle };
}
