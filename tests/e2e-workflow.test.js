import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  buildInitialSlides,
  ensureAppDirs,
  generatePreviewBoard,
  generateForApp,
  loadAppConfig,
  saveAppConfig
} from '../src/generate.js';
import { orchestrateCreativeDirection } from '../src/creative/orchestrator.js';
import { makeTestPattern } from './helpers/png.js';

const TEST_SLUG = 'e2e-test-app';

describe('End-to-End Workflow & Pipeline Testing', () => {
  let paths;
  const shotW = 1320;
  const shotH = 2868;

  before(async () => {
    paths = await ensureAppDirs(TEST_SLUG);

    // Create mock logo and 3 mock screenshots
    const logoPng = makeTestPattern(256, 256);
    await fs.writeFile(path.join(paths.assetsDir, 'logo.png'), logoPng);

    const shot1 = makeTestPattern(shotW, shotH);
    const shot2 = makeTestPattern(shotW, shotH);
    await fs.writeFile(path.join(paths.phoneDir, '01-home.png'), shot1);
    await fs.writeFile(path.join(paths.phoneDir, '02-analytics.png'), shot2);
  });

  after(async () => {
    // Clean up test app directory
    await fs.rm(paths.baseDir, { recursive: true, force: true });
  });

  it('Step 1: Builds initial slides with valid metadata', () => {
    const highlights = [
      'Master Your Daily Habits: Track streaks with smart reminders',
      'Instant Data Sync: All devices stay encrypted and up to date'
    ];

    const slides = buildInitialSlides({
      appName: 'E2E Habit Tracker',
      highlights,
      slideCount: 2,
      themeMode: 'light',
      language: 'en',
      phoneScreenshots: ['assets/phone/01-home.png', 'assets/phone/02-analytics.png'],
      ipadScreenshots: []
    });

    assert.equal(slides.length, 2);
    assert.equal(slides[0].phoneScreenshot, 'assets/phone/01-home.png');
    assert.ok(slides[0].headline.replace(/\n/g, ' ').includes('Master Your Daily Habits'));
  });

  it('Step 1: Runs Creative Director and produces distinct, full-bleed concepts', async () => {
    const app = {
      name: 'E2E Habit Tracker',
      slug: TEST_SLUG,
      logo: 'assets/logo.png',
      brandColor: '#10B981',
      accentColor: '#F59E0B',
      themeMode: 'light',
      language: 'en'
    };

    const slides = [
      {
        id: '01-screen',
        headline: 'Focus & Flow\nEveryday',
        subtitle: 'Build lasting habits',
        phoneScreenshot: 'assets/phone/01-home.png',
        locks: {}
      },
      {
        id: '02-screen',
        headline: 'Smart Weekly\nInsights',
        subtitle: 'Understand your momentum',
        phoneScreenshot: 'assets/phone/02-analytics.png',
        locks: {}
      }
    ];

    const brief = await orchestrateCreativeDirection({ app, slides, seedOverride: 55443 });
    assert.ok(brief.creativeWorld);
    assert.equal(slides[0].fluxPrompt.includes('seamless full-bleed scene'), true);
    assert.notEqual(slides[0].conceptTitle, slides[1].conceptTitle, 'Concepts must be distinct');

    const config = { app, targets: { iphone69: true, googlePlay: true }, slides };
    await saveAppConfig(TEST_SLUG, config);

    const loaded = await loadAppConfig(TEST_SLUG);
    assert.equal(loaded.app.name, 'E2E Habit Tracker');
  });

  it('Step 2: Generates single-image preview board', async () => {
    const config = await loadAppConfig(TEST_SLUG);
    const board = await generatePreviewBoard({ appSlug: TEST_SLUG, config });

    assert.ok(board.url);
    const stat = await fs.stat(path.join(paths.outputDir, 'preview-board.png'));
    assert.ok(stat.size > 10000, 'Preview board PNG must exist and be non-empty');
  });

  it('Step 3: Exports high-resolution store PNGs for selected targets', async () => {
    const config = await loadAppConfig(TEST_SLUG);
    const result = await generateForApp({
      appSlug: TEST_SLUG,
      config,
      targetIds: ['iphone69', 'googlePlay']
    });

    assert.equal(result.generatedFiles.length, 4, 'Expected 2 targets x 2 slides = 4 generated images');
    for (const f of result.generatedFiles) {
      const fullPath = path.join(paths.baseDir, '..', '..', f.path);
      const stat = await fs.stat(fullPath);
      assert.ok(stat.size > 20000, `Export file ${f.path} must exist`);
    }
  });
});
