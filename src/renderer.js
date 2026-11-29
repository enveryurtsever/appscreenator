import { DEVICE_FRAMES, resolveTheme } from './presets.js';
import { getArtDirection } from './art-director.js';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatCreativeHeadline(text = '', accentStyle = 'color-pop') {
  const lines = String(text).split('\n').filter((l) => l.length > 0);
  if (lines.length === 0) return '';
  // Emphasize the last word of the last line for authentic agency editorial rhythm
  const lastIdx = lines.length - 1;
  const words = lines[lastIdx].trim().split(/\s+/);
  if (words.length >= 2) {
    const keyWord = words.pop();
    lines[lastIdx] = `${escapeHtml(words.join(' '))} <span class="hl-accent hl-${accentStyle}">${escapeHtml(keyWord)}</span>`;
  } else {
    lines[lastIdx] = `<span class="hl-accent hl-${accentStyle}">${escapeHtml(lines[lastIdx])}</span>`;
  }
  return lines
    .map((line, i) => (i === lastIdx ? line : escapeHtml(line)))
    .join('<br/>');
}

const DEFAULT_SCREEN_ASPECT = { ipad: 4 / 3, android: 20 / 9.2, iphone: 19.5 / 9 };
const SCREEN_ASPECT_RANGE = { ipad: [1.2, 1.56], phone: [1.6, 2.4] };

/**
 * Device screen aspect (height / width). Uses the real screenshot aspect when it is a
 * plausible portrait device screen; otherwise falls back to the default device aspect and
 * the screenshot is letterboxed (object-fit: contain) — still never cropped or distorted.
 */
export function resolveScreenAspect({ screenshotSize, isIpad = false, isAndroid = false } = {}) {
  const fallback = isIpad ? DEFAULT_SCREEN_ASPECT.ipad : isAndroid ? DEFAULT_SCREEN_ASPECT.android : DEFAULT_SCREEN_ASPECT.iphone;
  const w = Number(screenshotSize?.width);
  const h = Number(screenshotSize?.height);
  if (!w || !h) return fallback;
  const aspect = h / w;
  const [min, max] = isIpad ? SCREEN_ASPECT_RANGE.ipad : SCREEN_ASPECT_RANGE.phone;
  return aspect >= min && aspect <= max ? aspect : fallback;
}

/**
 * In-page guard executed before capture:
 *  1. moves any callout card that would cover the primary app screen into the copy block,
 *  2. keeps every device fully inside the canvas horizontally (shift, then shrink if needed),
 *  3. publishes an integrity report (window.__ASG_INTEGRITY__) used by tests and QA.
 */
function integrityGuardScript({ width, height }) {
  return `<script>
(function () {
  var W = ${width}, H = ${height}, M = Math.round(W * 0.02);
  function r(el) { return el.getBoundingClientRect(); }
  function overlaps(a, b) { return a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1; }
  var primaryScreen = document.querySelector('.device-shell:not(.dual-back) .device-screen');

  var pop = document.querySelector('.popout-card');
  var copy = document.querySelector('.copy-block');
  if (pop && primaryScreen && copy && overlaps(r(pop), r(primaryScreen))) {
    pop.classList.add('inline');
    copy.appendChild(pop);
  }

  document.querySelectorAll('.device-shell').forEach(function (shell) {
    for (var i = 0; i < 4; i++) {
      var b = r(shell);
      var avail = W - 2 * M;
      if (b.width > avail + 0.5) {
        var cur = parseFloat(shell.style.scale || '1');
        shell.style.scale = String(cur * (avail / b.width));
        continue;
      }
      var dx = 0;
      if (b.left < M) dx = M - b.left;
      else if (b.right > W - M) dx = (W - M) - b.right;
      if (Math.abs(dx) < 0.5) break;
      var x = parseFloat((shell.style.translate || '0px').split(' ')[0]) || 0;
      shell.style.translate = (x + dx) + 'px 0px';
    }
  });

  var screens = [].slice.call(document.querySelectorAll('.device-screen')).map(function (sc) {
    var img = sc.querySelector('.screen-img');
    var b = r(sc);
    var visW = Math.max(0, Math.min(b.right, W) - Math.max(b.left, 0));
    var visH = Math.max(0, Math.min(b.bottom, H) - Math.max(b.top, 0));
    return {
      primary: !sc.closest('.dual-back'),
      hasImage: Boolean(img),
      objectFit: img ? getComputedStyle(img).objectFit : null,
      boxAspect: sc.clientWidth ? sc.clientHeight / sc.clientWidth : 0,
      rect: { left: b.left, top: b.top, right: b.right, bottom: b.bottom },
      horizontallyInside: b.left >= -0.5 && b.right <= W + 0.5,
      visibleFraction: b.width && b.height ? (visW * visH) / (b.width * b.height) : 0
    };
  });

  var obstructions = [];
  if (primaryScreen) {
    var ps = r(primaryScreen);
    var sel = '.copy-block, .copy-block *, .popout-card, .zoom-popout-card, .decor-spark, .decor-swiss-tag, .decor-watermark';
    document.querySelectorAll(sel).forEach(function (el) {
      var z = parseInt(getComputedStyle(el).zIndex, 10);
      var eb = r(el);
      if (eb.width === 0 || eb.height === 0) return;
      if (el.classList.contains('decor-watermark') && !(z > 4)) return;
      if (overlaps(eb, ps)) obstructions.push(el.className || el.tagName);
    });
  }

  var primaryShell = document.querySelector('.device-shell:not(.dual-back)');
  var frameCollision = false;
  var frameCollisionPx = 0;
  var overflowDetails = [];
  if (copy && primaryShell) {
    var cb = r(copy);
    var sb = r(primaryShell);
    var isTop = sb.top < cb.top;
    if (overlaps(cb, sb)) {
      frameCollision = true;
      frameCollisionPx = Math.round(isTop ? (sb.bottom - cb.top) : (cb.bottom - sb.top));
      overflowDetails.push('Caption wraps over device frame by ' + frameCollisionPx + 'px');
    }
    if (cb.bottom > H) {
      overflowDetails.push('Caption overflows bottom of canvas by ' + Math.round(cb.bottom - H) + 'px');
    }
  }

  function txt(selector) { var el = document.querySelector(selector); return el ? el.innerText : null; }
  window.__ASG_INTEGRITY__ = {
    canvas: { width: W, height: H },
    screens: screens,
    obstructions: obstructions,
    overflow: {
      hasOverflow: frameCollision || obstructions.length > 0 || overflowDetails.length > 0,
      frameCollision: frameCollision,
      frameCollisionPx: frameCollisionPx,
      details: overflowDetails
    },
    text: {
      headline: txt('.headline'),
      subtitle: txt('.subtitle'),
      eyebrow: txt('.eyebrow'),
      calloutTitle: txt('.popout-title'),
      calloutSub: txt('.popout-sub'),
      laurel: txt('.laurel-text')
    }
  };
})();
</script>`;
}

/**
 * Agency-grade App Store / Google Play / iPad slide renderer.
 * Clean editorial typography, bold brand-driven backdrops, ultra-crisp device hardware,
 * and zero clutter.
 */
export function renderSlideHtml({
  slide,
  app,
  target,
  screenshotSrc,
  secondaryScreenshotSrc,
  screenshotSize = null,
  logoSrc,
  aiBgSrc,
  slideIndex = 0
}) {
  const { width, height, deviceType } = target;
  const theme = resolveTheme(slide.theme, app, slideIndex);
  const baseDirection = getArtDirection(app.artDirection);
  const brief = app.creativeBrief || {};
  const direction = {
    ...baseDirection,
    accentStyle: brief.accentStyle || baseDirection.accentStyle,
    decorType: brief.decorType || (baseDirection.decorType === 'floating-orbs' ? 'editorial-lines' : baseDirection.decorType),
    headlineWeight: brief.headlineWeight || baseDirection.headlineWeight
  };
  const hasAiBg = Boolean(aiBgSrc);
  const frame =
    DEVICE_FRAMES[slide.deviceFrame || app.deviceFrame || 'titanium-dark'] ||
    DEVICE_FRAMES['titanium-dark'];
  const layout = slide.layout || 'hero-center';

  const isIpad = deviceType === 'ipad';
  const isAndroid = deviceType === 'android';
  const aspect = height / width;

  const isTopPeek = layout === 'top-peek';
  const isBottomPeek = layout === 'bottom-peek';
  const isTiltLeft = layout === 'tilt-left';
  const isTiltRight = layout === 'tilt-right';
  const isEditorialLeft = layout === 'editorial-left' || layout === 'closeup-bleed';
  const isCinematicPoster = layout === 'cinematic-poster';
  const isWidgetCollage = layout === 'widget-collage';
  const isPhoneZoomPopout = layout === 'phone-zoom-popout';
  const isDualPhones = layout === 'dual-phones';
  const isSplitHorizon = layout === 'split-horizon';
  const isCloseupBleed = layout === 'closeup-bleed';

  // On full-bleed photographic scenes (cinematic-poster & split-horizon), force crisp white headline over photo!
  const textOverPhoto = (isCinematicPoster || isSplitHorizon) && hasAiBg;

  // Generous studio margins & bold editorial scale
  const padX = Math.round(width * (isIpad ? 0.075 : 0.08));
  const padTop = Math.round(height * (isIpad ? 0.055 : aspect < 1.85 ? 0.052 : 0.062));
  const padBottom = Math.round(height * (isIpad ? 0.05 : 0.052));

  const headlineSize = Math.round(
    width * (isIpad ? 0.062 : aspect < 1.85 ? 0.088 : 0.096) * (direction.headlineScale || 1)
  );
  const subtitleSize = Math.round(width * (isIpad ? 0.024 : aspect < 1.85 ? 0.034 : 0.037));
  const eyebrowSize = Math.round(width * (isIpad ? 0.015 : 0.022));
  const badgeSize = Math.round(width * (isIpad ? 0.016 : 0.023));
  const logoSize = Math.round(width * (isIpad ? 0.044 : 0.068));

  // Large, confident device sizing so app UI is super readable in store search
  let deviceWidth;
  if (isIpad) {
    deviceWidth = Math.round(width * (isBottomPeek || isTopPeek ? 0.8 : 0.75));
  } else if (aspect < 1.85) {
    deviceWidth = Math.round(width * (isBottomPeek || isTopPeek ? 0.78 : 0.69));
  } else {
    deviceWidth = Math.round(width * (isBottomPeek || isTopPeek ? 0.87 : 0.81));
  }

  const outerRadius = Math.round(deviceWidth * (isIpad ? 0.052 : isAndroid ? 0.105 : 0.142));
  const bezelPad = Math.round(deviceWidth * (isIpad ? 0.022 : isAndroid ? 0.02 : 0.025));
  const outerRim = Math.max(4, Math.round(deviceWidth * 0.0085));

  // SCREENSHOT INTEGRITY: the device screen adopts the real screenshot aspect ratio,
  // so the original UI is shown complete — never cropped, never stretched.
  const screenAspect = resolveScreenAspect({ screenshotSize, isIpad, isAndroid });
  const screenInnerWidth = deviceWidth - 2 * (outerRim + bezelPad);
  const deviceHeight = Math.round(screenInnerWidth * screenAspect + 2 * (outerRim + bezelPad));
  const screenRadius = Math.max(10, outerRadius - bezelPad);

  // Subtle, non-intrusive top bezel camera details (never covers app header!)
  const punchSize = Math.round(deviceWidth * 0.028);
  const punchTop = Math.round(bezelPad + deviceWidth * 0.018);

  const badges = Array.isArray(slide.badges) ? slide.badges.filter(Boolean) : [];
  const showLogo = Boolean(slide.showLogo && logoSrc);

  let deviceTransform = 'none';
  let deviceMarginTop = Math.round(height * (isIpad ? 0.034 : 0.038));
  let deviceMarginBottom = 0;

  if (isTiltLeft) {
    deviceTransform = `perspective(${Math.round(width * 2.4)}px) rotateY(7deg) rotateZ(-3.5deg) translateX(${Math.round(width * 0.025)}px)`;
    deviceMarginTop = Math.round(height * 0.042);
  } else if (isTiltRight) {
    deviceTransform = `perspective(${Math.round(width * 2.4)}px) rotateY(-7deg) rotateZ(3.5deg) translateX(-${Math.round(width * 0.025)}px)`;
    deviceMarginTop = Math.round(height * 0.042);
  } else if (isCloseupBleed) {
    deviceTransform = `scale(1.18) translateX(${Math.round(width * 0.14)}px) translateY(${Math.round(height * 0.04)}px)`;
    deviceMarginTop = Math.round(height * 0.032);
  } else if (isPhoneZoomPopout) {
    deviceTransform = `scale(0.92) translateX(-${Math.round(width * 0.09)}px) rotateZ(-2.5deg)`;
    deviceMarginTop = Math.round(height * 0.035);
  } else if (isEditorialLeft) {
    deviceTransform = `translateX(${Math.round(width * 0.05)}px)`;
    deviceMarginTop = Math.round(height * 0.035);
  } else if (isBottomPeek) {
    deviceMarginTop = Math.round(height * 0.032);
  } else if (isTopPeek) {
    deviceMarginTop = -Math.round(deviceHeight * (isIpad ? 0.16 : 0.18));
    deviceMarginBottom = Math.round(height * 0.036);
  }

  const brandHeaderHtml = showLogo
    ? `
      <div class="brand-pill">
        <img class="brand-logo" src="${logoSrc}" alt="${escapeHtml(app.name || 'App')}" />
        <span class="brand-name">${escapeHtml(app.name || '')}</span>
      </div>
    `
    : '';

  const eyebrowHtml =
    slide.eyebrow && !showLogo
      ? `<div class="eyebrow">${escapeHtml(slide.eyebrow)}</div>`
      : '';

  const badgesHtml = badges.length
    ? `
      <div class="badges">
        ${badges
      .map(
        (b) => `
          <div class="badge">
            <span>${escapeHtml(b)}</span>
          </div>`
      )
      .join('')}
      </div>
    `
    : '';

  const laurelHtml = slide.laurelText
    ? `
      <div class="laurel-badge">
        <svg class="laurel-svg" viewBox="0 0 28 48" fill="none"><path d="M22 44C12 37 6 26 7 12C7.4 8 9 4 11 2" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="14" cy="10" rx="5.5" ry="2.6" transform="rotate(-35 14 10)" fill="currentColor"/><ellipse cx="10" cy="18" rx="5.5" ry="2.6" transform="rotate(-20 10 18)" fill="currentColor"/><ellipse cx="10" cy="27" rx="5.5" ry="2.6" transform="rotate(-5 10 27)" fill="currentColor"/><ellipse cx="14" cy="36" rx="5.5" ry="2.6" transform="rotate(15 14 36)" fill="currentColor"/></svg>
        <div class="laurel-text">${escapeHtml(slide.laurelText)}</div>
        <svg class="laurel-svg flip" viewBox="0 0 28 48" fill="none"><path d="M22 44C12 37 6 26 7 12C7.4 8 9 4 11 2" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="14" cy="10" rx="5.5" ry="2.6" transform="rotate(-35 14 10)" fill="currentColor"/><ellipse cx="10" cy="18" rx="5.5" ry="2.6" transform="rotate(-20 10 18)" fill="currentColor"/><ellipse cx="10" cy="27" rx="5.5" ry="2.6" transform="rotate(-5 10 27)" fill="currentColor"/><ellipse cx="14" cy="36" rx="5.5" ry="2.6" transform="rotate(15 14 36)" fill="currentColor"/></svg>
      </div>
    `
    : '';

  const calloutHtml = slide.calloutTitle
    ? `
      <div class="popout-card ${slideIndex % 2 === 0 ? 'pop-right' : 'pop-left'}">
        <div class="popout-icon">✦</div>
        <div>
          <div class="popout-title">${escapeHtml(slide.calloutTitle)}</div>
          ${slide.calloutSub ? `<div class="popout-sub">${escapeHtml(slide.calloutSub)}</div>` : ''}
        </div>
      </div>
    `
    : '';

  const copyBlockHtml = `
    <div class="copy-block ${isEditorialLeft ? 'align-left' : ''}">
      ${laurelHtml}
      ${brandHeaderHtml || eyebrowHtml ? `<div class="top-meta">${brandHeaderHtml}${eyebrowHtml}</div>` : ''}
      <h1 class="headline">${formatCreativeHeadline(slide.headline || '', direction.accentStyle)}</h1>
      ${slide.subtitle ? `<p class="subtitle">${escapeHtml(slide.subtitle)}</p>` : ''}
      ${badgesHtml}
    </div>
  `;

  // Keep top camera subtle so raw iOS/Android screenshots with their own status bars look 100% natural
  const cameraOverlayHtml = isIpad
    ? `<div class="ipad-camera"></div>`
    : isAndroid
      ? `<div class="android-punch"></div>`
      : `<div class="iphone-speaker"></div>`;

  const sideButtonsHtml = isIpad
    ? ''
    : `
      <div class="side-btn btn-vol-up"></div>
      <div class="side-btn btn-vol-down"></div>
      <div class="side-btn btn-power"></div>
    `;

  const screenContentHtml = screenshotSrc
    ? `<img class="screen-img" src="${screenshotSrc}" alt="App screenshot" />`
    : `<div class="screen-placeholder">
         <div class="ph-icon">📱</div>
         <div class="ph-title">Upload Screenshot</div>
       </div>`;

  // Build clean, uncut visual stage depending on layout!
  let visualStageHtml = '';
  if (isCinematicPoster) {
    // Full-bleed vivid AI scene + clean UNCUT hero phone (never awkwardly cropped!)
    visualStageHtml = `
      <div class="device-stage">
        <div class="device-shell">
          ${sideButtonsHtml}
          <div class="device-rim">
            <div class="device-bezel">
              <div class="device-screen">
                ${screenContentHtml}
                
              </div>
              ${cameraOverlayHtml}
            </div>
          </div>
        </div>
        ${calloutHtml}
      </div>
    `;
  } else if (isDualPhones) {
    // Two overlapping angled 3D phones (back phone + elevated front hero phone)
    const backImg = secondaryScreenshotSrc || screenshotSrc;
    visualStageHtml = `
      <div class="dual-stage">
        <div class="device-orb"></div>
        <div class="device-shell dual-back">
          <div class="device-rim"><div class="device-bezel"><div class="device-screen">
            ${backImg ? `<img class="screen-img" src="${backImg}" alt="Secondary screen" />` : screenContentHtml}
          </div>${cameraOverlayHtml}</div></div>
        </div>
        <div class="device-shell dual-front">
          ${sideButtonsHtml}
          <div class="device-rim"><div class="device-bezel"><div class="device-screen">
            ${screenContentHtml}
          </div>${cameraOverlayHtml}</div></div>
        </div>
      </div>
    `;
  } else if (isPhoneZoomPopout) {
    // Phone + GIANT magnified cropped UI snippet card popping straight out in 3D!
    visualStageHtml = `
      <div class="device-stage">
        <div class="device-orb"></div>
        <div class="device-shell">
          ${sideButtonsHtml}
          <div class="device-rim"><div class="device-bezel"><div class="device-screen">
            ${screenContentHtml}
          </div>${cameraOverlayHtml}</div></div>
        </div>
        ${screenshotSrc
        ? `
          <div class="zoom-popout-card">
            <div class="zoom-popout-badge">✦ FEATURE FOCUS</div>
            <div class="snippet-crop" style="background-image:url('${screenshotSrc}');background-position:center 38%;"></div>
          </div>`
        : ''
      }
      </div>
    `;
  } else {
    visualStageHtml = `
      <div class="device-stage">
        <div class="device-orb"></div>
        <div class="device-shell">
          ${sideButtonsHtml}
          <div class="device-rim">
            <div class="device-bezel">
              <div class="device-screen">
                ${screenContentHtml}
                
              </div>
              ${cameraOverlayHtml}
            </div>
          </div>
        </div>
        ${calloutHtml}
      </div>
    `;
  }
  const deviceBlockHtml = visualStageHtml;

  const noiseSvg = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#n)" opacity="0.035"/></svg>`
  );

  // Direction-specific creative decorative layer (10 distinct visual languages!)
  const slideNumStr = String(slideIndex + 1).padStart(2, '0');
  let decorHtml = '';
  if (direction.decorType === 'floating-orbs') {
    decorHtml = `
      <div class="decor-orb orb-a"></div>
      <div class="decor-orb orb-b"></div>
      <div class="decor-spark spark-a">✦</div>
      <div class="decor-spark spark-b">✦</div>
    `;
  } else if (direction.decorType === 'editorial-lines') {
    decorHtml = `<div class="decor-editorial-frame"></div>`;
  } else if (direction.decorType === 'swiss-grid') {
    decorHtml = `<div class="decor-swiss-grid"></div><div class="decor-swiss-tag">${slideNumStr} // ${escapeHtml(app.name || 'APP').toUpperCase()}</div>`;
  } else if (direction.decorType === 'glass-cards') {
    decorHtml = `<div class="decor-glass-plate plate-left"></div><div class="decor-glass-plate plate-right"></div>`;
  } else if (direction.decorType === 'poster-watermark') {
    decorHtml = `<div class="decor-watermark">${slideNumStr}</div>`;
  } else if (direction.decorType === 'diagonal-beams') {
    decorHtml = `<div class="decor-beam beam-1"></div><div class="decor-beam beam-2"></div>`;
  } else if (direction.decorType === 'corner-brackets') {
    decorHtml = `<div class="decor-corner c-tl"></div><div class="decor-corner c-tr"></div><div class="decor-corner c-bl"></div><div class="decor-corner c-br"></div>`;
  } else if (direction.decorType === 'radial-sunburst') {
    decorHtml = `<div class="decor-sunburst"></div>`;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=${width}, initial-scale=1.0" />
  <title>${escapeHtml(slide.id || 'slide')}</title>
  <style>
    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    html, body {
      width: ${width}px;
      height: ${height}px;
      overflow: hidden;
      background: ${theme.bg};
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      text-rendering: optimizeLegibility;
    }

    .canvas {
      position: relative;
      width: ${width}px;
      height: ${height}px;
      background-color: ${theme.bg};
      background-image: ${theme.mesh};
      overflow: hidden;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: ${isTopPeek ? 'space-between' : 'flex-start'};
      padding: ${isTopPeek ? `0 ${padX}px ${padBottom}px` : `${padTop}px ${padX}px 0`};
      color: ${theme.text};
    }

    .canvas::before {
      content: "";
      position: absolute;
      inset: 0;
      background-image: url("data:image/svg+xml,${noiseSvg}");
      background-repeat: repeat;
      pointer-events: none;
      z-index: 1;
    }

    /* Subtle architectural halo arc */
    .canvas::after {
      content: "";
      display: ${hasAiBg ? 'none' : 'block'};
      position: absolute;
      width: ${Math.round(width * 1.6)}px;
      height: ${Math.round(width * 1.6)}px;
      border-radius: 50%;
      border: ${Math.max(2, Math.round(width * 0.0018))}px solid ${theme.ringColor};
      top: ${isTopPeek ? 'auto' : Math.round(height * 0.25) + 'px'};
      bottom: ${isTopPeek ? Math.round(height * 0.24) + 'px' : 'auto'};
      left: 50%;
      transform: translateX(-50%);
      pointer-events: none;
      z-index: 1;
    }

    .copy-block {
      position: relative;
      z-index: 5;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: ${Math.round(width * (isIpad ? 0.016 : 0.024))}px;
      flex-shrink: 0;
    }

    .copy-block.align-left {
      align-items: flex-start;
      text-align: left;
    }

    .top-meta {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: ${Math.round(width * 0.016)}px;
    }

    .brand-pill {
      display: inline-flex;
      align-items: center;
      gap: ${Math.round(logoSize * 0.28)}px;
      padding: ${Math.round(logoSize * 0.14)}px ${Math.round(logoSize * 0.42)}px ${Math.round(logoSize * 0.14)}px ${Math.round(logoSize * 0.16)}px;
      border-radius: 999px;
      background: ${theme.badgeBg};
      border: ${Math.max(1, Math.round(width * 0.0016))}px solid ${theme.badgeBorder};
      backdrop-filter: blur(20px);
      box-shadow: 0 ${Math.round(width * 0.01)}px ${Math.round(width * 0.03)}px rgba(0, 0, 0, ${theme.isLight ? '0.07' : '0.25'});
    }

    .brand-logo {
      width: ${logoSize}px;
      height: ${logoSize}px;
      border-radius: ${Math.round(logoSize * 0.24)}px;
      object-fit: contain;
    }

    .brand-name {
      font-size: ${Math.round(logoSize * 0.46)}px;
      font-weight: 800;
      letter-spacing: -0.025em;
      color: ${theme.text};
    }

    .eyebrow {
      display: inline-flex;
      align-items: center;
      padding: ${Math.round(eyebrowSize * 0.4)}px ${Math.round(eyebrowSize * 0.95)}px;
      border-radius: 999px;
      background: ${theme.eyebrowBg};
      border: ${Math.max(1, Math.round(width * 0.0015))}px solid ${theme.eyebrowBorder};
      color: ${theme.eyebrowText};
      font-size: ${eyebrowSize}px;
      font-weight: 800;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }

    .headline {
      font-family: ${direction.fontDisplay};
      font-size: ${headlineSize}px;
      font-weight: ${direction.headlineWeight || 800};
      line-height: 1.04;
      letter-spacing: -0.042em;
      color: ${textOverPhoto ? '#FFFFFF' : theme.text};
      max-width: 98%;
      text-shadow: ${textOverPhoto ? `0 ${Math.round(width * 0.01)}px ${Math.round(width * 0.04)}px rgba(0,0,0,0.48)` : theme.isLight ? 'none' : `0 ${Math.round(width * 0.008)}px ${Math.round(width * 0.035)}px rgba(0,0,0,0.25)`};
    }

    /* Creative headline keyword treatments */
    .hl-italic-serif {
      font-family: ${direction.fontAccent};
      font-style: italic;
      font-weight: 700;
      color: ${theme.accentText};
      letter-spacing: -0.02em;
    }
    .hl-pill-highlight {
      display: inline-block;
      padding: 0 ${Math.round(headlineSize * 0.22)}px;
      border-radius: ${Math.round(headlineSize * 0.24)}px;
      background: ${theme.isLight ? (app.brandColor || '#10B981') : 'rgba(255,255,255,0.18)'};
      color: #FFFFFF;
    }
    .hl-underline-glow {
      position: relative;
      display: inline-block;
      box-shadow: inset 0 -${Math.round(headlineSize * 0.16)}px 0 ${theme.isLight ? (app.brandColor || '#10B981') + '45' : (app.accentColor || '#22D3EE') + '65'};
    }
    .hl-gradient-accent {
      background: linear-gradient(120deg, ${theme.accentText}, ${app.brandColor || '#10B981'});
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .hl-glass-tag {
      display: inline-block;
      padding: 0 ${Math.round(headlineSize * 0.2)}px;
      border-radius: ${Math.round(headlineSize * 0.22)}px;
      background: ${theme.badgeBg};
      border: ${Math.max(2, Math.round(width * 0.002))}px solid ${theme.badgeBorder};
      backdrop-filter: blur(12px);
    }
    .hl-color-pop {
      color: ${theme.accentText};
    }
    .hl-bold-italic {
      font-style: italic;
      font-weight: 900;
      color: ${theme.accentText};
    }
    .hl-outline-accent {
      color: transparent;
      -webkit-text-stroke: ${Math.max(2, Math.round(headlineSize * 0.032))}px ${textOverPhoto ? '#FFFFFF' : theme.accentText};
    }
    .hl-mono-pill {
      font-family: "SF Mono", ui-monospace, Menlo, monospace;
      font-size: 0.84em;
      display: inline-block;
      padding: ${Math.round(headlineSize * 0.04)}px ${Math.round(headlineSize * 0.22)}px;
      border-radius: ${Math.round(headlineSize * 0.16)}px;
      background: ${theme.isLight ? (app.brandColor || '#10B981') + '22' : 'rgba(255,255,255,0.16)'};
      border: 2px solid ${theme.accentText};
      color: ${textOverPhoto ? '#FFFFFF' : theme.accentText};
    }

    .decor-beam {
      position: absolute;
      width: ${Math.round(width * 0.34)}px;
      height: ${Math.round(height * 1.4)}px;
      background: linear-gradient(180deg, rgba(255,255,255,0.14), transparent 70%);
      transform: rotate(-22deg);
      z-index: 2;
      pointer-events: none;
    }
    .beam-1 { top: -${Math.round(height * 0.1)}px; left: ${Math.round(width * 0.08)}px; }
    .beam-2 { top: -${Math.round(height * 0.15)}px; right: ${Math.round(width * 0.05)}px; opacity: 0.65; }

    .decor-corner {
      position: absolute;
      width: ${Math.round(width * 0.07)}px;
      height: ${Math.round(width * 0.07)}px;
      border-color: ${theme.ringColor};
      border-style: solid;
      border-width: 0;
      z-index: 6;
      pointer-events: none;
    }
    .c-tl { top: ${Math.round(width * 0.045)}px; left: ${Math.round(width * 0.045)}px; border-top-width: 4px; border-left-width: 4px; }
    .c-tr { top: ${Math.round(width * 0.045)}px; right: ${Math.round(width * 0.045)}px; border-top-width: 4px; border-right-width: 4px; }
    .c-bl { bottom: ${Math.round(width * 0.045)}px; left: ${Math.round(width * 0.045)}px; border-bottom-width: 4px; border-left-width: 4px; }
    .c-br { bottom: ${Math.round(width * 0.045)}px; right: ${Math.round(width * 0.045)}px; border-bottom-width: 4px; border-right-width: 4px; }

    .decor-sunburst {
      position: absolute;
      width: ${Math.round(width * 1.5)}px;
      height: ${Math.round(width * 1.5)}px;
      top: ${Math.round(height * 0.16)}px;
      left: 50%;
      transform: translateX(-50%);
      border-radius: 50%;
      background: repeating-conic-gradient(from 0deg, ${theme.ringColor} 0deg 6deg, transparent 6deg 18deg);
      opacity: 0.45;
      z-index: 2;
      pointer-events: none;
    }

    /* Direction-specific creative decorations */
    .decor-orb {
      position: absolute;
      border-radius: 50%;
      z-index: 2;
      pointer-events: none;
      backdrop-filter: blur(12px);
      border: ${Math.max(2, Math.round(width * 0.002))}px solid rgba(255,255,255,0.35);
      box-shadow: inset 0 4px 20px rgba(255,255,255,0.5), 0 20px 50px rgba(0,0,0,0.18);
    }
    .orb-a {
      width: ${Math.round(width * 0.18)}px;
      height: ${Math.round(width * 0.18)}px;
      top: ${Math.round(height * 0.28)}px;
      left: -${Math.round(width * 0.05)}px;
      background: radial-gradient(circle at 30% 30%, rgba(255,255,255,0.65), ${app.brandColor || '#10B981'}66);
    }
    .orb-b {
      width: ${Math.round(width * 0.13)}px;
      height: ${Math.round(width * 0.13)}px;
      top: ${Math.round(height * 0.36)}px;
      right: -${Math.round(width * 0.03)}px;
      background: radial-gradient(circle at 30% 30%, rgba(255,255,255,0.7), ${app.accentColor || '#06B6D4'}77);
    }
    .decor-spark {
      position: absolute;
      z-index: 6;
      color: ${theme.accentText};
      font-size: ${Math.round(width * 0.055)}px;
      opacity: 0.85;
      pointer-events: none;
    }
    .spark-a { top: ${Math.round(height * 0.23)}px; right: ${Math.round(width * 0.09)}px; }
    .spark-b { top: ${Math.round(height * 0.44)}px; left: ${Math.round(width * 0.06)}px; font-size: ${Math.round(width * 0.038)}px; }

    .decor-editorial-frame {
      position: absolute;
      inset: ${Math.round(width * 0.035)}px;
      border: ${Math.max(1, Math.round(width * 0.0014))}px solid ${theme.ringColor};
      border-radius: ${Math.round(width * 0.04)}px;
      z-index: 2;
      pointer-events: none;
    }

    .decor-swiss-grid {
      position: absolute;
      inset: 0;
      z-index: 2;
      background-image: linear-gradient(${theme.ringColor} 1px, transparent 1px), linear-gradient(90deg, ${theme.ringColor} 1px, transparent 1px);
      background-size: ${Math.round(width * 0.12)}px ${Math.round(width * 0.12)}px;
      opacity: 0.55;
      pointer-events: none;
    }
    .decor-swiss-tag {
      position: absolute;
      top: ${Math.round(width * 0.035)}px;
      right: ${Math.round(width * 0.055)}px;
      font-family: "SF Mono", ui-monospace, Menlo, monospace;
      font-size: ${Math.round(width * 0.018)}px;
      font-weight: 700;
      letter-spacing: 0.12em;
      color: ${theme.subtext};
      z-index: 6;
    }

    .decor-glass-plate {
      position: absolute;
      width: ${Math.round(width * 0.48)}px;
      height: ${Math.round(height * 0.34)}px;
      border-radius: ${Math.round(width * 0.06)}px;
      background: ${theme.isLight ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.06)'};
      border: ${Math.max(2, Math.round(width * 0.002))}px solid ${theme.isLight ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.14)'};
      backdrop-filter: blur(22px);
      z-index: 2;
      pointer-events: none;
    }
    .plate-left { top: ${Math.round(height * 0.38)}px; left: -${Math.round(width * 0.14)}px; transform: rotate(-10deg); }
    .plate-right { top: ${Math.round(height * 0.52)}px; right: -${Math.round(width * 0.14)}px; transform: rotate(10deg); }

    .decor-watermark {
      position: absolute;
      top: ${Math.round(height * 0.2)}px;
      right: -${Math.round(width * 0.04)}px;
      font-size: ${Math.round(width * 0.62)}px;
      font-weight: 900;
      line-height: 1;
      letter-spacing: -0.06em;
      color: ${theme.isLight ? 'rgba(15,23,42,0.055)' : 'rgba(255,255,255,0.06)'};
      z-index: 2;
      pointer-events: none;
    }

    .subtitle {
      font-size: ${subtitleSize}px;
      font-weight: 500;
      line-height: 1.38;
      letter-spacing: -0.012em;
      color: ${textOverPhoto ? 'rgba(255,255,255,0.92)' : theme.subtext};
      text-shadow: ${textOverPhoto ? '0 2px 14px rgba(0,0,0,0.45)' : 'none'};
      max-width: ${isIpad ? '76%' : isEditorialLeft ? '94%' : '88%'};
    }

    .badges {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: ${isEditorialLeft ? 'flex-start' : 'center'};
      gap: ${Math.round(width * 0.016)}px;
      margin-top: ${Math.round(width * 0.004)}px;
    }

    .badge {
      display: inline-flex;
      align-items: center;
      padding: ${Math.round(badgeSize * 0.44)}px ${Math.round(badgeSize * 0.95)}px;
      border-radius: 999px;
      background: ${theme.badgeBg};
      border: ${Math.max(1, Math.round(width * 0.0015))}px solid ${theme.badgeBorder};
      color: ${theme.badgeText};
      font-size: ${badgeSize}px;
      font-weight: 700;
      letter-spacing: -0.01em;
      backdrop-filter: blur(14px);
    }

    .device-stage {
      position: relative;
      z-index: 4;
      width: 100%;
      flex: 1;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      margin-top: ${deviceMarginTop}px;
      margin-bottom: ${deviceMarginBottom}px;
    }

    .device-orb {
      position: absolute;
      width: ${Math.round(deviceWidth * 1.18)}px;
      height: ${Math.round(deviceWidth * 0.95)}px;
      top: ${Math.round(deviceHeight * 0.08)}px;
      left: 50%;
      transform: translateX(-50%);
      border-radius: 50%;
      background: ${theme.orbColor};
      filter: blur(${Math.round(width * 0.13)}px);
      pointer-events: none;
    }

    .device-shell {
      position: relative;
      flex-shrink: 0;
      width: ${deviceWidth}px;
      height: ${deviceHeight}px;
      transform: ${deviceTransform};
      transform-origin: center center;
      filter: drop-shadow(0 ${Math.round(width * 0.042)}px ${Math.round(width * 0.09)}px rgba(0, 0, 0, ${theme.isLight ? '0.26' : '0.58'}))
              drop-shadow(0 ${Math.round(width * 0.012)}px ${Math.round(width * 0.028)}px rgba(0, 0, 0, ${theme.isLight ? '0.14' : '0.36'}));
    }

    .device-rim {
      position: relative;
      width: 100%;
      height: 100%;
      border-radius: ${outerRadius}px;
      padding: ${outerRim}px;
      background: ${frame.outerGradient};
      box-shadow: inset 0 1px ${Math.max(2, Math.round(outerRim * 0.6))}px rgba(255, 255, 255, 0.36);
    }

    .device-bezel {
      position: relative;
      width: 100%;
      height: 100%;
      border-radius: ${Math.max(10, outerRadius - outerRim)}px;
      padding: ${bezelPad}px;
      background: ${frame.bezelColor};
      overflow: hidden;
    }

    .device-screen {
      position: relative;
      width: 100%;
      height: 100%;
      border-radius: ${screenRadius}px;
      overflow: hidden;
      background: #0b0f19;
    }

    .screen-img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      object-position: center center;
      display: block;
    }

    .screen-sheen {
      position: absolute;
      inset: 0;
      background: linear-gradient(125deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.015) 26%, transparent 45%);
      pointer-events: none;
    }

    /* Ultra-clean subtle bezel earpiece — never overlaps raw iOS status bar! */
    .iphone-speaker {
      position: absolute;
      top: ${Math.max(4, Math.round(bezelPad * 0.36))}px;
      left: 50%;
      transform: translateX(-50%);
      width: ${Math.round(deviceWidth * 0.14)}px;
      height: ${Math.max(4, Math.round(bezelPad * 0.24))}px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.14);
      z-index: 6;
    }

    .android-punch {
      position: absolute;
      top: ${punchTop}px;
      left: 50%;
      transform: translateX(-50%);
      width: ${punchSize}px;
      height: ${punchSize}px;
      border-radius: 50%;
      background: radial-gradient(circle at 35% 35%, #243047 0%, #05070c 70%);
      z-index: 6;
    }

    .ipad-camera {
      position: absolute;
      top: ${Math.round(bezelPad * 0.38)}px;
      left: 50%;
      transform: translateX(-50%);
      width: ${Math.max(7, Math.round(bezelPad * 0.26))}px;
      height: ${Math.max(7, Math.round(bezelPad * 0.26))}px;
      border-radius: 50%;
      background: #1e293b;
      z-index: 6;
    }

    .side-btn {
      position: absolute;
      background: ${frame.buttonColor};
      border-radius: ${Math.max(2, Math.round(outerRim * 0.5))}px;
      z-index: -1;
    }
    .btn-vol-up {
      left: -${Math.max(3, Math.round(outerRim * 0.7))}px;
      top: ${Math.round(deviceHeight * 0.19)}px;
      width: ${Math.max(4, Math.round(outerRim * 0.9))}px;
      height: ${Math.round(deviceHeight * 0.068)}px;
    }
    .btn-vol-down {
      left: -${Math.max(3, Math.round(outerRim * 0.7))}px;
      top: ${Math.round(deviceHeight * 0.275)}px;
      width: ${Math.max(4, Math.round(outerRim * 0.9))}px;
      height: ${Math.round(deviceHeight * 0.068)}px;
    }
    .btn-power {
      right: -${Math.max(3, Math.round(outerRim * 0.7))}px;
      top: ${Math.round(deviceHeight * 0.23)}px;
      width: ${Math.max(4, Math.round(outerRim * 0.9))}px;
      height: ${Math.round(deviceHeight * 0.1)}px;
    }

    .ai-bg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center center;
      z-index: 0;
      opacity: 1;
      mix-blend-mode: normal;
    }

    .ai-scrim {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: 1;
      background: ${isTopPeek
          ? theme.isLight
            ? 'linear-gradient(0deg, rgba(255, 255, 255, 0.75) 0%, rgba(255, 255, 255, 0.28) 32%, transparent 58%)'
            : 'linear-gradient(0deg, rgba(0, 0, 0, 0.75) 0%, rgba(0, 0, 0, 0.28) 32%, transparent 58%)'
          : theme.isLight
          ? 'linear-gradient(180deg, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0.22) 34%, transparent 56%, rgba(0, 0, 0, 0.12) 100%)'
          : 'linear-gradient(180deg, rgba(0, 0, 0, 0.72) 0%, rgba(0, 0, 0, 0.22) 34%, transparent 56%, rgba(0, 0, 0, 0.22) 100%)'
      };
      pointer-events: none;
    }

    /* Cropped UI Snippet Cards (Cinematic Cover, Widget Collage, Zoom Pop-out) */
    .snippet - crop {
  width: 100 %;
  height: 100 %;
  background - size: 106 % auto;
  background - repeat: no - repeat;
  border - radius: inherit;
}

    .cinematic - stage {
  position: relative;
  z - index: 5;
  width: 100 %;
  flex: 1;
  margin - top: ${Math.round(height * 0.03)} px;
}

    .ui - snippet {
  position: absolute;
  border - radius: ${Math.round(width * 0.045)} px;
  background: #ffffff;
  padding: ${Math.round(width * 0.012)} px;
  box - shadow: 0 ${Math.round(width * 0.035)}px ${Math.round(width * 0.085)}px rgba(0, 0, 0, 0.42),
    0 0 0 ${Math.max(2, Math.round(width * 0.002))}px rgba(255, 255, 255, 0.85);
  overflow: hidden;
}
    .snip - top {
  width: ${Math.round(width * 0.78)} px;
  height: ${Math.round(height * 0.23)} px;
  left: ${Math.round(width * 0.02)} px;
  top: ${Math.round(height * 0.14)} px;
  transform: rotate(-3.2deg);
}
    .snip - bottom {
  width: ${Math.round(width * 0.78)} px;
  height: ${Math.round(height * 0.22)} px;
  right: ${Math.round(width * 0.01)} px;
  bottom: ${Math.round(height * 0.07)} px;
  transform: rotate(2.8deg);
}

    .widget - collage - stage {
  position: relative;
  z - index: 5;
  width: 100 %;
  flex: 1;
  display: flex;
  flex - direction: column;
  align - items: center;
  justify - content: center;
  gap: ${Math.round(height * 0.022)} px;
  margin - top: ${Math.round(height * 0.02)} px;
  padding - bottom: ${Math.round(height * 0.04)} px;
}

    .collage - card {
  width: ${Math.round(width * 0.84)} px;
  height: ${Math.round(height * 0.195)} px;
  border - radius: ${Math.round(width * 0.046)} px;
  background: #ffffff;
  padding: ${Math.round(width * 0.012)} px;
  box - shadow: 0 ${Math.round(width * 0.028)}px ${Math.round(width * 0.07)}px rgba(0, 0, 0, ${theme.isLight ? '0.16' : '0.45'}),
    0 0 0 ${Math.max(2, Math.round(width * 0.002))}px ${theme.isLight ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.22)'};
  overflow: hidden;
}
    .collage - card.card - 1 { transform: rotate(-2.8deg) translateX(-${Math.round(width * 0.03)}px); }
    .collage - card.card - 2 { transform: rotate(2.2deg) translateX(${Math.round(width * 0.035)}px) scale(1.03); z - index: 6; }
    .collage - card.card - 3 { transform: rotate(-1.8deg) translateX(-${Math.round(width * 0.02)}px); }

    .dual - stage {
  position: relative;
  z - index: 5;
  width: 100 %;
  flex: 1;
  display: flex;
  justify - content: center;
  margin - top: ${Math.round(height * 0.035)} px;
}
    .dual - back {
  position: absolute!important;
  transform: scale(0.84) translateX(-${Math.round(width * 0.16)}px) translateY(${Math.round(height * 0.02)}px) rotateZ(-8deg)!important;
  opacity: 0.92;
  z - index: 3;
}
    .dual - front {
  position: relative!important;
  transform: scale(0.92) translateX(${Math.round(width * 0.11)}px) translateY(${Math.round(height * 0.04)}px) rotateZ(4.5deg)!important;
  z - index: 6;
}

    .zoom - popout - card {
  position: absolute;
  right: -${Math.round(width * 0.03)} px;
  top: ${Math.round(height * 0.19)} px;
  width: ${Math.round(width * 0.68)} px;
  height: ${Math.round(height * 0.24)} px;
  border - radius: ${Math.round(width * 0.042)} px;
  background: #ffffff;
  padding: ${Math.round(width * 0.012)} px;
  box - shadow: 0 ${Math.round(width * 0.036)}px ${Math.round(width * 0.09)}px rgba(0, 0, 0, 0.36),
    0 0 0 ${Math.max(3, Math.round(width * 0.004))}px ${app.brandColor || '#28a97a'};
  transform: rotate(3.2deg);
  z - index: 10;
}
    .zoom - popout - badge {
  position: absolute;
  top: -${Math.round(width * 0.022)} px;
  left: ${Math.round(width * 0.035)} px;
  background: ${app.brandColor || '#28a97a'};
  color: #ffffff;
  font - size: ${Math.round(width * 0.02)} px;
  font - weight: 800;
  letter - spacing: 0.08em;
  padding: ${Math.round(width * 0.01)}px ${Math.round(width * 0.024)} px;
  border - radius: 999px;
  box - shadow: 0 6px 18px rgba(0, 0, 0, 0.25);
  z - index: 12;
}

    .laurel - badge {
  display: inline - flex;
  align - items: center;
  gap: ${Math.round(width * 0.014)} px;
  color: ${theme.isLight ? theme.accentText : '#FFFFFF'};
  margin - bottom: ${Math.round(width * 0.004)} px;
}
    .laurel - svg {
  width: ${Math.round(width * 0.036)} px;
  height: ${Math.round(width * 0.056)} px;
  opacity: 0.92;
}
    .laurel - svg.flip {
  transform: scaleX(-1);
}
    .laurel - text {
  font - size: ${Math.round(width * 0.026)} px;
  font - weight: 800;
  letter - spacing: 0.04em;
  text - transform: uppercase;
}

    .popout - card {
  position: absolute;
  bottom: ${Math.round(height * 0.09)} px;
  z - index: 9;
  display: flex;
  align - items: center;
  gap: ${Math.round(width * 0.022)} px;
  padding: ${Math.round(width * 0.026)}px ${Math.round(width * 0.034)} px;
  border - radius: ${Math.round(width * 0.034)} px;
  background: rgba(255, 255, 255, 0.92);
  color: #0F172A;
  backdrop - filter: blur(22px);
  border: ${Math.max(2, Math.round(width * 0.002))}px solid rgba(255, 255, 255, 0.95);
  box - shadow: 0 ${Math.round(width * 0.024)}px ${Math.round(width * 0.06)}px rgba(0, 0, 0, 0.28);
  max - width: ${Math.round(width * 0.62)} px;
  text - align: left;
}
    .popout - card.pop - right {
  right: -${Math.round(width * 0.02)} px;
  transform: rotate(2deg);
}
    .popout - card.pop - left {
  left: -${Math.round(width * 0.02)} px;
  transform: rotate(-2deg);
}
    /* Integrity guard fallback: callout never covers the app UI — it joins the copy block instead */
    .popout - card.inline {
  position: relative;
  left: auto;
  right: auto;
  bottom: auto;
  transform: none;
  margin - top: ${Math.round(width * 0.008)} px;
}
    .popout - icon {
  width: ${Math.round(width * 0.068)} px;
  height: ${Math.round(width * 0.068)} px;
  border - radius: ${Math.round(width * 0.02)} px;
  background: ${app.brandColor || '#10B981'};
  color: #FFFFFF;
  font - size: ${Math.round(width * 0.036)} px;
  font - weight: 800;
  display: flex;
  align - items: center;
  justify - content: center;
  flex - shrink: 0;
}
    .popout - title {
  font - size: ${Math.round(width * 0.028)} px;
  font - weight: 800;
  letter - spacing: -0.02em;
  line - height: 1.15;
}
    .popout - sub {
  font - size: ${Math.round(width * 0.021)} px;
  font - weight: 600;
  color: #475569;
  margin - top: ${Math.round(width * 0.005)} px;
}

    .screen - placeholder {
  width: 100 %;
  height: 100 %;
  display: flex;
  flex - direction: column;
  align - items: center;
  justify - content: center;
  gap: ${Math.round(deviceWidth * 0.03)} px;
  background: linear - gradient(180deg, #111827 0 %, #0b1020 100 %);
  color: rgba(255, 255, 255, 0.7);
  text - align: center;
}
    .ph - icon { font - size: ${Math.round(deviceWidth * 0.12)} px; }
    .ph - title { font - size: ${Math.round(deviceWidth * 0.05)} px; font - weight: 700; color: #fff; }
  </style >
</head >
  <body>
    <div class="canvas">
      ${hasAiBg ? `<img class="ai-bg" src="${aiBgSrc}" alt="" /><div class="ai-scrim"></div>` : ''}
      ${decorHtml}
      ${isTopPeek ? deviceBlockHtml + copyBlockHtml : copyBlockHtml + deviceBlockHtml}
    </div>
    ${integrityGuardScript({ width, height })}
  </body>
</html > `;
}
