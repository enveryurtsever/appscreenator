import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { renderSlideHtml, resolveScreenAspect } from '../src/renderer.js';
import { STORE_TARGETS, LAYOUTS } from '../src/presets.js';
import { makeTestPattern } from './helpers/png.js';

describe('Compositor & Screenshot Integrity', () => {
  it('correctly calculates screen aspect ratio and preserves non-standard screenshots', () => {
    // Standard iPhone screenshot 1320x2868 (~2.172)
    const iphoneAspect = resolveScreenAspect({
      screenshotSize: { width: 1320, height: 2868 },
      isIpad: false,
      isAndroid: false
    });
    assert.equal(iphoneAspect.toFixed(3), '2.173');

    // Android 20:9 screenshot 1080x2400 (~2.222)
    const androidAspect = resolveScreenAspect({
      screenshotSize: { width: 1080, height: 2400 },
      isIpad: false,
      isAndroid: true
    });
    assert.equal(androidAspect.toFixed(3), '2.222');

    // iPad 4:3 screenshot 2064x2752 (~1.333)
    const ipadAspect = resolveScreenAspect({
      screenshotSize: { width: 2064, height: 2752 },
      isIpad: true,
      isAndroid: false
    });
    assert.equal(ipadAspect.toFixed(3), '1.333');
  });

  it('renders all layouts without clipping screens horizontally and preserves exact text', async () => {
    const shotW = 1320, shotH = 2868;
    const testPattern = `data:image/png;base64,${makeTestPattern(shotW, shotH).toString('base64')}`;

    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();

    try {
      const target = STORE_TARGETS.iphone69;
      await page.setViewportSize({ width: target.width, height: target.height });

      for (const layout of LAYOUTS) {
        const headline = 'Smart Real-Time\nAnalytics';
        const subtitle = 'Track every metric with effortless speed';

        const html = renderSlideHtml({
          slide: {
            layout: layout.id,
            theme: 'logo-bold',
            headline,
            subtitle,
            calloutTitle: '',
            calloutSub: ''
          },
          app: {
            name: 'TestApp',
            brandColor: '#28a97a',
            accentColor: '#b07a32',
            themeMode: 'light'
          },
          target,
          screenshotSrc: testPattern,
          screenshotSize: { width: shotW, height: shotH },
          secondaryScreenshotSrc: testPattern,
          logoSrc: null,
          aiBgSrc: null,
          slideIndex: 0
        });

        await page.setContent(html, { waitUntil: 'load' });
        const rep = await page.evaluate(() => window.__ASG_INTEGRITY__);

        assert.ok(rep, `Integrity report missing for layout: ${layout.id}`);
        for (const sc of rep.screens) {
          assert.ok(
            sc.horizontallyInside,
            `Screen was pushed outside canvas horizontally in layout: ${layout.id}`
          );
          assert.equal(
            sc.objectFit,
            'contain',
            `Screenshot must be set to object-fit: contain to prevent cropping in layout: ${layout.id}`
          );
        }

        // Text exactness
        assert.ok(
          rep.text.headline.includes('Smart Real-Time'),
          `Headline text missing or mutated in layout: ${layout.id}`
        );
        assert.ok(
          rep.text.subtitle.includes('Track every metric'),
          `Subtitle text missing or mutated in layout: ${layout.id}`
        );
      }
    } finally {
      await browser.close();
    }
  });
});
