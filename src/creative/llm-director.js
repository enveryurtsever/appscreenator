/**
 * Local LLM Creative Director (llama.cpp / llama-server)
 * -----------------------------------------------------
 * Communicates with local llama-server (at localhost:8080 or custom port)
 * using constrained JSON Schema generation for guaranteed structural output.
 * If server is unavailable, returns null (triggers fallback director).
 */

export const LLM_ENDPOINT = process.env.ASG_LLM_URL || 'http://127.0.0.1:8080/v1/chat/completions';

export async function isLocalLlmAvailable() {
  try {
    const res = await fetch('http://127.0.0.1:8080/health', { method: 'GET', signal: AbortSignal.timeout(1500) });
    return res.ok;
  } catch {
    return false;
  }
}

const BRIEF_SCHEMA = {
  type: 'object',
  properties: {
    campaignWorld: { type: 'string' },
    visualLanguage: { type: 'string', enum: ['cinematic photography', 'spatial 3d sculpture', 'serene natural landscape', 'minimalist spatial geometry'] },
    slides: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          slideIndex: { type: 'integer' },
          conceptTitle: { type: 'string' },
          marketingBenefit: { type: 'string' },
          visualMetaphor: { type: 'string' },
          sceneDescription: { type: 'string' },
          layout: { type: 'string', enum: ['hero-center', 'tilt-left', 'tilt-right', 'cinematic-poster', 'split-horizon', 'dual-phones', 'closeup-bleed', 'top-peek'] }
        },
        required: ['slideIndex', 'conceptTitle', 'marketingBenefit', 'visualMetaphor', 'sceneDescription', 'layout']
      }
    }
  },
  required: ['campaignWorld', 'visualLanguage', 'slides']
};

export async function runLlmCreativeDirector({ app, slides, palette }) {
  const available = await isLocalLlmAvailable();
  if (!available) return null;

  const highlightsSummary = slides.map((s, i) => `#${i + 1}: ${s.headline || ''} - ${s.subtitle || ''}`).join('\n');

  const systemPrompt = `You are an elite Mobile App Store Art Director and Advertising Creative Director.
Your task is to create a cohesive, conversion-oriented screenshot campaign concept for an App Store / Google Play listing.
Requirements:
1. Understand the core marketing benefit of EACH highlight.
2. Formulate a unique visual metaphor for each screen (NO repetitive buildings or generic clouds!).
3. Ensure every scene is purely pictorial backdrop art with clean surfaces for headline readability.
4. Output strictly valid JSON matching the provided schema.`;

  const userPrompt = `App Name: ${app.name}
Domain/Topic: ${app.name}
Theme: ${app.themeMode}
Brand Colors: ${palette.brandWord} primary, ${palette.accentWord} accent.

Highlights:
${highlightsSummary}

Generate the campaign creative brief JSON.`;

  try {
    const res = await fetch(LLM_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        response_format: { type: 'json_object', schema: BRIEF_SCHEMA }
      }),
      signal: AbortSignal.timeout(60000)
    });

    if (!res.ok) return null;
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content;
    return JSON.parse(content);
  } catch (err) {
    console.warn('[LLM Director] Local LLM call failed or timed out:', err.message);
    return null;
  }
}
