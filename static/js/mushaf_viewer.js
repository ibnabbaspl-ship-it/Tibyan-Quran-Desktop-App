/* ==========================================================================
   محرك مصحف التبيان الجامع للقراءات العشر (مصحف الكويت + الشواهد والغريب والمتشابهات)
   100% Offline • Viewport-Fit بلا اقتطاع • تفاعل فوري مع الكلمات الحمراء والآيات
   ========================================================================== */

(function () {
  const KUWAIT_BASE_W = 1024;
  const KUWAIT_BASE_H = 1656;
  const AYAH_BASE_W = 1350;
  const AYAH_BASE_H = 2156;

  const mushafState = {
    isOpen: false,
    mode: 'kuwait', // 'kuwait' | 'tajweed'
    page: 1,
    targetSurah: null,
    targetSurahName: null,
    targetAyah: null,
    spreadMode: false,
    monoMode: localStorage.getItem('tibyan_mushaf_mono') === '1',
    paper: localStorage.getItem('tibyan_mushaf_paper') || 'cream',
    textSize: parseFloat(localStorage.getItem('tibyan_mushaf_text_size') || '1.85') || 1.85,
    drawerOpen: false,
    drawerScope: 'ayah', // 'ayah' | 'page'
    drawerTab: 'tafsir', // 'tafsir' | 'lang' | 'tajweed' | 'mutashabihat' | 'qiraat'
    tafsirSource: 'mukhtasar',
    langSource: 'gharib',
    qiraatSource: 'qiraat',
    selectedHotspotIdx: null,
    highlightedWord: null,
    kuwaitCache: new Map(), // page -> api data
    tajweedCache: new Map(), // page -> api data
    albahesCache: new Map(), // "surah:ayah" -> api data
    surahsCatalog: null, // [{id, name_arabic, ayah_count, page_start}]
    touchStartX: null,
  };

  const RULE_ARABIC_NAMES = {
    lamShamsiyah: 'لام شمسية (غير منطوقة)',
    droppedLetter: 'حرف محذوف لفظاً',
    hamzatWaslSilent: 'همزة وصل تسقط وصلاً',
    idghamBilaGhunnah: 'إدغام بلا غنة',
    idghamGhunnah: 'إدغام بغنة',
    generalGhunnah: 'غنة',
    ikhfaaLight: 'إخفاء مرقق',
    ikhfaaHeavy: 'إخفاء مفخم',
    iqlaab: 'إقلاب',
    qalqalah: 'قلقلة',
    tafkhim: 'تفخيم',
    maddNatural: 'مد طبيعي',
    maddNaturalMiniature: 'مد صلة / طبيعي صغير',
    maddSukoon: 'مد عارض للسكون',
    maddSeparated: 'مد جائز منفصل',
    maddConnected: 'مد واجب متصل',
    maddNecessary: 'مد لازم',
  };

  function toArabicDigits(num) {
    const d = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return String(num).replace(/\d/g, x => d[Number(x)]);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const RICH_TAG_CLASS_MAP = {
    r: 'mushaf-rt-red',
    rb: 'mushaf-rt-red-bold',
    b: 'mushaf-rt-bold',
    q: 'mushaf-rt-blue',
    qb: 'mushaf-rt-blue',
    qu: 'mushaf-rt-blue-uth',
    g: 'mushaf-rt-green',
    gu: 'mushaf-rt-green-uth',
    ru: 'mushaf-rt-red-uth',
    u: 'mushaf-rt-uth',
    k1: 'mushaf-kn-1',
    k2: 'mushaf-kn-2',
    k3: 'mushaf-kn-3',
    rk1: 'mushaf-rt-red mushaf-kn-1',
    rk2: 'mushaf-rt-red mushaf-kn-2',
    rk3: 'mushaf-rt-red mushaf-kn-3',
    gk1: 'mushaf-rt-green mushaf-kn-1',
    gk2: 'mushaf-rt-green mushaf-kn-2',
    gk3: 'mushaf-rt-green mushaf-kn-3',
    qk1: 'mushaf-rt-blue mushaf-kn-1',
    qk2: 'mushaf-rt-blue mushaf-kn-2',
    qk3: 'mushaf-rt-blue mushaf-kn-3',
  };

  function renderRichRuns(runs) {
    if (!Array.isArray(runs)) return escapeHtml(runs || '');
    // حارس دفاعي: منع انفصال حركة تشكيل بادئة لـ run تالٍ بعد حرف عربي في run سابق
    const normalized = [];
    for (let i = 0; i < runs.length; i++) {
      const item = runs[i];
      let txt = '';
      let tag = '';
      if (typeof item === 'string') {
        txt = item;
      } else if (Array.isArray(item) && item.length >= 1) {
        txt = String(item[0] ?? '');
        tag = item[1] || '';
      } else {
        continue;
      }
      if (normalized.length > 0 && /^[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]+/.test(txt)) {
        const prev = normalized[normalized.length - 1];
        if (/[\u0621-\u064A\u0671\u0640\u064B-\u065F\u0670]$/.test(prev.txt)) {
          const m = txt.match(/^([\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]+)/);
          if (m) {
            prev.txt += m[1];
            txt = txt.slice(m[1].length);
            if (!txt) continue;
          }
        }
      }
      normalized.push({ txt, tag });
    }
    return normalized.map(({ txt, tag }) => {
      const safe = escapeHtml(txt);
      const cls = RICH_TAG_CLASS_MAP[tag];
      return cls ? `<span class="${cls}">${safe}</span>` : safe;
    }).join('');
  }

  function cleanScholarlyText(str) {
    return String(str || '')
      .replace(/[\u00ac\u00a5]/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function clampPage(val) {
    const n = parseInt(val, 10);
    if (isNaN(n) || n < 1) return 1;
    if (n > 604) return 604;
    return n;
  }

  function normalizeArabic(s) {
    return String(s || '')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/[ؤئء]/g, 'ء')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function wordsMatchSmart(encWord, hotspotWord) {
    const a = normalizeArabic(encWord);
    const b = normalizeArabic(hotspotWord);
    if (!a || !b) return false;
    if (a === b || a.includes(b) || b.includes(a)) return true;
    // مقارنة مع تجاهل الألف الوسطية (مثل: أنسنيه <-> أنسانيه)
    const aNoAlif = a.replace(/ا/g, '');
    const bNoAlif = b.replace(/ا/g, '');
    if (aNoAlif.length >= 3 && (aNoAlif === bNoAlif || aNoAlif.includes(bNoAlif) || bNoAlif.includes(aNoAlif))) {
      return true;
    }
    const aTokens = a.split(' ').filter(t => t.length >= 3);
    const bTokens = b.split(' ').filter(t => t.length >= 3);
    return aTokens.some(t => bTokens.some(bt => t === bt || t.includes(bt) || bt.includes(t)));
  }

  const MUSHAF_PAPER_CONFIG = {
    cream:        { tone: 'light', label: 'كريمي',    dot: '#f6efe0' },
    light:        { tone: 'light', label: 'أبيض نقي', dot: '#fcfdfd' },
    sage:         { tone: 'light', label: 'مريمي',    dot: '#e9f0e7' },
    dark:         { tone: 'dark',  label: 'كحلي',     dot: '#111827' },
    charcoal:     { tone: 'dark',  label: 'فحمي',     dot: '#1a1c1e' },
    'warm-night': { tone: 'dark',  label: 'كهرماني',  dot: '#1e1812' },
  };

  function applyPaperAndMono() {
    const paperKey = MUSHAF_PAPER_CONFIG[mushafState.paper] ? mushafState.paper : 'cream';
    mushafState.paper = paperKey;
    const cfg = MUSHAF_PAPER_CONFIG[paperKey];
    const ws = document.getElementById('mushafWorkspace');
    const monoBtn = document.getElementById('btnMushafMono');
    if (ws) {
      ws.setAttribute('data-paper', paperKey);
      ws.setAttribute('data-paper-tone', cfg.tone);
      ws.classList.toggle('mono-mode', mushafState.monoMode);
    }
    const dot = document.getElementById('mushafPaperTriggerDot');
    if (dot) dot.style.background = cfg.dot;
    const lbl = document.getElementById('mushafPaperTriggerLabel');
    if (lbl) lbl.textContent = cfg.label;
    document.querySelectorAll('#mushafPaperPopover [data-paper-opt]').forEach((btn) => {
      const isAct = btn.getAttribute('data-paper-opt') === paperKey;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-checked', isAct ? 'true' : 'false');
    });
    if (monoBtn) {
      monoBtn.classList.toggle('active-toggle', mushafState.monoMode);
      const monoHint = mushafState.monoMode
        ? 'الوضع الأسود النقي — انقر للعودة إلى المصحف الملوّن للقراءات'
        : 'المصحف الملوّن للقراءات — انقر للتبديل إلى الأسود النقي';
      monoBtn.title = monoHint;
      monoBtn.setAttribute('aria-label', monoHint);
    }
    try {
      localStorage.setItem('tibyan_mushaf_paper', paperKey);
      localStorage.setItem('tibyan_mushaf_mono', mushafState.monoMode ? '1' : '0');
    } catch (e) {}
  }

  async function ensureMushafSurahsCatalog() {
    if (Array.isArray(mushafState.surahsCatalog) && mushafState.surahsCatalog.length === 114) {
      return mushafState.surahsCatalog;
    }
    try {
      const res = await fetch('/api/mushaf/surahs');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.surahs) && data.surahs.length > 0) {
          mushafState.surahsCatalog = data.surahs;
          populateMushafSurahSelect();
          return mushafState.surahsCatalog;
        }
      }
    } catch (e) {}
    return [];
  }

  function populateMushafSurahSelect() {
    const sel = document.getElementById('mushafSurahSelect');
    if (!sel || !Array.isArray(mushafState.surahsCatalog)) return;
    if (sel.options.length === mushafState.surahsCatalog.length) return;
    sel.innerHTML = mushafState.surahsCatalog
      .map(s => `<option value="${s.id}">${s.id}. سورة ${escapeHtml(s.name_arabic)} (${s.ayah_count} آية)</option>`)
      .join('');
  }

  function populateMushafAyahSelect(surahId, selectedAyah) {
    const ayahSel = document.getElementById('mushafAyahSelect');
    if (!ayahSel || !Array.isArray(mushafState.surahsCatalog)) return;
    const surahObj = mushafState.surahsCatalog.find(s => Number(s.id) === Number(surahId));
    const count = surahObj ? Number(surahObj.ayah_count) : 7;
    if (Number(ayahSel.dataset.surahId) !== Number(surahId) || ayahSel.options.length !== count) {
      let opts = '';
      for (let i = 1; i <= count; i++) {
        opts += `<option value="${i}">الآية ${i}</option>`;
      }
      ayahSel.innerHTML = opts;
      ayahSel.dataset.surahId = String(surahId);
    }
    const clamped = Math.max(1, Math.min(Number(selectedAyah) || 1, count));
    ayahSel.value = String(clamped);
  }

  function syncMushafNavSelects(pageData) {
    const surahSel = document.getElementById('mushafSurahSelect');
    if (!surahSel || !Array.isArray(mushafState.surahsCatalog) || !mushafState.surahsCatalog.length) return;
    populateMushafSurahSelect();
    let activeSurah = null;
    let activeAyah = null;
    const targetSid = resolveTargetSurahId(pageData);
    const ayahs = (pageData && (pageData.ayahs || pageData.ayah_coords)) || [];
    if (mushafState.targetAyah && ayahs.length) {
      const match = ayahs.find(a =>
        Number(a.ayah) === Number(mushafState.targetAyah) &&
        (!targetSid || Number(a.surah) === targetSid)
      );
      if (match) {
        activeSurah = Number(match.surah);
        activeAyah = Number(match.ayah);
      }
    }
    if (!activeSurah && ayahs.length) {
      activeSurah = Number(ayahs[0].surah);
      activeAyah = Number(ayahs[0].ayah) || 1;
    }
    if (!activeSurah && pageData && Array.isArray(pageData.surahs) && pageData.surahs.length) {
      activeSurah = Number(pageData.surahs[0].id);
      activeAyah = 1;
    }
    if (activeSurah) {
      surahSel.value = String(activeSurah);
      populateMushafAyahSelect(activeSurah, activeAyah || 1);
    }
  }

  async function jumpMushafToSurahAyah(surahId, ayahNum) {
    const sid = parseInt(surahId, 10);
    const aid = parseInt(ayahNum, 10) || 1;
    if (isNaN(sid) || sid < 1 || sid > 114) return;
    try {
      const res = await fetch(`/api/mushaf/locate?surah=${encodeURIComponent(sid)}&ayah=${encodeURIComponent(aid)}`);
      if (!res.ok) return;
      const loc = await res.json();
      mushafState.page = clampPage(loc.page);
      mushafState.targetSurah = Number(loc.surah);
      mushafState.targetSurahName = loc.surah_name || null;
      mushafState.targetAyah = Number(loc.ayah);
      mushafState.selectedHotspotIdx = null;
      mushafState.highlightedWord = null;
      await renderCurrentView();
    } catch (e) {
      console.error('تعذر الانتقال إلى السورة/الآية:', e);
    }
  }

  async function onMushafSurahSelectChange(surahVal) {
    const sid = parseInt(surahVal, 10);
    if (isNaN(sid) || sid < 1 || sid > 114) return;
    populateMushafAyahSelect(sid, 1);
    await jumpMushafToSurahAyah(sid, 1);
  }

  async function onMushafAyahSelectChange(ayahVal) {
    const surahSel = document.getElementById('mushafSurahSelect');
    const sid = parseInt(surahSel ? surahSel.value : (mushafState.targetSurah || 1), 10);
    const aid = parseInt(ayahVal, 10) || 1;
    if (isNaN(sid) || sid < 1 || sid > 114) return;
    await jumpMushafToSurahAyah(sid, aid);
  }

  function updateStatusBar(pageData) {
    const input = document.getElementById('mushafPageInput');
    const left = document.getElementById('mushafStatusLeft');
    if (input) input.value = mushafState.page;
    syncMushafNavSelects(pageData);
    const surahsTxt = pageData && pageData.surahs && pageData.surahs.length
      ? pageData.surahs.map(s => `سورة ${s.name_arabic}`).join(' • ')
      : '';
    const hasTargetOnPage = Boolean(
      mushafState.targetAyah &&
      pageData &&
      Array.isArray(pageData.ayah_coords) &&
      pageData.ayah_coords.some(a => Number(a.ayah) === Number(mushafState.targetAyah) && (!resolveTargetSurahId(pageData) || Number(a.surah) === Number(resolveTargetSurahId(pageData))))
    );
    const targetTxt = hasTargetOnPage ? ` • 🎯 الآية المعنية: ${toArabicDigits(mushafState.targetAyah)}` : '';
    if (left) {
      left.textContent = `مصحف التبيان الجامع • ${surahsTxt ? surahsTxt + ' • ' : ''}صفحة ${mushafState.page} من 604${targetTxt}`;
    }
  }

  async function fetchKuwaitPage(pageNum) {
    if (mushafState.kuwaitCache.has(pageNum)) {
      return mushafState.kuwaitCache.get(pageNum);
    }
    const res = await fetch(`/api/mushaf/kuwait/${pageNum}`);
    if (!res.ok) throw new Error('تعذر جلب صفحة مصحف الكويت');
    const data = await res.json();
    if (mushafState.kuwaitCache.size > 30) {
      const oldest = mushafState.kuwaitCache.keys().next().value;
      mushafState.kuwaitCache.delete(oldest);
    }
    mushafState.kuwaitCache.set(pageNum, data);
    return data;
  }

  function preloadNeighborPages(p) {
    [p + 1, p - 1].forEach(np => {
      if (np >= 1 && np <= 604) {
        const img = new Image();
        img.src = `/static/assets/mushaf_kuwait/P_${String(np).padStart(3, '0')}.webp`;
        fetchKuwaitPage(np).catch(() => {});
      }
    });
  }

  function getLiveReadingContext() {
    const cur = (typeof window !== 'undefined' && window.appState && window.appState.currentAyahData) || null;
    const livePageEl = document.getElementById('liveAyahPage')?.textContent;
    const sessPageEl = document.getElementById('sessPageNumber')?.value;
    const liveAyahEl = document.getElementById('liveAyahNumber')?.textContent;
    const liveSurahEl = document.getElementById('liveAyahSurahName')?.textContent;
    const sessSurahEl = document.getElementById('sessSurah')?.value;

    const pageRaw = (cur && cur.page_number) || livePageEl || sessPageEl;
    const page = (pageRaw && !isNaN(parseInt(pageRaw, 10))) ? clampPage(pageRaw) : null;
    const surahId = (cur && (cur.surah_number || cur.surah_id || cur.surah)) ? parseInt(cur.surah_number || cur.surah_id || cur.surah, 10) : null;
    const rawSurahName = (cur && cur.surah_name) || liveSurahEl || sessSurahEl || '';
    const surahName = rawSurahName ? rawSurahName.replace(/^سورة\s+/, '').trim() : null;
    const ayahRaw = (cur && (cur.ayah_number || cur.ayah)) || liveAyahEl;
    const ayah = (ayahRaw && !isNaN(parseInt(ayahRaw, 10))) ? parseInt(ayahRaw, 10) : null;

    return { page, surah: surahId, surahName, ayah };
  }

  function resolveTargetSurahId(pageData) {
    if (mushafState.targetSurah) return Number(mushafState.targetSurah);
    if (!mushafState.targetSurahName || !pageData || !Array.isArray(pageData.surahs)) return null;
    const targetNorm = normalizeArabic(mushafState.targetSurahName);
    const match = pageData.surahs.find(s => normalizeArabic(s.name_arabic) === targetNorm);
    return match ? Number(match.id) : null;
  }

  function computePageLineMidpoints(ayahCoords, pageNum) {
    const offsetPct = Number(pageNum) <= 2 ? -0.15 : -1.15;
    const rawMids = [];
    for (const a of ayahCoords) {
      if (!Array.isArray(a.segs)) continue;
      for (const seg of a.segs) {
        const mid = ((seg.y + seg.h / 2) / AYAH_BASE_H) * 100 + offsetPct;
        rawMids.push(mid);
      }
    }
    rawMids.sort((a, b) => a - b);
    // دمج المقاطع الواقعة على نفس السطر ضمن هامش 1.8% للحصول على مراكز الأسطر الفعلية
    const lineMids = [];
    for (const m of rawMids) {
      if (lineMids.length === 0 || Math.abs(m - lineMids[lineMids.length - 1].avg) > 1.8) {
        lineMids.push({ sum: m, count: 1, avg: m });
      } else {
        const last = lineMids[lineMids.length - 1];
        last.sum += m;
        last.count += 1;
        last.avg = last.sum / last.count;
      }
    }
    return lineMids.map(x => x.avg);
  }

  function computeCalibratedAyahBand(seg, pageNum, lineMids) {
    const isOpeningPage = Number(pageNum) <= 2;
    const offsetPct = isOpeningPage ? -0.15 : -1.15;
    const leftPct = Math.max(0, Math.min(99, (seg.x / AYAH_BASE_W) * 100));
    const widthPct = Math.max(2, Math.min(100 - leftPct, (seg.w / AYAH_BASE_W) * 100));
    const rawH = Math.max(1.5, (seg.h / AYAH_BASE_H) * 100);
    const rawMid = ((seg.y + seg.h / 2) / AYAH_BASE_H) * 100 + offsetPct;

    // إسناد المقطع إلى مركز سطره الموحّد حتى لا يتفاوت شريطا آيتين على نفس السطر
    let lineIdx = -1;
    let bestDist = Infinity;
    for (let i = 0; i < lineMids.length; i++) {
      const d = Math.abs(lineMids[i] - rawMid);
      if (d < bestDist) { bestDist = d; lineIdx = i; }
    }
    const calMid = (lineIdx >= 0 && bestDist <= 1.8) ? lineMids[lineIdx] : rawMid;

    // ارتفاع رشيق بقدر السطر فقط + تقييد رياضي صارم يمنع تلامس أو تداخل أي سطرين
    const desiredH = isOpeningPage
      ? Math.min(rawH + 0.25, 6.75)
      : Math.min(rawH + 0.35, 5.55);
    const halfDesired = desiredH / 2;
    const minHalfGap = 0.2; // يضمن فاصلاً نظيفاً لا يقل عن 0.40% بين كل سطرين متتاليين

    let halfUp = halfDesired;
    let halfDown = halfDesired;
    if (lineIdx > 0) {
      const maxUp = (calMid - lineMids[lineIdx - 1]) / 2 - minHalfGap;
      if (maxUp > 0.8) halfUp = Math.min(halfUp, maxUp);
    }
    if (lineIdx >= 0 && lineIdx < lineMids.length - 1) {
      const maxDown = (lineMids[lineIdx + 1] - calMid) / 2 - minHalfGap;
      if (maxDown > 0.8) halfDown = Math.min(halfDown, maxDown);
    }

    const topPct = Math.max(0, Math.min(98.5, calMid - halfUp));
    const botPct = Math.min(100, calMid + halfDown);
    const heightPct = Math.max(1.6, botPct - topPct);
    return { leftPct, topPct, widthPct, heightPct };
  }

  function renderHotspots(data) {
    const layer = document.getElementById('mushafHotspotsLayer');
    if (!layer) return;

    let html = '';

    // 1. مناطق النقر التفاعلية لجميع الآيات في الصفحة + تظليل الآية المعنية (معايرة موحّدة بلا تداخل)
    if (Array.isArray(data.ayah_coords)) {
      const targetSid = resolveTargetSurahId(data);
      const pageNum = Number(data.page || mushafState.page || 1);
      const lineMids = computePageLineMidpoints(data.ayah_coords, pageNum);
      for (const a of data.ayah_coords) {
        if (!Array.isArray(a.segs)) continue;
        const isTarget = Boolean(
          mushafState.targetAyah &&
          Number(a.ayah) === Number(mushafState.targetAyah) &&
          (!targetSid || Number(a.surah) === targetSid)
        );
        for (const seg of a.segs) {
          const { leftPct, topPct, widthPct, heightPct } = computeCalibratedAyahBand(seg, pageNum, lineMids);
          if (isTarget) {
            html += `<div class="mushaf-ayah-highlight-band" style="left:${leftPct.toFixed(2)}%;top:${topPct.toFixed(2)}%;width:${widthPct.toFixed(2)}%;height:${heightPct.toFixed(2)}%;" aria-hidden="true"></div>`;
          }
          html += `<button type="button" class="mushaf-ayah-hit-band" style="left:${leftPct.toFixed(2)}%;top:${topPct.toFixed(2)}%;width:${widthPct.toFixed(2)}%;height:${heightPct.toFixed(2)}%;" title="الآية ${toArabicDigits(a.ayah)} — انقر لعرض علوم الآية ورصد الملاحظات" onclick="onKuwaitAyahClick(${a.surah}, ${a.ayah})"></button>`;
        }
      }
    }

    // 2. أزرار النقر التفاعلية للكلمات الخلافية الحمراء
    const spots = data.hotspots || [];
    html += spots.map((sp, idx) => {
      const leftPct = Math.max(0, Math.min(98, (sp.x / KUWAIT_BASE_W) * 100));
      const topPct = Math.max(0, Math.min(98, (sp.y / KUWAIT_BASE_H) * 100));
      const widthPct = Math.max(2, Math.min(100 - leftPct, (sp.w / KUWAIT_BASE_W) * 100));
      const heightPct = Math.max(2, Math.min(100 - topPct, (sp.h / KUWAIT_BASE_H) * 100));
      const activeCls = mushafState.selectedHotspotIdx === idx ? ' active' : '';
      return `<button type="button" class="mushaf-hotspot-btn${activeCls}" data-idx="${idx}" style="left:${leftPct.toFixed(2)}%;top:${topPct.toFixed(2)}%;width:${widthPct.toFixed(2)}%;height:${heightPct.toFixed(2)}%;" title="موضع خلاف قرائي: ${escapeHtml(sp.word_text)} — انقر لعرض أوجه القراءات العشر" onclick="onKuwaitHotspotClick(${idx})"></button>`;
    }).join('');

    layer.innerHTML = html;
  }

  async function renderKuwaitPage() {
    const img1 = document.getElementById('mushafKuwaitImg');
    const surah1 = document.getElementById('mushafTopSurah');
    const juz1 = document.getElementById('mushafTopJuz');
    const num1 = document.getElementById('mushafBottomPageNum');
    const secCard = document.getElementById('mushafSecondaryCard');
    const spreadBtn = document.getElementById('btnMushafSpread');

    const spreadEl = document.getElementById('mushafSpreadContainer');
    const canSpread = mushafState.spreadMode && window.innerWidth > 900 && !mushafState.drawerOpen && mushafState.page < 604;
    if (spreadBtn) spreadBtn.classList.toggle('active-toggle', mushafState.spreadMode);
    if (secCard) secCard.classList.toggle('hidden', !canSpread);
    if (spreadEl) {
      spreadEl.classList.toggle('is-book-spread', canSpread);
      spreadEl.classList.add('is-turning');
      setTimeout(() => spreadEl.classList.remove('is-turning'), 160);
    }

    try {
      const data = await fetchKuwaitPage(mushafState.page);
      if (img1) img1.src = data.image_url;
      if (surah1) surah1.textContent = (data.surahs || []).map(s => `سورة ${s.name_arabic}`).join(' • ') || 'القرآن الكريم';
      if (juz1) juz1.textContent = `الجزء ${toArabicDigits(data.juz || 1)}`;
      if (num1) num1.textContent = toArabicDigits(data.page_number);
      renderHotspots(data);
      updateStatusBar(data);

      if (canSpread) {
        const nextP = mushafState.page + 1;
        const data2 = await fetchKuwaitPage(nextP);
        const img2 = document.getElementById('mushafKuwaitImg2');
        const surah2 = document.getElementById('mushafTopSurah2');
        const juz2 = document.getElementById('mushafTopJuz2');
        const num2 = document.getElementById('mushafBottomPageNum2');
        if (img2) img2.src = data2.image_url;
        if (surah2) surah2.textContent = (data2.surahs || []).map(s => `سورة ${s.name_arabic}`).join(' • ') || 'القرآن الكريم';
        if (juz2) juz2.textContent = `الجزء ${toArabicDigits(data2.juz || 1)}`;
        if (num2) num2.textContent = toArabicDigits(data2.page_number);
      }

      if (mushafState.drawerOpen) {
        renderScholarlyDrawerContent(data);
      }
      preloadNeighborPages(mushafState.page);
    } catch (e) {
      console.error('خطأ تحميل صفحة مصحف الكويت:', e);
    }
  }

  async function fetchAlbahesVerse(surah, ayah) {
    const key = `${surah}:${ayah}`;
    if (mushafState.albahesCache.has(key)) {
      return mushafState.albahesCache.get(key);
    }
    const res = await fetch(`/api/albahes/verse?surah=${encodeURIComponent(surah)}&ayah=${encodeURIComponent(ayah)}`);
    if (!res.ok) throw new Error('تعذر جلب علوم الآية');
    const data = await res.json();
    if (mushafState.albahesCache.size > 40) {
      const oldest = mushafState.albahesCache.keys().next().value;
      mushafState.albahesCache.delete(oldest);
    }
    mushafState.albahesCache.set(key, data);
    return data;
  }

  function getSelectedAyahObj(data) {
    const ayahs = (data && data.ayahs) || [];
    const targetSid = resolveTargetSurahId(data);
    let selected = null;
    if (mushafState.targetAyah) {
      selected = ayahs.find(a =>
        Number(a.ayah) === Number(mushafState.targetAyah) &&
        (!targetSid || Number(a.surah) === targetSid)
      ) || null;
    }
    if (!selected && ayahs.length > 0) selected = ayahs[0];
    return selected;
  }

  function renderDrawerSubPills() {
    const bar = document.getElementById('mushafDrawerSubPills');
    if (!bar) return;
    const tab = mushafState.drawerTab;
    let pills = [];
    let activeKey = '';
    let setterName = '';

    if (tab === 'tafsir') {
      pills = [
        ['mukhtasar', 'المختصر'],
        ['moyassar', 'الميسر'],
        ['saadi', 'السعدي'],
        ['katheer', 'ابن كثير'],
        ['baghawy', 'البغوي'],
        ['tabary', 'الطبري'],
      ];
      activeKey = mushafState.tafsirSource;
      setterName = 'setMushafSubSource';
    } else if (tab === 'lang') {
      pills = [
        ['gharib', 'المعاني والغريب'],
        ['irab', 'الإعراب'],
        ['sarf', 'الصرف'],
        ['fawaed', 'النزول والفوائد'],
        ['rasm', 'الرسم والإحصاء'],
      ];
      activeKey = mushafState.langSource;
      setterName = 'setMushafSubSource';
    } else if (tab === 'qiraat') {
      pills = [
        ['qiraat', 'القراءات'],
        ['osoul', 'الأصول'],
        ['shawahed', 'الشواهد'],
        ['hawamesh', 'الهوامش'],
        ['tawjih', 'توجيه القراءات'],
      ];
      activeKey = mushafState.qiraatSource;
      setterName = 'setMushafSubSource';
    }

    if (!pills.length) {
      bar.classList.add('hidden');
      bar.innerHTML = '';
      return;
    }
    bar.classList.remove('hidden');
    bar.innerHTML = pills.map(([k, label]) =>
      `<button type="button" class="mushaf-subpill${k === activeKey ? ' active' : ''}" onclick="${setterName}('${k}')">${label}</button>`
    ).join('');
  }

  function renderPinnedAyahCard(data) {
    const card = document.getElementById('mushafPinnedAyahCard');
    if (!card) return;
    const selected = getSelectedAyahObj(data);
    if (!selected) {
      card.classList.add('hidden');
      card.innerHTML = '';
      return;
    }
    card.classList.remove('hidden');
    const wordNote = mushafState.highlightedWord
      ? `<span>الكلمة: ﴿${escapeHtml(mushafState.highlightedWord)}﴾</span>`
      : `<span>صفحة ${toArabicDigits(data.page_number)}</span>`;
    card.innerHTML = `
      <div class="mushaf-pinned-meta">
        <span>سورة ${escapeHtml(selected.surah_name)} • الآية ${toArabicDigits(selected.ayah)}</span>
        ${wordNote}
      </div>
      <div class="mushaf-pinned-text">﴿ ${escapeHtml(selected.text)} ﴾</div>
    `;
  }

  async function renderScholarlyDrawerContent(data) {
    const title = document.getElementById('mushafDrawerTitle');
    const body = document.getElementById('mushafDrawerBody');
    if (!body) return;
    const selectedAyah = getSelectedAyahObj(data);
    if (title) {
      if (mushafState.drawerScope === 'surah' && selectedAyah) {
        title.textContent = `سورة ${selectedAyah.surah_name} • معلومات السورة`;
      } else if (mushafState.drawerScope === 'ayah' && selectedAyah) {
        title.textContent = `سورة ${selectedAyah.surah_name} • الآية ${toArabicDigits(selectedAyah.ayah)}`;
      } else {
        title.textContent = `📚 علوم صفحة ${toArabicDigits(data.page_number)}`;
      }
    }
    renderPinnedAyahCard(data);

    document.querySelectorAll('.mushaf-scope-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.scope === mushafState.drawerScope);
    });
    document.querySelectorAll('.mushaf-dtab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === mushafState.drawerTab);
    });
    renderDrawerSubPills();

    const tab = mushafState.drawerTab;
    const scope = mushafState.drawerScope;

    if (scope === 'surah') {
      const subBar = document.getElementById('mushafDrawerSubPills');
      if (subBar) subBar.classList.add('hidden');
      if (!selectedAyah) {
        body.innerHTML = '<div style="text-align:center;padding:1.5rem;opacity:0.75;">اختر آية من المصحف لعرض معلومات سورتها.</div>';
        return;
      }
      body.innerHTML = '<div style="text-align:center;padding:1.2rem;opacity:0.75;">جاري جلب بيانات السورة...</div>';
      try {
        const ab = await fetchAlbahesVerse(selectedAyah.surah, selectedAyah.ayah);
        const s = ab.surah || {};
        const enriched = (data.surah_info || []).find(x => Number(x.surah) === Number(selectedAyah.surah)) || {};
        const stats = [
          ['النوع', s.makki_madani || '-'],
          ['ترتيب النزول', s.revelation_seq ? toArabicDigits(s.revelation_seq) : '-'],
          ['عدد الآيات', s.ayah_count ? toArabicDigits(s.ayah_count) : '-'],
          ['عدد الكلمات', s.word_count ? toArabicDigits(s.word_count) : '-'],
          ['عدد الحروف', s.char_count ? toArabicDigits(s.char_count) : '-'],
          ['السجدات', s.sujud || 'لا'],
          ['أطول كلمة', s.longest_word || '-'],
          ['الأكثر تكراراً', s.most_freq_word || '-'],
        ];
        let html = `<div class="mushaf-sch-section-title">📊 بطاقة سورة ${escapeHtml(s.name || selectedAyah.surah_name)}</div>`;
        html += `<div class="mushaf-surah-stats-grid">${stats.map(([k, v]) => `<div class="mushaf-stat-pill"><span>${k}</span><strong>${escapeHtml(v)}</strong></div>`).join('')}</div>`;
        const goalsTxt = enriched.maqased || s.goals;
        const asmaaTxt = enriched.asmaa || s.name_info;
        const fadaelTxt = enriched.fadael || s.fadael;
        if (goalsTxt) html += `<div class="mushaf-sch-section-title">🎯 مقاصد السورة</div><div class="mushaf-clean-prose">${escapeHtml(cleanScholarlyText(goalsTxt))}</div>`;
        if (asmaaTxt) html += `<div class="mushaf-sch-section-title">🏷️ أسماء السورة ووجه التسمية</div><div class="mushaf-clean-prose">${escapeHtml(cleanScholarlyText(asmaaTxt))}</div>`;
        if (s.nujool_info) html += `<div class="mushaf-sch-section-title">📜 معلومات النزول</div><div class="mushaf-clean-prose">${escapeHtml(cleanScholarlyText(s.nujool_info))}</div>`;
        if (fadaelTxt) html += `<div class="mushaf-sch-section-title">✨ فضائل السورة</div><div class="mushaf-clean-prose">${escapeHtml(cleanScholarlyText(fadaelTxt))}</div>`;
        if (enriched.dani_summary) html += `<div class="mushaf-sch-section-title">🔢 البيان في عدّ آي السورة (للإمام الداني)</div><div class="mushaf-clean-prose" style="white-space:pre-line;">${escapeHtml(enriched.dani_summary)}</div>`;
        body.innerHTML = html;
      } catch (e) {
        body.innerHTML = '<div style="text-align:center;padding:1.5rem;color:#dc2626;">تعذر جلب معلومات السورة.</div>';
      }
      return;
    }

    if (tab === 'tafsir' || tab === 'lang' || tab === 'tajweed') {
      if (!selectedAyah) {
        body.innerHTML = '<div style="text-align:center;padding:1.5rem;opacity:0.75;">اختر آية من المصحف لعرض بياناتها.</div>';
        return;
      }
      body.innerHTML = '<div style="text-align:center;padding:1.2rem;opacity:0.75;">جاري جلب البيانات العلمية...</div>';
      try {
        const ab = await fetchAlbahesVerse(selectedAyah.surah, selectedAyah.ayah);
        if (tab === 'tafsir') {
          const rawTafsir = (ab.tafsirs && ab.tafsirs[mushafState.tafsirSource]) || null;
          const tafsirText = typeof rawTafsir === 'string'
            ? rawTafsir
            : (rawTafsir && (rawTafsir.text || rawTafsir.content || rawTafsir.tafsir)) || '';
          const tafsirAuthor = (rawTafsir && rawTafsir.author) ? `، ${rawTafsir.author}` : '';
          const names = {
            mukhtasar: 'المختصر في تفسير القرآن الكريم',
            moyassar: 'التفسير الميسر',
            saadi: 'تفسير السعدي',
            katheer: 'تفسير ابن كثير',
            baghawy: 'تفسير البغوي',
            tabary: 'تفسير الطبري',
          };
          const sourceTitle = (rawTafsir && rawTafsir.name) || names[mushafState.tafsirSource] || mushafState.tafsirSource;
          body.innerHTML = `
            <div class="mushaf-source-caption">المصدر: ${escapeHtml(sourceTitle)}${escapeHtml(tafsirAuthor)}</div>
            <div class="mushaf-clean-prose">${tafsirText ? escapeHtml(cleanScholarlyText(tafsirText)) : '<span style="opacity:0.7;">لا يتوفر نص لهذا التفسير في هذه الآية.</span>'}</div>
          `;
          return;
        }
        if (tab === 'lang') {
          const sub = mushafState.langSource;
          const words = ab.words || [];
          if (sub === 'gharib') {
            const pageMeanings = (data.meanings || []).filter(m =>
              scope === 'page' || (Number(m.surah) === Number(selectedAyah.surah) && Number(m.ayah) === Number(selectedAyah.ayah))
            );
            let html = '';
            if (words.some(w => w.meaning)) {
              html += `<div class="mushaf-source-caption">المصدر: معاني مفردات القرآن الكريم (كلمة بكلمة)</div>`;
              html += `<div class="mushaf-clean-list">`;
              html += words.filter(w => w.meaning).map(w => `
                <div class="mushaf-clean-row">
                  <span class="mushaf-clean-word">${escapeHtml(w.text)}</span>
                  <span class="mushaf-clean-desc">${escapeHtml(w.meaning)}${w.root ? ` <small class="mushaf-root-tag">(${escapeHtml(w.root)})</small>` : ''}</span>
                </div>
              `).join('');
              html += `</div>`;
            }
            if (pageMeanings.length) {
              html += `<div class="mushaf-sch-section-title" style="margin-top:0.5rem;">📖 السراج في غريب القرآن</div>`;
              html += `<div class="mushaf-clean-list">`;
              html += pageMeanings.map(m => (m.items || []).map(it => {
                const lineText = it.text || (it.w ? `${it.w}: ${it.m || ''}` : '');
                return `<div class="mushaf-clean-row"><span class="mushaf-clean-desc">${escapeHtml(lineText)}</span></div>`;
              }).join('')).join('');
              html += `</div>`;
            }
            body.innerHTML = html || '<div style="text-align:center;padding:1.5rem;opacity:0.75;">لا توجد مفردات غريبة مسجلة.</div>';
            return;
          }
          if (sub === 'irab') {
            const overall = (ab.enrichments && ab.enrichments.overall_irab) || '';
            let html = '';
            if (words.some(w => w.irab)) {
              html += `<div class="mushaf-source-caption">المصدر: إعراب القرآن الكريم على مستوى الكلمة</div>`;
              html += `<div class="mushaf-clean-list">`;
              html += words.filter(w => w.irab).map(w => `
                <div class="mushaf-clean-row">
                  <span class="mushaf-clean-word">${escapeHtml(w.text)}</span>
                  <span class="mushaf-clean-desc">${escapeHtml(w.irab)}</span>
                </div>
              `).join('');
              html += `</div>`;
            }
            if (overall) {
              html += `<div class="mushaf-sch-section-title" style="margin-top:0.6rem;">📐 الإعراب الإجمالي للآية</div><div class="mushaf-clean-prose">${escapeHtml(overall)}</div>`;
            }
            body.innerHTML = html || '<div style="text-align:center;padding:1.5rem;opacity:0.75;">لا يتوفر إعراب لهذه الآية.</div>';
            return;
          }
          if (sub === 'sarf') {
            const sarfWords = words.filter(w => w.sarf);
            const html = sarfWords.length ? `
              <div class="mushaf-source-caption">المصدر: التحليل الصرفي للكلمات</div>
              <div class="mushaf-clean-list">
                ${sarfWords.map(w => `
                  <div class="mushaf-clean-row">
                    <span class="mushaf-clean-word">${escapeHtml(w.text)}</span>
                    <span class="mushaf-clean-desc">${escapeHtml(w.sarf)}</span>
                  </div>
                `).join('')}
              </div>
            ` : '';
            body.innerHTML = html || '<div style="text-align:center;padding:1.5rem;opacity:0.75;">لا يتوفر تحليل صرفي لهذه الآية.</div>';
            return;
          }
          if (sub === 'fawaed') {
            const nozool = (ab.enrichments && ab.enrichments.nozool) || '';
            const fawaed = (ab.enrichments && ab.enrichments.fawaed) || '';
            let html = '';
            if (nozool) html += `<div class="mushaf-sch-section-title">📜 أسباب النزول</div><div class="mushaf-clean-prose">${escapeHtml(nozool)}</div>`;
            if (fawaed) html += `<div class="mushaf-sch-section-title">✨ لطائف وفوائد الآية</div><div class="mushaf-clean-prose">${escapeHtml(fawaed)}</div>`;
            body.innerHTML = html || '<div style="text-align:center;padding:1.5rem;opacity:0.75;">لا توجد أسباب نزول أو فوائد مسجلة لهذه الآية.</div>';
            return;
          }
          if (sub === 'rasm') {
            const html = words.length ? `
              <div class="mushaf-source-caption">المصدر: الرسم العثماني وإحصاءات التكرار والمواضع</div>
              <div class="mushaf-clean-list">
                ${words.map(w => {
                  const parts = [];
                  if (w.word_repeats != null) parts.push(`تكرار الكلمة: ${toArabicDigits(w.word_repeats)}`);
                  if (w.root_repeats != null) parts.push(`تكرار الجذر: ${toArabicDigits(w.root_repeats)}`);
                  if (w.rasm && w.rasm !== '-') parts.push(`الرسم: ${w.rasm}`);
                  if (w.location_url) parts.push(`الموضع: ${w.location_url}`);
                  return `
                    <div class="mushaf-clean-row">
                      <span class="mushaf-clean-word">${escapeHtml(w.text)}</span>
                      <span class="mushaf-clean-desc">${escapeHtml(parts.join(' • ') || '-')}</span>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : '';
            body.innerHTML = html || '<div style="text-align:center;padding:1.5rem;opacity:0.75;">لا تتوفر بيانات رسم أو إحصاء لهذه الآية.</div>';
            return;
          }
        }
        if (tab === 'tajweed') {
          const taj = (ab.enrichments && ab.enrichments.tajweed) || '';
          let html = `<div id="mushafTajweedRecordSlot"></div>`;
          html += `<div class="mushaf-sch-section-title">🎙️ أحكام التجويد في الآية</div>`;
          html += taj
            ? `<div class="mushaf-prose-box">${escapeHtml(taj)}</div>`
            : `<div class="mushaf-sim-card"><div class="mushaf-qiraah-line">يمكنك التبديل لوضع «🎨 التجويد الملوّن» من الشريط العلوي لرؤية التلوين الحرفي الكامل للآية.</div></div>`;
          body.innerHTML = html;
          if (typeof window.renderMushafTajweedRecordBox === 'function') {
            window.renderMushafTajweedRecordBox(selectedAyah);
          }
          return;
        }
      } catch (e) {
        body.innerHTML = '<div style="text-align:center;padding:1.5rem;color:#dc2626;">تعذر جلب البيانات من الباحث الموسوعي.</div>';
        return;
      }
    }

    if (tab === 'qiraat') {
      const tawjihAll = data.tawjih_qiraat || [];
      const findTawjihForWord = (wordTxt, surahNum, ayahNum) => {
        if (!wordTxt || !tawjihAll.length) return null;
        return tawjihAll.find(t =>
          (!surahNum || Number(t.surah) === Number(surahNum)) &&
          (!ayahNum || Number(t.ayah) === Number(ayahNum)) &&
          wordsMatchSmart(t.word, wordTxt)
        ) || null;
      };

      if (mushafState.qiraatSource === 'tawjih') {
        const tawjihFiltered = (scope === 'ayah' && selectedAyah)
          ? tawjihAll.filter(t => Number(t.surah) === Number(selectedAyah.surah) && Number(t.ayah) === Number(selectedAyah.ayah))
          : tawjihAll;
        if (!tawjihFiltered.length) {
          body.innerHTML = '<div style="text-align:center;padding:1.5rem;opacity:0.75;">لا توجد توجيهات قراءات مسجلة لهذا الموضع.</div>';
          return;
        }
        body.innerHTML = `
          <div class="mushaf-source-caption">المصدر: توجيه القراءات العشر (التعليل اللغوي والمعنوي)</div>
          <div class="mushaf-clean-list">
            ${tawjihFiltered.map(t => `
              <div class="mushaf-clean-row">
                <span class="mushaf-clean-word">${escapeHtml(t.word)}<br><small class="mushaf-root-tag">${escapeHtml(t.surah_name)} • ${toArabicDigits(t.ayah)}</small></span>
                <span class="mushaf-clean-desc">${escapeHtml(t.text)}</span>
              </div>
            `).join('')}
          </div>
        `;
        return;
      }
      if (mushafState.qiraatSource === 'osoul') {
        const osoul = (data.scholarly && data.scholarly.osoul) || [];
        if (osoul.length === 0) {
          body.innerHTML = '<div style="text-align:center;padding:1.8rem;opacity:0.75;">لا توجد أصول قراءات فرعية مسجلة لهذه الصفحة.</div>';
          return;
        }
        const rowsHtml = osoul.map(o => {
          const items = o.items || [];
          const contentHtml = items.length > 0
            ? items.map(it => `
                <div class="mushaf-osoul-entry">
                  <span class="mushaf-osoul-word">﴿${escapeHtml(it.word)}﴾</span>
                  <span class="mushaf-osoul-ayah">(${toArabicDigits(it.ayah)})</span>
                  <div class="mushaf-osoul-notes">${(it.notes || []).map(n => `<div>${escapeHtml(n)}</div>`).join('')}</div>
                </div>
              `).join('')
            : `<div class="mushaf-osoul-notes">${escapeHtml(o.value || '')}</div>`;
          return `
            <div class="mushaf-osoul-row">
              <div class="mushaf-osoul-key">${escapeHtml(o.key || '')}</div>
              <div class="mushaf-osoul-val">${contentHtml}</div>
            </div>
          `;
        }).join('');
        body.innerHTML = `
          <div class="mushaf-sch-section-title">📌 أصول القراءات في الصفحة</div>
          <div class="mushaf-osoul-table">${rowsHtml}</div>
        `;
        return;
      }

      if (mushafState.qiraatSource === 'hawamesh') {
        const hawameshRich = (data.scholarly && data.scholarly.hawamesh_rich) || [];
        const hawamesh = (data.scholarly && data.scholarly.hawamesh) || [];
        if (hawameshRich.length === 0 && hawamesh.length === 0) {
          body.innerHTML = '<div style="text-align:center;padding:1.8rem;opacity:0.75;">لا توجد هوامش وقف أو رسم مسجلة لهذه الصفحة.</div>';
          return;
        }
        if (hawameshRich.length > 0) {
          body.innerHTML = `
            <div class="mushaf-sch-section-title">📝 هوامش الوقف والرسم والأوجه</div>
            ${hawameshRich.map(cardLines => `
              <div class="mushaf-sim-card mushaf-hawamesh-card">
                ${(cardLines || []).map(lineRuns => `<div class="mushaf-hawamesh-line">${renderRichRuns(lineRuns)}</div>`).join('')}
              </div>
            `).join('')}
          `;
          return;
        }
        body.innerHTML = `
          <div class="mushaf-sch-section-title">📝 هوامش الوقف والرسم والأوجه</div>
          ${hawamesh.map(h => {
            const txt = typeof h === 'string' ? h : (h.text || '');
            return `<div class="mushaf-sim-card mushaf-hawamesh-card"><div class="mushaf-hawamesh-line" style="white-space:pre-line;">${escapeHtml(txt)}</div></div>`;
          }).join('')}
        `;
        return;
      }

      if (mushafState.qiraatSource === 'shawahed') {
        const shawahedRich = (data.scholarly && data.scholarly.shawahed_rich) || [];
        const shawahed = (data.scholarly && data.scholarly.shawahed) || [];
        let html = '';
        if (shawahedRich.length > 0) {
          html += `<div class="mushaf-sch-section-title">📜 شواهد الشاطبية (ش) والدرة المضية (د)</div>`;
          html += shawahedRich.map(sh => `
            <div class="mushaf-sim-card mushaf-shawahed-card">
              ${(sh.s || []).map(lineRuns => `<div class="mushaf-shahed-verse">${renderRichRuns(lineRuns)}</div>`).join('')}
              ${(sh.d || []).map(lineRuns => `<div class="mushaf-shahed-verse mushaf-shahed-durrah">${renderRichRuns(lineRuns)}</div>`).join('')}
            </div>
          `).join('');
        } else if (shawahed.length > 0) {
          html += `<div class="mushaf-sch-section-title">📜 شواهد الشاطبية (ش) والدرة المضية (د)</div>`;
          html += shawahed.map((sh, i) => `
            <div class="mushaf-sim-card mushaf-shawahed-card">
              <div class="mushaf-sim-card-head"><span>موضع الشاهد (${toArabicDigits(i + 1)})</span></div>
              ${(sh.shatibiyyah || []).map(line => `<div class="mushaf-shahed-verse">${escapeHtml(line)}</div>`).join('')}
              ${(sh.durrah || []).map(line => `<div class="mushaf-shahed-verse mushaf-shahed-durrah">${escapeHtml(line)}</div>`).join('')}
            </div>
          `).join('');
        }
        body.innerHTML = html || '<div style="text-align:center;padding:1.8rem;opacity:0.75;">لا توجد شواهد منظومة مسجلة في هذه الصفحة.</div>';
        return;
      }

      let html = '';
      const qListAll = data.qiraat || [];
      const qList = (scope === 'ayah' && selectedAyah)
        ? qListAll.filter(q => Number(q.surah) === Number(selectedAyah.surah) && Number(q.ayah) === Number(selectedAyah.ayah))
        : qListAll;
      const spots = data.hotspots || [];

      const renderEncyclopediaCards = (list) => {
        let out = '';
        for (const qAyah of list) {
          for (const it of (qAyah.items || [])) {
            const isMatch = mushafState.highlightedWord && wordsMatchSmart(it.word, mushafState.highlightedWord);
            const readingsHtml = (it.readings || []).map(r => `
              <div class="mushaf-qiraah-line">
                <div>${escapeHtml(r.text)}</div>
                ${r.riwayat && r.riwayat.length ? `<div class="mushaf-riwayat-tags">${r.riwayat.map(rw => `<span class="mushaf-riwayah-tag">${escapeHtml(rw)}</span>`).join('')}</div>` : ''}
              </div>
            `).join('');
            out += `
              <div class="mushaf-sim-card${isMatch ? ' highlighted-word' : ''}">
                <div class="mushaf-sim-card-head">
                  <span class="mushaf-qiraah-word-badge">﴿${escapeHtml(it.word)}﴾</span>
                  <span>${escapeHtml(qAyah.surah_name)} • آية ${toArabicDigits(qAyah.ayah)}</span>
                </div>
                ${readingsHtml}
                ${(() => {
                  const tw = findTawjihForWord(it.word, qAyah.surah, qAyah.ayah);
                  return tw ? `<div class="mushaf-tawjih-note"><strong>💡 توجيه القراءة:</strong> ${escapeHtml(tw.text)}</div>` : '';
                })()}
              </div>
            `;
          }
        }
        return out;
      };

      // 1. القائمة الموحدة لقراءات الصفحة بأسلوب مصحف الكويت الأصيل (بلا تكرار)
      if (spots.length > 0) {
        html += `<div class="mushaf-sch-section-title">🕌 القراءات العشر في الصفحة (${toArabicDigits(spots.length)} مواضع)</div>`;
        spots.forEach((sp, idx) => {
          const isSelected = mushafState.selectedHotspotIdx === idx;
          const richTitle = Array.isArray(sp.title_rich) && sp.title_rich.length > 0
            ? renderRichRuns(sp.title_rich)
            : `<span class="mushaf-qiraah-word-badge">﴿${escapeHtml(sp.word_text)}﴾</span>`;
          const richReadings = Array.isArray(sp.readings_rich) && sp.readings_rich.length > 0
            ? sp.readings_rich.map(rdRuns => `<div class="mushaf-kuwait-reading-line">${renderRichRuns(rdRuns)}</div>`).join('')
            : (sp.readings || []).map((rd, rIdx) => {
                const faceColorClass = rIdx % 2 === 0 ? 'mushaf-face-green' : 'mushaf-face-blue';
                return `<div class="mushaf-kuwait-reading-line"><span class="${faceColorClass}">${toArabicDigits(rIdx + 1)}.</span> ${escapeHtml(rd)}</div>`;
              }).join('');
          const tw = findTawjihForWord(sp.word_text, isSelected && selectedAyah ? selectedAyah.surah : null, isSelected && selectedAyah ? selectedAyah.ayah : null)
            || findTawjihForWord(sp.word_text, null, null);
          html += `
            <div id="mushafHotspotCard_${idx}" class="mushaf-sim-card mushaf-kuwait-qiraat-card${isSelected ? ' highlighted-word' : ''}">
              <div class="mushaf-kuwait-qiraat-head">${richTitle}</div>
              ${richReadings}
              ${tw ? `<div class="mushaf-tawjih-note"><strong>💡 توجيه القراءة:</strong> ${escapeHtml(tw.text)}</div>` : ''}
            </div>
          `;
        });
      }

      // 2. التفصيل الموسوعي للآية/الصفحة: مطوي اختيارياً عند وجود مصحف الكويت، وظاهر تلقائياً كبديل إن غابت نقاط الكويت
      if (qList.length > 0) {
        if (spots.length > 0) {
          html += `
            <details class="mushaf-enc-details" ontoggle="if(this.open){const el=this; setTimeout(()=>{try{el.scrollIntoView({behavior:'smooth',block:'nearest'});}catch(_){}},60);}">
              <summary class="mushaf-enc-summary">📖 التفصيل الموسوعي لقراءات الصفحة (${toArabicDigits(qList.length)} آية) ▾</summary>
              <div class="mushaf-enc-body">${renderEncyclopediaCards(qList)}</div>
            </details>
          `;
        } else {
          html += `<div class="mushaf-sch-section-title">🕌 أوجه القراءات العشر في الصفحة (${toArabicDigits(qList.length)} آية)</div>`;
          html += renderEncyclopediaCards(qList);
        }
      }

      body.innerHTML = html || '<div style="text-align:center;padding:2rem;opacity:0.75;">لا توجد فروق قرائية مسجلة في هذه الصفحة.</div>';
      if (mushafState.selectedHotspotIdx !== null) {
        const targetId = `mushafHotspotCard_${mushafState.selectedHotspotIdx}`;
        requestAnimationFrame(() => {
          document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      } else {
        body.scrollTop = 0;
      }
      return;
    }

    if (tab === 'mutashabihat') {
      const mList = data.mutashabihat_ayahs || [];
      if (mList.length === 0) {
        body.innerHTML = '<div style="text-align:center;padding:2rem;opacity:0.75;">لا توجد متشابهات مسجلة في هذه الصفحة.</div>';
        return;
      }
      body.innerHTML = `
        <div class="mushaf-sch-section-title">🔁 المتشابهات القرآنية في الصفحة (${mList.length} آية)</div>
        ${mList.map(a => `
          <div class="mushaf-sim-card">
            <div class="mushaf-sim-card-head">
              <span>سورة ${escapeHtml(a.surah_name)} • آية ${a.ayah}</span>
              <button type="button" class="mushaf-sim-jump-btn" onclick="openAyahMutashabihat(${a.surah}, ${a.ayah})">عرض ${a.similar_count} متشابه</button>
            </div>
            <div class="mushaf-sim-card-text">${escapeHtml(a.text)}</div>
          </div>
        `).join('')}
      `;
    }
  }

  function buildTajweedHtml(text, annotations) {
    if (!annotations || annotations.length === 0) return escapeHtml(text);
    const sorted = [...annotations]
      .filter(a => Array.isArray(a) && a.length >= 3 && a[0] >= 0 && a[1] > a[0] && a[0] < text.length)
      .sort((a, b) => a[0] - b[0]);

    let out = '';
    let cursor = 0;
    for (const [start, end, rule] of sorted) {
      const s = Math.max(start, cursor);
      const e = Math.min(end, text.length);
      if (s > cursor) out += escapeHtml(text.slice(cursor, s));
      if (e > s) {
        const title = RULE_ARABIC_NAMES[rule] || rule;
        out += `<span class="tj-${escapeHtml(rule)}" title="${escapeHtml(title)}">${escapeHtml(text.slice(s, e))}</span>`;
        cursor = e;
      }
    }
    if (cursor < text.length) out += escapeHtml(text.slice(cursor));
    return out;
  }

  async function renderTajweedPage() {
    const content = document.getElementById('mushafTajweedContent');
    const surahsTitle = document.getElementById('mushafTajweedSurahsTitle');
    const pageMeta = document.getElementById('mushafTajweedPageMeta');
    if (!content) return;

    content.style.setProperty('--mushaf-text-size', `${mushafState.textSize}rem`);
    content.innerHTML = '<div style="text-align:center;padding:2rem;font-family:Cairo,sans-serif;">جاري تحميل النص الملوّن بالتجويد...</div>';

    try {
      let data = mushafState.tajweedCache.get(mushafState.page);
      if (!data) {
        const res = await fetch(`/api/mushaf/page/${mushafState.page}/tajweed`);
        if (!res.ok) throw new Error('فشل تحميل التجويد');
        data = await res.json();
        mushafState.tajweedCache.set(mushafState.page, data);
      }
      if (surahsTitle) surahsTitle.textContent = (data.surahs || []).map(s => `سورة ${s.name_arabic}`).join(' • ') || 'القرآن الكريم';
      if (pageMeta) pageMeta.textContent = `صفحة ${data.page_number} • الجزء ${data.juz}`;

      let html = '';
      let lastSurah = null;
      for (const a of (data.ayahs || [])) {
        if (a.surah !== lastSurah) {
          if (a.ayah === 1 || lastSurah !== null) {
            html += `<div class="mushaf-surah-banner">سورة ${escapeHtml(a.surah_name)}</div>`;
          }
          lastSurah = a.surah;
        }
        const colored = buildTajweedHtml(a.text, a.annotations);
        const simBtn = a.similar_count > 0
          ? `<button type="button" class="mushaf-sim-chip" onclick="openAyahMutashabihat(${a.surah}, ${a.ayah})">🔁 ${a.similar_count}</button>`
          : '';
        const isTarget = Boolean(
          mushafState.targetAyah &&
          Number(a.ayah) === Number(mushafState.targetAyah) &&
          (!mushafState.targetSurah || Number(a.surah) === Number(mushafState.targetSurah))
        );
        const targetCls = isTarget ? ' is-target-ayah' : '';
        const rukuMark = a.is_ruku_end
        ? `<span class="mushaf-ruku-mark" title="نهاية الركوع ${a.surah_ruku_number || ''} من السورة (الركوع ${a.ruku_number || ''} في القرآن)">ع</span>`
        : '';
      html += `<span class="mushaf-ayah-inline${targetCls}" data-surah="${a.surah}" data-ayah="${a.ayah}">${colored}<span class="mushaf-ayah-num-badge">﴿${toArabicDigits(a.ayah)}﴾</span>${rukuMark}${simBtn} </span>`;
      }
      content.innerHTML = html;
      const targetEl = content.querySelector('.mushaf-ayah-inline.is-target-ayah');
      if (targetEl) {
        requestAnimationFrame(() => targetEl.scrollIntoView({ block: 'center', behavior: 'smooth' }));
      }
      updateStatusBar(data);
    } catch (e) {
      content.innerHTML = '<div style="text-align:center;padding:2rem;color:#dc2626;">تعذر تحميل وضع التجويد.</div>';
    }
  }

  function syncModeUi() {
    const isKuwait = mushafState.mode === 'kuwait';
    document.getElementById('btnMushafModeKuwait')?.classList.toggle('active', isKuwait);
    document.getElementById('btnMushafModeTajweed')?.classList.toggle('active', !isKuwait);
    document.getElementById('mushafKuwaitStage')?.classList.toggle('hidden', !isKuwait);
    document.getElementById('mushafTajweedStage')?.classList.toggle('hidden', isKuwait);
    document.getElementById('btnMushafMono')?.classList.toggle('hidden', !isKuwait);
    document.getElementById('btnMushafSpread')?.classList.toggle('hidden', !isKuwait);
    document.getElementById('btnMushafFontDown')?.classList.toggle('hidden', isKuwait);
    document.getElementById('btnMushafFontUp')?.classList.toggle('hidden', isKuwait);
    document.getElementById('btnMushafScholarlyToggle')?.classList.toggle('active-toggle', mushafState.drawerOpen);
  }

  async function renderCurrentView() {
    syncModeUi();
    if (mushafState.mode === 'kuwait') {
      await renderKuwaitPage();
    } else {
      await renderTajweedPage();
      if (mushafState.drawerOpen) {
        const kd = await fetchKuwaitPage(mushafState.page).catch(() => null);
        if (kd) renderScholarlyDrawerContent(kd);
      }
    }
  }

  async function openMushafViewer(options = {}) {
    const modal = document.getElementById('mushafFullViewerModal');
    if (!modal) return;

    const liveCtx = getLiveReadingContext();
    if (options.page != null) {
      mushafState.page = clampPage(options.page);
    } else if (liveCtx.page != null) {
      mushafState.page = liveCtx.page;
    }

    if (options.surah !== undefined || options.ayah !== undefined) {
      mushafState.targetSurah = options.surah ? Number(options.surah) : null;
      mushafState.targetSurahName = options.surahName || null;
      mushafState.targetAyah = options.ayah ? Number(options.ayah) : null;
    } else if (options.page == null && liveCtx.ayah != null) {
      mushafState.targetSurah = liveCtx.surah;
      mushafState.targetSurahName = liveCtx.surahName;
      mushafState.targetAyah = liveCtx.ayah;
    }

    if (options.mode === 'kuwait' || options.mode === 'tajweed') {
      mushafState.mode = options.mode;
    }

    mushafState.isOpen = true;
    modal.classList.remove('hidden');
    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    if (typeof window.tibyanSyncModalScrollLock === 'function') window.tibyanSyncModalScrollLock();

    applyPaperAndMono();
    await ensureMushafSurahsCatalog();
    await renderCurrentView();
  }

  function closeMushafViewer() {
    const modal = document.getElementById('mushafFullViewerModal');
    if (!modal) return;
    mushafState.isOpen = false;
    modal.classList.add('hidden');
    modal.hidden = true;
    modal.setAttribute('aria-hidden', 'true');
    if (typeof window.tibyanSyncModalScrollLock === 'function') window.tibyanSyncModalScrollLock();
  }

  async function setMushafViewerMode(mode) {
    if (mode !== 'kuwait' && mode !== 'tajweed') return;
    mushafState.mode = mode;
    await renderCurrentView();
  }

  async function goToMushafPage(pageVal) {
    mushafState.page = clampPage(pageVal);
    mushafState.selectedHotspotIdx = null;
    mushafState.highlightedWord = null;
    await renderCurrentView();
  }

  async function stepMushafPage(delta) {
    const step = (mushafState.mode === 'kuwait' && mushafState.spreadMode && !mushafState.drawerOpen && window.innerWidth > 900) ? delta * 2 : delta;
    await goToMushafPage(mushafState.page + step);
  }

  async function toggleMushafSpreadMode() {
    mushafState.spreadMode = !mushafState.spreadMode;
    if (mushafState.spreadMode && mushafState.drawerOpen) {
      mushafState.drawerOpen = false;
      document.getElementById('mushafScholarlyDrawer')?.classList.add('hidden');
    }
    await renderCurrentView();
  }

  function toggleKuwaitMonochrome() {
    mushafState.monoMode = !mushafState.monoMode;
    applyPaperAndMono();
  }

  function setMushafPaperTheme(paperId) {
    mushafState.paper = MUSHAF_PAPER_CONFIG[paperId] ? paperId : 'cream';
    applyPaperAndMono();
    closeMushafPaperPopover();
  }

  function toggleMushafPaperPopover(ev) {
    if (ev) ev.stopPropagation();
    const pop = document.getElementById('mushafPaperPopover');
    const btn = document.getElementById('btnMushafPaperToggle');
    if (!pop) return;
    const willOpen = pop.classList.contains('hidden');
    pop.classList.toggle('hidden', !willOpen);
    if (btn) btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  }

  function closeMushafPaperPopover() {
    const pop = document.getElementById('mushafPaperPopover');
    const btn = document.getElementById('btnMushafPaperToggle');
    if (pop) pop.classList.add('hidden');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function cycleMushafPaperTheme() {
    const order = ['cream', 'light', 'sage', 'dark', 'charcoal', 'warm-night'];
    mushafState.paper = order[(order.indexOf(mushafState.paper) + 1) % order.length];
    applyPaperAndMono();
  }

  document.addEventListener('click', (ev) => {
    const wrap = document.getElementById('mushafPaperPickerWrap');
    if (wrap && !wrap.contains(ev.target)) closeMushafPaperPopover();
  });

  function adjustMushafTextSize(delta) {
    mushafState.textSize = Math.max(1.2, Math.min(2.8, Math.round((mushafState.textSize + delta) * 100) / 100));
    try { localStorage.setItem('tibyan_mushaf_text_size', String(mushafState.textSize)); } catch (e) {}
    const content = document.getElementById('mushafTajweedContent');
    if (content) content.style.setProperty('--mushaf-text-size', `${mushafState.textSize}rem`);
  }

  async function toggleMushafScholarlyDrawer() {
    mushafState.drawerOpen = !mushafState.drawerOpen;
    const drawer = document.getElementById('mushafScholarlyDrawer');
    if (drawer) drawer.classList.toggle('hidden', !mushafState.drawerOpen);
    if (mushafState.drawerOpen && mushafState.spreadMode) {
      mushafState.spreadMode = false;
    }
    await renderCurrentView();
  }

  async function closeMushafScholarlyDrawer() {
    mushafState.drawerOpen = false;
    document.getElementById('mushafScholarlyDrawer')?.classList.add('hidden');
    await renderCurrentView();
  }

  async function setMushafDrawerScope(scope) {
    if (scope !== 'ayah' && scope !== 'surah' && scope !== 'page') return;
    mushafState.drawerScope = scope;
    const data = await fetchKuwaitPage(mushafState.page).catch(() => null);
    if (data) await renderScholarlyDrawerContent(data);
  }

  async function setMushafSubSource(source) {
    if (mushafState.drawerTab === 'tafsir') mushafState.tafsirSource = source;
    else if (mushafState.drawerTab === 'lang') mushafState.langSource = source;
    else if (mushafState.drawerTab === 'qiraat') mushafState.qiraatSource = source;
    const data = await fetchKuwaitPage(mushafState.page).catch(() => null);
    if (data) await renderScholarlyDrawerContent(data);
  }

  async function setMushafDrawerTab(tab) {
    if (tab === 'shawahed') {
      mushafState.drawerTab = 'qiraat';
      mushafState.qiraatSource = 'shawahed';
    } else if (tab === 'gharib') {
      mushafState.drawerTab = 'lang';
      mushafState.langSource = 'gharib';
    } else {
      mushafState.drawerTab = tab;
    }
    mushafState.drawerOpen = true;
    document.getElementById('mushafScholarlyDrawer')?.classList.remove('hidden');
    syncModeUi();
    const data = await fetchKuwaitPage(mushafState.page).catch(() => null);
    if (data) await renderScholarlyDrawerContent(data);
  }

  async function onKuwaitHotspotClick(idx) {
    const data = await fetchKuwaitPage(mushafState.page).catch(() => null);
    const sp = data && data.hotspots && data.hotspots[idx];
    mushafState.selectedHotspotIdx = idx;
    mushafState.highlightedWord = sp ? sp.word_text : null;

    // تحديث الآية المعنية بدقة ثنائية الأبعاد (الاحتواء المباشر ثم عزل السطر ثم المسافة الموزونة عمودياً)
    if (sp && data && Array.isArray(data.ayah_coords)) {
      const hx1 = (sp.x / KUWAIT_BASE_W) * AYAH_BASE_W;
      const hy1 = (sp.y / KUWAIT_BASE_H) * AYAH_BASE_H;
      const hx2 = ((sp.x + sp.w) / KUWAIT_BASE_W) * AYAH_BASE_W;
      const hy2 = ((sp.y + sp.h) / KUWAIT_BASE_H) * AYAH_BASE_H;
      const cx = (hx1 + hx2) / 2;
      const cy = (hy1 + hy2) / 2;

      let matchedAyah = null;
      let bestOverlap = 0;

      // المرحلة 1: الاحتواء الدقيق أو أكبر مساحة تقاطع ثنائي الأبعاد
      for (const a of data.ayah_coords) {
        if (!Array.isArray(a.segs)) continue;
        for (const seg of a.segs) {
          const sx1 = seg.x, sy1 = seg.y, sx2 = seg.x + seg.w, sy2 = seg.y + seg.h;
          const ix = Math.max(0, Math.min(hx2, sx2) - Math.max(hx1, sx1));
          const iy = Math.max(0, Math.min(hy2, sy2) - Math.max(hy1, sy1));
          const area = ix * iy;
          if (area > bestOverlap) {
            bestOverlap = area;
            matchedAyah = a;
          }
        }
      }

      // المرحلة 2: عزل مقاطع نفس السطر ثم اختيار الأقرب أفقياً
      if (!matchedAyah) {
        let bestDx = Infinity;
        for (const a of data.ayah_coords) {
          if (!Array.isArray(a.segs)) continue;
          for (const seg of a.segs) {
            const segMidY = seg.y + seg.h / 2;
            const lineTol = Math.max(seg.h * 0.65, 22);
            if (Math.abs(cy - segMidY) <= lineTol) {
              const dx = Math.max(seg.x - cx, 0, cx - (seg.x + seg.w));
              if (dx < bestDx) {
                bestDx = dx;
                matchedAyah = a;
              }
            }
          }
        }
      }

      // المرحلة 3 (Fallback): أقل مسافة صندوق موزونة عمودياً (ترجيح السطر × 4)
      if (!matchedAyah) {
        let bestScore = Infinity;
        for (const a of data.ayah_coords) {
          if (!Array.isArray(a.segs)) continue;
          for (const seg of a.segs) {
            const dx = Math.max(seg.x - cx, 0, cx - (seg.x + seg.w));
            const dy = Math.max(seg.y - cy, 0, cy - (seg.y + seg.h));
            const score = dx * dx + (dy * 4) * (dy * 4);
            if (score < bestScore) {
              bestScore = score;
              matchedAyah = a;
            }
          }
        }
      }

      if (matchedAyah) {
        mushafState.targetSurah = Number(matchedAyah.surah);
        mushafState.targetSurahName = null;
        mushafState.targetAyah = Number(matchedAyah.ayah);
      }
    }

    mushafState.drawerTab = 'qiraat';
    mushafState.qiraatSource = 'qiraat';
    mushafState.drawerOpen = true;
    mushafState.spreadMode = false;
    document.getElementById('mushafScholarlyDrawer')?.classList.remove('hidden');
    await renderCurrentView();
  }

  async function onKuwaitAyahClick(surah, ayah) {
    mushafState.targetSurah = Number(surah);
    mushafState.targetSurahName = null;
    mushafState.targetAyah = Number(ayah);
    mushafState.selectedHotspotIdx = null;
    mushafState.highlightedWord = null;
    mushafState.drawerOpen = true;
    mushafState.spreadMode = false;
    document.getElementById('mushafScholarlyDrawer')?.classList.remove('hidden');
    await renderCurrentView();
  }

  async function stepSelectedAyah(delta) {
    const data = await fetchKuwaitPage(mushafState.page).catch(() => null);
    const ayahs = (data && data.ayahs) || [];
    if (!ayahs.length) return;
    const targetSid = resolveTargetSurahId(data);
    let idx = ayahs.findIndex(a =>
      Number(a.ayah) === Number(mushafState.targetAyah) &&
      (!targetSid || Number(a.surah) === targetSid)
    );
    if (idx < 0) idx = 0;
    const nextIdx = idx + delta;
    if (nextIdx >= 0 && nextIdx < ayahs.length) {
      const nextAyah = ayahs[nextIdx];
      mushafState.targetSurah = Number(nextAyah.surah);
      mushafState.targetSurahName = nextAyah.surah_name;
      mushafState.targetAyah = Number(nextAyah.ayah);
      mushafState.selectedHotspotIdx = null;
      mushafState.highlightedWord = null;
      await renderCurrentView();
    } else if (delta > 0 && mushafState.page < 604) {
      mushafState.page += 1;
      const nextData = await fetchKuwaitPage(mushafState.page).catch(() => null);
      const first = nextData && nextData.ayahs && nextData.ayahs[0];
      if (first) {
        mushafState.targetSurah = Number(first.surah);
        mushafState.targetSurahName = first.surah_name;
        mushafState.targetAyah = Number(first.ayah);
      }
      await renderCurrentView();
    } else if (delta < 0 && mushafState.page > 1) {
      mushafState.page -= 1;
      const prevData = await fetchKuwaitPage(mushafState.page).catch(() => null);
      const prevAyahs = (prevData && prevData.ayahs) || [];
      const last = prevAyahs[prevAyahs.length - 1];
      if (last) {
        mushafState.targetSurah = Number(last.surah);
        mushafState.targetSurahName = last.surah_name;
        mushafState.targetAyah = Number(last.ayah);
      }
      await renderCurrentView();
    }
  }

  async function openAyahMutashabihat(surah, ayah) {
    mushafState.drawerOpen = true;
    mushafState.drawerTab = 'mutashabihat';
    mushafState.spreadMode = false;
    const drawer = document.getElementById('mushafScholarlyDrawer');
    const title = document.getElementById('mushafDrawerTitle');
    const body = document.getElementById('mushafDrawerBody');
    if (drawer) drawer.classList.remove('hidden');
    syncModeUi();
    document.querySelectorAll('.mushaf-dtab').forEach(btn => btn.classList.toggle('active', btn.dataset.tab === 'mutashabihat'));
    if (title) title.textContent = `🔁 متشابهات الآية (${surah}:${ayah})`;
    if (body) body.innerHTML = '<div style="text-align:center;padding:1.5rem;">جاري جلب المتشابهات...</div>';

    try {
      const res = await fetch(`/api/mushaf/mutashabihat/${surah}/${ayah}`);
      if (!res.ok) throw new Error('تعذر الجلب');
      const data = await res.json();
      if (title) title.textContent = `🔁 متشابهات ${data.source.surah_name} (${data.source.ayah})`;

      const phrases = Array.isArray(data.phrase_mutashabihat) ? data.phrase_mutashabihat : [];
      const matches = Array.isArray(data.matches) ? data.matches : [];
      const ruku = data.ruku || null;

      const highlightWords = (text, sIdx, eIdx) => {
        const words = String(text || '').split(/\s+/).filter(Boolean);
        return words.map((w, i) => {
          const safe = escapeHtml(w);
          return (i >= sIdx && i <= eIdx) ? `<mark class="mushaf-phrase-mark">${safe}</mark>` : safe;
        }).join(' ');
      };

      const rukuHtml = ruku ? `
        <div class="mushaf-ruku-info-pill ${ruku.is_ruku_end ? 'is-end' : ''}">
          <span class="mushaf-ruku-mini">ع</span>
          <span>الركوع ${toArabicDigits(ruku.surah_ruku_number)} من السورة (الآيات ${toArabicDigits(ruku.start_ayah)}–${toArabicDigits(ruku.end_ayah)})</span>
          ${ruku.is_ruku_end ? '<span class="mushaf-ending-badge">نهاية مقطع موضوعي</span>' : ''}
        </div>
      ` : '';

      if (phrases.length === 0 && matches.length === 0) {
        if (body) body.innerHTML = `${rukuHtml}<div style="text-align:center;padding:1.5rem;opacity:0.75;">لا توجد متشابهات مسجلة لهذه الآية.</div>`;
        return;
      }

      const defaultSub = phrases.length > 0 ? 'phrases' : 'ayahs';
      let html = `
        <button type="button" class="mushaf-sim-jump-btn" style="align-self:flex-start;" onclick="setMushafDrawerTab('mutashabihat')">↩ العودة لمتشابهات الصفحة</button>
        ${rukuHtml}
        <div class="mushaf-sim-card" style="border-color:#047857;">
          <div class="mushaf-sim-card-head">
            <span>الآية الحالية: ${escapeHtml(data.source.surah_name)} • آية ${toArabicDigits(data.source.ayah)}</span>
            <span>صفحة ${toArabicDigits(data.source.page)}</span>
          </div>
          <div class="mushaf-sim-card-text">${escapeHtml(data.source.text)}</div>
        </div>
        <div class="mushaf-mut-subtabs" role="tablist">
          <button type="button" class="mushaf-mut-subtab ${defaultSub === 'phrases' ? 'active' : ''}" data-mut-sub="phrases" onclick="switchMushafMutSubtab(this, 'phrases')">
            متشابهات العبارات (${toArabicDigits(phrases.length)})
          </button>
          <button type="button" class="mushaf-mut-subtab ${defaultSub === 'ayahs' ? 'active' : ''}" data-mut-sub="ayahs" onclick="switchMushafMutSubtab(this, 'ayahs')">
            متشابهات الآيات (${toArabicDigits(matches.length)})
          </button>
        </div>
      `;

      // تبويب متشابهات العبارات
      html += `<div class="mushaf-mut-pane" data-mut-pane="phrases" style="${defaultSub === 'phrases' ? '' : 'display:none;'}">`;
      if (phrases.length === 0) {
        html += `<div style="text-align:center;padding:1.25rem;opacity:0.75;">لا توجد عبارات متكررة مسجلة لهذه الآية.</div>`;
      } else {
        for (const p of phrases) {
          html += `
            <div class="mushaf-sim-card mushaf-phrase-card">
              <div class="mushaf-sim-card-head">
                <span class="mushaf-phrase-title">«${escapeHtml(p.phrase_text)}»</span>
                <span style="display:inline-flex;gap:0.35rem;align-items:center;">
                  ${p.is_ending ? '<span class="mushaf-ending-badge">خاتمة آية</span>' : ''}
                  <span class="mushaf-phrase-count">${toArabicDigits(p.occurrences_count)} مواضع</span>
                </span>
              </div>
              <div class="mushaf-phrase-matches">
                ${(p.other_verses || []).map(ov => `
                  <div class="mushaf-phrase-match-row">
                    <div class="mushaf-sim-card-head" style="margin-bottom:0.2rem;">
                      <span>سورة ${escapeHtml(ov.surah_name)} • آية ${toArabicDigits(ov.ayah)}</span>
                      <button type="button" class="mushaf-sim-jump-btn" onclick="goToMushafPage(${ov.page})">صفحة ${toArabicDigits(ov.page)}</button>
                    </div>
                    <div class="mushaf-sim-card-text" style="font-size:1.08rem;">${highlightWords(ov.text, ov.start_word, ov.end_word)}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
        }
      }
      html += `</div>`;

      // تبويب متشابهات الآيات
      html += `<div class="mushaf-mut-pane" data-mut-pane="ayahs" style="${defaultSub === 'ayahs' ? '' : 'display:none;'}">`;
      if (matches.length === 0) {
        html += `<div style="text-align:center;padding:1.25rem;opacity:0.75;">لا توجد آيات متشابهة مسجلة.</div>`;
      } else {
        for (const m of matches) {
          const reasonPills = (m.reasons || []).length > 0
            ? `<div class="mushaf-reason-pills">${m.reasons.map(r => `<span class="mushaf-reason-pill">${escapeHtml(r)}</span>`).join('')}</div>`
            : '';
          html += `
            <div class="mushaf-sim-card">
              <div class="mushaf-sim-card-head">
                <span>سورة ${escapeHtml(m.surah_name)} • آية ${toArabicDigits(m.ayah)}</span>
                <button type="button" class="mushaf-sim-jump-btn" onclick="goToMushafPage(${m.page})">انتقال لصفحة ${toArabicDigits(m.page)}</button>
              </div>
              <div class="mushaf-sim-card-text">${escapeHtml(m.text)}</div>
              ${reasonPills}
            </div>
          `;
        }
      }
      html += `</div>`;

      if (body) body.innerHTML = html;
    } catch (e) {
      if (body) body.innerHTML = '<div style="text-align:center;padding:1.5rem;color:#dc2626;">تعذر تحميل المتشابهات.</div>';
    }
  }

  window.switchMushafMutSubtab = function switchMushafMutSubtab(btn, target) {
    const container = btn ? btn.closest('.mushaf-drawer-body') : null;
    if (!container) return;
    container.querySelectorAll('.mushaf-mut-subtab').forEach(b => b.classList.toggle('active', b.dataset.mutSub === target));
    container.querySelectorAll('.mushaf-mut-pane').forEach(p => {
      p.style.display = (p.dataset.mutPane === target) ? '' : 'none';
    });
  };

  function openMushafViewerFromLiveAyah() {
    const liveCtx = getLiveReadingContext();
    openMushafViewer({
      page: liveCtx.page || 1,
      surah: liveCtx.surah,
      surahName: liveCtx.surahName,
      ayah: liveCtx.ayah,
      mode: mushafState.mode || 'kuwait',
    });
  }

  document.addEventListener('keydown', (e) => {
    if (!mushafState.isOpen) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) {
      if (e.key === 'Escape') closeMushafViewer();
      return;
    }
    if (e.key === 'Escape') closeMushafViewer();
    else if (e.key === 'ArrowLeft') { e.preventDefault(); stepMushafPage(1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); stepMushafPage(-1); }
  });

  document.addEventListener('touchstart', (e) => {
    if (!mushafState.isOpen || !e.touches || e.touches.length !== 1) return;
    mushafState.touchStartX = e.touches[0].clientX;
  }, { passive: true });

  document.addEventListener('touchend', (e) => {
    if (!mushafState.isOpen || mushafState.touchStartX === null || !e.changedTouches || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - mushafState.touchStartX;
    mushafState.touchStartX = null;
    if (Math.abs(dx) > 65) stepMushafPage(dx > 0 ? 1 : -1);
  }, { passive: true });

  function renderMushafTajweedRecordBox(selectedAyah) {
    const slot = document.getElementById('mushafTajweedRecordSlot');
    if (!slot || !selectedAyah) return;
    const quickChips = ['لحن جلي', 'تقصير المد', 'الغنة', 'الإخفاء/الإدغام', 'القلقلة', 'التفخيم والترقيق', 'الوقف والابتداء'];
    const wordCtx = mushafState.highlightedWord ? ` • كلمة: ﴿${escapeHtml(mushafState.highlightedWord)}﴾` : '';
    slot.innerHTML = `
      <div class="mushaf-record-card">
        <div class="mushaf-pinned-meta">
          <span>🎯 رصد تجويدي على سورة ${escapeHtml(selectedAyah.surah_name)} (${toArabicDigits(selectedAyah.ayah)})</span>
          <span>${wordCtx}</span>
        </div>
        <div class="mushaf-record-chips">
          ${quickChips.map(c => `<button type="button" class="mushaf-record-chip" onclick="appendMushafTajweedChip('${c}')">+ ${c}</button>`).join('')}
        </div>
        <textarea id="mushafSheikhNoteInput" class="mushaf-record-textarea" placeholder="اكتب أو أملِ ملاحظة الشيخ على هذه الآية..."></textarea>
        <div id="mushafVoiceToolsSlot" class="mushaf-record-actions"></div>
        <div class="mushaf-record-actions">
          <button type="button" class="mushaf-record-save-btn" onclick="saveMushafNoteToSession(${selectedAyah.surah}, '${escapeHtml(selectedAyah.surah_name)}', ${selectedAyah.ayah})">💾 إضافة لسجل الجلسة</button>
          <span id="mushafRecordStatus" class="mushaf-record-status"></span>
        </div>
      </div>
    `;
    if (typeof window.renderMushafVoiceTools === 'function') {
      window.renderMushafVoiceTools(selectedAyah);
    }
  }

  function appendMushafTajweedChip(label) {
    const inp = document.getElementById('mushafSheikhNoteInput');
    if (!inp) return;
    const cur = inp.value.trim();
    inp.value = cur ? `${cur}، ${label}` : label;
    inp.focus();
  }

  function saveMushafNoteToSession(surah, surahName, ayah) {
    const inp = document.getElementById('mushafSheikhNoteInput');
    const status = document.getElementById('mushafRecordStatus');
    const note = inp ? inp.value.trim() : '';
    if (!note) {
      if (status) status.textContent = 'اكتب ملاحظة أولاً.';
      return;
    }
    const targetArea = document.getElementById('tajweedErrorsArea');
    const wordPart = mushafState.highlightedWord ? ` - كلمة «${mushafState.highlightedWord}»` : '';
    const entry = `[سورة ${surahName} آية ${ayah}${wordPart}: ${note}]`;
    if (targetArea) {
      const prev = targetArea.value.trim();
      targetArea.value = prev ? `${prev} | ${entry}` : entry;
      targetArea.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (inp) inp.value = '';
    if (status) status.textContent = '✓ أُضيفت لسجل الجلسة';
    if (typeof window.showToast === 'function') {
      window.showToast('تم رصد الملاحظة التجويدية في سجل الجلسة', 'success');
    }
  }

  // ========================================================================
  // أدوات الصوت المحلية (الإملاء الصوتي + تسجيل تصحيح صوتي للآية في IndexedDB)
  // ========================================================================
  let activeSpeechRec = null;
  let activeMediaRec = null;
  let activeVoiceUrl = null;

  function openVoiceDb() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('IndexedDB غير مدعوم'));
      const req = indexedDB.open('tibyan-mushaf-voice', 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains('notes')) {
          req.result.createObjectStore('notes');
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveVoiceNoteBlob(key, blob) {
    const db = await openVoiceDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('notes', 'readwrite');
      tx.objectStore('notes').put(blob, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function loadVoiceNoteBlob(key) {
    const db = await openVoiceDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('notes', 'readonly');
      const req = tx.objectStore('notes').get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function deleteVoiceNoteBlob(key) {
    const db = await openVoiceDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('notes', 'readwrite');
      tx.objectStore('notes').delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function renderMushafVoiceTools(selectedAyah) {
    const slot = document.getElementById('mushafVoiceToolsSlot');
    if (!slot || !selectedAyah) return;
    const key = `${selectedAyah.surah}:${selectedAyah.ayah}`;
    const hasSpeech = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
    const hasRec = Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);

    let html = '';
    if (hasSpeech) {
      html += `<button type="button" id="btnMushafDictate" class="mushaf-voice-btn${activeSpeechRec ? ' is-active' : ''}" onclick="toggleMushafDictation()">🎤 ${activeSpeechRec ? 'إيقاف الإملاء' : 'إملاء صوتي'}</button>`;
    }
    if (hasRec) {
      html += `<button type="button" id="btnMushafVoiceRec" class="mushaf-voice-btn${activeMediaRec ? ' is-active' : ''}" onclick="toggleMushafVoiceRecord('${key}')">⏺️ ${activeMediaRec ? 'إيقاف التسجيل' : 'تسجيل تصحيح صوتي'}</button>`;
    }
    html += `<div id="mushafVoicePlayerWrap" class="mushaf-voice-player hidden"></div>`;
    slot.innerHTML = html;

    try {
      const blob = await loadVoiceNoteBlob(key);
      const wrap = document.getElementById('mushafVoicePlayerWrap');
      if (blob && wrap) {
        if (activeVoiceUrl) URL.revokeObjectURL(activeVoiceUrl);
        activeVoiceUrl = URL.createObjectURL(blob);
        wrap.classList.remove('hidden');
        wrap.innerHTML = `
          <audio controls src="${activeVoiceUrl}"></audio>
          <button type="button" class="mushaf-voice-btn" onclick="removeMushafVoiceNote('${key}')" title="حذف التسجيل">✕</button>
        `;
      }
    } catch (e) {}
  }

  function toggleMushafDictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const status = document.getElementById('mushafRecordStatus');
    const inp = document.getElementById('mushafSheikhNoteInput');
    if (!SR) {
      if (status) status.textContent = 'الإملاء الصوتي غير متاح في هذا المتصفح.';
      return;
    }
    if (activeSpeechRec) {
      activeSpeechRec.stop();
      activeSpeechRec = null;
      const btn = document.getElementById('btnMushafDictate');
      if (btn) { btn.classList.remove('is-active'); btn.textContent = '🎤 إملاء صوتي'; }
      return;
    }
    const rec = new SR();
    rec.lang = 'ar-SA';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (ev) => {
      if (!inp) return;
      let added = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) added += ev.results[i][0].transcript + ' ';
      }
      if (added.trim()) {
        const cur = inp.value.trim();
        inp.value = cur ? `${cur} ${added.trim()}` : added.trim();
      }
    };
    rec.onerror = () => {
      activeSpeechRec = null;
      if (status) status.textContent = 'تعذر الإملاء الصوتي (تحقق من إذن الميكروفون).';
    };
    rec.onend = () => {
      activeSpeechRec = null;
      const btn = document.getElementById('btnMushafDictate');
      if (btn) { btn.classList.remove('is-active'); btn.textContent = '🎤 إملاء صوتي'; }
    };
    activeSpeechRec = rec;
    rec.start();
    const btn = document.getElementById('btnMushafDictate');
    if (btn) { btn.classList.add('is-active'); btn.textContent = '🎤 إيقاف الإملاء'; }
    if (status) status.textContent = 'جاري الاستماع للإملاء...';
  }

  async function toggleMushafVoiceRecord(key) {
    const status = document.getElementById('mushafRecordStatus');
    if (activeMediaRec) {
      activeMediaRec.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks = [];
      const mr = new MediaRecorder(stream);
      activeMediaRec = mr;
      const btn = document.getElementById('btnMushafVoiceRec');
      if (btn) { btn.classList.add('is-active'); btn.textContent = '⏺️ إيقاف التسجيل'; }
      if (status) status.textContent = 'جاري تسجيل التصحيح الصوتي...';

      mr.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        activeMediaRec = null;
        const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        await saveVoiceNoteBlob(key, blob);
        const [s, a] = key.split(':').map(Number);
        await renderMushafVoiceTools({ surah: s, ayah: a });
        if (status) status.textContent = '✓ تم حفظ التسجيل الصوتي محلياً';
      };
      mr.start();
    } catch (e) {
      activeMediaRec = null;
      if (status) status.textContent = 'تعذر الوصول للميكروفون.';
    }
  }

  async function removeMushafVoiceNote(key) {
    await deleteVoiceNoteBlob(key).catch(() => {});
    const [s, a] = key.split(':').map(Number);
    await renderMushafVoiceTools({ surah: s, ayah: a });
  }

  window.renderMushafVoiceTools = renderMushafVoiceTools;
  window.toggleMushafDictation = toggleMushafDictation;
  window.toggleMushafVoiceRecord = toggleMushafVoiceRecord;
  window.removeMushafVoiceNote = removeMushafVoiceNote;

  window.renderMushafTajweedRecordBox = renderMushafTajweedRecordBox;
  window.appendMushafTajweedChip = appendMushafTajweedChip;
  window.saveMushafNoteToSession = saveMushafNoteToSession;

  window.openMushafViewer = openMushafViewer;
  window.openMushafViewerFromLiveAyah = openMushafViewerFromLiveAyah;
  window.closeMushafViewer = closeMushafViewer;
  window.setMushafViewerMode = setMushafViewerMode;
  window.goToMushafPage = goToMushafPage;
  window.stepMushafPage = stepMushafPage;
  window.onMushafSurahSelectChange = onMushafSurahSelectChange;
  window.onMushafAyahSelectChange = onMushafAyahSelectChange;
  window.toggleMushafSpreadMode = toggleMushafSpreadMode;
  window.toggleKuwaitMonochrome = toggleKuwaitMonochrome;
  window.cycleMushafPaperTheme = cycleMushafPaperTheme;
  window.setMushafPaperTheme = setMushafPaperTheme;
  window.toggleMushafPaperPopover = toggleMushafPaperPopover;
  window.closeMushafPaperPopover = closeMushafPaperPopover;
  window.adjustMushafTextSize = adjustMushafTextSize;
  window.toggleMushafScholarlyDrawer = toggleMushafScholarlyDrawer;
  window.closeMushafScholarlyDrawer = closeMushafScholarlyDrawer;
  window.setMushafDrawerTab = setMushafDrawerTab;
  window.setMushafDrawerScope = setMushafDrawerScope;
  window.setMushafSubSource = setMushafSubSource;
  window.onKuwaitHotspotClick = onKuwaitHotspotClick;
  window.onKuwaitAyahClick = onKuwaitAyahClick;
  window.stepSelectedAyah = stepSelectedAyah;
  window.openAyahMutashabihat = openAyahMutashabihat;
})();
