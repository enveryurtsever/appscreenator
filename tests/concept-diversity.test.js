import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { orchestrateCreativeDirection } from '../src/creative/orchestrator.js';

describe('Creative Concept Diversity & Reproducibility', () => {
  it('generates distinct concepts across slides with zero duplicates', async () => {
    const app = {
      name: 'PulseFlow',
      brandColor: '#28a97a',
      accentColor: '#b07a32',
      themeMode: 'light',
      creativeSeed: 42100
    };

    const slides = [
      { headline: 'Track Daily Workouts\nSeamlessly', subtitle: 'Log routines in seconds' },
      { headline: 'Smart AI Coach\nGuidance', subtitle: 'Personalized workout suggestions' },
      { headline: 'Encrypted Cloud\nData Sync', subtitle: 'Keep all your metrics private and safe' },
      { headline: 'Join Vibrant\nGlobal Community', subtitle: 'Connect with peers and share milestones' },
      { headline: 'All-in-One Fitness\nHub', subtitle: 'Manage all your routines in one place' }
    ];

    const brief = await orchestrateCreativeDirection({ app, slides, seedOverride: 42100 });
    assert.equal(brief.slides.length, 5);

    const titles = brief.slides.map((s) => s.conceptTitle);
    const uniqueTitles = new Set(titles);
    assert.equal(uniqueTitles.size, titles.length, `Expected 5 unique concept titles, got: ${titles.join(', ')}`);

    // Verify reproducibility
    const brief2 = await orchestrateCreativeDirection({ app, slides, seedOverride: 42100 });
    assert.deepEqual(
      brief.slides.map((s) => s.conceptTitle),
      brief2.slides.map((s) => s.conceptTitle),
      'Same seed must produce identical concept titles'
    );
  });

  it('preserves user locks during re-concept or remix', async () => {
    const app = {
      name: 'Immigro',
      brandColor: '#28a97a',
      accentColor: '#b07a32',
      themeMode: 'light',
      creativeSeed: 8888
    };

    const customPrompt = 'My bespoke custom hand-crafted prompt';
    const slides = [
      {
        headline: 'Slide 1',
        subtitle: 'Sub 1',
        fluxPrompt: customPrompt,
        layout: 'hero-center',
        locks: { prompt: true, layout: true }
      },
      {
        headline: 'Slide 2',
        subtitle: 'Sub 2',
        layout: 'tilt-left',
        locks: {}
      }
    ];

    await orchestrateCreativeDirection({ app, slides, seedOverride: 9999, forceRemix: true });

    assert.equal(slides[0].fluxPrompt, customPrompt, 'Locked prompt must not be overwritten');
    assert.equal(slides[0].layout, 'hero-center', 'Locked layout must not be overwritten');
  });
});
