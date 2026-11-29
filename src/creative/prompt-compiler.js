/**
 * FLUX Prompt Compiler
 * --------------------
 * Single place where every background prompt is assembled, whatever produced the scene idea
 * (local LLM director, deterministic fallback, or legacy prompts).
 *
 * Rules:
 *  - FLUX-schnell has no negative prompt: "NO TEXT / NO PHONE" instructions are removed, because
 *    they inject the very tokens ("text", "phone") into the conditioning. Constraints are phrased positively.
 *  - Words that tend to make FLUX paint lettering, devices, frames or print layouts are stripped.
 *  - Every prompt ends with the full-bleed clause and a layout-aware negative-space clause, and the
 *    scene part is trimmed (never the constraints) to stay inside the T5 token budget.
 */

export const FULL_BLEED_CLAUSE = 'seamless full-bleed scene continuing past every edge of the image';
export const PICTORIAL_CLAUSE = 'purely pictorial imagery with clean uncluttered surfaces';

// Approximate T5 budget for FLUX-schnell (max 256 tokens) with headroom.
export const MAX_PROMPT_TOKENS = 220;

const NEGATABLE =
  '(?:text|texts|letters?|lettering|numbers?|words?|phones?|smartphones?|screens?|watermarks?|logos?|devices?|borders?|frames?|typography|people|ui)';
const NEGATIVE_INSTRUCTION = new RegExp(
  `\\b(?:strictly\\s+)?(?:no|without)\\s+${NEGATABLE}(?:\\s*(?:,|and|or)\\s*(?:no\\s+)?${NEGATABLE})*\\b`,
  'gi'
);

// Longest phrases first so partial words don't leave fragments behind.
export const BANNED_PHRASES = [
  'magazine cover composition',
  'for headline readability',
  'apple app store',
  'app store',
  'google play',
  'magazine cover',
  'for headline',
  'behance featured',
  'award-winning',
  'award winning',
  'promotional artwork',
  'promotional scene',
  'magazine',
  'poster',
  'brochure',
  'flyer',
  'billboard',
  'signage',
  'mockup',
  'framed',
  'frame',
  'border',
  'bordered',
  'letterbox',
  'typography',
  'headline',
  'caption',
  'watermark',
  'lettering',
  'letters',
  'text',
  'words',
  'numbers',
  'label',
  'labels',
  'logo',
  'logos',
  'badge',
  'smartphone',
  'smartphones',
  'phone',
  'phones',
  'screen',
  'screens',
  'device',
  'devices',
  'interface',
  'ui',
  'sign',
  'signs',
  '8k'
];

const BANNED_RE = new RegExp(
  `\\b(?:${BANNED_PHRASES.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')).join('|')})\\b`,
  'gi'
);

export const NEGATIVE_SPACE_BY_LAYOUT = {
  'top-peek': 'calm open negative space across the lower third, main visual interest in the upper half',
  'closeup-bleed': 'calm open negative space in the upper left, main visual interest toward the lower right',
  default: 'calm open negative space across the upper third, main visual interest in the lower half'
};

export function negativeSpaceClause(layout) {
  return NEGATIVE_SPACE_BY_LAYOUT[layout] || NEGATIVE_SPACE_BY_LAYOUT.default;
}

function tidy(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .replace(/\s+,/g, ',')
    .replace(/(,\s*){2,}/g, ', ')
    .replace(/\(\s*\)/g, '')
    .replace(/^[\s,.;:-]+|[\s,;:-]+$/g, '')
    .trim();
}

/** Removes negative instructions and text/device/frame-inducing vocabulary. */
export function sanitizeSceneText(text = '') {
  return tidy(String(text).replace(NEGATIVE_INSTRUCTION, ' ').replace(BANNED_RE, ' ').replace(/\b(?:no|without)\s*(?=,|$)/gi, ' '));
}

export function estimateTokens(text = '') {
  const words = String(text).trim().split(/\s+/).filter(Boolean).length;
  const punct = (String(text).match(/[,.;:]/g) || []).length;
  return Math.ceil(words * 1.3 + punct * 0.5);
}

function trimToTokens(text, maxTokens) {
  if (maxTokens <= 0) return '';
  const words = text.split(/\s+/).filter(Boolean);
  let out = words.join(' ');
  while (words.length > 0 && estimateTokens(out) > maxTokens) {
    words.pop();
    out = words.join(' ');
  }
  return tidy(out);
}

/**
 * Compiles the final FLUX prompt.
 * Order: subject/scene -> campaign medium -> lighting -> composition (negative space) -> full-bleed constraints.
 */
export function compileFluxPrompt({ scene = '', medium = '', lighting = '', layout = 'hero-center', maxTokens = MAX_PROMPT_TOKENS } = {}) {
  const constraintParts = [
    sanitizeSceneText(medium),
    sanitizeSceneText(lighting),
    negativeSpaceClause(layout),
    FULL_BLEED_CLAUSE,
    PICTORIAL_CLAUSE
  ].filter(Boolean);
  const constraints = constraintParts.join(', ');
  const budget = maxTokens - estimateTokens(constraints) - 2;
  const cleanScene = trimToTokens(sanitizeSceneText(scene), budget);
  return tidy([cleanScene, constraints].filter(Boolean).join(', '));
}

/** Returns a list of rule violations (used by tests and QA). */
export function validateFluxPrompt(prompt = '') {
  const issues = [];
  if (!prompt.includes(FULL_BLEED_CLAUSE)) issues.push('missing-full-bleed-clause');
  if (NEGATIVE_INSTRUCTION.test(prompt)) issues.push('negative-instruction');
  NEGATIVE_INSTRUCTION.lastIndex = 0;
  const banned = prompt.match(BANNED_RE);
  if (banned) issues.push(`banned-vocabulary:${[...new Set(banned.map((b) => b.toLowerCase()))].join('|')}`);
  BANNED_RE.lastIndex = 0;
  if (estimateTokens(prompt) > MAX_PROMPT_TOKENS) issues.push('over-token-budget');
  return issues;
}
