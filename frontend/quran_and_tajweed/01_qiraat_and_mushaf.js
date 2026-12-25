/* =========================================================
   دوال منظومة الإقراء وتصحيح التلاوة بالقراءات العشر ومتابعة الإتقان
   ========================================================= */
const QIRAAT_CONFIG = {
  'عاصم الكوفي': {
    title: 'الإمام عاصم الكوفي',
    bothRuwat: 'عاصم (براوييه: شعبة وحفص)',
    ruwat: [
      { id: 'حفص (عن عاصم)', label: 'حفص (عن عاصم)', short: 'حفص' },
      { id: 'شعبة (عن عاصم)', label: 'شعبة (عن عاصم)', short: 'شعبة' }
    ]
  },
  'نافع المدني': {
    title: 'الإمام نافع المدني',
    bothRuwat: 'نافع (براوييه: قالون وورش)',
    ruwat: [
      { id: 'قالون (عن نافع)', label: 'قالون (عن نافع)', short: 'قالون' },
      { id: 'ورش (عن نافع)', label: 'ورش (عن نافع)', short: 'ورش' }
    ]
  },
  'ابن كثير المكي': {
    title: 'الإمام ابن كثير المكي',
    bothRuwat: 'ابن كثير (براوييه: البزي وقنبل)',
    ruwat: [
      { id: 'البزي (عن ابن كثير)', label: 'البزي (عن ابن كثير)', short: 'البزي' },
      { id: 'قنبل (عن ابن كثير)', label: 'قنبل (عن ابن كثير)', short: 'قنبل' }
    ]
  },
  'أبو عمرو البصري': {
    title: 'الإمام أبو عمرو البصري',
    bothRuwat: 'أبو عمرو (براوييه: الدوري والسوسي)',
    ruwat: [
      { id: 'الدوري (عن أبي عمرو)', label: 'الدوري (عن أبي عمرو)', short: 'الدوري عن أبي عمرو' },
      { id: 'السوسي (عن أبي عمرو)', label: 'السوسي (عن أبي عمرو)', short: 'السوسي' }
    ]
  },
  'ابن عامر الشامي': {
    title: 'الإمام ابن عامر الشامي',
    bothRuwat: 'ابن عامر (براوييه: هشام وابن ذكوان)',
    ruwat: [
      { id: 'هشام (عن ابن عامر)', label: 'هشام (عن ابن عامر)', short: 'هشام' },
      { id: 'ابن ذكوان (عن ابن عامر)', label: 'ابن ذكوان (عن ابن عامر)', short: 'ابن ذكوان' }
    ]
  },
  'حمزة الكوفي': {
    title: 'الإمام حمزة الكوفي',
    bothRuwat: 'حمزة (براوييه: خلف وخلاد)',
    ruwat: [
      { id: 'خلف (عن حمزة)', label: 'خلف (عن حمزة)', short: 'خلف عن حمزة' },
      { id: 'خلاد (عن حمزة)', label: 'خلاد (عن حمزة)', short: 'خلاد' }
    ]
  },
  'الكسائي الكوفي': {
    title: 'الإمام الكسائي الكوفي',
    bothRuwat: 'الكسائي (براوييه: أبو الحارث والدوري)',
    ruwat: [
      { id: 'أبو الحارث (عن الكسائي)', label: 'أبو الحارث (عن الكسائي)', short: 'أبو الحارث' },
      { id: 'الدوري (عن الكسائي)', label: 'الدوري (عن الكسائي)', short: 'الدوري عن الكسائي' }
    ]
  },
  'أبو جعفر المدني': {
    title: 'الإمام أبو جعفر المدني',
    bothRuwat: 'أبو جعفر (براوييه: ابن وردان وابن جماز)',
    ruwat: [
      { id: 'ابن وردان (عن أبي جعفر)', label: 'ابن وردان (عن أبي جعفر)', short: 'ابن وردان' },
      { id: 'ابن جماز (عن أبي جعفر)', label: 'ابن جماز (عن أبي جعفر)', short: 'ابن جماز' }
    ]
  },
  'يعقوب الحضرمي': {
    title: 'الإمام يعقوب الحضرمي',
    bothRuwat: 'يعقوب (براوييه: رويس وروح)',
    ruwat: [
      { id: 'رويس (عن يعقوب)', label: 'رويس (عن يعقوب)', short: 'رويس' },
      { id: 'روح (عن يعقوب)', label: 'روح (عن يعقوب)', short: 'روح' }
    ]
  },
  'خلف العاشر': {
    title: 'الإمام خلف بن هشام (العاشر)',
    bothRuwat: 'خلف العاشر (براوييه: إسحاق وإدريس)',
    ruwat: [
      { id: 'إسحاق (عن خلف العاشر)', label: 'إسحاق (عن خلف العاشر)', short: 'إسحاق' },
      { id: 'إدريس (عن خلف العاشر)', label: 'إدريس (عن خلف العاشر)', short: 'إدريس' }
    ]
  }
};
const QARI_TO_RUWAT_MAP = {
  'نافع المدني': ['قالون', 'ورش'],
  'ابن كثير المكي': ['البزي', 'قنبل'],
  'أبو عمرو البصري': ['الدوري عن أبي عمرو', 'السوسي'],
  'ابن عامر الشامي': ['هشام', 'ابن ذكوان'],
  'عاصم الكوفي': ['حفص', 'شعبة'],
  'حمزة الكوفي': ['خلف عن حمزة', 'خلاد'],
  'الكسائي الكوفي': ['أبو الحارث', 'الدوري عن الكسائي'],
  'أبو جعفر المدني': ['ابن وردان', 'ابن جماز'],
  'يعقوب الحضرمي': ['رويس', 'روح'],
  'خلف العاشر': ['إسحاق', 'إدريس']
};
const RAWI_TO_QARI_MAP = {
  'حفص': { qari: 'عاصم الكوفي', tareeq: 'من طريق الشاطبية' },
  'شعبة': { qari: 'عاصم الكوفي', tareeq: 'من طريق الشاطبية' },
  'ورش': { qari: 'نافع المدني', tareeq: 'طريق الأزرق' },
  'قالون': { qari: 'نافع المدني', tareeq: 'من طريق الشاطبية' },
  'الدوري عن أبي عمرو': { qari: 'أبو عمرو البصري', tareeq: 'من طريق الشاطبية' },
  'السوسي': { qari: 'أبو عمرو البصري', tareeq: 'من طريق الشاطبية' },
  'البزي': { qari: 'ابن كثير المكي', tareeq: 'من طريق الشاطبية' },
  'قنبل': { qari: 'ابن كثير المكي', tareeq: 'من طريق الشاطبية' },
  'هشام': { qari: 'ابن عامر الشامي', tareeq: 'من طريق الشاطبية' },
  'ابن ذكوان': { qari: 'ابن عامر الشامي', tareeq: 'من طريق الشاطبية' },
  'خلف عن حمزة': { qari: 'حمزة الكوفي', tareeq: 'من طريق الشاطبية' },
  'خلاد': { qari: 'حمزة الكوفي', tareeq: 'من طريق الشاطبية' },
  'أبو الحارث': { qari: 'الكسائي الكوفي', tareeq: 'من طريق الشاطبية' },
  'الدوري عن الكسائي': { qari: 'الكسائي الكوفي', tareeq: 'من طريق الشاطبية' },
  'ابن وردان': { qari: 'أبو جعفر المدني', tareeq: 'من طريق الدرة المضية' },
  'ابن جماز': { qari: 'أبو جعفر المدني', tareeq: 'من طريق الدرة المضية' },
  'رويس': { qari: 'يعقوب الحضرمي', tareeq: 'من طريق الدرة المضية' },
  'روح': { qari: 'يعقوب الحضرمي', tareeq: 'من طريق الدرة المضية' },
  'إسحاق': { qari: 'خلف العاشر', tareeq: 'من طريق الدرة المضية' },
  'إدريس': { qari: 'خلف العاشر', tareeq: 'من طريق الدرة المضية' },
  'عاصم (براوييه: شعبة وحفص)': { qari: 'عاصم الكوفي', tareeq: 'من طريق الشاطبية' },
  'نافع (براوييه: قالون وورش)': { qari: 'نافع المدني', tareeq: 'من طريق الشاطبية' },
  'ابن كثير (براوييه: البزي وقنبل)': { qari: 'ابن كثير المكي', tareeq: 'من طريق الشاطبية' },
  'أبو عمرو (براوييه: الدوري والسوسي)': { qari: 'أبو عمرو البصري', tareeq: 'من طريق الشاطبية' },
  'ابن عامر (براوييه: هشام وابن ذكوان)': { qari: 'ابن عامر الشامي', tareeq: 'من طريق الشاطبية' },
  'حمزة (براوييه: خلف وخلاد)': { qari: 'حمزة الكوفي', tareeq: 'من طريق الشاطبية' },
  'الكسائي (براوييه: أبو الحارث والدوري)': { qari: 'الكسائي الكوفي', tareeq: 'من طريق الشاطبية' },
  'أبو جعفر (براوييه: ابن وردان وابن جماز)': { qari: 'أبو جعفر المدني', tareeq: 'من طريق الدرة المضية' },
  'يعقوب (براوييه: رويس وروح)': { qari: 'يعقوب الحضرمي', tareeq: 'من طريق الدرة المضية' },
  'خلف العاشر (براوييه: إسحاق وإدريس)': { qari: 'خلف العاشر', tareeq: 'من طريق الدرة المضية' }
};

/**
 * دالة كشف واسترجاع نظام التلاوة والإقراء المرافق لختمة الطالب بدقة فائقة
 * تميز بين: نظام القراءة الكاملة (براوييها معاً)، نظام الرواية المفردة، ونظام جمع القراءات
 */

function detectStudentRecitationSystem(student) {
  if (!student) {
    return { mode: 'riwayah', qari: 'عاصم الكوفي', rawi: 'حفص (عن عاصم)', tareeq: 'من طريق الشاطبية', targetForMode: '' };
  }
  const primaryStr = (student.target_qiraat || student.primary_path_display || '').trim();
  const notesStr = (student.notes || '').trim();
  const nameStr = (student.name || '').trim();

  // تحديد السلسلة المعتمدة لكشف النظام مع إعطاء الأولوية القصوى لحقل target_qiraat الحصري
  const targetForMode = primaryStr || `${notesStr} ${nameStr}`;

  // 1. فحص نظام جمع القراءات (العشر / الجمع / جمع القراءات / السبع / الدرة / الطيبة)
  const isJam = /العشر|جمع|السبع(?!\s*رواية)|طيبة|الطيب/.test(targetForMode);

  // 2. فحص نظام القراءة الكاملة براوييها معاً

  // علامات القراءة الكاملة: اشتمال النص على "بروايتيه" أو "براوييه" أو "قراءة كاملة" أو كلمة "قراءة" دون أن تكون متبوعة برواية مفردة
  let isQiraah = false;
  if (!isJam) {
    if (/بروايتي|براويي|كاملة/.test(targetForMode)) {
      isQiraah = true;
    } else if (targetForMode.includes('قراءة') && !/رواية\s+[^\s]+\s+عن/.test(targetForMode)) {
      isQiraah = true;
    }
  }
  const mode = isJam ? 'jam' : (isQiraah ? 'qiraah' : 'riwayah');

  // استخراج الإمام القارئ
  let detectedQari = student.primary_qari || null;
  let detectedRawi = student.primary_rawi || null;
  let detectedTareeq = student.primary_tareeq || null;
  const qariKeys = typeof QIRAAT_CONFIG !== 'undefined' ? Object.keys(QIRAAT_CONFIG) : [
    'عاصم الكوفي', 'نافع المدني', 'ابن كثير المكي', 'أبو عمرو البصري',
    'ابن عامر الشامي', 'حمزة الكوفي', 'الكسائي الكوفي', 'أبو جعفر المدني',
    'يعقوب الحضرمي', 'خلف العاشر'
  ];

  // أ. البحث عن اسم الإمام في targetForMode أولاً
  if (!detectedQari) {
    for (const q of qariKeys) {
      const baseName = q.split(' ')[0]; // مثل 'حمزة'، 'عاصم'، 'نافع'
      if (targetForMode.includes(q) || (targetForMode.includes(baseName) && (targetForMode.includes('إمام') || targetForMode.includes('قراءة') || targetForMode.includes('عن')))) {
        detectedQari = q;
        break;
      }
    }
  }

  // ب. البحث عن الراوي في targetForMode
  if (typeof RAWI_TO_QARI_MAP !== 'undefined') {
    for (const rName in RAWI_TO_QARI_MAP) {
      if (targetForMode.includes(rName)) {
        detectedRawi = rName;
        if (!detectedQari) detectedQari = RAWI_TO_QARI_MAP[rName].qari;
        if (!detectedTareeq) detectedTareeq = RAWI_TO_QARI_MAP[rName].tareeq;
        break;
      }
    }
  }

  // ج. التحري الاحتياطي في الملاحظات والاسم فقط إن لم يتحدد الإمام بعد
  if (!detectedQari) {
    const fullSearch = `${notesStr} ${nameStr}`;
    for (const q of qariKeys) {
      if (fullSearch.includes(q)) {
        detectedQari = q;
        break;
      }
    }
    if (!detectedQari && typeof RAWI_TO_QARI_MAP !== 'undefined') {
      for (const rName in RAWI_TO_QARI_MAP) {
        if (fullSearch.includes(rName)) {
          detectedRawi = rName;
          detectedQari = RAWI_TO_QARI_MAP[rName].qari;
          if (!detectedTareeq) detectedTareeq = RAWI_TO_QARI_MAP[rName].tareeq;
          break;
        }
      }
    }
  }
  detectedQari = detectedQari || 'عاصم الكوفي';

  // إذا كان نمط الإقراء هو "القراءة الكاملة براوييها معاً"، فيجب حتماً أن يكون الراوي هو الإمام براوييه معاً (bothRuwat)
  if (mode === 'qiraah' && typeof QIRAAT_CONFIG !== 'undefined' && QIRAAT_CONFIG[detectedQari]) {
    detectedRawi = QIRAAT_CONFIG[detectedQari].bothRuwat;
  }

  // تحديد الطريق القرائي المعتمد
  if (!detectedTareeq) {
    if (targetForMode.includes('أزرق') || targetForMode.includes('الأزرق')) detectedTareeq = 'طريق الأزرق';
    else if (targetForMode.includes('أصبهاني') || targetForMode.includes('الأصبهاني')) detectedTareeq = 'طريق الأصبهاني';
    else if (targetForMode.includes('طيبة') || targetForMode.includes('طيبة النشر')) detectedTareeq = 'من طريق طيبة النشر';
    else if (targetForMode.includes('درة') || targetForMode.includes('الدرة')) detectedTareeq = 'من طريق الدرة';
    else if (targetForMode.includes('شاطبية') || targetForMode.includes('الشاطبية')) detectedTareeq = 'من طريق الشاطبية';
    else detectedTareeq = 'من طريق الشاطبية';
  }
  return { mode, qari: detectedQari, rawi: detectedRawi, tareeq: detectedTareeq, targetForMode };
}

function formatReadingModeBadge(mode) {
  return mode === 'القراءة غيباً من الحفظ'
    ? '🧠 القراءة غيباً من الحفظ'
    : '📖 القراءة نظراً من المصحف';
}

function syncSessionReadingModeRadios(mode) {
  const isGhayb = mode === 'القراءة غيباً من الحفظ';
  const rGhayb = document.getElementById('sessReadingModeGhayb');
  if (rGhayb) rGhayb.checked = isGhayb;
  const rNadhar = document.getElementById('sessReadingModeNadhar');
  if (rNadhar) rNadhar.checked = !isGhayb;
}

function onSessionReadingModeChanged(newMode) {
  const currentMode = appState.confirmedReadingMode || 'القراءة نظراً من المصحف';
  if (newMode === currentMode) return;

  // إبقاء الاختيار الحالي مؤقتاً حتى يتم تأكيد التغيير في الاتجاهين
  syncSessionReadingModeRadios(currentMode);
  openReadingModeConfirmModal(currentMode, newMode);
}

function _syncConfirmMixedFieldsUI() {
  const chk = document.getElementById('confirmDocMixedKhatmah');
  const fields = document.getElementById('confirmDocMixedFields');
  if (fields && chk) {
    fields.style.opacity = chk.checked ? '1' : '0.45';
    fields.style.pointerEvents = chk.checked ? 'auto' : 'none';
  }
  const surahSel = document.getElementById('confirmMixedUntilSurah');
  const ayInput = document.getElementById('confirmMixedUntilAyah');
  if (surahSel && ayInput && typeof window.getSurahMaxAyahs === 'function') {
    const maxAy = window.getSurahMaxAyahs(surahSel.value || '');
    ayInput.max = String(maxAy);
    ayInput.placeholder = surahSel.value ? `1 - ${maxAy}` : 'رقم الآية';
  }
}

function openReadingModeConfirmModal(oldMode, newMode) {
  appState.pendingOldReadingMode = oldMode;
  appState.pendingReadingMode = newMode;
  const modal = document.getElementById('readingModeConfirmModal');
  const oldBadge = document.getElementById('confirmOldModeBadge');
  const newBadge = document.getElementById('confirmNewModeBadge');
  if (oldBadge) {
    oldBadge.textContent = formatReadingModeBadge(oldMode);
  }
  if (newBadge) {
    newBadge.textContent = formatReadingModeBadge(newMode);
  }

  // إظهار خيار التوثيق التلقائي للتحوّل (غيباً -> نظراً) عند وجود طالب مختار
  const mixedBox = document.getElementById('readingModeMixedDocBox');
  const studentId = document.getElementById('sessStudentSelect')?.value || '';
  const isGhaybToNadhar = String(oldMode || '').includes('غيب') && String(newMode || '').includes('نظر');
  if (mixedBox) {
    if (isGhaybToNadhar && studentId) {
      mixedBox.style.display = 'block';
      const lastSurahRaw = (document.getElementById('lastSessSurah')?.textContent || '').trim();
      const lastToAyahRaw = (document.getElementById('lastSessToVerse')?.textContent || '').trim();
      const hasLastSession = !!(lastSurahRaw && lastSurahRaw !== '-' && lastSurahRaw !== '--');
      const surahSel = document.getElementById('confirmMixedUntilSurah');
      const ayInput = document.getElementById('confirmMixedUntilAyah');
      const chk = document.getElementById('confirmDocMixedKhatmah');
      const hintEl = document.getElementById('confirmMixedAutoHint');

      if (surahSel && typeof window.buildQuranSurahOptionsHtml === 'function') {
        surahSel.innerHTML = window.buildQuranSurahOptionsHtml(hasLastSession ? lastSurahRaw : '');
        surahSel.onchange = _syncConfirmMixedFieldsUI;
      }
      if (ayInput) {
        const parsedAy = hasLastSession ? parseInt(lastToAyahRaw, 10) : NaN;
        ayInput.value = (!isNaN(parsedAy) && parsedAy > 0) ? String(parsedAy) : '';
      }
      if (chk) {
        chk.checked = hasLastSession;
        chk.onchange = _syncConfirmMixedFieldsUI;
      }
      if (hintEl) {
        hintEl.textContent = hasLastSession
          ? `تمت تعبئة الموضع تلقائياً من آخر جلسة مسجّلة للطالب (${lastSurahRaw} — آية ${lastToAyahRaw})، ويمكنك تعديله قبل التأكيد.`
          : 'لا توجد جلسة سابقة مسجّلة لهذا الطالب بعد؛ يمكنك تفعيل التوثيق وتحديد السورة والآية يدوياً عند الحاجة.';
      }
      _syncConfirmMixedFieldsUI();
    } else {
      mixedBox.style.display = 'none';
    }
  }

  if (modal) {
    modal.classList.add('active');
    modal.style.display = 'flex';
  }
}

function closeReadingModeConfirmModal() {
  const modal = document.getElementById('readingModeConfirmModal');
  if (modal) {
    modal.classList.remove('active');
    modal.style.display = 'none';
  }
}

async function confirmReadingModeChange() {
  const oldMode = appState.pendingOldReadingMode || appState.confirmedReadingMode || 'القراءة نظراً من المصحف';
  const newMode = appState.pendingReadingMode || 'القراءة غيباً من الحفظ';
  const studentId = document.getElementById('sessStudentSelect')?.value || '';
  const sheikhId = document.getElementById('sessSheikhSelect')?.value || '';
  const isGhaybToNadhar = String(oldMode).includes('غيب') && String(newMode).includes('نظر');
  const docMixedChk = document.getElementById('confirmDocMixedKhatmah');
  const documentMixed = !!(isGhaybToNadhar && studentId && docMixedChk && docMixedChk.checked);
  const untilSurah = documentMixed ? (document.getElementById('confirmMixedUntilSurah')?.value?.trim() || '') : '';
  const rawUntilAyah = documentMixed ? (document.getElementById('confirmMixedUntilAyah')?.value || '') : '';
  const untilAyah = rawUntilAyah ? (parseInt(rawUntilAyah, 10) || null) : null;

  if (documentMixed && untilSurah && untilAyah && typeof window.getSurahMaxAyahs === 'function') {
    const maxAy = window.getSurahMaxAyahs(untilSurah);
    if (untilAyah < 1 || untilAyah > maxAy) {
      showToast(`رقم الآية غير صحيح لـ ${untilSurah} (المسموح من 1 إلى ${maxAy})`, 'warning');
      return;
    }
  }

  appState.confirmedReadingMode = newMode;
  appState.pendingOldReadingMode = null;
  appState.pendingReadingMode = null;
  syncSessionReadingModeRadios(newMode);
  closeReadingModeConfirmModal();

  if (studentId) {
    try {
      const res = await fetch(`/api/students/${studentId}/reading-mode-sync`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reading_mode: newMode,
          document_mixed: documentMixed,
          ghaiban_until_surah: untilSurah || null,
          ghaiban_until_ayah: untilAyah,
          sheikh_id: sheikhId ? parseInt(sheikhId, 10) : null,
        }),
      });
      if (res.ok) {
        if (Array.isArray(appState.students)) {
          const cachedStu = appState.students.find(s => String(s.id) === String(studentId));
          if (cachedStu) cachedStu.reading_mode = newMode;
        }
        if (documentMixed) {
          const locTxt = (untilSurah && untilAyah) ? ` (غيباً إلى الآية ${untilAyah} من ${untilSurah})` : '';
          showToast(`تم التحوّل إلى النظر وتوثيق الختمة الجارية${locTxt} بنجاح`, 'success');
        } else {
          showToast(`تم تأكيد تغيير طريقة القراءة ومزامنتها مع الختمة الجارية: ${newMode}`, 'success');
        }
        return;
      }
    } catch (e) {
      console.warn('reading-mode-sync error:', e);
    }
  }
  showToast(`تم تأكيد تغيير طريقة القراءة إلى: ${newMode}`, 'success');
}

function cancelReadingModeChange() {
  const previousMode = appState.pendingOldReadingMode || appState.confirmedReadingMode || 'القراءة نظراً من المصحف';
  appState.confirmedReadingMode = previousMode;
  syncSessionReadingModeRadios(previousMode);
  appState.pendingOldReadingMode = null;
  appState.pendingReadingMode = null;
  closeReadingModeConfirmModal();
}

/* --- دوال نافذة التحذير من تكرار حفظ الجلسة في نفس اليوم --- */

function openDuplicateSessionWarningModal(detail) {
  const modal = document.getElementById('duplicateSessionWarningModal');
  const nameEl = document.getElementById('dupWarningStudentName');
  const dateEl = document.getElementById('dupWarningDate');
  const surahRow = document.getElementById('dupWarningSurahRow');
  const surahEl = document.getElementById('dupWarningSurah');
  const btnEdit = document.getElementById('btnEditDuplicateSession');
  const studentSelect = document.getElementById('sessStudentSelect');
  const selectedStudentName = studentSelect?.options[studentSelect.selectedIndex]?.text?.replace(/\[.*?\]/g, '')?.replace(/—.*?$/g, '')?.trim() || 'الطالب المحدد';
  if (nameEl) nameEl.textContent = (detail && detail.student_name) || selectedStudentName;
  if (dateEl) dateEl.textContent = (detail && detail.session_date) || document.getElementById('sessDate')?.value || '-';
  if (detail && detail.surah) {
    if (surahRow) surahRow.style.display = 'flex';
    if (surahEl) {
      const versePart = (detail.from_verse && detail.to_verse) ? ` (الآيات ${detail.from_verse} - ${detail.to_verse})` : '';
      surahEl.textContent = `سورة ${detail.surah}${versePart}`;
    }
  } else {
    if (surahRow) surahRow.style.display = 'none';
  }
  appState.duplicateSessionId = detail?.session_id || null;
  if (btnEdit) {
    btnEdit.style.display = appState.duplicateSessionId ? 'inline-flex' : 'none';
  }
  if (modal) {
    modal.classList.add('active');
    modal.style.display = 'flex';
  }
}

function closeDuplicateSessionWarningModal() {
  const modal = document.getElementById('duplicateSessionWarningModal');
  if (modal) {
    modal.classList.remove('active');
    modal.style.display = 'none';
  }
}

function onEditDuplicateSessionClicked() {
  const sId = appState.duplicateSessionId;
  closeDuplicateSessionWarningModal();
  if (sId && typeof openEditSessionModal === 'function') {
    openEditSessionModal(sId);
  }
}

/* =========================================================
   دوال منظومة الإقراء وتصحيح التلاوة بالقراءات العشر ومتابعة الإتقان
   (الرواية المفردة | القراءة الكاملة براوييها | جمع القراءات)
   ========================================================= */
const DURRAH_QARIS = ['أبو جعفر', 'يعقوب', 'خلف العاشر', 'خلف بن هشام'];
const DURRAH_RUWAT = ['ابن وردان', 'ابن جماز', 'رويس', 'روح', 'إسحاق', 'إدريس'];

function isDurrahQari(qariName) {
  if (!qariName) return false;
  return DURRAH_QARIS.some(d => qariName.includes(d));
}

function isDurrahRawi(rawiName) {
  if (!rawiName) return false;
  return DURRAH_RUWAT.some(r => rawiName.includes(r)) || isDurrahQari(rawiName);
}

function populateTareeqForQari(qariName = null, preferredTareeq = null) {
  const tareeqSelect = document.getElementById('sessTareeqSelect');
  if (!tareeqSelect) return;
  const currentMode = appState.activeQiraatType || (document.querySelector('input[name="qiraatSelectionType"]:checked')?.value || 'riwayah');
  const targetQari = qariName || document.getElementById('sessQariSelect')?.value || 'عاصم الكوفي';
  const rawiSelect = document.getElementById('sessRawiSelect');
  const rawiVal = rawiSelect ? rawiSelect.value : '';
  const previousValue = preferredTareeq || tareeqSelect.value;
  let options = [];
  let defaultValue = '';
  if (currentMode === 'jam') {
    const checkedBoxes = document.querySelectorAll('.qari-checkbox:checked');
    const selectedQaris = Array.from(checkedBoxes).map(cb => cb.value);
    const hasShatibiyyah = selectedQaris.length === 0 || selectedQaris.some(q => !isDurrahQari(q));
    const hasDurrah = selectedQaris.some(q => isDurrahQari(q));
    if (hasShatibiyyah && hasDurrah) {
      options = [
        { value: 'من طريق الشاطبية والدرة', label: 'من طريق الشاطبية والدرة' },
        { value: 'من طريق طيبة النشر', label: 'من طريق طيبة النشر' }
      ];
      defaultValue = 'من طريق الشاطبية والدرة';
    } else if (hasDurrah && !hasShatibiyyah) {
      options = [
        { value: 'من طريق الدرة المضية', label: 'من طريق الدرة المضية' },
        { value: 'من طريق طيبة النشر', label: 'من طريق طيبة النشر' }
      ];
      defaultValue = 'من طريق الدرة المضية';
    } else {
      options = [
        { value: 'من طريق الشاطبية', label: 'من طريق الشاطبية' },
        { value: 'من طريق طيبة النشر', label: 'من طريق طيبة النشر' }
      ];
      defaultValue = 'من طريق الشاطبية';
    }
  } else {

    // وضع الرواية المفردة أو القراءة الكاملة
    const isDurrah = isDurrahQari(targetQari) || (currentMode === 'riwayah' && isDurrahRawi(rawiVal));
    if (isDurrah) {

      // القراء الثلاثة ورواتهم: إما من طريق الدرة المضية وإما من طريق طيبة النشر فقط
      options = [
        { value: 'من طريق الدرة المضية', label: 'من طريق الدرة المضية' },
        { value: 'من طريق طيبة النشر', label: 'من طريق طيبة النشر' }
      ];
      defaultValue = 'من طريق الدرة المضية';
    } else {

      // القراء السبعة ورواتهم: إما من طريق الشاطبية وإما من طريق طيبة النشر فقط
      options = [
        { value: 'من طريق الشاطبية', label: 'من طريق الشاطبية' },
        { value: 'من طريق طيبة النشر', label: 'من طريق طيبة النشر' }
      ];
      defaultValue = 'من طريق الشاطبية';
    }
  }

  // إعادة بناء خيارات القائمة المنسدلة بدقة
  tareeqSelect.innerHTML = '';
  options.forEach(opt => {
    const el = document.createElement('option');
    el.value = opt.value;
    el.textContent = opt.label;
    tareeqSelect.appendChild(el);
  });
  if (previousValue && options.some(o => o.value === previousValue)) {
    tareeqSelect.value = previousValue;
  } else {
    tareeqSelect.value = defaultValue;
  }
}

function autoSelectTareeqForQari(qariName) {
  populateTareeqForQari(qariName);
}

function populateRuwatForQari(qariName, targetRawi = null) {
  const rawiSelect = document.getElementById('sessRawiSelect');
  if (!rawiSelect) return;
  const config = QIRAAT_CONFIG[qariName];
  if (!config) return;
  const currentMode = appState.activeQiraatType || (document.querySelector('input[name="qiraatSelectionType"]:checked')?.value || 'riwayah');
  rawiSelect.innerHTML = '';
  if (currentMode === 'jam') {

    // وضع جمع القراءات: براوييه لجميع القراء المختارين
    const optJam = document.createElement('option');
    optJam.value = 'براوييه لجميع القراء المختارين (جمع قراءات)';
    optJam.textContent = '🔒 براوييه لجميع القراء (جمع قراءات)';
    optJam.selected = true;
    rawiSelect.appendChild(optJam);
    rawiSelect.disabled = true;
    return;
  }

  // في وضعي الرواية المفردة والقراءة الكاملة:
  // تكون القائمة مفعلة ومتاحة دائماً لاختيار الراوي المفرد أو الإمام براوييه
  rawiSelect.disabled = false;
  if (currentMode === 'qiraah') {
    // 1. في نمط القراءة الكاملة براوييها: خيار الإمام براوييه معاً في الصدارة ومختار تلقائياً
    if (config.bothRuwat) {
      const optBoth = document.createElement('option');
      optBoth.value = config.bothRuwat;
      optBoth.textContent = config.bothRuwat;
      optBoth.setAttribute('data-is-both', 'true');
      rawiSelect.appendChild(optBoth);
    }
    // إضافة الرواة المفردين للتحويل السلس
    config.ruwat.forEach(r => {
      const opt = document.createElement('option');
      opt.value = r.id;
      opt.textContent = r.label;
      rawiSelect.appendChild(opt);
    });
    // في نمط القراءة الكاملة: نلزم المستطيل باختيار صيغة براوييه دائماً
    if (config.bothRuwat) {
      rawiSelect.value = config.bothRuwat;
    }
  } else {
    // نمط الرواية المفردة
    config.ruwat.forEach(r => {
      const opt = document.createElement('option');
      opt.value = r.id;
      opt.textContent = r.label;
      rawiSelect.appendChild(opt);
    });
    if (config.bothRuwat) {
      const optBoth = document.createElement('option');
      optBoth.value = config.bothRuwat;
      optBoth.textContent = config.bothRuwat;
      optBoth.setAttribute('data-is-both', 'true');
      rawiSelect.appendChild(optBoth);
    }
    // تحديد الراوي المستهدف إن وُجد، أو أول راوٍ
    if (targetRawi && rawiSelect.options) {
      let matched = false;
      for (let i = 0; i < rawiSelect.options.length; i++) {
        const v = rawiSelect.options[i].value;
        if (v === targetRawi || v.includes(targetRawi) || targetRawi.includes(v)) {
          rawiSelect.selectedIndex = i;
          matched = true;
          break;
        }
      }
      if (!matched && rawiSelect.options.length > 0) {
        rawiSelect.selectedIndex = 0;
      }
    } else if (rawiSelect.options && rawiSelect.options.length > 0) {
      rawiSelect.selectedIndex = 0;
    }
  }
}

function onQiraatTypeChanged(newType, options = {}) {
  appState.activeQiraatType = newType;

  // 1. تحديث الأزرار والتبويبات
  document.querySelectorAll('.qiraat-mode-tab').forEach(tab => {
    tab.classList.remove('active');
  });
  const activeTab = document.getElementById(`tabQiraatMode_${newType}`);
  if (activeTab) activeTab.classList.add('active');
  const radio = document.getElementById(`qiraatType_${newType}`);
  if (radio) radio.checked = true;

  // 2. العناصر المستهدفة
  const hintEl = document.getElementById('qiraatModeDescHint');
  const sectionLabel = document.getElementById('qiraatPathSectionLabel');
  const sectionHint = document.getElementById('qiraatPathSectionHint');
  const checkboxPanel = document.getElementById('qiraatCheckboxPanel');
  const summaryBox = document.getElementById('selectedQiraatSummaryBox');
  const rawiHint = document.getElementById('rawiDisabledHint');
  const qariHint = document.getElementById('qariDisabledHint');
  const qariSelect = document.getElementById('sessQariSelect');
  const currentQari = qariSelect ? qariSelect.value || 'عاصم الكوفي' : 'عاصم الكوفي';
  if (newType === 'riwayah') {
    if (hintEl) hintEl.textContent = 'نظام الرواية المفردة: تلقي القرآن الكريم برواية واحدة عن أحد أئمة القراءات العشر مع ضبط طريقها.';
    if (sectionLabel) sectionLabel.textContent = 'المسار القرائي المعتمد (رواية مفردة):';
    if (sectionHint) sectionHint.textContent = '💡 حدد الإمام القارئ ثم اختر الرواية المحددة والطريق المعتمد للجلسة';
    if (checkboxPanel) checkboxPanel.style.display = 'none';
    if (summaryBox) summaryBox.style.display = 'none';
    if (rawiHint) rawiHint.style.display = 'none';
    if (qariHint) qariHint.style.display = 'none';

    // إعادة تفعيل مستطيل القارئ (الإمام) وإزالة خيار الجمع إن وجد
    if (qariSelect) {
      qariSelect.disabled = false;
      const optJamQari = qariSelect.querySelector('option[data-is-jam="true"], option[value="جمع القراءات"]');
      if (optJamQari) optJamQari.remove();
      if (appState.previousSingleQari && qariSelect.querySelector(`option[value="${appState.previousSingleQari}"]`)) {
        qariSelect.value = appState.previousSingleQari;
      }
    }

    // مزامنة مربعات الاختيار في الخلفية
    const effectiveQari = (qariSelect && qariSelect.value && qariSelect.value !== 'جمع القراءات') ? qariSelect.value : currentQari;
    document.querySelectorAll('.qari-checkbox').forEach(cb => {
      const isThisQari = (cb.value === effectiveQari);
      cb.checked = isThisQari;
      const label = cb.closest('.qari-check-label');
      if (label) {
        if (isThisQari) label.classList.add('active');
        else label.classList.remove('active');
      }
    });
    populateRuwatForQari(effectiveQari, options.targetRawi || null);
    autoSelectTareeqForQari(effectiveQari);
    updateSessionPathBadge();
  } else if (newType === 'qiraah') {
    if (hintEl) hintEl.textContent = 'نظام القراءة الكاملة: تلقي القرآن الكريم بقراءة الإمام كاملة براوييه معاً وضبط أوجه الخلاف والإسناد.';
    if (sectionLabel) sectionLabel.textContent = 'المسار القرائي المعتمد (قراءة كاملة براوييها):';
    if (sectionHint) sectionHint.textContent = '💡 حدد الإمام القارئ لقراءة القرآن كاملاً براوييه معاً وضبط الأوجه والتحريرات بينهما';
    if (checkboxPanel) checkboxPanel.style.display = 'none';
    if (summaryBox) summaryBox.style.display = 'none';
    if (rawiHint) {
      rawiHint.style.display = 'none';
      rawiHint.textContent = '';
    }
    if (qariHint) qariHint.style.display = 'none';

    // إعادة تفعيل مستطيل القارئ (الإمام)
    if (qariSelect) {
      qariSelect.disabled = false;
      const optJamQari = qariSelect.querySelector('option[data-is-jam="true"], option[value="جمع القراءات"]');
      if (optJamQari) optJamQari.remove();
      if (appState.previousSingleQari && qariSelect.querySelector(`option[value="${appState.previousSingleQari}"]`)) {
        qariSelect.value = appState.previousSingleQari;
      }
    }

    // مزامنة مربعات الاختيار في الخلفية
    const effectiveQari = (qariSelect && qariSelect.value && qariSelect.value !== 'جمع القراءات') ? qariSelect.value : currentQari;
    document.querySelectorAll('.qari-checkbox').forEach(cb => {
      const isThisQari = (cb.value === effectiveQari);
      cb.checked = isThisQari;
      const label = cb.closest('.qari-check-label');
      if (label) {
        if (isThisQari) label.classList.add('active');
        else label.classList.remove('active');
      }
    });
    const qConfig = (typeof QIRAAT_CONFIG !== 'undefined') ? QIRAAT_CONFIG[effectiveQari] : null;
    const targetBoth = (qConfig && qConfig.bothRuwat) ? qConfig.bothRuwat : (options.targetRawi || null);
    populateRuwatForQari(effectiveQari, targetBoth);
    autoSelectTareeqForQari(effectiveQari);
    updateSessionPathBadge();
  } else if (newType === 'jam') {
    if (hintEl) hintEl.textContent = 'نظام جمع القراءات: الجمع بين أكثر من قراءة أو جمع القراءات العشر الكبرى/الصغرى في الختمة.';
    if (sectionLabel) sectionLabel.textContent = 'المسار القرائي المعتمد (جمع قراءات متعددة):';
    if (sectionHint) sectionHint.textContent = '💡 حدد القراءات المراد جمعها باستخدام المربعات أو أزرار الاختيار السريع أدناه';
    if (checkboxPanel) checkboxPanel.style.display = 'block';
    if (summaryBox) summaryBox.style.display = 'block';
    if (rawiHint) {
      rawiHint.style.display = 'block';
      rawiHint.textContent = '🔒 غير مفعّل لأن الجلسة بنظام جمع القراءات.';
    }

    // تعطيل مستطيل القارئ (الإمام) تماماً كما هو الحال في قسم الراوي
    if (qariSelect) {
      if (qariSelect.value && qariSelect.value !== 'جمع القراءات') {
        appState.previousSingleQari = qariSelect.value;
      }
      let optJamQari = qariSelect.querySelector('option[data-is-jam="true"], option[value="جمع القراءات"]');
      if (!optJamQari) {
        optJamQari = document.createElement('option');
        optJamQari.value = 'جمع القراءات';
        optJamQari.setAttribute('data-is-jam', 'true');
        optJamQari.textContent = '🔒 جميع القراء (جمع قراءات)';
        qariSelect.insertBefore(optJamQari, qariSelect.firstChild);
      }
      optJamQari.selected = true;
      qariSelect.value = 'جمع القراءات';
      qariSelect.disabled = true;
    }
    if (qariHint) {
      qariHint.style.display = 'block';
      qariHint.textContent = '🔒 غير مفعّل لأن الجلسة بنظام جمع القراءات.';
    }
    const checkedBoxes = document.querySelectorAll('.qari-checkbox:checked');
    if (checkedBoxes.length <= 1) {
      selectQiraatPreset('all10');
    } else {
      const selected = Array.from(checkedBoxes).map(cb => cb.value);
      renderSelectedQiraatSummary(selected);
      updateSessionPathBadge(selected);
    }
    populateRuwatForQari(currentQari);
    autoSelectTareeqForQari(currentQari);
  }
  if (typeof checkRecitationSystemChange === 'function') checkRecitationSystemChange();
}

function onSessionQariChanged() {
  const qari = document.getElementById('sessQariSelect')?.value;
  if (!qari || qari === 'جمع القراءات') return;
  const currentMode = appState.activeQiraatType || (document.querySelector('input[name="qiraatSelectionType"]:checked')?.value || 'riwayah');
  if (currentMode === 'jam') return;

  // مزامنة مربعات الاختيار
  document.querySelectorAll('.qari-checkbox').forEach(cb => {
    const isThisQari = (cb.value === qari);
    if (currentMode !== 'jam') {
      cb.checked = isThisQari;
    }
    const label = cb.closest('.qari-check-label');
    if (label) {
      if (cb.checked) label.classList.add('active');
      else label.classList.remove('active');
    }
  });
  if (currentMode === 'qiraah') {
    const qConfig = (typeof QIRAAT_CONFIG !== 'undefined') ? QIRAAT_CONFIG[qari] : null;
    populateRuwatForQari(qari, qConfig ? qConfig.bothRuwat : null);
  } else {
    populateRuwatForQari(qari);
  }
  populateTareeqForQari(qari);
  if (currentMode === 'jam') {
    const cb = document.querySelector(`.qari-checkbox[value="${qari}"]`);
    if (cb && !cb.checked) {
      cb.checked = true;
      const label = cb.closest('.qari-check-label');
      if (label) label.classList.add('active');
    }
    const checked = Array.from(document.querySelectorAll('.qari-checkbox:checked')).map(c => c.value);
    renderSelectedQiraatSummary(checked);
    updateSessionPathBadge(checked);
  } else {
    updateSessionPathBadge();
  }
  if (typeof checkRecitationSystemChange === "function") checkRecitationSystemChange();
}

function onSessionRawiChanged() {
  const rawiSelect = document.getElementById('sessRawiSelect');
  const rawi = rawiSelect?.value;
  if (!rawi) return;
  const qariSelect = document.getElementById('sessQariSelect');
  const qari = (qariSelect && qariSelect.value && qariSelect.value !== 'جمع القراءات') ? qariSelect.value : 'عاصم الكوفي';
  const config = QIRAAT_CONFIG[qari];
  const isBoth = rawi.includes('براوييه') || (config && rawi === config.bothRuwat);
  const currentMode = appState.activeQiraatType || (document.querySelector('input[name="qiraatSelectionType"]:checked')?.value || 'riwayah');

  // التبديل التلقائي الذكي لنظام التلاوة والإقراء حسب اختيار الراوي
  if (isBoth) {
    if (currentMode !== 'qiraah') {
      onQiraatTypeChanged('qiraah', { targetRawi: rawi });
      return;
    }
  } else {
    if (currentMode === 'qiraah') {
      onQiraatTypeChanged('riwayah', { targetRawi: rawi });
      return;
    }
  }

  // إذا تم اختيار راوٍ مفرد بالاسم القديم، نحدث القارئ إن لزم
  if (!isBoth && typeof RAWI_TO_QARI_MAP !== 'undefined') {
    for (const rKey in RAWI_TO_QARI_MAP) {
      if (rawi.includes(rKey) || rKey.includes(rawi)) {
        const info = RAWI_TO_QARI_MAP[rKey];
        if (qariSelect && info.qari && qariSelect.value !== info.qari) {
          qariSelect.value = info.qari;
          onSessionQariChanged();
          return;
        }
        break;
      }
    }
  }
  populateTareeqForQari(qari);
  updateSessionPathBadge();
  if (typeof checkRecitationSystemChange === 'function') checkRecitationSystemChange();
}

function onQariCheckboxChanged() {
  const checkboxes = document.querySelectorAll('.qari-checkbox:checked');
  const selectedQaris = Array.from(checkboxes).map(cb => cb.value);

  // تحديث النمط البصري لمربعات الاختيار
  document.querySelectorAll('.qari-checkbox').forEach(cb => {
    const label = cb.closest('.qari-check-label');
    if (label) {
      if (cb.checked) label.classList.add('active');
      else label.classList.remove('active');
    }
  });
  const rawiSelect = document.getElementById('sessRawiSelect');
  const rawiHint = document.getElementById('rawiDisabledHint');
  const qariSelect = document.getElementById('sessQariSelect');
  const qariHint = document.getElementById('qariDisabledHint');
  const currentMode = appState.activeQiraatType || (document.querySelector('input[name="qiraatSelectionType"]:checked')?.value || 'riwayah');
  if (selectedQaris.length > 0) {
    if (rawiSelect) {
      rawiSelect.disabled = true;
      rawiSelect.innerHTML = `<option value="براوييه لجميع القراء المختارين (جمع قراءات)" selected>🔒 براوييه لجميع القراء (جمع قراءات)</option>`;
    }
    if (rawiHint) rawiHint.style.display = 'block';
    if (currentMode === 'jam') {
      if (qariSelect) {
        let optJamQari = qariSelect.querySelector('option[data-is-jam="true"], option[value="جمع القراءات"]');
        if (!optJamQari) {
          optJamQari = document.createElement('option');
          optJamQari.value = 'جمع القراءات';
          optJamQari.setAttribute('data-is-jam', 'true');
          optJamQari.textContent = '🔒 جميع القراء (جمع قراءات)';
          qariSelect.insertBefore(optJamQari, qariSelect.firstChild);
        }
        optJamQari.selected = true;
        qariSelect.value = 'جمع القراءات';
        qariSelect.disabled = true;
      }
      if (qariHint) qariHint.style.display = 'block';
    } else {
      if (qariSelect && !selectedQaris.includes(qariSelect.value)) {
        qariSelect.value = selectedQaris[0];
      }
    }
    populateTareeqForQari(currentMode === 'jam' ? null : (qariSelect ? qariSelect.value : null));
    renderSelectedQiraatSummary(selectedQaris);
    updateSessionPathBadge(selectedQaris);
  } else {

    // لم يتم تحديد أي قارئ: نعيد تحديد القارئ الحالي تلقائياً
    const fallbackQari = (qariSelect && qariSelect.value && qariSelect.value !== 'جمع القراءات') ? qariSelect.value : 'عاصم الكوفي';
    const fallbackCb = document.querySelector(`.qari-checkbox[value="${fallbackQari}"]`);
    if (fallbackCb) {
      fallbackCb.checked = true;
      const label = fallbackCb.closest('.qari-check-label');
      if (label) label.classList.add('active');
    }
    populateTareeqForQari(fallbackQari);
    renderSelectedQiraatSummary([fallbackQari]);
    updateSessionPathBadge([fallbackQari]);
  }
}

function renderSelectedQiraatSummary(qarisList) {
  const summaryBox = document.getElementById('selectedQiraatSummaryBox');
  const summaryTitle = document.getElementById('selectedQiraatSummaryTitle');
  const countBadge = document.getElementById('selectedQiraatCountBadge');
  const chipsContainer = document.getElementById('selectedQiraatChipsContainer');
  if (!summaryBox || !chipsContainer) return;
  const currentMode = appState.activeQiraatType || (document.querySelector('input[name="qiraatSelectionType"]:checked')?.value || 'riwayah');
  if (currentMode !== 'jam') {
    summaryBox.style.display = 'none';
    return;
  }
  qarisList = Array.from(new Set(qarisList || []));
  summaryBox.style.display = 'block';
  if (qarisList.length > 1) {
    if (summaryTitle) summaryTitle.textContent = 'القراء المختارون للجمع في هذه الجلسة:';
    if (countBadge) countBadge.textContent = `${qarisList.length} قراءات (جمع)`;
    chipsContainer.innerHTML = qarisList.map(q => `

      <span class="qiraat-selected-chip">

        <span class="chip-qari-dot">🟢</span>

        <span class="chip-qari-name">${q}</span>

        <button type="button" class="btn-remove-chip" onclick="removeQariFromSelection('${q}')" title="إزالة هذا القارئ من الجمع">✕</button>

      </span>

    `).join('');
  } else if (qarisList.length === 1) {
    const qari = qarisList[0];
    if (summaryTitle) summaryTitle.textContent = 'القارئ المختار للجمع في هذه الجلسة:';
    if (countBadge) countBadge.textContent = 'قارئ واحد';
    chipsContainer.innerHTML = `

      <span class="qiraat-selected-chip chip-single">

        <span class="chip-qari-dot">📖</span>

        <span class="chip-qari-name">${qari}</span>

      </span>

    `;
  }
}

function removeQariFromSelection(qariName) {
  const cb = document.querySelector(`.qari-checkbox[value="${qariName}"]`);
  if (cb) {
    cb.checked = false;
    onQariCheckboxChanged();
  }
}

function selectQiraatPreset(preset) {
  const shatibiyyah7 = [
    'نافع المدني', 'ابن كثير المكي', 'أبو عمرو البصري', 'ابن عامر الشامي',
    'عاصم الكوفي', 'حمزة الكوفي', 'الكسائي الكوفي'
  ];
  const durrah3 = ['أبو جعفر المدني', 'يعقوب الحضرمي', 'خلف العاشر'];
  const all10 = [...shatibiyyah7, ...durrah3];
  let targetList = [];
  let presetTareeq = 'من طريق الشاطبية والدرة';
  if (preset === 'all10') {
    targetList = all10;
    presetTareeq = 'من طريق الشاطبية والدرة';
  } else if (preset === 'shatibiyyah7') {
    targetList = shatibiyyah7;
    presetTareeq = 'من طريق الشاطبية';
  } else if (preset === 'durrah3') {
    targetList = durrah3;
    presetTareeq = 'من طريق الدرة المضية';
  }
  document.querySelectorAll('.qari-checkbox').forEach(cb => {
    cb.checked = targetList.includes(cb.value);
  });
  populateTareeqForQari(null, presetTareeq);
  onQariCheckboxChanged();
}

function applyStudentJamQiraat(student, targetQ = '', defaultTareeq = null) {
  const all10List = [
    'نافع المدني', 'ابن كثير المكي', 'أبو عمرو البصري', 'ابن عامر الشامي',
    'عاصم الكوفي', 'حمزة الكوفي', 'الكسائي الكوفي', 'أبو جعفر المدني',
    'يعقوب الحضرمي', 'خلف العاشر'
  ];
  const shatibiyyah7 = [
    'نافع المدني', 'ابن كثير المكي', 'أبو عمرو البصري', 'ابن عامر الشامي',
    'عاصم الكوفي', 'حمزة الكوفي', 'الكسائي الكوفي'
  ];
  const durrah3 = ['أبو جعفر المدني', 'يعقوب الحضرمي', 'خلف العاشر'];

  // دالة موثوقة لتحويل أي صيغة لاسم القارئ إلى المفتاح الرسمي الكامل في all10List

  // تمنع منعاً باتاً تداخل الأسماء المركبة مثل (ابن كثير مع ابن عامر، وأبو عمرو مع أبو جعفر)
  function normalizeQariToCanonical(item) {
    if (!item || typeof item !== 'string') return null;
    const str = item.replace('الإمام ', '').trim();
    if (/ابن\s*عامر/.test(str)) return 'ابن عامر الشامي';
    if (/ابن\s*كثير/.test(str)) return 'ابن كثير المكي';
    if (/أبو\s*عمرو|ابو\s*عمرو/.test(str)) return 'أبو عمرو البصري';
    if (/أبو\s*جعفر|ابو\s*جعفر/.test(str)) return 'أبو جعفر المدني';
    if (/خلف\s*العاشر|العاشر/.test(str)) return 'خلف العاشر';
    if (/نافع/.test(str)) return 'نافع المدني';
    if (/عاصم/.test(str)) return 'عاصم الكوفي';
    if (/حمزة/.test(str)) return 'حمزة الكوفي';
    if (/الكسائي|كسائي/.test(str)) return 'الكسائي الكوفي';
    if (/يعقوب/.test(str)) return 'يعقوب الحضرمي';
    if (/خلف/.test(str)) return 'خلف العاشر';
    return all10List.find(q => q === str || q.includes(str)) || null;
  }
  let selectedList = [];

  // 1. استخراج من student.selected_qiraat (سواء كان مصفوفة أو JSON)
  if (student && student.selected_qiraat) {
    if (Array.isArray(student.selected_qiraat)) {
      selectedList = student.selected_qiraat;
    } else if (typeof student.selected_qiraat === 'string') {
      try {
        const parsed = JSON.parse(student.selected_qiraat);
        if (Array.isArray(parsed)) selectedList = parsed;
        else if (parsed.selected_qiraat && Array.isArray(parsed.selected_qiraat)) selectedList = parsed.selected_qiraat;
      } catch (e) {
        selectedList = student.selected_qiraat.split(',').map(s => s.trim()).filter(Boolean);
      }
    }
  }

  // 2. استخراج من student.primary_path_notes
  if ((!selectedList || selectedList.length === 0) && student && student.primary_path_notes) {
    try {
      const parsedNotes = typeof student.primary_path_notes === 'string'
        ? JSON.parse(student.primary_path_notes)
        : student.primary_path_notes;
      if (parsedNotes && Array.isArray(parsedNotes.selected_qiraat)) {
        selectedList = parsedNotes.selected_qiraat;
      }
    } catch (e) {}
  }

  // 3. تطبيع الأسماء في selectedList بدقة وإزالة أي تكرار
  if (selectedList && selectedList.length > 0) {
    selectedList = Array.from(new Set(selectedList.map(item => normalizeQariToCanonical(item)).filter(Boolean)));
  }

  // 4. استخراج أسماء القراء نصياً من targetQ و target_qiraat و primary_path_display
  const textToScan = `${targetQ || ''} ${student?.target_qiraat || ''} ${student?.primary_path_display || ''}`;
  if (!selectedList || selectedList.length === 0) {
    const foundFromText = [];
    all10List.forEach(qariFull => {
      if (qariFull === 'أبو عمرو البصري') {
        if (/أبو\s*عمرو|ابو\s*عمرو/.test(textToScan)) foundFromText.push(qariFull);
      } else if (qariFull === 'أبو جعفر المدني') {
        if (/أبو\s*جعفر|ابو\s*جعفر/.test(textToScan)) foundFromText.push(qariFull);
      } else if (qariFull === 'ابن كثير المكي') {
        if (/ابن\s*كثير/.test(textToScan)) foundFromText.push(qariFull);
      } else if (qariFull === 'ابن عامر الشامي') {
        if (/ابن\s*عامر/.test(textToScan)) foundFromText.push(qariFull);
      } else if (qariFull === 'خلف العاشر') {
        if (/خلف\s*العاشر|العاشر/.test(textToScan)) foundFromText.push(qariFull);
      } else {
        const base = qariFull.split(' ')[0];
        if (textToScan.includes(base)) foundFromText.push(qariFull);
      }
    });
    if (foundFromText.length > 0) {
      selectedList = Array.from(new Set(foundFromText));
    }
  }

  // 5. فحص أنماط عدد القراء المعين إن لم تكن الأسماء مذكورة صراحة
  if (!selectedList || selectedList.length === 0) {
    if (textToScan.includes('السبع') || textToScan.includes('السبعة') || textToScan.includes('7 قراء')) {
      selectedList = shatibiyyah7;
    } else if (textToScan.includes('الدرة') || textToScan.includes('الثلاثة') || textToScan.includes('3 قراء')) {
      selectedList = durrah3;
    } else if (textToScan.includes('4 قراء') || textToScan.includes('أربع قراءات') || textToScan.includes('أربعة قراء')) {
      selectedList = all10List.slice(0, 4);
    } else if (textToScan.includes('5 قراء') || textToScan.includes('خمس قراءات')) {
      selectedList = all10List.slice(0, 5);
    } else if (textToScan.includes('6 قراء') || textToScan.includes('ست قراءات')) {
      selectedList = all10List.slice(0, 6);
    } else if (textToScan.includes('8 قراء') || textToScan.includes('ثمان قراءات')) {
      selectedList = all10List.slice(0, 8);
    } else if (textToScan.includes('9 قراء') || textToScan.includes('تسع قراءات')) {
      selectedList = all10List.slice(0, 9);
    } else {
      selectedList = all10List;
    }
  }

  // إزالة أي عناصر مكررة نهائياً
  selectedList = Array.from(new Set(selectedList));

  // 6. تطبيق الاختيار بدقة على مربعات الاختيار في الصفحة
  document.querySelectorAll('.qari-checkbox').forEach(cb => {
    const isChecked = selectedList.includes(cb.value);
    cb.checked = isChecked;
    const label = cb.closest('.qari-check-label');
    if (label) {
      if (isChecked) label.classList.add('active');
      else label.classList.remove('active');
    }
  });

  // 7. تحديد وضبط الطريق المعتمد
  let tareeq = defaultTareeq || student?.primary_tareeq;
  if (!tareeq) {
    if (textToScan.includes('طيبة') || textToScan.includes('طيبة النشر')) tareeq = 'من طريق طيبة النشر';
    else if (textToScan.includes('الشاطبية والدرة') || textToScan.includes('شاطبية ودرة')) tareeq = 'من طريق الشاطبية والدرة';
    else if (textToScan.includes('الشاطبية') || textToScan.includes('شاطبية')) tareeq = 'من طريق الشاطبية';
    else tareeq = selectedList.length > 7 ? 'من طريق الشاطبية والدرة' : 'من طريق الشاطبية';
  }
  const tareeqSelect = document.getElementById('sessTareeqSelect');
  if (tareeqSelect) {
    if (tareeqSelect.querySelector(`option[value="${tareeq}"]`)) {
      tareeqSelect.value = tareeq;
    }
  }

  // 8. تحديث البطاقات والملخص التفاعلي
  renderSelectedQiraatSummary(selectedList);
  updateSessionPathBadge(selectedList);
}

function resetQiraatSelection(showToastNotification = true) {
  const prevSetting = appState.isSettingRecitationProgrammatically;
  appState.isSettingRecitationProgrammatically = true;
  try {
    const qariSelect = document.getElementById('sessQariSelect');
    const currentQari = qariSelect ? qariSelect.value || 'عاصم الكوفي' : 'عاصم الكوفي';

    // إلغاء الجمع والعودة للرواية المفردة
    onQiraatTypeChanged('riwayah');
    if (showToastNotification) {
      showToast(`تم إلغاء جمع القراءات والعودة لنظام الرواية المفردة (${currentQari})`, 'info');
    }
  } finally {
    appState.isSettingRecitationProgrammatically = prevSetting;
  }
}

function updateSessionPathBadge(qarisList = null) {
  const currentMode = appState.activeQiraatType || (document.querySelector('input[name="qiraatSelectionType"]:checked')?.value || 'riwayah');
  const tareeq = document.getElementById('sessTareeqSelect')?.value || 'من طريق الشاطبية';
  const badge = document.getElementById('sessionActivePathDisplay');
  if (!badge) return;
  const qariSelect = document.getElementById('sessQariSelect');
  const currentQari = qariSelect ? qariSelect.value || 'عاصم الكوفي' : 'عاصم الكوفي';
  if (currentMode === 'riwayah') {
    const rawiSelect = document.getElementById('sessRawiSelect');
    let rawi = rawiSelect ? rawiSelect.value || '' : '';
    if (!rawi && rawiSelect && rawiSelect.options.length > 0) {
      rawi = rawiSelect.options[0].value;
      rawiSelect.selectedIndex = 0;
    }
    let rawiLabel = rawi;
    if (rawiLabel.includes('براوييه')) {
      const config = QIRAAT_CONFIG[currentQari];
      if (config && config.ruwat && config.ruwat.length > 0) {
        rawiLabel = config.ruwat[0].label;
      }
    }

    // استخراج اسم الراوي المختصر بدقة
    let rawiName = rawiLabel;
    if (rawiLabel.includes('(')) {
      rawiName = rawiLabel.split('(')[0].trim();
    }

    // التنسيق المطابق تماماً لطلب المستخدم:

    // مثلا: (رواية قالون عن نافع المدني) من طريق الشاطبية أو رواية إدريس (عن خلف العاشر) من طريق الدرة المضية
    badge.textContent = `(رواية ${rawiName} عن ${currentQari}) ${tareeq}`;
  } else if (currentMode === 'qiraah') {

    // التنسيق المطابق تماماً لطلب المستخدم:

    // مثلا: (قراءة الإمام حمزة الكوفي) من طريق الشاطبية
    const qariDisplay = currentQari.startsWith('الإمام') ? currentQari : `الإمام ${currentQari}`;
    badge.textContent = `(قراءة ${qariDisplay}) ${tareeq}`;
  } else if (currentMode === 'jam') {

    // جمع قراءات
    let selectedQaris = qarisList;
    if (!selectedQaris) {
      const checkboxes = document.querySelectorAll('.qari-checkbox:checked');
      selectedQaris = Array.from(checkboxes).map(cb => cb.value);
    }
    if (!selectedQaris || selectedQaris.length === 0) {
      selectedQaris = [currentQari];
    }
    selectedQaris = Array.from(new Set(selectedQaris));
    const qariShortNames = selectedQaris.map(q => q.replace('الإمام ', '').replace(' الكوفي', '').replace(' المدني', '').replace(' المكي', '').replace(' البصري', '').replace(' الشامي', '').replace(' الحضرمي', ''));
    badge.textContent = `جمع القراءات (${selectedQaris.length} قراء): ${qariShortNames.join('، ')} • ${tareeq}`;
  }
}

function initQiraatControls() {
  appState.activeQiraatType = 'riwayah';
  onQiraatTypeChanged('riwayah');
}

/* =========================================================
   منظومة تحديد مواضع إعادة العرض والتثبيت وتعليق الشيخ
   (السورة، الآية، الصفحة، مستطيل التعليق والملاحظات)
   ========================================================= */

function initRevisitSurahOptions() {
  const select = document.getElementById('sessRevisitSurah');
  if (!select) return;
  if (select.options.length > 1) return;
  select.innerHTML = '<option value="">-- اختر السورة --</option>';
  const surahs = appState.surahs || (appState.surahsInfo ? appState.surahsInfo.map(s => s.name) : []);
  surahs.forEach((surah, idx) => {
    const opt = document.createElement('option');
    opt.value = surah;
    opt.textContent = `${idx + 1}. سورة ${surah}`;
    select.appendChild(opt);
  });
}

function syncRevisitFromCurrentRecitation(forcePrepopulate = false) {
  initRevisitSurahOptions();
  const curSurah = document.getElementById('sessToSurah')?.value || document.getElementById('sessSurah')?.value || '';
  const curAyah = document.getElementById('sessToVerse')?.value || document.getElementById('sessFromVerse')?.value || '';
  const curPage = document.getElementById('sessPageNumber')?.value || '';
  const revSurah = document.getElementById('sessRevisitSurah');
  const revAyah = document.getElementById('sessRevisitAyah');
  const revPage = document.getElementById('sessRevisitPage');
  const revNotes = document.getElementById('sessRevisitNotes');
  if (revSurah && curSurah) {
    revSurah.value = curSurah;
  }
  if (revAyah && curAyah) {
    revAyah.value = curAyah;
  }
  if (revPage && curPage) {
    revPage.value = curPage;
  }

  // إذا تم طلب التجهيز التلقائي وكان حقل الملاحظات فارغاً تماماً
  if (forcePrepopulate && revNotes && !revNotes.value.trim() && curSurah) {
    const ayahText = curAyah ? `آية ${curAyah}` : '';
    const pageText = curPage ? `ص ${curPage}` : '';
    const details = [ayahText, pageText].filter(Boolean).join(' - ');
    const passageTag = details ? `[سورة ${curSurah}: ${details}]: ` : `[سورة ${curSurah}]: `;
    revNotes.value = passageTag;
  }
}

async function onRevisitSurahChanged() {
  const surah = document.getElementById('sessRevisitSurah')?.value;
  if (!surah) return;
  const ayahInput = document.getElementById('sessRevisitAyah');
  const pageInput = document.getElementById('sessRevisitPage');
  const ayah = (ayahInput && ayahInput.value) ? parseInt(ayahInput.value) : 1;
  try {
    const res = await fetch(`/api/quran/lookup?surah=${encodeURIComponent(surah)}&ayah=${ayah}`);
    if (res.ok) {
      const data = await res.json();
      if (data.found && data.page_number && pageInput) {
        pageInput.value = data.page_number;
      }
    }
  } catch (e) {
    console.error('خطأ في استعلام صفحة السورة:', e);
  }
}
let revisitAyahTimeout = null;

function onRevisitAyahInput() {
  clearTimeout(revisitAyahTimeout);
  revisitAyahTimeout = setTimeout(async () => {
    const surah = document.getElementById('sessRevisitSurah')?.value;
    const ayahVal = document.getElementById('sessRevisitAyah')?.value;
    const pageInput = document.getElementById('sessRevisitPage');
    if (!surah || !ayahVal) return;
    const ayah = parseInt(ayahVal);
    if (isNaN(ayah) || ayah < 1) return;
    try {
      const res = await fetch(`/api/quran/lookup?surah=${encodeURIComponent(surah)}&ayah=${ayah}`);
      if (res.ok) {
        const data = await res.json();
        if (data.found && data.page_number && pageInput) {
          pageInput.value = data.page_number;
        }
      }
    } catch (e) {
      console.error(e);
    }
  }, 180);
}
let revisitPageTimeout = null;

function onRevisitPageInput() {
  clearTimeout(revisitPageTimeout);
  revisitPageTimeout = setTimeout(async () => {
    const pageVal = parseInt(document.getElementById('sessRevisitPage')?.value);
    if (!pageVal || pageVal < 1 || pageVal > 604) return;
    try {
      const res = await fetch(`/api/quran/lookup?page=${pageVal}`);
      if (res.ok) {
        const data = await res.json();
        if (data.found && data.first_ayah) {
          const surahSelect = document.getElementById('sessRevisitSurah');
          const ayahInput = document.getElementById('sessRevisitAyah');
          if (surahSelect && data.first_ayah.surah_name) {
            surahSelect.value = data.first_ayah.surah_name;
          }
          if (ayahInput && (!ayahInput.value || ayahInput.value === '1')) {
            ayahInput.value = data.first_ayah.ayah_number;
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
  }, 220);
}

function addRevisitPassageToNotes() {
  const surah = document.getElementById('sessRevisitSurah')?.value;
  const ayah = document.getElementById('sessRevisitAyah')?.value;
  const page = document.getElementById('sessRevisitPage')?.value;
  const notesArea = document.getElementById('sessRevisitNotes');
  if (!notesArea) return;
  if (!surah) {
    showToast('يرجى اختيار السورة أولاً', 'warning');
    document.getElementById('sessRevisitSurah')?.focus();
    return;
  }
  const ayahText = ayah ? `آية ${ayah}` : '';
  const pageText = page ? `ص ${page}` : '';
  const details = [ayahText, pageText].filter(Boolean).join(' - ');
  const passageTag = details ? `[سورة ${surah}: ${details}]: ` : `[سورة ${surah}]: `;
  const currentText = notesArea.value.trim();
  if (!currentText) {
    notesArea.value = passageTag;
  } else {
    if (currentText.endsWith(']:')) {
      notesArea.value = currentText + ' ';
    } else {
      notesArea.value = currentText + '\n' + passageTag;
    }
  }
  notesArea.focus();
  notesArea.selectionStart = notesArea.selectionEnd = notesArea.value.length;
  showToast(`تمت إضافة الموضع [سورة ${surah}] إلى مستطيل تعليق الشيخ`, 'success');
}

function clearRevisitNotes() {
  const notesArea = document.getElementById('sessRevisitNotes');
  if (notesArea) {
    notesArea.value = '';
    notesArea.focus();
    showToast('تم تفريغ مستطيل الملاحظات', 'info');
  }
}

function onPassageRadioClick(radio) {
  if (radio.dataset.wasChecked === 'true') {
    radio.checked = false;
    radio.dataset.wasChecked = 'false';
    onPassageStatusChanged(null);
  } else {
    document.querySelectorAll('input[name="sessionPassageStatus"]').forEach(r => { r.dataset.wasChecked = 'false'; });
    radio.dataset.wasChecked = 'true';
    onPassageStatusChanged(radio.value);
  }
}
window.onPassageRadioClick = onPassageRadioClick;

function onPassageStatusChanged(status) {
  const revisitBox = document.getElementById('sessRevisitNotesBox');
  if (revisitBox) {
    if (status === 'needs_revisit') {
      revisitBox.style.display = 'block';
      syncRevisitFromCurrentRecitation(true);
      const notesInput = document.getElementById('sessRevisitNotes');
      if (notesInput) {
        notesInput.focus();
        notesInput.selectionStart = notesInput.selectionEnd = notesInput.value.length;
      }
    } else {
      revisitBox.style.display = 'none';
    }
  }
}

function toggleEditSessionRevisitBox() {
  const status = document.getElementById('editSessionPassageStatus')?.value;
  const box = document.getElementById('editRevisitNotesBox');
  if (box) {
    box.style.display = status === 'needs_revisit' ? 'block' : 'none';
  }
}
