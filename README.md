# AppScrenator

**AppScrenator** is an open-source, 100% local, privacy-first App Store & Google Play screenshot generator. It combines local AI art direction with a deterministic compositor to transform your app screenshots into agency-grade store promotional assets.

**Zero cloud dependencies. Zero API keys. All images and models run entirely on your local hardware.**

---

## Visual Showcase

### 1. AuraPay (Fintech & Wealth — Dark Mode)
![AuraPay Store Preview](docs/images/preview-aurapay.png)

### 2. ZenithFlow (Mindfulness & Sleep — Editorial Light Mode)
![ZenithFlow Store Preview](docs/images/preview-zenithflow.png)

### 3. Immigro (Full 6-Screen Global Store Strip)
![Immigro Store Preview](docs/images/preview-board.png)

---

## Core Capabilities

- **Benefit-Driven AI Art Direction:**
  - Analyzes each feature's real value (speed, security, mindfulness, growth) rather than repeating generic industry clichés.
  - Automatically crafts clean, positive, full-bleed FLUX prompt backdrops with dedicated negative space for headlines.
  - Compatible with local LLMs via `llama-server` (JSON schema output) and includes a deterministic seeded fallback.
- **Pixel-Perfect Screen Compositor:**
  - Real aspect-ratio preservation: dynamically sizes device screens to match the exact dimensions of your original screenshot. Zero cropping, zero distortion.
  - No fake UI elements, no obstruction over original app piksels.
  - Precise Apple Titanium, Silver, and Android hardware bezels.
- **One-Click Multi-Device Store Export:**
  - **App Store:** iPhone 6.9", iPhone 6.7", iPhone 6.5", iPad 13", and iPad 12.9".
  - **Google Play:** Phone (1080x1920) and 7"/10" Tablet formats.
- **Local Neural Translation:**
  - Automated translation into 10+ languages using offline Argos neural models.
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
git clone https://github.com/enveryurtsever/appscrenator.git
cd appscrenator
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

AppScrenator includes a test suite covering layout integrity, prompt compilation, and multi-device dimensions:

```bash
npm test
```

---

## Privacy & Security Policy

AppScrenator is engineered offline-first:
- **No Remote Telemetry:** No user tracking, analytical beacons, or telemetry.
- **Data Privacy:** Your uploaded app screens, logos, and copy never leave your machine.
- **Local Weights:** All generative AI weights are cached locally in standard HuggingFace / MLX directories.

---

## License

Distributed under the [MIT License](LICENSE).
Copyright (c) 2026 Enver Yurtsever.
