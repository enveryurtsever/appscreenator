import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import { ROOT_DIR } from '../src/generate.js';
import { detectCopyOverflow, getLanguageName } from '../src/overflow-detector.js';

test('Copy Overflow Detection Suite', async (t) => {
  const dummyAppSlug = 'test-overflow-app';
  const dummyProjectDir = path.join(ROOT_DIR, 'projects', dummyAppSlug);
  const assetsDir = path.join(dummyProjectDir, 'assets');
  const phoneDir = path.join(assetsDir, 'phone');
  const outputDir = path.join(dummyProjectDir, 'output');

  // Setup mock asset files
  await fs.mkdir(phoneDir, { recursive: true });
  await fs.mkdir(outputDir, { recursive: true });

  // 1x1 mock png
  const png1x1 = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2d0000000049454e44ae426082', 'hex');
  await fs.writeFile(path.join(phoneDir, 'screen-1.png'), png1x1);
  await fs.writeFile(path.join(assetsDir, 'logo.png'), png1x1);

  t.after(async () => {
    await fs.rm(dummyProjectDir, { recursive: true, force: true });
  });

  await t.test('passes clean English caption with zero frame overflow', async () => {
    const config = {
      app: {
        name: 'WealthFlow',
        language: 'en',
        logo: 'assets/logo.png',
        brandColor: '#4f46e5',
        accentColor: '#10b981'
      },
      slides: [
        {
          id: 'slide-01',
          headline: 'Track Wealth',
          subtitle: 'Clean overview in seconds.',
          layout: 'hero-center',
          theme: 'dark-obsidian',
          phoneScreenshot: 'assets/phone/screen-1.png'
        }
      ]
    };

    const res = await detectCopyOverflow({
      appSlug: dummyAppSlug,
      config,
      exportLanguages: ['en'],
      generatePreviews: false
    });

    assert.equal(res.ok, true);
    assert.equal(res.hasOverflow, false, 'Short English copy should not wrap over phone frame');
    assert.equal(res.overflowCount, 0);
  });

  await t.test('detects German translation wrapping over phone frame and reports slide & locale', async () => {
    const config = {
      app: {
        name: 'WealthFlow',
        language: 'en',
        logo: 'assets/logo.png',
        brandColor: '#4f46e5',
        accentColor: '#10b981'
      },
      slides: [
        {
          id: 'slide-01',
          headline: 'Track Wealth',
          subtitle: 'Simple overview.',
          layout: 'top-peek', // In top-peek, device is at top and long copy directly collides with phone frame!
          theme: 'dark-obsidian',
          phoneScreenshot: 'assets/phone/screen-1.png',
          // German version wraps into 5 lines directly over the phone frame:
          localeOverrides: {
            de: {
              headline: 'Verfolgen Sie Ihr gesamtes globales Vermögen und sämtliche Anlageklassen mit automatisierten Echtzeit-Finanzberichten\nund Analysen',
              subtitle: 'Die umfassendste Komplettlösung für anspruchsvolle Privatanleger und professionelle Vermögensverwalter auf allen Endgeräten.'
            }
          }
        }
      ]
    };

    const res = await detectCopyOverflow({
      appSlug: dummyAppSlug,
      config,
      exportLanguages: ['en', 'de'],
      generatePreviews: true
    });

    assert.equal(res.ok, true);
    assert.equal(res.hasOverflow, true, 'Long German copy should trigger overflow detection');
    assert.equal(res.overflowCount, 1);

    const issue = res.issues[0];
    assert.equal(issue.slideIndex, 0);
    assert.equal(issue.slideNumber, 1);
    assert.equal(issue.locale, 'de');
    assert.ok(issue.overlapPx > 0, 'Overlap pixel count should be greater than 0');
    assert.ok(issue.previewUrl, 'Preview URL must be generated for visual inspection');
    assert.ok(
      issue.description.includes('Caption wraps') ||
      issue.description.includes('overflows canvas') ||
      issue.description.includes('phone frame'),
      `Expected collision description, got: ${issue.description}`
    );

    // Check that preview image file actually exists on disk
    const expectedFilePath = path.join(outputDir, '_overflow', 'overflow-de-slide-01.png');
    const fileStat = await fs.stat(expectedFilePath);
    assert.ok(fileStat.size > 0, 'Overflow preview image must be written to disk');
  });

  await t.test('shortening the localized copy resolves the overflow', async () => {
    const config = {
      app: {
        name: 'WealthFlow',
        language: 'en',
        logo: 'assets/logo.png',
        brandColor: '#4f46e5',
        accentColor: '#10b981'
      },
      slides: [
        {
          id: 'slide-01',
          headline: 'Track Wealth',
          subtitle: 'Simple overview.',
          layout: 'hero-center',
          theme: 'dark-obsidian',
          phoneScreenshot: 'assets/phone/screen-1.png',
          // Shortened German version that fits neatly above phone frame:
          localeOverrides: {
            de: {
              headline: 'Vermögen im Blick',
              subtitle: 'Echtzeit-Finanzübersicht.'
            }
          }
        }
      ]
    };

    const res = await detectCopyOverflow({
      appSlug: dummyAppSlug,
      config,
      exportLanguages: ['de'],
      generatePreviews: false
    });

    assert.equal(res.ok, true);
    assert.equal(res.hasOverflow, false, 'Shortened German copy must fit safely above phone frame');
    assert.equal(res.overflowCount, 0);
  });
});
