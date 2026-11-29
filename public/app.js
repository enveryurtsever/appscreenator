const state = {
  presets: null,
  slug: null,
  config: null,
  assets: { phone: [], ipad: [] },
  phoneFiles: [],
  ipadFiles: [],
  selectedSlide: 0,
  slideCount: 5,
  themeMode: 'light',
  language: 'en',
  autoBrandColor: '#4F46E5',
  autoAccentColor: '#06B6D4',
  finalFiles: [],
  activeStoreFilter: 'all'
};

const $ = (id) => document.getElementById(id);

function rgbToHex(r, g, b) {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
  );
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return [h * 360, s, l];
}

async function extractColorsFromLogo(file) {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const size = 48;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        const buckets = Array.from({ length: 12 }, () => ({ weight: 0, r: 0, g: 0, b: 0 }));
        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 140) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const [h, s, l] = rgbToHsl(r, g, b);
          if (l < 0.08 || l > 0.94 || s < 0.16) continue;
          const idx = Math.floor((h % 360) / 30);
          const w = (0.4 + s) * (1 - Math.abs(l - 0.5));
          buckets[idx].weight += w;
          buckets[idx].r += r * w;
          buckets[idx].g += g * w;
          buckets[idx].b += b * w;
        }

        const ranked = buckets
          .map((b, idx) => ({ ...b, idx }))
          .filter((b) => b.weight > 0)
          .sort((a, b) => b.weight - a.weight);

        if (ranked.length === 0) {
          resolve({ brandColor: '#4F46E5', accentColor: '#06B6D4' });
          return;
        }

        const top = ranked[0];
        const brandColor = rgbToHex(top.r / top.weight, top.g / top.weight, top.b / top.weight);

        const second = ranked.find(
          (b) => Math.min(Math.abs(b.idx - top.idx), 12 - Math.abs(b.idx - top.idx)) >= 2
        );
        const accentColor = second
          ? rgbToHex(second.r / second.weight, second.g / second.weight, second.b / second.weight)
          : rgbToHex(
              Math.min(255, top.r / top.weight + 45),
              Math.min(255, top.g / top.weight + 55),
              Math.min(255, top.b / top.weight + 65)
            );

        resolve({ brandColor, accentColor });
      } catch {
        resolve({ brandColor: '#4F46E5', accentColor: '#06B6D4' });
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ brandColor: '#4F46E5', accentColor: '#06B6D4' });
    };
    img.src = url;
  });
}

function slugPreview(name) {
  const tr = {
    ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u',
    Ç: 'c', Ğ: 'g', İ: 'i', I: 'i', Ö: 'o', Ş: 's', Ü: 'u'
  };
  return (
    String(name || '')
      .replace(/[çğıöşüÇĞİIÖŞÜ]/g, (c) => tr[c] || c)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'my-app'
  );
}

function showLoading(title, sub = 'Please wait a few seconds.') {
  $('loadingTitle').textContent = title;
  $('loadingSub').textContent = sub;
  $('loadingOverlay').classList.remove('hidden');
}

function hideLoading() {
  $('loadingOverlay').classList.add('hidden');
}

function toast(msg, isError = false) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden', 'error');
  if (isError) t.classList.add('error');
  setTimeout(() => t.classList.add('hidden'), 3500);
}

function goStep(stepNum) {
  [1, 2, 3].forEach((n) => {
    $(`step${n}`).classList.toggle('active', n === stepNum);
    const el = document.querySelector(`.step[data-step="${n}"]`);
    if (!el) return;
    el.classList.toggle('active', n === stepNum);
    el.classList.toggle('done', n < stepNum);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openLightbox(src, caption = '') {
  $('lightboxImg').src = src;
  $('lightboxCaption').textContent = caption;
  $('lightbox').classList.remove('hidden');
}

async function init() {
  const [presetsRes, appsRes] = await Promise.all([fetch('/api/presets'), fetch('/api/apps')]);
  state.presets = await presetsRes.json();
  const { apps } = await appsRes.json();

  populateExistingApps(apps || []);
  populateSelects();
  bindEvents();
}

function populateExistingApps(apps) {
  const sel = $('existingAppsSelect');
  sel.innerHTML =
    '<option value="">Saved Apps...</option>' +
    apps.map((a) => `<option value="${a.slug}">${a.name} (${a.slideCount} screens)</option>`).join('');
}

function populateSelects() {
  $('languageSelect').innerHTML = (state.presets.languages || [])
    .map((l) => `<option value="${l.code}">${l.name}</option>`)
    .join('');
  $('edLayout').innerHTML = state.presets.layouts.map((l) => `<option value="${l.id}">${l.name}</option>`).join('');
  $('edTheme').innerHTML = state.presets.themes.map((t) => `<option value="${t.id}">${t.name}</option>`).join('');
}

function renderAssetSelects() {
  $('edPhoneShot').innerHTML =
    '<option value="">— None —</option>' +
    state.assets.phone.map((p) => `<option value="${p}">${p.replace('assets/phone/', '')}</option>`).join('');

  $('edIpadShot').innerHTML =
    '<option value="">— None (skip iPad) —</option>' +
    state.assets.ipad.map((p) => `<option value="${p}">${p.replace('assets/ipad/', '')}</option>`).join('');
}

function renderStep2(previewBoardUrl) {
  const langUpper = (state.config.app.language || 'en').toUpperCase();
  $('reviewTitle').textContent = `${state.config.app.name} — Preview Board (${state.config.slides.length} Screens · ${langUpper})`;
  $('previewBoardImg').src = `${previewBoardUrl}?t=${Date.now()}`;

  renderAssetSelects();
  renderSlideSelector();
  renderSlideEditor();
  renderApproveTargets();
  renderExportLanguages();
  goStep(2);
}

function renderExportLanguages() {
  const container = $('exportLanguageCheckboxes');
  const currentLang = (state.config.app?.language || 'en').toLowerCase();
  const langs = state.presets.languages || [];
  container.innerHTML = langs
    .map((l) => {
      const checked = l.code === currentLang ? 'checked' : '';
      return `
        <label class="checkbox-row">
          <input type="checkbox" data-export-lang="${l.code}" ${checked} />
          <span>${l.name}</span>
        </label>`;
    })
    .join('');
}

function renderSlideSelector() {
  $('slideSelector').innerHTML = state.config.slides
    .map(
      (_, idx) =>
        `<button type="button" class="slide-chip ${idx === state.selectedSlide ? 'active' : ''}" data-idx="${idx}">#${String(idx + 1).padStart(2, '0')}</button>`
    )
    .join('');

  $('slideSelector').querySelectorAll('.slide-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedSlide = Number(btn.getAttribute('data-idx'));
      renderSlideSelector();
      renderSlideEditor();
    });
  });
}

function renderSlideEditor() {
  const s = state.config.slides[state.selectedSlide];
  if (!s) return;
  $('edEyebrow').value = s.eyebrow || '';
  $('edHeadline').value = s.headline || '';
  $('edSubtitle').value = s.subtitle || '';
  $('edBadges').value = Array.isArray(s.badges) ? s.badges.join(', ') : '';
  $('edLayout').value = s.layout || 'hero-center';
  $('edTheme').value = s.theme || 'logo-light';
  $('edPhoneShot').value = s.phoneScreenshot || '';
  $('edIpadShot').value = s.ipadScreenshot || '';
  $('edLaurel').value = s.laurelText || '';
  $('edCalloutTitle').value = s.calloutTitle || '';
  $('edCalloutSub').value = s.calloutSub || '';
  $('edConceptTitle').value = s.conceptTitle || '';
  $('edVisualMetaphor').value = s.visualMetaphor || '';
  $('lockPrompt').checked = Boolean(s.locks?.prompt);
  $('lockLayout').checked = Boolean(s.locks?.layout);
  $('edSlideFluxPrompt').value = s.fluxPrompt || '';
  $('edDesignPrompt').value = state.config.app?.designPrompt || '';
  $('edShowLogo').checked = Boolean(s.showLogo);
}

function renderApproveTargets() {
  const container = $('approveTargets');
  const targets = Object.values(state.presets.targets);
  container.innerHTML = targets
    .map((t) => {
      const checked = state.config.targets?.[t.id] ? 'checked' : '';
      return `
        <label class="checkbox-row">
          <input type="checkbox" data-target="${t.id}" ${checked} />
          <span>${t.label}</span>
        </label>`;
    })
    .join('');

  container.querySelectorAll('input[data-target]').forEach((el) => {
    el.addEventListener('change', (e) => {
      const id = e.target.getAttribute('data-target');
      state.config.targets[id] = e.target.checked;
    });
  });
}

function renderStep3(data) {
  state.finalFiles = data.generatedFiles || [];
  $('doneSummary').textContent = `Generated ${state.finalFiles.length} full high-resolution store screenshots.`;
  $('doneFolderPath').textContent = data.outputDir || `projects/${state.slug}/output`;

  const uniqueTargets = [...new Map(state.finalFiles.map((f) => [f.target, f.label])).entries()];
  const tabsHtml =
    `<button class="filter-tab active" data-filter="all">All (${state.finalFiles.length})</button>` +
    uniqueTargets
      .map(([id, label]) => {
        const cnt = state.finalFiles.filter((f) => f.target === id).length;
        return `<button class="filter-tab" data-filter="${id}">${label} (${cnt})</button>`;
      })
      .join('');

  $('storeFilterTabs').innerHTML = tabsHtml;
  $('storeFilterTabs').querySelectorAll('.filter-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('storeFilterTabs').querySelectorAll('.filter-tab').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.activeStoreFilter = btn.getAttribute('data-filter');
      renderFinalGallery();
    });
  });

  state.activeStoreFilter = 'all';
  renderFinalGallery();
  goStep(3);
}

function renderFinalGallery() {
  const list =
    state.activeStoreFilter === 'all'
      ? state.finalFiles
      : state.finalFiles.filter((f) => f.target === state.activeStoreFilter);

  const ts = Date.now();
  $('finalGallery').innerHTML = list
    .map(
      (f) => `
      <div class="gallery-item">
        <img src="${f.url}?t=${ts}" alt="${f.slideId}" data-caption="[${f.language || 'EN'}] ${f.fullLabel} — ${f.slideId}" />
        <div class="gallery-meta">
          <strong>${f.language ? `[${f.language}] ` : ''}${f.label}</strong>
          <span>${f.width}×${f.height}</span>
        </div>
      </div>`
    )
    .join('');

  $('finalGallery').querySelectorAll('img').forEach((img) => {
    img.addEventListener('click', () => openLightbox(img.src, img.getAttribute('data-caption')));
  });
}

function bindEvents() {
  $('appName').addEventListener('input', (e) => {
    $('folderPreview').textContent = `projects/${slugPreview(e.target.value)}/`;
  });

  $('languageSelect').addEventListener('change', (e) => {
    state.language = e.target.value;
  });

  // Logo preview + automatic color extraction
  $('logoInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const { brandColor, accentColor } = await extractColorsFromLogo(file);
    state.autoBrandColor = brandColor;
    state.autoAccentColor = accentColor;
    $('logoPreviewWrap').innerHTML = `
      <img src="${url}" alt="logo" />
      <div style="text-align:left;">
        <div style="font-weight:700;color:#0f172a;">${file.name}</div>
        <div style="display:flex;align-items:center;gap:6px;margin-top:4px;font-size:12px;color:#475569;">
          <span>Auto-detected palette:</span>
          <span style="width:14px;height:14px;border-radius:50%;background:${brandColor};display:inline-block;border:1px solid rgba(0,0,0,0.15);"></span>
          <span style="width:14px;height:14px;border-radius:50%;background:${accentColor};display:inline-block;border:1px solid rgba(0,0,0,0.15);"></span>
        </div>
      </div>`;
  });

  const renderOrderedThumbs = (listKey, stripId) => {
    const list = state[listKey];
    const strip = $(stripId);
    strip.innerHTML = list
      .map(
        (item, idx) => `
        <div class="thumb-card" draggable="true" data-idx="${idx}" title="${item.file.name}">
          <span class="thumb-badge">#${idx + 1}</span>
          <img src="${item.url}" alt="${item.file.name}" />
          <div class="thumb-controls">
            <button type="button" class="thumb-btn move-left" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''}>←</button>
            <button type="button" class="thumb-btn del" data-idx="${idx}">✕</button>
            <button type="button" class="thumb-btn move-right" data-idx="${idx}" ${idx === list.length - 1 ? 'disabled' : ''}>→</button>
          </div>
        </div>`
      )
      .join('');

    strip.querySelectorAll('.move-left').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.getAttribute('data-idx'));
        if (i > 0) {
          [list[i - 1], list[i]] = [list[i], list[i - 1]];
          renderOrderedThumbs(listKey, stripId);
        }
      });
    });

    strip.querySelectorAll('.move-right').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.getAttribute('data-idx'));
        if (i < list.length - 1) {
          [list[i + 1], list[i]] = [list[i], list[i + 1]];
          renderOrderedThumbs(listKey, stripId);
        }
      });
    });

    strip.querySelectorAll('.del').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.getAttribute('data-idx'));
        const [removed] = list.splice(i, 1);
        if (removed?.url) URL.revokeObjectURL(removed.url);
        renderOrderedThumbs(listKey, stripId);
      });
    });

    let dragIdx = null;
    strip.querySelectorAll('.thumb-card').forEach((card) => {
      card.addEventListener('dragstart', () => {
        dragIdx = Number(card.getAttribute('data-idx'));
        card.classList.add('dragging');
      });
      card.addEventListener('dragend', () => card.classList.remove('dragging'));
      card.addEventListener('dragover', (ev) => ev.preventDefault());
      card.addEventListener('drop', (ev) => {
        ev.preventDefault();
        const dropIdx = Number(card.getAttribute('data-idx'));
        if (dragIdx === null || dragIdx === dropIdx) return;
        const [moved] = list.splice(dragIdx, 1);
        list.splice(dropIdx, 0, moved);
        renderOrderedThumbs(listKey, stripId);
      });
    });
  };

  const bindThumbs = (inputId, listKey, stripId) => {
    $(inputId).addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      files.forEach((file) => {
        state[listKey].push({ file, url: URL.createObjectURL(file) });
      });
      e.target.value = '';
      renderOrderedThumbs(listKey, stripId);
    });
  };
  bindThumbs('phoneInput', 'phoneFiles', 'phoneThumbs');
  bindThumbs('ipadInput', 'ipadFiles', 'ipadThumbs');

  $('countPills').querySelectorAll('.pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('countPills').querySelectorAll('.pill-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.slideCount = Number(btn.getAttribute('data-count'));
    });
  });

  $('themeModePills').querySelectorAll('.style-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('themeModePills').querySelectorAll('.style-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.themeMode = btn.getAttribute('data-mode');
    });
  });

  $('existingAppsSelect').addEventListener('change', async (e) => {
    const slug = e.target.value;
    if (!slug) return;
    showLoading('Loading saved project...', 'Building single-image preview board.');
    try {
      const res = await fetch(`/api/apps/${slug}`);
      const data = await res.json();
      state.slug = data.slug;
      state.config = data.config;
      state.assets = data.assets;
      state.selectedSlide = 0;

      const boardRes = await fetch(`/api/wizard/${slug}/update-preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: state.config })
      });
      const boardData = await boardRes.json();
      renderStep2(boardData.previewBoard.url);
    } catch (err) {
      toast(err.message, true);
    } finally {
      hideLoading();
    }
  });

  $('wizardForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const appName = $('appName').value.trim();
    if (!appName) {
      toast('Lütfen uygulama adını girin.', true);
      $('appName').focus();
      return;
    }

    const logoFile = $('logoInput').files?.[0];
    if (!logoFile) {
      toast('Lütfen uygulamanızın logosunu seçin.', true);
      return;
    }

    if (!state.phoneFiles || state.phoneFiles.length === 0) {
      toast('Lütfen en az bir telefon ekran görüntüsü yükleyin.', true);
      return;
    }

    const hlText = $('highlightsInput').value.trim();
    if (!hlText) {
      toast('Lütfen en az bir pazarlama vurgusu / özellik (highlight) girin.', true);
      $('highlightsInput').focus();
      return;
    }

    const useAi = Boolean($('useAiToggle')?.checked);
    const form = new FormData();
    form.append('appName', appName);
    form.append('slideCount', String(state.slideCount));
    form.append('themeMode', state.themeMode);
    form.append('language', state.language);
    form.append('useAi', String(useAi));
    form.append('designPrompt', ($('designPromptInput')?.value || '').trim());
    form.append('brandColor', state.autoBrandColor);
    form.append('accentColor', state.autoAccentColor);
    form.append('highlights', hlText);
    form.append('logo', logoFile);

    state.phoneFiles.forEach((item) => form.append('phoneScreenshots', item.file));
    state.ipadFiles.forEach((item) => form.append('ipadScreenshots', item.file));

    showLoading(
      useAi ? 'Generating local AI scenes & preview board...' : 'Generating single-image preview...',
      useAi
        ? 'Running local FLUX.1-schnell on your machine (first run downloads open weights once, then ~1-2 min).'
        : `Creating projects/${slugPreview(appName)}/ and combining ${state.slideCount} screens.`
    );

    try {
      const res = await fetch('/api/wizard/start', { method: 'POST', body: form });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Could not generate preview');

      state.slug = data.slug;
      state.config = data.config;
      state.assets = data.assets;
      state.selectedSlide = 0;

      renderStep2(data.previewBoard.url);
      toast(`Created projects/${data.slug}/ & preview board!`);
    } catch (err) {
      toast(err.message, true);
    } finally {
      hideLoading();
    }
  });

  const bindEditor = (id, key, transform = (v) => v) => {
    const ev = $(id).tagName === 'SELECT' || $(id).type === 'checkbox' ? 'change' : 'input';
    $(id).addEventListener(ev, (e) => {
      const s = state.config?.slides?.[state.selectedSlide];
      if (!s) return;
      const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      s[key] = transform(val);
    });
  };
  bindEditor('edEyebrow', 'eyebrow');
  bindEditor('edHeadline', 'headline');
  bindEditor('edSubtitle', 'subtitle');
  bindEditor('edBadges', 'badges', (v) => v.split(',').map((x) => x.trim()).filter(Boolean));
  bindEditor('edLayout', 'layout');
  bindEditor('edTheme', 'theme');
  bindEditor('edPhoneShot', 'phoneScreenshot');
  bindEditor('edIpadShot', 'ipadScreenshot');
  bindEditor('edLaurel', 'laurelText');
  bindEditor('edCalloutTitle', 'calloutTitle');
  bindEditor('edCalloutSub', 'calloutSub');
  bindEditor('edConceptTitle', 'conceptTitle');
  bindEditor('edVisualMetaphor', 'visualMetaphor');
  bindEditor('edSlideFluxPrompt', 'fluxPrompt');
  bindEditor('edShowLogo', 'showLogo');

  $('lockPrompt').addEventListener('change', (e) => {
    const s = state.config?.slides?.[state.selectedSlide];
    if (s) {
      s.locks = s.locks || {};
      s.locks.prompt = e.target.checked;
    }
  });

  $('lockLayout').addEventListener('change', (e) => {
    const s = state.config?.slides?.[state.selectedSlide];
    if (s) {
      s.locks = s.locks || {};
      s.locks.layout = e.target.checked;
    }
  });

  $('edDesignPrompt').addEventListener('input', (e) => {
    if (state.config?.app) {
      state.config.app.designPrompt = e.target.value;
    }
  });

  $('btnRegenAiSlide').addEventListener('click', async () => {
    showLoading(
      `Regenerating AI scene for screen #${state.selectedSlide + 1}...`,
      'Running local FLUX.1-schnell on your machine.'
    );
    try {
      const res = await fetch(`/api/wizard/${state.slug}/regenerate-ai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: state.config, slideIndices: [state.selectedSlide] })
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      state.config = data.config;
      $('previewBoardImg').src = `${data.previewBoard.url}?t=${Date.now()}`;
      toast(`New AI background generated for screen #${state.selectedSlide + 1}!`);
    } catch (err) {
      toast(err.message, true);
    } finally {
      hideLoading();
    }
  });

  $('btnMoveSlideLeft').addEventListener('click', () => {
    const slides = state.config?.slides;
    const i = state.selectedSlide;
    if (!slides || i <= 0) return;
    [slides[i - 1], slides[i]] = [slides[i], slides[i - 1]];
    state.selectedSlide = i - 1;
    renderSlideSelector();
    renderSlideEditor();
    toast('Screen moved left — click Update Preview Image to refresh.');
  });

  $('btnMoveSlideRight').addEventListener('click', () => {
    const slides = state.config?.slides;
    const i = state.selectedSlide;
    if (!slides || i >= slides.length - 1) return;
    [slides[i + 1], slides[i]] = [slides[i], slides[i + 1]];
    state.selectedSlide = i + 1;
    renderSlideSelector();
    renderSlideEditor();
    toast('Screen moved right — click Update Preview Image to refresh.');
  });

  $('btnRemixInstant').addEventListener('click', async () => {
    showLoading('Rolling a brand-new creative direction...', 'Designing fresh typography, layouts, and accents matched to your logo.');
    try {
      const res = await fetch(`/api/wizard/${state.slug}/remix-direction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: state.config, regenerateAi: false })
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      state.config = data.config;
      renderStep2(data.previewBoard.url);
      toast(`New creative style: ${data.direction}!`);
    } catch (err) {
      toast(err.message, true);
    } finally {
      hideLoading();
    }
  });

  $('btnRemixWithAi').addEventListener('click', async () => {
    showLoading('Generating a completely new creative concept + AI scene...', 'Running local FLUX.1-schnell with a fresh art direction (~1-2 min).');
    try {
      const res = await fetch(`/api/wizard/${state.slug}/remix-direction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: state.config, regenerateAi: true })
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      state.config = data.config;
      renderStep2(data.previewBoard.url);
      toast(`New creative concept + AI art: ${data.direction}!`);
    } catch (err) {
      toast(err.message, true);
    } finally {
      hideLoading();
    }
  });

  $('btnRefreshBoard').addEventListener('click', async () => {
    if (!state.config?.slides || state.config.slides.length === 0) return;

    for (let i = 0; i < state.config.slides.length; i++) {
      const s = state.config.slides[i];
      if (!s.headline || !s.headline.trim()) {
        toast(`Slayt #${i + 1} için başlık (headline) boş bırakılamaz.`, true);
        state.selectedSlide = i;
        renderSlideSelector();
        renderSlideEditor();
        $('edHeadline').focus();
        return;
      }
      if (!s.phoneScreenshot || !s.phoneScreenshot.trim()) {
        toast(`Slayt #${i + 1} için telefon ekran görüntüsü seçilmelidir.`, true);
        state.selectedSlide = i;
        renderSlideSelector();
        renderSlideEditor();
        return;
      }
    }

    showLoading('Updating preview board...', 'Applying your changes to the composite preview.');
    try {
      const res = await fetch(`/api/wizard/${state.slug}/update-preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: state.config })
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      $('previewBoardImg').src = `${data.previewBoard.url}?t=${Date.now()}`;
      toast('Preview image updated!');
    } catch (err) {
      toast(err.message, true);
    } finally {
      hideLoading();
    }
  });

  $('previewBoardImg').addEventListener('click', () => {
    openLightbox($('previewBoardImg').src, `${state.config?.app?.name || ''} — All Screens Preview`);
  });

  const getSelectedExportLangs = () => {
    const selectedLangs = Array.from(document.querySelectorAll('input[data-export-lang]:checked')).map((el) =>
      el.getAttribute('data-export-lang')
    );
    return selectedLangs.length > 0 ? selectedLangs : [state.config.app?.language || 'en'];
  };

  const executeExport = async (langs) => {
    showLoading(
      `Exporting high-res screenshots in ${langs.length} language(s)...`,
      langs.length > 1
        ? `Translating locally offline (${langs.map((l) => l.toUpperCase()).join(', ')}) and rendering full-resolution PNGs.`
        : 'Rendering full-resolution PNGs for App Store (iPhone & iPad) and Google Play.'
    );
    try {
      const res = await fetch(`/api/wizard/${state.slug}/approve-all`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: state.config, exportLanguages: langs })
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      renderStep3(data);
      toast(`Exported ${data.generatedFiles.length} high-res screenshots across ${langs.length} language(s)!`);
    } catch (err) {
      toast(err.message, true);
    } finally {
      hideLoading();
    }
  };

  const checkCopyOverflow = async (langs, { silentIfClean = false } = {}) => {
    showLoading(
      'Checking copy overflow across languages...',
      `Verifying safe zones and phone frame margins for ${langs.map((l) => l.toUpperCase()).join(', ')}.`
    );
    try {
      const res = await fetch(`/api/wizard/${state.slug}/check-overflow`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: state.config, exportLanguages: langs })
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Overflow check failed');

      const statusEl = $('overflowQuickStatus');
      if (data.hasOverflow) {
        if (statusEl) {
          statusEl.className = '';
          statusEl.style.background = '#fef2f2';
          statusEl.style.color = '#991b1b';
          statusEl.style.border = '1px solid #fecaca';
          statusEl.innerHTML = `⚠️ <strong>${data.overflowCount} caption overflow issue(s) detected</strong> across selected languages. Localized copy wraps over phone frame!`;
        }
        openOverflowModal(data, langs);
        return false;
      } else {
        if (statusEl) {
          statusEl.className = '';
          statusEl.style.background = '#ecfdf5';
          statusEl.style.color = '#065f46';
          statusEl.style.border = '1px solid #a7f3d0';
          statusEl.innerHTML = `✓ <strong>All captions fit within safe zones</strong> across ${langs.length} language(s). Ready for export!`;
        }
        if (!silentIfClean) {
          toast(`✓ All captions fit within safe margins across ${langs.length} language(s)!`);
        }
        return true;
      }
    } catch (err) {
      toast(`Could not check overflow: ${err.message}`, true);
      return true;
    } finally {
      hideLoading();
    }
  };

  const openOverflowModal = (data, langs) => {
    state.lastOverflowData = data;
    state.lastExportLangs = langs;

    const container = $('overflowItemsContainer');
    $('overflowModalTitle').textContent = `${data.overflowCount} Localized Caption(s) Wrap Over Phone Frame`;
    $('overflowModalSub').textContent =
      'The following caption(s) wrap over the device frame or exceed the safe copy zone. Shorten the copy below to ensure agency-grade, pixel-perfect exports, or click "Export Anyway".';

    container.innerHTML = data.issues
      .map(
        (item, i) => `
        <div class="overflow-card" data-issue-index="${i}">
          <div class="overflow-thumb-wrap">
            <img src="${item.previewUrl}?t=${Date.now()}" alt="Screen #${item.slideNumber} [${item.locale}]" data-preview="${item.previewUrl}" title="Click to view full image" />
            <div class="overflow-thumb-hint">🔍 Click to zoom</div>
          </div>
          <div class="overflow-editor-side">
            <div class="overflow-badge-row">
              <span class="overflow-tag-slide">Screen #${item.slideNumber}</span>
              <span class="overflow-tag-locale">${item.localeName} (${item.locale.toUpperCase()})</span>
              <span class="overflow-tag-overlap">⚠️ ${item.overlapPx}px frame overlap</span>
            </div>
            <div style="font-size:12.5px;color:#991b1b;font-weight:700;">${item.description}</div>

            <div class="overflow-field">
              <label>
                <span>Headline in ${item.localeName}</span>
                <span style="font-size:11px;color:#64748b;">(Shorten to fit above phone frame)</span>
              </label>
              <textarea class="of-headline" data-slide="${item.slideIndex}" data-locale="${item.locale}" rows="2">${item.headline || ''}</textarea>
            </div>

            <div class="overflow-field">
              <label>
                <span>Subtitle in ${item.localeName}</span>
                <span style="font-size:11px;color:#64748b;">(Optional)</span>
              </label>
              <textarea class="of-subtitle" data-slide="${item.slideIndex}" data-locale="${item.locale}" rows="2">${item.subtitle || ''}</textarea>
            </div>

            <div class="overflow-card-actions">
              <button type="button" class="btn btn-secondary btn-sm btn-jump-editor" data-slide="${item.slideIndex}">
                ✏️ Jump to Screen #${item.slideNumber} in Studio
              </button>
            </div>
          </div>
        </div>`
      )
      .join('');

    container.querySelectorAll('.overflow-thumb-wrap img').forEach((img) => {
      img.addEventListener('click', () => {
        openLightbox(img.getAttribute('data-preview'), img.alt);
      });
    });

    container.querySelectorAll('.btn-jump-editor').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-slide'));
        $('overflowModal').classList.add('hidden');
        state.selectedSlide = idx;
        renderSlideSelector();
        renderSlideEditor();
        toast(`Switched to Screen #${idx + 1} editor.`);
      });
    });

    $('overflowModal').classList.remove('hidden');
  };

  $('btnCheckOverflow').addEventListener('click', async () => {
    const langs = getSelectedExportLangs();
    await checkCopyOverflow(langs, { silentIfClean: false });
  });

  $('btnApproveAll').addEventListener('click', async () => {
    const langs = getSelectedExportLangs();
    const isClean = await checkCopyOverflow(langs, { silentIfClean: true });
    if (isClean) {
      await executeExport(langs);
    }
  });

  $('btnOverflowSaveAndRecheck').addEventListener('click', async () => {
    document.querySelectorAll('#overflowItemsContainer .overflow-card').forEach((card) => {
      const hEl = card.querySelector('.of-headline');
      const sEl = card.querySelector('.of-subtitle');
      if (!hEl) return;
      const slideIdx = Number(hEl.getAttribute('data-slide'));
      const locale = hEl.getAttribute('data-locale');
      const newHeadline = hEl.value.trim();
      const newSubtitle = sEl ? sEl.value.trim() : '';

      const slide = state.config.slides[slideIdx];
      if (slide) {
        slide.localeOverrides = slide.localeOverrides || {};
        slide.localeOverrides[locale] = {
          headline: newHeadline,
          subtitle: newSubtitle
        };
        const sourceLang = (state.config.app?.language || 'en').toLowerCase();
        if (locale.toLowerCase() === sourceLang) {
          slide.headline = newHeadline;
          slide.subtitle = newSubtitle;
        }
      }
    });

    $('overflowModal').classList.add('hidden');
    try {
      await fetch(`/api/wizard/${state.slug}/update-preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: state.config })
      });
    } catch {
      // ignore
    }

    const langs = state.lastExportLangs || getSelectedExportLangs();
    const isClean = await checkCopyOverflow(langs, { silentIfClean: false });
    if (isClean) {
      toast('🎉 All captions now fit within safe margins! Ready to export.');
    }
  });

  $('btnOverflowForceExport').addEventListener('click', () => {
    $('overflowModal').classList.add('hidden');
    const langs = state.lastExportLangs || getSelectedExportLangs();
    executeExport(langs);
  });

  $('btnOverflowClose').addEventListener('click', () => $('overflowModal').classList.add('hidden'));
  $('btnOverflowCancel').addEventListener('click', () => $('overflowModal').classList.add('hidden'));
  $('overflowModal').addEventListener('click', (e) => {
    if (e.target === $('overflowModal')) $('overflowModal').classList.add('hidden');
  });

  $('btnOpenOutputFolder').addEventListener('click', async () => {
    try {
      const res = await fetch(`/api/wizard/${state.slug}/open-output`, { method: 'POST' });
      const data = await res.json();
      if (data.ok) toast('Opened output folder!');
      else toast(data.error || 'Could not open folder', true);
    } catch (err) {
      toast(err.message, true);
    }
  });

  $('btnBackToStep1').addEventListener('click', () => goStep(1));
  $('btnBackToStep2').addEventListener('click', () => goStep(2));
  $('btnStartNew').addEventListener('click', () => goStep(1));
  $('lightboxClose').addEventListener('click', () => $('lightbox').classList.add('hidden'));
  $('lightbox').addEventListener('click', (e) => {
    if (e.target === $('lightbox')) $('lightbox').classList.add('hidden');
  });
}

init();
