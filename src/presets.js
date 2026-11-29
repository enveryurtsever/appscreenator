export const STORE_TARGETS = {
  iphone69: {
    id: 'iphone69',
    store: 'app-store',
    folder: 'app-store/iphone-6.9',
    label: 'App Store — iPhone 6.9" (1320×2868)',
    shortLabel: 'iPhone 6.9"',
    width: 1320,
    height: 2868,
    deviceType: 'iphone',
    screenshotField: 'phoneScreenshot'
  },
  iphone67: {
    id: 'iphone67',
    store: 'app-store',
    folder: 'app-store/iphone-6.7',
    label: 'App Store — iPhone 6.7" (1290×2796)',
    shortLabel: 'iPhone 6.7"',
    width: 1290,
    height: 2796,
    deviceType: 'iphone',
    screenshotField: 'phoneScreenshot'
  },
  iphone65: {
    id: 'iphone65',
    store: 'app-store',
    folder: 'app-store/iphone-6.5',
    label: 'App Store — iPhone 6.5" (1242×2688)',
    shortLabel: 'iPhone 6.5"',
    width: 1242,
    height: 2688,
    deviceType: 'iphone',
    screenshotField: 'phoneScreenshot'
  },
  googlePlay: {
    id: 'googlePlay',
    store: 'google-play',
    folder: 'google-play/phone',
    label: 'Google Play — Phone (1080×1920)',
    shortLabel: 'Play Store',
    width: 1080,
    height: 1920,
    deviceType: 'android',
    screenshotField: 'phoneScreenshot'
  },
  googlePlayHd: {
    id: 'googlePlayHd',
    store: 'google-play',
    folder: 'google-play/phone-hd',
    label: 'Google Play — Phone HD (1440×2560)',
    shortLabel: 'Play Store HD',
    width: 1440,
    height: 2560,
    deviceType: 'android',
    screenshotField: 'phoneScreenshot'
  },
  ipad13: {
    id: 'ipad13',
    store: 'app-store',
    folder: 'app-store/ipad-13',
    label: 'App Store — iPad 13" (2064×2752)',
    shortLabel: 'iPad 13"',
    width: 2064,
    height: 2752,
    deviceType: 'ipad',
    screenshotField: 'ipadScreenshot'
  },
  ipad129: {
    id: 'ipad129',
    store: 'app-store',
    folder: 'app-store/ipad-12.9',
    label: 'App Store — iPad 12.9" (2048×2732)',
    shortLabel: 'iPad 12.9"',
    width: 2048,
    height: 2732,
    deviceType: 'ipad',
    screenshotField: 'ipadScreenshot'
  }
};

export const LANGUAGES = [
  { code: 'en', name: 'English (EN)' },
  { code: 'tr', name: 'Türkçe (TR)' },
  { code: 'de', name: 'Deutsch (DE)' },
  { code: 'es', name: 'Español (ES)' },
  { code: 'fr', name: 'Français (FR)' },
  { code: 'it', name: 'Italiano (IT)' },
  { code: 'pt', name: 'Português (PT)' },
  { code: 'ja', name: '日本語 (JA)' },
  { code: 'ko', name: '한국어 (KO)' },
  { code: 'ar', name: 'العربية (AR)' }
];

export const LAYOUTS = [
  { id: 'cinematic-poster', name: 'Cinematic Photo Cover + UI Snippets', description: 'Full-bleed real AI scene with floating cropped UI cards' },
  { id: 'widget-collage', name: 'Floating UI Snippet Collage (No Phone)', description: '3 zoomed UI cards cropped directly from your screenshot' },
  { id: 'phone-zoom-popout', name: 'Phone + Magnified UI Pop-Out', description: 'Device with a giant zoomed snippet popping out in 3D' },
  { id: 'dual-phones', name: 'Dual Overlapping 3D Phones', description: 'Two layered angled phones for agency depth' },
  { id: 'split-horizon', name: 'Scenic Horizon Split', description: 'Vivid thematic photo top half + phone breaking across horizon' },
  { id: 'closeup-bleed', name: 'Giant Close-Up Editorial', description: 'Oversized zoomed phone anchored to edge + bold magazine copy' },
  { id: 'hero-center', name: 'Classic Hero Center', description: 'Centered headline on top, full device below' },
  { id: 'tilt-left', name: 'Angled Left', description: 'Subtle studio perspective angle' },
  { id: 'tilt-right', name: 'Angled Right', description: 'Opposite studio perspective angle' },
  { id: 'top-peek', name: 'Inverted Top Peek', description: 'Device enters from top, headline anchored below' }
];

export const DEVICE_FRAMES = {
  'titanium-dark': {
    name: 'Black Titanium',
    outerGradient: 'linear-gradient(145deg, #525864 0%, #1d2026 32%, #2c313a 68%, #101216 100%)',
    bezelColor: '#0b0c10',
    buttonColor: '#3f4550'
  },
  'titanium-natural': {
    name: 'Natural Titanium',
    outerGradient: 'linear-gradient(145deg, #dcd8d0 0%, #9b968d 38%, #c9c4ba 72%, #7f7a72 100%)',
    bezelColor: '#0e1014',
    buttonColor: '#b9b4aa'
  },
  'silver-pro': {
    name: 'Silver Aluminum',
    outerGradient: 'linear-gradient(145deg, #f3f4f6 0%, #b5bcc7 40%, #e5e7eb 74%, #949ba8 100%)',
    bezelColor: '#111318',
    buttonColor: '#d1d5db'
  },
  'midnight-glass': {
    name: 'Midnight Slate',
    outerGradient: 'linear-gradient(145deg, #334155 0%, #0f172a 45%, #1e293b 80%, #020617 100%)',
    bezelColor: '#040712',
    buttonColor: '#334155'
  }
};

export const THEMES = {
  'logo-bold': { name: 'Logo Bold Hero (Auto)', dynamic: true, variant: 'bold' },
  'logo-light': { name: 'Logo Soft Studio (Light)', dynamic: true, variant: 'soft-light' },
  'logo-vibrant': { name: 'Logo Vibrant Gradient', dynamic: true, variant: 'vibrant' },
  'logo-dark': { name: 'Logo Deep Obsidian (Dark)', dynamic: true, variant: 'deep-dark' },
  'logo-midnight': { name: 'Logo Midnight Aurora (Dark)', dynamic: true, variant: 'midnight-dark' },
  'apple-clean': { name: 'Apple Pure Light', dynamic: true, variant: 'pure-light' }
};

// Color math helpers to derive rich, harmonious agency-grade palettes from any logo hex
function hexToRgb(hex = '#10B981') {
  const clean = String(hex).replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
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

function hsl(h, s, l, a = 1) {
  const hh = ((h % 360) + 360) % 360;
  const ss = Math.max(0, Math.min(100, Math.round(s)));
  const ll = Math.max(0, Math.min(100, Math.round(l)));
  return a < 1 ? `hsla(${hh}, ${ss}%, ${ll}%, ${a})` : `hsl(${hh}, ${ss}%, ${ll}%)`;
}

export function resolveTheme(themeId, appConfig = {}, slideIndex = 0) {
  const base = THEMES[themeId] || THEMES['logo-bold'];
  const [r, g, b] = hexToRgb(appConfig.brandColor || '#10B981');
  const [h, s] = rgbToHsl(r, g, b);
  // Rich, lively, vibrant saturation derived from the logo!
  const sat = Math.max(64, Math.min(92, (s || 65) + 14));

  const [ar, ag, ab] = hexToRgb(appConfig.accentColor || '#06B6D4');
  const [ahRaw, asRaw] = rgbToHsl(ar, ag, ab);
  const ah = Math.abs(ahRaw - h) < 18 ? (h + 28) % 360 : ahRaw;
  const asat = Math.max(68, Math.min(94, (asRaw || 72) + 14));

  const variant = base.variant || 'bold';

  // 1. BOLD BRAND HERO (Rich, saturated brand color backdrop with crisp white typography)
  if (variant === 'bold') {
    return {
      isLight: false,
      bg: hsl(h, Math.min(76, sat + 6), 24),
      mesh: `
        radial-gradient(ellipse 100% 65% at 15% 0%, ${hsl(h, sat + 10, 44, 0.94)} 0%, transparent 62%),
        radial-gradient(ellipse 85% 60% at 92% 15%, ${hsl(ah, asat, 46, 0.72)} 0%, transparent 60%),
        radial-gradient(ellipse 95% 65% at 50% 100%, ${hsl(h, sat + 4, 16, 0.95)} 0%, transparent 70%),
        linear-gradient(165deg, ${hsl(h, sat + 6, 30)} 0%, ${hsl(h, sat + 8, 22)} 55%, ${hsl(h, sat + 4, 15)} 100%)
      `,
      scrimStart: hsl(h, sat + 8, 22, 0.88),
      scrimMid: hsl(h, sat + 6, 26, 0.56),
      scrimEnd: hsl(h, sat + 4, 18, 0.24),
      orbColor: hsl(ah, asat, 58, 0.48),
      text: '#FFFFFF',
      subtext: 'rgba(255, 255, 255, 0.88)',
      accentText: hsl(ah, 95, 76),
      eyebrowBg: 'rgba(255, 255, 255, 0.18)',
      eyebrowBorder: 'rgba(255, 255, 255, 0.32)',
      eyebrowText: '#FFFFFF',
      badgeBg: 'rgba(255, 255, 255, 0.16)',
      badgeBorder: 'rgba(255, 255, 255, 0.28)',
      badgeText: '#FFFFFF',
      ringColor: 'rgba(255, 255, 255, 0.15)'
    };
  }

  // 2. VIBRANT BRAND GRADIENT (Luminous mid-tone brand gradient — Apple/Revolut feel)
  if (variant === 'vibrant') {
    return {
      isLight: false,
      bg: hsl(h, sat + 6, 30),
      mesh: `
        radial-gradient(ellipse 95% 60% at 85% 5%, ${hsl(ah, asat + 6, 50, 0.85)} 0%, transparent 62%),
        radial-gradient(ellipse 90% 65% at 10% 35%, ${hsl(h, sat + 8, 38, 0.92)} 0%, transparent 65%),
        linear-gradient(155deg, ${hsl(h, sat + 6, 34)} 0%, ${hsl((h + 14) % 360, sat + 4, 25)} 60%, ${hsl(h, sat + 4, 18)} 100%)
      `,
      scrimStart: hsl(h, sat + 8, 28, 0.86),
      scrimMid: hsl(h, sat + 6, 32, 0.54),
      scrimEnd: hsl(h, sat + 4, 22, 0.22),
      orbColor: hsl(ah, 92, 68, 0.45),
      text: '#FFFFFF',
      subtext: 'rgba(255, 255, 255, 0.88)',
      accentText: hsl(ah, 96, 80),
      eyebrowBg: 'rgba(255, 255, 255, 0.18)',
      eyebrowBorder: 'rgba(255, 255, 255, 0.32)',
      eyebrowText: '#FFFFFF',
      badgeBg: 'rgba(255, 255, 255, 0.16)',
      badgeBorder: 'rgba(255, 255, 255, 0.28)',
      badgeText: '#FFFFFF',
      ringColor: 'rgba(255, 255, 255, 0.15)'
    };
  }

  // 3. SOFT STUDIO LIGHT (Rich pastel tinted backdrop — NEVER flat gray/white!)
  if (variant === 'soft-light') {
    const shift = slideIndex % 2 === 0 ? 0 : 12;
    return {
      isLight: true,
      bg: hsl(h + shift, 52, 92),
      mesh: `
        radial-gradient(ellipse 95% 55% at 12% 0%, ${hsl(h, sat, 76, 0.62)} 0%, transparent 62%),
        radial-gradient(ellipse 85% 55% at 92% 14%, ${hsl(ah, asat, 78, 0.52)} 0%, transparent 60%),
        radial-gradient(ellipse 100% 60% at 50% 92%, ${hsl(h, sat, 68, 0.48)} 0%, transparent 65%),
        linear-gradient(180deg, ${hsl(h, 54, 94)} 0%, ${hsl(h, 46, 88)} 100%)
      `,
      scrimStart: hsl(h, 52, 93, 0.86),
      scrimMid: hsl(h, 48, 90, 0.52),
      scrimEnd: hsl(h, 45, 86, 0.16),
      orbColor: hsl(h, sat, 52, 0.36),
      text: hsl(h, 62, 12),
      subtext: hsl(h, 32, 26, 0.84),
      accentText: hsl(h, sat + 8, 32),
      eyebrowBg: hsl(h, sat, 40, 0.16),
      eyebrowBorder: hsl(h, sat, 40, 0.32),
      eyebrowText: hsl(h, sat, 22),
      badgeBg: 'rgba(255, 255, 255, 0.78)',
      badgeBorder: hsl(h, sat, 35, 0.22),
      badgeText: hsl(h, 55, 16),
      ringColor: hsl(h, sat, 35, 0.13)
    };
  }

  // 4. PURE APPLE LIGHT (Crisp bright studio surface with strong brand halo behind phone)
  if (variant === 'pure-light') {
    return {
      isLight: true,
      bg: hsl(h, 36, 95),
      mesh: `
        radial-gradient(ellipse 90% 55% at 50% 62%, ${hsl(h, sat, 66, 0.42)} 0%, transparent 62%),
        radial-gradient(ellipse 75% 45% at 85% 8%, ${hsl(ah, asat, 76, 0.38)} 0%, transparent 58%),
        linear-gradient(180deg, ${hsl(h, 38, 97)} 0%, ${hsl(h, 36, 91)} 100%)
      `,
      scrimStart: hsl(h, 40, 96, 0.88),
      scrimMid: hsl(h, 38, 93, 0.52),
      scrimEnd: hsl(h, 35, 90, 0.14),
      orbColor: hsl(h, sat, 50, 0.36),
      text: hsl(h, 58, 11),
      subtext: 'rgba(15, 23, 42, 0.72)',
      accentText: hsl(h, sat + 6, 34),
      eyebrowBg: hsl(h, sat, 42, 0.14),
      eyebrowBorder: hsl(h, sat, 42, 0.28),
      eyebrowText: hsl(h, sat, 24),
      badgeBg: 'rgba(255, 255, 255, 0.88)',
      badgeBorder: hsl(h, sat, 35, 0.16),
      badgeText: hsl(h, 52, 14),
      ringColor: hsl(h, sat, 35, 0.09)
    };
  }

  // 5. MIDNIGHT DARK (Rich dark slate with dramatic brand aurora)
  if (variant === 'midnight-dark') {
    return {
      isLight: false,
      bg: hsl(h, 48, 9),
      mesh: `
        radial-gradient(ellipse 95% 55% at 80% 5%, ${hsl(ah, asat, 46, 0.58)} 0%, transparent 60%),
        radial-gradient(ellipse 85% 55% at 15% 28%, ${hsl(h, sat, 42, 0.62)} 0%, transparent 62%),
        radial-gradient(ellipse 90% 55% at 50% 95%, ${hsl(h, sat, 32, 0.54)} 0%, transparent 65%),
        linear-gradient(180deg, ${hsl(h, 48, 11)} 0%, ${hsl(h, 45, 6)} 100%)
      `,
      scrimStart: hsl(h, 52, 10, 0.88),
      scrimMid: hsl(h, 48, 13, 0.54),
      scrimEnd: hsl(h, 44, 8, 0.2),
      orbColor: hsl(h, sat, 52, 0.52),
      text: '#FFFFFF',
      subtext: 'rgba(241, 245, 249, 0.82)',
      accentText: hsl(ah, 92, 74),
      eyebrowBg: hsl(h, sat, 50, 0.26),
      eyebrowBorder: hsl(h, sat, 65, 0.45),
      eyebrowText: hsl(h, 85, 88),
      badgeBg: 'rgba(255, 255, 255, 0.11)',
      badgeBorder: 'rgba(255, 255, 255, 0.2)',
      badgeText: '#F8FAFC',
      ringColor: 'rgba(255, 255, 255, 0.1)'
    };
  }

  // 6. DEEP OBSIDIAN DARK (Ultra-luxury dark tinted with logo hue)
  return {
    isLight: false,
    bg: hsl(h, 42, 8),
    mesh: `
      radial-gradient(ellipse 90% 55% at 20% 5%, ${hsl(h, sat, 45, 0.66)} 0%, transparent 60%),
      radial-gradient(ellipse 80% 50% at 88% 22%, ${hsl(ah, asat, 44, 0.45)} 0%, transparent 58%),
      radial-gradient(ellipse 90% 60% at 50% 95%, ${hsl(h, sat, 38, 0.52)} 0%, transparent 65%),
      linear-gradient(180deg, ${hsl(h, 44, 10)} 0%, ${hsl(h, 38, 5)} 100%)
    `,
    scrimStart: hsl(h, 48, 9, 0.88),
    scrimMid: hsl(h, 45, 12, 0.52),
    scrimEnd: hsl(h, 40, 7, 0.2),
    orbColor: hsl(h, sat, 48, 0.54),
    text: '#FFFFFF',
    subtext: 'rgba(226, 232, 240, 0.82)',
    accentText: hsl(ah, 92, 75),
    eyebrowBg: hsl(h, sat, 48, 0.24),
    eyebrowBorder: hsl(h, sat, 62, 0.44),
    eyebrowText: hsl(h, 85, 88),
    badgeBg: 'rgba(255, 255, 255, 0.1)',
    badgeBorder: 'rgba(255, 255, 255, 0.2)',
    badgeText: '#FFFFFF',
    ringColor: 'rgba(255, 255, 255, 0.09)'
  };
}
