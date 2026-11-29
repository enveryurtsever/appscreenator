/**
 * AI Creative Director Engine
 * ---------------------------
 * Replaces fixed templates with genuine campaign-level art direction:
 * 1. Understands brand identity from app name, highlights, and logo palette
 * 2. Generates a rich, harmonious campaign palette (inspired by logo, NOT blindly monochrome)
 * 3. Analyzes EACH highlight independently to detect unique visual storytelling opportunities
 * 4. Crafts an independent, bespoke FLUX scene prompt for EVERY slide (giving FLUX creative freedom)
 * 5. Assigns complementary typography, framing, and layout choreography across the campaign
 */

function hexToRgb(hex = '#10B981') {
  const clean = String(hex).replace('#', '').padEnd(6, '0').slice(0, 6);
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return '#' + [f(0), f(8), f(4)].map((x) => Math.round(255 * x).toString(16).padStart(2, '0')).join('');
}

function hueToColorWords(h) {
  h = ((h % 360) + 360) % 360;
  if (h < 18 || h >= 342) return 'crimson coral';
  if (h < 45) return 'warm terracotta amber';
  if (h < 72) return 'golden honey';
  if (h < 155) return 'lush emerald green';
  if (h < 195) return 'coastal teal';
  if (h < 248) return 'deep sapphire blue';
  if (h < 292) return 'royal indigo';
  return 'editorial magenta rose';
}

/**
 * Builds an advertising-campaign color system inspired by the logo
 * (brand primary + logo accent + warm ivory/sand + deep midnight contrast + luminous tint)
 * so slides feel like a real agency campaign instead of monochrome copies.
 */
export function buildCampaignPalette(brandColor = '#10B981', accentColor = '#F59E0B') {
  const [br, bg, bb] = hexToRgb(brandColor);
  const [bh, bs] = rgbToHsl(br, bg, bb);
  const [ar, ag, ab] = hexToRgb(accentColor);
  const [ahRaw] = rgbToHsl(ar, ag, ab);
  const ah = Math.abs(ahRaw - bh) < 20 ? (bh + 32) % 360 : ahRaw;

  const sat = Math.max(58, Math.min(86, bs || 68));

  return {
    brandHue: bh,
    accentHue: ah,
    brandWord: hueToColorWords(bh),
    accentWord: hueToColorWords(ah),
    primary: brandColor,
    accent: accentColor,
    deepBrand: hslToHex(bh, Math.min(72, sat), 16),
    vibrantBrand: hslToHex(bh, Math.min(88, sat + 8), 34),
    softTint: hslToHex(bh, 42, 94),
    warmEditorial: hslToHex(ah, 48, 94),
    richContrast: hslToHex((bh + 205) % 360, 42, 13),
    highlightTextLight: hslToHex(bh, Math.min(85, sat + 6), 30),
    highlightTextDark: hslToHex(ah, 92, 74)
  };
}

/**
 * 1. Understand Brand Identity from App Name + Highlights
 */
export function analyzeBrandIdentity(app, slides = []) {
  const allText = [app.name, app.designPrompt, ...slides.map((s) => `${s.headline} ${s.subtitle}`)]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (/immigr|visa|uscis|green card|citizen|passport|usa|america/.test(allText)) {
    return {
      archetype: 'Aspirational Journey & Trust',
      domain: 'immigration',
      tone: 'Confident, hopeful, authoritative, human-centered',
      campaignTagline: 'A New Chapter in America'
    };
  }
  if (/travel|flight|trip|hotel|world|map|tour/.test(allText)) {
    return {
      archetype: 'Cinematic Wanderlust',
      domain: 'travel',
      tone: 'Sunlit, adventurous, effortless, editorial',
      campaignTagline: 'Explore Without Limits'
    };
  }
  if (/finance|budget|crypto|bank|invest|money|wallet|pay/.test(allText)) {
    return {
      archetype: 'Modern Luxury Fintech',
      domain: 'finance',
      tone: 'Sharp, architectural, trustworthy, elevated',
      campaignTagline: 'Clarity Meets Momentum'
    };
  }
  if (/fit|health|workout|meditat|sleep|habit|focus|calm|mind/.test(allText)) {
    return {
      archetype: 'Serene Human Performance',
      domain: 'wellness',
      tone: 'Calm, sculptural, energizing, organic',
      campaignTagline: 'Elevate Every Ritual'
    };
  }
  if (/learn|english|language|quiz|study|course|ai|tutor/.test(allText)) {
    return {
      archetype: 'Intelligent Discovery',
      domain: 'education',
      tone: 'Bright, inspiring, modern, approachable',
      campaignTagline: 'Learn Faster, Naturally'
    };
  }
  return {
    archetype: 'Modern Flagship Product',
    domain: 'general',
    tone: 'Editorial, crisp, high-craft, distinctive',
    campaignTagline: 'Designed for Effortless Flow'
  };
}

/**
 * 2. Detect Unique Visual Opportunity for an INDIVIDUAL Highlight
 * Every slide gets a completely distinct visual metaphor, camera angle, lighting, and setting —
 * NEVER generic repetitive 3D orbs!
 */
function detectSlideVisualOpportunity({ slide, slideIndex, identity, palette, customDesignPrompt, isLight, runSeed }) {
  const text = `${slide.headline || ''} ${slide.subtitle || ''} ${slide.scenario || ''}`.toLowerCase();
  const moodLight = isLight
    ? 'bright airy sunlit lighting, crisp high-key atmosphere, clean open upper third, strictly full-bleed edge-to-edge with no border and no frame'
    : 'dramatic twilight lighting, rich cinematic contrast, clean atmospheric upper third, strictly full-bleed edge-to-edge with no border and no frame';

  // Different photographic / art mediums (strictly borderless full-bleed — no magazine frame words!)
  const mediums = [
    'edge-to-edge borderless full-bleed fine-art photography, shot on Leica 35mm, natural film grain',
    'borderless architectural fine-art photography, sunlit modern composition, Hasselblad medium format',
    'full-bleed cinematic commercial photography, golden-hour lens warmth, crisp depth of field',
    'borderless contemporary digital painting with painterly sunlit skies and crisp atmospheric depth',
    'full-bleed lifestyle photography, airy volumetric sunlight, clean open negative space'
  ];
  const medium = mediums[(runSeed + slideIndex) % mediums.length];

  // If user wrote a custom Design Prompt, weave it directly into Slide 1 and harmonize across the set
  const userDir = customDesignPrompt ? `Inspired by user direction: ${customDesignPrompt}. ` : '';

  // Domain + feature specific visual storytelling!
  if (identity.domain === 'immigration') {
    if (slideIndex === 0 || /hub|all-in-one|overview|welcome/.test(text)) {
      return {
        conceptTitle: 'Golden Arrival — NYC',
        visualMetaphor: 'Iconic sunrise over Manhattan & Statue of Liberty symbolizing a new American chapter',
        fluxPrompt: `${userDir}Breathtaking wide cinematic sunrise photograph of New York City Manhattan skyline and Statue of Liberty across calm harbor water, warm golden morning sunbeams breaking through airy clouds, subtle ${palette.brandWord} harbor reflections, ${medium}, ${moodLight}, NO TEXT, NO LETTERS, NO PHONE, NO WATERMARK`
      };
    }
    if (/advisor|chat|ai|guidance|consult|answer|interview/.test(text)) {
      return {
        conceptTitle: 'Sunlit Clarity',
        visualMetaphor: 'Bright modern sunlit architectural glass atrium in Manhattan representing clear, trustworthy guidance',
        fluxPrompt: `${userDir}Editorial architectural photograph of a bright sunlit modern glass atrium and warm limestone lobby in New York with soft morning shadows and distant city skyline through tall windows, subtle ${palette.brandWord} and ${palette.accentWord} color grading, ${medium}, ${moodLight}, NO TEXT, NO LETTERS, NO PHONE, NO WATERMARK`
      };
    }
    if (/photo|biometric|document|passport|tool/.test(text)) {
      return {
        conceptTitle: 'Precision & Readiness',
        visualMetaphor: 'Clean sunlit studio flat-lay atmosphere with subtle travel compass, glass light refraction, and airy sky',
        fluxPrompt: `${userDir}Minimalist luxury editorial studio scene, crisp sunlit white marble surface with soft natural window shadows, delicate sunlit glass prism reflections and airy sky tones in ${palette.brandWord} and ${palette.accentWord}, ultra-clean negative space, ${medium}, ${moodLight}, NO TEXT, NO LETTERS, NO PHONE, NO WATERMARK`
      };
    }
    if (/state|map|city|match|relocat|community/.test(text)) {
      return {
        conceptTitle: 'Coast to Coast',
        visualMetaphor: 'Sweeping golden-hour view of Golden Gate Bridge / American coastal skyline representing finding your ideal US state',
        fluxPrompt: `${userDir}Breathtaking golden-hour editorial photograph of San Francisco Golden Gate Bridge and California coastline bathed in warm sunlight and soft coastal mist, luminous sky in upper half, harmonious ${palette.brandWord} and ${palette.accentWord} color grading, ${medium}, ${moodLight}, NO TEXT, NO LETTERS, NO PHONE, NO WATERMARK`
      };
    }
    if (/job|career|sponsor|work|resource|visa info/.test(text)) {
      return {
        conceptTitle: 'New Horizons',
        visualMetaphor: 'Sunlit Brooklyn Bridge & modern skyline glass towers representing career ambition and opportunity',
        fluxPrompt: `${userDir}Cinematic editorial photograph looking up toward sunlit Brooklyn Bridge cables and gleaming modern glass skyscrapers in New York against a vast clear morning sky, subtle ${palette.brandWord} and ${palette.accentWord} tones, ${medium}, ${moodLight}, NO TEXT, NO LETTERS, NO PHONE, NO WATERMARK`
      };
    }
    if (/quiz|citizen|test|practice|civics/.test(text)) {
      return {
        conceptTitle: 'Triumphant Milestone',
        visualMetaphor: 'Sunlit Washington D.C. neoclassical marble columns and serene sunrise sky representing citizenship achievement',
        fluxPrompt: `${userDir}Majestic sunlit editorial photograph of Washington D.C. neoclassical white marble colonnade and serene sunrise sky with warm golden light rays, subtle ${palette.brandWord} foliage accents in lower distance, ${medium}, ${moodLight}, NO TEXT, NO LETTERS, NO PHONE, NO WATERMARK`
      };
    }
  }

  // General intelligent per-slide visual metaphors for ANY app domain!
  const generalOpportunities = [
    {
      conceptTitle: 'Flagship Horizon',
      visualMetaphor: 'Expansive architectural vista establishing brand stature and ambition',
      scene: `sweeping sunlit modern architectural skyline and serene open sky with warm golden light rays, harmonious ${palette.brandWord} and ${palette.accentWord} color palette`
    },
    {
      conceptTitle: 'Human Warmth',
      visualMetaphor: 'Sunlit modern studio interior with organic light and architectural depth',
      scene: `bright sunlit minimalist architectural interior with soft natural shadows, warm travertine stone and glass reflections in ${palette.brandWord} and ${palette.accentWord}`
    },
    {
      conceptTitle: 'Atmospheric Flow',
      visualMetaphor: 'Aerial golden-hour clouds and luminous horizon representing effortless speed',
      scene: `cinematic aerial photograph above sunlit soft clouds at golden hour with glowing horizon light in ${palette.brandWord} and ${palette.accentWord}`
    },
    {
      conceptTitle: 'Sculptural Precision',
      visualMetaphor: 'Minimalist sunlit gallery with sculpted light and glass reflections',
      scene: `fine-art minimalist sunlit gallery with dramatic soft architectural arches and warm light beams tinted with ${palette.brandWord} and ${palette.accentWord}`
    },
    {
      conceptTitle: 'Coastal Calm',
      visualMetaphor: 'Serene sunlit coastline and clear sky symbolizing clarity and peace of mind',
      scene: `serene editorial landscape photograph of sunlit coastal cliffs and calm luminous ocean water at morning light, subtle ${palette.brandWord} and ${palette.accentWord} grading`
    },
    {
      conceptTitle: 'Elevated Finale',
      visualMetaphor: 'Dramatic sunlit mountain ridge / city dusk closing the brand story',
      scene: `majestic sunlit mountain horizon with soft morning mist and luminous open sky in ${palette.brandWord} and ${palette.accentWord}`
    }
  ];

  const pick = generalOpportunities[(slideIndex + runSeed) % generalOpportunities.length];
  return {
    conceptTitle: pick.conceptTitle,
    visualMetaphor: pick.visualMetaphor,
    fluxPrompt: `${userDir}Award-winning Apple App Store commercial campaign photography, ${pick.scene}, ${medium}, ${moodLight}, NO TEXT, NO LETTERS, NO NUMBERS, NO PHONE, NO SMARTPHONE, NO WATERMARK`
  };
}

/**
 * 3. Master AI Creative Director:
 * Generates a completely fresh, campaign-grade Creative Brief designing EVERY slide independently!
 */
export function runCreativeDirector({ app, slides }) {
  const palette = buildCampaignPalette(app.brandColor, app.accentColor);
  const identity = analyzeBrandIdentity(app, slides);
  const isLight = app.themeMode === 'light';
  const runSeed = Math.floor(Math.random() * 900000) + 1000;

  // Pick a fresh campaign-wide editorial typography family for this run (100% cohesive across the set)
  const campaignStyles = [
    { name: 'Editorial Magazine Campaign', accentStyle: 'italic-serif', decorType: 'editorial-lines', fontWeight: 800 },
    { name: 'Architectural Modernist', accentStyle: 'underline-glow', decorType: 'corner-brackets', fontWeight: 800 },
    { name: 'Bold Commercial Poster', accentStyle: 'color-pop', decorType: 'minimal-clean', fontWeight: 900 },
    { name: 'Sunlit Lifestyle Story', accentStyle: 'gradient-accent', decorType: 'diagonal-beams', fontWeight: 800 },
    { name: 'Swiss Flagship Studio', accentStyle: 'bold-italic', decorType: 'swiss-grid', fontWeight: 800 }
  ];

  const usedIdx = Array.isArray(app.usedConcepts) ? app.usedConcepts.length : 0;
  const campaignStyle = campaignStyles[(usedIdx + Math.floor(Math.random() * campaignStyles.length)) % campaignStyles.length];

  // Choreograph diverse, clean, uncut layouts across the campaign
  const layoutSequences = [
    ['cinematic-poster', 'tilt-left', 'split-horizon', 'dual-phones', 'tilt-right', 'closeup-bleed'],
    ['cinematic-poster', 'split-horizon', 'dual-phones', 'hero-center', 'closeup-bleed', 'top-peek'],
    ['cinematic-poster', 'closeup-bleed', 'tilt-right', 'split-horizon', 'dual-phones', 'hero-center'],
    ['split-horizon', 'cinematic-poster', 'tilt-left', 'dual-phones', 'closeup-bleed', 'top-peek']
  ];
  const layoutSeq = layoutSequences[runSeed % layoutSequences.length];

  // Independent slide mood alternation (full-bleed photo hero -> airy studio -> vivid brand -> scenic horizon -> crisp contrast!)
  const themeModesLight = ['logo-bold', 'apple-clean', 'logo-light', 'logo-vibrant', 'apple-clean', 'logo-bold'];
  const themeModesDark = ['logo-bold', 'logo-dark', 'logo-midnight', 'logo-vibrant', 'logo-dark', 'logo-bold'];
  const themePool = isLight ? themeModesLight : themeModesDark;

  const slideBriefs = [];

  slides.forEach((slide, i) => {
    const opp = detectSlideVisualOpportunity({
      slide,
      slideIndex: i,
      identity,
      palette,
      customDesignPrompt: app.designPrompt,
      isLight,
      runSeed
    });

    const layout = layoutSeq[i % layoutSeq.length];
    slide.layout = layout;
    slide.theme = themePool[i % themePool.length];
    slide.conceptTitle = opp.conceptTitle;
    slide.visualMetaphor = opp.visualMetaphor;
    slide.fluxPrompt = opp.fluxPrompt;
    slide.showLogo = i === 0;
    slide.laurelText = i === 0 ? (slide.laurelText || 'Top Rated') : '';

    // Add clean floating glass callout pill on 1-2 middle slides
    if (i === 1 || i === 3) {
      const cleanHead = (slide.headline || '').replace(/\n/g, ' ').trim();
      slide.calloutTitle = cleanHead.split(/\s+/).slice(0, 3).join(' ');
      slide.calloutSub = (slide.subtitle || '').slice(0, 44);
    } else {
      slide.calloutTitle = '';
      slide.calloutSub = '';
    }

    slideBriefs.push({
      slide: i + 1,
      conceptTitle: opp.conceptTitle,
      visualMetaphor: opp.visualMetaphor,
      layout,
      fluxPrompt: opp.fluxPrompt
    });
  });

  const conceptNum = ((usedIdx % 100) + 1);
  app.creativeBrief = {
    campaignName: `${identity.archetype} — ${campaignStyle.name}`,
    archetype: identity.archetype,
    domain: identity.domain,
    tone: identity.tone,
    palette,
    accentStyle: campaignStyle.accentStyle,
    decorType: campaignStyle.decorType,
    headlineWeight: campaignStyle.fontWeight,
    slides: slideBriefs
  };
  app.artDirectionName = `#${String(conceptNum).padStart(3, '0')} ${campaignStyle.name}`;
  app.creativeSeed = runSeed;

  return app.creativeBrief;
}
