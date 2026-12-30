/* =====================================================================
   موسوعة الباحث القرآني الكبرى والتفاسير (quran_albahes.db)
   الجامع في التفسير وعلوم الآية وغريب المفردات والتحليل الصرفي
   ===================================================================== */
const albahesState = {
  currentSurah: 1,
  currentAyah: 1,
  currentData: null,
  selectedWordIndex: 0,
  selectedTafsir: 'mukhtasar'
};
const QURAN_SURAHS_LIST = [
  { no: 1, name: "الفاتحة", ayahs: 7 }, { no: 2, name: "البقرة", ayahs: 286 }, { no: 3, name: "آل عمران", ayahs: 200 },
  { no: 4, name: "النساء", ayahs: 176 }, { no: 5, name: "المائدة", ayahs: 120 }, { no: 6, name: "الأنعام", ayahs: 165 },
  { no: 7, name: "الأعراف", ayahs: 206 }, { no: 8, name: "الأنفال", ayahs: 75 }, { no: 9, name: "التوبة", ayahs: 129 },
  { no: 10, name: "يونس", ayahs: 109 }, { no: 11, name: "هود", ayahs: 123 }, { no: 12, name: "يوسف", ayahs: 111 },
  { no: 13, name: "الرعد", ayahs: 43 }, { no: 14, name: "إبراهيم", ayahs: 52 }, { no: 15, name: "الحجر", ayahs: 99 },
  { no: 16, name: "النحل", ayahs: 128 }, { no: 17, name: "الإسراء", ayahs: 111 }, { no: 18, name: "الكهف", ayahs: 110 },
  { no: 19, name: "مريم", ayahs: 98 }, { no: 20, name: "طه", ayahs: 135 }, { no: 21, name: "الأنبياء", ayahs: 112 },
  { no: 22, name: "الحج", ayahs: 78 }, { no: 23, name: "المؤمنون", ayahs: 118 }, { no: 24, name: "النور", ayahs: 64 },
  { no: 25, name: "الفرقان", ayahs: 77 }, { no: 26, name: "الشعراء", ayahs: 227 }, { no: 27, name: "النمل", ayahs: 93 },
  { no: 28, name: "القصص", ayahs: 88 }, { no: 29, name: "العنكبوت", ayahs: 69 }, { no: 30, name: "الروم", ayahs: 60 },
  { no: 31, name: "لقمان", ayahs: 34 }, { no: 32, name: "السجدة", ayahs: 30 }, { no: 33, name: "الأحزاب", ayahs: 73 },
  { no: 34, name: "سبأ", ayahs: 54 }, { no: 35, name: "فاطر", ayahs: 45 }, { no: 36, name: "يس", ayahs: 83 },
  { no: 37, name: "الصافات", ayahs: 182 }, { no: 38, name: "ص", ayahs: 88 }, { no: 39, name: "الزمر", ayahs: 75 },
  { no: 40, name: "غافر", ayahs: 85 }, { no: 41, name: "فصلت", ayahs: 54 }, { no: 42, name: "الشورى", ayahs: 53 },
  { no: 43, name: "الزخرف", ayahs: 89 }, { no: 44, name: "الدخان", ayahs: 59 }, { no: 45, name: "الجاثية", ayahs: 37 },
  { no: 46, name: "الأحقاف", ayahs: 35 }, { no: 47, name: "محمد", ayahs: 38 }, { no: 48, name: "الفتح", ayahs: 29 },
  { no: 49, name: "الحجرات", ayahs: 18 }, { no: 50, name: "ق", ayahs: 45 }, { no: 51, name: "الذاريات", ayahs: 60 },
  { no: 52, name: "الطور", ayahs: 49 }, { no: 53, name: "النجم", ayahs: 62 }, { no: 54, name: "القمر", ayahs: 55 },
  { no: 55, name: "الرحمن", ayahs: 78 }, { no: 56, name: "الواقعة", ayahs: 96 }, { no: 57, name: "الحديد", ayahs: 29 },
  { no: 58, name: "المجادلة", ayahs: 22 }, { no: 59, name: "الحشر", ayahs: 24 }, { no: 60, name: "الممتحنة", ayahs: 13 },
  { no: 61, name: "الصف", ayahs: 14 }, { no: 62, name: "الجمعة", ayahs: 11 }, { no: 63, name: "المنافقون", ayahs: 11 },
  { no: 64, name: "التغابن", ayahs: 18 }, { no: 65, name: "الطلاق", ayahs: 12 }, { no: 66, name: "التحريم", ayahs: 12 },
  { no: 67, name: "الملك", ayahs: 30 }, { no: 68, name: "القلم", ayahs: 52 }, { no: 69, name: "الحاقة", ayahs: 52 },
  { no: 70, name: "المعارج", ayahs: 44 }, { no: 71, name: "نوح", ayahs: 28 }, { no: 72, name: "الجن", ayahs: 28 },
  { no: 73, name: "المزمل", ayahs: 20 }, { no: 74, name: "المدثر", ayahs: 56 }, { no: 75, name: "القيامة", ayahs: 40 },
  { no: 76, name: "الإنسان", ayahs: 31 }, { no: 77, name: "المرسلات", ayahs: 50 }, { no: 78, name: "النبأ", ayahs: 40 },
  { no: 79, name: "النازعات", ayahs: 46 }, { no: 80, name: "عبس", ayahs: 42 }, { no: 81, name: "التكوير", ayahs: 29 },
  { no: 82, name: "الانفطار", ayahs: 19 }, { no: 83, name: "المطففين", ayahs: 36 }, { no: 84, name: "الانشقاق", ayahs: 25 },
  { no: 85, name: "البروج", ayahs: 22 }, { no: 86, name: "الطارق", ayahs: 17 }, { no: 87, name: "الأعلى", ayahs: 19 },
  { no: 88, name: "الغاشية", ayahs: 26 }, { no: 89, name: "الفجر", ayahs: 30 }, { no: 90, name: "البلد", ayahs: 20 },
  { no: 91, name: "الشمس", ayahs: 15 }, { no: 92, name: "الليل", ayahs: 21 }, { no: 93, name: "الضحى", ayahs: 11 },
  { no: 94, name: "الشرح", ayahs: 8 }, { no: 95, name: "التين", ayahs: 8 }, { no: 96, name: "العلق", ayahs: 19 },
  { no: 97, name: "القدر", ayahs: 5 }, { no: 98, name: "البينة", ayahs: 8 }, { no: 99, name: "الزلزلة", ayahs: 8 },
  { no: 100, name: "العاديات", ayahs: 11 }, { no: 101, name: "القارعة", ayahs: 11 }, { no: 102, name: "التكاثر", ayahs: 8 },
  { no: 103, name: "العصر", ayahs: 3 }, { no: 104, name: "الهمزة", ayahs: 9 }, { no: 105, name: "الفيل", ayahs: 5 },
  { no: 106, name: "قريش", ayahs: 4 }, { no: 107, name: "الماعون", ayahs: 7 }, { no: 108, name: "الكوثر", ayahs: 3 },
  { no: 109, name: "الكافرون", ayahs: 6 }, { no: 110, name: "النصر", ayahs: 3 }, { no: 111, name: "المسد", ayahs: 5 },
  { no: 112, name: "الإخلاص", ayahs: 4 }, { no: 113, name: "الفلق", ayahs: 5 }, { no: 114, name: "الناس", ayahs: 6 }
];

function initAlbahesSurahsDropdown() {
  const sel = document.getElementById('albahesSurahSelect');
  if (!sel || sel.options.length > 0) return;
  sel.innerHTML = QURAN_SURAHS_LIST.map(s => `

    <option value="${s.no}">${s.no}. سورة ${s.name} (${s.ayahs} آية)</option>

  `).join('');
}

function updateAlbahesAyahsDropdown(ayahCount, currentAyah) {
  const sel = document.getElementById('albahesAyahSelect');
  if (!sel) return;
  let html = '';
  for (let i = 1; i <= ayahCount; i++) {
    html += `<option value="${i}" ${i === currentAyah ? 'selected' : ''}>الآية ${i}</option>`;
  }
  sel.innerHTML = html;
}

/* =========================================================
   منظومة التايبوغرافي وضبط الخطوط والحجم لجامع التفسير والعلوم
   ========================================================= */
const ALBAHES_FONT_CLASSES = [
  'font-amiri',
  'font-amiri-quran',
  'font-scheherazade',
  'font-cairo',
  'font-aref',
  'font-reem',
  'font-traditional',
  'font-system'
];
let albahesReaderScale = 1.0;

function changeAlbahesReaderFont(fontKey) {
  const modal = document.getElementById('albahesExplorerModal');
  if (!modal) return;
  ALBAHES_FONT_CLASSES.forEach(cls => modal.classList.remove(cls));
  if (fontKey && ALBAHES_FONT_CLASSES.includes(fontKey)) {
    modal.classList.add(fontKey);
  } else {
    modal.classList.add('font-amiri');
    fontKey = 'font-amiri';
  }
  const select = document.getElementById('albahesFontSelect');
  if (select) select.value = fontKey;
  const maxSelect = document.getElementById('albahesMaximizedFontSelect');
  if (maxSelect) maxSelect.value = fontKey;
  try {
    localStorage.setItem('albahes_reader_font', fontKey);
  } catch (e) {}
}

function adjustAlbahesReaderFontSize(delta) {
  albahesReaderScale = Math.round((albahesReaderScale + delta * 0.1) * 10) / 10;
  if (albahesReaderScale < 0.8) albahesReaderScale = 0.8;
  if (albahesReaderScale > 2.0) albahesReaderScale = 2.0;
  applyAlbahesReaderScale();
}

function resetAlbahesReaderFontSize() {
  albahesReaderScale = 1.0;
  applyAlbahesReaderScale();
}

function applyAlbahesReaderScale() {
  const modal = document.getElementById('albahesExplorerModal');
  if (modal) {
    modal.style.setProperty('--albahes-reader-scale', albahesReaderScale.toString());
    modal.style.setProperty('--albahes-zoom-multiplier', albahesReaderScale.toString());
  }
  const currentMax = document.querySelector('.albahes-section-maximized');
  if (currentMax) {
    currentMax.style.setProperty('--albahes-reader-scale', albahesReaderScale.toString());
    currentMax.style.setProperty('--albahes-zoom-multiplier', albahesReaderScale.toString());
  }
  const label = document.getElementById('albahesFontSizeLabel');
  if (label) {
    label.textContent = `${Math.round(albahesReaderScale * 100)}%`;
  }
  const maxLabel = document.getElementById('albahesMaximizedFontSizeLabel');
  if (maxLabel) {
    maxLabel.textContent = `${Math.round(albahesReaderScale * 100)}%`;
  }
  try {
    localStorage.setItem('albahes_reader_scale', albahesReaderScale.toString());
  } catch (e) {}
}

function initAlbahesTypography() {
  try {
    const savedFont = localStorage.getItem('albahes_reader_font') || 'font-amiri';
    const savedScale = parseFloat(localStorage.getItem('albahes_reader_scale') || '1.0');
    changeAlbahesReaderFont(savedFont);
    albahesReaderScale = (!isNaN(savedScale) && savedScale >= 0.8 && savedScale <= 1.6) ? savedScale : 1.0;
    applyAlbahesReaderScale();
  } catch (e) {
    changeAlbahesReaderFont('font-amiri');
  }
}

async function openLiveAlbahesModal(surahInput, ayahInput) {
  const modal = document.getElementById('albahesExplorerModal');
  if (!modal) return;
  initAlbahesSurahsDropdown();
  let targetSurah = surahInput;
  let targetAyah = ayahInput;
  if (!targetSurah || !targetAyah) {
    if (appState.currentAyahData && appState.currentAyahData.surah_number && appState.currentAyahData.ayah_number) {
      targetSurah = appState.currentAyahData.surah_number;
      targetAyah = appState.currentAyahData.ayah_number;
    } else {
      const sessSurahEl = document.getElementById('sessSurah');
      const sessFromVerseEl = document.getElementById('sessFromVerse');
      if (sessSurahEl && sessSurahEl.value) targetSurah = sessSurahEl.value;
      if (sessFromVerseEl && sessFromVerseEl.value) targetAyah = parseInt(sessFromVerseEl.value);
    }
  }
  targetSurah = targetSurah || 1;
  targetAyah = targetAyah || 1;
  modal.style.display = 'flex';
  if (typeof initAlbahesMaximizeInteractions === 'function') initAlbahesMaximizeInteractions();
  await loadAlbahesVerse(targetSurah, targetAyah);
}

function closeAlbahesModal() {
  if (typeof restoreAlbahesMaximizedSection === 'function') restoreAlbahesMaximizedSection();
  const modal = document.getElementById('albahesExplorerModal');
  if (modal) modal.style.display = 'none';
  const resContainer = document.getElementById('albahesSearchResultsContainer');
  if (resContainer) resContainer.style.display = 'none';
}

async function loadAlbahesVerse(surah, ayah) {
  const wordsContainer = document.getElementById('albahesWordsContainer');
  if (wordsContainer) {
    wordsContainer.innerHTML = '<div style="color: #93c5fd; font-size: 1.1rem; padding: 1.5rem;">جاري استدعاء علوم الآية والتفاسير من الموسوعة...</div>';
  }
  try {
    const res = await fetch(`/api/albahes/verse?surah=${encodeURIComponent(surah)}&ayah=${ayah}`);
    if (!res.ok) throw new Error('فشل جلب البيانات من الخادم');
    const data = await res.json();
    if (!data.found) {
      if (data.missing_db) {
        renderAlbahesPackInstallerCard(surah, ayah, data.pack_status || null);
        return;
      }
      if (typeof showToast === 'function') showToast(data.error || 'لم يتم العثور على الآية المطلوبة', 'warning');
      if (wordsContainer) {
        wordsContainer.innerHTML = `<div style="color: #f87171; font-size: 1.05rem; padding: 1.5rem; text-align: center; border: 1px dashed rgba(248,113,113,0.3); border-radius: 8px;">
          <i class="fas fa-exclamation-triangle" style="margin-left: 0.5rem;"></i>
          ${data.error || 'تعذر استدعاء بيانات الآية من موسوعة الباحث.'}
          <div style="margin-top: 0.75rem;">
            <button onclick="loadAlbahesVerse(${encodeURIComponent(surah)}, ${ayah})" class="btn-tool" style="padding: 4px 12px; font-size: 0.85rem; cursor: pointer;">
              <i class="fas fa-redo"></i> إعادة المحاولة
            </button>
          </div>
        </div>`;
      }
      return;
    }
    albahesState.currentData = data;
    albahesState.currentSurah = data.surah.number;
    albahesState.currentAyah = data.ayah.number;

    // تحديث القوائم المنسدلة
    const surahSel = document.getElementById('albahesSurahSelect');
    if (surahSel) surahSel.value = data.surah.number;
    updateAlbahesAyahsDropdown(data.surah.ayah_count, data.ayah.number);

    // تحديث الترويسة
    const metaDisplay = document.getElementById('albahesVerseMetaDisplay');
    if (metaDisplay) {
      metaDisplay.textContent = `سورة ${data.surah.name} (${data.surah.makki_madani}) • ترتيب النزول: ${data.surah.revelation_seq || '-'} • الآية ${data.ayah.number} من ${data.surah.ayah_count} • صفحة: ${data.ayah.page} (جـ ${data.ayah.juz})`;
    }

    // عرض الكلمات التفاعلية
    if (wordsContainer) {
      if (data.words && data.words.length > 0) {
        wordsContainer.innerHTML = data.words.map((w, idx) => `

          <button type="button" class="albahes-word-chip ${idx === 0 ? 'active' : ''}" data-word-idx="${idx}" onclick="selectAlbahesWord(${idx})">

            ${w.text}

          </button>

        `).join('');
      } else {
        wordsContainer.innerHTML = `<span style="font-size: 1.8rem; color: #f8fafc;">${data.ayah.text}</span>`;
      }
    }

    // تحديد الكلمة الأولى افتراضياً
    selectAlbahesWord(0);

    // عرض التفسير المختار
    renderAlbahesTafsir();

    // عرض أحكام التجويد التطبيقية للآية الكريمة (ayah_content_tajweed)
    const tajweedBox = document.getElementById('albahesTajweedBox');
    const tajweedContent = document.getElementById('albahesTajweedContent');
    if (tajweedBox && tajweedContent) {
      if (data.enrichments && data.enrichments.tajweed) {
        tajweedContent.innerHTML = formatQuranicTajweedText(data.enrichments.tajweed);
        tajweedBox.style.display = 'block';
      } else {
        tajweedBox.style.display = 'none';
      }
    }

    // عرض الإثراءات
    const irabBox = document.getElementById('albahesExtraIrabBox');
    const irabContent = document.getElementById('albahesExtraIrabContent');
    if (irabBox && irabContent) {
      if (data.enrichments && data.enrichments.overall_irab) {
        irabContent.innerHTML = formatQuranicRichText(data.enrichments.overall_irab);
        irabBox.style.display = 'flex';
      } else {
        irabBox.style.display = 'none';
      }
    }
    const nozoolBox = document.getElementById('albahesExtraNozoolBox');
    const nozoolContent = document.getElementById('albahesExtraNozoolContent');
    if (nozoolBox && nozoolContent) {
      if (data.enrichments && data.enrichments.nozool) {
        nozoolContent.innerHTML = formatQuranicRichText(data.enrichments.nozool);
        nozoolBox.style.display = 'flex';
      } else {
        nozoolBox.style.display = 'none';
      }
    }

    // عرض اللطائف والفوائد التدبرية (mokhtasar_fawaed)
    const fawaedBox = document.getElementById('albahesExtraFawaedBox');
    const fawaedContent = document.getElementById('albahesExtraFawaedContent');
    if (fawaedBox && fawaedContent) {
      if (data.enrichments && data.enrichments.fawaed && data.enrichments.fawaed.length > 0) {
        fawaedContent.innerHTML = data.enrichments.fawaed.map(f => `<div class="albahes-fawaed-item">${typeof escapeHtml === 'function' ? escapeHtml(f) : f}</div>`).join('');
        fawaedBox.style.display = 'flex';
      } else {
        fawaedBox.style.display = 'none';
      }
    }

    // عرض متشابهات العبارات ومواضع تكرارها في القرآن الكريم
    const phrasesBox = document.getElementById('albahesExtraPhrasesBox');
    const phrasesContent = document.getElementById('albahesExtraPhrasesContent');
    if (phrasesBox && phrasesContent) {
      const phrasesList = Array.isArray(data.phrase_mutashabihat) ? data.phrase_mutashabihat : [];
      if (phrasesList.length > 0) {
        const esc = (s) => typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || '');
        phrasesContent.innerHTML = phrasesList.map(p => {
          const endBadge = p.is_ending ? ' <span style="font-size:0.75rem;padding:0.1rem 0.45rem;border-radius:999px;background:rgba(217,119,6,0.14);color:#b45309;font-weight:700;">خاتمة آية</span>' : '';
          const links = (p.other_verses || []).slice(0, 8).map(ov =>
            `<button type="button" onclick="loadAlbahesVerse(${ov.surah}, ${ov.ayah})" style="display:inline-flex;align-items:center;gap:0.25rem;padding:0.18rem 0.55rem;border-radius:8px;border:1px solid rgba(2,132,199,0.3);background:rgba(2,132,199,0.08);color:#0369a1;font-size:0.8rem;font-weight:700;cursor:pointer;font-family:inherit;">${esc(ov.surah_name)} (${ov.ayah})</button>`
          ).join(' ');
          return `
            <div class="albahes-fawaed-item" style="margin-bottom:0.55rem;">
              <div style="font-weight:800;color:#0369a1;margin-bottom:0.35rem;">«${esc(p.phrase_text)}» <span style="font-size:0.78rem;opacity:0.8;">(${p.occurrences_count} مواضع)</span>${endBadge}</div>
              <div style="display:flex;flex-wrap:wrap;gap:0.35rem;">${links}</div>
            </div>
          `;
        }).join('');
        phrasesBox.style.display = 'flex';
      } else {
        phrasesBox.style.display = 'none';
      }
    }

    // عرض أسماء السورة ودلالات التسمية (من قاعدة البيانات لجميع سور القرآن الـ 114)
    const nameInfoBox = document.getElementById('albahesExtraNameInfoBox');
    const nameInfoContent = document.getElementById('albahesExtraNameInfoContent');
    if (nameInfoBox && nameInfoContent) {
      if (data.surah && data.surah.name_info) {
        nameInfoContent.innerHTML = formatQuranicRichText(data.surah.name_info);
        nameInfoBox.style.display = 'flex';
      } else {
        nameInfoBox.style.display = 'none';
      }
    }

    // عرض إحصاءات السورة البيانية الرقمية (surah_stats)
    const surahStatsBox = document.getElementById('albahesExtraSurahStatsBox');
    const surahStatsContent = document.getElementById('albahesExtraSurahStatsContent');
    if (surahStatsBox && surahStatsContent && data.surah) {
      const s = data.surah;
      surahStatsContent.innerHTML = `

        <div class="albahes-stats-grid">

          <div class="albahes-stat-card"><span class="lbl">آيات السورة:</span><strong>${s.ayah_count || '-'}</strong></div>

          <div class="albahes-stat-card"><span class="lbl">عدد الكلمات:</span><strong>${s.word_count || '-'}</strong></div>

          <div class="albahes-stat-card"><span class="lbl">عدد الحروف:</span><strong>${s.char_count || '-'}</strong></div>

          <div class="albahes-stat-card"><span class="lbl">ترتيب النزول:</span><strong>${s.revelation_seq || '-'} (${s.makki_madani})</strong></div>

          ${s.longest_word ? `<div class="albahes-stat-card" style="grid-column: 1 / -1;"><span class="lbl">أطول كلمة بالسورة:</span><strong class="font-quran" style="color: #0369a1;">${s.longest_word}</strong></div>` : ''}

          ${s.most_freq_word ? `<div class="albahes-stat-card"><span class="lbl">أكثر كلمة وروداً:</span><strong>${s.most_freq_word}</strong></div>` : ''}

          ${s.most_freq_char ? `<div class="albahes-stat-card"><span class="lbl">أكثر حرف تكراراً:</span><strong>${s.most_freq_char}</strong></div>` : ''}

        </div>

      `;
      surahStatsBox.style.display = 'flex';
    }
    if (typeof syncAlbahesExtraBoxesHeight === 'function') syncAlbahesExtraBoxesHeight();
    if (typeof initAlbahesMaximizeInteractions === 'function') initAlbahesMaximizeInteractions();

    // مزامنة قوائم شريط التنقل للقسم المكبر إن كان نشطاً
    const activeMaxToolbar = document.querySelector('.albahes-section-maximized .albahes-maximized-toolbar');
    if (activeMaxToolbar) {
      const maxSurahSelect = activeMaxToolbar.querySelector('.albahes-maximized-surah-select');
      const maxAyahSelect = activeMaxToolbar.querySelector('.albahes-maximized-ayah-select');
      const mainSurahSelect = document.getElementById('albahesSurahSelect');
      const mainAyahSelect = document.getElementById('albahesAyahSelect');
      if (maxSurahSelect && mainSurahSelect) {
        if (maxSurahSelect.innerHTML !== mainSurahSelect.innerHTML) {
          maxSurahSelect.innerHTML = mainSurahSelect.innerHTML;
        }
        maxSurahSelect.value = mainSurahSelect.value;
      }
      if (maxAyahSelect && mainAyahSelect) {
        maxAyahSelect.innerHTML = mainAyahSelect.innerHTML;
        maxAyahSelect.value = mainAyahSelect.value;
      }
    }

    // مزامنة شريط كلمات الآية التفاعلي للقسم المكبر إن كان نشطاً مع الآية الجديدة
    const activeWordsBar = document.querySelector('.albahes-section-maximized .albahes-maximized-words-bar');
    if (activeWordsBar) {
      if (data.words && data.words.length > 0) {
        activeWordsBar.style.display = '';
        activeWordsBar.classList.remove('khilaf-only');
        const isQeraatBar = activeWordsBar.dataset.isQeraat === '1';
        renderAlbahesMaximizedWordsBar(activeWordsBar, data.words, 0, isQeraatBar);
      } else {
        activeWordsBar.innerHTML = '';
        activeWordsBar.style.display = 'none';
      }
    }
  } catch (err) {
    console.error('Albahes load error:', err);
    if (wordsContainer) {
      wordsContainer.innerHTML = `<div style="color: #f87171; font-size: 1.05rem; padding: 1.5rem; text-align: center; border: 1px dashed rgba(248,113,113,0.3); border-radius: 8px;">
        <i class="fas fa-exclamation-circle" style="margin-left: 0.5rem;"></i>
        تعذر استدعاء البيانات من موسوعة الباحث القرآني.
        <div style="margin-top: 0.75rem;">
          <button onclick="loadAlbahesVerse(${encodeURIComponent(surah)}, ${ayah})" class="btn-tool" style="padding: 4px 12px; font-size: 0.85rem; cursor: pointer;">
            <i class="fas fa-redo"></i> إعادة المحاولة
          </button>
        </div>
      </div>`;
    }
  }
}

function selectAlbahesWord(idx) {
  albahesState.selectedWordIndex = idx;
  const data = albahesState.currentData;
  if (!data || !data.words || !data.words[idx]) return;
  const w = data.words[idx];

  // تفعيل الشريحة في الشاشة الرئيسية باستخدام data-word-idx لتجنب أي تعارض
  document.querySelectorAll('#albahesWordsContainer .albahes-word-chip').forEach((chip) => {
    const chipIdx = Number(chip.dataset.wordIdx);
    chip.classList.toggle('active', chipIdx === idx);
  });

  // مزامنة شريط كلمات الآية التفاعلي للقسم المكبر إن كان نشطاً
  const activeWordsBar = document.querySelector('.albahes-section-maximized .albahes-maximized-words-bar');
  if (activeWordsBar) {
    let activeMaxChip = null;
    activeWordsBar.querySelectorAll('.albahes-max-word-chip').forEach((chip) => {
      const isMatch = Number(chip.dataset.wordIdx) === idx;
      chip.classList.toggle('active', isMatch);
      chip.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
      if (isMatch) activeMaxChip = chip;
    });
    if (activeMaxChip && typeof activeMaxChip.scrollIntoView === 'function') {
      try {
        activeMaxChip.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      } catch (_) {}
    }
  }
  const wordTextEl = document.getElementById('albahesSelectedWordText');
  const wordRootEl = document.getElementById('albahesSelectedWordRoot');
  const wordStatsPill = document.getElementById('albahesSelectedWordStatsPill');
  const wordLocPill = document.getElementById('albahesSelectedWordLocPill');
  const wordMeaningEl = document.getElementById('albahesSelectedWordMeaning');
  const wordSarfEl = document.getElementById('albahesSelectedWordSarf');
  const wordQeraatEl = document.getElementById('albahesSelectedWordQeraat');
  const wordIrabEl = document.getElementById('albahesSelectedWordIrab');
  const wordFreqEl = document.getElementById('albahesSelectedWordFreq');
  const safeEscape = (str) => typeof escapeHtml === 'function' ? escapeHtml(str) : String(str || '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));
  if (wordTextEl) {
    wordTextEl.innerHTML = `${safeEscape(w.text)} ${w.rasm && w.rasm !== w.text ? `<span style="font-size:0.9rem; color:#64748b; font-weight:normal;">(بالرسم: ${safeEscape(w.rasm)})</span>` : ''}`;
  }
  if (wordRootEl) {
    if (w.root) {
      wordRootEl.textContent = `جذر: ${w.root}`;
      wordRootEl.style.display = 'inline-block';
    } else {
      wordRootEl.style.display = 'none';
    }
  }
  if (wordStatsPill) {
    wordStatsPill.textContent = `تكرار اللفظ بالقرآن: ${w.word_repeats || 1} • تكرار الجذر: ${w.root_repeats || '-'}`;
    wordStatsPill.style.display = 'inline-block';
  }
  if (wordLocPill) {
    if (w.location_url) {
      wordLocPill.innerHTML = `<a href="${w.location_url}" target="_blank" rel="noopener noreferrer" class="albahes-location-link" title="فتح الموقع في Google Earth 3D">📍 موضع جغرافي (Google Earth 3D) ↗</a>`;
      wordLocPill.style.display = 'inline-block';
    } else {
      wordLocPill.style.display = 'none';
    }
  }
  if (wordMeaningEl) {
    wordMeaningEl.innerHTML = formatQuranicRichText(w.meaning || 'معنى الكلمة مستفاد من سياق الآية الكريمة، ولم تُفرد بغريب مخصص.');
  }
  if (wordSarfEl) {
    wordSarfEl.innerHTML = formatQuranicRichText(w.sarf || 'لا يتوفر تحليل صرفي تفصيلي لهذه اللفظة في كتاب تحليل كلمات القرآن.');
  }
  if (wordQeraatEl) {
    if (w.qeraat) {
      if (w.qeraat.includes('@')) {
        const parts = w.qeraat.split('@').filter(Boolean);
        wordQeraatEl.innerHTML = parts.map(p => {
          const colonIdx = p.indexOf('/');
          if (colonIdx !== -1) {
            const rawi = p.slice(0, colonIdx);
            const body = p.slice(colonIdx + 1);
            return `<div class="albahes-qeraat-row"><span class="rawi-badge">${safeEscape(rawi)}</span> <span class="qeraat-desc">${safeEscape(body)}</span></div>`;
          }
          return `<div class="albahes-qeraat-row">${safeEscape(p)}</div>`;
        }).join('');
      } else {
        wordQeraatEl.textContent = w.qeraat;
      }
    } else {
      wordQeraatEl.textContent = 'لا خلاف بين القراء العشرة في هذا الموضع.';
    }
  }
  if (wordIrabEl) {
    wordIrabEl.innerHTML = formatQuranicRichText(w.irab || 'لا يتوفر إعراب مشكل مفرد لهذه اللفظة.');
  }
  if (wordFreqEl) {
    wordFreqEl.innerHTML = `

      <div class="albahes-word-stats-box">

        <div><strong>الجذر اللغوي:</strong> ${w.root ? `(${safeEscape(w.root)})` : 'جامد / غير مشتق'}</div>

        <div><strong>مرات ورود الجذر في القرآن:</strong> ${w.root_repeats || '-'} مرة</div>

        <div><strong>مرات ورود اللفظ بعينه:</strong> ${w.word_repeats || '-'} مرة</div>

        <div><strong>موضع الكلمة في السورة:</strong> الكلمة رقم ${w.word_no_in_surah || w.word_no}</div>

      </div>

    `;
  }
}

function switchAlbahesTafsir(key) {
  albahesState.selectedTafsir = key;
  document.querySelectorAll('.albahes-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tafsir === key);
  });
  renderAlbahesTafsir();
}

function renderAlbahesTafsir() {
  const data = albahesState.currentData;
  if (!data || !data.tafsirs) return;
  const key = albahesState.selectedTafsir || 'mukhtasar';
  const tafsirObj = data.tafsirs[key] || data.tafsirs['mukhtasar'] || {};
  const sourceInfoEl = document.getElementById('albahesTafsirSourceInfo');
  const textEl = document.getElementById('albahesTafsirText');
  if (sourceInfoEl) {
    sourceInfoEl.textContent = `${tafsirObj.name || 'التفسير'} — ${tafsirObj.author || ''}`;
  }
  if (textEl) {
    textEl.innerHTML = formatQuranicRichText(tafsirObj.text || 'لا يتوفر نص تفسيري لهذه الآية في هذا المصدر.');
  }
}

function insertAlbahesTafsirIntoNotes() {
  const data = albahesState.currentData;
  if (!data || !data.tafsirs) return;
  const key = albahesState.selectedTafsir || 'mukhtasar';
  const tafsirObj = data.tafsirs[key] || {};
  const rawTxt = (tafsirObj.text || '').trim();
  const txt = rawTxt
    .replace(/<br\s*[\/]?>/gi, '\n')
    .replace(/<\/?(p|div)[^>]*>/gi, '\n')
    .replace(/&nbsp;/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .trim();
  if (!txt) {
    if (typeof showToast === 'function') showToast('لا يوجد نص تفسير لإدراجه', 'info');
    return;
  }

  // اقتطاع فقرة مركزة إذا كان التفسير طويلاً جداً
  const snippet = txt.length > 250 ? txt.substring(0, 245) + '...' : txt;
  const notePayload = `[فائدة من ${tafsirObj.name}]: ${snippet}`;

  // البحث عن حقل الملاحظات
  const notesField = document.getElementById('sessTajweedNotes') || document.getElementById('sessionNotesInput');
  if (notesField) {
    if (notesField.value && notesField.value.trim()) {
      notesField.value += '\n' + notePayload;
    } else {
      notesField.value = notePayload;
    }
    notesField.dispatchEvent(new Event('input', { bubbles: true }));
    if (typeof showToast === 'function') {
      showToast(`تم إدراج فائدة من ${tafsirObj.name} في ملاحظات الجلسة!`, 'success');
    }
  } else {

    // نسخ للحافظة كبديل
    copyAlbahesTafsir();
  }
}

function copyAlbahesTafsir() {
  const textEl = document.getElementById('albahesTafsirText');
  const txt = textEl ? (textEl.innerText || textEl.textContent).trim() : '';
  if (!txt) return;
  const data = albahesState.currentData;
  const surahName = data && data.surah ? data.surah.name : '';
  const ayahNo = data && data.ayah ? data.ayah.number : '';
  const fullText = `تفسير الآية (${surahName} : ${ayahNo}):\n` + txt;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(fullText).then(() => {
      if (typeof showToast === 'function') showToast('تم نسخ نص التفسير إلى الحافظة بنجاح 📋', 'success');
    }).catch(() => {
      if (typeof showToast === 'function') showToast('تعذر النسخ التلقائي للحافظة', 'error');
    });
  }
}

function stepAlbahesVerse(delta) {
  const curSurah = albahesState.currentSurah;
  const curAyah = albahesState.currentAyah;
  const curData = albahesState.currentData;
  const maxAyahs = (curData && curData.surah && curData.surah.ayah_count) || 7;
  let nextAyah = curAyah + delta;
  let nextSurah = curSurah;
  if (nextAyah < 1) {
    if (nextSurah > 1) {
      nextSurah--;
      const prevSurahMeta = QURAN_SURAHS_LIST.find(s => s.no === nextSurah);
      nextAyah = prevSurahMeta ? prevSurahMeta.ayahs : 1;
    } else {
      nextAyah = 1;
    }
  } else if (nextAyah > maxAyahs) {
    if (nextSurah < 114) {
      nextSurah++;
      nextAyah = 1;
    } else {
      nextAyah = maxAyahs;
    }
  }
  loadAlbahesVerse(nextSurah, nextAyah);
}

function onAlbahesSurahChange(surahNo) {
  loadAlbahesVerse(parseInt(surahNo), 1);
}

function onAlbahesAyahChange(ayahNo) {
  loadAlbahesVerse(albahesState.currentSurah, parseInt(ayahNo));
}

function highlightAlbahesSearchMatch(text, query) {
  const safeText = escapeHtml(text || '');
  const cleanQ = String(query || '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .trim();
  if (!cleanQ) return safeText;
  const diac = '[\\u0610-\\u061A\\u064B-\\u065F\\u0670\\u06D6-\\u06ED\\u0640]*';
  const pattern = Array.from(cleanQ).map(ch => {
    if ('اأإآٱ'.includes(ch)) return `[اأإآٱ]${diac}`;
    if ('ىي'.includes(ch)) return `[ىي]${diac}`;
    if ('ةه'.includes(ch)) return `[ةه]${diac}`;
    if (/\s/.test(ch)) return '\\s+';
    return ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + diac;
  }).join('');
  try {
    const rx = new RegExp(`(${pattern})`, 'g');
    return safeText.replace(rx, '<mark class="albahes-search-mark">$1</mark>');
  } catch (e) {
    return safeText;
  }
}

async function executeAlbahesSearch() {
  const input = document.getElementById('albahesSearchInput');
  const resultsContainer = document.getElementById('albahesSearchResultsContainer');
  if (!input || !resultsContainer) return;
  const query = input.value.trim();
  if (!query) {
    resultsContainer.style.display = 'none';
    return;
  }
  resultsContainer.style.display = 'block';
  resultsContainer.innerHTML = '<div style="color:#93c5fd; padding:0.4rem;">جاري البحث السريع...</div>';
  try {
    const res = await fetch(`/api/albahes/search?q=${encodeURIComponent(query)}&limit=100`);
    const data = await res.json();
    if (!data.results || data.results.length === 0) {
      resultsContainer.innerHTML = '<div style="color:#94a3b8; padding:0.4rem;">لا توجد نتائج مطابقة لبحثك.</div>';
      return;
    }
    const headerHtml = `
      <div class="albahes-search-results-head">
        <span>🔎 نتائج البحث عن «${escapeHtml(query)}» (${data.results.length})</span>
        <button type="button" class="albahes-search-results-close" onclick="document.getElementById('albahesSearchResultsContainer').style.display='none'" title="إخفاء نتائج البحث" aria-label="إخفاء نتائج البحث">✕</button>
      </div>
    `;
    resultsContainer.innerHTML = headerHtml + data.results.map(r => `

      <div class="albahes-search-item" onclick="onSelectAlbahesSearchResult(${r.surah_no}, ${r.ayah_no})">

        <span style="display: flex; align-items: baseline; gap: 0.5rem; flex-wrap: wrap;">

          <span style="color: var(--gold-accent); font-weight: 700; white-space: nowrap;">📖 ${escapeHtml(r.surah_name)} <span style="font-size: 0.78rem; opacity: 0.85;">(${r.ayah_no})</span></span>

          <span class="font-quran-read" style="font-size: 1.05rem; line-height: 1.5;">${highlightAlbahesSearchMatch(r.text, query)}</span>

        </span>

        <span style="font-size:0.75rem; color:#60a5fa; font-weight: 700; white-space: nowrap; margin-inline-start: 0.5rem;">عرض ◀</span>

      </div>

    `).join('');
  } catch (e) {
    resultsContainer.innerHTML = '<div style="color:#ef4444; padding:0.4rem;">خطأ أثناء البحث.</div>';
  }
}

function onSelectAlbahesSearchResult(surahNo, ayahNo) {
  const resultsContainer = document.getElementById('albahesSearchResultsContainer');
  if (resultsContainer) resultsContainer.style.display = 'none';
  loadAlbahesVerse(surahNo, ayahNo);
}

// تصدير الدوال للنافذة

window.openLiveAlbahesModal = openLiveAlbahesModal;

window.closeAlbahesModal = closeAlbahesModal;

window.loadAlbahesVerse = loadAlbahesVerse;

window.selectAlbahesWord = selectAlbahesWord;

window.switchAlbahesTafsir = switchAlbahesTafsir;

window.insertAlbahesTafsirIntoNotes = insertAlbahesTafsirIntoNotes;

window.copyAlbahesTafsir = copyAlbahesTafsir;

window.stepAlbahesVerse = stepAlbahesVerse;

window.onAlbahesSurahChange = onAlbahesSurahChange;

window.onAlbahesAyahChange = onAlbahesAyahChange;

window.executeAlbahesSearch = executeAlbahesSearch;

// =====================================================================
// مواءمة وتوحيد ارتفاع صناديق علوم وإضافات الآية مع إحصاءات السورة
// =====================================================================

function syncAlbahesExtraBoxesHeight() {
  const statsBox = document.getElementById('albahesExtraSurahStatsBox');
  if (!statsBox || statsBox.style.display === 'none') return;
  requestAnimationFrame(() => {
    const statsHeight = statsBox.offsetHeight;
    if (statsHeight > 100) {
      const extraTextBoxes = [
        document.getElementById('albahesExtraIrabBox'),
        document.getElementById('albahesExtraNozoolBox'),
        document.getElementById('albahesExtraFawaedBox'),
        document.getElementById('albahesExtraNameInfoBox')
      ];
      extraTextBoxes.forEach(box => {
        if (box && !box.classList.contains('albahes-section-maximized')) {
          box.style.height = statsHeight + 'px';
          box.style.maxHeight = statsHeight + 'px';
        }
      });
    }
  });
}

function _albahesWordHasQeraatKhilaf(w) {
  if (!w || !w.qeraat) return false;
  const raw = String(w.qeraat).trim();
  if (!raw) return false;
  if (raw.includes('/')) return true;
  const cleaned = raw
    .replace(/---\{[^}]*\}---/g, '')
    .replace(/لا\s+خلاف\s+بين\s+القراء\s+في\s+هذا\s+الموضع/g, '')
    .replace(/[\s\-\.\،,:؛]+/g, '');
  return cleaned.length > 0;
}

function renderAlbahesMaximizedWordsBar(wordsBar, words, activeIdx, isQeraatCard) {
  if (!wordsBar) return;
  const list = Array.isArray(words) ? words : [];
  if (!list.length) {
    wordsBar.innerHTML = '';
    return;
  }
  const safeEsc = (s) => (typeof escapeHtml === 'function')
    ? escapeHtml(s)
    : String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m]));
  let khilafCount = 0;
  const chipsHtml = list.map((w, idx) => {
    const hasKhilaf = isQeraatCard && _albahesWordHasQeraatKhilaf(w);
    if (hasKhilaf) khilafCount++;
    const isActive = idx === activeIdx;
    const classes = [
      'albahes-max-word-chip',
      isActive ? 'active' : '',
      hasKhilaf ? 'has-khilaf' : ''
    ].filter(Boolean).join(' ');
    const titleAttr = hasKhilaf
      ? 'كلمة فيها خلاف قرائي — انقر للعرض'
      : 'انقر لاختيار هذه الكلمة';
    return `<button type="button" class="${classes}" data-word-idx="${idx}" aria-pressed="${isActive ? 'true' : 'false'}" title="${titleAttr}">${safeEsc(w.text)}</button>`;
  }).join('');
  let filterHtml = '';
  if (isQeraatCard && khilafCount > 0) {
    filterHtml = `
      <div class="albahes-qeraat-filter-bar" role="group" aria-label="تصفية كلمات الآية">
        <button type="button" class="albahes-qeraat-filter-btn active" data-filter-mode="all">الكل (${list.length})</button>
        <button type="button" class="albahes-qeraat-filter-btn" data-filter-mode="khilaf">
          <span class="khilaf-dot" aria-hidden="true"></span>
          مواضع الخلاف (${khilafCount})
        </button>
      </div>
    `;
  }
  wordsBar.innerHTML = `${filterHtml}<div class="albahes-maximized-words-grid">${chipsHtml}</div>`;
}

// =====================================================================
// ميزة تكبير واستعادة أقسام موسوعة الباحث (Albahes Section Maximize/Restore)
// =====================================================================

function restoreAlbahesMaximizedSection() {
  const modal = document.getElementById('albahesExplorerModal');
  if (!modal) return false;
  const currentMax = modal.querySelector('.albahes-section-maximized');
  if (!currentMax) return false;

  // إزالة شريط الأدوات الطافي
  const toolbar = currentMax.querySelector('.albahes-maximized-toolbar');
  if (toolbar) toolbar.remove();

  // إزالة شريط كلمات الآية التفاعلي إن وُجد
  const wordsBar = currentMax.querySelector('.albahes-maximized-words-bar');
  if (wordsBar) wordsBar.remove();
  const wordNav = currentMax.querySelector('.albahes-maximized-word-nav');
  if (wordNav) wordNav.remove();
  const titleGroup = currentMax.querySelector('.albahes-card-title-group');
  if (titleGroup && titleGroup.parentNode) {
    while (titleGroup.firstChild) {
      titleGroup.parentNode.insertBefore(titleGroup.firstChild, titleGroup);
    }
    titleGroup.remove();
  }

  // إزالة فئة التكبير ومضاعف حجم الخط
  currentMax.classList.remove('albahes-section-maximized');
  currentMax.style.removeProperty('--albahes-zoom-multiplier');
  currentMax.style.removeProperty('--albahes-reader-scale');

  // استعادة أيقونة زر التكبير داخل القسم
  const expandBtn = currentMax.querySelector('.albahes-card-expand-btn');
  if (expandBtn) {
    expandBtn.textContent = '⛶';
    expandBtn.title = 'تكبير لملء النافذة (أو انقر على الترويسة)';
  }
  if (typeof syncAlbahesExtraBoxesHeight === 'function') {
    syncAlbahesExtraBoxesHeight();
  }
  return true;
}

function toggleAlbahesSectionMaximize(sectionEl) {
  if (!sectionEl) return;
  const isAlreadyMaximized = sectionEl.classList.contains('albahes-section-maximized');

  // إذا كان مكبراً بالفعل: نعيده لحجمه الطبيعي
  if (isAlreadyMaximized) {
    restoreAlbahesMaximizedSection();
    return;
  }

  // إذا كان هناك قسم آخر مكبراً: نستعيده أولاً
  restoreAlbahesMaximizedSection();

  // تطبيق فئة التكبير
  sectionEl.classList.add('albahes-section-maximized');
  sectionEl.scrollTop = 0;

  // استخراج عنوان القسم ولونه الأصلي للعرض في الترويسة العلوية بنفس الحجم والخط
  let sectionTitle = 'القسم المختار';
  let sectionTitleColor = '';
  const titleEl = sectionEl.querySelector('.albahes-card-title, .albahes-tajweed-title, .albahes-extra-title, .albahes-verse-hint');
  if (titleEl) {
    sectionTitle = titleEl.innerText.replace(/[⛶🗗🔍💡🎙️🔬⚖️📊📐📜🎯]/g, '').trim();
    if (sectionTitle.length > 55) sectionTitle = sectionTitle.slice(0, 52) + '...';
    try {
      const compColor = window.getComputedStyle(titleEl).color;
      if (compColor) sectionTitleColor = compColor;
    } catch (_) {}
  } else if (sectionEl.classList.contains('albahes-tafsir-section')) {
    sectionTitle = 'مكتبة أمهات كتب التفسير';
  } else if (sectionEl.classList.contains('albahes-word-header')) {
    sectionTitle = 'معنى الكلمة وبيانها';
  }

  // تهيئة مضاعف الخط للقسم المكبر بمقياس القراءة الحالي
  sectionEl.style.setProperty('--albahes-zoom-multiplier', albahesReaderScale.toString());
  sectionEl.style.setProperty('--albahes-reader-scale', albahesReaderScale.toString());

  // إنشاء شريط الترويسة الطافي المدمج (صف علوي للعنوان وزر الإغلاق + صف سفلي موحد للتنقل والخط)
  const mainSurahSelect = document.getElementById('albahesSurahSelect');
  const mainAyahSelect = document.getElementById('albahesAyahSelect');
  const curSurah = albahesState.currentSurah || (mainSurahSelect ? mainSurahSelect.value : '1');
  const curAyah = albahesState.currentAyah || (mainAyahSelect ? mainAyahSelect.value : '1');
  const toolbar = document.createElement('div');
  toolbar.className = 'albahes-maximized-toolbar';
  const titleColorStyle = sectionTitleColor ? ` style="color: ${sectionTitleColor};"` : '';
  toolbar.innerHTML = `
    <div class="albahes-maximized-top-row">
      <div class="albahes-maximized-title-badge"${titleColorStyle}>
        <span>${typeof escapeHtml === 'function' ? escapeHtml(sectionTitle) : sectionTitle}</span>
      </div>
      <button type="button" class="btn-albahes-maximized-close" title="إغلاق واستعادة الحجم الطبيعي">
        &times;
      </button>
    </div>

    <div class="albahes-maximized-controls-row">
      <!-- شريط تغيير السورة والآية (المستطيلات الأربعة على نفس مستوى مستطيل الخط) -->
      <div class="albahes-maximized-nav-wrap" title="تغيير السورة والآية مباشرة في وضع التكبير">
        <select class="albahes-maximized-select albahes-maximized-surah-select" title="اختيار السورة">
          ${mainSurahSelect ? mainSurahSelect.innerHTML : ''}
        </select>
        <select class="albahes-maximized-select albahes-maximized-ayah-select" title="اختيار رقم الآية">
          ${mainAyahSelect ? mainAyahSelect.innerHTML : ''}
        </select>
        <button type="button" class="btn-albahes-maximized-step btn-albahes-prev-step" title="الآية السابقة">▶ السابق</button>
        <button type="button" class="btn-albahes-maximized-step btn-albahes-next-step" title="الآية التالية">التالي ◀</button>
      </div>

      <!-- أدوات الخط وحجمه على نفس المستوى -->
      <div class="albahes-maximized-actions-cluster">
        <div class="albahes-font-control" title="نوع الخط">
          <span class="albahes-tool-icon">🔤</span>
          <select id="albahesMaximizedFontSelect" class="albahes-font-select" onchange="changeAlbahesReaderFont(this.value)" title="تغيير خط قراءة التفسير والعلوم">
            <option value="font-amiri">خط النسخ الكلاسيكي (الأميري)</option>
            <option value="font-amiri-quran">خط المصحف (الأميري قرآن)</option>
            <option value="font-scheherazade">خط شهرزاد المصحفي (Scheherazade)</option>
            <option value="font-cairo">خط القاهرة الحديث (Cairo)</option>
            <option value="font-aref">خط الرقعة التراثي (Aref Ruqaa)</option>
            <option value="font-reem">خط الريم الكوفي (Reem Kufi)</option>
            <option value="font-traditional">الخط العربي التقليدي (Traditional)</option>
            <option value="font-system">خط النظام القياسي (System)</option>
          </select>
        </div>

        <div class="albahes-size-controls" title="تكبير وتصغير خط النص فقط">
          <button type="button" class="btn-albahes-size" onclick="adjustAlbahesReaderFontSize(1)" title="تكبير حجم الخط">A+</button>
          <button type="button" class="btn-albahes-size" onclick="adjustAlbahesReaderFontSize(-1)" title="تصغير حجم الخط">A-</button>
          <button type="button" class="btn-albahes-size btn-size-reset" id="albahesMaximizedFontSizeLabel" onclick="resetAlbahesReaderFontSize()" title="إعادة تعيين الحجم الطبيعي">${Math.round(albahesReaderScale * 100)}%</button>
        </div>
      </div>
    </div>
  `;

  // ربط أحداث شريط التنقل المدمج (تغيير السورة والآية والسابق والتالي)
  const maxSurahSelect = toolbar.querySelector('.albahes-maximized-surah-select');
  const maxAyahSelect = toolbar.querySelector('.albahes-maximized-ayah-select');
  const prevBtn = toolbar.querySelector('.btn-albahes-prev-step');
  const nextBtn = toolbar.querySelector('.btn-albahes-next-step');
  if (maxSurahSelect) {
    maxSurahSelect.value = curSurah;
    maxSurahSelect.addEventListener('change', (e) => {
      e.stopPropagation();
      const val = e.target.value;
      if (mainSurahSelect) mainSurahSelect.value = val;
      if (typeof onAlbahesSurahChange === 'function') onAlbahesSurahChange(val);
    });
  }
  if (maxAyahSelect) {
    maxAyahSelect.value = curAyah;
    maxAyahSelect.addEventListener('change', (e) => {
      e.stopPropagation();
      const val = e.target.value;
      if (mainAyahSelect) mainAyahSelect.value = val;
      if (typeof onAlbahesAyahChange === 'function') onAlbahesAyahChange(val);
    });
  }
  if (prevBtn) {
    prevBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof stepAlbahesVerse === 'function') stepAlbahesVerse(-1);
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof stepAlbahesVerse === 'function') stepAlbahesVerse(1);
    });
  }

  // مزامنة قائمة نوع الخط في الشريط العلوي بالقيمة الحالية المحفوظة
  const maxFontSelect = toolbar.querySelector('#albahesMaximizedFontSelect');
  if (maxFontSelect) {
    const curFont = localStorage.getItem('albahes_reader_font') || 'font-amiri';
    maxFontSelect.value = curFont;
  }

  // ربط زر الإغلاق المباشر X لاستعادة الحجم الطبيعي للقسم
  const closeBtn = toolbar.querySelector('.btn-albahes-maximized-close');
  if (closeBtn) {
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      restoreAlbahesMaximizedSection();
    });
  }
  sectionEl.prepend(toolbar);

  // حقن شريط كلمات الآية التفاعلي حصراً في الأقسام الخمسة المرتبطة بالكلمة:
  // (بطاقة رأس الكلمة .albahes-word-header + البطاقات الأربع .albahes-detail-card)
  const isWordScopedSection = sectionEl.classList.contains('albahes-detail-card') || sectionEl.classList.contains('albahes-word-header');
  const words = (albahesState.currentData && albahesState.currentData.words) ? albahesState.currentData.words : [];
  const headerEl = sectionEl.querySelector('.albahes-card-title, .albahes-word-lead');
  const oldWordsBar = sectionEl.querySelector('.albahes-maximized-words-bar');
  if (oldWordsBar) oldWordsBar.remove();
  if (isWordScopedSection && headerEl && words.length > 0) {
    const isQeraatCard = !!sectionEl.querySelector('#albahesSelectedWordQeraat');
    const currentWordIdx = typeof albahesState.selectedWordIndex === 'number' ? albahesState.selectedWordIndex : 0;
    const wordsBar = document.createElement('div');
    wordsBar.className = 'albahes-maximized-words-bar';
    wordsBar.setAttribute('role', 'region');
    wordsBar.setAttribute('aria-label', 'كلمات الآية الكريمة');
    wordsBar.dataset.isQeraat = isQeraatCard ? '1' : '0';
    renderAlbahesMaximizedWordsBar(wordsBar, words, currentWordIdx, isQeraatCard);

    // تفويض حدث نقر واحد على الشريط فقط (صفر تسرب ذاكرة)
    wordsBar.addEventListener('click', (e) => {
      e.stopPropagation();
      const filterBtn = e.target.closest('.albahes-qeraat-filter-btn');
      if (filterBtn) {
        const mode = filterBtn.dataset.filterMode;
        const khilafOnly = mode === 'khilaf';
        wordsBar.classList.toggle('khilaf-only', khilafOnly);
        wordsBar.querySelectorAll('.albahes-qeraat-filter-btn').forEach((btn) => {
          btn.classList.toggle('active', btn === filterBtn);
        });
        // عند تفعيل مواضع الخلاف فقط، إن كانت الكلمة الحالية بلا خلاف ننتقل تلقائياً لأول موضع خلاف
        if (khilafOnly) {
          const curActive = wordsBar.querySelector('.albahes-max-word-chip.active');
          if (!curActive || !curActive.classList.contains('has-khilaf')) {
            const firstKhilaf = wordsBar.querySelector('.albahes-max-word-chip.has-khilaf');
            if (firstKhilaf && typeof selectAlbahesWord === 'function') {
              selectAlbahesWord(Number(firstKhilaf.dataset.wordIdx));
            }
          }
        }
        return;
      }
      const chip = e.target.closest('.albahes-max-word-chip');
      if (chip) {
        const targetIdx = Number(chip.dataset.wordIdx);
        if (!Number.isNaN(targetIdx) && typeof selectAlbahesWord === 'function') {
          selectAlbahesWord(targetIdx);
        }
      }
    });
    headerEl.insertAdjacentElement('afterend', wordsBar);
    const activeChip = wordsBar.querySelector('.albahes-max-word-chip.active');
    if (activeChip && typeof activeChip.scrollIntoView === 'function') {
      requestAnimationFrame(() => {
        try { activeChip.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (_) {}
      });
    }
  }

  // تحديث أيقونة زر التكبير إن وُجد
  const expandBtn = sectionEl.querySelector('.albahes-card-expand-btn');
  if (expandBtn) {
    expandBtn.textContent = '🗗';
    expandBtn.title = 'استعادة الحجم الطبيعي';
  }
}

function initAlbahesMaximizeInteractions() {
  const modal = document.getElementById('albahesExplorerModal');
  if (!modal) return;
  const targetSections = modal.querySelectorAll(
    '#albahesTajweedBox, .albahes-word-header, .albahes-detail-card, .albahes-tafsir-section, .albahes-extra-box'
  );
  targetSections.forEach(sec => {
    // 1. تحديد عنصر الترويسة لكل قسم
    let headerEl = sec.querySelector('.albahes-card-title, .albahes-tajweed-title, .albahes-extra-title, .albahes-word-lead');
    if (!headerEl && sec.classList.contains('albahes-tafsir-section')) {
      headerEl = sec.querySelector('.albahes-tafsir-header-bar');
    }
    if (headerEl) {
      headerEl.classList.add('albahes-expand-trigger');
      headerEl.title = headerEl.title || 'انقر لتكبير القسم على كامل مساحة النافذة';

      // 2. حقن زر التكبير الصغير ⛶ إن لم يكن موجوداً
      if (!sec.querySelector('.albahes-card-expand-btn')) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'albahes-card-expand-btn';
        btn.innerHTML = '⛶';
        btn.title = 'تكبير لملء النافذة (أو انقر على الترويسة)';
        btn.onclick = (e) => {
          e.stopPropagation();
          toggleAlbahesSectionMaximize(sec);
        };
        if (sec.classList.contains('albahes-tafsir-section')) {
          const actionsWrap = sec.querySelector('.albahes-tafsir-actions');
          if (actionsWrap) actionsWrap.appendChild(btn);
          else headerEl.appendChild(btn);
        } else {
          headerEl.appendChild(btn);
        }
      }
    }
  });

  // تهيئة مستمعات الأحداث العامة مرة واحدة فقط
  if (!modal._albahesMaximizeInitialized) {
    modal._albahesMaximizeInitialized = true;

    // حدث النقر على جسم النافذة (Delegation)
    const modalBody = modal.querySelector('.albahes-modal-body');
    if (modalBody) {
      modalBody.addEventListener('click', (e) => {
        // حماية تظليل النصوص للنسخ
        if (window.getSelection() && window.getSelection().toString().trim().length > 0) return;

        // حماية الأدوات التفاعلية (أزرار، حقول، شرائح، خطوط، وشريط كلمات الآية المكبر...)
        if (e.target.closest('button, select, input, a, textarea, .albahes-word-chip, .albahes-tab-btn, .btn-albahes-action, .albahes-typography-toolbar, .albahes-size-controls, .albahes-font-control, .albahes-tafsir-body, .albahes-card-content, .albahes-extra-content, .albahes-tajweed-content, .albahes-word-meaning, .albahes-words-wrap, .albahes-maximized-words-bar, .albahes-maximized-words-grid, .albahes-max-word-chip, .albahes-qeraat-filter-bar, .albahes-qeraat-filter-btn')) {
          return;
        }

        // إذا كان النقر على ترويسة القسم
        const trigger = e.target.closest('.albahes-expand-trigger, .albahes-card-title, .albahes-tajweed-title, .albahes-extra-title, .albahes-word-lead');
        if (trigger) {
          const sec = trigger.closest('#albahesTajweedBox, .albahes-word-header, .albahes-detail-card, .albahes-tafsir-section, .albahes-extra-box');
          if (sec) {
            toggleAlbahesSectionMaximize(sec);
            return;
          }
        }

        // إذا كان هناك قسم مكبر حالياً ونقر المستخدم على هامشه أو شريطه
        const currentMax = modal.querySelector('.albahes-section-maximized');
        if (currentMax && currentMax.contains(e.target)) {
          restoreAlbahesMaximizedSection();
        }
      });
    }

    // دعم زر Escape لاستعادة القسم المكبر أولاً
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        const isMaximized = document.querySelector('.albahes-section-maximized');
        if (isMaximized) {
          e.preventDefault();
          e.stopPropagation();
          restoreAlbahesMaximizedSection();
        }
      }
    }, true);

    // إعادة مواءمة ارتفاع الصناديق عند تغيير مقاس الشاشة
    window.addEventListener('resize', () => {
      if (modal.style.display !== 'none' && typeof syncAlbahesExtraBoxesHeight === 'function') {
        syncAlbahesExtraBoxesHeight();
      }
    });
  }
}

window.onSelectAlbahesSearchResult = onSelectAlbahesSearchResult;
window.restoreAlbahesMaximizedSection = restoreAlbahesMaximizedSection;
window.toggleAlbahesSectionMaximize = toggleAlbahesSectionMaximize;
window.initAlbahesMaximizeInteractions = initAlbahesMaximizeInteractions;
window.syncAlbahesExtraBoxesHeight = syncAlbahesExtraBoxesHeight;

// ============================================================================
// مدير تحميل وتثبيت حزمة موسوعة الباحث القرآني (On-Demand + Resumable + Local)
// ============================================================================
let _albahesPackPollTimer = null;
let _albahesPackTargetSurah = 1;
let _albahesPackTargetAyah = 1;

function _fmtPackSpeed(bps) {
  if (!bps || bps <= 0) return '';
  if (bps >= 1048576) return `${(bps / 1048576).toFixed(2)} MB/ث`;
  return `${Math.round(bps / 1024)} KB/ث`;
}

function _stopAlbahesPackPolling() {
  if (_albahesPackPollTimer) {
    clearInterval(_albahesPackPollTimer);
    _albahesPackPollTimer = null;
  }
}

function renderAlbahesPackInstallerCard(surah, ayah, statusObj) {
  _albahesPackTargetSurah = surah || 1;
  _albahesPackTargetAyah = ayah || 1;
  const wordsContainer = document.getElementById('albahesWordsContainer');
  if (!wordsContainer) return;
  const st = statusObj || {};
  const state = st.state || 'NOT_INSTALLED';
  const pct = Number(st.progress_percent || 0).toFixed(1);
  const dlMb = ((st.downloaded_bytes || 0) / 1048576).toFixed(1);
  const totMb = st.total_bytes ? (st.total_bytes / 1048576).toFixed(1) : (st.pack_size_mb || 41.25);
  const freeMb = st.free_space_bytes ? Math.round(st.free_space_bytes / 1048576) : null;
  const speedTxt = _fmtPackSpeed(st.speed_bps);
  const isWorking = (state === 'DOWNLOADING' || state === 'VERIFYING' || state === 'UNPACKING');
  const isPaused = (state === 'PAUSED' || (st.has_partial && !isWorking));
  const dlBtnText = isPaused
    ? `▶️ استئناف التحميل (${dlMb} / ${totMb} MB)`
    : `📥 تحميل الموسوعة من الإنترنت (${st.pack_size_mb || 41.25} MB)`;
  wordsContainer.innerHTML = `
    <div class="albahes-pack-card" dir="rtl">
      <div class="albahes-pack-hero">
        <span class="albahes-pack-icon">📚</span>
        <div>
          <h4 class="albahes-pack-title">موسوعة «الجامع في التفسير وعلوم الآية» غير مثبّتة حالياً</h4>
          <p class="albahes-pack-sub">تم فصل الموسوعة اختيارياً للحفاظ على خفة حجم البرنامج وتسهيل تنزيله؛ يمكنك تحميلها مرة واحدة الآن (يدعم استئناف التحميل عند انقطاع الشبكة) أو تثبيتها من ملف محلي بدون إنترنت.</p>
        </div>
      </div>

      <div class="albahes-pack-features">
        <span>📖 6 تفاسير معتمدة</span>
        <span>🔤 الإعراب التفصيلي</span>
        <span>🌿 الصرف والجذور</span>
        <span>🎙️ القراءات وتوجيهها</span>
        <span>🔎 غريب المفردات</span>
        <span>🔗 متشابهات العبارات</span>
      </div>

      <div class="albahes-pack-meta">
        <span>📦 حجم التحميل المضغوط: <strong>${st.pack_size_mb || 41.25} MB</strong></span>
        <span>💾 المساحة المطلوبة بعد فك الضغط: <strong>~${Math.round(st.raw_size_mb || 224)} MB</strong></span>
        ${freeMb !== null ? `<span>💽 المتاح على جهازك: <strong>${freeMb} MB</strong></span>` : ''}
      </div>

      ${(isWorking || isPaused) ? `
        <div class="albahes-pack-progress-wrap">
          <div class="albahes-pack-progress-top">
            <span>${st.stage_label || (isPaused ? 'التحميل متوقف مؤقتاً' : 'جاري التحميل...')}</span>
            <span><strong>${pct}%</strong> ${state === 'DOWNLOADING' ? `(${dlMb} / ${totMb} MB${speedTxt ? ' • ' + speedTxt : ''})` : ''}</span>
          </div>
          <div class="albahes-pack-progress-track">
            <div class="albahes-pack-progress-fill" style="width: ${Math.min(100, Number(pct))}%;"></div>
          </div>
        </div>
      ` : ''}

      ${st.error ? `<div class="albahes-pack-error">⚠️ ${st.error}</div>` : ''}

      <div class="albahes-pack-actions">
        ${isWorking ? `
          ${state === 'DOWNLOADING' ? `<button type="button" class="btn btn-outline" onclick="pauseAlbahesPackDownload()">⏸️ إيقاف مؤقت</button>` : ''}
        ` : `
          <button type="button" class="btn btn-primary" onclick="startAlbahesPackDownload()">${dlBtnText}</button>
          <button type="button" class="btn btn-outline" onclick="triggerAlbahesLocalInstall()">📂 تثبيت من ملف محلي (بدون إنترنت)</button>
          <input type="file" id="albahesLocalPackInput" accept=".db,.gz,.xz" style="display:none;" onchange="handleAlbahesLocalFilePicked(this)">
        `}
      </div>
    </div>
  `;
  if (isWorking && !_albahesPackPollTimer) {
    _albahesPackPollTimer = setInterval(pollAlbahesPackStatus, 700);
  } else if (!isWorking) {
    _stopAlbahesPackPolling();
  }
}

async function pollAlbahesPackStatus() {
  try {
    const resp = await fetch('/api/albahes/status');
    if (!resp.ok) return;
    const st = await resp.json();
    if (st.installed && st.state === 'READY') {
      _stopAlbahesPackPolling();
      if (typeof showToast === 'function') showToast('تم تثبيت موسوعة الباحث القرآني بنجاح!', 'success');
      await loadAlbahesVerse(_albahesPackTargetSurah, _albahesPackTargetAyah);
      return;
    }
    renderAlbahesPackInstallerCard(_albahesPackTargetSurah, _albahesPackTargetAyah, st);
  } catch (_) {}
}

window.startAlbahesPackDownload = async function () {
  try {
    const resp = await fetch('/api/albahes/pack/download/start', { method: 'POST' });
    const st = await resp.json();
    renderAlbahesPackInstallerCard(_albahesPackTargetSurah, _albahesPackTargetAyah, st);
    _stopAlbahesPackPolling();
    _albahesPackPollTimer = setInterval(pollAlbahesPackStatus, 650);
  } catch (e) {
    if (typeof showToast === 'function') showToast('تعذر بدء التحميل: ' + e.message, 'error');
  }
};

window.pauseAlbahesPackDownload = async function () {
  try {
    const resp = await fetch('/api/albahes/pack/download/pause', { method: 'POST' });
    const st = await resp.json();
    _stopAlbahesPackPolling();
    renderAlbahesPackInstallerCard(_albahesPackTargetSurah, _albahesPackTargetAyah, st);
  } catch (_) {}
};

window.triggerAlbahesLocalInstall = function () {
  const inp = document.getElementById('albahesLocalPackInput');
  if (inp) {
    inp.value = '';
    inp.click();
  }
};

window.handleAlbahesLocalFilePicked = async function (inputEl) {
  const file = inputEl && inputEl.files && inputEl.files[0];
  if (!file) return;
  renderAlbahesPackInstallerCard(_albahesPackTargetSurah, _albahesPackTargetAyah, {
    state: 'UNPACKING',
    stage_label: `جاري قراءة وتثبيت الملف المحلي: ${file.name}...`,
    progress_percent: 25,
  });
  try {
    const resp = await fetch('/api/albahes/pack/install-local', {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: file,
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || 'فشل التثبيت المحلي');
    if (typeof showToast === 'function') showToast('تم تثبيت موسوعة الباحث القرآني محلياً بنجاح!', 'success');
    await loadAlbahesVerse(_albahesPackTargetSurah, _albahesPackTargetAyah);
  } catch (err) {
    renderAlbahesPackInstallerCard(_albahesPackTargetSurah, _albahesPackTargetAyah, {
      state: 'ERROR',
      error: err.message || 'تعذر تثبيت الملف المحلي.',
    });
  }
};
