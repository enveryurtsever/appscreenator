# AppScreenator — Local AI App Store & Google Play Screenshot Generator

<p>
  <a href="https://github.com/enveryurtsever/appscreenator/releases"><img src="https://img.shields.io/github/v/release/enveryurtsever/appscreenator?style=flat-square&color=4f46e5" alt="Latest Release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-10b981?style=flat-square" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/100%25_Local-Zero_API_Keys-0f172a?style=flat-square" alt="100% Local Zero API Keys" />
  <img src="https://img.shields.io/badge/AI-FLUX.1_%2B_MLX_%2F_CUDA-6366f1?style=flat-square" alt="FLUX.1 MLX CUDA" />
  <img src="https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js 18+" />
</p>

**AppScreenator** is an open-source, **100% local, privacy-first App Store & Google Play screenshot generator** for iOS and Android developers. It combines local AI art direction (FLUX.1 on Apple Silicon MLX or CUDA) with a deterministic Playwright compositor to turn raw app captures into agency-grade ASO store assets.

**Zero cloud dependencies. Zero API keys. All screenshots, translations, and AI models run entirely on your local hardware.**

---

## Visual Showcase

### 1. Immigro (Full 6-Screen Global App Store Strip)
![Immigro App Store Screenshot Strip generated with AppScreenator](docs/images/preview-board.png)

### 2. AuraPay (Fintech & Wealth — Dark Mode Store Mockups)
![AuraPay Dark Mode App Store Screenshots generated with AppScreenator](docs/images/preview-aurapay.png)

---

## Core Capabilities

- **Benefit-Driven Local AI Art Direction:**
  - Analyzes each feature's real value (speed, security, mindfulness, growth) rather than repeating generic industry clichés.
  - Automatically crafts clean, positive, full-bleed FLUX prompt backdrops with dedicated negative space for headlines.
  - Compatible with local LLMs via `llama-server` (JSON schema output) and includes a deterministic seeded fallback.
- **Pixel-Perfect Screen Compositor:**
  - Real aspect-ratio preservation: dynamically sizes device screens to match the exact dimensions of your original screenshot. Zero cropping, zero distortion.
  - No fake UI elements, no obstruction over original app pixels.
  - Precise Apple Titanium, Silver, and Android hardware bezels.
- **Pre-Export Copy Overflow & Collision Check:**
  - Automatically verifies all selected export languages before rendering the full set.
  - Detects when longer localized captions (e.g., German, French, Spanish) wrap over the phone frame or exceed the safe copy zone.
  - Displays a visual preview of the exact colliding slide and locale with inline copy editing and one-click re-check before export.
- **One-Click Multi-Device Store Export:**
  - **App Store:** iPhone 6.9", iPhone 6.7", iPhone 6.5", iPad 13", and iPad 12.9".
  - **Google Play:** Phone (1080×1920), Phone HD (1440×2560), and Tablet formats.
- **Local Neural Translation (ASO Localization):**
  - Automated offline translation into 10+ languages (EN, DE, TR, ES, FR, IT, PT, JA, KO, AR) using local Argos neural models with per-locale copy overrides.
- **Interactive Studio UI:**
  - Live single-image preview board at `http://localhost:4173`.
  - Granular control with per-slide `🔒 Lock` toggles for prompts, layouts, and concepts.

---

## System Requirements

### Recommended Setup (Fast Local AI Generation)
- **Processor:** Apple Silicon M1 Pro / M2 / M3 / M4 (or PC with NVIDIA RTX 3060+).
- **RAM / Memory:** 16 GB Unified Memory (or 8 GB+ dedicated VRAM on CUDA).
- **Storage:** 15 GB available SSD space (for 4-bit FLUX.1-schnell model weights).
- **Runtime:** Node.js 18+ and Python 3.10+.

### Minimum Setup (Compositor Only / CPU Mode)
- **Processor:** Any modern 64-bit multi-core CPU (Intel, AMD, or Apple Silicon).
- **RAM / Memory:** 8 GB RAM.
- **Storage:** 2 GB available SSD space (Chromium headless compositor and Studio UI).
- **AI Toggle:** Disable the AI backdrop checkbox in Step 1 to generate clean, high-performance gradient and typography mockups in seconds.

---

## Quick Start Guide

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/enveryurtsever/appscreenator.git
cd appscreenator
npm install
```

### 2. Set Up Local Rendering & Local AI Engines
```bash
# Install Chromium for pixel-perfect export rendering
npm run setup

# Install 100% free local AI engine (detects Apple Silicon MLX vs CUDA diffusers)
npm run setup:ai
```

### 3. Launch the Studio
```bash
npm start
```
Open [http://localhost:4173](http://localhost:4173) in your browser.

---

## Best Practices for App Developers

1. **Logo Preparation:** Upload a high-resolution, transparent PNG or SVG. Brand primary and complementary accent colors are extracted automatically.
2. **Screenshots:** Use clean raw device captures. Do not pre-crop status bars; the compositor frames your app naturally.
3. **Marketing Copy:** Keep headlines to 2–4 words per line. You can write in `Headline: Subtitle` format for instant split layout generation.
4. **Locking Edits:** If you customize a prompt or layout in Step 2, check `🔒 Lock Prompt` or `🔒 Lock Layout` to protect your work when using the `🎲 New Creative Style` remix button.

---

## Testing & Quality Assurance

AppScreenator includes a test suite covering layout integrity, prompt compilation, and multi-device dimensions:

```bash
npm test
```

---

## Privacy & Security Policy

AppScreenator is engineered offline-first:
- **No Remote Telemetry:** No user tracking, analytical beacons, or telemetry.
- **Data Privacy:** Your uploaded app screens, logos, and copy never leave your machine.
- **Local Weights:** All generative AI weights are cached locally in standard HuggingFace / MLX directories.

---

## License

Distributed under the [MIT License](LICENSE).
Copyright (c) 2026 Enver Yurtsever.
