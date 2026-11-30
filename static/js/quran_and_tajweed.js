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

function confirmReadingModeChange() {

  const newMode = appState.pendingReadingMode || 'القراءة غيباً من الحفظ';

  appState.confirmedReadingMode = newMode;

  appState.pendingOldReadingMode = null;

  appState.pendingReadingMode = null;

  syncSessionReadingModeRadios(newMode);

  closeReadingModeConfirmModal();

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

/* --- دوال البحث الفوري وعرض الآيات القرآنية الشريفة --- */

function normalizeSurahName(text) {

  if (!text) return '';

  let str = String(text).trim();

  str = str.replace(/^\d+[\s\.\-]+/, '');

  str = str.replace(/^سورة\s+/, '');

  str = str.replace(/[إأآا]/g, 'ا');

  str = str.replace(/[ةه]$/, 'ة');

  str = str.replace(/[\u064B-\u065F\u0670]/g, '');

  return str.trim();

}

function getSurahIndex(surahName) {

  if (!surahName) return -1;

  const raw = String(surahName).trim();

  const surahs = appState.surahs || (appState.surahsInfo ? appState.surahsInfo.map(s => s.name) : []);

  if (!surahs || surahs.length === 0) return -1;

  // 1. Direct raw exact match first across all 114 surahs

  for (let i = 0; i < surahs.length; i++) {

    if (surahs[i] === raw) return i;

  }

  const normInput = normalizeSurahName(raw);

  const normList = surahs.map(s => normalizeSurahName(s));

  // 2. Exact normalized match across all 114 surahs

  for (let i = 0; i < normList.length; i++) {

    if (normList[i] === normInput) return i;

  }

  // 3. Fallback token match ONLY for length >= 3 (never single letter surahs like ص or ق)

  if (normInput.length >= 3) {

    for (let i = 0; i < normList.length; i++) {

      if (normList[i].length >= 3 && (normList[i] === normInput || normList[i].includes(normInput) || normInput.includes(normList[i]))) {

        return i;

      }

    }

  }

  return -1;

}

const QURAN_SURAHS_AYAS_COUNT = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109,
  123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60,
  34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45,
  60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44,
  28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20,
  15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3,
  5, 4, 5, 6
];

function getSurahAyasCount(surahName) {
  if (!surahName) return 0;
  const idx = getSurahIndex(surahName);
  if (idx !== -1) {
    if (appState.surahsInfo && appState.surahsInfo[idx] && appState.surahsInfo[idx].ayas_count) {
      return parseInt(appState.surahsInfo[idx].ayas_count);
    }
    if (idx >= 0 && idx < QURAN_SURAHS_AYAS_COUNT.length) {
      return QURAN_SURAHS_AYAS_COUNT[idx];
    }
  }
  return 0;
}

function filterToSurahOptions(fromSurah) {

  const toSurahSelect = document.getElementById('sessToSurah');

  if (!toSurahSelect) return;

  const fromIdx = getSurahIndex(fromSurah);

  Array.from(toSurahSelect.options).forEach(opt => {

    if (!opt.value) {

      opt.disabled = false;

      return;

    }

    const optIdx = getSurahIndex(opt.value);

    if (fromIdx !== -1 && optIdx < fromIdx) {

      opt.disabled = true;

      opt.style.color = '#a0aec0';

      opt.style.backgroundColor = '#f7fafc';

    } else {

      opt.disabled = false;

      opt.style.color = '';

      opt.style.backgroundColor = '';

    }

  });

  if (toSurahSelect.value) {

    const curToIdx = getSurahIndex(toSurahSelect.value);

    if (fromIdx !== -1 && curToIdx < fromIdx) {

      toSurahSelect.value = '';

      toSurahSelect.dataset.manualSelect = 'false';

      delete toSurahSelect.dataset.autoAdvanced;

    }

  }

}

async function onSurahChanged() {

  const surahSelect = document.getElementById('sessSurah');

  const toSurahSelect = document.getElementById('sessToSurah');

  if (toSurahSelect) {

    toSurahSelect.dataset.manualSelect = 'false';

    toSurahSelect.value = '';

    delete toSurahSelect.dataset.autoAdvanced;

  }

  const fromVerseInput = document.getElementById('sessFromVerse');

  const pageInput = document.getElementById('sessPageNumber');

  const toVerseInput = document.getElementById('sessToVerse');

  const surah = surahSelect ? surahSelect.value : '';

  filterToSurahOptions(surah);

  if (!surah) {

    hideLiveAyahViewer();

    return;

  }

  try {

    const res = await fetch(`/api/quran/lookup?surah=${encodeURIComponent(surah)}`);

    if (res.ok) {

      const data = await res.json();

      if (data.found) {

        if (!fromVerseInput.value) {

          fromVerseInput.value = 1;

        }

        const hasToAyah = toVerseInput && toVerseInput.value && parseInt(toVerseInput.value) > 0;

        if (!hasToAyah && data.start_page && !pageInput.value) {

          pageInput.value = data.start_page;

        }

        onAyahInput();

      }

    }

  } catch (err) {

    console.error('خطأ في استعلام السورة:', err);

  }

}

function onToSurahChanged() {

  const toSurahSelect = document.getElementById('sessToSurah');

  const fromSurah = document.getElementById('sessSurah')?.value;

  if (toSurahSelect) {

    if (toSurahSelect.value && toSurahSelect.value.trim() !== '') {

      toSurahSelect.dataset.manualSelect = 'true';

      delete toSurahSelect.dataset.autoAdvanced;

      if (fromSurah) {

        const fromIdx = getSurahIndex(fromSurah);

        const toIdx = getSurahIndex(toSurahSelect.value);

        if (fromIdx !== -1 && toIdx !== -1 && toIdx < fromIdx) {

          if (typeof showToast === 'function') {

            showToast(`⚠️ تنبيه: سورة النهاية (${toSurahSelect.value}) لا يمكن أن تسبق سورة البداية (${fromSurah}). القراءة تسير للأمام فقط.`, 'warning', 4500);

          }

          toSurahSelect.value = '';

          toSurahSelect.dataset.manualSelect = 'false';

        }

      }

    } else {

      toSurahSelect.dataset.manualSelect = 'false';

      delete toSurahSelect.dataset.autoAdvanced;

    }

  }

  onAyahInput();

}

function onToVerseInput() {

  onAyahInput();

}

let ayahLookupTimeout = null;

function onAyahInput() {

  clearTimeout(ayahLookupTimeout);

  ayahLookupTimeout = setTimeout(async () => {

    const fromSurah = document.getElementById('sessSurah')?.value;

    const fromAyahVal = document.getElementById('sessFromVerse')?.value;

    const toSurahSelect = document.getElementById('sessToSurah');

    const toAyahVal = document.getElementById('sessToVerse')?.value;

    if (!fromSurah || !fromAyahVal) {

      hideLiveAyahViewer();

      return;

    }

    const fromAyah = parseInt(fromAyahVal);

    const toAyah = (toAyahVal && parseInt(toAyahVal) > 0) ? parseInt(toAyahVal) : null;

    const fromSurahIdx = getSurahIndex(fromSurah);

    try {

      // 1. استعلام آية البداية والربع القرآني المرتبط بها

      let startData = null;

      const res = await fetch(`/api/quran/lookup?surah=${encodeURIComponent(fromSurah)}&ayah=${fromAyah}`);

      if (res.ok) {

        startData = await res.json();

        if (startData.found) {

          displayLiveAyah(startData);

        } else {

          hideLiveAyahViewer();

        }

      }

      if (!startData || !startData.found) return;

      // تحديث خيارات سورة النهاية لمنع اختيار سور سابقة

      filterToSurahOptions(fromSurah);

      // 2. تطبيق قانون التلاوة القرآنية أحادية الاتجاه (One-Way Forward Recitation Law):

      const isManual = toSurahSelect && toSurahSelect.dataset.manualSelect === 'true';

      if (toAyah !== null) {

        const fromSurahMax = getSurahAyasCount(fromSurah);

        const surahsList = appState.surahs || (appState.surahsInfo ? appState.surahsInfo.map(s => s.name) : []);

        if (!isManual && toSurahSelect) {

          // الحالة 1: آية النهاية تتجاوز إجمالي عدد آيات سورة البداية (مثل: بدأ الفاتحة 1 وانتهى عند 25)
          // هذا انتقال حتمي للسورة التالية لأن آية 25 مستحيلة الوجود في سورة من 7 آيات!
          if (fromSurahMax > 0 && toAyah > fromSurahMax) {

            if (fromSurahIdx !== -1 && fromSurahIdx + 1 < surahsList.length) {

              const nextSurahName = surahsList[fromSurahIdx + 1];

              const nextSurahMax = getSurahAyasCount(nextSurahName);

              if (toAyah <= nextSurahMax) {

                if (toSurahSelect.value !== nextSurahName) {

                  toSurahSelect.value = nextSurahName;

                  toSurahSelect.dataset.autoAdvanced = 'true';

                  if (typeof showToast === 'function') {

                    showToast(`استئناف التلاوة: تم توجيه سورة النهاية تلقائياً إلى سورة ${nextSurahName} (آية ${toAyah}) لتجاوز عدد آيات سورة ${fromSurah} (${fromSurahMax} آيات)`, 'info', 3500);

                  }

                }

              } else {

                // الآية تتجاوز السورة التالية أيضاً
                if (typeof showToast === 'function') {

                  showToast(`⚠️ تنبيه: الآية (${toAyah}) تتجاوز عدد آيات سورة ${fromSurah} (${fromSurahMax}) وسورة ${nextSurahName} (${nextSurahMax}). يرجى التحقق من الرقم أو اختيار سورة النهاية يدوياً.`, 'warning', 4500);

                }

              }

            }

          }

          // الحالة 2: إذا كانت آية النهاية أقل من آية البداية (مثل: بدأ من الممتحنة 6 واستأنف إلى 5):
          // يستحيل قرآنياً القراءة إلى الخلف؛ هذا استئناف حتمي للسورة التالية!
          else if (toAyah < fromAyah) {

            if (fromSurahIdx !== -1 && fromSurahIdx + 1 < surahsList.length) {

              const nextSurahName = surahsList[fromSurahIdx + 1];

              if (toSurahSelect.value !== nextSurahName) {

                toSurahSelect.value = nextSurahName;

                toSurahSelect.dataset.autoAdvanced = 'true';

                if (typeof showToast === 'function') {

                  showToast(`استئناف التلاوة: تم توجيه سورة النهاية تلقائياً إلى سورة ${nextSurahName} (آية ${toAyah}) التزاماً بمسار القراءة أحادي الاتجاه للأمام`, 'info', 3500);

                }

              }

            }

          }

          // الحالة 3: القراءة ضمن نطاق نفس سورة البداية، فإذا كان النظام قد تقدم تلقائياً نعيده لنفس السورة
          else if (toAyah >= fromAyah && (fromSurahMax === 0 || toAyah <= fromSurahMax)) {

            if (toSurahSelect.dataset.autoAdvanced === 'true') {

              toSurahSelect.value = '';

              delete toSurahSelect.dataset.autoAdvanced;

            }

          }

        } else if (isManual && toSurahSelect && toSurahSelect.value) {

          // في حال الاختيار اليدوي، نتحقق من عدم وجود قراءة عكسية

          const manualToIdx = getSurahIndex(toSurahSelect.value);

          if (manualToIdx !== -1 && manualToIdx < fromSurahIdx) {

            if (typeof showToast === 'function') {

              showToast(`⚠️ تنبيه: سورة النهاية (${toSurahSelect.value}) تسبق سورة البداية (${fromSurah}). القراءة تسير للأمام فقط.`, 'warning', 4500);

            }

            toSurahSelect.value = '';

            toSurahSelect.dataset.manualSelect = 'false';

          } else if (manualToIdx === fromSurahIdx && toAyah < fromAyah) {

            if (typeof showToast === 'function') {

              showToast(`⚠️ تنبيه: آية النهاية (${toAyah}) أقل من آية البداية (${fromAyah}) في نفس سورة ${fromSurah}.`, 'warning', 4500);

            }

          }

        }

      } else {

        // تفريغ آية النهاية

        if (toSurahSelect && toSurahSelect.dataset.autoAdvanced === 'true') {

          toSurahSelect.value = '';

          delete toSurahSelect.dataset.autoAdvanced;

        }

      }

      // 3. تحديد سورة النهاية الفعلية للاستعلام

      let activeToSurah = fromSurah;

      if (toSurahSelect && toSurahSelect.value && toSurahSelect.value.trim() !== '') {

        activeToSurah = toSurahSelect.value.trim();

      }

      // 4. استعلام آية النهاية وتحديث الصفحة والجزء والحزب والربع وبطاقة التقسيم

      if (toAyah !== null) {

        const endRes = await fetch(`/api/quran/lookup?surah=${encodeURIComponent(activeToSurah)}&ayah=${toAyah}`);

        if (endRes.ok) {

          const endData = await endRes.json();

          if (endData.found) {

            const pageInput = document.getElementById('sessPageNumber');

            if (pageInput && endData.page_number) {

              pageInput.value = endData.page_number;

            }

            updateQuranDivisionUI(endData);

            displayLiveAyah(endData);

            return;

          }

        }

      }

      // 5. في حال عدم وجود آية نهاية صالحة، الاعتماد على آية البداية

      const pageInput = document.getElementById('sessPageNumber');

      if (pageInput && startData.page_number) {

        pageInput.value = startData.page_number;

      }

      updateQuranDivisionUI(startData);

    } catch (err) {

      console.error('خطأ في جلب بيانات الآية والتقسيم:', err);

    }

  }, 120);

}

function updateQuranDivisionUI(div) {

  if (!div) return;

  const juzInput = document.getElementById('sessJuzNumber');

  const hizbInput = document.getElementById('sessHizbNumber');

  const rubInput = document.getElementById('sessRubNumber');

  const rubOverallInput = document.getElementById('sessRubOverallNumber');

  const card = document.getElementById('quranDivisionIndicatorBox');

  if (juzInput && div.juz_number) juzInput.value = div.juz_number;

  if (hizbInput && div.hizb_number) hizbInput.value = div.hizb_number;

  const rInHizb = div.rub_in_hizb || div.rub_number || 1;

  if (rubInput) rubInput.value = rInHizb;

  if (rubOverallInput && div.rub_overall) rubOverallInput.value = div.rub_overall;

  if (card && div.juz_number) {

    card.style.display = 'block';

    const divJuz = document.getElementById('divJuzPill');

    const divHizb = document.getElementById('divHizbPill');

    const divRub = document.getElementById('divRubPill');

    const divJuzRub = document.getElementById('divJuzRubPill');

    const divOverall = document.getElementById('divOverallPill');

    const divText = document.getElementById('divStartTextDisplay');

    const divLoc = document.getElementById('divStartLocDisplay');

    if (divJuz) divJuz.textContent = `الجزء ${div.juz_number}`;

    if (divHizb) divHizb.textContent = `الحزب ${div.hizb_number}`;

    if (divRub) divRub.textContent = div.rub_in_hizb_label ? `${div.rub_in_hizb_label}` : `الربع ${rInHizb} من الحزب`;

    if (divJuzRub) divJuzRub.textContent = div.rub_in_juz ? `الربع ${div.rub_in_juz} من الجزء` : '';

    if (divOverall) divOverall.textContent = div.rub_overall ? `الربع ${div.rub_overall} عام` : '';

    if (divText) divText.textContent = `۞ ${div.rub_start_text || div.start_text || '...'}`;

    if (divLoc) {

      const sRef = div.rub_surah_name || div.surah_name || '';

      const aRef = div.rub_start_ayah || div.start_ayah || '';

      const pRef = div.rub_start_page || div.start_page || '';

      divLoc.textContent = sRef ? `([سورة ${sRef}: ${aRef}] - ص ${pRef})` : '';

    }

  }

}

async function onPageChanged() {

  const pageInput = document.getElementById('sessPageNumber');

  const page = parseInt(pageInput.value);

  if (!page || page < 1 || page > 604) {

    return;

  }

  try {

    const res = await fetch(`/api/quran/lookup?page=${page}`);

    if (res.ok) {

      const data = await res.json();

      if (data.found && data.first_ayah) {

        const first = data.first_ayah;

        const surahSelect = document.getElementById('sessSurah');

        const fromVerseInput = document.getElementById('sessFromVerse');

        if (surahSelect) surahSelect.value = first.surah_name;

        if (fromVerseInput) fromVerseInput.value = first.ayah_number;

        const toVerseInput = document.getElementById('sessToVerse');

        if (toVerseInput) toVerseInput.value = '';

        const rubOverallInput = document.getElementById('sessRubOverallNumber');

        if (rubOverallInput && first.rub_overall) rubOverallInput.value = first.rub_overall;

        displayLiveAyah(first);

        updateQuranDivisionUI(first);

      }

    }

  } catch (err) {

    console.error('خطأ في استعلام الصفحة:', err);

  }

}

let pageInputTimeout = null;

function onPageInput() {

  clearTimeout(pageInputTimeout);

  pageInputTimeout = setTimeout(() => {

    const pageVal = parseInt(document.getElementById('sessPageNumber')?.value);

    if (pageVal && pageVal >= 1 && pageVal <= 604) {

      onPageChanged();

    }

  }, 250);

}

async function onJuzInput() {

  const juzVal = parseInt(document.getElementById('sessJuzNumber')?.value);

  if (juzVal && juzVal >= 1 && juzVal <= 30) {

    try {

      const res = await fetch('/api/quran/divisions/juzs');

      if (res.ok) {

        const juzs = await res.json();

        const juzData = juzs.find(j => j.juz_number === juzVal);

        if (juzData) {

          const pageInput = document.getElementById('sessPageNumber');

          const hizbInput = document.getElementById('sessHizbNumber');

          const rubInput = document.getElementById('sessRubNumber');

          const surahSelect = document.getElementById('sessSurah');

          const fromVerseInput = document.getElementById('sessFromVerse');

          if (pageInput) pageInput.value = juzData.start_page;

          if (hizbInput) hizbInput.value = (juzVal - 1) * 2 + 1;

          if (rubInput) rubInput.value = 1;

          if (surahSelect) surahSelect.value = juzData.start_surah_name;

          if (fromVerseInput) fromVerseInput.value = juzData.start_ayah;

          const toVerseInput = document.getElementById('sessToVerse');

          if (toVerseInput) toVerseInput.value = '';

          const rubOverallInput = document.getElementById('sessRubOverallNumber');

          if (rubOverallInput) rubOverallInput.value = (juzVal - 1) * 8 + 1;

          onAyahInput();

        }

      }

    } catch (e) {

      console.error(e);

    }

  }

}

function onJuzChanged() {

  onJuzInput();

}

async function onHizbInput() {

  const hizbVal = parseInt(document.getElementById('sessHizbNumber')?.value);

  if (hizbVal && hizbVal >= 1 && hizbVal <= 60) {

    try {

      const res = await fetch('/api/quran/divisions/ahzab');

      if (res.ok) {

        const ahzab = await res.json();

        const hizbData = ahzab.find(h => h.hizb_number === hizbVal);

        if (hizbData) {

          const pageInput = document.getElementById('sessPageNumber');

          const juzInput = document.getElementById('sessJuzNumber');

          const rubInput = document.getElementById('sessRubNumber');

          const surahSelect = document.getElementById('sessSurah');

          const fromVerseInput = document.getElementById('sessFromVerse');

          if (pageInput) pageInput.value = hizbData.start_page;

          if (juzInput) juzInput.value = hizbData.juz_number;

          if (rubInput) rubInput.value = 1;

          if (surahSelect) surahSelect.value = hizbData.start_surah_name;

          if (fromVerseInput) fromVerseInput.value = hizbData.start_ayah;

          const toVerseInput = document.getElementById('sessToVerse');

          if (toVerseInput) toVerseInput.value = '';

          const rubOverallInput = document.getElementById('sessRubOverallNumber');

          if (rubOverallInput) rubOverallInput.value = (hizbVal - 1) * 4 + 1;

          onAyahInput();

        }

      }

    } catch (e) {

      console.error(e);

    }

  }

}

function onHizbChanged() {

  onHizbInput();

}

async function onRubInput() {

  const rubVal = parseInt(document.getElementById('sessRubNumber')?.value);

  const hizbVal = parseInt(document.getElementById('sessHizbNumber')?.value) || 1;

  if (rubVal && rubVal >= 1 && rubVal <= 4) {

    try {

      const res = await fetch(`/api/quran/divisions/arbaa?hizb=${hizbVal}`);

      if (res.ok) {

        const arbaa = await res.json();

        const rubData = arbaa.find(r => r.rub_in_hizb === rubVal);

        if (rubData) {

          const pageInput = document.getElementById('sessPageNumber');

          const surahSelect = document.getElementById('sessSurah');

          const fromVerseInput = document.getElementById('sessFromVerse');

          if (pageInput) pageInput.value = rubData.start_page;

          if (surahSelect) surahSelect.value = rubData.surah_name;

          if (fromVerseInput) fromVerseInput.value = rubData.start_ayah;

          const toVerseInput = document.getElementById('sessToVerse');

          if (toVerseInput) toVerseInput.value = '';

          const rubOverallInput = document.getElementById('sessRubOverallNumber');

          if (rubOverallInput && rubData.rub_overall) rubOverallInput.value = rubData.rub_overall;

          onAyahInput();

        }

      }

    } catch (e) {

      console.error(e);

    }

  }

}

function onRubChanged() {

  onRubInput();

}

let rubOverallInputTimeout = null;

function onRubOverallInput() {

  clearTimeout(rubOverallInputTimeout);

  rubOverallInputTimeout = setTimeout(() => {

    onRubOverallChanged();

  }, 250);

}

async function onRubOverallChanged() {

  const rubOverallVal = parseInt(document.getElementById('sessRubOverallNumber')?.value);

  if (rubOverallVal && rubOverallVal >= 1 && rubOverallVal <= 240) {

    try {

      const res = await fetch(`/api/quran/divisions/arbaa?rub_overall=${rubOverallVal}`);

      if (res.ok) {

        const arbaa = await res.json();

        const rubData = (arbaa && arbaa.length > 0) ? arbaa[0] : null;

        if (rubData) {

          const pageInput = document.getElementById('sessPageNumber');

          const juzInput = document.getElementById('sessJuzNumber');

          const hizbInput = document.getElementById('sessHizbNumber');

          const rubInput = document.getElementById('sessRubNumber');

          const surahSelect = document.getElementById('sessSurah');

          const fromVerseInput = document.getElementById('sessFromVerse');

          const toVerseInput = document.getElementById('sessToVerse');

          if (pageInput) pageInput.value = rubData.start_page;

          if (juzInput) juzInput.value = rubData.juz_number;

          if (hizbInput) hizbInput.value = rubData.hizb_number;

          if (rubInput) rubInput.value = rubData.rub_in_hizb || 1;

          if (surahSelect) surahSelect.value = rubData.surah_name;

          if (fromVerseInput) fromVerseInput.value = rubData.start_ayah;

          if (toVerseInput) toVerseInput.value = '';

          onAyahInput();

        }

      }

    } catch (e) {

      console.error('خطأ في استعلام الربع التسلسلي:', e);

    }

  }

}

function displayLiveAyah(data) {

  appState.currentAyahData = data;

  const viewer = document.getElementById('liveAyahViewer');

  const surahNameEl = document.getElementById('liveAyahSurahName');

  const ayahNumEl = document.getElementById('liveAyahNumber');

  const ayahPageEl = document.getElementById('liveAyahPage');

  const ayahTextEl = document.getElementById('liveAyahText');

  const pageInput = document.getElementById('sessPageNumber');

  if (viewer) viewer.style.display = 'block';

  if (surahNameEl) surahNameEl.textContent = `سورة ${data.surah_name}`;

  if (ayahNumEl) ayahNumEl.textContent = data.ayah_number;

  if (ayahPageEl) ayahPageEl.textContent = data.page_number;

  if (ayahTextEl) ayahTextEl.textContent = `﴿ ${data.ayah_text} ﴾`;

  // آية النهاية (إلى آية) هي المرجع الدائم لرقم الصفحة والتقسيم القرآني عند وجودها

  const toAyahVal = document.getElementById('sessToVerse')?.value;

  if (!toAyahVal || parseInt(toAyahVal) <= 0) {

    if (pageInput && data.page_number) {

      pageInput.value = data.page_number;

    }

    updateQuranDivisionUI(data);

  }

}

/* =========================================================

   استعراض آخر جلسة سابقة للطالب المختار ومتابعة التسميع

   ========================================================= */

async function onSessionStudentChanged(forceSwitch = false) {

  const studentSelect = document.getElementById('sessStudentSelect');

  const targetStudentId = studentSelect ? (studentSelect.value ? parseInt(studentSelect.value) : null) : null;

  // إذا كان هناك طالب سابق ولديه بيانات غير محفوظة، نتحقق وننبه قبل التبديل

  if (!forceSwitch && appState.activeSessionStudentId && appState.activeSessionStudentId !== targetStudentId) {

    if (typeof hasUnsavedSessionChanges === 'function' && hasUnsavedSessionChanges()) {

      // إرجاع القائمة مؤقتاً للطالب الحالي حتى يتخذ المستخدم قراره

      if (studentSelect) {

        studentSelect.value = appState.activeSessionStudentId;

      }

      openUnsavedWarningModal({

        type: 'change_student',

        targetStudentId: targetStudentId

      });

      return;

    }

  }

  appState.activeSessionStudentId = targetStudentId;
  appState.sessionRecitationActive = false;
  if (typeof hideLiveAyahViewer === 'function') hideLiveAyahViewer();
  if (typeof closeAlbahesModal === 'function') closeAlbahesModal();

  const studentId = targetStudentId;

  if (targetStudentId) {

    const studentObj = (appState.students || []).find(s => s.id === targetStudentId);

    if (studentObj && studentObj.assigned_sheikh_id) {

      const sessSheikhEl = document.getElementById('sessSheikhSelect');

      const curVal = sessSheikhEl ? parseInt(sessSheikhEl.value) : null;

      const targetShId = parseInt(studentObj.assigned_sheikh_id);

      if (curVal !== targetShId) {

        if (sessSheikhEl) sessSheikhEl.value = String(targetShId);

        appState.activeSheikhId = targetShId;

        localStorage.setItem('preferredSheikhId', String(targetShId));

        sessionStorage.setItem('activeSheikhId', String(targetShId));

        if (typeof updateSessSheikhUI === 'function') updateSessSheikhUI(targetShId);

        if (typeof syncSessionStudentsWithActiveSheikh === 'function') {

          syncSessionStudentsWithActiveSheikh(targetShId, targetStudentId);

        }

      }

    }

  }

  // تحديث شارة الرقم الشخصي الأكاديمي في المساحة الفارغة ببطاقة الطالب
  const topNumBadge = document.getElementById('topStudentNumberBadge');
  if (topNumBadge) {
    if (studentId) {
      const studentObj = (appState.students || []).find(s => s.id === studentId);
      if (studentObj && studentObj.student_number) {
        topNumBadge.textContent = studentObj.student_number;
        topNumBadge.style.display = 'inline-flex';
      } else {
        topNumBadge.style.display = 'none';
        topNumBadge.textContent = '';
      }
    } else {
      topNumBadge.style.display = 'none';
      topNumBadge.textContent = '';
    }
  }

  const nameEl = document.getElementById('lastSessStudentName');

  const badgeEl = document.getElementById('lastSessDateBadge');

  const continueBtn = document.getElementById('btnContinueLastSess');

  const enrollNameEl = document.getElementById('enrollmentStudentName');

  const enrollDateEl = document.getElementById('enrollmentDateDisplay');

  const enrollPillEl = document.getElementById('enrollmentStatusPill');

  const resetBoxes = (msg = '-') => {

    const sEl = document.getElementById('lastSessSurah');

    const fEl = document.getElementById('lastSessFromVerse');

    const tEl = document.getElementById('lastSessToVerse');

    const pEl = document.getElementById('lastSessPage');

    const jEl = document.getElementById('lastSessJuz');

    const hEl = document.getElementById('lastSessHizb');

    const rEl = document.getElementById('lastSessRub');

    if (sEl) sEl.textContent = msg;

    if (fEl) fEl.textContent = msg;

    if (tEl) tEl.textContent = msg;

    if (pEl) pEl.textContent = msg;

    if (jEl) jEl.textContent = msg;

    if (hEl) hEl.textContent = msg;

    if (rEl) rEl.textContent = msg;

    if (continueBtn) continueBtn.style.display = 'none';

    appState.lastRecitationData = null;

  };

  const getFormattedEnrollmentDate = (rawDate) => {

    if (!rawDate || rawDate === 'غير مسجل') {

      return '--';

    }

    if (rawDate.includes('-')) {

      const parts = rawDate.split('-');

      if (parts.length === 3) {

        if (parts[0].length === 4) {

          // Already YYYY-MM-DD

          return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;

        } else if (parts[2].length === 4) {

          // DD-MM-YYYY -> YYYY-MM-DD

          return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;

        }

      }

    }

    return rawDate;

  };

  if (!studentId) {

    if (nameEl) nameEl.textContent = 'يرجى اختيار طالب';

    if (badgeEl) badgeEl.textContent = '--';

    if (enrollNameEl) enrollNameEl.textContent = 'يرجى اختيار طالب';

    if (enrollDateEl) enrollDateEl.textContent = '--';

    if (enrollPillEl) enrollPillEl.innerHTML = `<span>⭐ اختر طالباً لعرض بيانات انتسابه</span>`;

    applySessionFormGenderConcordance(null);

    resetBoxes('-');

    const gradeSelectNoStu = document.getElementById('sessGrade');
    if (gradeSelectNoStu) setSelectValueSafely(gradeSelectNoStu, '');

    const recModalEl = document.getElementById('recitationSystemConfirmModal');

    if (recModalEl) {

      recModalEl.style.display = 'none';

      recModalEl.classList.remove('active');

    }

    appState.activeKhatmahPath = null;

    appState.pendingRecitationChange = null;

    return;

  }

  const student = (appState.students || []).find(s => s.id == studentId);

  if (typeof applySessionFormGenderConcordance === 'function') {

    applySessionFormGenderConcordance(student);

  }

  const studentName = student ? (student.name + (student.nickname ? ` (${student.nickname})` : '')) : `طالب #${studentId}`;

  if (nameEl) nameEl.textContent = studentName;

  // إغلاق أي نافذة تأكيد سابقة لمسار الختمة فور اختيار الطالب

  const recModalEl = document.getElementById('recitationSystemConfirmModal');

  if (recModalEl) {

    recModalEl.style.display = 'none';

    recModalEl.classList.remove('active');

  }

  appState.pendingRecitationChange = null;

  // تحديث مستطيل تاريخ الانتساب المنفرد فورياً

  if (student) {

    const enrollDate = student.enrollment_date || (student.created_at ? student.created_at.substring(0, 10) : 'غير مسجل');

    if (enrollNameEl) {

      enrollNameEl.textContent = student.name;

    }

    if (enrollDateEl) {

      enrollDateEl.textContent = getFormattedEnrollmentDate(enrollDate);

    }

    if (enrollPillEl) {

      let durationText = 'عضو منتسب بالمقرأة';

      if (enrollDate && enrollDate.includes('-')) {

        const parts = enrollDate.split('-');

        if (parts.length === 3) {

          const enrollD = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));

          const nowD = new Date();

          const diffDays = Math.floor((nowD - enrollD) / (1000 * 60 * 60 * 24));

          if (diffDays >= 365) {

            const years = Math.floor(diffDays / 365);

            durationText = `منتسب منذ ${years} ${years > 1 ? 'سنوات' : 'سنة'}`;

          } else if (diffDays >= 30) {

            const months = Math.floor(diffDays / 30);

            durationText = `منتسب منذ ${months} ${months > 1 ? 'أشهر' : 'شهر'}`;

          } else if (diffDays >= 0) {

            durationText = diffDays === 0 ? 'انتسب اليوم للمقرأة' : `منتسب منذ ${diffDays} يوم`;

          }

        }

      }

      enrollPillEl.innerHTML = `<span>⭐ ${durationText}</span>`;

    }

    // 0. صمام أمان الحضور: احترام اختيار المعلم لحالة الحضور (مُعتَذِر أو غائب) وعدم تصفيرها قسراً

    const currentAttRadio = document.querySelector('input[name="attendanceStatus"]:checked');

    const currentAttVal = currentAttRadio ? currentAttRadio.value : 'present';

    const isCurrentlyPresent = (currentAttVal === 'present');

    const isCurrentlyExcused = (currentAttVal === 'excused');

    const isCurrentlyAbsent = (currentAttVal === 'absent');

    const absenceBoxStu = document.getElementById('absenceReasonBox');

    if (absenceBoxStu) absenceBoxStu.style.display = isCurrentlyExcused ? 'block' : 'none';

    const recitationBoxStu = document.getElementById('recitationDetailsBox');

    if (recitationBoxStu) recitationBoxStu.style.display = isCurrentlyPresent ? 'block' : 'none';

    const gradeBoxStu = document.getElementById('sessGradeContainer');

    if (gradeBoxStu) gradeBoxStu.style.display = isCurrentlyPresent ? 'block' : 'none';

    const masterySecStu = document.getElementById('masteryTrackingSection');

    if (masterySecStu) masterySecStu.style.display = isCurrentlyPresent ? 'block' : 'none';

    // تحديث نص زر الحفظ فورياً ليتطابق مع نية المعلم

    const submitBtnSpanStu = document.querySelector('#sessionForm button[type="submit"] span');

    if (submitBtnSpanStu) {

      const isFem = (typeof GenderGrammar !== 'undefined') ? GenderGrammar.isFemaleStudent(student) : false;

      if (isCurrentlyExcused) submitBtnSpanStu.textContent = isFem ? 'حفظ عذر الطالبة وتوثيق السجل' : 'حفظ عذر الطالب وتوثيق السجل';

      else if (isCurrentlyAbsent) submitBtnSpanStu.textContent = isFem ? 'تسجيل غياب الطالبة في السجل' : 'تسجيل غياب الطالب في السجل';

      else submitBtnSpanStu.textContent = 'حفظ الجلسة وتوثيقها';

    }

    // 1. استرجاع وتثبيت الشيخ المقرئ المشرف المرافق للطالب

    if (student.assigned_sheikh_id) {

      const sessSheikh = document.getElementById('sessSheikhSelect');

      if (sessSheikh) sessSheikh.value = student.assigned_sheikh_id;

      const headerSheikh = document.getElementById('headerSheikhSelect');

      if (headerSheikh) headerSheikh.value = student.assigned_sheikh_id;

      appState.activeSheikhId = student.assigned_sheikh_id;

    }

    // 2. استرجاع وتثبيت طريقة القراءة المعتمدة لختمة الطالب (نظراً من المصحف أو غيباً من الحفظ)

    const rNadhar = document.getElementById('sessReadingModeNadhar');

    const rGhayb = document.getElementById('sessReadingModeGhayb');

    const stuReadingMode = (student.reading_mode || '').trim();

    if (stuReadingMode.includes('غيب')) {

      appState.confirmedReadingMode = 'القراءة غيباً من الحفظ';

      if (rGhayb) rGhayb.checked = true;

      if (rNadhar) rNadhar.checked = false;

    } else {

      appState.confirmedReadingMode = 'القراءة نظراً من المصحف';

      if (rNadhar) rNadhar.checked = true;

      if (rGhayb) rGhayb.checked = false;

    }

    // 3. استرجاع وتثبيت نظام التلاوة والإقراء المرافق لختمة الطالب

    appState.isSettingRecitationProgrammatically = true;

    try {

      const sys = (typeof detectStudentRecitationSystem === 'function')

        ? detectStudentRecitationSystem(student)

        : { mode: 'riwayah', qari: 'عاصم الكوفي', rawi: 'حفص (عن عاصم)', tareeq: 'من طريق الشاطبية', targetForMode: '' };

      const targetQ = sys.targetForMode;

      const detectedQari = sys.qari || 'عاصم الكوفي';

      const detectedRawi = sys.rawi;

      if (sys.mode === 'jam') {

        if (typeof onQiraatTypeChanged === 'function') onQiraatTypeChanged('jam');

        if (typeof applyStudentJamQiraat === 'function') {

          applyStudentJamQiraat(student, targetQ, sys.tareeq);

        }

      } else if (sys.mode === 'qiraah') {

        appState.previousSingleQari = detectedQari;

        if (typeof onQiraatTypeChanged === 'function') onQiraatTypeChanged('qiraah');

        const qSelect = document.getElementById('sessQariSelect');

        if (qSelect) qSelect.value = detectedQari;

        // مزامنة مربعات الاختيار في الخلفية

        document.querySelectorAll('.qari-checkbox').forEach(cb => {

          const isThisQari = (cb.value === detectedQari);

          cb.checked = isThisQari;

          const label = cb.closest('.qari-check-label');

          if (label) {

            if (isThisQari) label.classList.add('active');

            else label.classList.remove('active');

          }

        });

        if (typeof populateRuwatForQari === 'function') {

          populateRuwatForQari(detectedQari, detectedRawi);

        }

        if (typeof populateTareeqForQari === 'function') {

          populateTareeqForQari(detectedQari, sys.tareeq);

        }

        if (sys.tareeq) {

          const tSel = document.getElementById('sessTareeqSelect');

          if (tSel) tSel.value = sys.tareeq;

        }

        if (typeof updateSessionPathBadge === 'function') {

          updateSessionPathBadge();

        }

      } else {

        // نظام الرواية المفردة

        appState.previousSingleQari = detectedQari;

        if (typeof onQiraatTypeChanged === 'function') onQiraatTypeChanged('riwayah');

        const qSelect = document.getElementById('sessQariSelect');

        if (qSelect) qSelect.value = detectedQari;

        // مزامنة مربعات الاختيار في الخلفية

        document.querySelectorAll('.qari-checkbox').forEach(cb => {

          const isThisQari = (cb.value === detectedQari);

          cb.checked = isThisQari;

          const label = cb.closest('.qari-check-label');

          if (label) {

            if (isThisQari) label.classList.add('active');

            else label.classList.remove('active');

          }

        });

        // تعبئة واختيار الراوي بطريقة ذكية تمنع تصفير القائمة المنسدلة

        if (typeof populateRuwatForQari === 'function') {

          populateRuwatForQari(detectedQari, detectedRawi);

        }

        if (typeof populateTareeqForQari === 'function') {

          populateTareeqForQari(detectedQari, sys.tareeq);

          if (sys.tareeq) {

            const tSel = document.getElementById('sessTareeqSelect');

            if (tSel) tSel.value = sys.tareeq;

          }

        }

        if (typeof updateSessionPathBadge === 'function') {

          updateSessionPathBadge();

        }

      }

      // تسجيل وتثبيت حزمة الختمة المرافقة للطالب فور اكتمال التجهيز مباشرة داخل البلوك البرمجي

      appState.activeKhatmahPath = {

        ...getCurrentlySelectedRecitationSystem(),

        studentId: studentId,

        sheikhId: student.assigned_sheikh_id,

        readingMode: appState.confirmedReadingMode

      };

    } finally {

      appState.isSettingRecitationProgrammatically = false;

    }

    // 3. إعادة تعيين حالة إتقان الموضع للجلسة الجديدة
    document.querySelectorAll('input[name="sessionPassageStatus"]').forEach(r => {
      r.checked = false;
      r.dataset.wasChecked = 'false';
    });

    const revBox = document.getElementById('sessRevisitNotesBox');

    if (revBox) revBox.style.display = 'none';

    const revInput = document.getElementById('sessRevisitNotes');

    if (revInput) revInput.value = '';

  }

  try {

    const res = await fetch(`/api/students/${studentId}/last-session`);

    if (res.ok) {

      const data = await res.json();
      appState.currentStudentSessionInfo = data;

      const gradeSelectEl = document.getElementById('sessGrade');
      if (gradeSelectEl) {
        const gradeVal = (data && !data.is_new_khatmah && data.current_khatmah_grade) ? data.current_khatmah_grade : '';
        setSelectValueSafely(gradeSelectEl, gradeVal, { allowDynamic: true });
      }

      if (data.has_previous_session && data.last_recitation && !data.is_new_khatmah) {

        const last = data.last_recitation;

        appState.lastRecitationData = last;

        if (badgeEl) {

          let formattedDate = last.session_date || '--';

          if (last.session_date && last.session_date.includes('-')) {

            const parts = last.session_date.split('-');

            if (parts.length === 3 && parts[0].length === 4) {

              formattedDate = `${parts[2]}-${parts[1]}-${parts[0]}`;

            }

          }

          badgeEl.textContent = `بتاريخ: ${formattedDate}`;

          const gradeStr = last.grade ? ` | التقدير: ${last.grade}` : '';

          const surahPart = (last.to_surah && last.to_surah !== last.surah)

            ? ` | من ${last.surah} إلى ${last.to_surah}`

            : (last.surah ? ` | سورة ${last.surah}` : '');

          badgeEl.title = `تاريخ الجلسة: ${formattedDate}${surahPart}${gradeStr}`;

        }

        if (continueBtn && (last.surah || last.to_surah)) continueBtn.style.display = 'inline-flex';

        if (last.to_surah && last.to_surah !== last.surah) {

          document.getElementById('lastSessSurah').textContent = `من ${last.surah} إلى ${last.to_surah}`;

          document.getElementById('lastSessSurah').title = `بدأ التسميع بسورة ${last.surah} آية ${last.from_verse || ''} وانتقل إلى سورة ${last.to_surah} آية ${last.to_verse || ''}`;

          document.getElementById('lastSessFromVerse').textContent = last.from_verse ? `آية ${last.from_verse}` : '-';

          document.getElementById('lastSessToVerse').textContent = last.to_verse ? `آية ${last.to_verse}` : '-';

        } else {

          document.getElementById('lastSessSurah').textContent = last.surah || '-';

          document.getElementById('lastSessFromVerse').textContent = last.from_verse ? `آية ${last.from_verse}` : '-';

          document.getElementById('lastSessToVerse').textContent = last.to_verse ? `آية ${last.to_verse}` : (last.from_verse ? `آية ${last.from_verse}` : '-');

        }

        document.getElementById('lastSessPage').textContent = last.page_number ? `ص ${last.page_number}` : '-';

        

        let juzVal = last.juz_number;

        let hizbVal = last.hizb_number;

        let rubVal = last.rub_in_hizb || last.rub_number;

        let rubOverall = last.rub_overall;

        let rubLabel = last.rub_in_hizb_label;

        if ((!juzVal || !hizbVal || !rubVal) && last.page_number) {

          const calc = calculateJuzAndRub(last.page_number);

          juzVal = juzVal || calc.juz;

          rubVal = rubVal || calc.rub;

        }

        document.getElementById('lastSessJuz').textContent = juzVal ? `جزء ${juzVal}` : '-';

        document.getElementById('lastSessHizb').textContent = hizbVal ? `حزب ${hizbVal}` : '-';

        // عرض دقيق وواضح للربع يجمع بين ربع الحزب ورقم الربع العام 1-240

        if (rubOverall) {

          const rText = rubVal ? `ربع ${rubVal}` : '';

          document.getElementById('lastSessRub').textContent = `${rText} (الربع ${rubOverall} عاماً)`;

          document.getElementById('lastSessRub').title = `${rubLabel || rText} من الحزب ${hizbVal || ''} - وهو الربع ${rubOverall} من إجمالي أرباع القرآن الكريم الـ 240`;

        } else if (rubVal) {

          document.getElementById('lastSessRub').textContent = `ربع ${rubVal}`;

        } else {

          document.getElementById('lastSessRub').textContent = '-';

        }

      } else {

        appState.lastRecitationData = null;

        const gradeSelectEl = document.getElementById('sessGrade');
        if (gradeSelectEl) setSelectValueSafely(gradeSelectEl, '');

        const studentObj = (appState.students || []).find(s => s.id === studentId);

        const kNum = studentObj ? (studentObj.current_khatmah_number || 1) : 1;

        if (badgeEl) badgeEl.textContent = (kNum > 1) ? `بداية الختمة (الختمة #${kNum}) - سورة الفاتحة` : (GenderGrammar.isFemaleStudent(studentObj) ? 'طالبة جديدة - بداية الختمة الأولى من سورة الفاتحة' : 'طالب جديد - بداية الختمة الأولى من سورة الفاتحة');

        resetBoxes('-');
        if (continueBtn) continueBtn.style.display = 'none';

        // التحقق مما إذا كان هناك موضع بداية مخصص محدد في الذاكرة (من نافذة الميزان)
        const pending = appState.pendingKhatmahStart;
        const targetSurah = (pending && pending.studentId === studentId && pending.surah) ? pending.surah : 'الفاتحة';
        const targetFrom = (pending && pending.studentId === studentId && pending.fromVerse) ? pending.fromVerse : 1;
        const targetTo = (pending && pending.studentId === studentId && pending.toVerse) ? pending.toVerse : '';

        // إعادة التعيين التلقائي لسورة الفاتحة الآية 1 (أو الموضع المحدد)
        const surahSelect = document.getElementById('sessSurah');
        const fromVerseInput = document.getElementById('sessFromVerse');
        const toVerseInput = document.getElementById('sessToVerse');

        if (surahSelect) {
          surahSelect.value = targetSurah;
          if (typeof filterToSurahOptions === 'function') {
            try { filterToSurahOptions(targetSurah); } catch (e) {}
          }
        }

        if (fromVerseInput) fromVerseInput.value = targetFrom;
        if (toVerseInput) toVerseInput.value = targetTo;

        if (pending && pending.studentId === studentId) {
          appState.pendingKhatmahStart = null;
        }

      }

    } else {

      appState.currentStudentSessionInfo = null;
      resetBoxes('-');

    }

  } catch (err) {

    appState.currentStudentSessionInfo = null;
    console.error('خطأ في استعلام آخر جلسة للطالب:', err);

    resetBoxes('-');

  }

}

function formatArabicDayAndDate(dateStr) {
  if (!dateStr) return '';
  try {
    const days = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
      const dayName = days[d.getDay()];
      return `${dayName} ${parts[2]}/${parts[1]}/${parts[0]}م`;
    }
    return dateStr;
  } catch (e) {
    return dateStr;
  }
}

function openRevisitAlertModal(pendingRevisits, onProceed) {
  appState.pendingRevisitsList = pendingRevisits || [];
  appState.revisitModalProceedCallback = onProceed;

  const modal = document.getElementById('revisitAlertModal');
  if (!modal) {
    if (typeof onProceed === 'function') onProceed();
    return;
  }

  const studentId = appState.activeSessionStudentId || document.getElementById('sessStudentSelect')?.value;
  const currentStudent = (appState.students || []).find(s => s.id == studentId);
  const studentName = currentStudent ? (currentStudent.name + (currentStudent.nickname ? ` (${currentStudent.nickname})` : '')) : '--';
  const nameEl = document.getElementById('revisitStudentName');
  if (nameEl) nameEl.textContent = studentName;

  const countBadge = document.getElementById('revisitCountBadge');
  const count = appState.pendingRevisitsList.length;
  if (countBadge) {
    countBadge.textContent = count === 1 ? 'موضع واحد معلق' : `${count} مواضع معلقة`;
  }

  const container = document.getElementById('revisitItemsContainer');
  if (container) {
    container.innerHTML = appState.pendingRevisitsList.map((item, idx) => {
      const formattedDate = formatArabicDayAndDate(item.session_date);
      const verseRange = (item.from_verse && item.to_verse) ? `(${item.from_verse} - ${item.to_verse})` : (item.from_verse ? `آية ${item.from_verse}` : '');
      const locationText = `سورة ${escapeHtml(item.surah || '')} ${verseRange} ${item.page_number ? `[ص ${item.page_number}]` : ''}`;
      const sheikhInfo = item.sheikh_name ? `🎙️ المقرئ: ${escapeHtml(item.sheikh_title ? item.sheikh_title + ' ' : '')}${escapeHtml(item.sheikh_name)}` : '';

      return `
        <div class="revisit-item-card" id="revisitCard_${item.id}">
          <div class="revisit-item-topbar">
            <span class="revisit-item-date-badge">📅 ${formattedDate}</span>
            <span class="revisit-item-surah-badge">📖 ${locationText}</span>
            ${sheikhInfo ? `<span style="font-size: 0.78rem; color: #64748b; font-weight: 600;">${sheikhInfo}</span>` : ''}
          </div>

          ${item.revisit_notes ? `
            <div class="revisit-item-note-box">
              ⚠️ <strong>موضع الإعادة والتثبيت المطلوب:</strong> ${escapeHtml(item.revisit_notes)}
            </div>
          ` : ''}

          ${item.tajweed_errors_text ? `
            <div class="revisit-item-errors-box">
              🎯 <strong>الأخطاء والتوجيه التجويدي:</strong> ${escapeHtml(item.tajweed_errors_text)}
            </div>
          ` : ''}

          <div style="font-size: 0.8rem; font-weight: 700; color: #475569; margin-top: 0.15rem;">
            القرار في هذا الموضع اليوم:
          </div>

          <div class="revisit-actions-grid" id="revisitActions_${item.id}">
            <button type="button" class="btn-revisit-action btn-revisit-passed" onclick="setRevisitItemDecision(${item.id}, 'passed', event)">
              <span style="font-size: 1.15rem;">✅</span>
              <span>أُجيز واجتاز</span>
            </button>
            <button type="button" class="btn-revisit-action btn-revisit-corrected" onclick="setRevisitItemDecision(${item.id}, 'corrected', event)">
              <span style="font-size: 1.15rem;">🔄</span>
              <span>صُححت وأُقر بالمرور</span>
            </button>
            <button type="button" class="btn-revisit-action btn-revisit-pending" onclick="setRevisitItemDecision(${item.id}, 'needs_revisit', event)">
              <span style="font-size: 1.15rem;">⚠️</span>
              <span>ما زال يحتاج إعادة</span>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  modal.classList.add('active');
}

async function setRevisitItemDecision(sessionId, decision, event) {
  const card = document.getElementById(`revisitCard_${sessionId}`);
  const actionsContainer = document.getElementById(`revisitActions_${sessionId}`);

  if (actionsContainer) {
    actionsContainer.querySelectorAll('.btn-revisit-action').forEach(b => b.classList.remove('is-selected'));
  }
  if (event && event.currentTarget) {
    event.currentTarget.classList.add('is-selected');
  }

  try {
    const res = await fetch('/api/sessions/resolve-revisit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: sessionId,
        resolved_status: decision
      })
    });
    if (res.ok) {
      if (decision === 'passed' || decision === 'corrected') {
        if (card) {
          card.classList.add('is-resolved');
        }
        const badgeText = decision === 'passed' ? 'أُجيز واجتاز بنجاح' : 'صُححت الأخطاء وأُقر بالمرور';
        showToast(`تم اعتماد الموضع: (${badgeText})`, 'success');

        const rBtn = document.querySelector(`input[name="sessionPassageStatus"][value="${decision}"]`);
        if (rBtn) rBtn.checked = true;
      } else {
        if (card) card.classList.remove('is-resolved');
        showToast('تم تثبيت استمرار حاجة الموضع للإعادة في الجلسات القادمة', 'info');
        const rBtn = document.querySelector(`input[name="sessionPassageStatus"][value="needs_revisit"]`);
        if (rBtn) rBtn.checked = true;
      }
    }
  } catch (err) {
    console.error('Error resolving revisit:', err);
  }

  if (appState.pendingRevisitsList && appState.pendingRevisitsList.length === 1) {
    setTimeout(() => {
      proceedAfterRevisitModal();
    }, 450);
  }
}

function closeRevisitAlertModal() {
  const modal = document.getElementById('revisitAlertModal');
  if (modal) modal.classList.remove('active');
  if (typeof appState.revisitModalProceedCallback === 'function') {
    const cb = appState.revisitModalProceedCallback;
    appState.revisitModalProceedCallback = null;
    cb();
  }
}

function proceedAfterRevisitModal() {
  closeRevisitAlertModal();
}

window.formatArabicDayAndDate = formatArabicDayAndDate;
window.openRevisitAlertModal = openRevisitAlertModal;
window.setRevisitItemDecision = setRevisitItemDecision;
window.closeRevisitAlertModal = closeRevisitAlertModal;
window.proceedAfterRevisitModal = proceedAfterRevisitModal;

let sessionExpansionStage = 0; // 0: عادي, 1: تكبير عرضي, 2: صعود كلاهما للأعلى

function applySessionExpansionStage(stage) {
  sessionExpansionStage = stage;
  const grid = document.querySelector('.session-grid');
  const btn = document.getElementById('btnToggleSessionFullwidth');

  if (grid) {
    // مرحلة 1 فقط: النموذج يأخذ العرض الكامل 100% ويختفي العمود الجانبي
    if (stage === 1) {
      grid.classList.add('fullwidth-mode');
    } else {
      grid.classList.remove('fullwidth-mode');
    }
  }

  // مرحلة 2 فقط: إخفاء المساحة العلوية (نظام الإقراء وطريقة القراءة والمسار) وصعود كلاهما للأعلى
  if (stage === 2) {
    document.body.classList.add('ultra-focus-mode');
  } else {
    document.body.classList.remove('ultra-focus-mode');
  }

  if (btn) {
    btn.classList.remove('is-active', 'is-stage-1', 'is-stage-2');
    const icon0 = btn.querySelector('.icon-stage-0');
    const icon1 = btn.querySelector('.icon-stage-1');
    const icon2 = btn.querySelector('.icon-stage-2');

    if (icon0) icon0.style.display = (stage === 0) ? 'inline-block' : 'none';
    if (icon1) icon1.style.display = (stage === 1) ? 'inline-block' : 'none';
    if (icon2) icon2.style.display = (stage === 2) ? 'inline-block' : 'none';

    if (stage === 0) {
      btn.title = 'تكبير عرضي: إخفاء العمود الجانبي وتوسيع النموذج (النقرة 1)';
    } else if (stage === 1) {
      btn.classList.add('is-stage-1');
      btn.title = 'صعود كلاهما للأعلى مع إخفاء المساحة العلوية (النقرة 2)';
    } else if (stage === 2) {
      btn.classList.add('is-stage-2');
      btn.title = 'استعادة الوضع الطبيعي الافتراضي لكافة العناصر (النقرة 3)';
    }
  }

  try {
    localStorage.setItem('tibyan_session_expansion_stage', String(stage));
  } catch (e) {}
}

function toggleSessionFullwidth() {
  const nextStage = (sessionExpansionStage + 1) % 3;
  applySessionExpansionStage(nextStage);
}

function initSessionFullwidthPreference() {
  try {
    const saved = localStorage.getItem('tibyan_session_expansion_stage');
    if (saved !== null) {
      const parsed = parseInt(saved, 10);
      if (!isNaN(parsed) && parsed >= 0 && parsed <= 2) {
        applySessionExpansionStage(parsed);
        return;
      }
    }
    const legacy = localStorage.getItem('tibyan_session_fullwidth');
    if (legacy === 'true') {
      applySessionExpansionStage(1);
    }
  } catch (e) {}
}

window.toggleSessionFullwidth = toggleSessionFullwidth;
window.applySessionExpansionStage = applySessionExpansionStage;
window.initSessionFullwidthPreference = initSessionFullwidthPreference;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSessionFullwidthPreference);
} else {
  initSessionFullwidthPreference();
}

async function continueFromLastSession(skipRevisitModal = false) {
  // فحص ما إذا كان هناك مواضع معلقة لم تُجز بعد
  if (!skipRevisitModal) {
    const studentInfo = appState.currentStudentSessionInfo;
    let pendingList = (studentInfo && studentInfo.pending_revisits && studentInfo.pending_revisits.length > 0)
      ? studentInfo.pending_revisits
      : null;

    if (!pendingList && appState.lastRecitationData && (appState.lastRecitationData.passage_status === 'needs_revisit' || appState.lastRecitationData.revisit_notes)) {
      pendingList = [appState.lastRecitationData];
    }

    if (pendingList && pendingList.length > 0) {
      openRevisitAlertModal(pendingList, () => {
        continueFromLastSession(true);
      });
      return;
    }
  }

  appState.sessionRecitationActive = true;

  // تثبيت خيار "حاضر" تلقائياً عند المتابعة

  const rPresentCont = document.querySelector('input[name="attendanceStatus"][value="present"]');

  if (rPresentCont) rPresentCont.checked = true;

  const absenceBoxCont = document.getElementById('absenceReasonBox');

  if (absenceBoxCont) absenceBoxCont.style.display = 'none';

  const recitationBoxCont = document.getElementById('recitationDetailsBox');

  if (recitationBoxCont) recitationBoxCont.style.display = 'block';

  if (!appState.lastRecitationData || !appState.lastRecitationData.surah) {

    showToast('لا توجد بيانات جلسة سابقة للمتابعة', 'info');

    return;

  }

  const last = appState.lastRecitationData;

  const surahSelect = document.getElementById('sessSurah');

  const toSurahSelect = document.getElementById('sessToSurah');

  const fromVerseInput = document.getElementById('sessFromVerse');

  const toVerseInput = document.getElementById('sessToVerse');

  const pageInput = document.getElementById('sessPageNumber');

  const hizbInput = document.getElementById('sessHizbNumber');

  const juzInput = document.getElementById('sessJuzNumber');

  const rubInput = document.getElementById('sessRubNumber');

  // حساب آية بداية التسميع اليوم تلقائياً بدلالة السورة التي انتهت عندها الجلسة السابقة

  let targetSurah = last.to_surah || last.surah;

  let startAyah = 1;

  if (last.to_verse) {

    startAyah = parseInt(last.to_verse) + 1;

  } else if (last.from_verse) {

    startAyah = parseInt(last.from_verse) + 1;

  }

  // إذا وصل الطالب لنهاية السورة، ننتقل للسورة التالية تلقائياً

  if (appState.surahsInfo && appState.surahsInfo.length > 0 && targetSurah) {

    const curIdx = appState.surahsInfo.findIndex(s => s.name === targetSurah || s.name.includes(targetSurah));

    if (curIdx !== -1) {

      const curSurah = appState.surahsInfo[curIdx];

      if (startAyah > curSurah.ayas_count) {

        if (curIdx + 1 < appState.surahsInfo.length) {

          const nextSurah = appState.surahsInfo[curIdx + 1];

          targetSurah = nextSurah.name;

          startAyah = 1;

        }

      }

    }

  }

  if (targetSurah && surahSelect) {

    surahSelect.value = targetSurah;

  }

  if (toSurahSelect) {

    toSurahSelect.value = ''; // نفس السورة

    toSurahSelect.dataset.manualSelect = 'false';

    delete toSurahSelect.dataset.autoAdvanced;

  }

  if (typeof filterToSurahOptions === 'function' && targetSurah) {

    filterToSurahOptions(targetSurah);

  }

  if (fromVerseInput) fromVerseInput.value = startAyah;

  if (toVerseInput) toVerseInput.value = ''; // يترك فارغاً ليدخله المعلم عند إنهاء الطالب قراءته

  // استعلام فوري ومباشر لنص الآية والتقسيم القرآني الدقيق (الجزء والحزب والربع والصفحة)

  try {

    const res = await fetch(`/api/quran/lookup?surah=${encodeURIComponent(targetSurah)}&ayah=${startAyah}`);

    if (res.ok) {

      const data = await res.json();

      if (data.found) {

        if (pageInput && data.page_number) pageInput.value = data.page_number;

        if (juzInput && data.juz_number) juzInput.value = data.juz_number;

        if (hizbInput && data.hizb_number) hizbInput.value = data.hizb_number;

        if (rubInput) rubInput.value = data.rub_in_hizb || data.rub_number || 1;

        const rubOverallInput = document.getElementById('sessRubOverallNumber');

        if (rubOverallInput && data.rub_overall) rubOverallInput.value = data.rub_overall;

        displayLiveAyah(data);

        updateQuranDivisionUI(data);

        const rubLabel = data.rub_in_hizb_label || `الربع ${data.rub_in_hizb || 1}`;

        startSessionTimer(appState.activeSessionStudentId || (last && last.student_id));

        showToast(`تم ضبط بداية التسميع من سورة ${targetSurah} آية ${startAyah} (ص ${data.page_number} - ${rubLabel} - الربع ${data.rub_overall} عاماً)`, 'success');

        return;

      }

    }

  } catch (err) {

    console.error('خطأ في استعلام بيانات المتابعة:', err);

  }

  onAyahInput();

  startSessionTimer(appState.activeSessionStudentId || (last && last.student_id));

  showToast(`تم ضبط بداية التسميع تلقائياً من ${targetSurah || ''} آية ${startAyah}`, 'success');

}

function hideLiveAyahViewer() {

  appState.currentAyahData = null;
  appState.sessionRecitationActive = false;

  const viewer = document.getElementById('liveAyahViewer');

  if (viewer) viewer.style.display = 'none';

  const divBox = document.getElementById('quranDivisionIndicatorBox');

  if (divBox) divBox.style.display = 'none';

}

async function stepAyah(delta) {

  const fromVerseInput = document.getElementById('sessFromVerse');
  const toVerseInput = document.getElementById('sessToVerse');
  const surahSelect = document.getElementById('sessSurah');
  const toSurahSelect = document.getElementById('sessToSurah');

  if (!fromVerseInput || !surahSelect) return;

  const fromSurah = surahSelect.value;
  if (!fromSurah) {
    if (typeof showToast === 'function') {
      showToast('يرجى اختيار سورة البداية أولاً', 'warning');
    }
    return;
  }

  const fromAyah = parseInt(fromVerseInput.value) || 1;
  if (!fromVerseInput.value) {
    fromVerseInput.value = fromAyah;
  }

  let curToSurah = (toSurahSelect && toSurahSelect.value && toSurahSelect.value.trim() !== '')
    ? toSurahSelect.value.trim()
    : fromSurah;

  let currentEndAyah = parseInt(toVerseInput ? toVerseInput.value : '');
  if (isNaN(currentEndAyah) || currentEndAyah <= 0) {
    currentEndAyah = fromAyah;
  }

  let nextAyah = currentEndAyah + delta;

  const surahsList = appState.surahsInfo || [];
  const curSurahIdx = surahsList.findIndex(s => s.name === curToSurah || s.name.includes(curToSurah));
  const curSurahInfo = curSurahIdx !== -1 ? surahsList[curSurahIdx] : null;
  const maxAyas = curSurahInfo ? (curSurahInfo.ayas_count || 286) : 286;

  // 1. التقدم للأمام
  if (delta > 0) {
    if ((!toVerseInput || !toVerseInput.value || parseInt(toVerseInput.value) <= 0) && currentEndAyah === fromAyah) {
      nextAyah = fromAyah + 1;
    }

    if (nextAyah > maxAyas) {
      if (curSurahIdx !== -1 && curSurahIdx + 1 < surahsList.length) {
        const nextSurah = surahsList[curSurahIdx + 1];
        if (toSurahSelect) {
          toSurahSelect.value = nextSurah.name;
          toSurahSelect.dataset.autoAdvanced = 'true';
        }
        curToSurah = nextSurah.name;
        nextAyah = 1;
        if (typeof showToast === 'function') {
          showToast(`الانتقال التلقائي إلى سورة ${nextSurah.name} (آية 1)`, 'info', 3000);
        }
      } else {
        if (typeof showToast === 'function') {
          showToast('تم الوصول إلى ختام المصحف الشريف (سورة الناس)', 'info');
        }
        return;
      }
    }
  }
  // 2. التراجع للخلف
  else if (delta < 0) {
    if (curToSurah === fromSurah) {
      if (currentEndAyah <= fromAyah) {
        if (typeof showToast === 'function') {
          showToast(`وصلت إلى بداية موضع التسميع (آية ${fromAyah})`, 'info', 2000);
        }
        const res = await fetch(`/api/quran/lookup?surah=${encodeURIComponent(fromSurah)}&ayah=${fromAyah}`);
        if (res.ok) {
          const data = await res.json();
          if (data.found) displayLiveAyah(data);
        }
        return;
      }
      nextAyah = Math.max(fromAyah, currentEndAyah + delta);
    } else {
      if (nextAyah < 1) {
        if (curSurahIdx > 0) {
          const prevSurah = surahsList[curSurahIdx - 1];
          if (toSurahSelect) {
            toSurahSelect.value = (prevSurah.name === fromSurah) ? '' : prevSurah.name;
          }
          curToSurah = prevSurah.name;
          nextAyah = prevSurah.ayas_count || 1;
        } else {
          nextAyah = 1;
        }
      }
    }
  }

  if (toVerseInput) {
    toVerseInput.value = nextAyah;
  }

  try {
    const res = await fetch(`/api/quran/lookup?surah=${encodeURIComponent(curToSurah)}&ayah=${nextAyah}`);
    if (res.ok) {
      const data = await res.json();
      if (data.found) {
        displayLiveAyah(data);
        const pageInput = document.getElementById('sessPageNumber');
        if (pageInput && data.page_number) {
          pageInput.value = data.page_number;
        }
        updateQuranDivisionUI(data);
      }
    }
  } catch (err) {
    console.error('خطأ في استعلام الآية التالية/السابقة:', err);
  }

  if (typeof markSessionFormChanged === 'function') {
    markSessionFormChanged();
  }
}

function insertAyahIntoNotes() {

  if (!appState.currentAyahData) return;

  const textarea = document.getElementById('tajweedErrorsArea');

  if (!textarea) return;

  const ayahSnippet = `الآية (${appState.currentAyahData.surah_name}: ${appState.currentAyahData.ayah_number}) «${appState.currentAyahData.ayah_text}»`;

  let currentVal = textarea.value.trim();

  if (currentVal.length === 0) {

    textarea.value = ayahSnippet;

  } else {

    textarea.value = currentVal + ' | ' + ayahSnippet;

  }

  showToast('تم إدراج نص الآية في صندوق الملاحظات', 'success');

}

function formatVerseDisplay(surah, fromVerse, toVerse, toSurah = null) {

  if (!surah) return '';

  const f = (fromVerse !== undefined && fromVerse !== null && fromVerse !== '') ? parseInt(fromVerse) : null;

  const t = (toVerse !== undefined && toVerse !== null && toVerse !== '') ? parseInt(toVerse) : null;

  if (toSurah && toSurah !== surah) {

    const fStr = f ? ` (آية ${f})` : '';

    const tStr = t ? ` (آية ${t})` : '';

    return `من سورة ${surah}${fStr} إلى سورة ${toSurah}${tStr}`;

  }

  if (f && t && f !== t) {

    return `سورة ${surah} (الآيات ${f} - ${t})`;

  }

  if (f) {

    return `سورة ${surah} (آية ${f})`;

  }

  if (t) {

    return `سورة ${surah} (آية ${t})`;

  }

  return `سورة ${surah}`;

}

/* =========================================================

   نظام معاينة الآيات والنافذة المنبثقة التفاعلية (Ayah Hover Popover)

   ========================================================= */

function escapeHtml(str) {

  if (str === null || str === undefined) return '';

  return String(str)

    .replace(/&/g, '&amp;')

    .replace(/</g, '&lt;')

    .replace(/>/g, '&gt;')

    .replace(/"/g, '&quot;')

    .replace(/'/g, '&#39;');

}

/**
 * دالة مخصصة لأحكام التجويد: تفك الالتفاف الطرفي للأسطر (كل 70-75 حرفاً داخل الجمل)
 * وتحافظ بدقة على الفواصل الصريحة المقصودة للفقرات والأبيات الشعرية، لتوزيع النص على كامل مساحة البطاقة
 */
function formatQuranicTajweedText(rawText) {
  if (rawText === null || rawText === undefined) return '';
  let s = String(rawText);
  s = s.replace(/&nbsp;/gi, ' ');
  // حماية الفواصل الصريحة المقصودة (وسوم br أو فقرات p/div)
  s = s.replace(/<\s*br\s*[\/]?>/gi, '__INTENTIONAL_BR__');
  s = s.replace(/<\/?(?:p|div)[^>]*>/gi, '__INTENTIONAL_BR__');
  // إزالة أي وسوم HTML متبقية
  s = s.replace(/<[^>]+>/g, '');
  // توحيد الأسطر
  s = s.replace(/\r\n|\r/g, '\n');
  // الفواصل المزدوجة المتتالية هي فواصل فقرات مقصودة
  s = s.replace(/\n\s*\n+/g, '__INTENTIONAL_BR__');
  // فواصل الأسطر المفردة هي التفافات طرفية عشوائية في منتصف الجمل تحول إلى مسافة واحدة
  s = s.replace(/\n/g, ' ');
  s = s.replace(/[ \t]+/g, ' ');
  const safe = escapeHtml(s.trim());
  return safe.replace(/(?:__INTENTIONAL_BR__\s*)+/g, '<br><br>').trim();
}

/**
 * دالة معمارية لمعالجة وتعقيم نصوص التفاسير وأحكام التجويد والإعراب
 * تحول وسوم <br> و فواصل الأسطر إلى أسطر حقيقية منسقة وتزيل أي شوائب بصرياً
 */
function formatQuranicRichText(rawText) {
  if (rawText === null || rawText === undefined) return '';
  let s = String(rawText);
  // استبدال المسافات الصلبة
  s = s.replace(/&nbsp;/gi, ' ');
  // استبدال وسوم فواصل الأسطر والفقرات برمز مؤقت
  s = s.replace(/<br\s*[\/]?>/gi, '__QURAN_BR__');
  s = s.replace(/<\/?(p|div)[^>]*>/gi, '__QURAN_BR__');
  // إزالة أي وسوم HTML أخرى متبقية
  s = s.replace(/<[^>]+>/g, '');
  // توحيد فواصل الأسطر
  s = s.replace(/\r\n|\r/g, '\n');
  // الأسطر المزدوجة تعتبر فقرات مقصودة
  s = s.replace(/\n\s*\n+/g, '__QURAN_P__');
  // تعقيم الرموز الخاصة
  const safe = escapeHtml(s);
  // تحويل الفواصل المؤقتة والأسطر الحقيقية إلى <br>
  return safe
    .replace(/__QURAN_BR__/g, '<br><br>')
    .replace(/__QURAN_P__/g, '<br><br>')
    .replace(/\n/g, '<br>')
    .replace(/(<br>\s*){3,}/g, '<br><br>');
}

function renderAyahHoverSnippet(ayahText, verseRef = '') {

  if (!ayahText) return '';

  const clean = String(ayahText).trim();

  const maxLen = 42;

  const isTruncated = clean.length > maxLen;

  const snippet = isTruncated ? (clean.substring(0, maxLen).trim() + '...') : clean;

  const escapedFull = escapeHtml(clean);

  const escapedRef = escapeHtml(verseRef || 'نص الآية الكريمة');

  return `

    <div class="ayah-hover-pill" 

         data-full-ayah="${escapedFull}" 

         data-verse-ref="${escapedRef}" 

         tabindex="0"

         role="button"

         title="ضع مؤشر الفأرة لعرض نص الآية كاملاً (أو انقر للتثبيت والنسخ)">

      <span class="ayah-pill-icon">📖</span>

      <span class="ayah-pill-text">﴿ ${snippet} ﴾</span>

      ${isTruncated ? '<span class="ayah-pill-hint">👁️ عرض كامل</span>' : ''}

    </div>

  `;

}

let currentAyahTrigger = null;

let ayahPopoverHideTimeout = null;

let isAyahPopoverPinned = false;

function initAyahPopoverSystem() {

  let popover = document.getElementById('ayahGlobalFloatingPopover');

  if (!popover) {

    popover = document.createElement('div');

    popover.id = 'ayahGlobalFloatingPopover';

    popover.className = 'ayah-floating-popover';

    popover.innerHTML = `

      <div class="ayah-popover-header">

        <div class="ayah-popover-title">

          <span class="ayah-popover-icon">📖</span>

          <span id="ayahPopoverRefTitle" class="ayah-popover-ref">نص الآية الكريمة</span>

        </div>

        <div class="ayah-popover-actions">

          <button type="button" class="ayah-popover-copy-btn" id="ayahPopoverCopyBtn" title="نسخ نص الآية">

            <span id="ayahPopoverCopyIcon">📋</span> <span id="ayahPopoverCopyText">نسخ</span>

          </button>

          <button type="button" class="ayah-popover-close-btn" id="ayahPopoverCloseBtn" title="إغلاق">✕</button>

        </div>

      </div>

      <div class="ayah-popover-body">

        <div id="ayahPopoverFullText" class="ayah-popover-quran-text"></div>

      </div>

      <div class="ayah-popover-footer">

        <span class="ayah-popover-hint">💡 ضع الماوس على الآية للمعاينة • انقر للتثبيت أو النسخ</span>

        <span id="ayahPopoverCharCount" class="ayah-popover-char-count"></span>

      </div>

    `;

    document.body.appendChild(popover);

    // البقاء مفتوحة عند انتقال مؤشر الفأرة داخل النافذة المنبثقة

    popover.addEventListener('mouseenter', () => {

      if (ayahPopoverHideTimeout) {

        clearTimeout(ayahPopoverHideTimeout);

        ayahPopoverHideTimeout = null;

      }

    });

    // جدولة الإغلاق عند خروج مؤشر الفأرة من النافذة المنبثقة

    popover.addEventListener('mouseleave', () => {

      scheduleHideAyahPopover();

    });

    // زر الإغلاق

    document.getElementById('ayahPopoverCloseBtn')?.addEventListener('click', (e) => {

      e.stopPropagation();

      hideAyahPopover(true);

    });

    // زر النسخ

    document.getElementById('ayahPopoverCopyBtn')?.addEventListener('click', async (e) => {

      e.stopPropagation();

      const textEl = document.getElementById('ayahPopoverFullText');

      if (textEl) {

        const textToCopy = textEl.innerText.replace(/^﴿\s*|\s*﴾$/g, '').trim();

        try {

          await navigator.clipboard.writeText(textToCopy);

          const copyText = document.getElementById('ayahPopoverCopyText');

          const copyIcon = document.getElementById('ayahPopoverCopyIcon');

          if (copyText) copyText.textContent = 'تم النسخ!';

          if (copyIcon) copyIcon.textContent = '✅';

          setTimeout(() => {

            if (copyText) copyText.textContent = 'نسخ';

            if (copyIcon) copyIcon.textContent = '📋';

          }, 1800);

          showToast('تم نسخ نص الآية الكريمة إلى الحافظة بنجاح', 'success');

        } catch (err) {

          console.warn('تعذر النسخ تلقائياً:', err);

        }

      }

    });

  }

  // تفويض حدث مرور الفأرة فوق أي عنصر يحتوي على الآية

  document.addEventListener('mouseover', (e) => {

    const trigger = e.target.closest('.ayah-hover-pill, [data-full-ayah]');

    if (trigger) {

      if (ayahPopoverHideTimeout) {

        clearTimeout(ayahPopoverHideTimeout);

        ayahPopoverHideTimeout = null;

      }

      if (currentAyahTrigger !== trigger) {

        currentAyahTrigger = trigger;

        showAyahPopover(trigger, false);

      }

    }

  });

  // تفويض حدث خروج الفأرة

  document.addEventListener('mouseout', (e) => {

    const trigger = e.target.closest('.ayah-hover-pill, [data-full-ayah]');

    if (trigger) {

      if (e.relatedTarget && trigger.contains(e.relatedTarget)) {

        return;

      }

      scheduleHideAyahPopover();

    }

  });

  // تفويض حدث النقر لتثبيت / إلغاء تثبيت النافذة

  document.addEventListener('click', (e) => {

    const trigger = e.target.closest('.ayah-hover-pill, [data-full-ayah]');

    if (trigger) {

      e.preventDefault();

      e.stopPropagation();

      if (ayahPopoverHideTimeout) {

        clearTimeout(ayahPopoverHideTimeout);

        ayahPopoverHideTimeout = null;

      }

      currentAyahTrigger = trigger;

      showAyahPopover(trigger, true); // تثبيت النافذة

      return;

    }

    const pop = document.getElementById('ayahGlobalFloatingPopover');

    if (pop && !pop.contains(e.target)) {

      hideAyahPopover(true);

    }

  });

  // دعم لوحة المفاتيح: مفتاح Escape للإغلاق، ومفتاح المسافة/الإدخال للفتح

  document.addEventListener('keydown', (e) => {

    if (e.key === 'Escape') {

      hideAyahPopover(true);

    } else if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.ayah-hover-pill')) {

      const trigger = e.target.closest('.ayah-hover-pill');

      e.preventDefault();

      currentAyahTrigger = trigger;

      showAyahPopover(trigger, true);

    }

  });

  // إغلاق النافذة غير المثبتة عند التمرير

  window.addEventListener('scroll', () => {

    const pop = document.getElementById('ayahGlobalFloatingPopover');

    if (pop && pop.classList.contains('visible') && !isAyahPopoverPinned) {

      hideAyahPopover(true);

    }

  }, { passive: true, capture: true });

}

function showAyahPopover(triggerEl, pin = false) {

  const popover = document.getElementById('ayahGlobalFloatingPopover');

  if (!popover || !triggerEl) return;

  const fullAyah = triggerEl.getAttribute('data-full-ayah');

  if (!fullAyah) return;

  const verseRef = triggerEl.getAttribute('data-verse-ref') || 'نص الآية الكريمة';

  

  const titleEl = document.getElementById('ayahPopoverRefTitle');

  if (titleEl) titleEl.textContent = verseRef;

  const textEl = document.getElementById('ayahPopoverFullText');

  if (textEl) textEl.textContent = `﴿ ${fullAyah} ﴾`;

  const charCountEl = document.getElementById('ayahPopoverCharCount');

  if (charCountEl) {

    charCountEl.textContent = `${fullAyah.length} حرفاً`;

  }

  if (pin) isAyahPopoverPinned = true;

  // إظهار العنصر لحساب أبعاده

  popover.style.display = 'block';

  popover.classList.remove('visible');

  const rect = triggerEl.getBoundingClientRect();

  const popWidth = Math.min(520, window.innerWidth - 32);

  popover.style.width = `${popWidth}px`;

  const popRect = popover.getBoundingClientRect();

  const popHeight = popRect.height;

  // الحساب الرأسي: الأفضلية للظهور أسفل العنصر

  let top = rect.bottom + 8;

  if (top + popHeight > window.innerHeight - 12) {

    if (rect.top - popHeight - 8 > 10) {

      top = rect.top - popHeight - 8;

    } else {

      top = Math.max(10, window.innerHeight - popHeight - 12);

    }

  }

  // الحساب الأفقي (مع مراعاة الاتجاه RTL):

  let left = rect.right - popWidth;

  if (left < 16) left = 16;

  if (left + popWidth > window.innerWidth - 16) {

    left = window.innerWidth - popWidth - 16;

  }

  popover.style.top = `${Math.round(top)}px`;

  popover.style.left = `${Math.round(left)}px`;

  requestAnimationFrame(() => {

    popover.classList.add('visible');

  });

}

function scheduleHideAyahPopover() {

  if (isAyahPopoverPinned) return;

  if (ayahPopoverHideTimeout) clearTimeout(ayahPopoverHideTimeout);

  ayahPopoverHideTimeout = setTimeout(() => {

    hideAyahPopover(false);

  }, 220);

}

function hideAyahPopover(force = false) {

  if (!force && isAyahPopoverPinned) return;

  if (ayahPopoverHideTimeout) {

    clearTimeout(ayahPopoverHideTimeout);

    ayahPopoverHideTimeout = null;

  }

  isAyahPopoverPinned = false;

  currentAyahTrigger = null;

  const popover = document.getElementById('ayahGlobalFloatingPopover');

  if (popover) {

    popover.classList.remove('visible');

    setTimeout(() => {

      if (!popover.classList.contains('visible')) {

        popover.style.display = 'none';

      }

    }, 180);

  }

}

function formatAbsentDays(days) {

  const d = parseInt(days, 10);

  if (isNaN(d) || d <= 0) return 'اليوم الأول';

  if (d === 1) return 'يوم واحد';

  if (d === 2) return 'يومان';

  if (d >= 3 && d <= 10) return `${d} أيام`;

  return `${d} يوماً`;

}

/* =========================================================

   مزامنة ارتفاع العمود الجانبي وقائمة آخر الجلسات مع استمارة الجلسة الرئيسية

   بحيث يمتدان ويقصران معاً ويبقيان على نفس المستوى بدقة تامة

   ========================================================= */

function syncSidebarHeight() {

  if (window.innerWidth <= 1024) {

    const sidebar = document.querySelector('.session-sidebar-col');

    if (sidebar) sidebar.style.height = '';

    return;

  }

  const formCard = document.querySelector('.card-session-form');

  const sidebar = document.querySelector('.session-sidebar-col');

  if (!formCard || !sidebar) return;

  const formHeight = formCard.offsetHeight;

  if (formHeight > 50) {

    sidebar.style.height = `${formHeight}px`;

  }

}

let sessionSidebarObserver = null;

function initSidebarHeightSync() {

  const formCard = document.querySelector('.card-session-form');

  if (formCard && window.ResizeObserver) {

    if (sessionSidebarObserver) {

      sessionSidebarObserver.disconnect();

    }

    sessionSidebarObserver = new ResizeObserver(() => {

      syncSidebarHeight();

    });

    sessionSidebarObserver.observe(formCard);

  }

  window.addEventListener('resize', syncSidebarHeight);

  syncSidebarHeight();

}

/* =========================================================

   منظومة عرض وفلترة آخر الجلسات المسجلة في المقرأة

   ========================================================= */

window.recentSessionsCache = [];

window.currentRecentFilter = 'all'; // الخيار الافتراضي هو: الكل

function setRecentSessionsFilter(filterType) {

  window.currentRecentFilter = filterType || 'all';

  updateRecentFilterPillsUI();

  renderRecentSessionsList();

}

// ========================================================

// محرك صياغة التذكير والتأنيث اللغوي الآمن (Zero-Crash Gender Helper)

// ========================================================

function isFemaleGender(genderStr, nameStr) {

  try {

    if (genderStr) {

      const g = String(genderStr).trim().toLowerCase();

      if (g === 'انثى' || g === 'أنثى' || g === 'female' || g === 'f' || g === 'بنت' || g === 'طالبة') {

        return true;

      }

      if (g === 'ذكر' || g === 'male' || g === 'm' || g === 'ولد' || g === 'طالب') {

        return false;

      }

    }

    if (nameStr) {

      const n = String(nameStr).trim();

      if (n.startsWith('أم ') || n.startsWith('ام ') || n.startsWith('أم-') || n.startsWith('ام-') || n.startsWith('أُم ')) {

        return true;

      }

    }

  } catch (e) {

    console.warn('isFemaleGender fallback:', e);

  }

  return false;

}

function updateRecentFilterPillsUI() {

  const container = document.getElementById('recentSessionsFilterBar');

  if (!container) return;

  const pills = container.querySelectorAll('.recent-filter-pill');

  pills.forEach(pill => {

    if (pill.getAttribute('data-filter') === window.currentRecentFilter) {

      pill.classList.add('active');

    } else {

      pill.classList.remove('active');

    }

  });

}

function getActiveSheikhIdForSessions() {
  const sessSelect = document.getElementById('sessSheikhSelect');
  if (sessSelect && sessSelect.options.length > 0) {
    return sessSelect.value ? parseInt(sessSelect.value) : null;
  }
  const headerSelect = document.getElementById('headerSheikhSelect');
  if (headerSelect && headerSelect.options.length > 0) {
    return headerSelect.value ? parseInt(headerSelect.value) : null;
  }
  if (typeof appState !== 'undefined' && appState.activeSheikhId) {
    return parseInt(appState.activeSheikhId);
  }
  return null;
}

function sessionMatchesActiveSheikh(s, sheikhId) {
  if (!sheikhId) return true;
  if (s.sheikh_id && parseInt(s.sheikh_id) === sheikhId) return true;
  if (typeof appState !== 'undefined' && appState.students) {
    const st = appState.students.find(x => x.id === s.student_id);
    if (st && parseInt(st.assigned_sheikh_id) === sheikhId) return true;
  }
  return false;
}

function updateRecentSessionsFilterCounts() {
  const elAll = document.getElementById('countRecentAll');
  const elPres = document.getElementById('countRecentPresent');
  const elExc = document.getElementById('countRecentExcused');
  const elAbs = document.getElementById('countRecentAbsent');

  const activeShId = getActiveSheikhIdForSessions();
  // إذا لم يتم تحديد المقرئ: تصفير كافة العدادات تماماً
  if (!activeShId) {
    if (elAll) elAll.textContent = '0';
    if (elPres) elPres.textContent = '0';
    if (elExc) elExc.textContent = '0';
    if (elAbs) elAbs.textContent = '0';
    return;
  }

  const allSessions = window.recentSessionsCache || [];
  const sessions = allSessions.filter(s => sessionMatchesActiveSheikh(s, activeShId));

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  let presentCount = 0;
  let excusedCount = 0;
  let absentCount = 0;
  let todaySessionsCount = 0;

  sessions.forEach(s => {
    const isToday = (s.session_date === today);
    const isPresent = s.attendance_status === 'present';
    const isExcused = !isPresent && s.absence_reason && !s.absence_reason.includes('بدون عذر');

    if (isToday) {
      todaySessionsCount++;
      if (isPresent) {
        presentCount++;
      } else if (isExcused) {
        excusedCount++;
      } else {
        absentCount++;
      }
    }
  });

  const totalCount = todaySessionsCount > 0 ? todaySessionsCount : sessions.length;
  if (elAll) elAll.textContent = totalCount;
  if (elPres) elPres.textContent = presentCount;
  if (elExc) elExc.textContent = excusedCount;
  if (elAbs) elAbs.textContent = absentCount;
}

function renderRecentSessionsList() {
  const container = document.getElementById('recentSessionsFeed');
  if (!container) return;

  const activeShId = getActiveSheikhIdForSessions();

  // عندما يكون المقرئ غير مفعل: عدم إظهار أي طالب لأن الطالب يجب أن يكون مرتبطاً بشيخه
  if (!activeShId) {
    container.innerHTML = `
      <div class="empty-state-card text-center" style="padding: 2.5rem 1.25rem; color: #64748b; font-size: 0.9rem; line-height: 1.7; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 10px; margin: 0.5rem 0;">
        <div style="font-size: 2.2rem; margin-bottom: 0.5rem;">👳‍♂️</div>
        <div style="font-weight: 700; color: #1e293b; margin-bottom: 0.35rem; font-size: 0.98rem;">يرجى اختيار المقرئ أولاً</div>
        <div style="font-size: 0.83rem; color: #64748b;">لعرض ومتابعة آخر الجلسات المسجلة الخاصة بطلابه</div>
      </div>`;
    if (typeof syncSidebarHeight === 'function') syncSidebarHeight();
    return;
  }

  const allSessions = window.recentSessionsCache || [];
  const sessions = allSessions.filter(s => sessionMatchesActiveSheikh(s, activeShId));

  if (sessions.length === 0) {
    const emptyMsg = 'لا توجد جلسات مسجلة لهذا المقرئ حالياً.';
    container.innerHTML = `<div class="text-center" style="padding: 1.5rem; color: #64748b; font-size: 0.85rem; line-height: 1.6;">${emptyMsg}</div>`;
    if (typeof syncSidebarHeight === 'function') syncSidebarHeight();
    return;
  }

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const yDate = new Date(now);
  yDate.setDate(yDate.getDate() - 1);
  const yesterday = `${yDate.getFullYear()}-${String(yDate.getMonth() + 1).padStart(2, '0')}-${String(yDate.getDate()).padStart(2, '0')}`;
  const hasTodaySessions = sessions.some(s => s.session_date === today);

  const filtered = sessions.filter(s => {
    const isToday = (s.session_date === today);
    const isPresent = s.attendance_status === 'present';
    const isExcused = !isPresent && s.absence_reason && !s.absence_reason.includes('بدون عذر');

    if (window.currentRecentFilter === 'present') return isToday && isPresent;
    if (window.currentRecentFilter === 'excused') return isToday && isExcused;
    if (window.currentRecentFilter === 'absent') return isToday && (!isPresent && !isExcused);

    if (window.showAllRecentDates) return true;
    return hasTodaySessions ? isToday : true;
  });

  // ترتيب العرض الطبقي المعتمد: أولاً الذين قرأوا (0) ثم أصحاب الأعذار (1) ثم الغياب (2)

  filtered.sort((a, b) => {

    const dateDiff = (b.session_date || '').localeCompare(a.session_date || '');

    if (dateDiff !== 0) return dateDiff;

    const getStatusWeight = (s) => {

      const isPresent = s.attendance_status === 'present';

      if (isPresent) return 0;

      const isExcused = s.absence_reason && !s.absence_reason.includes('بدون عذر');

      if (isExcused) return 1;

      return 2;

    };

    const weightDiff = getStatusWeight(a) - getStatusWeight(b);

    if (weightDiff !== 0) return weightDiff;

    return (b.id || 0) - (a.id || 0);

  });

  if (filtered.length === 0) {

    let emptyMsg = 'لا توجد جلسات مطابقة لمعايير التصفية.';

    if (window.currentRecentFilter === 'present') {

      emptyMsg = `لا توجد جلسات حضور مسجلة لتاريخ اليوم (${today}). يمكنك استعراض كافة الجلسات بالنقر على خيار (الكل).`;

    } else if (window.currentRecentFilter === 'excused') {

      emptyMsg = `لا يوجد طلاب أصحاب أعذار مسجلين لتاريخ اليوم (${today}). يمكنك استعراض كافة الجلسات بالنقر على خيار (الكل).`;

    } else if (window.currentRecentFilter === 'absent') {

      emptyMsg = `لا توجد حالات غياب بدون عذر مسجلة لتاريخ اليوم (${today}). يمكنك استعراض كافة الجلسات بالنقر على خيار (الكل).`;

    }

    container.innerHTML = `<div class="text-center" style="padding: 1.5rem; color: #64748b; font-size: 0.85rem; line-height: 1.6;">${emptyMsg}</div>`;

    if (typeof syncSidebarHeight === 'function') syncSidebarHeight();

    return;

  }

    const fallbackNotice = (!hasTodaySessions && filtered.length > 0 && (!window.currentRecentFilter || window.currentRecentFilter === 'all'))
      ? `<div class="recent-sessions-notice" style="padding: 0.45rem 0.75rem; margin-bottom: 0.65rem; background: #f0fdf4; border: 1px dashed #86efac; border-radius: 8px; font-size: 0.78rem; color: #166534; display: flex; align-items: center; justify-content: center; gap: 0.35rem;"><span>📅</span><span>لم تُسجَّل جلسات لتاريخ اليوم بعد • استعراض تلاوات البارحة</span></div>`
      : '';

    const formatCompactSessionDuration = (session) => {
      const pad = n => String(n).padStart(2, '0');
      let totalSec = 0;
      const rawTotal = Number(session && session.total_seconds);
      if (Number.isFinite(rawTotal) && rawTotal > 0) {
        totalSec = Math.round(rawTotal);
      } else if (session && typeof session.duration_display === 'string' && session.duration_display.trim()) {
        const disp = session.duration_display.trim();
        if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(disp)) return disp;
        const hMatch = disp.match(/(\d+)\s*س/);
        const mMatch = disp.match(/(\d+)\s*د/);
        const sMatch = disp.match(/(\d+)\s*ث/);
        if (hMatch || mMatch || sMatch) {
          totalSec = (hMatch ? parseInt(hMatch[1], 10) * 3600 : 0)
            + (mMatch ? parseInt(mMatch[1], 10) * 60 : 0)
            + (sMatch ? parseInt(sMatch[1], 10) : 0);
        }
      } else if (session && Number.isFinite(Number(session.duration_minutes)) && Number(session.duration_minutes) > 0) {
        totalSec = Math.round(Number(session.duration_minutes) * 60);
      }
      if (totalSec > 0) {
        const h = Math.floor(totalSec / 3600);
        const m = Math.floor((totalSec % 3600) / 60);
        const sec = totalSec % 60;
        return h > 0 ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
      }
      return (session && session.duration_display) ? escapeHtml(session.duration_display) : '--';
    };

    container.innerHTML = fallbackNotice + filtered.map(s => {

    const isPresent = s.attendance_status === 'present';

    const isExcused = !isPresent && s.absence_reason && !s.absence_reason.includes('بدون عذر');

    const studentObj = (typeof appState !== 'undefined' && appState.students) ? appState.students.find(st => st.id === s.student_id) : null;

    const isFemale = GenderGrammar.isFemaleStudent(s) || GenderGrammar.isFemaleStudent(studentObj);

    const isFemaleStudent = isFemaleGender(s.student_gender, s.student_name);

    const isFemaleSheikh = isFemaleGender(s.sheikh_gender, s.sheikh_name);

    let recitationBadge = '';
    if (isPresent) {
      if (s.session_date === today) {
        recitationBadge = '<span class="recent-session-last-read">📖 تلاوة اليوم</span>';
      } else if (s.session_date === yesterday) {
        recitationBadge = '<span class="recent-session-last-read" style="background: #f0f9ff; color: #0369a1; border-color: #bae6fd;">📖 تلاوة البارحة</span>';
      } else {
        recitationBadge = '<span class="recent-session-last-read" style="background: #f8fafc; color: #475569; border-color: #cbd5e1;">📖 تلاوة سابقة</span>';
      }
    } else {
      const lastReadText = s.last_recitation_date 
        ? `📖 آخر تلاوة: <span dir="ltr" style="display:inline-block; font-family:inherit; font-weight:600; unicode-bidi:isolate;">${s.last_recitation_date}</span>` 
        : (isFemaleStudent ? '📖 لم تقرأ بعد' : (isFemale ? '📖 لم تقرأ بعد' : '📖 لم يقرأ بعد'));
      recitationBadge = `<span class="recent-session-last-read" style="background: #fffbeb; color: #b45309; border-color: #fde68a;">${lastReadText}</span>`;
    }

    return `

      <div class="recent-session-card">

        <div class="recent-session-top">

          <span class="recent-session-student">${s.student_name}</span>

          <div style="display: flex; align-items: center; gap: 0.55rem;">

            <button class="btn btn-outline btn-sm btn-edit-session-card" onclick="openEditSessionModal(${s.id})" title="تعديل بيانات الجلسة">✏️ تعديل</button>

            <div class="recent-session-date-group">

              <span class="recent-session-current-date" dir="ltr">${s.session_date}</span>

              ${recitationBadge}

            </div>

          </div>

        </div>

        <div style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap;">

          ${isPresent
            ? (s.grade ? `<span class="badge badge-grade">${s.grade}</span>` : '')
            : (isExcused
                ? `<span class="badge badge-excused">🤝 ${isFemaleStudent ? 'مُعتَذِرة' : 'مُعتَذِر'} (${s.absence_reason || 'عذر مسبق'})</span>`
                : `<span class="badge badge-absent">✕ ${isFemaleStudent ? 'غائبة بدون عذر' : 'غائب بدون عذر'}</span>`
              )
          }

          ${isPresent && s.reading_mode ? `<span class="badge badge-reading-mode">${s.reading_mode.includes('غيب') ? '🧠 غيباً' : '📖 نظراً'}</span>` : ''}

          ${isPresent && s.passage_status ? `

            <span class="badge badge-passage-status ${s.passage_status}">

              ${s.passage_status === 'passed' ? '🟢 أُجيز الموضع' : s.passage_status === 'corrected' ? '🟡 صُحح وأُقرّ' : '🔴 يحتاج إعادة عرض'}

            </span>

          ` : ''}

        </div>

        ${(isPresent && (s.rawi || s.qari)) ? `
          <div class="session-rawi-strip" title="الرواية والقراءة: ${escapeHtml(s.rawi || '')}${s.qari ? ' عن ' + escapeHtml(s.qari) : ''}">
            <span class="rawi-strip-icon" aria-hidden="true">📖</span>
            <strong class="rawi-strip-text">${escapeHtml(s.rawi || '')}${s.qari ? ' عن ' + escapeHtml(s.qari) : ''}</strong>
          </div>
        ` : ''}

        <div style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap; margin-top: 0.35rem;">

          ${s.surah ? `<span class="recent-session-surah-title">${formatVerseDisplay(s.surah, s.from_verse, s.to_verse, s.to_surah)}</span>` : ''}

          ${s.page_number ? `<span class="badge badge-neutral badge-page">ص ${s.page_number}</span>` : ''}

          ${s.juz_number ? `<span class="badge badge-neutral badge-juz">جـ ${s.juz_number}</span>` : ''}

          ${s.hizb_number ? `<span class="badge badge-neutral badge-hizb">حـ ${s.hizb_number}</span>` : ''}

          ${s.rub_in_hizb || s.rub_number ? `<span class="badge badge-neutral badge-rub">ربع ${s.rub_in_hizb || s.rub_number}${s.rub_overall ? ` (الربع ${s.rub_overall} عام)` : ''}</span>` : ''}

          ${s.sheikh_name ? `<span class="badge badge-sheikh">🎙️ ${s.sheikh_title ? s.sheikh_title + ' ' : (isFemaleSheikh ? 'الشيخة ' : '')}${s.sheikh_name}</span>` : ''}

        </div>

        ${s.ayah_text ? `<div style="margin-top: 0.35rem;">${renderAyahHoverSnippet(s.ayah_text, formatVerseDisplay(s.surah, s.from_verse, s.to_verse, s.to_surah))}</div>` : ''}

        ${s.revisit_notes ? `<div class="recent-session-revisit-box">⚠️ <strong>موضع الإعادة والتثبيت المطلوب:</strong> ${s.revisit_notes}</div>` : ''}

        ${s.tajweed_errors_text ? `<div class="recent-session-errors">🎯 <strong>الأخطاء والملاحظات:</strong> ${s.tajweed_errors_text}</div>` : ''}

        ${(isPresent && (s.start_time || s.duration_display)) ? `
          <div class="session-timing-strip" title="البداية: ${escapeHtml(s.start_time || '--')} | النهاية: ${escapeHtml(s.end_time || '--')} | المدة: ${escapeHtml(s.duration_display || (s.duration_minutes ? s.duration_minutes + ' د' : '--'))}">
            <span class="timing-strip-range">
              <span class="timing-icon" aria-hidden="true">🕒</span>
              <span class="timing-time-val">${escapeHtml(s.start_time || '--')}</span>
              <span class="timing-arrow" aria-hidden="true">←</span>
              <span class="timing-time-val">${escapeHtml(s.end_time || '--')}</span>
            </span>
            <span class="timing-dur-pill">
              <span class="timing-icon" aria-hidden="true">⏱️</span>
              <strong class="timing-dur-val" dir="ltr">${formatCompactSessionDuration(s)}</strong>
            </span>
          </div>
        ` : ''}

        ${!isPresent ? `

          <div class="recent-session-absence-footer ${isExcused ? 'excused-footer' : 'unexcused-footer'}">

            <div class="absence-footer-days">

              <span class="absence-footer-icon">${isExcused ? '🤝' : '⏳'}</span>

              <span class="absence-footer-label">${isExcused ? (isFemaleStudent ? 'مُعتَذِرة بعذر مسبق:' : 'مُعتَذِر بعذر مسبق:') : (isFemaleStudent ? 'عدد الأيام التي غابتها هذه الطالبة:' : 'عدد الأيام التي غابها هذا الطالب:')}</span>

              <span class="absence-footer-value ${isExcused ? 'excused-reason' : ''}">${isExcused ? s.absence_reason : formatAbsentDays(s.days_absent)}</span>

            </div>

            <div class="absence-footer-context">

              ${isExcused

                ? `⏳ عدد أيام الغياب/الانقطاع: <strong>${formatAbsentDays(s.days_absent)}</strong> ${s.last_recitation_date ? `(آخر تلاوة: <span dir="ltr" style="display:inline-block; unicode-bidi:isolate;">${s.last_recitation_date}</span>)` : ''}`

                : (s.last_recitation_date ? `(آخر تلاوة: <span dir="ltr" style="display:inline-block; unicode-bidi:isolate;">${s.last_recitation_date}</span>)` : (isFemaleStudent ? `(طالبة جديدة لم تقرأ بعد)` : (isFemale ? `(طالبة جديدة لم تقرأ بعد)` : `(طالب جديد لم يقرأ بعد)`)))

              }

            </div>

          </div>

        ` : ''}

      </div>

    `;

  }).join('');

  if (hasTodaySessions && sessions.length > filtered.length) {

    if (window.showAllRecentDates) {

      container.innerHTML += `

        <div class="text-center mt-2 mb-2">

          <button type="button" class="btn btn-sm btn-outline" style="font-size: 0.78rem; padding: 0.28rem 0.65rem; border-radius: 6px; border: 1.5px solid #0d9488; background: #f0fdfa; color: #0f766e; font-weight: 600;" onclick="window.showAllRecentDates=false; renderRecentSessionsList();">

            📅 العودة لعرض جلسات اليوم الحالي فقط

          </button>

        </div>

      `;

    } else {

      container.innerHTML += `

        <div class="text-center mt-2 mb-2">

          <button type="button" class="btn btn-sm btn-outline" style="font-size: 0.78rem; padding: 0.28rem 0.65rem; border-radius: 6px; border: 1.5px solid #cbd5e1; background: #ffffff; color: #475569; font-weight: 600;" onclick="window.showAllRecentDates=true; renderRecentSessionsList();">

            📜 استعراض الجلسات السابقة (الأيام الماضية)

          </button>

        </div>

      `;

    }

  }

  if (typeof syncSidebarHeight === 'function') {

    syncSidebarHeight();

  }

}

async function loadRecentSessions(forceSheikhId = null) {
  try {
    const activeSheikhId = (forceSheikhId !== null && forceSheikhId !== undefined && forceSheikhId !== '')
      ? parseInt(forceSheikhId)
      : (typeof getActiveSheikhIdForSessions === 'function' ? getActiveSheikhIdForSessions() : null);

    if (!activeSheikhId) {
      window.recentSessionsCache = [];
      updateRecentSessionsFilterCounts();
      updateRecentFilterPillsUI();
      renderRecentSessionsList();
      return;
    }

    const url = `/api/sessions?limit=50&feed=recent&sheikh_id=${encodeURIComponent(activeSheikhId)}`;
    const res = await fetch(url);
    if (res.ok) {
      const sessions = await res.json();
      window.recentSessionsCache = sessions;
      updateRecentSessionsFilterCounts();
      updateRecentFilterPillsUI();
      renderRecentSessionsList();
    }
  } catch (err) {
    console.error('خطأ في تحميل الجلسات الأخيرة:', err);
  }
}

/* =========================================================

   6. لوحة ملف الطالب الشاملة (Screen C: Profile Dashboard)

   ========================================================= */

async function loadStudentProfile(studentId) {

  if (!studentId) return;

  appState.currentProfileStudentId = studentId;

  if (appState.activeAcademicTab !== 'dossier') {

    switchAcademicTab('dossier');

  }

  const area = document.getElementById('profileContentArea');

  area.innerHTML = '<div class="loading-state">جاري تحميل الملف الشامل للطالب...</div>';

  try {

    const res = await fetch(`/api/students/${studentId}/profile`);

    if (res.ok) {

      const data = await res.json();

      const profSelect = document.getElementById('profileStudentSelect');

      if (profSelect && data.student && data.student.is_deleted) {

        let exists = Array.from(profSelect.options).some(o => o.value == data.student.id);

        if (!exists) {

          const opt = document.createElement('option');

          opt.value = data.student.id;

          opt.textContent = `[محذوف] ${data.student.name}`;

          profSelect.appendChild(opt);

        }

        profSelect.value = data.student.id;

      }

      renderStudentProfile(data);

    } else {

      area.innerHTML = '<div class="empty-state card"><p>تعذر العثور على ملف الطالب.</p></div>';

    }

  } catch (err) {

    area.innerHTML = '<div class="empty-state card"><p>حدث خطأ في الاتصال بالخادم.</p></div>';

  }

}

/* =========================================================

   إدارة وتخصيص أعمدة سجل جلسات الإقراء في ملف الطالب الشامل

   (لتخفيف العرض ومنع تمدد الجدول والمستطيل وفق متطلبات المحاذاة)

   ========================================================= */

const PROFILE_SESSIONS_COLUMNS_CONFIG = {

  date: { label: 'التاريخ', defaultVisible: true },

  sheikh: { label: 'الشيخ المقرئ', defaultVisible: true },

  mode: { label: 'طريقة القراءة', defaultVisible: false },

  rawi: { label: 'الرواية والمسار', defaultVisible: true },

  passage: { label: 'المقطع المتلو', defaultVisible: true },

  status: { label: 'حالة الإتقان والاجتياز', defaultVisible: true },

  grade: { label: 'التقدير', defaultVisible: false },

  errors: { label: 'الأخطاء والملاحظات', defaultVisible: false },

  actions: { label: 'الإجراءات', defaultVisible: true }

};

const STORAGE_KEY_PROFILE_SESSIONS_COLS = 'tibyan_profile_sessions_cols';

function getProfileSessionsVisibleColumns() {

  try {

    const saved = localStorage.getItem(STORAGE_KEY_PROFILE_SESSIONS_COLS);

    if (saved) {

      const parsed = JSON.parse(saved);

      if (parsed && typeof parsed === 'object') {

        return parsed;

      }

    }

  } catch (e) {

    console.error('Error reading saved profile session columns:', e);

  }

  const defaults = {};

  for (const [key, cfg] of Object.entries(PROFILE_SESSIONS_COLUMNS_CONFIG)) {

    defaults[key] = cfg.defaultVisible;

  }

  return defaults;

}

function saveProfileSessionsVisibleColumns(colsObj) {

  try {

    localStorage.setItem(STORAGE_KEY_PROFILE_SESSIONS_COLS, JSON.stringify(colsObj));

  } catch (e) {

    console.error('Error saving profile session columns:', e);

  }

}

function applyProfileSessionsColumnsVisibility() {

  const visibleMap = getProfileSessionsVisibleColumns();

  const allKeys = Object.keys(PROFILE_SESSIONS_COLUMNS_CONFIG);

  const hiddenSelectors = [];

  let visibleCount = 0;

  allKeys.forEach(colKey => {

    const isVisible = visibleMap[colKey] !== false;

    const chk = document.getElementById(`col_prof_chk_${colKey}`);

    if (chk) {

      chk.checked = isVisible;

    }

    if (isVisible) {

      visibleCount++;

    } else {

      hiddenSelectors.push(`#profileSessionsDataTable [data-prof-col="${colKey}"]`);

    }

  });

  let styleEl = document.getElementById('profileSessionsColsVisibilityStyle');

  if (!styleEl) {

    styleEl = document.createElement('style');

    styleEl.id = 'profileSessionsColsVisibilityStyle';

    document.head.appendChild(styleEl);

  }

  if (hiddenSelectors.length > 0) {

    styleEl.textContent = `${hiddenSelectors.join(',\n')} { display: none !important; }`;

  } else {

    styleEl.textContent = '';

  }

  const counterEl = document.getElementById('profileSessionsVisibleColsCounter');

  if (counterEl) {

    counterEl.textContent = `(${visibleCount} من ${allKeys.length} معروض)`;

  }

}

function onProfileSessionsColumnToggle(colKey) {

  const chk = document.getElementById(`col_prof_chk_${colKey}`);

  if (!chk) return;

  const visibleMap = getProfileSessionsVisibleColumns();

  visibleMap[colKey] = chk.checked;

  saveProfileSessionsVisibleColumns(visibleMap);

  applyProfileSessionsColumnsVisibility();

}

function toggleAllProfileSessionsColumns(showAll) {

  const visibleMap = {};

  for (const key of Object.keys(PROFILE_SESSIONS_COLUMNS_CONFIG)) {

    visibleMap[key] = !!showAll;

  }

  saveProfileSessionsVisibleColumns(visibleMap);

  applyProfileSessionsColumnsVisibility();

}

function resetProfileSessionsColumnsToDefault() {

  const defaults = {};

  for (const [key, cfg] of Object.entries(PROFILE_SESSIONS_COLUMNS_CONFIG)) {

    defaults[key] = cfg.defaultVisible;

  }

  saveProfileSessionsVisibleColumns(defaults);

  applyProfileSessionsColumnsVisibility();

  if (typeof showToast === 'function') {

    showToast('تمت استعادة الوضع الموصى به والمتوازن لأعمدة سجل الجلسات', 'info');

  }

}

window.PROFILE_SESSIONS_COLUMNS_CONFIG = PROFILE_SESSIONS_COLUMNS_CONFIG;

window.getProfileSessionsVisibleColumns = getProfileSessionsVisibleColumns;

window.saveProfileSessionsVisibleColumns = saveProfileSessionsVisibleColumns;

window.applyProfileSessionsColumnsVisibility = applyProfileSessionsColumnsVisibility;

window.onProfileSessionsColumnToggle = onProfileSessionsColumnToggle;

window.toggleAllProfileSessionsColumns = toggleAllProfileSessionsColumns;

window.resetProfileSessionsColumnsToDefault = resetProfileSessionsColumnsToDefault;

function renderStudentProfile(data) {

  const { student, stats, ijazahs, recent_sessions, frequent_errors } = data;

  const isFemale = GenderGrammar.isFemaleStudent(student);

  const revisit_passages = data.revisit_passages || [];

  const reading_paths = data.reading_paths || [];

  const savedProfCols = getProfileSessionsVisibleColumns();

  const area = document.getElementById('profileContentArea');

  // فحص ما إذا كان الطالب في قسم المحذوفات

  const isDeleted = student.is_deleted === 1;

  const safeName = (student.name || '').replace(/'/g, "\\'");

  // حساب العمر من تاريخ الميلاد إن وجد

  let ageStr = '-';

  if (student.dob) {

    const birthYear = new Date(student.dob).getFullYear();

    const currYear = new Date().getFullYear();

    ageStr = `${currYear - birthYear} سنة`;

  }

  // حساب نسبة أعلى خطأ للتدرج اللوني في شريط التقدم

    const maxFreq = frequent_errors.length > 0 ? Math.max(...frequent_errors.map(e => e.frequency)) : 1;

  const deletedAlertHtml = isDeleted ? `

    <div class="deleted-student-alert">

      <div class="deleted-student-alert-content">

        <div class="deleted-student-alert-icon">⚠️</div>

        <div>

          <div class="deleted-student-alert-title">${isFemale ? "هذه الطالبة موجودة حالياً في قسم المحذوفات" : "هذا الطالب موجود حالياً في قسم المحذوفات"}</div>

          <div class="deleted-student-alert-desc">تاريخ الحذف: ${student.deleted_at || 'مؤخراً'}. ${isFemale ? "هذه الطالبة محجوبة ولا تظهر في اختيار الطالبات للجلسات اليومية النشطة." : "هذا الطالب محجوب ولا يظهر في اختيار الطلاب للجلسات اليومية النشطة."}</div>

        </div>

      </div>

      <div class="deleted-student-alert-actions">

        <button class="btn btn-restore btn-sm" onclick="restoreStudentDirect(${student.id}, '${safeName}')">

          ♻️ ${isFemale ? "استعادة الطالبة للنشطات" : "استعادة الطالب للنشطين"}

        </button>

        <button class="btn btn-permanent-delete btn-sm" onclick="permanentDeleteStudentDirect(${student.id}, '${safeName}')">

          ⛔ حذف نهائي بلا عودة

        </button>

      </div>

    </div>

  ` : '';

  // كرت المواضع التي تحتاج إعادة عرض وتثبيت

  const revisitHtml = revisit_passages.length > 0 ? `

    <div class="card revisit-passages-card" style="margin-bottom: 1.5rem; border: 2px solid #f87171; background: #fffaf0;">

      <div class="card-header" style="background: #fee2e2; border-bottom: 1px solid #fca5a5; padding: 0.85rem 1.25rem;">

        <h3 style="color: #991b1b; display: flex; align-items: center; gap: 0.5rem; margin: 0; font-size: 1.05rem;">

          <span>⚠️</span> المواضع والأوجه التي تحتاج إلى إعادة العرض على الشيخ والتثبيت (${revisit_passages.length})

        </h3>

      </div>

      <div style="padding: 1rem 1.25rem;">

        <p style="font-size: 0.86rem; color: #7f1d1d; margin-bottom: 0.75rem;">

          هذه المواضع استمع إليها ${student.assigned_sheikh_gender === 'أنثى' ? 'الشيخة المقرئة' : 'الشيخ المقرئ'} وقرر${student.assigned_sheikh_gender === 'أنثى' ? 'ت' : ''} إعادة عرضها للتأكد من ضبط القراءة وصحة الأداء والتمكن من الرواية:

        </p>

        <div class="table-container">

          <table class="data-table" style="font-size: 0.88rem;">

            <thead>

              <tr style="background: #fef2f2;">

                <th>التاريخ</th>

                <th>الموضع القرائي</th>

                <th>الصفحة / الجزء</th>

                <th>الرواية والطريق</th>

                <th>الشيخ المستمع</th>

                <th>ملاحظات الشيخ للإعادة والضبط</th>

                <th>الإجراء</th>

              </tr>

            </thead>

            <tbody>

              ${revisit_passages.map(p => `

                <tr>

                  <td><strong>${p.session_date}</strong></td>

                  <td style="font-weight: 700; color: #065f46;">${formatVerseDisplay(p.surah, p.from_verse, p.to_verse, p.to_surah)}</td>

                  <td>${p.page_number ? `ص ${p.page_number}` : ''}${p.juz_number ? ` (جـ ${p.juz_number})` : ''}</td>

                  <td><span class="badge" style="background: #eef2ff; color: #3730a3;">${p.rawi || 'حفص'}${p.qari ? ' عن ' + p.qari : ''}${p.tareeq ? ' (' + p.tareeq + ')' : ''}</span></td>

                  <td>${p.sheikh_name ? `${p.sheikh_title ? p.sheikh_title + ' ' : ''}${p.sheikh_name}` : '-'}</td>

                  <td style="color: #b91c1c; font-weight: 600; max-width: 280px;">${p.revisit_notes || p.tajweed_errors_text || 'إعادة ضبط الموضع كاملاً'}</td>

                  <td>

                    <button class="btn btn-outline btn-sm" onclick="openEditSessionModal(${p.id})" style="border-color: #ef4444; color: #b91c1c; padding: 0.2rem 0.5rem; font-size: 0.78rem;">

                      🔄 متابعة وتعديل

                    </button>

                  </td>

                </tr>

              `).join('')}

            </tbody>

          </table>

        </div>

      </div>

    </div>

  ` : '';

  area.innerHTML = `

    ${deletedAlertHtml}

    <!-- مؤشرات الإتقان والأداء ومسار الطالب -->

    <div class="kpi-grid profile-kpi-grid">

      <div class="kpi-card profile-kpi-card" style="border-right: 4px solid #059669;">

        <div class="profile-kpi-main-row">

          <span class="kpi-title">معدل الإتقان القرائي:</span>

          <span class="kpi-value text-emerald">${stats.mastery_rate || 100}%</span>

        </div>

        <div class="profile-kpi-sub-row" style="color: #047857;">(أُجيز: ${stats.passed_count || 0} | صُحح: ${stats.corrected_count || 0})</div>

      </div>

      <div class="kpi-card profile-kpi-card" style="border-right: 4px solid #dc2626;">

        <div class="profile-kpi-main-row">

          <span class="kpi-title">مواضع تحتاج إعادة عرض:</span>

          <span class="kpi-value ${stats.revisit_count > 0 ? 'text-red' : 'text-emerald'}">${stats.revisit_count || 0}</span>

        </div>

        <div class="profile-kpi-sub-row" style="color: #64748b;">${stats.revisit_count > 0 ? '⚠️ تحتاج تثبيت وإعادة' : '✓ تم اجتياز المعروض'}</div>

      </div>

      <div class="kpi-card profile-kpi-card" style="border-right: 4px solid #2563eb;">

        <div class="profile-kpi-main-row">

          <span class="kpi-title">إجمالي جلسات الإقراء:</span>

          <span class="kpi-value text-blue">${stats.total_sessions || 0}</span>

        </div>

        <div class="profile-kpi-sub-row" style="color: #64748b;">حضور: ${stats.present_count || 0} | غياب: ${stats.absent_count || 0}</div>

      </div>

      <div class="kpi-card profile-kpi-card" style="border-right: 4px solid #d97706;">

        <div class="profile-kpi-main-row">

          <span class="kpi-title">نسبة الالتزام بالحضور:</span>

          <span class="kpi-value text-gold">${stats.attendance_rate || 100}%</span>

        </div>

        <div class="profile-kpi-sub-row" style="color: #64748b;">معدل انتظام الحضور</div>

      </div>

      <div class="kpi-card profile-kpi-card" style="border-right: 4px solid #059669;">

        <div class="profile-kpi-main-row">

          <span class="kpi-title">الإجازات الممنوحة:</span>

          <span class="kpi-value text-emerald">${ijazahs.length}</span>

        </div>

        <div class="profile-kpi-sub-row" style="color: #64748b;">سند متصل معتمد</div>

      </div>

    </div>

    ${revisitHtml}

    <!-- شبكة التخطيط لملف الطالب -->

    <div class="profile-layout">

      <!-- العمود الأيمن: البطاقة التعريفية وسجل الإجازات -->

      <div style="display: flex; flex-direction: column; gap: 1.5rem;">

        <!-- البطاقة التعريفية -->

        <div class="card">

          <div class="profile-card-header">

            <div class="profile-avatar">${student.name.charAt(0)}</div>

            <div class="profile-info">

              <h3>${student.name}</h3>

              <p style="color: var(--slate-500); font-size: 0.88rem;">${student.nickname ? `الكنية: ${student.nickname}` : (student.gender === 'أنثى' ? 'طالبة بالمقرأة' : 'طالب بالمقرأة')}</p>

              ${student.student_number ? `<span class="badge badge-code" style="margin-top: 0.35rem; display: inline-flex; align-items: center; gap: 0.35rem;"><span>الرقم الشخصي:</span> <strong dir="ltr" style="direction: ltr; font-family: monospace; letter-spacing: 0.5px;">${student.student_number}</strong></span>` : ''}

            </div>

          </div>

          <ul class="profile-meta-list">

            <li><span>الرقم الشخصي:</span> <strong dir="ltr" style="font-family: monospace; color: #047857; direction: ltr;">${student.student_number || '-'}</strong></li>

            <li><span>الشيخ المقرئ المشرف:</span> <strong><span class="badge" style="background: #fef3c7; color: #92400e; border: 1px solid #fde68a;">👳‍♂️ ${student.assigned_sheikh_name ? (student.assigned_sheikh_title ? student.assigned_sheikh_title + ' ' : '') + student.assigned_sheikh_name : 'غير محدد'}</span></strong></li>

            <li><span>${isFemale ? "مستوى الطالبة:" : "مستوى الطالب:"}</span> <strong><span class="badge" style="background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0;">${student.student_level || 'مبتدئ / تمهيدي'}</span></strong></li>

            <li><span>طريقة القراءة:</span> <strong><span class="badge" style="background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe;">${student.reading_mode || 'القراءة غيباً من الحفظ'}</span></strong></li>

            <li><span>القراءات والروايات:</span> <strong style="color: #065f46;">${student.target_qiraat || 'رواية حفص عن عاصم'}</strong></li>

            <li><span>الصفة:</span> <strong><span class="badge ${GenderGrammar.isFemaleStudent(student) ? 'badge-female' : 'badge-male'}">${GenderGrammar.isFemaleStudent(student) ? 'طالبة' : 'طالب'}</span></strong></li>

            ${student.standing_excuse_type ? `

            <li style="background: ${student.standing_excuse_type === 'permanent' ? '#eff6ff' : '#fffbeb'}; padding: 0.65rem 0.85rem; border-radius: 8px; border: 1px solid ${student.standing_excuse_type === 'permanent' ? '#bfdbfe' : '#fde68a'}; margin-top: 0.4rem; margin-bottom: 0.4rem; display: flex; flex-direction: column; gap: 4px; align-items: flex-start;">

              <span style="font-weight: 700; color: ${student.standing_excuse_type === 'permanent' ? '#1e40af' : '#b45309'}; display: flex; align-items: center; gap: 0.35rem; font-size: 0.88rem;">

                ${student.standing_excuse_type === 'permanent' ? '🛡️ حالة العذر: عذر دائم مستمر' : '⏳ حالة العذر: عذر مؤقت حتى الحضور'}

              </span>

              <div style="font-size: 0.84rem; color: #334155;">

                <strong>السبب:</strong> ${student.standing_excuse_reason || 'ظرف استثنائي معتمد'}

              </div>

              <div style="font-size: 0.76rem; color: #64748b;">

                ${student.standing_excuse_type === 'permanent' ? 'يبقى العذر قائماً بشكل دائم لحماية الطالب ولا ينتهي إلا بتعديل يدوي من المشرف.' : 'ينتهي هذا العذر تلقائياً فور تسجيل أول جلسة حضور قادمة للطالب.'}

              </div>

            </li>

            ` : ''}

            <li><span>تاريخ الانتساب:</span> <strong>${student.enrollment_date || '-'}</strong></li>

            <li><span>الجنسية:</span> <strong>${student.nationality || '-'}</strong></li>

            <li><span>بلد الإقامة:</span> <strong>${student.country || '-'}</strong></li>

            <li><span>عنوان الإقامة:</span> <strong>${student.address || '-'}</strong></li>

            <li><span>تاريخ الميلاد:</span> <strong>${student.dob || '-'} (${ageStr})</strong></li>

            <li><span>الهاتف الأساسي:</span> <strong>${student.phone || '-'}</strong></li>

            ${typeof formatProfileContactsHtml === 'function' ? formatProfileContactsHtml(student) : ''}

            <li><span>ملاحظات عامة:</span> <span>${student.notes || '-'}</span></li>

          </ul>

          <div style="margin-top: 1.25rem; display: flex; flex-direction: column; gap: 0.5rem;">

            ${!isDeleted ? `

              <button class="btn btn-primary" style="width: 100%;" onclick="startSessionForStudent(${student.id})">

                📖 تسجيل جلسة جديدة ${isFemale ? "لهذه الطالبة" : "لهذا الطالب"}

              </button>

              <button class="btn btn-outline" style="width: 100%;" onclick="openStudentModal(${student.id})">

                ✏️ تعديل بيانات ${isFemale ? "الطالبة" : "الطالب"}

              </button>

              <button class="btn btn-danger" style="width: 100%; border: 1px solid #fca5a5;" onclick="confirmDeleteStudentFromProfile(${student.id}, '${safeName}')">

                🗑️ حذف ${isFemale ? "الطالبة" : "الطالب"} (نقل إلى قسم المحذوفات)

              </button>

            ` : `

              <button class="btn btn-restore" style="width: 100%; padding: 0.6rem; font-weight: 600;" onclick="restoreStudentDirect(${student.id}, '${safeName}')">

                ♻️ استعادة ${isFemale ? "الطالبة إلى قائمة النشطات" : "الطالب إلى قائمة النشطين"}

              </button>

              <button class="btn btn-permanent-delete" style="width: 100%; padding: 0.6rem; font-weight: 600;" onclick="permanentDeleteStudentDirect(${student.id}, '${safeName}')">

                ⛔ حذف نهائي بلا عودة

              </button>

            `}

          </div>

        </div>

        <!-- تحليل تكرار أخطاء التجويد -->

        <div class="card">

          <div class="card-header">

            <h3>تحليل أخطاء التجويد والأصول المتكررة</h3>

          </div>

          ${frequent_errors.length === 0 ? `<p style="color: #64748b; font-size: 0.88rem;">${isFemale ? "لم تُسجل أي أخطاء تجويدية لهذه الطالبة حتى الآن." : "لم تُسجل أي أخطاء تجويدية لهذا الطالب حتى الآن."}</p>` : `

            <p style="font-size: 0.83rem; color: #64748b; margin-bottom: 0.85rem;">${isFemale ? "أكثر الأحكام التي تحتاج الطالبة إلى تثبيتها ومراجعتها:" : "أكثر الأحكام التي يحتاج الطالب إلى تثبيتها ومراجعتها:"}</p>

            ${frequent_errors.map(err => {

              const pct = Math.round((err.frequency / maxFreq) * 100);

              const ruleStr = (err.error_rule || '');

              const isJali = ruleStr.includes('جلي') || ruleStr.includes('حركة') || ruleStr.includes('إبدال');

              const badgeLabel = isJali ? 'لحن جلي' : 'لحن خفي';

              const badgeColor = isJali ? 'var(--error-text)' : 'var(--warning-text)';

              const badgeBg = isJali ? 'var(--error-bg)' : 'var(--warning-bg)';

              const badgeBorder = isJali ? 'var(--error-border)' : 'var(--warning-border)';

              return `

                <div class="error-bar-item">

                  <div class="error-bar-header">

                    <span style="display: flex; align-items: center; gap: 0.45rem;">

                      <span style="font-size: 0.72rem; font-weight: 700; color: ${badgeColor}; background: ${badgeBg}; border: 1px solid ${badgeBorder}; padding: 0.1rem 0.45rem; border-radius: 4px;">${badgeLabel}</span>

                      <strong>${escapeHtml(ruleStr)}</strong>

                    </span>

                    <span style="font-weight: 700; color: var(--warning-text);">${err.frequency} مرات</span>

                  </div>

                  <div class="error-bar-track">

                    <div class="error-bar-fill" style="width: ${pct}%;"></div>

                  </div>

                </div>

              `;

            }).join('')}

          `}

        </div>

        <!-- سجل الختمات والمراحل القرآنية -->

        <div class="card" style="border: 1.5px solid #93c5fd; background: #fafcff;">

          <div class="card-header" style="background: linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%); color: #ffffff; padding: 0.85rem 1.25rem; border-radius: 8px 8px 0 0; display: flex; justify-content: space-between; align-items: center;">

            <h3 style="margin: 0; color: #fef3c7; font-size: 1.05rem; display: flex; align-items: center; gap: 0.5rem;">

              <span>📚</span> سجل الختمات والمراحل القرآنية

            </h3>

            <span class="badge" style="background: rgba(255,255,255,0.2); color: #fff; font-weight: 700;">

              ${(data.khatmahs || []).length > 0 ? `${(data.khatmahs || []).length} ختمات موثقة` : 'الختمة الأولى جارية'}

            </span>

          </div>

          <div style="padding: 1rem 1.25rem;">

            ${(data.khatmahs || []).length === 0 ? `

              <p style="color: #64748b; font-size: 0.88rem; margin: 0;">

                📖 ${isFemale ? "الطالبة حالياً في مسار <strong>الختمة الأولى</strong> (قيد التلاوة والعرض على الشيخات والمشايخ الكرام)." : "الطالب حالياً في مسار <strong>الختمة الأولى</strong> (قيد التلاوة والعرض على المشايخ الكرام)."}

              </p>

            ` : `

              <div style="display: flex; flex-direction: column; gap: 0.85rem;">

                ${(data.khatmahs || []).map(k => {

                  const isNoIjazah = k.status === 'completed_no_ijazah';

                  const borderColor = isNoIjazah ? '#2563eb' : '#059669';

                  const badgeBg = isNoIjazah ? '#eff6ff' : '#ecfdf5';

                  const badgeColor = isNoIjazah ? '#1e40af' : '#065f46';

                  const icon = isNoIjazah ? '🔄' : '👑';

                  return `

                    <div class="khatmah-history-item ${isNoIjazah ? 'no-ijazah' : 'ijazah'}" style="border: 1.5px solid #cbd5e1; border-right: 5px solid ${borderColor}; border-radius: 8px; padding: 0.85rem 1rem; background: #ffffff;">

                      <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.5rem;">

                        <div>

                          <strong style="color: #0f172a; font-size: 0.95rem;">${icon} الختمة رقم (${k.khatmah_number || 1})</strong>

                          <span style="font-size: 0.8rem; color: #64748b; margin-right: 0.5rem;">تاريخ الإتمام: <strong>${k.completion_date}</strong></span>

                        </div>

                        <span class="badge" style="background: ${badgeBg}; color: ${badgeColor}; font-weight: 700; font-size: 0.78rem;">

                          ${isNoIjazah ? '🔄 إتمام دون إجازة • ختمة جديدة' : '👑 إتمام مع منح الإجازة'}

                        </span>

                      </div>

                      <div style="font-size: 0.84rem; color: #334155; margin-top: 0.45rem; line-height: 1.5; font-weight: 600;">

                        ${escapeHtml(k.status_text || '')}

                      </div>

                      ${k.rawi || k.qari ? `

                        <div style="font-size: 0.82rem; color: #1e3a8a; margin-top: 0.35rem;">

                          <strong>الرواية / المسار:</strong> ${escapeHtml(k.rawi || '')}${k.qari ? ' عن ' + escapeHtml(k.qari) : ''}${k.tareeq ? ' (' + escapeHtml(k.tareeq) + ')' : ''}

                        </div>

                      ` : ''}

                      ${k.sheikh_name ? `

                        <div style="font-size: 0.82rem; color: #475569; margin-top: 0.25rem;">

                          <strong>الشيخ المستمع:</strong> ${escapeHtml(k.sheikh_title ? k.sheikh_title + ' ' : '')}${escapeHtml(k.sheikh_name)}

                        </div>

                      ` : ''}

                      <!-- فترات التلاوة الموثقة للختمة نظراً وغيباً -->

                      <div class="khatm-mode-breakdown-pill" style="margin-top: 0.45rem; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 6px; padding: 0.4rem 0.65rem; font-size: 0.8rem; color: #334155; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.4rem;">

                        <div>

                          <strong>📖 فترات التلاوة:</strong>

                          <span style="color: #047857; font-weight: 700;">${k.breakdown ? k.breakdown.ghaiban_percentage : (k.reading_mode && k.reading_mode.includes('غيب') ? '100' : '0')}% غيباً</span> • 

                          <span style="color: #2563eb; font-weight: 700;">${k.breakdown ? k.breakdown.nazaran_percentage : (k.reading_mode && k.reading_mode.includes('نظر') ? '100' : '0')}% نظراً</span>

                        </div>

                        <button type="button" class="btn btn-outline" style="font-size: 0.74rem; padding: 0.15rem 0.5rem; border-color: #94a3b8;" onclick="viewKhatmahBreakdownModal(${k.id || 0}, ${k.student_id}, ${k.khatmah_number || 1})">

                          تفاصيل الفترات 🔍

                        </button>

                        </div>

                      ${k.recommendations ? `

                        <div style="font-size: 0.82rem; color: #b45309; background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px; padding: 0.4rem 0.6rem; margin-top: 0.45rem; line-height: 1.5;">

                          <strong>✍️ توجيهات الشيخ للختمة القادمة:</strong> ${escapeHtml(k.recommendations)}

                        </div>

                      ` : ''}

                      <div style="display: flex; justify-content: flex-end; margin-top: 0.45rem;">

                        <button type="button" class="btn btn-outline btn-xs" style="color: #dc2626; border-color: #fca5a5; font-size: 0.75rem; padding: 0.15rem 0.45rem;" onclick="deleteStudentKhatmahDirect(${k.id}, ${student.id})" title="حذف توثيق هذه الختمة">

                          🗑️ إلغاء التوثيق

                        </button>

                      </div>

                    </div>

                  `;

                }).join('')}

              </div>

            `}

          </div>

        </div>

                <!-- قائمة الإجازات الحاصل عليها -->

        <div class="card">

          <div class="card-header">

            <h3>الإجازات القرآنية المعتمدة</h3>

          </div>

          ${ijazahs.length === 0 ? `<p style="color: #64748b; font-size: 0.88rem;">${isFemale ? "لا توجد إجازات موثقة لهذه الطالبة بعد." : "لا توجد إجازات موثقة لهذا الطالب بعد."}</p>` : `

            <div style="display: flex; flex-direction: column; gap: 0.75rem;">

              ${ijazahs.map(ij => `

                <div style="background: var(--primary-bg); border: 1px solid var(--primary-light); padding: 0.75rem; border-radius: var(--radius-md);">

                  <div style="font-weight: 700; color: var(--primary-dark); font-size: 0.95rem;">📜 ${ij.ijazah_type}</div>

                  <div style="font-size: 0.82rem; color: #065f46; margin-top: 0.2rem;">تاريخ المنح: ${ij.date_obtained} | رقم السجل: ${ij.certificate_number || '-'}</div>

                  ${ij.sheikh_name ? `<div style="font-size: 0.82rem; color: #1e3a8a; margin-top: 0.2rem;"><strong>🎙️ الشيخ المجيز:</strong> ${ij.sheikh_title ? ij.sheikh_title + ' ' : ''}${ij.sheikh_name}</div>` : ''}

                  ${ij.rawi_sanad ? `<div style="font-size: 0.82rem; color: #1f2937; margin-top: 0.2rem;"><strong>السند / الرواية:</strong> ${ij.rawi_sanad}</div>` : ''}

                  ${ij.conditions ? `<div style="font-size: 0.8rem; color: #4b5563; margin-top: 0.2rem;"><em>الشروط:</em> ${ij.conditions}</div>` : ''}

                </div>

              `).join('')}

            </div>

          `}

        </div>

      
        <!-- المستطيلات الإجرائية الثلاثة لملف الطالب تحت الإجازات القرآنية المعتمدة -->
        <div class="profile-khatm-actions-dossier">

          <!-- 1. تقرير نشاط الطالب القرآني الشامل (في الأعلى حسب طلب المستخدم) -->
          <div class="khatm-action-col report-action-col">
            <button type="button" class="btn btn-khatm-action btn-khatm-report" id="btnOpenStudentActivityReportProfile" onclick="openStudentActivityReport(${student.id})" title="عرض وطباعة تقرير نشاط ${isFemale ? "الطالبة" : "الطالب"} القرآني وسجل الختمات الشامل">
              <div class="khatm-card-top">
                <span class="khatm-btn-icon">📊</span>
                <div class="khatm-card-headings">
                  <span class="khatm-btn-main">${isFemale ? "تقرير نشاط الطالبة القرآني الشامل" : "تقرير نشاط الطالب القرآني الشامل"}</span>
                  <span class="khatm-btn-sub">أرشيف القراءات والختمات • سجل الأداء والتحولات</span>
                </div>
              </div>
              <div class="khatm-card-bottom">
                <span class="khatm-report-badge">عرض وطباعة التقرير 🖨️</span>
              </div>
            </button>
          </div>

          <!-- 2. ختم القرآن وتوثيق الإجازة بالسند -->
          <div class="khatm-action-col ijazah-action-col">
            <button type="button" class="btn btn-khatm-action btn-khatm-ijazah" id="btnOpenKhatmIjazahProfile" onclick="openKhatmIjazahModal(event, ${student.id})" title="${isFemale ? "مجلس ختم الطالبة للقرآن الكريم ودعاء الختم ومنحها الإجازة بالسند المتصل («أَجَزْتُهَا»)" : "مجلس ختم الطالب للقرآن الكريم ودعاء الختم ومنحه الإجازة بالسند المتصل («أَجَزْتُهُ»)"}">
              <div class="khatm-card-top">
                <span class="khatm-btn-icon">👑</span>
                <div class="khatm-card-headings">
                  <span class="khatm-btn-main">ختم القرآن وتوثيق الإجازة بالسند</span>
                  <span class="khatm-btn-sub">دعاء الختم المبارك • ربط السند النبوي الشريف («أَجَزْتُهُ»)</span>
                </div>
              </div>
              <div class="khatm-card-bottom">
                <span class="khatm-btn-badge">مبارك الختم 📜✨</span>
              </div>
            </button>
          </div>

          <!-- 3. إتمام ختمة التلاوة وبدء ختمة جديدة -->
          <div class="khatm-action-col no-ijazah-action-col">
            <button type="button" class="btn btn-khatm-action btn-khatm-no-ijazah" id="btnOpenKhatmNoIjazahProfile" onclick="openKhatmNoIjazahModal(event, ${student.id})" title="توثيق إتمام ${isFemale ? "الطالبة" : "الطالب"} لختمة التلاوة والعرض دون منح إجازة وبدء ختمة جديدة للتمكين والإتقان">
              <div class="khatm-card-top">
                <span class="khatm-btn-icon">🔄</span>
                <div class="khatm-card-headings">
                  <span class="khatm-btn-main">إتمام ختمة التلاوة وبدء ختمة جديدة</span>
                  <span class="khatm-btn-sub">استكمال العرض دون إجازة • توجيهات الشيخ • تمكين الحفظ</span>
                </div>
              </div>
              <div class="khatm-card-bottom">
                <span class="khatm-no-ijazah-badge">إتمام وبدء ختمة 🔄📖</span>
              </div>
            </button>
          </div>

        </div>

      </div>

      <!-- العمود الأيسر: سجل الجلسات الأخيرة ومتابعة الإتقان -->

      <div class="card profile-sessions-card">

        <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem;">

          <h3 style="margin: 0;">سجل جلسات الإقراء وتصحيح التلاوة ومتابعة الإتقان</h3>

        </div>

        <!-- لوحة تخصيص أعمدة سجل الجلسات لتخفيف العرض ومنع التمدد -->

        <div class="student-cols-toggle-panel" id="profileColsTogglePanel" style="margin: 0.75rem 1rem 0.5rem 1rem;">

          <div class="student-cols-header">

            <div class="student-cols-title-wrap">

              <span class="student-cols-icon">🗂️</span>

              <strong class="student-cols-title">تخصيص أعمدة الجدول (ضع علامة لإظهار العمود أو أزلها لتخفيف العرض وتفادي التمدد):</strong>

              <span class="student-cols-counter" id="profileSessionsVisibleColsCounter"></span>

            </div>

            <div class="student-cols-quick-btns">

              <button type="button" class="btn-col-tool" onclick="toggleAllProfileSessionsColumns(true)" title="إظهار كافة الأعمدة">إظهار الكل</button>

              <button type="button" class="btn-col-tool" onclick="toggleAllProfileSessionsColumns(false)" title="إلغاء تحديد كافة الأعمدة">إخفاء الكل</button>

              <button type="button" class="btn-col-tool btn-col-tool-reset" onclick="resetProfileSessionsColumnsToDefault()" title="إعادة ضبط العرض الموصى به والمتوازن">الوضع الموصى به</button>

            </div>

          </div>

          <div class="student-cols-grid" id="profileColsCheckboxesGrid">

            ${Object.entries(PROFILE_SESSIONS_COLUMNS_CONFIG).map(([colKey, cfg]) => {

              const isChecked = savedProfCols[colKey] !== false;

              return `

                <label class="col-checkbox-label">

                  <input type="checkbox" id="col_prof_chk_${colKey}" ${isChecked ? 'checked' : ''} onchange="onProfileSessionsColumnToggle('${colKey}')">

                  <span class="col-chk-text">${cfg.label}</span>

                </label>

              `;

            }).join('')}

          </div>

        </div>

        ${recent_sessions.length === 0 ? `<p style="color: #64748b; padding: 1.25rem;">${isFemale ? "لا توجد جلسات مسجلة بعد لهذه الطالبة." : "لا توجد جلسات مسجلة بعد لهذا الطالب."}</p>` : `

          <div class="table-container">

            <table class="data-table" id="profileSessionsDataTable">

              <thead>

                <tr>

                  <th data-prof-col="date">التاريخ</th>

                  <th data-prof-col="sheikh">الشيخ المقرئ</th>

                  <th data-prof-col="mode">طريقة القراءة</th>

                  <th data-prof-col="rawi">الرواية</th>

                  <th data-prof-col="passage">المقطع المتلو</th>

                  <th data-prof-col="status">حالة الإتقان والاجتياز</th>

                  <th data-prof-col="grade">التقدير</th>

                  <th data-prof-col="errors">الأخطاء والملاحظات</th>

                  <th data-prof-col="actions">الإجراءات</th>

                </tr>

              </thead>

              <tbody>

                ${recent_sessions.map(s => {

                  const isPresent = s.attendance_status === 'present';

                  let statusBadge = '';

                  if (isPresent) {

                    if (s.passage_status === 'passed') {

                      statusBadge = '<span class="badge" style="background: #dcfce7; color: #166534; border: 1px solid #86efac;">🟢 أُجيز واجتاز</span>';

                    } else if (s.passage_status === 'corrected') {

                      statusBadge = '<span class="badge" style="background: #fef9c3; color: #854d0e; border: 1px solid #fde047;">🟡 صُحح وأُقرّ</span>';

                    } else if (s.passage_status === 'needs_revisit') {

                      statusBadge = '<span class="badge" style="background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5;">🔴 إعادة عرض</span>';

                    } else {

                      statusBadge = '<span class="badge badge-present">حاضر</span>';

                    }

                  } else {

                    const isProfExcused = s.absence_reason && !s.absence_reason.includes('بدون عذر');

                    if (isProfExcused) {

                      statusBadge = `<span class="badge badge-excused">🤝 مُعتَذِر (${s.absence_reason})</span>`;

                    } else {

                      statusBadge = `<span class="badge badge-absent">✕ غائب بدون عذر</span>`;

                    }

                  }

                  const modeBadge = isPresent && s.reading_mode 

                    ? `<span class="badge" style="background: #f1f5f9; color: #334155; font-size: 0.75rem;">${s.reading_mode.includes('غيب') ? '🧠 غيباً' : '📖 نظراً'}</span>`

                    : '<span style="color:#94a3b8;">-</span>';

                  const rawiText = isPresent && s.rawi 

                    ? `<span class="badge" style="background: #eff6ff; color: #1d4ed8; font-size: 0.75rem;">${s.rawi}</span>`

                    : '<span style="color:#94a3b8;">-</span>';

                  return `

                    <tr>

                      <td data-prof-col="date">
                        <strong>${s.session_date}</strong>
                        ${s.duration_display ? `<div style="font-size:0.75rem; color:#047857; font-weight:600; margin-top:2px;" title="البداية: ${s.start_time || '--'} | النهاية: ${s.end_time || '--'}">⏱️ ${s.duration_display}</div>` : ''}
                      </td>

                      <td data-prof-col="sheikh">${s.sheikh_name ? `<span class="badge" style="background: #e0e7ff; color: #3730a3; border: 1px solid #c7d2fe; font-size: 0.78rem;">${s.sheikh_title ? s.sheikh_title + ' ' : ''}${s.sheikh_name}</span>` : '<span style="color:#94a3b8;">-</span>'}</td>

                      <td data-prof-col="mode">${modeBadge}</td>

                      <td data-prof-col="rawi">${rawiText}</td>

                      <td data-prof-col="passage">

                        ${s.surah ? `<div><strong>${formatVerseDisplay(s.surah, s.from_verse, s.to_verse, s.to_surah)}</strong></div>` : '-'}

                        ${s.page_number ? `<span style="font-size: 0.78rem; color: #64748b;">ص ${s.page_number} ${s.juz_number ? `(جـ ${s.juz_number})` : ''}</span>` : ''}

                        ${s.ayah_text ? renderAyahHoverSnippet(s.ayah_text, formatVerseDisplay(s.surah, s.from_verse, s.to_verse, s.to_surah)) : ''}

                      </td>

                      <td data-prof-col="status">${statusBadge}</td>

                      <td data-prof-col="grade">${s.grade ? `<span class="badge badge-grade">${s.grade}</span>` : '<span style="color: #94a3b8;">-</span>'}</td>

                      <td data-prof-col="errors" style="max-width: 250px;">

                        ${s.revisit_notes ? `<div style="color: #b91c1c; font-size: 0.8rem; font-weight: 600; margin-bottom: 0.25rem;">⚠️ للإعادة: ${s.revisit_notes}</div>` : ''}

                        ${s.tajweed_errors_text ? `<span style="color: #92400e; font-size: 0.82rem;">${s.tajweed_errors_text}</span>` : '-'}

                      </td>

                      <td data-prof-col="actions">

                        <div style="display: flex; gap: 0.35rem; justify-content: center; align-items: center;">

                          <button class="btn btn-outline btn-sm" onclick="openEditSessionModal(${s.id})" title="تعديل بيانات الجلسة" style="padding: 0.25rem 0.55rem; font-size: 0.8rem; border-color: #10b981; color: #047857;">✏️ تعديل</button>

                          <button class="btn btn-outline btn-sm" onclick="openSessionDeleteModal(${s.id}, '${s.session_date}', '${(s.surah || '').replace(/'/g, "\\'")}')" title="حذف الجلسة نهائياً من السجل" style="padding: 0.25rem 0.55rem; font-size: 0.8rem; border-color: #ef4444; color: #dc2626;">🗑️ حذف</button>

                        </div>

                      </td>

                    </tr>

                  `;

                }).join('')}

              </tbody>

            </table>

          </div>

        `}

      </div>

    </div>

  `;

  applyProfileSessionsColumnsVisibility();

}

/* --- دوال حذف الجلسة من سجل ملف الطالب الشامل --- */

function openSessionDeleteModal(sessionId, sessionDate, surah) {

  appState.pendingDeleteSessionId = sessionId;

  const modal = document.getElementById('sessionDeleteConfirmModal');

  const dateEl = document.getElementById('deleteSessionDateDisplay');

  const surahEl = document.getElementById('deleteSessionSurahDisplay');

  const surahRow = document.getElementById('deleteSessionSurahRow');

  if (dateEl) dateEl.textContent = sessionDate || '-';

  if (surah && surah.trim()) {

    if (surahRow) surahRow.style.display = 'flex';

    if (surahEl) surahEl.textContent = `سورة ${surah}`;

  } else {

    if (surahRow) surahRow.style.display = 'none';

  }

  if (modal) {

    modal.classList.add('active');

    modal.style.display = 'flex';

  }

}

function closeSessionDeleteModal() {

  const modal = document.getElementById('sessionDeleteConfirmModal');

  if (modal) {

    modal.classList.remove('active');

    modal.style.display = 'none';

  }

  appState.pendingDeleteSessionId = null;

}

async function executeDeleteSession() {

  const sessionId = appState.pendingDeleteSessionId;

  if (!sessionId) {

    closeSessionDeleteModal();

    return;

  }

  try {

    const res = await fetch(`/api/sessions/${sessionId}`, { method: 'DELETE' });

    if (res.ok) {

      showToast('تم حذف الجلسة وتحديث سجل الطالب بنجاح', 'success');

      closeSessionDeleteModal();

      if (appState.currentProfileStudentId) {

        await loadStudentProfile(appState.currentProfileStudentId);

      }

      await loadRecentSessions();

      await loadGlobalStats();

      await loadStudents();

      await loadAttendanceReport();

    } else {

      const data = await res.json();

      showToast(data.detail || 'تعذر حذف الجلسة', 'error');

    }

  } catch (err) {

    console.error('Error deleting session:', err);

    showToast('خطأ في الاتصال بالخادم', 'error');

  }

}

/* =========================================================

   7. تقرير الحضور والغياب (Attendance Report)

   ========================================================= */

let currentAttendanceLimit = 50;

async function loadAttendanceReport(limit = null) {

  if (limit !== null) {

    currentAttendanceLimit = limit;

  }

  const studentId = document.getElementById('attFilterStudent')?.value;

  const status = document.getElementById('attFilterStatus')?.value;

  const fromDate = document.getElementById('attFilterFromDate')?.value;

  const toDate = document.getElementById('attFilterToDate')?.value;

  const params = new URLSearchParams();

  if (studentId) params.append('student_id', studentId);

  if (status) params.append('status', status);

  if (fromDate) params.append('from_date', fromDate);

  if (toDate) params.append('to_date', toDate);

  const activeSheikh = appState.activeSheikhId || document.getElementById('sessSheikhSelect')?.value || document.getElementById('headerSheikhSelect')?.value;
  if (activeSheikh) params.append('sheikh_id', activeSheikh);

  

  // تطبيق حد ذكي لتسريع الاستجابة ومنع تجميد المتصفح

  const effectiveLimit = (currentAttendanceLimit !== undefined && currentAttendanceLimit !== null) ? currentAttendanceLimit : 50;

  if (effectiveLimit > 0) {

    params.append('limit', effectiveLimit);

  } else {

    params.append('limit', 0);

  }

  try {

    const res = await fetch(`/api/attendance/report?${params.toString()}`);

    if (res.ok) {

      const data = await res.json();

      renderAttendanceReport(data);

    }

  } catch (err) {

    console.error('خطأ في تحميل تقرير الحضور:', err);

  }

}

function renderAttendanceReport(data) {

  const { summary, records } = data;

  // تحديث المؤشرات

  const total = summary.total_records || 0;

  const present = summary.present_count || 0;

  const absent = summary.absent_count || 0;

  document.getElementById('kpiTotalRecords').textContent = Number(total).toLocaleString();

  document.getElementById('kpiPresentCount').textContent = Number(present).toLocaleString();

  document.getElementById('kpiAbsentCount').textContent = Number(absent).toLocaleString();

  document.getElementById('kpiAttendanceRate').textContent = `${summary.attendance_rate}%`;

  const tbody = document.getElementById('attendanceTableBody');

  if (!tbody) return;

  if (!records || records.length === 0) {

    tbody.innerHTML = '<tr><td colspan="9" class="text-center">لا توجد سجلات مطابقة لمعايير البحث.</td></tr>';

    updateAttendancePaginationBar(data);

    return;

  }

  tbody.innerHTML = records.map((r, idx) => `

    <tr>

      <td>${idx + 1}</td>

      <td><strong>${r.student_name}</strong></td>

      <td>${r.sheikh_name ? `<span class="badge" style="background: #e0e7ff; color: #3730a3; border: 1px solid #c7d2fe; font-size: 0.8rem;">${r.sheikh_title ? r.sheikh_title + ' ' : ''}${r.sheikh_name}</span>` : '<span style="color:#94a3b8;">-</span>'}</td>

      <td>${r.session_date}</td>

      <td>

        ${r.attendance_status === 'present' 

          ? '<span class="badge badge-present">حاضر</span>' 

          : ((r.absence_reason && !r.absence_reason.includes('بدون عذر')) ? '<span class="badge badge-excused">🤝 مُعتَذِر</span>' : '<span class="badge badge-absent">✕ غائب</span>')

        }

      </td>

      <td>${r.absence_reason || '-'}</td>

      <td>

        ${r.surah ? `<div><strong>${formatVerseDisplay(r.surah, r.from_verse, r.to_verse, r.to_surah)}</strong></div>` : '-'}

        ${r.ayah_text ? renderAyahHoverSnippet(r.ayah_text, formatVerseDisplay(r.surah, r.from_verse, r.to_verse, r.to_surah)) : ''}

      </td>

      <td>${r.grade ? `<span class="badge badge-grade">${r.grade}</span>` : '<span style="color: #94a3b8;">-</span>'}</td>

      <td>

        <div style="display: flex; gap: 0.35rem; justify-content: center;">

          <button class="btn btn-outline btn-sm" onclick="openEditSessionModal(${r.id})" title="تعديل بيانات الجلسة" style="padding: 0.25rem 0.5rem; font-size: 0.8rem; border-color: #10b981; color: #047857;">✏️ تعديل</button>

          <button class="btn btn-outline btn-sm" onclick="deleteSessionDirect(${r.id})" title="حذف الجلسة" style="padding: 0.25rem 0.5rem; font-size: 0.8rem; color: #ef4444; border-color: #fca5a5;">🗑️</button>

        </div>

      </td>

    </tr>

  `).join('');

  updateAttendancePaginationBar(data);

}

function updateAttendancePaginationBar(data) {

  const statusEl = document.getElementById('attendanceCountStatus');

  const btnMore = document.getElementById('btnLoadMoreAttendance');

  const btnAll = document.getElementById('btnLoadAllAttendance');

  if (!statusEl) return;

  const total = data.summary?.total_records || 0;

  const count = data.records?.length || 0;

  if (total === 0) {

    statusEl.textContent = 'لا توجد جلسات مسجلة.';

    if (btnMore) btnMore.style.display = 'none';

    if (btnAll) btnAll.style.display = 'none';

    return;

  }

  if (count < total) {

    statusEl.innerHTML = `يتم عرض أحدث <strong>${count.toLocaleString()}</strong> سجلاً من إجمالي <strong>${total.toLocaleString()}</strong> سجلاً`;

    if (btnMore) {

      btnMore.style.display = 'inline-flex';

      btnMore.textContent = `⚡ عرض 50 سجلاً إضافياً`;

    }

    if (btnAll) {

      btnAll.style.display = 'inline-flex';

      btnAll.textContent = `📄 عرض كافة السجلات (${total.toLocaleString()})`;

    }

  } else {

    statusEl.innerHTML = `يتم عرض كافة السجلات بالكامل (<strong>${total.toLocaleString()}</strong> سجلاً)`;

    if (btnMore) btnMore.style.display = 'none';

    if (btnAll) btnAll.style.display = 'none';

  }

}

function loadMoreAttendance() {

  currentAttendanceLimit = (currentAttendanceLimit || 50) + 50;

  loadAttendanceReport(currentAttendanceLimit);

}

function loadAllAttendance() {

  currentAttendanceLimit = 0; // 0 يعني الكل

  loadAttendanceReport(0);

}

function resetAttendanceFilters() {

  document.getElementById('attFilterStudent').value = '';

  document.getElementById('attFilterStatus').value = '';

  document.getElementById('attFilterFromDate').value = '';

  document.getElementById('attFilterToDate').value = '';

  currentAttendanceLimit = 50;

  loadAttendanceReport(50);

}

window.loadMoreAttendance = loadMoreAttendance;

window.loadAllAttendance = loadAllAttendance;

