import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ASSETS_DIR = path.resolve(__dirname, '..', 'project', 'assets');

function logoHtml() {
  return `<!DOCTYPE html><html><body style="margin:0;width:512px;height:512px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#6366F1 0%,#4F46E5 45%,#06B6D4 100%);font-family:-apple-system,BlinkMacSystemFont,sans-serif;">
    <svg width="310" height="310" viewBox="0 0 120 120" fill="none">
      <rect x="14" y="14" width="92" height="92" rx="28" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.35)" stroke-width="3"/>
      <path d="M28 66 L46 66 L54 40 L66 82 L75 56 L92 56" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="92" cy="56" r="6" fill="#67E8F9"/>
    </svg>
  </body></html>`;
}

function appScreenHtml({ kind, isIpad }) {
  const w = isIpad ? 1668 : 1179;
  const h = isIpad ? 2224 : 2556;
  const scale = isIpad ? 1.15 : 1;

  const isLight = kind === 'habits';
  const bg = isLight ? '#F8FAFC' : '#0B1020';
  const card = isLight ? '#FFFFFF' : '#131A2E';
  const cardBorder = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)';
  const text = isLight ? '#0F172A' : '#F8FAFC';
  const muted = isLight ? '#64748B' : '#94A3B8';

  let body = '';
  if (kind === 'dashboard') {
    body = `
      <div class="header">
        <div>
          <div class="muted">Good Morning, Alex</div>
          <div class="title">Today's Focus</div>
        </div>
        <div class="avatar">A</div>
      </div>
      <div class="hero-card" style="background:linear-gradient(135deg,#4F46E5,#06B6D4);color:#fff;">
        <div class="row-between">
          <div>
            <div style="opacity:.85;font-size:${28 * scale}px;font-weight:600;">Daily Momentum</div>
            <div style="font-size:${72 * scale}px;font-weight:800;margin-top:8px;">4h 35m</div>
          </div>
          <div class="ring">86%</div>
        </div>
        <div style="margin-top:26px;opacity:.9;font-size:${26 * scale}px;">🔥 14-day deep work streak — Personal best!</div>
      </div>
      <div class="section-label">UP NEXT</div>
      <div class="grid ${isIpad ? 'cols-2' : ''}">
        <div class="card"><div class="dot" style="background:#6366F1"></div><div class="card-title">Product Architecture</div><div class="card-sub">09:30 – 11:00 · Deep Work</div></div>
        <div class="card"><div class="dot" style="background:#22D3EE"></div><div class="card-title">Design System Review</div><div class="card-sub">11:30 – 12:15 · Team Sync</div></div>
        <div class="card"><div class="dot" style="background:#10B981"></div><div class="card-title">API Performance Audit</div><div class="card-sub">14:00 – 15:30 · Focus Block</div></div>
        <div class="card"><div class="dot" style="background:#F59E0B"></div><div class="card-title">Evening Wind-Down</div><div class="card-sub">19:00 · Habit Routine</div></div>
      </div>
    `;
  } else if (kind === 'analytics') {
    const bars = [52, 74, 65, 92, 84, 68, 96];
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    body = `
      <div class="header">
        <div><div class="muted">WEEKLY OVERVIEW</div><div class="title">Focus Insights</div></div>
        <div class="pill">+24% ↑</div>
      </div>
      <div class="grid cols-2">
        <div class="card"><div class="muted">Total Focus</div><div class="big-num">32.4h</div></div>
        <div class="card"><div class="muted">Completion</div><div class="big-num" style="color:#22D3EE;">94%</div></div>
      </div>
      <div class="card" style="padding:${42 * scale}px;">
        <div class="card-title" style="margin-bottom:36px;">Daily Deep Work Hours</div>
        <div class="bars">
          ${bars
            .map(
              (v, idx) => `
            <div class="bar-col">
              <div class="bar-track"><div class="bar-fill" style="height:${v}%;background:${idx === 6 ? 'linear-gradient(180deg,#22D3EE,#6366F1)' : 'linear-gradient(180deg,#818CF8,#4F46E5)'};"></div></div>
              <div class="muted" style="font-size:${24 * scale}px;">${days[idx]}</div>
            </div>`
            )
            .join('')}
        </div>
      </div>
      <div class="card">
        <div class="card-title">Peak Productivity Window</div>
        <div class="card-sub" style="margin-top:10px;">Your highest focus quality happens between 09:00 and 11:30 AM.</div>
      </div>
    `;
  } else if (kind === 'timer') {
    body = `
      <div class="header">
        <div><div class="muted">DEEP WORK SESSION</div><div class="title">Flow Timer</div></div>
        <div class="pill" style="background:rgba(245,158,11,0.18);color:#FCD34D;">Rain & Lo-Fi</div>
      </div>
      <div class="timer-wrap">
        <div class="timer-ring">
          <div style="font-size:${130 * scale}px;font-weight:800;letter-spacing:-0.04em;">24:18</div>
          <div class="muted" style="font-size:${30 * scale}px;margin-top:8px;">Session 2 of 4 · Ship v2.0</div>
        </div>
      </div>
      <div class="grid cols-2">
        <div class="card" style="text-align:center;"><div class="card-title">⏸ Pause</div></div>
        <div class="card" style="text-align:center;background:linear-gradient(135deg,#F59E0B,#D97706);color:#000;"><div class="card-title" style="color:#000;">✓ Complete</div></div>
      </div>
      <div class="card">
        <div class="card-title">Ambient Soundscape</div>
        <div class="card-sub" style="margin-top:10px;">Soft Rain · 40Hz Binaural Focus · Active</div>
      </div>
    `;
  } else if (kind === 'habits') {
    const habits = [
      ['Morning Meditation', '15 min · 21 day streak', true, '#6366F1'],
      ['Read 20 Pages', 'Non-fiction · 12 day streak', true, '#10B981'],
      ['Hydration Goal', '2.5L Water · 8/10 cups', true, '#0EA5E9'],
      ['Evening Walk', '30 min outdoor · 18:30', false, '#F59E0B'],
      ['Zero Phone Before Bed', '22:30 Wind-down', false, '#8B5CF6']
    ];
    body = `
      <div class="header">
        <div><div class="muted">FRIDAY, NOV 27</div><div class="title">Daily Habits</div></div>
        <div class="pill" style="background:#EEF2FF;color:#4338CA;">3 / 5 Done</div>
      </div>
      <div class="grid ${isIpad ? 'cols-2' : ''}">
        ${habits
          .map(
            ([name, sub, done, color]) => `
          <div class="card row-between">
            <div style="display:flex;align-items:center;gap:24px;">
              <div style="width:${54 * scale}px;height:${54 * scale}px;border-radius:18px;background:${done ? color : 'transparent'};border:3px solid ${color};display:flex;align-items:center;justify-content:center;color:#fff;font-size:${30 * scale}px;font-weight:800;">${done ? '✓' : ''}</div>
              <div>
                <div class="card-title">${name}</div>
                <div class="card-sub">${sub}</div>
              </div>
            </div>
          </div>`
          )
          .join('')}
      </div>
    `;
  } else {
    body = `
      <div class="header">
        <div><div class="muted">CLOUD & PRIVACY</div><div class="title">Synced Everywhere</div></div>
        <div class="pill" style="background:rgba(16,185,129,0.2);color:#6EE7B7;">Encrypted</div>
      </div>
      <div class="hero-card" style="background:linear-gradient(135deg,#059669,#0D9488);color:#fff;">
        <div style="font-size:${42 * scale}px;font-weight:800;">Zero-Knowledge Sync</div>
        <div style="font-size:${28 * scale}px;opacity:.9;margin-top:12px;">All tasks, habits, and focus logs stay encrypted across your devices.</div>
      </div>
      <div class="grid ${isIpad ? 'cols-2' : ''}">
        <div class="card"><div class="card-title">📱 iPhone 16 Pro</div><div class="card-sub">Synced just now · Active</div></div>
        <div class="card"><div class="card-title">📲 iPad Pro 13"</div><div class="card-sub">Synced 1m ago · Active</div></div>
        <div class="card"><div class="card-title">💻 MacBook Pro</div><div class="card-sub">Synced 2m ago · Active</div></div>
        <div class="card"><div class="card-title">🔒 Local Backup</div><div class="card-sub">Automatic daily encrypted snapshot</div></div>
      </div>
    `;
  }

  return `<!DOCTYPE html><html><head><meta charset="UTF-8"/><style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{width:${w}px;height:${h}px;background:${bg};color:${text};font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",Inter,sans-serif;padding:${isIpad ? 95 : 150}px ${isIpad ? 75 : 58}px 70px;display:flex;flex-direction:column;gap:${34 * scale}px;overflow:hidden;}
    .header{display:flex;align-items:center;justify-content:space-between;}
    .muted{color:${muted};font-size:${28 * scale}px;font-weight:600;letter-spacing:.03em;}
    .title{font-size:${60 * scale}px;font-weight:800;letter-spacing:-0.03em;margin-top:6px;}
    .avatar{width:${84 * scale}px;height:${84 * scale}px;border-radius:50%;background:linear-gradient(135deg,#6366F1,#22D3EE);display:flex;align-items:center;justify-content:center;font-size:${38 * scale}px;font-weight:800;color:#fff;}
    .pill{padding:${14 * scale}px ${28 * scale}px;border-radius:999px;background:rgba(99,102,241,0.2);color:#A5B4FC;font-size:${26 * scale}px;font-weight:700;}
    .hero-card{padding:${46 * scale}px;border-radius:${42 * scale}px;box-shadow:0 24px 60px rgba(0,0,0,0.25);}
    .row-between{display:flex;align-items:center;justify-content:space-between;}
    .ring{width:${150 * scale}px;height:${150 * scale}px;border-radius:50%;border:${14 * scale}px solid rgba(255,255,255,0.28);border-top-color:#fff;display:flex;align-items:center;justify-content:center;font-size:${40 * scale}px;font-weight:800;}
    .section-label{color:${muted};font-size:${25 * scale}px;font-weight:700;letter-spacing:.12em;margin-top:8px;}
    .grid{display:grid;grid-template-columns:1fr;gap:${24 * scale}px;}
    .grid.cols-2{grid-template-columns:1fr 1fr;}
    .card{background:${card};border:2px solid ${cardBorder};border-radius:${34 * scale}px;padding:${34 * scale}px;}
    .dot{width:${20 * scale}px;height:${20 * scale}px;border-radius:50%;margin-bottom:14px;}
    .card-title{font-size:${34 * scale}px;font-weight:700;letter-spacing:-0.02em;}
    .card-sub{color:${muted};font-size:${26 * scale}px;margin-top:6px;}
    .big-num{font-size:${68 * scale}px;font-weight:800;margin-top:10px;letter-spacing:-0.03em;}
    .bars{display:flex;align-items:flex-end;justify-content:space-between;height:${380 * scale}px;gap:20px;}
    .bar-col{flex:1;display:flex;flex-direction:column;align-items:center;gap:16px;height:100%;}
    .bar-track{width:100%;flex:1;background:rgba(255,255,255,0.06);border-radius:20px;display:flex;align-items:flex-end;overflow:hidden;}
    .bar-fill{width:100%;border-radius:20px;}
    .timer-wrap{display:flex;align-items:center;justify-content:center;padding:${40 * scale}px 0;}
    .timer-ring{width:${580 * scale}px;height:${580 * scale}px;border-radius:50%;border:${22 * scale}px solid rgba(245,158,11,0.18);border-top-color:#F59E0B;border-right-color:#FBBF24;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 0 90px rgba(245,158,11,0.18);}
  </style></head><body>${body}</body></html>`;
}

async function main() {
  await fs.mkdir(path.join(ASSETS_DIR, 'phone'), { recursive: true });
  await fs.mkdir(path.join(ASSETS_DIR, 'ipad'), { recursive: true });

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();

    // 1. Logo
    await page.setViewportSize({ width: 512, height: 512 });
    await page.setContent(logoHtml());
    await page.screenshot({ path: path.join(ASSETS_DIR, 'logo.png') });
    console.log('✓ Created project/assets/logo.png');

    const screens = [
      ['01-dashboard', 'dashboard'],
      ['02-analytics', 'analytics'],
      ['03-timer', 'timer'],
      ['04-habits', 'habits'],
      ['05-sync', 'sync']
    ];

    // 2. Phone demo screenshots
    await page.setViewportSize({ width: 1179, height: 2556 });
    for (const [name, kind] of screens) {
      await page.setContent(appScreenHtml({ kind, isIpad: false }));
      await page.screenshot({ path: path.join(ASSETS_DIR, 'phone', `${name}.png`) });
      console.log(`✓ Created project/assets/phone/${name}.png`);
    }

    // 3. iPad demo screenshots
    await page.setViewportSize({ width: 1668, height: 2224 });
    for (const [name, kind] of screens) {
      await page.setContent(appScreenHtml({ kind, isIpad: true }));
      await page.screenshot({ path: path.join(ASSETS_DIR, 'ipad', `${name}-ipad.png`) });
      console.log(`✓ Created project/assets/ipad/${name}-ipad.png`);
    }
  } finally {
    await browser.close();
  }
  console.log('\n✅ All demo assets created successfully!');
}

main().catch((err) => {
  console.error('❌ Failed to create demo assets:', err);
  process.exit(1);
});
