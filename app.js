(function () {
  'use strict';

  const STORAGE_KEYS = {
    draft: 'metrage_calc_draft_v1',
    history: 'metrage_calc_history_v1',
  };

  const MAX_HISTORY_ITEMS = 20;
  const ADHESIVE_BAG_KG = 25;
  const GROUT_PACK_KG = 2;

  const $ = (id) => document.getElementById(id);

  // Elements: Navigation
  const tabTilesBtn = $('tab-tiles-btn');
  const tabStairsBtn = $('tab-stairs-btn');
  const panelTiles = $('panel-tiles');
  const panelStairs = $('panel-stairs');
  const printSubtitle = $('print-subtitle');
  const printDate = $('print-date');

  // Elements: Tiles inputs
  const tileLabel = $('tile-label');
  const tileLength = $('tile-length');
  const tileWidth = $('tile-width');
  const cartonPreset = $('carton-preset');
  const customCartonWrap = $('custom-carton-wrap');
  const cartonCustom = $('carton-custom');
  const wasteRange = $('waste-range');
  const wastePercent = $('waste-percent');
  const wasteBadge = $('waste-badge');
  const adhesiveRate = $('adhesive-rate');
  const customAdhesiveWrap = $('custom-adhesive-wrap');
  const adhesiveCustom = $('adhesive-custom');
  const groutRate = $('grout-rate');
  const customGroutWrap = $('custom-grout-wrap');
  const groutCustom = $('grout-custom');
  const resetTilesBtn = $('reset-tiles-btn');

  // Elements: Tiles results
  const resRoomLabel = $('res-room-label');
  const resCartons = $('res-cartons');
  const resActualCoverage = $('res-actual-coverage');
  const resGrossArea = $('res-gross-area');
  const resWasteNote = $('res-waste-note');
  const resNetArea = $('res-net-area');
  const resCartonSize = $('res-carton-size');
  const resExtraBuffer = $('res-extra-buffer');
  const resAdhesiveBags = $('res-adhesive-bags');
  const resAdhesiveKg = $('res-adhesive-kg');
  const resGroutKg = $('res-grout-kg');
  const resGroutPack = $('res-grout-pack');
  const resBasisNote = $('res-basis-note');

  // Elements: Tiles actions
  const copyTilesBtn = $('copy-tiles-btn');
  const printTilesBtn = $('print-tiles-btn');
  const saveTilesBtn = $('save-tiles-btn');

  // Elements: Stairs inputs
  const stairLabel = $('stair-label');
  const stairHeight = $('stair-height');
  const stairSteps = $('stair-steps');
  const stairTread = $('stair-tread');
  const resetStairsBtn = $('reset-stairs-btn');
  const stairSuggestionBox = $('stair-suggestion-box');
  const stairSuggestionText = $('stair-suggestion-text');
  const applyIdealStepsBtn = $('apply-ideal-steps-btn');
  const stairSvg = $('stair-svg');
  const diagramCaption = $('diagram-caption');

  // Elements: Stairs results
  const resStairRoom = $('res-stair-room');
  const resRiserCm = $('res-riser-cm');
  const resComfortBadge = $('res-comfort-badge');
  const resStairRun = $('res-stair-run');
  const resStairAngle = $('res-stair-angle');
  const resStairTotalHeight = $('res-stair-total-height');
  const resStairCount = $('res-stair-count');
  const resStairTreadDisplay = $('res-stair-tread-display');
  const resBlondel = $('res-blondel');
  const riserStatBox = resRiserCm.closest('.hero-stat-primary');

  // Elements: Stairs actions
  const copyStairsBtn = $('copy-stairs-btn');
  const printStairsBtn = $('print-stairs-btn');
  const saveStairsBtn = $('save-stairs-btn');

  // Elements: History & Toast
  const historyList = $('history-list');
  const historyCount = $('history-count');
  const clearHistoryBtn = $('clear-history-btn');
  const toastEl = $('toast');

  let activeTab = 'tiles';
  let suggestedSteps = null;
  let toastTimer = null;
  let lastTileCalc = null;
  let lastStairCalc = null;

  // --- Safe LocalStorage helpers ---
  function readStorage(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota / privacy mode errors silently
    }
  }

  // --- Formatting helpers ---
  function parseNum(val, fallback = 0) {
    if (val === '' || val === null || val === undefined) return fallback;
    const normalized = String(val).replace(',', '.').trim();
    const num = Number(normalized);
    return Number.isFinite(num) ? num : fallback;
  }

  function fmt(num, decimals = 2) {
    return Number(num || 0).toFixed(decimals);
  }

  function formatBagsLabel(count) {
    if (count === 0) return '0 خناشي';
    if (count === 1) return 'خنشة وحدة';
    if (count >= 2 && count <= 10) return `${count} خناشي`;
    return `${count} خنشة`;
  }

  function formatPacksLabel(count) {
    if (count === 0) return '0 كيس (2 كلغ)';
    if (count === 1) return 'كيس واحد (2 كلغ)';
    if (count >= 2 && count <= 10) return `${count} أكياس (2 كلغ)`;
    return `${count} كيس (2 كلغ)`;
  }

  function formatCartonsLabel(count) {
    if (count === 1) return 'كارطونة وحدة';
    if (count >= 2 && count <= 10) return `${count} كارطونات`;
    return `${count} كارطونة`;
  }

  function getSelectedBasis() {
    const checked = document.querySelector('input[name="material-basis"]:checked');
    return checked ? checked.value : 'net';
  }

  function setSelectedBasis(value) {
    const target = document.querySelector(`input[name="material-basis"][value="${value}"]`);
    if (target) target.checked = true;
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2600);
  }

  function getTimestampLabel() {
    const now = new Date();
    try {
      return now.toLocaleString('ar-MA', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return now.toLocaleString();
    }
  }

  function updatePrintDate() {
    const now = new Date();
    try {
      printDate.textContent = now.toLocaleDateString('ar-MA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      printDate.textContent = now.toISOString().slice(0, 10);
    }
  }

  // --- Tabs ---
  function switchTab(tab) {
    activeTab = tab === 'stairs' ? 'stairs' : 'tiles';
    const isTiles = activeTab === 'tiles';

    tabTilesBtn.classList.toggle('is-active', isTiles);
    tabTilesBtn.setAttribute('aria-selected', String(isTiles));
    panelTiles.hidden = !isTiles;

    tabStairsBtn.classList.toggle('is-active', !isTiles);
    tabStairsBtn.setAttribute('aria-selected', String(!isTiles));
    panelStairs.hidden = isTiles;

    printSubtitle.textContent = isTiles
      ? 'ملخص حساب الزليج والكول والجوان'
      : 'ملخص حساب الدروج';

    saveDraft();
  }

  // --- Tiles & Materials Calculation ---
  function getEffectiveCartonSize() {
    if (cartonPreset.value === 'custom') {
      const customVal = parseNum(cartonCustom.value, 0);
      return customVal > 0 ? customVal : 0;
    }
    return parseNum(cartonPreset.value, 1.44);
  }

  function getEffectiveAdhesiveRate() {
    if (adhesiveRate.value === 'custom') {
      return Math.max(0, parseNum(adhesiveCustom.value, 5));
    }
    return parseNum(adhesiveRate.value, 5);
  }

  function getEffectiveGroutRate() {
    if (groutRate.value === 'custom') {
      return Math.max(0, parseNum(groutCustom.value, 0.3));
    }
    return parseNum(groutRate.value, 0.3);
  }

  function syncWasteChipHighlight(val) {
    document.querySelectorAll('[data-waste]').forEach((btn) => {
      btn.classList.toggle('is-selected', Number(btn.dataset.waste) === Number(val));
    });
  }

  function updateTilesCalculation() {
    const length = Math.max(0, parseNum(tileLength.value, 0));
    const width = Math.max(0, parseNum(tileWidth.value, 0));
    const waste = Math.min(50, Math.max(0, parseNum(wastePercent.value, 10)));
    const cartonSize = getEffectiveCartonSize();
    const adRate = getEffectiveAdhesiveRate();
    const grRate = getEffectiveGroutRate();
    const basis = getSelectedBasis();
    const label = tileLabel.value.trim();

    wasteBadge.textContent = `${fmt(waste, waste % 1 === 0 ? 0 : 1)}%`;
    syncWasteChipHighlight(waste);

    const netArea = length * width;
    const wasteArea = netArea * (waste / 100);
    const grossArea = netArea + wasteArea;
    const cartons = netArea > 0 && cartonSize > 0 ? Math.ceil(grossArea / cartonSize) : 0;
    const actualCoverage = cartons * cartonSize;
    const extraBuffer = Math.max(0, actualCoverage - grossArea);

    const materialArea = basis === 'gross' ? grossArea : netArea;
    const adhesiveKg = materialArea * adRate;
    const adhesiveBags = adhesiveKg > 0 ? Math.ceil(adhesiveKg / ADHESIVE_BAG_KG) : 0;
    const groutKg = materialArea * grRate;
    const groutPacks = groutKg > 0 ? Math.ceil(groutKg / GROUT_PACK_KG) : 0;

    resRoomLabel.textContent = label || 'مساحة جديدة';
    resCartons.textContent = String(cartons);
    resActualCoverage.textContent =
      cartons > 0 ? `${fmt(actualCoverage)} م² فعلياً` : 'دخل الطول والعرض';
    resGrossArea.textContent = fmt(grossArea);
    resWasteNote.textContent = `منها ${fmt(wasteArea)} م² ضياع (${fmt(waste, waste % 1 === 0 ? 0 : 1)}%)`;
    resNetArea.textContent = `${fmt(netArea)} م²`;
    resCartonSize.textContent = cartonSize > 0 ? `${fmt(cartonSize)} م²` : 'أدخل قياس صحيح';
    resExtraBuffer.textContent = `${fmt(extraBuffer)} م²`;

    resAdhesiveBags.textContent = formatBagsLabel(adhesiveBags);
    resAdhesiveKg.textContent = `${fmt(adhesiveKg, 1)} كلغ (${adRate} كلغ/م²)`;
    resGroutKg.textContent = `${fmt(groutKg, 1)} كلغ`;
    resGroutPack.textContent = formatPacksLabel(groutPacks);
    resBasisNote.textContent =
      basis === 'gross'
        ? 'التقدير محسوب على المساحة الإجمالية بالضياع وقد يختلف حسب استواء الأرضية ونوع المشطة.'
        : 'التقدير محسوب على المساحة الصافية وقد يختلف حسب استواء الأرضية ونوع المشطة.';

    lastTileCalc = {
      type: 'tiles',
      label,
      length,
      width,
      waste,
      cartonPresetVal: cartonPreset.value,
      cartonCustomVal: cartonCustom.value,
      cartonSize,
      netArea,
      wasteArea,
      grossArea,
      cartons,
      actualCoverage,
      extraBuffer,
      adhesiveRateVal: adhesiveRate.value,
      adhesiveCustomVal: adhesiveCustom.value,
      adRate,
      adhesiveKg,
      adhesiveBags,
      groutRateVal: groutRate.value,
      groutCustomVal: groutCustom.value,
      grRate,
      groutKg,
      groutPacks,
      basis,
    };

    saveDraft();
  }

  // --- Stairs Calculation & SVG ---
  function renderStairSvg(steps, riserCm, treadCm) {
    const svgNS = 'http://www.w3.org/2000/svg';
    while (stairSvg.firstChild) {
      stairSvg.removeChild(stairSvg.firstChild);
    }

    const addEl = (tag, attrs) => {
      const el = document.createElementNS(svgNS, tag);
      Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
      stairSvg.appendChild(el);
      return el;
    };

    if (!steps || !riserCm || riserCm <= 0) {
      addEl('text', {
        x: 210,
        y: 110,
        'text-anchor': 'middle',
        fill: '#78848a',
        'font-size': 14,
        'font-family': 'IBM Plex Sans Arabic, sans-serif',
      }).textContent = 'دخل العلو الكلي وعدد الدرجات باش يبان الرسم';
      return;
    }

    const visualSteps = Math.min(steps, 14);
    const padLeft = 36;
    const padRight = 78;
    const padTop = 26;
    const padBottom = 38;
    const usableW = 420 - padLeft - padRight;
    const usableH = 210 - padTop - padBottom;

    const totalTreadRatio = treadCm * visualSteps;
    const totalRiserRatio = riserCm * visualSteps;
    const scale = Math.min(usableW / totalTreadRatio, usableH / totalRiserRatio);

    const stepW = treadCm * scale;
    const stepH = riserCm * scale;
    const totalDrawW = stepW * visualSteps;
    const totalDrawH = stepH * visualSteps;
    const startX = padLeft + (usableW - totalDrawW) / 2;
    const startY = 210 - padBottom;

    // Build filled profile path
    let d = `M ${startX} ${startY}`;
    let cx = startX;
    let cy = startY;
    for (let i = 0; i < visualSteps; i++) {
      cy -= stepH;
      d += ` L ${cx.toFixed(1)} ${cy.toFixed(1)}`;
      cx += stepW;
      d += ` L ${cx.toFixed(1)} ${cy.toFixed(1)}`;
    }
    d += ` L ${cx.toFixed(1)} ${startY} Z`;

    addEl('path', {
      d,
      fill: '#e6f2f1',
      stroke: '#0f5c58',
      'stroke-width': 2.2,
      'stroke-linejoin': 'round',
    });

    // Floor baseline
    addEl('line', {
      x1: startX - 18,
      y1: startY,
      x2: cx + 18,
      y2: startY,
      stroke: '#cfc7b8',
      'stroke-width': 2,
    });

    // Height dimension line
    const dimX = cx + 14;
    addEl('line', {
      x1: dimX,
      y1: startY,
      x2: dimX,
      y2: startY - totalDrawH,
      stroke: '#c4623d',
      'stroke-width': 1.5,
      'stroke-dasharray': '4 3',
    });
    // Small end ticks on dimension line
    addEl('line', {
      x1: dimX - 4,
      y1: startY,
      x2: dimX + 4,
      y2: startY,
      stroke: '#c4623d',
      'stroke-width': 1.5,
    });
    addEl('line', {
      x1: dimX - 4,
      y1: startY - totalDrawH,
      x2: dimX + 4,
      y2: startY - totalDrawH,
      stroke: '#c4623d',
      'stroke-width': 1.5,
    });

    const hText = addEl('text', {
      x: dimX + 8,
      y: startY - totalDrawH / 2 + 4,
      fill: '#c4623d',
      'font-size': 11.5,
      'font-weight': 700,
      direction: 'ltr',
      'text-anchor': 'start',
      'font-family': 'IBM Plex Sans Arabic, sans-serif',
    });
    hText.textContent = `${fmt(totalDrawH > 0 ? (riserCm * steps) / 100 : 0, 2)} m`;

    // Bottom label
    const note = addEl('text', {
      x: startX + totalDrawW / 2,
      y: startY + 22,
      fill: '#5a676d',
      'font-size': 11.5,
      'font-weight': 600,
      'text-anchor': 'middle',
      'font-family': 'IBM Plex Sans Arabic, sans-serif',
    });
    note.textContent =
      steps > 14
        ? `مقطع توضيحي (${visualSteps} من أصل ${steps} درجة) • علو الدرجة: ${fmt(riserCm, 1)} سم`
        : `${steps} درجة • القائمة ${fmt(riserCm, 1)} سم × النائمة ${fmt(treadCm, 1)} سم`;
  }

  function updateStairsCalculation() {
    const heightM = Math.max(0, parseNum(stairHeight.value, 0));
    const steps = Math.max(0, Math.round(parseNum(stairSteps.value, 0)));
    const treadCm = Math.max(10, parseNum(stairTread.value, 28));
    const label = stairLabel.value.trim();

    const heightCm = heightM * 100;
    const valid = heightM > 0 && steps > 0;
    const riserCm = valid ? heightCm / steps : 0;
    const totalRunM = valid ? (steps * treadCm) / 100 : 0;
    const angleDeg = valid && treadCm > 0 ? (Math.atan(riserCm / treadCm) * 180) / Math.PI : 0;
    const blondel = valid ? 2 * riserCm + treadCm : 0;

    resStairRoom.textContent = label || 'دروج';
    resRiserCm.textContent = valid ? fmt(riserCm, 1) : '0.0';
    resStairRun.textContent = valid ? fmt(totalRunM, 2) : '0.00';
    resStairAngle.textContent = valid ? `الميل تقريباً: ${fmt(angleDeg, 0)}°` : 'الزاوية: —';
    resStairTotalHeight.textContent = `${fmt(heightM, 2)} م (${fmt(heightCm, 0)} سم)`;
    resStairCount.textContent = `${steps} درجة`;
    resStairTreadDisplay.textContent = `${fmt(treadCm, treadCm % 1 === 0 ? 0 : 1)} سم`;
    resBlondel.textContent = valid ? `${fmt(blondel, 1)} سم` : '—';

    riserStatBox.classList.remove('status-good', 'status-warn', 'status-bad');
    suggestedSteps = null;
    stairSuggestionBox.classList.add('is-hidden');

    if (!valid) {
      resComfortBadge.textContent = 'دخل العلو وعدد الدرجات';
      diagramCaption.textContent = 'كيتبدّل تلقائياً مع الأرقام';
    } else if (riserCm >= 16 && riserCm <= 18.5) {
      riserStatBox.classList.add('status-good');
      resComfortBadge.textContent = 'قياس مريح وممتاز للديور';
      diagramCaption.textContent = 'مريح فالتطليع';
    } else if ((riserCm > 18.5 && riserCm <= 20) || (riserCm >= 14 && riserCm < 16)) {
      riserStatBox.classList.add('status-warn');
      resComfortBadge.textContent = riserCm > 18.5 ? 'مقبول ولكن عالي شوية' : 'مقبول ولكن واطي شوية';
      suggestedSteps = Math.max(1, Math.round(heightCm / 17.5));
      if (suggestedSteps !== steps) {
        const idealRiser = heightCm / suggestedSteps;
        stairSuggestionText.textContent = `لأحسن راحة، كنقترحو ${suggestedSteps} درجة (علو الدرجة ${fmt(idealRiser, 1)} سم).`;
        stairSuggestionBox.classList.remove('is-hidden');
      }
      diagramCaption.textContent = 'يمكن تحسين الراحة';
    } else {
      riserStatBox.classList.add('status-bad');
      resComfortBadge.textContent = riserCm > 20 ? 'عالي وصعيب فالتطليع' : 'واطي بزاف ومطوّل';
      suggestedSteps = Math.max(1, Math.round(heightCm / 17.5));
      if (suggestedSteps !== steps) {
        const idealRiser = heightCm / suggestedSteps;
        stairSuggestionText.textContent = `العدد المثالي لهاد العلو هو ${suggestedSteps} درجة (علو الدرجة ${fmt(idealRiser, 1)} سم).`;
        stairSuggestionBox.classList.remove('is-hidden');
      }
      diagramCaption.textContent = 'كنصحو تعدّل عدد الدرجات';
    }

    renderStairSvg(valid ? steps : 0, riserCm, treadCm);

    lastStairCalc = {
      type: 'stairs',
      label,
      heightM,
      heightCm,
      steps,
      treadCm,
      riserCm,
      totalRunM,
      angleDeg,
      blondel,
    };

    saveDraft();
  }

  // --- Clipboard helper (safe, zero console errors) ---
  async function copyTextSafely(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fallback below
      }
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      textarea.setSelectionRange(0, textarea.value.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }

  function buildTilesWhatsAppMessage(c) {
    const title = c.label ? ` (${c.label})` : '';
    const basisTxt = c.basis === 'gross' ? 'المساحة بالضياع' : 'المساحة الصافية';
    return [
      `*حاسبة المترّاج والسلعة${title}*`,
      `━━━━━━━━━━━━━━`,
      `📏 *القياسات:* ${fmt(c.length)} م × ${fmt(c.width)} م`,
      `📐 *المساحة الصافية:* ${fmt(c.netArea)} م²`,
      `✂️ *نسبة الضياع (${fmt(c.waste, c.waste % 1 === 0 ? 0 : 1)}%):* +${fmt(c.wasteArea)} م²`,
      `📊 *المساحة الإجمالية بالضياع:* ${fmt(c.grossArea)} م²`,
      `📦 *قياس الكارطونة:* ${fmt(c.cartonSize)} م²`,
      `✅ *عدد الكارطونات المطلوب:* *${c.cartons} كارطونة* (${fmt(c.actualCoverage)} م² فعلياً)`,
      ``,
      `*تقدير الكول والجوان (${basisTxt}):*`,
      `• *الكول:* ${formatBagsLabel(c.adhesiveBags)} (25 كلغ) ≈ ${fmt(c.adhesiveKg, 1)} كلغ`,
      `• *الجوان:* ${fmt(c.groutKg, 1)} كلغ (تقريباً ${formatPacksLabel(c.groutPacks)})`,
      `━━━━━━━━━━━━━━`,
      `_تقدير أولي قابل للتعديل حسب طبيعة الخدمة._`,
    ].join('\n');
  }

  function buildStairsWhatsAppMessage(c) {
    const title = c.label ? ` (${c.label})` : '';
    return [
      `*حاسبة المترّاج والسلعة — الدروج${title}*`,
      `━━━━━━━━━━━━━━`,
      `📐 *العلو الكلي:* ${fmt(c.heightM)} م (${fmt(c.heightCm, 0)} سم)`,
      `🔢 *عدد الدرجات:* ${c.steps} درجة`,
      `✅ *علو الدرجة الواحدة (القائمة):* *${fmt(c.riserCm, 1)} سم*`,
      `👟 *عرض النائمة (الدعسة):* ${fmt(c.treadCm, c.treadCm % 1 === 0 ? 0 : 1)} سم`,
      `📏 *الطول الأفقي التقريبي:* ${fmt(c.totalRunM)} م`,
      `━━━━━━━━━━━━━━`,
      `_${resComfortBadge.textContent}_`,
    ].join('\n');
  }

  // --- Draft & History persistence ---
  function saveDraft() {
    const draft = {
      activeTab,
      tileLabel: tileLabel.value,
      tileLength: tileLength.value,
      tileWidth: tileWidth.value,
      cartonPreset: cartonPreset.value,
      cartonCustom: cartonCustom.value,
      wastePercent: wastePercent.value,
      adhesiveRate: adhesiveRate.value,
      adhesiveCustom: adhesiveCustom.value,
      groutRate: groutRate.value,
      groutCustom: groutCustom.value,
      materialBasis: getSelectedBasis(),
      stairLabel: stairLabel.value,
      stairHeight: stairHeight.value,
      stairSteps: stairSteps.value,
      stairTread: stairTread.value,
    };
    writeStorage(STORAGE_KEYS.draft, draft);
  }

  function loadDraft() {
    const draft = readStorage(STORAGE_KEYS.draft, null);
    if (!draft) return;

    tileLabel.value = draft.tileLabel || '';
    tileLength.value = draft.tileLength || '';
    tileWidth.value = draft.tileWidth || '';
    if (draft.cartonPreset) cartonPreset.value = draft.cartonPreset;
    cartonCustom.value = draft.cartonCustom || '';
    customCartonWrap.classList.toggle('is-hidden', cartonPreset.value !== 'custom');

    const w = draft.wastePercent !== undefined && draft.wastePercent !== '' ? draft.wastePercent : '10';
    wastePercent.value = w;
    wasteRange.value = Math.min(30, Math.max(0, parseNum(w, 10)));

    if (draft.adhesiveRate) adhesiveRate.value = draft.adhesiveRate;
    adhesiveCustom.value = draft.adhesiveCustom || '5';
    customAdhesiveWrap.classList.toggle('is-hidden', adhesiveRate.value !== 'custom');

    if (draft.groutRate) groutRate.value = draft.groutRate;
    groutCustom.value = draft.groutCustom || '0.3';
    customGroutWrap.classList.toggle('is-hidden', groutRate.value !== 'custom');

    if (draft.materialBasis) setSelectedBasis(draft.materialBasis);

    stairLabel.value = draft.stairLabel || '';
    stairHeight.value = draft.stairHeight || '';
    stairSteps.value = draft.stairSteps || '';
    stairTread.value = draft.stairTread || '28';

    if (draft.activeTab === 'stairs') {
      switchTab('stairs');
    }
  }

  function getHistory() {
    const items = readStorage(STORAGE_KEYS.history, []);
    return Array.isArray(items) ? items : [];
  }

  function saveHistoryItem(entry) {
    const items = getHistory();
    items.unshift(entry);
    if (items.length > MAX_HISTORY_ITEMS) items.length = MAX_HISTORY_ITEMS;
    writeStorage(STORAGE_KEYS.history, items);
    renderHistory();
  }

  function deleteHistoryItem(id) {
    const items = getHistory().filter((item) => item.id !== id);
    writeStorage(STORAGE_KEYS.history, items);
    renderHistory();
    showToast('تم حذف الحساب من السجل');
  }

  function loadHistoryItem(id) {
    const item = getHistory().find((entry) => entry.id === id);
    if (!item) return;

    if (item.type === 'tiles') {
      tileLabel.value = item.data.label || '';
      tileLength.value = String(item.data.length);
      tileWidth.value = String(item.data.width);
      wastePercent.value = String(item.data.waste);
      wasteRange.value = String(Math.min(30, item.data.waste));
      cartonPreset.value = item.data.cartonPresetVal || '1.44';
      cartonCustom.value = item.data.cartonCustomVal || '';
      customCartonWrap.classList.toggle('is-hidden', cartonPreset.value !== 'custom');
      adhesiveRate.value = item.data.adhesiveRateVal || '5';
      adhesiveCustom.value = item.data.adhesiveCustomVal || '5';
      customAdhesiveWrap.classList.toggle('is-hidden', adhesiveRate.value !== 'custom');
      groutRate.value = item.data.groutRateVal || '0.3';
      groutCustom.value = item.data.groutCustomVal || '0.3';
      customGroutWrap.classList.toggle('is-hidden', groutRate.value !== 'custom');
      setSelectedBasis(item.data.basis || 'net');
      switchTab('tiles');
      updateTilesCalculation();
    } else if (item.type === 'stairs') {
      stairLabel.value = item.data.label || '';
      stairHeight.value = String(item.data.heightM);
      stairSteps.value = String(item.data.steps);
      stairTread.value = String(item.data.treadCm);
      switchTab('stairs');
      updateStairsCalculation();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('تم فتح الحساب المحفوظ');
  }

  function renderHistory() {
    const items = getHistory();
    historyCount.textContent = String(items.length);
    clearHistoryBtn.classList.toggle('is-hidden', items.length === 0);

    historyList.innerHTML = '';

    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'history-empty';
      empty.innerHTML =
        'مازال ما حفظتي حتى حساب. اضغط على <strong>"حفظ فالسجل"</strong> باش تلقاه هنا ديما فهاد الجهاز.';
      historyList.appendChild(empty);
      return;
    }

    items.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'history-item';

      const top = document.createElement('div');
      top.className = 'history-item-top';

      const badge = document.createElement('span');
      badge.className =
        item.type === 'tiles'
          ? 'history-badge history-badge-tiles'
          : 'history-badge history-badge-stairs';
      badge.textContent = item.type === 'tiles' ? 'زليج وكول' : 'دروج';

      const time = document.createElement('span');
      time.className = 'history-time';
      time.textContent = item.timestamp || '';

      top.append(badge, time);

      const title = document.createElement('h3');
      title.className = 'history-name';
      title.textContent = item.title;

      const summary = document.createElement('p');
      summary.className = 'history-summary';
      summary.textContent = item.summary;

      const actions = document.createElement('div');
      actions.className = 'history-actions';

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'history-btn';
      openBtn.textContent = 'فتح';
      openBtn.addEventListener('click', () => loadHistoryItem(item.id));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'history-btn history-btn-del';
      delBtn.textContent = 'حذف';
      delBtn.addEventListener('click', () => deleteHistoryItem(item.id));

      actions.append(openBtn, delBtn);
      card.append(top, title, summary, actions);
      historyList.appendChild(card);
    });
  }

  // --- Wire up events ---
  tabTilesBtn.addEventListener('click', () => switchTab('tiles'));
  tabStairsBtn.addEventListener('click', () => switchTab('stairs'));

  // Tiles input listeners
  [tileLabel, tileLength, tileWidth, cartonCustom, adhesiveCustom, groutCustom].forEach((el) => {
    el.addEventListener('input', updateTilesCalculation);
  });

  cartonPreset.addEventListener('change', () => {
    customCartonWrap.classList.toggle('is-hidden', cartonPreset.value !== 'custom');
    updateTilesCalculation();
    if (cartonPreset.value === 'custom') cartonCustom.focus();
  });

  adhesiveRate.addEventListener('change', () => {
    customAdhesiveWrap.classList.toggle('is-hidden', adhesiveRate.value !== 'custom');
    updateTilesCalculation();
  });

  groutRate.addEventListener('change', () => {
    customGroutWrap.classList.toggle('is-hidden', groutRate.value !== 'custom');
    updateTilesCalculation();
  });

  wasteRange.addEventListener('input', () => {
    wastePercent.value = wasteRange.value;
    updateTilesCalculation();
  });

  wastePercent.addEventListener('input', () => {
    const val = Math.min(50, Math.max(0, parseNum(wastePercent.value, 0)));
    wasteRange.value = String(Math.min(30, val));
    updateTilesCalculation();
  });

  document.querySelectorAll('input[name="material-basis"]').forEach((radio) => {
    radio.addEventListener('change', updateTilesCalculation);
  });

  // Quick dimension chips
  document.querySelectorAll('[data-dim]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [l, w] = btn.dataset.dim.split('x');
      tileLength.value = l;
      tileWidth.value = w;
      updateTilesCalculation();
    });
  });

  // Quick waste chips
  document.querySelectorAll('[data-waste]').forEach((btn) => {
    btn.addEventListener('click', () => {
      wastePercent.value = btn.dataset.waste;
      wasteRange.value = btn.dataset.waste;
      updateTilesCalculation();
    });
  });

  // Reset Tiles
  resetTilesBtn.addEventListener('click', () => {
    tileLabel.value = '';
    tileLength.value = '';
    tileWidth.value = '';
    cartonPreset.value = '1.44';
    cartonCustom.value = '';
    customCartonWrap.classList.add('is-hidden');
    wastePercent.value = '10';
    wasteRange.value = '10';
    adhesiveRate.value = '5';
    customAdhesiveWrap.classList.add('is-hidden');
    groutRate.value = '0.3';
    customGroutWrap.classList.add('is-hidden');
    setSelectedBasis('net');
    updateTilesCalculation();
    showToast('تم تصفير حاسبة الزليج');
  });

  // Tiles Actions
  copyTilesBtn.addEventListener('click', async () => {
    if (!lastTileCalc || lastTileCalc.netArea <= 0) {
      showToast('دخل الطول والعرض الأول باش تنسخ الملخص');
      tileLength.focus();
      return;
    }
    const ok = await copyTextSafely(buildTilesWhatsAppMessage(lastTileCalc));
    showToast(ok ? 'تم نسخ الملخص للواتساب ✅' : 'ما قدرناش ننسخو تلقائياً، جرب مرة أخرى');
  });

  printTilesBtn.addEventListener('click', () => {
    updatePrintDate();
    window.print();
  });

  saveTilesBtn.addEventListener('click', () => {
    if (!lastTileCalc || lastTileCalc.netArea <= 0) {
      showToast('دخل الطول والعرض الأول باش تحفظ الحساب');
      tileLength.focus();
      return;
    }
    const title = lastTileCalc.label || `${fmt(lastTileCalc.length, 1)}×${fmt(lastTileCalc.width, 1)} م`;
    const summary = `${fmt(lastTileCalc.grossArea)} م² بالضياع • ${formatCartonsLabel(lastTileCalc.cartons)} • ${formatBagsLabel(lastTileCalc.adhesiveBags)} كول`;
    saveHistoryItem({
      id: `t_${Date.now()}`,
      type: 'tiles',
      title,
      summary,
      timestamp: getTimestampLabel(),
      data: { ...lastTileCalc },
    });
    showToast('تم حفظ الحساب فالسجل ✅');
  });

  // Stairs input listeners
  [stairLabel, stairHeight, stairSteps, stairTread].forEach((el) => {
    el.addEventListener('input', updateStairsCalculation);
  });

  document.querySelectorAll('[data-stair]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [h, s] = btn.dataset.stair.split('x');
      stairHeight.value = h;
      stairSteps.value = s;
      updateStairsCalculation();
    });
  });

  applyIdealStepsBtn.addEventListener('click', () => {
    if (suggestedSteps) {
      stairSteps.value = String(suggestedSteps);
      updateStairsCalculation();
      showToast(`تم تعديل عدد الدرجات إلى ${suggestedSteps}`);
    }
  });

  resetStairsBtn.addEventListener('click', () => {
    stairLabel.value = '';
    stairHeight.value = '';
    stairSteps.value = '';
    stairTread.value = '28';
    updateStairsCalculation();
    showToast('تم تصفير حاسبة الدروج');
  });

  // Stairs Actions
  copyStairsBtn.addEventListener('click', async () => {
    if (!lastStairCalc || lastStairCalc.heightM <= 0 || lastStairCalc.steps <= 0) {
      showToast('دخل العلو وعدد الدرجات الأول باش تنسخ الملخص');
      stairHeight.focus();
      return;
    }
    const ok = await copyTextSafely(buildStairsWhatsAppMessage(lastStairCalc));
    showToast(ok ? 'تم نسخ ملخص الدروج للواتساب ✅' : 'ما قدرناش ننسخو تلقائياً، جرب مرة أخرى');
  });

  printStairsBtn.addEventListener('click', () => {
    updatePrintDate();
    window.print();
  });

  saveStairsBtn.addEventListener('click', () => {
    if (!lastStairCalc || lastStairCalc.heightM <= 0 || lastStairCalc.steps <= 0) {
      showToast('دخل العلو وعدد الدرجات الأول باش تحفظ الحساب');
      stairHeight.focus();
      return;
    }
    const title = lastStairCalc.label || `دروج ${fmt(lastStairCalc.heightM)} م`;
    const summary = `${lastStairCalc.steps} درجة • القائمة ${fmt(lastStairCalc.riserCm, 1)} سم • النائمة ${fmt(lastStairCalc.treadCm, 0)} سم`;
    saveHistoryItem({
      id: `s_${Date.now()}`,
      type: 'stairs',
      title,
      summary,
      timestamp: getTimestampLabel(),
      data: { ...lastStairCalc },
    });
    showToast('تم حفظ حساب الدروج فالسجل ✅');
  });

  // Clear history
  clearHistoryBtn.addEventListener('click', () => {
    if (getHistory().length === 0) return;
    writeStorage(STORAGE_KEYS.history, []);
    renderHistory();
    showToast('تم مسح السجل كامل');
  });

  // --- Init ---
  loadDraft();
  updatePrintDate();
  updateTilesCalculation();
  updateStairsCalculation();
  renderHistory();
})();
