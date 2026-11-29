import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  compileFluxPrompt,
  validateFluxPrompt,
  sanitizeSceneText,
  FULL_BLEED_CLAUSE
} from '../src/creative/prompt-compiler.js';

describe('FLUX Prompt Compiler', () => {
  it('includes full-bleed clause and eliminates negative instructions', () => {
    const raw = 'Stunning sunset view of Statue of Liberty, NO TEXT, NO LETTERS, NO SMARTPHONE, strictly no frames';
    const compiled = compileFluxPrompt({
      scene: raw,
      medium: 'editorial photography, shot on Leica',
      lighting: 'warm morning sunlight',
      layout: 'hero-center'
    });

    assert.ok(compiled.includes(FULL_BLEED_CLAUSE), 'Must contain full-bleed clause');
    assert.ok(!compiled.toLowerCase().includes('no text'), 'Must strip negative instructions');
    assert.ok(!compiled.toLowerCase().includes('no phone'), 'Must strip negative phone words');
    assert.ok(!compiled.toLowerCase().includes('no smartphone'), 'Must strip smartphone');
  });

  it('strips poster and print-inducing vocabulary', () => {
    const raw = 'Apple App Store commercial poster brochure mockup with bold typography billboard';
    const sanitized = sanitizeSceneText(raw);

    assert.ok(!sanitized.toLowerCase().includes('poster'));
    assert.ok(!sanitized.toLowerCase().includes('billboard'));
    assert.ok(!sanitized.toLowerCase().includes('mockup'));
    assert.ok(!sanitized.toLowerCase().includes('typography'));
  });

  it('validates prompts and flags violations', () => {
    const invalid = 'Some poster with NO TEXT and billboard';
    const issues = validateFluxPrompt(invalid);
    assert.ok(issues.includes('missing-full-bleed-clause'));
    assert.ok(issues.includes('negative-instruction'));

    const valid = compileFluxPrompt({
      scene: 'serene open lake at sunrise with mist',
      medium: 'fine-art photography',
      lighting: 'soft natural morning light',
      layout: 'cinematic-poster'
    });
    const validIssues = validateFluxPrompt(valid);
    assert.deepEqual(validIssues, [], `Expected valid prompt, got: ${JSON.stringify(validIssues)}`);
  });
});
