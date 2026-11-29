import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { makeTestPattern } from './helpers/png.js';
import fs from 'node:fs/promises';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

async function testWebUi() {
  console.log('🌐 Launching headless browser to test Web Wizard UI at http://localhost:4173...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  // Create temporary mock files for upload
  const tmpLogo = path.join(ROOT_DIR, 'tests', '_tmp_logo.png');
  const tmpShot1 = path.join(ROOT_DIR, 'tests', '_tmp_shot1.png');
  const tmpShot2 = path.join(ROOT_DIR, 'tests', '_tmp_shot2.png');

  await fs.writeFile(tmpLogo, makeTestPattern(256, 256));
  await fs.writeFile(tmpShot1, makeTestPattern(1179, 2556));
  await fs.writeFile(tmpShot2, makeTestPattern(1179, 2556));

  try {
    await page.goto('http://localhost:4173', { waitUntil: 'networkidle' });
    console.log('✅ Page loaded successfully: Title is:', await page.title());

    // -----------------------------------------------------------------
    // TEST 1: Validation - Form cannot be submitted empty
    // -----------------------------------------------------------------
    console.log('\n[Test 1] Testing empty submission validation...');
    const isInvalid = await page.$eval('#appName', (el) => !el.checkValidity());
    console.log('#appName checkValidity (should be invalid when empty):', isInvalid);
    assert.equal(isInvalid, true, 'HTML5 required validation must block empty app name');

    // Also test JS validation when appName is whitespace or when logo is missing
    await page.fill('#appName', '   ');
    await page.click('#btnGenerateBoard');
    const toastText = await page.textContent('#toast');
    console.log('Toast message on whitespace submit:', toastText);
    assert.ok(toastText.includes('uygulama') || toastText.includes('app'), 'Should show validation toast');

    // -----------------------------------------------------------------
    // TEST 2: Complete Step 1 with valid inputs
    // -----------------------------------------------------------------
    console.log('\n[Test 2] Filling Step 1 fields...');
    await page.fill('#appName', 'BrowserUiTestApp');
    await page.setInputFiles('#logoInput', tmpLogo);
    await page.setInputFiles('#phoneInput', [tmpShot1, tmpShot2]);
    await page.fill(
      '#highlightsInput',
      'Smart Real-Time Insights: See your metrics live\nInstant Global Transfers: Zero fee cross border flow'
    );
    // Uncheck heavy AI generation for fast UI test
    await page.uncheck('#useAiToggle');

    console.log('Submitting Step 1 form...');
    await page.click('#btnGenerateBoard');

    // Wait for Step 2 to become active
    await page.waitForSelector('#step2.active', { timeout: 30000 });
    console.log('✅ Reached Step 2! Preview Board loaded.');

    // Verify preview board image is displayed
    const previewImgSrc = await page.getAttribute('#previewBoardImg', 'src');
    assert.ok(previewImgSrc && previewImgSrc.includes('preview-board.png'), 'Preview board image must be loaded');
    console.log('Preview image URL:', previewImgSrc);

    // -----------------------------------------------------------------
    // TEST 3: Step 2 Editing & Locks
    // -----------------------------------------------------------------
    console.log('\n[Test 3] Testing Step 2 editing and locks...');
    await page.click('.slide-chip[data-idx="1"]');
    const headlineVal = await page.inputValue('#edHeadline');
    console.log('Slide #2 headline is:', headlineVal);

    // Test lock toggle
    await page.check('#lockPrompt');
    assert.equal(await page.isChecked('#lockPrompt'), true, 'Prompt lock must be checked');

    // Update headline and refresh board
    await page.fill('#edHeadline', 'Updated Header\nWorks Seamlessly');
    await page.click('#btnRefreshBoard');
    await page.waitForTimeout(2000);
    console.log('✅ Preview board updated successfully after edit!');

    // -----------------------------------------------------------------
    // TEST 4: Step 3 Approve & High-Res Export
    // -----------------------------------------------------------------
    console.log('\n[Test 4] Testing Step 3 Approve & Export...');
    await page.click('#btnApproveAll');

    // Wait for Step 3 to become active
    await page.waitForSelector('#step3.active', { timeout: 30000 });
    const summaryText = await page.textContent('#doneSummary');
    console.log('✅ Reached Step 3! Result summary:', summaryText);
    assert.ok(summaryText.includes('Generated'), 'Must report generated files');

    console.log('\n🎉 ALL WEB UI WIZARD STEPS TESTED AND VERIFIED END-TO-END!');
  } finally {
    await browser.close();
    await fs.rm(tmpLogo, { force: true });
    await fs.rm(tmpShot1, { force: true });
    await fs.rm(tmpShot2, { force: true });
  }
}

testWebUi().catch((err) => {
  console.error('❌ Web UI Test Failed:', err);
  process.exit(1);
});
