import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { ensureAppDirs, generatePreviewBoard, saveAppConfig } from './generate.js';
import { orchestrateCreativeDirection } from './creative/orchestrator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

// Helper to render HTML screens to high-res PNG using headless Chromium
async function renderMockPhoneScreen(browser, html, outFile) {
  const page = await browser.newPage({
    viewport: { width: 1179, height: 2556 },
    deviceScaleFactor: 1
  });
  await page.setContent(html, { waitUntil: 'load' });
  await page.screenshot({ path: outFile, type: 'png' });
  await page.close();
}

// -------------------------------------------------------------
// APP 1: AuraPay (Next-Gen Fintech & Borderless Wealth)
// -------------------------------------------------------------
function makeAuraPayScreens() {
  return [
    {
      name: '01-vault',
      html: `<!DOCTYPE html><html><head><style>
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif; }
        body { width: 1179px; height: 2556px; background: #070913; color: #fff; padding: 120px 64px 80px; display: flex; flex-direction: column; gap: 48px; }
        .top { display: flex; justify-content: space-between; align-items: center; }
        .user { font-size: 34px; color: #94A3B8; font-weight: 500; }
        .tier { background: rgba(139, 92, 246, 0.2); border: 2px solid #8B5CF6; color: #C4B5FD; padding: 12px 28px; border-radius: 999px; font-weight: 700; font-size: 26px; }
        .bal-label { font-size: 32px; color: #64748B; margin-top: 10px; }
        .bal-val { font-size: 96px; font-weight: 900; letter-spacing: -0.03em; background: linear-gradient(135deg, #fff 40%, #A78BFA); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .card-visual { height: 600px; border-radius: 44px; background: linear-gradient(135deg, #4C1D95 0%, #1E1B4B 50%, #06B6D4 100%); padding: 56px; display: flex; flex-direction: column; justify-content: space-between; box-shadow: 0 32px 80px rgba(76, 29, 149, 0.45); border: 2px solid rgba(255,255,255,0.18); position: relative; overflow: hidden; }
        .chip { width: 84px; height: 64px; border-radius: 14px; background: linear-gradient(135deg, #FDE047, #CA8A04); }
        .num { font-size: 44px; letter-spacing: 0.12em; font-family: monospace; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; }
        .act-btn { background: #13172E; border: 2px solid #23294C; border-radius: 36px; padding: 42px; text-align: center; font-size: 36px; font-weight: 700; color: #E2E8F0; }
        .act-btn span { display: block; font-size: 64px; margin-bottom: 12px; }
        .tx-list { background: #0E1326; border-radius: 40px; padding: 48px; border: 2px solid #1E2545; display: flex; flex-direction: column; gap: 36px; flex: 1; }
        .tx-item { display: flex; justify-content: space-between; align-items: center; font-size: 36px; }
        .tx-icon { width: 72px; height: 72px; border-radius: 20px; background: #1E2545; display: flex; align-items: center; justify-content: center; font-size: 36px; }
      </style></head><body>
        <div class="top"><div class="user">Hello, Marcus</div><div class="tier">BLACK TIER</div></div>
        <div><div class="bal-label">TOTAL WEALTH BALANCE</div><div class="bal-val">$148,920.45</div></div>
        <div class="card-visual">
          <div style="display:flex;justify-content:space-between;align-items:center;"><div class="chip"></div><div style="font-size:38px;font-weight:800;letter-spacing:0.08em;">AURA BLACK</div></div>
          <div class="num">•••• •••• •••• 9284</div>
          <div style="display:flex;justify-content:space-between;font-size:28px;color:#CBD5E1;"><span>MARCUS STERLING</span><span>EXP 09/30</span></div>
        </div>
        <div class="grid">
          <div class="act-btn"><span>⚡</span>Instant Send</div>
          <div class="act-btn"><span>📈</span>Auto-Invest</div>
        </div>
        <div class="tx-list">
          <div style="font-size:30px;color:#94A3B8;font-weight:700;">RECENT ACTIVITY</div>
          <div class="tx-item"><div style="display:flex;gap:24px;align-items:center;"><div class="tx-icon">✦</div><div>Stripe Settlement<div style="font-size:26px;color:#64748B;">Today 14:20</div></div></div><div style="color:#34D399;font-weight:800;">+$4,250.00</div></div>
          <div class="tx-item"><div style="display:flex;gap:24px;align-items:center;"><div class="tx-icon">🏛</div><div>Tokyo Yen Vault<div style="font-size:26px;color:#64748B;">Yesterday</div></div></div><div style="font-weight:800;">-$1,120.00</div></div>
        </div>
      </body></html>`
    },
    {
      name: '02-analytics',
      html: `<!DOCTYPE html><html><head><style>
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif; }
        body { width: 1179px; height: 2556px; background: #070913; color: #fff; padding: 120px 64px 80px; display: flex; flex-direction: column; gap: 48px; }
        .title { font-size: 56px; font-weight: 800; }
        .sub { font-size: 32px; color: #94A3B8; }
        .chart-box { height: 750px; background: #0E1326; border: 2px solid #1E2545; border-radius: 44px; padding: 56px; display: flex; flex-direction: column; justify-content: space-between; }
        .bars { display: flex; align-items: flex-end; justify-content: space-between; height: 450px; gap: 24px; }
        .col { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 18px; }
        .bar { width: 100%; border-radius: 18px; background: linear-gradient(180deg, #8B5CF6, #3B82F6); }
        .stat-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; }
        .stat-card { background: #0E1326; border: 2px solid #1E2545; border-radius: 36px; padding: 44px; }
        .stat-num { font-size: 64px; font-weight: 800; color: #38BDF8; margin-top: 10px; }
      </style></head><body>
        <div><div class="sub">GLOBAL PORTFOLIO</div><div class="title">Net Wealth Yield</div></div>
        <div class="chart-box">
          <div style="display:flex;justify-content:space-between;align-items:center;"><div style="font-size:32px;color:#94A3B8;">30-Day Growth</div><div style="font-size:36px;color:#34D399;font-weight:800;">+18.4% ↑</div></div>
          <div class="bars">
            <div class="col"><div class="bar" style="height:45%;"></div><div style="font-size:26px;color:#64748B;">W1</div></div>
            <div class="col"><div class="bar" style="height:65%;"></div><div style="font-size:26px;color:#64748B;">W2</div></div>
            <div class="col"><div class="bar" style="height:55%;"></div><div style="font-size:26px;color:#64748B;">W3</div></div>
            <div class="col"><div class="bar" style="height:90%;background:linear-gradient(180deg,#06B6D4,#8B5CF6);"></div><div style="font-size:26px;color:#38BDF8;font-weight:700;">NOW</div></div>
          </div>
        </div>
        <div class="stat-grid">
          <div class="stat-card"><div style="font-size:28px;color:#94A3B8;">Annual APY</div><div class="stat-num">8.2%</div></div>
          <div class="stat-card"><div style="font-size:28px;color:#94A3B8;">Cashback Earned</div><div class="stat-num" style="color:#A78BFA;">$1,420</div></div>
        </div>
      </body></html>`
    },
    {
      name: '03-transfers',
      html: `<!DOCTYPE html><html><head><style>
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif; }
        body { width: 1179px; height: 2556px; background: #070913; color: #fff; padding: 120px 64px 80px; display: flex; flex-direction: column; gap: 48px; }
        .title { font-size: 56px; font-weight: 800; }
        .flag-box { display: flex; gap: 32px; }
        .currency { flex: 1; background: #0E1326; border: 2px solid #1E2545; border-radius: 36px; padding: 48px; }
        .curr-title { font-size: 32px; color: #94A3B8; }
        .curr-amt { font-size: 72px; font-weight: 800; margin-top: 14px; }
        .flow-pill { align-self: center; background: #8B5CF6; color: #fff; padding: 18px 36px; border-radius: 999px; font-size: 28px; font-weight: 800; }
        .sec-box { background: linear-gradient(135deg, rgba(6,182,212,0.1), rgba(139,92,246,0.1)); border: 2px solid rgba(6,182,212,0.3); border-radius: 40px; padding: 48px; display: flex; gap: 28px; align-items: center; }
      </style></head><body>
        <div><div style="font-size:32px;color:#94A3B8;">ZERO-FEE CORRIDORS</div><div class="title">Borderless Payments</div></div>
        <div class="currency"><div class="curr-title">YOU SEND (USD)</div><div class="curr-amt">$5,000.00</div></div>
        <div class="flow-pill">⚡ Guaranteed Mid-Market FX Rate</div>
        <div class="currency"><div class="curr-title">RECIPIENT GETS (EUR)</div><div class="curr-amt" style="color:#34D399;">€4,612.80</div></div>
        <div class="sec-box"><div style="font-size:56px;">🛡️</div><div style="font-size:32px;line-height:1.4;">Settled in 1.4 seconds with instant biometric verification.</div></div>
      </body></html>`
    }
  ];
}

// -------------------------------------------------------------
// APP 2: ZenithFlow (Mindful Health & Deep Sleep)
// -------------------------------------------------------------
function makeZenithFlowScreens() {
  return [
    {
      name: '01-ritual',
      html: `<!DOCTYPE html><html><head><style>
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif; }
        body { width: 1179px; height: 2556px; background: #FAF7F2; color: #292524; padding: 120px 64px 80px; display: flex; flex-direction: column; gap: 48px; }
        .greet { font-size: 34px; color: #78716C; }
        .title { font-size: 64px; font-weight: 800; letter-spacing: -0.02em; color: #1C1917; }
        .hero { height: 700px; border-radius: 48px; background: linear-gradient(145deg, #C25E3B 0%, #D97706 100%); color: #fff; padding: 64px; display: flex; flex-direction: column; justify-content: space-between; box-shadow: 0 24px 60px rgba(194, 94, 59, 0.28); }
        .timer { font-size: 110px; font-weight: 800; letter-spacing: -0.04em; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; }
        .card { background: #FFFFFF; border-radius: 40px; padding: 48px; border: 2px solid rgba(120,113,108,0.12); box-shadow: 0 12px 30px rgba(0,0,0,0.03); }
        .c-title { font-size: 36px; font-weight: 700; margin-top: 14px; }
      </style></head><body>
        <div><div class="greet">MORNING INTENTION</div><div class="title">Breathe & Recenter</div></div>
        <div class="hero">
          <div style="font-size:32px;letter-spacing:0.06em;font-weight:700;">DAILY RITUAL · SESSION 14</div>
          <div><div class="timer">12:00</div><div style="font-size:32px;opacity:0.9;">Gentle Solar Awakening Breathwork</div></div>
          <div style="display:flex;justify-content:space-between;font-size:28px;"><span>HRV: 78 ms (Optimal)</span><span>Streak: 21 Days</span></div>
        </div>
        <div class="grid">
          <div class="card"><div style="font-size:56px;">🌿</div><div class="c-title">Forest Calm</div><div style="color:#78716C;font-size:28px;margin-top:6px;">Soundscape</div></div>
          <div class="card"><div style="font-size:56px;">✨</div><div class="c-title">Mind Scan</div><div style="color:#78716C;font-size:28px;margin-top:6px;">Reflection</div></div>
        </div>
      </body></html>`
    },
    {
      name: '02-sleep',
      html: `<!DOCTYPE html><html><head><style>
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif; }
        body { width: 1179px; height: 2556px; background: #FAF7F2; color: #292524; padding: 120px 64px 80px; display: flex; flex-direction: column; gap: 48px; }
        .title { font-size: 64px; font-weight: 800; color: #1C1917; }
        .score-circle { width: 480px; height: 480px; border-radius: 50%; border: 24px solid #C25E3B; display: flex; flex-direction: column; align-items: center; justify-content: center; align-self: center; margin: 40px 0; background: #fff; box-shadow: 0 20px 50px rgba(0,0,0,0.05); }
        .score-val { font-size: 140px; font-weight: 900; color: #C25E3B; line-height: 1; }
        .stats-box { background: #FFFFFF; border-radius: 44px; padding: 56px; border: 2px solid rgba(120,113,108,0.12); display: flex; justify-content: space-between; }
      </style></head><body>
        <div><div style="font-size:32px;color:#78716C;">NIGHT RESTORATION</div><div class="title">Sleep Performance</div></div>
        <div class="score-circle"><div class="score-val">94</div><div style="font-size:32px;color:#78716C;font-weight:700;">SLEEP QUALITY</div></div>
        <div class="stats-box">
          <div><div style="font-size:28px;color:#78716C;">Deep Sleep</div><div style="font-size:52px;font-weight:800;color:#C25E3B;">2h 18m</div></div>
          <div><div style="font-size:28px;color:#78716C;">REM Cycle</div><div style="font-size:52px;font-weight:800;">1h 45m</div></div>
          <div><div style="font-size:28px;color:#78716C;">Resting HR</div><div style="font-size:52px;font-weight:800;color:#10B981;">52 bpm</div></div>
        </div>
      </body></html>`
    },
    {
      name: '03-habits',
      html: `<!DOCTYPE html><html><head><style>
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif; }
        body { width: 1179px; height: 2556px; background: #FAF7F2; color: #292524; padding: 120px 64px 80px; display: flex; flex-direction: column; gap: 48px; }
        .title { font-size: 64px; font-weight: 800; }
        .streak-card { background: #FFFFFF; border-radius: 40px; padding: 48px; border: 2px solid rgba(120,113,108,0.12); display: flex; justify-content: space-between; align-items: center; }
      </style></head><body>
        <div><div style="font-size:32px;color:#78716C;">DAILY CONSISTENCY</div><div class="title">Habit Milestones</div></div>
        <div class="streak-card"><div><div style="font-size:42px;font-weight:800;">🧘 Morning Stillness</div><div style="font-size:28px;color:#78716C;margin-top:6px;">Completed at 07:15</div></div><div style="font-size:38px;color:#C25E3B;font-weight:800;">🔥 42 Days</div></div>
        <div class="streak-card"><div><div style="font-size:42px;font-weight:800;">💧 Hydration Goal</div><div style="font-size:28px;color:#78716C;margin-top:6px;">2.4L / 3.0L Target</div></div><div style="font-size:38px;color:#D97706;font-weight:800;">80%</div></div>
        <div class="streak-card"><div><div style="font-size:42px;font-weight:800;">📖 Evening Journal</div><div style="font-size:28px;color:#78716C;margin-top:6px;">Scheduled for 21:30</div></div><div style="font-size:38px;color:#78716C;font-weight:800;">Pending</div></div>
      </body></html>`
    }
  ];
}

async function buildAppShowcase({ slug, name, brandColor, accentColor, themeMode, highlights, screens, seed }) {
  console.log(`\n🚀 Generating Showcase App: ${name} (${slug})...`);
  const paths = await ensureAppDirs(slug);
  const browser = await chromium.launch({ headless: true });

  try {
    // Generate mock logo
    const logoHtml = `<!DOCTYPE html><html><body style="margin:0;width:512px;height:512px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,${brandColor},${accentColor});">
      <div style="font-size:240px;color:#fff;font-family:-apple-system,sans-serif;font-weight:900;">${name[0]}</div>
    </body></html>`;
    const logoPage = await browser.newPage({ viewport: { width: 512, height: 512 } });
    await logoPage.setContent(logoHtml);
    await logoPage.screenshot({ path: path.join(paths.assetsDir, 'logo.png') });
    await logoPage.close();

    // Render mock screenshots
    const shotRelPaths = [];
    for (let i = 0; i < screens.length; i++) {
      const s = screens[i];
      const filename = `${String(i + 1).padStart(2, '0')}-${s.name}.png`;
      const outFile = path.join(paths.phoneDir, filename);
      await renderMockPhoneScreen(browser, s.html, outFile);
      shotRelPaths.push(`assets/phone/${filename}`);
    }

    // Build slides with realistic benefit copy
    const slides = highlights.map((hl, i) => {
      const [head, sub] = hl.split(': ');
      return {
        id: `0${i + 1}-screen`,
        headline: head.replace(/ /g, '\n'),
        subtitle: sub,
        phoneScreenshot: shotRelPaths[i % shotRelPaths.length],
        locks: {}
      };
    });

    const app = {
      name,
      slug,
      logo: 'assets/logo.png',
      brandColor,
      accentColor,
      themeMode,
      language: 'en',
      creativeSeed: seed
    };

    // Run AI Creative Director (benefit taxonomy, prompt compilation, theme rhythm)
    await orchestrateCreativeDirection({ app, slides, seedOverride: seed });

    const config = {
      app,
      targets: { iphone69: true, googlePlay: true },
      slides
    };
    await saveAppConfig(slug, config);

    // Generate single-image preview board
    const board = await generatePreviewBoard({ appSlug: slug, config });
    console.log(`✅ ${name} Preview Board created: ${board.path}`);

    // Copy to docs/images for GitHub showcase
    await fs.mkdir(path.join(ROOT_DIR, 'docs', 'images'), { recursive: true });
    await fs.copyFile(
      path.join(paths.outputDir, 'preview-board.png'),
      path.join(ROOT_DIR, 'docs', 'images', `preview-${slug}.png`)
    );
  } finally {
    await browser.close();
  }
}

async function main() {
  await buildAppShowcase({
    slug: 'aurapay',
    name: 'AuraPay',
    brandColor: '#8B5CF6',
    accentColor: '#06B6D4',
    themeMode: 'dark',
    seed: 48912,
    screens: makeAuraPayScreens(),
    highlights: [
      'Multi-Currency Wealth Vault: Store and invest across 40+ global currencies seamlessly',
      'Real-Time Portfolio Yield: Track compounding APY and automated cash growth',
      'Instant Zero-Fee Transfers: Send money worldwide in seconds with biometric security'
    ]
  });

  await buildAppShowcase({
    slug: 'zenithflow',
    name: 'ZenithFlow',
    brandColor: '#C25E3B',
    accentColor: '#D97706',
    themeMode: 'light',
    seed: 39105,
    screens: makeZenithFlowScreens(),
    highlights: [
      'Mindful Daily Rituals: Start each morning with guided breathwork and calm clarity',
      'Deep Night Sleep Tracking: Discover your optimal REM cycle and resting heart rate',
      'Build Resilient Habits: Gentle streak reminders that adapt to your personal pace'
    ]
  });

  console.log('\n🎉 All showcase demo apps and boards generated successfully!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
