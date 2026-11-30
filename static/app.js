const GenderGrammar = {

  isFemaleStudent: (stu) => {

    if (!stu) return false;

    if (typeof stu === 'string') {
      const sLower = stu.toLowerCase();
      if (stu.includes('أنثى') || stu.includes('طالبة') || sLower === 'female' || sLower === 'f') return true;
      if (stu.includes('ذكر') || stu.includes('طالب') || sLower === 'male' || sLower === 'm') return false;
    }

    const g = (stu.gender || stu.student_gender || '').toString().trim().toLowerCase();
    if (['أنثى', 'طالبة', 'female', 'f'].includes(g)) return true;
    if (['ذكر', 'طالب', 'male', 'm'].includes(g)) return false;

    // فحص الاسم الصريح إذا لم يكن الجنس محدداً
    const name = (stu.name || stu.student_name || '').trim();
    if (!name) return false;
    const firstName = name.split(/\s+/)[0];
    const knownMaleNames = ['حمزة', 'أسامة', 'طلحة', 'قتادة', 'حذيفة', 'عبيدة', 'عكرمة', 'سلمة', 'براء', 'علاء', 'بهاء', 'ضياء', 'يحيى', 'عيسى', 'موسى', 'مصطفى', 'مرتضى', 'مجتبى', 'رضا'];
    if (knownMaleNames.includes(firstName)) return false;
    if (/(فاطمة|مريم|خديجة|عائشة|زينب|نعمة|سارة|نور|آية|إيمان|هند|هدى|سلمى|ريم|ياسمين|سمية|أسماء|خولة|رقية|أم كلثوم|حفصة)/.test(name)) return true;
    if (/(ة)$/.test(firstName)) return true;
    return false;

  },

  isFemaleSheikh: (sheikh) => {

    if (!sheikh) return false;

    if (typeof sheikh === 'string') return sheikh.includes('أنثى') || sheikh.includes('شيخة');

    return (sheikh.gender || '').includes('أنثى') || (sheikh.gender || '').includes('شيخة');

  },

  studentTitle: (stu) => GenderGrammar.isFemaleStudent(stu) ? 'الطالبة' : 'الطالب',

  studentPronoun: (stu) => GenderGrammar.isFemaleStudent(stu) ? 'هذه الطالبة' : 'هذا الطالب',

  toStudent: (stu) => GenderGrammar.isFemaleStudent(stu) ? 'للطالبة' : 'للطالب',

  forStudent: (stu) => GenderGrammar.isFemaleStudent(stu) ? 'لهذه الطالبة' : 'لهذا الطالب',

  sheikhTitle: (sh) => GenderGrammar.isFemaleSheikh(sh) ? 'الشيخة المقرئة' : 'الشيخ المقرئ',

  sheikhShort: (sh) => GenderGrammar.isFemaleSheikh(sh) ? 'الشيخة' : 'الشيخ',

  sheikhSupervisor: (sh) => GenderGrammar.isFemaleSheikh(sh) ? 'الشيخة المشرفة' : 'الشيخ المشرف',

  sheikhNotesLabel: (sh) => GenderGrammar.isFemaleSheikh(sh) ? 'أخطاء التجويد المسجلة وملاحظات الشيخة المقرئة:' : 'أخطاء التجويد المسجلة وملاحظات الشيخ المقرئ:',

  recitationPastVerb: (stu) => GenderGrammar.isFemaleStudent(stu) ? 'توقفت' : 'توقف',

  recitationReadVerb: (stu) => GenderGrammar.isFemaleStudent(stu) ? 'لم تقرأ بعد' : 'لم يقرأ بعد',

  absenceDaysText: (stu, days) => GenderGrammar.isFemaleStudent(stu) ? `عدد الأيام التي غابتها هذه الطالبة: ${days} يوماً` : `عدد الأيام التي غابها هذا الطالب: ${days} يوماً`,

  attendanceStatusLabel: (status, stu) => {

    const isFem = GenderGrammar.isFemaleStudent(stu);

    if (status === 'present') return isFem ? 'حاضرة' : 'حاضر';

    if (status === 'excused') return isFem ? 'مُعتَذِرة' : 'مُعتَذِر';

    if (status === 'absent') return isFem ? 'غائبة بدون عذر' : 'غائب بدون عذر';

    return status;

  }

};

window.GenderGrammar = GenderGrammar;

function applySessionFormGenderConcordance(student) {

  const isFem = (typeof GenderGrammar !== 'undefined') ? GenderGrammar.isFemaleStudent(student) : ((student && (student.gender || '').includes('أنثى')) ? true : false);

  const sName = student ? (student.name + (student.nickname ? ` (${student.nickname})` : '')) : 'يرجى اختيار طالب';

  

  const bannerTitleEl = document.getElementById('lastSessBannerTitleText');

  if (bannerTitleEl) {

    bannerTitleEl.innerHTML = `آخر جلسة مسجلة ${student ? (isFem ? 'للطالبة:' : 'للطالب:') : 'للطالب:'} <strong id="lastSessStudentName">${sName}</strong>`;

  }

  

  const btnContinueText = document.getElementById('btnContinueLastSessText');

  if (btnContinueText) {

    btnContinueText.textContent = `⏩ متابعة من حيث ${isFem ? 'توقفت' : 'توقف'}`;

  }

  

  const btnContinue = document.getElementById('btnContinueLastSess');

  if (btnContinue) {

    btnContinue.title = `متابعة التسميع تلقائياً من حيث ${isFem ? 'توقفت الطالبة' : 'توقف الطالب'} في آخر جلسة`;

  }

  

  const topLbl = document.getElementById('topStudentCardLabel');

  if (topLbl) {

    topLbl.textContent = isFem ? 'الطالبة:*' : 'الطالب:*';

  }

  const topStuIcon = document.getElementById('topStudentCardIcon');

  if (topStuIcon) {

    topStuIcon.innerHTML = isFem
      ? '<img class="app-icon app-icon-lg app-icon-pure" src="/static/assets/icons/person.png" alt="الطالبة">'
      : '<img class="app-icon app-icon-lg app-icon-pure" src="/static/assets/icons/student.png" alt="الطالب">';

  }

  

  const rmSectionLbl = document.getElementById('readingModeSectionLabel');

  if (rmSectionLbl) {

    rmSectionLbl.textContent = `طريقة القراءة ${isFem ? 'لهذه الطالبة:' : 'لهذا الطالب:'}*`;

  }

  

  const rmSubHint = document.getElementById('readingModeSubHint');

  if (rmSubHint) {

    rmSubHint.textContent = `💡 تحديد أسلوب التسميع المعتمد ${isFem ? 'للطالبة، مع مرونة التبديل بين الحفظ والنظر بالاتفاق مع الشيخة أو الشيخ' : 'للطالب، مع مرونة التبديل بين الحفظ والنظر بالاتفاق مع الشيخ'}`;

  }

  

  const btnHold = document.getElementById('btnHoldCurrentStudent');

  const btnHoldText = document.getElementById('btnHoldCurrentStudentText');

  if (btnHoldText) {

    btnHoldText.innerHTML = isFem
      ? '<img class="app-icon app-icon-btn" src="/static/assets/icons/pause.png" alt="انتظار"> وضع في قائمة الانتظار (غادرت وستعود)'
      : '<img class="app-icon app-icon-btn" src="/static/assets/icons/pause.png" alt="انتظار"> وضع في قائمة الانتظار (غادر وسيعود)';

  }

  if (btnHold) {

    btnHold.title = isFem ? 'وضع الطالبة في قائمة الانتظار إذا غادرت مؤقتاً وستعود لاستئناف قراءتها لاحقاً' : 'وضع الطالب في قائمة الانتظار إذا غادر مؤقتاً وسيعود لاستئناف قراءته لاحقاً';

  }

  const masterySub = document.getElementById('masterySubText');

  if (masterySub) {

    masterySub.textContent = `البرنامج يقيس نجاح ${isFem ? 'الطالبة بصحة أدائها وإتقانها' : 'الطالب بصحة أدائه وإتقانه'} للرواية والطريق واجتياز${isFem ? 'ها' : 'ه'} للمواضع المعروضة`;

  }

  

  const pillPass = document.getElementById('masteryPassedPillText');

  if (pillPass) {

    pillPass.textContent = isFem ? 'أُجيزت واجتازت الموضع بنجاح' : 'أُجيز واجتاز الموضع بنجاح';

  }

  

  const pillRevisit = document.getElementById('masteryRevisitPillText');

  if (pillRevisit) {

    pillRevisit.textContent = isFem ? 'تحتاج إلى إعادة العرض والتثبيت' : 'يحتاج إلى إعادة العرض والتثبيت';

  }

  // مزامنة أزرار الحضور الثلاثية بحسب الجنس

  const pillPresentText = document.getElementById('radioLabelPresent') || document.getElementById('labelPillPresentText');

  const pillExcusedText = document.getElementById('radioLabelExcused') || document.getElementById('labelPillExcusedText');

  const pillAbsentText = document.getElementById('radioLabelAbsent') || document.getElementById('labelPillAbsentText');

  if (pillPresentText) pillPresentText.textContent = isFem ? 'حاضرة' : 'حاضر';

  if (pillExcusedText) pillExcusedText.textContent = isFem ? 'مُعتَذِرة (عذر مسبق)' : 'مُعتَذِر (عذر مسبق)';

  if (pillAbsentText) pillAbsentText.textContent = isFem ? 'غائبة (بدون عذر)' : 'غائب (بدون عذر)';

  // مزامنة زر تعديل الطالب في البطاقة العلوية

  const editStudentBtn = document.getElementById('btnEditSessStudent');

  if (editStudentBtn) {

    editStudentBtn.style.removeProperty('display');

    editStudentBtn.style.display = 'inline-flex';

    editStudentBtn.classList.remove('hidden');

    if (student) {

      editStudentBtn.innerHTML = `<span>✏️ ${isFem ? 'تعديل الطالبة' : 'تعديل الطالب'}</span>`;

      editStudentBtn.title = isFem ? 'تعديل بيانات هذه الطالبة المختارة' : 'تعديل بيانات هذا الطالب المختار';

    } else {

      editStudentBtn.innerHTML = `<span>✏️ تعديل الطالب</span>`;

      editStudentBtn.title = 'تعديل بيانات الطالب المختار';

    }

  }

  // تم حذف مستطيل الطالب القارئ بناءً على اعتماد المجلس الهندسي وتوجيه المستخدم

}

window.applySessionFormGenderConcordance = applySessionFormGenderConcordance;

function updateTajweedNotesSheikhLabel(sheikhId) {

  const lbl = document.getElementById('tajweedErrorsAreaLabel');

  if (!lbl) return;

  const sheikh = (appState.sheikhs || []).find(s => s.id == sheikhId);

  lbl.innerHTML = `<strong>${GenderGrammar.sheikhNotesLabel(sheikh)}</strong>`;

}

window.updateTajweedNotesSheikhLabel = updateTajweedNotesSheikhLabel;

function onSheikhModalGenderChange() {

  const genderEl = document.getElementById('sheikhGender');

  const isFem = genderEl ? (genderEl.value === 'أنثى' || genderEl.value === 'شيخة') : false;

  const sheikhId = document.getElementById('sheikhId')?.value;

  const titleEl = document.getElementById('sheikhModalTitle');

  const subEl = document.getElementById('sheikhModalSub');

  const nameLbl = document.getElementById('sheikhNameLabel');

  const btnSave = document.getElementById('btnSaveSheikh');

  

  if (titleEl) {

    if (sheikhId) {

      titleEl.innerHTML = `<span>✏️</span> تعديل بيانات ${isFem ? 'الشيخة المقرئة' : 'الشيخ المقرئ'}`;

    } else {

      titleEl.innerHTML = `<span>🎙️</span> إضافة ${isFem ? 'شيخة مقرئة جديدة' : 'شيخ مقرئ جديد'}`;

    }

  }

  if (subEl) {

    subEl.textContent = `تسجيل بيانات ${isFem ? 'الشيخة المقرئة' : 'الشيخ المقرئ'} والقراءات والأسانيد المعتمدة بالمقرأة`;

  }

  if (nameLbl) {

    nameLbl.textContent = `الاسم الكامل ${isFem ? 'للشيخة المقرئة' : 'للشيخ المقرئ'}:`;

  }

  if (btnSave && !sheikhId) {

    btnSave.textContent = `💾 حفظ بيانات ${isFem ? 'الشيخة المقرئة' : 'الشيخ المقرئ'}`;

  }

}

window.onSheikhModalGenderChange = onSheikhModalGenderChange;

let appState = {

  sessionFormDirtyByUserInput: false,

  students: [],

  deletedStudents: [],

  ijazahTypeTemplates: [],

  ijazahConditionsTemplates: [],

  tajweedRules: [],

  surahs: [],

  surahsInfo: [],
  performanceGrades: [],

  currentAyahData: null,

  lastRecitationData: null,

  currentProfileStudentId: null,

  activeScreen: 'screen-sessions',

  sheikhs: [],

  selectedSheikhId: null,

  waitingQueue: [],

  activeSessionStudentId: null,

  pendingUnsavedAction: null,

  appointments: [],

  selectedAppointmentDate: null,

  activeAppointmentId: null,

  qiraatReference: null,

  editingAppointmentId: null,

  confirmedReadingMode: 'القراءة نظراً من المصحف',

  pendingReadingMode: null,

  duplicateSessionId: null,

  pendingDeleteSessionId: null

};

window.appState = appState;

// غلاف fetch الموحد لحقن المقرئ النشط تلقائياً في كافة طلبات API وضمان عزل خصوصية الحلقات
const _nativeFetch = window.fetch;
window.fetch = function(url, options = {}) {
  try {
    const urlStr = (typeof url === 'string') ? url : (url && url.url ? url.url : '');
    if (urlStr && (urlStr.startsWith('/api/') || urlStr.includes('/api/'))) {
      options = options || {};
      const activeSh = appState.activeSheikhId || (document.getElementById('sessSheikhSelect')?.value) || (document.getElementById('headerSheikhSelect')?.value);
      if (activeSh) {
        if (!options.headers) {
          options.headers = {};
        }
        if (options.headers instanceof Headers) {
          if (!options.headers.has('X-Active-Sheikh-Id')) {
            options.headers.set('X-Active-Sheikh-Id', String(activeSh));
          }
        } else if (typeof options.headers === 'object') {
          if (!options.headers['X-Active-Sheikh-Id']) {
            options.headers['X-Active-Sheikh-Id'] = String(activeSh);
          }
        }
      }
    }
  } catch (e) {
    console.warn('Fetch header injection error:', e);
  }
  return _nativeFetch.call(this, url, options);
};

// صفحات بداية أرباع القرآن الكريم الـ 240 في مصحف المدينة النبوية (604 صفحات)

const RUB_START_PAGES = [

  1, 5, 7, 9, 11, 14, 17, 19, 22, 24, 27, 29, 32, 34, 37, 39,

  42, 44, 46, 49, 51, 54, 56, 59, 62, 64, 67, 69, 72, 74, 77, 79,

  82, 84, 87, 89, 92, 94, 97, 100, 102, 104, 106, 109, 112, 114, 117, 119,

  121, 124, 126, 129, 132, 134, 137, 140, 142, 144, 146, 148, 151, 154, 156, 158,

  162, 164, 167, 170, 173, 175, 177, 179, 182, 184, 187, 189, 192, 194, 196, 199,

  201, 204, 206, 209, 212, 214, 217, 219, 222, 224, 226, 228, 231, 233, 236, 238,

  242, 244, 247, 249, 252, 254, 256, 259, 262, 264, 267, 270, 272, 275, 277, 280,

  282, 284, 287, 289, 292, 295, 297, 299, 302, 304, 306, 309, 312, 315, 317, 319,

  322, 324, 326, 329, 332, 334, 336, 339, 342, 344, 347, 350, 352, 354, 356, 359,

  362, 364, 367, 369, 371, 374, 377, 379, 382, 384, 386, 389, 392, 394, 396, 399,

  402, 404, 407, 410, 413, 415, 418, 420, 422, 425, 426, 429, 431, 433, 436, 439,

  442, 444, 446, 449, 451, 454, 456, 459, 462, 464, 467, 469, 472, 474, 477, 479,

  482, 484, 486, 488, 491, 493, 496, 499, 502, 505, 507, 510, 513, 515, 517, 519,

  522, 524, 526, 529, 531, 534, 536, 539, 542, 544, 547, 550, 553, 554, 558, 560,

  562, 564, 566, 569, 572, 575, 577, 579, 582, 585, 587, 589, 591, 594, 596, 599

];

// صفحات بداية الأجزاء الـ 30

const JUZ_START_PAGES = [

  1, 22, 42, 62, 82, 102, 122, 142, 162, 182,

  202, 222, 242, 262, 282, 302, 322, 342, 362, 382,

  402, 422, 442, 462, 482, 502, 522, 542, 562, 582

];

function calculateJuzAndRub(pageNumber) {

  if (!pageNumber || pageNumber < 1) return { juz: null, rub: null, quarter: null };

  const page = Math.min(604, Math.max(1, parseInt(pageNumber)));

  let quarter = 1;

  for (let i = 0; i < RUB_START_PAGES.length; i++) {

    if (page >= RUB_START_PAGES[i]) {

      quarter = i + 1;

    } else {

      break;

    }

  }

  const juz = Math.floor((quarter - 1) / 8) + 1;

  const rub = ((quarter - 1) % 8) + 1;

  return { juz, rub, quarter };

}

// تهيئة التطبيق عند تحميل الصفحة

document.addEventListener('DOMContentLoaded', async () => {

  // ضبط التاريخ الافتراضي لليوم

  const _dNow = new Date(); const today = `${_dNow.getFullYear()}-${String(_dNow.getMonth() + 1).padStart(2, '0')}-${String(_dNow.getDate()).padStart(2, '0')}`;

  // ضبط طريقة القراءة الافتراضية إلى نظراً من المصحف

  const rNadharInit = document.getElementById('sessReadingModeNadhar');

  if (rNadharInit) rNadharInit.checked = true;

  const rGhaybInit = document.getElementById('sessReadingModeGhayb');

  if (rGhaybInit) rGhaybInit.checked = false;

  appState.confirmedReadingMode = 'القراءة نظراً من المصحف';

  const sessDateInput = document.getElementById('sessDate');

  if (sessDateInput) {

    sessDateInput.value = today;

    updateSessDateBadge();

  }

  const absenceDateInput = document.getElementById('absenceActionDate');

  if (absenceDateInput) {

    absenceDateInput.value = today;

  }

  // إعداد مستمعات الأحداث

  initNavigation();

  initSessionFormEvents();

  initStudentModalEvents();

  initIjazahModalEvents();

  initEditSessionModalEvents();

  initSheikhModalEvents();

  initAyahPopoverSystem();

  // تفعيل شريط اليوم والتاريخ والوقت الحي المتزامن ثانية بثانية

  initLiveDateTimeTicker();

  initSidebarHeightSync();

  // تحميل البيانات الأساسية بنظام التوازي الفوري السريع (Non-blocking Parallel Hydration)
  // 1. المسار الحرج الفوري: السور والشيوخ والبيانات التأسيسية للشاشة الحالية
  await Promise.allSettled([
    loadSurahs(),
    loadPerformanceGrades(),
    loadSheikhs(),
    loadTajweedRules(),
    loadQuickTajweedChips(),
    loadAbsenceReasons()
  ]);

  applyStudentColumnsVisibility();

  // 2. تحميل تكميلي في الخلفية بالتوازي دون تعطيل تفاعلية المستخدم أو تجميد الشاشة
  Promise.allSettled([
    loadStudents(),
    loadDeletedStudents(),
    loadGlobalStats(),
    loadRecentSessions().then(() => {
      if (typeof updateRecentSessionsFilterCounts === 'function') updateRecentSessionsFilterCounts();
      if (typeof renderRecentSessionsList === 'function') renderRecentSessionsList();
    }),
    loadQiraatReference(),
    loadIjazahTemplates()
  ]);

  // إعداد تاريخ المواعيد
  const apptDateInput = document.getElementById('appointmentDateFilter');
  if (apptDateInput) {
    apptDateInput.value = today;
  }

  renderEncyclopedia();

  if (typeof initAlbahesTypography === 'function') initAlbahesTypography();

  // تحميل واستعراض قائمة الانتظار المحفوظة

  try {

    appState.waitingQueue = JSON.parse(localStorage.getItem('sessionWaitingQueue') || '[]');

  } catch(e) {

    appState.waitingQueue = [];

  }

  renderWaitingQueue();

  // تهيئة نظام التلاوة والإقراء (الرواية | القراءة | الجمع)

  if (typeof initQiraatControls === 'function') {

    initQiraatControls();

  }

  // تصفير وتفريغ كافة الحقول بما فيها حقل الشيخ عند تشغيل البرنامج
  localStorage.removeItem('preferredSheikhId');
  sessionStorage.removeItem('activeSheikhId');
  appState.activeSheikhId = null;
  appState.activeSessionStudentId = null;
  if (typeof resetSessionFormToInitialDefault === 'function') {
    await resetSessionFormToInitialDefault(false, false);
  }

  // تنبيه عند محاولة إغلاق أو تحديث الصفحة أثناء وجود بيانات جلسة غير محفوظة

  window.addEventListener('beforeunload', (e) => {
    // تخطٍ فوري وإغلاق صامت إذا كانت المنظومة في حالة الإغلاق النهائي
    if (window.isSystemShuttingDown || document.getElementById('systemShutdownOverlay')?.style.display === 'flex') {
      delete e.returnValue;
      return;
    }

    if (appState.activeScreen === 'screen-sessions' && typeof hasUnsavedSessionChanges === 'function' && hasUnsavedSessionChanges()) {
      e.preventDefault();
      e.returnValue = 'توجد بيانات تسميع مسجلة للطالب لم يتم حفظها بعد، هل أنت متأكد من رغبتك في المغادرة؟';
      return e.returnValue;
    }
  });

  // دعم الانتقال المباشر عبر وسم الرابط (Hash Navigation)

  if (window.location.hash) {

    const hashScreen = window.location.hash.replace('#', '');

    if (document.getElementById(hashScreen)) {

      switchScreen(hashScreen);

    }

  }

});

/* =========================================================

   1. التنقل بين الشاشات والتبويبات

   ========================================================= */

function initNavigation() {

  const tabs = document.querySelectorAll('.nav-tab[data-screen]');

  tabs.forEach(tab => {

    tab.addEventListener('click', () => {

      const targetScreen = tab.dataset.screen;

      if (targetScreen) {

        switchScreen(targetScreen);

      }

    });

  });

}

function switchToDeletedStudentsScreen() {

  switchScreen('screen-deleted-students');

}

function switchAcademicTab(subTab) {

  const validTabs = ['dossier', 'appointments', 'absence', 'report', 'ijazahs'];

  const chosenTab = validTabs.includes(subTab) ? subTab : 'dossier';

  appState.activeAcademicTab = chosenTab;

  try {

    localStorage.setItem('tibyan_active_academic_tab', chosenTab);

  } catch(e) {}

  const tabBtns = {

    'dossier': document.getElementById('tabAcademicDossier'),

    'appointments': document.getElementById('tabAcademicAppointments'),

    'absence': document.getElementById('tabAcademicAbsence'),

    'report': document.getElementById('tabAcademicReport'),

    'ijazahs': document.getElementById('tabAcademicIjazahs')

  };

  const panes = {

    'dossier': document.getElementById('paneAcademicDossier'),

    'appointments': document.getElementById('paneAcademicAppointments'),

    'absence': document.getElementById('paneAcademicAbsence'),

    'report': document.getElementById('paneAcademicReport'),

    'ijazahs': document.getElementById('paneAcademicIjazahs')

  };

  validTabs.forEach(key => {

    if (tabBtns[key]) {

      const isActive = (key === chosenTab);

      tabBtns[key].classList.toggle('active', isActive);

      tabBtns[key].setAttribute('aria-selected', isActive ? 'true' : 'false');

    }

    if (panes[key]) {

      const isActive = (key === chosenTab);

      panes[key].style.display = isActive ? 'block' : 'none';

      panes[key].classList.toggle('active', isActive);

    }

  });

  // Lazy-load data for the active tab

  if (chosenTab === 'appointments') {

    if (typeof loadAppointments === 'function') {

      const apptDateInput = document.getElementById('appointmentDateFilter');

      const curDate = apptDateInput?.value || new Date().toISOString().split('T')[0];

      loadAppointments(curDate);

    }

  } else if (chosenTab === 'report') {

    if (typeof loadAttendanceReport === 'function') {

      loadAttendanceReport(50);

    }

  } else if (chosenTab === 'ijazahs') {

    if (typeof loadIjazahs === 'function') {

      loadIjazahs();

    }

  } else if (chosenTab === 'dossier') {
    const activeSheikh = appState.activeSheikhId || (document.getElementById('sessSheikhSelect') ? document.getElementById('sessSheikhSelect').value : null);
    if (activeSheikh && typeof syncDossierStudentsWithActiveSheikh === 'function') {
      syncDossierStudentsWithActiveSheikh(activeSheikh, appState.currentProfileStudentId);
    } else {
      if (typeof syncDossierStudentsWithActiveSheikh === 'function') {
        syncDossierStudentsWithActiveSheikh(null);
      }
    }
  }

}

window.switchAcademicTab = switchAcademicTab;

function switchMembersTab(subTab) {

  const chosenTab = (subTab === 'sheikhs') ? 'sheikhs' : 'students';

  appState.activeMembersTab = chosenTab;

  try {

    localStorage.setItem('tibyan_active_members_tab', chosenTab);

  } catch(e) {}

  const targetScreen = (chosenTab === 'sheikhs') ? 'screen-sheikhs' : 'screen-students';

  if (appState.activeScreen !== targetScreen) {

    switchScreen(targetScreen);

  } else {

    if (chosenTab === 'students') {

      loadStudents();

    } else {

      loadSheikhs();

    }

  }

}

function switchScreen(screenId, forceSwitch = false) {

  if (!screenId) return;

  let targetScreen = screenId;

  let targetSubTab = null;

  let targetAcademicTab = null;

  let targetSectionToScroll = null;

  // توجيه تلقائي متوافق مع المسميات السابقة وتوحيد الأقسام تحت الشؤون التعليمية

  if (screenId === 'screen-members') {

    targetScreen = (targetSubTab === 'sheikhs') ? 'screen-sheikhs' : 'screen-students';

  } else if (screenId === 'screen-appointments') {

    targetScreen = 'screen-profile';

    targetAcademicTab = 'appointments';

  } else if (screenId === 'screen-attendance') {

    targetScreen = 'screen-profile';

    targetAcademicTab = 'report';

  } else if (screenId === 'screen-absence') {

    targetScreen = 'screen-profile';

    targetAcademicTab = 'absence';

  } else if (screenId === 'screen-ijazah') {

    targetScreen = 'screen-profile';

    targetAcademicTab = 'ijazahs';

  }

  // التحقق من وجود بيانات غير محفوظة عند محاولة مغادرة شاشة تسجيل الجلسة

  if (!forceSwitch && appState.activeScreen === 'screen-sessions' && targetScreen !== 'screen-sessions') {

    if (typeof hasUnsavedSessionChanges === 'function' && hasUnsavedSessionChanges()) {

      openUnsavedWarningModal({

        type: 'switch_screen',

        targetScreen: targetScreen,

        targetSubTab: targetSubTab

      });

      return;

    }

  }

  appState.activeScreen = targetScreen;

  

  // 1. التبديل البصري الفوري للشاشات والتبويبات (Instant Visual Switch - 0ms delay)

  document.querySelectorAll('.nav-tab[data-screen]').forEach(t => {

    const isMatched = (t.dataset.screen === targetScreen);

    t.classList.toggle('active', isMatched);

  });

  document.querySelectorAll('.screen-view').forEach(s => {

    s.classList.toggle('active', s.id === targetScreen);

  });

  if (targetScreen === 'screen-students') {

    const secStudents = document.getElementById('sectionManageStudents');

    if (secStudents) secStudents.style.display = 'block';
    const filterSheikhSel = document.getElementById('filterStudentSheikhSelect');
    if (filterSheikhSel) {
      if (appState.activeSheikhId) {
        filterSheikhSel.value = String(appState.activeSheikhId);
      } else {
        filterSheikhSel.value = '';
      }
      if (typeof onFilterStudentSheikhChanged === 'function') {
        onFilterStudentSheikhChanged();
      } else if (typeof filterStudents === 'function') {
        filterStudents();
      }
    }

  } else if (targetScreen === 'screen-sheikhs') {

    const secSheikhs = document.getElementById('sectionManageSheikhs');

    if (secSheikhs) secSheikhs.style.display = 'block';

  } else if (targetScreen === 'screen-profile') {

    if (targetAcademicTab) {

      switchAcademicTab(targetAcademicTab);

    } else {

      let savedAcademicTab = 'dossier';

      try {

        savedAcademicTab = localStorage.getItem('tibyan_active_academic_tab') || 'dossier';

      } catch(e) {}

      switchAcademicTab(appState.activeAcademicTab || savedAcademicTab || 'dossier');

    }

  }

  // 2. معالجة وتحديث البيانات في الخلفية بدون حجز الواجهة أو تجميد التصفح

  setTimeout(() => {

    if (targetScreen === 'screen-students') {

      if (!appState.students || appState.students.length === 0) {

        loadStudents();

      }

    } else if (targetScreen === 'screen-sheikhs') {

      if (!appState.sheikhs || appState.sheikhs.length === 0) {

        loadSheikhs();

      }

    }

    if (targetScreen === 'screen-deleted-students') {

      loadDeletedStudents();

    }

    

    if (targetScreen === 'screen-sessions') {

      loadRecentSessions();

      const activeSheikhId = (document.getElementById('sessSheikhSelect')?.value) || appState.activeSheikhId;

      if (activeSheikhId && typeof syncSessionStudentsWithActiveSheikh === 'function') {

        const sessSheikh = document.getElementById('sessSheikhSelect');

        if (sessSheikh && !sessSheikh.value) sessSheikh.value = String(activeSheikhId);

        syncSessionStudentsWithActiveSheikh(activeSheikhId, appState.activeSessionStudentId);

      }

      setTimeout(syncSidebarHeight, 50);

    }

    if (targetScreen === 'screen-profile') {

      if (targetAcademicTab) {

        switchAcademicTab(targetAcademicTab);

      } else {

        let savedAcademicTab = 'dossier';

        try {

          savedAcademicTab = localStorage.getItem('tibyan_active_academic_tab') || 'dossier';

        } catch(e) {}

        switchAcademicTab(appState.activeAcademicTab || savedAcademicTab || 'dossier');

      }

      if (targetSectionToScroll) {

        setTimeout(() => scrollToProfileSection(targetSectionToScroll), 80);

      }

    }

  }, 10);

}

function scrollToProfileSection(sectionId, clickedBtn = null) {

  let mappedTab = 'dossier';

  if (sectionId === 'todayAppointmentsSection') mappedTab = 'appointments';

  else if (sectionId === 'weekdayAbsenceSection') mappedTab = 'absence';

  else if (sectionId === 'attendanceReportSection') mappedTab = 'report';

  else if (sectionId === 'ijazahRegistrySection') mappedTab = 'ijazahs';

  else if (sectionId === 'profileContentArea') mappedTab = 'dossier';

  switchAcademicTab(mappedTab);

}

window.switchMembersTab = switchMembersTab;

window.scrollToProfileSection = scrollToProfileSection;

/* =========================================================

   2. تحميل البيانات المرجعية (أحكام التجويد والسور)

   ========================================================= */

async function loadTajweedRules() {

  try {

    const res = await fetch('/api/tajweed/rules');

    if (res.ok) {

      appState.tajweedRules = await res.json();

      populateTajweedDropdown(appState.tajweedRules);

    }

  } catch (err) {

    console.error('خطأ في تحميل أحكام التجويد:', err);

  }

}

async function loadSurahs() {

  try {

    const res = await fetch('/api/quran/divisions/surahs');

    if (res.ok) {

      appState.surahsInfo = await res.json();

      appState.surahs = appState.surahsInfo.map(s => s.name);

    } else {

      const fallbackRes = await fetch('/api/quran/surahs');

      if (fallbackRes.ok) {

        appState.surahs = await fallbackRes.json();

      }

    }

    ['sessSurah', 'editSessionSurah', 'sessRevisitSurah'].forEach(selectId => {

      const select = document.getElementById(selectId);

      if (select) {

        select.innerHTML = '<option value="">-- اختر السورة --</option>';

        appState.surahs.forEach((surah, idx) => {

          const opt = document.createElement('option');

          opt.value = surah;

          opt.textContent = `${idx + 1}. سورة ${surah}`;

          select.appendChild(opt);

        });

      }

    });

    ['sessToSurah', 'editSessionToSurah'].forEach(selectId => {

      const select = document.getElementById(selectId);

      if (select) {

        select.innerHTML = '<option value="">-- نفس السورة --</option>';

        appState.surahs.forEach((surah, idx) => {

          const opt = document.createElement('option');

          opt.value = surah;

          opt.textContent = `${idx + 1}. سورة ${surah}`;

          select.appendChild(opt);

        });

      }

    });

  } catch (err) {

    console.error('خطأ في تحميل السور:', err);

  }

}

/* =========================================================

   3. المنطق الذكي للقائمة المنسدلة وصندوق أخطاء التجويد

   ========================================================= */

function populateTajweedDropdown(categories) {

  initTajweedPickerCollapse();

  const select = document.getElementById('tajweedDropdownSelect');

  if (!select) return;

  select.innerHTML = '<option value="">-- اضغط هنا لاختيار حكم تجويدي لإضافته للملاحظات --</option>';

  categories.forEach(cat => {

    const optgroup = document.createElement('optgroup');

    optgroup.label = cat.category_name;

    

    cat.rules.forEach(rule => {

      const option = document.createElement('option');

      option.value = rule.name;

      option.textContent = `${rule.name} (${rule.details})`;

      optgroup.appendChild(option);

    });

    select.appendChild(optgroup);

  });

  // إضافة مستمع التغيير: عند اختيار أي حكم يتم إلحاقه تلقائياً بالنص

  select.addEventListener('change', (e) => {

    const selectedRule = e.target.value;

    if (selectedRule) {

      appendTajweedRule(selectedRule);

      // إعادة التعيين للخيار الأول ليتمكن المستخدم من إعادة الاختيار بكل سهولة

      select.selectedIndex = 0;

    }

  });

  // تصفية سريعة للأحكام

  const searchInput = document.getElementById('ruleQuickSearch');

  if (searchInput) {

    searchInput.addEventListener('input', (e) => {

      const query = e.target.value.trim().toLowerCase();

      const options = select.querySelectorAll('option');

      options.forEach(opt => {

        if (!opt.value) return;

        const text = opt.textContent.toLowerCase();

        opt.style.display = text.includes(query) ? '' : 'none';

      });

    });

  }

}

/**

 * إلحاق الحكم التجويدي المختار في حقل النص الذكي مفصولاً بفاصلة

 */

function appendTajweedRule(ruleName) {

  const textarea = document.getElementById('tajweedErrorsArea');

  if (!textarea || !ruleName) return;

  let currentVal = textarea.value.trim();

  // فحص ما إذا كان الحكم مضافاً بالفعل لمنع التكرار المباشر إن أمكن

  if (currentVal.length === 0) {

    textarea.value = ruleName;

  } else {

    // إضافة فاصلة إن لم تكن موجودة بالفعل

    if (!currentVal.endsWith('،') && !currentVal.endsWith(',')) {

      textarea.value = currentVal + '، ' + ruleName;

    } else {

      textarea.value = currentVal + ' ' + ruleName;

    }

  }

  // تركيز المؤشر وتمرير النص للأسفل

  textarea.focus();

  textarea.scrollTop = textarea.scrollHeight;

  showToast(`تمت إضافة الحكم: ${ruleName}`, 'success');

}

function clearTajweedArea() {

  const textarea = document.getElementById('tajweedErrorsArea');

  if (textarea) {

    textarea.value = '';

    showToast('تم مسح حقل الملاحظات', 'info');

  }

}

/* =========================================================

   3.1 إدارة مستطيلات الأحكام التجويدية السريعة القابلة للتخصيص

   ========================================================= */

appState.quickTajweedChips = [];

async function loadQuickTajweedChips() {

  try {

    const res = await fetch('/api/quick-tajweed-chips');

    if (res.ok) {

      appState.quickTajweedChips = await res.json();

      renderQuickTajweedChips(appState.quickTajweedChips);

      renderQuickChipsModalList(appState.quickTajweedChips);

    }

  } catch (err) {

    console.error('Error loading quick tajweed chips:', err);

  }

}

function renderQuickTajweedChips(chips) {

  const container = document.getElementById('quickTajweedChipsContainer');

  if (!container) return;

  if (!chips || chips.length === 0) {

    container.innerHTML = `

      <span style="font-size: 0.8rem; color: #94a3b8;">لا توجد مستطيلات أحكام حالياً.</span>

      <button type="button" class="btn-chip btn-chip-add" onclick="openAddQuickChipModal()" title="إضافة مستطيل جديد">➕ إضافة حكم جديد</button>

    `;

    return;

  }

  let html = '';

  chips.forEach(chip => {

    const safeRule = escapeHtml(chip.rule_text);

    const safeName = escapeHtml(chip.display_name);

    const textToCheck = ((chip.rule_text || '') + ' ' + (chip.display_name || '') + ' ' + (chip.category || '')).toLowerCase();

    const isJali = textToCheck.includes('جلي') || textToCheck.includes('حركة') || textToCheck.includes('إبدال') || textToCheck.includes('تشكيل') || textToCheck.includes('حذف') || textToCheck.includes('زيادة');

    const chipClass = isJali ? 'btn-chip chip-lahn-jali' : 'btn-chip chip-lahn-khafi';

    html += `<button type="button" class="${chipClass}" onclick="appendTajweedRule('${safeRule}')" title="${safeRule}">${safeName}</button>`;

  });

  html += `<button type="button" class="btn-chip btn-chip-add" onclick="openAddQuickChipModal()" title="إضافة مستطيل حكم أو خطأ تجويدي جديد">➕ إضافة حكم جديد</button>`;

  container.innerHTML = html;

}

function openManageQuickChipsModal() {

  cancelQuickChipEdit();

  renderQuickChipsModalList(appState.quickTajweedChips);

  const modal = document.getElementById('manageQuickChipsModal');

  if (modal) {

    modal.style.display = 'flex';

  initAlbahesTypography();

  }

}

function closeManageQuickChipsModal() {

  const modal = document.getElementById('manageQuickChipsModal');

  if (modal) {

    modal.style.display = 'none';

  }

  cancelQuickChipEdit();

}

function openAddQuickChipModal() {

  openManageQuickChipsModal();

  cancelQuickChipEdit();

  const nameInput = document.getElementById('quickChipDisplayName');

  if (nameInput) {

    setTimeout(() => nameInput.focus(), 100);

  }

}

function renderQuickChipsModalList(chips) {

  const countBadge = document.getElementById('quickChipsCountBadge');

  if (countBadge) {

    countBadge.innerText = (chips && chips.length) ? chips.length : 0;

  }

  const listContainer = document.getElementById('quickChipsModalList');

  if (!listContainer) return;

  if (!chips || chips.length === 0) {

    listContainer.innerHTML = `

      <div style="text-align: center; padding: 1.5rem; color: #94a3b8; font-size: 0.88rem;">

        لا توجد مستطيلات أحكام حالياً. يمكنك إضافة مستطيل جديد من النموذج أعلاه أو الضغط على "استعادة الأحكام الافتراضية".

      </div>

    `;

    return;

  }

  let html = '';

  chips.forEach(chip => {

    const safeName = escapeHtml(chip.display_name);

    const safeRule = escapeHtml(chip.rule_text);

    html += `

      <div class="quick-chip-manage-item" id="manageChipItem_${chip.id}">

        <span class="chip-preview-pill" title="الاسم الظاهر على الزر">${safeName}</span>

        <div class="chip-full-text" title="${safeRule}">

          <span style="color: #0f766e; font-weight: 600;">النص المدرج:</span> ${safeRule}

        </div>

        <div class="chip-item-actions">

          <button type="button" class="btn-chip-tool" onclick="editQuickChip(${chip.id})" title="تعديل هذا المستطيل">✏️ تعديل</button>

          <button type="button" class="btn-chip-tool btn-chip-tool-del" onclick="deleteQuickChip(${chip.id}, '${safeName}')" title="حذف هذا المستطيل">🗑️ حذف</button>

        </div>

      </div>

    `;

  });

  listContainer.innerHTML = html;

}

function editQuickChip(id) {

  const chip = (appState.quickTajweedChips || []).find(c => c.id === id);

  if (!chip) return;

  const idInput = document.getElementById('quickChipEditId');

  const nameInput = document.getElementById('quickChipDisplayName');

  const ruleInput = document.getElementById('quickChipRuleText');

  const heading = document.getElementById('quickChipFormHeading');

  const btnText = document.getElementById('btnSaveQuickChipText');

  const btnCancel = document.getElementById('btnCancelQuickChipEdit');

  if (idInput) idInput.value = chip.id;

  if (nameInput) nameInput.value = chip.display_name;

  if (ruleInput) ruleInput.value = chip.rule_text;

  if (heading) heading.innerHTML = `✏️ تعديل المستطيل: <span style="color:#0f766e;">«${escapeHtml(chip.display_name)}»</span>`;

  if (btnText) btnText.innerText = '💾 حفظ التعديلات';

  if (btnCancel) btnCancel.style.display = 'inline-block';

  if (nameInput) {

    nameInput.focus();

    nameInput.select();

  }

}

function cancelQuickChipEdit() {

  const form = document.getElementById('quickChipForm');

  if (form) form.reset();

  const idInput = document.getElementById('quickChipEditId');

  const heading = document.getElementById('quickChipFormHeading');

  const btnText = document.getElementById('btnSaveQuickChipText');

  const btnCancel = document.getElementById('btnCancelQuickChipEdit');

  if (idInput) idInput.value = '';

  if (heading) heading.innerText = '➕ إضافة مستطيل حكم / خطأ تجويدي جديد:';

  if (btnText) btnText.innerText = '➕ حفظ وإضافة المستطيل';

  if (btnCancel) btnCancel.style.display = 'none';

}

async function saveQuickChip(e) {

  if (e) e.preventDefault();

  const id = document.getElementById('quickChipEditId')?.value;

  const displayName = document.getElementById('quickChipDisplayName')?.value?.trim();

  const ruleText = document.getElementById('quickChipRuleText')?.value?.trim();

  if (!displayName || !ruleText) {

    showToast('يرجى ملء اسم المستطيل ونص الحكم بالكامل', 'warning');

    return;

  }

  try {

    if (id) {

      // Update existing chip

      const res = await fetch(`/api/quick-tajweed-chips/${id}`, {

        method: 'PUT',

        headers: { 'Content-Type': 'application/json' },

        body: JSON.stringify({ display_name: displayName, rule_text: ruleText })

      });

      if (res.ok) {

        showToast(`تم تعديل المستطيل "${displayName}" بنجاح`, 'success');

        cancelQuickChipEdit();

        await loadQuickTajweedChips();

      } else {

        const err = await res.json();

        showToast(err.detail || 'حدث خطأ أثناء تعديل المستطيل', 'error');

      }

    } else {

      // Add new chip

      const res = await fetch('/api/quick-tajweed-chips', {

        method: 'POST',

        headers: { 'Content-Type': 'application/json' },

        body: JSON.stringify({ display_name: displayName, rule_text: ruleText })

      });

      if (res.ok) {

        showToast(`تمت إضافة المستطيل "${displayName}" بنجاح`, 'success');

        cancelQuickChipEdit();

        await loadQuickTajweedChips();

      } else {

        const err = await res.json();

        showToast(err.detail || 'حدث خطأ أثناء إضافة المستطيل', 'error');

      }

    }

  } catch (err) {

    console.error('Error saving quick chip:', err);

    showToast('حدث خطأ في الاتصال بالخادم', 'error');

  }

}

async function deleteQuickChip(id, name) {

  if (!confirm(`هل أنت متأكد من حذف المستطيل "${name}" نهائياً من شريط الأحكام السريعة؟`)) {

    return;

  }

  try {

    const res = await fetch(`/api/quick-tajweed-chips/${id}`, {

      method: 'DELETE'

    });

    if (res.ok) {

      showToast(`تم حذف المستطيل "${name}" بنجاح`, 'info');

      const editId = document.getElementById('quickChipEditId')?.value;

      if (editId && parseInt(editId) === parseInt(id)) {

        cancelQuickChipEdit();

      }

      await loadQuickTajweedChips();

    } else {

      const err = await res.json();

      showToast(err.detail || 'حدث خطأ أثناء حذف المستطيل', 'error');

    }

  } catch (err) {

    console.error('Error deleting quick chip:', err);

    showToast('حدث خطأ في الاتصال بالخادم', 'error');

  }

}

async function resetQuickChips() {

  if (!confirm('هل تريد بالتأكيد استعادة مستطيلات الأحكام السريعة العشرة الأصلية والافتراضية؟ سيتم استبدال أي تعديلات بتوليفة المصنع.')) {

    return;

  }

  try {

    const res = await fetch('/api/quick-tajweed-chips/reset', {

      method: 'POST'

    });

    if (res.ok) {

      showToast('تمت استعادة مستطيلات الأحكام الافتراضية بنجاح', 'success');

      cancelQuickChipEdit();

      await loadQuickTajweedChips();

    } else {

      showToast('حدث خطأ أثناء استعادة الأحكام الافتراضية', 'error');

    }

  } catch (err) {

    console.error('Error resetting quick chips:', err);

    showToast('حدث خطأ في الاتصال بالخادم', 'error');

  }

}

/* =========================================================

   4. إدارة الطلاب (Students Management)

   ========================================================= */

async function loadStudents(sheikhId = null) {

  try {

    const targetSheikh = sheikhId || appState.activeSheikhId || document.getElementById('sessSheikhSelect')?.value || document.getElementById('headerSheikhSelect')?.value;

    const url = targetSheikh ? `/api/students?sheikh_id=${encodeURIComponent(targetSheikh)}` : '/api/students';

    const res = await fetch(url);

    if (res.ok) {

      const rawStudents = await res.json();

      // حماية دفاعية لمنع أي تكرار برمجياً بناءً على معرّف الطالب

      const uniqueStudents = [];

      const seenIds = new Set();

      for (const s of (rawStudents || [])) {

        if (s && s.id && !seenIds.has(s.id)) {

          seenIds.add(s.id);

          uniqueStudents.push(s);

        }

      }

      appState.students = uniqueStudents;

      renderStudentsTable(appState.students);

      applyStudentColumnsVisibility();

      populateStudentSelectors(appState.students);

      const badgeStudents = document.getElementById('badgeStudentsTabCount');

      if (badgeStudents) badgeStudents.textContent = appState.students.length;

    }

  } catch (err) {

    console.error('خطأ في تحميل الطلاب:', err);

  }

}

function populateStudentSelectors(students) {
  const sessSelect = document.getElementById('sessStudentSelect');
  const profSelect = document.getElementById('profileStudentSelect');
  const attSelect = document.getElementById('attFilterStudent');
  const ijSelect = document.getElementById('modalIjazahStudentId');
  const apptSelect = document.getElementById('appointmentModalStudentId');

  const activeSheikh = (document.getElementById('sessSheikhSelect') ? document.getElementById('sessSheikhSelect').value : null) || appState.activeSheikhId;
  const numericSheikh = activeSheikh ? parseInt(activeSheikh) : null;

  // إذا لم يكن هناك مقرئ محدد أو مفعل، نقفل كافة قوائم الطلاب ونعرض رسالة التوجيه
  if (!numericSheikh) {
    if (sessSelect) {
      sessSelect.innerHTML = '<option value="">-- يرجى اختيار المقرئ أولاً --</option>';
      sessSelect.value = '';
      sessSelect.disabled = true;
    }
    if (profSelect) {
      if (typeof syncDossierStudentsWithActiveSheikh === 'function') {
        syncDossierStudentsWithActiveSheikh(null);
      } else {
        profSelect.innerHTML = '<option value="">-- يرجى اختيار المقرئ أولاً --</option>';
        profSelect.value = '';
        profSelect.disabled = true;
      }
    }
    if (attSelect) {
      attSelect.innerHTML = '<option value="">-- يرجى اختيار المقرئ أولاً --</option>';
      attSelect.value = '';
    }
    if (ijSelect) {
      ijSelect.innerHTML = '<option value="">-- يرجى اختيار المقرئ أولاً --</option>';
      ijSelect.value = '';
    }
    if (apptSelect) {
      apptSelect.innerHTML = '<option value="">-- يرجى اختيار المقرئ أولاً --</option>';
      apptSelect.value = '';
    }
    return;
  }

  // تم تفعيل واختيار المقرئ -> ترشيح وحصر الطلاب المسندين لهذا المقرئ فقط
  const myStudents = (students || []).filter(s => parseInt(s.assigned_sheikh_id) === numericSheikh);

  const males = myStudents.filter(s => !GenderGrammar.isFemaleStudent(s));
  const females = myStudents.filter(s => GenderGrammar.isFemaleStudent(s));

  const buildOptions = (studentList, showBadge = true, minimal = false, includeCode = false) => {
    return studentList.map(s => {
      if (minimal) {
        return `<option value="${s.id}">${s.name}</option>`;
      }
      const excuseTag = s.standing_excuse_type === 'permanent' ? ' [🛡️ عذر دائم]' : (s.standing_excuse_type === 'until_next_session' ? ' [⏳ عذر مؤقت]' : '');
      const nickStr = s.nickname ? ` (${s.nickname})` : '';
      const natStr = s.nationality ? ` - ${s.nationality}` : '';
      const attendBadge = showBadge ? ` — [${s.present_count || 0} حضور / ${s.total_sessions || 0} جلسة]` : '';
      return `<option value="${s.id}">${s.name}${nickStr}${excuseTag}${attendBadge}${natStr}</option>`;
    }).join('');
  };

  const groupHtml = (emptyText, minimal = false, includeCode = true) => {
    let html = `<option value="">${emptyText}</option>`;
    if (males.length > 0) {
      html += `<optgroup label="👨 الطلاب (مرتبون حسب الأكثر نشاطاً وحضوراً)">${buildOptions(males, true, minimal, includeCode)}</optgroup>`;
    }
    if (females.length > 0) {
      html += `<optgroup label="👩 الطالبات (مرتبات حسب الأكثر نشاطاً وحضوراً)">${buildOptions(females, true, minimal, includeCode)}</optgroup>`;
    }
    return html;
  };

  if (sessSelect) {
    if (typeof syncSessionStudentsWithActiveSheikh === 'function') {
      syncSessionStudentsWithActiveSheikh(numericSheikh, sessSelect.value || appState.activeSessionStudentId);
    } else {
      sessSelect.disabled = false;
      sessSelect.innerHTML = groupHtml('-- اختر الطالب --', true, false);
    }
  }

  if (profSelect) {
    if (typeof syncDossierStudentsWithActiveSheikh === 'function') {
      syncDossierStudentsWithActiveSheikh(numericSheikh, appState.currentProfileStudentId);
    } else {
      profSelect.disabled = false;
      profSelect.innerHTML = groupHtml('-- اختر طالباً لعرض ملفه --');
    }
  }

  if (attSelect) {
    let attHtml = '<option value="">جميع طلاب المقرئ النشط</option>';
    if (males.length > 0) {
      attHtml += `<optgroup label="👨 الطلاب">${buildOptions(males, false)}</optgroup>`;
    }
    if (females.length > 0) {
      attHtml += `<optgroup label="👩 الطالبات">${buildOptions(females, false)}</optgroup>`;
    }
    attSelect.innerHTML = attHtml;
  }

  if (ijSelect) {
    ijSelect.innerHTML = groupHtml('-- اختر الطالب لمنحه الإجازة --', true);
  }

  if (apptSelect) {
    apptSelect.innerHTML = groupHtml('-- اختر الطالب لحجز الموعد --', true);
  }
}

/* =========================================================

   إدارة أعمدة جدول الطلاب (إظهار / إخفاء وتخصيص العرض)

   ========================================================= */

const STUDENT_COLUMNS_CONFIG = {

  seq: { label: '# (التسلسل)', defaultVisible: true },

  student_number: { label: 'الرقم الشخصي', defaultVisible: true },

  circle_track: { label: 'الحلقة والدرس', defaultVisible: true },

  name: { label: 'الاسم الكامل', defaultVisible: true },

  nickname: { label: 'الكنية / اللقب', defaultVisible: true },

  gender: { label: 'الصفة', defaultVisible: true },

  enrollment_date: { label: 'تاريخ الانتساب', defaultVisible: true },

  nationality: { label: 'الجنسية', defaultVisible: true },

  country: { label: 'بلد الإقامة', defaultVisible: false },

  address: { label: 'عنوان الإقامة', defaultVisible: false },

  dob: { label: 'تاريخ الميلاد', defaultVisible: false },

  phone: { label: 'الهاتف', defaultVisible: false },

  total_sessions: { label: 'إجمالي الجلسات', defaultVisible: true },

  ijazah_count: { label: 'الإجازات', defaultVisible: true },

  actions: { label: 'الإجراءات', defaultVisible: true }

};

const STORAGE_KEY_STUDENT_COLS = 'tibyan_student_visible_columns';

function getStudentVisibleColumns() {

  try {

    const saved = localStorage.getItem(STORAGE_KEY_STUDENT_COLS);

    if (saved) {

      const parsed = JSON.parse(saved);

      if (parsed && typeof parsed === 'object') {

        return parsed;

      }

    }

  } catch (e) {

    console.error('Error reading saved student columns:', e);

  }

  const defaults = {};

  for (const [key, cfg] of Object.entries(STUDENT_COLUMNS_CONFIG)) {

    defaults[key] = cfg.defaultVisible;

  }

  return defaults;

}

function saveStudentVisibleColumns(colsObj) {

  try {

    localStorage.setItem(STORAGE_KEY_STUDENT_COLS, JSON.stringify(colsObj));

  } catch (e) {

    console.error('Error saving student columns:', e);

  }

}

function applyStudentColumnsVisibility() {

  const visibleMap = getStudentVisibleColumns();

  const allKeys = Object.keys(STUDENT_COLUMNS_CONFIG);

  const hiddenSelectors = [];

  let visibleCount = 0;

  allKeys.forEach(colKey => {

    const isVisible = visibleMap[colKey] !== false;

    const chk = document.getElementById(`col_chk_${colKey}`);

    if (chk) {

      chk.checked = isVisible;

    }

    if (isVisible) {

      visibleCount++;

    } else {

      hiddenSelectors.push(`#studentsDataTable [data-col="${colKey}"]`);

    }

  });

  let styleEl = document.getElementById('studentColsVisibilityStyle');

  if (!styleEl) {

    styleEl = document.createElement('style');

    styleEl.id = 'studentColsVisibilityStyle';

    document.head.appendChild(styleEl);

  }

  if (hiddenSelectors.length > 0) {

    styleEl.textContent = `${hiddenSelectors.join(',\n')} { display: none !important; }`;

  } else {

    styleEl.textContent = '';

  }

  const counterEl = document.getElementById('studentVisibleColsCounter');

  if (counterEl) {

    counterEl.textContent = `(${visibleCount} من ${allKeys.length} معروض)`;

  }

}

function onStudentColumnToggle(colKey) {

  const chk = document.getElementById(`col_chk_${colKey}`);

  if (!chk) return;

  const visibleMap = getStudentVisibleColumns();

  visibleMap[colKey] = chk.checked;

  saveStudentVisibleColumns(visibleMap);

  applyStudentColumnsVisibility();

}

function toggleAllStudentColumns(showAll) {

  const visibleMap = {};

  for (const key of Object.keys(STUDENT_COLUMNS_CONFIG)) {

    visibleMap[key] = !!showAll;

  }

  saveStudentVisibleColumns(visibleMap);

  applyStudentColumnsVisibility();

}

function resetStudentColumnsToDefault() {

  const defaults = {};

  for (const [key, cfg] of Object.entries(STUDENT_COLUMNS_CONFIG)) {

    defaults[key] = cfg.defaultVisible;

  }

  saveStudentVisibleColumns(defaults);

  applyStudentColumnsVisibility();

  if (typeof showToast === 'function') {

    showToast('تمت استعادة الوضع الموصى به والمتوازن لأعمدة جدول الطلاب', 'info');

  }

}



function renderStudentsTable(students) {
  const tbody = document.getElementById('studentsTableBody');
  if (!tbody) return;

  const activeSheikh = appState.activeSheikhId || (document.getElementById('sessSheikhSelect')?.value);
  if (!activeSheikh) {
    tbody.innerHTML = '<tr><td colspan="15" class="text-center" style="padding: 3rem 1.5rem; color: #64748b; font-size: 1.05rem;">👤 يرجى تفعيل واختيار المقرئ أولاً لعرض وإدارة طلاب حلقته.</td></tr>';
    return;
  }

  const numericSheikh = parseInt(activeSheikh);
  const myStudents = (students || []).filter(s => parseInt(s.assigned_sheikh_id) === numericSheikh);

  if (myStudents.length === 0) {
    tbody.innerHTML = '<tr><td colspan="15" class="text-center" style="padding: 2.5rem; color: #94a3b8; font-size: 1rem;">لا يوجد طلاب مسجلون مع هذا المقرئ حالياً.</td></tr>';
    return;
  }

  tbody.innerHTML = myStudents.map((s, idx) => {
    const studentNumHtml = s.student_number 
      ? `<span class="academic-id-token" title="انقر لنسخ الرقم الأكاديمي">
           <span>${s.student_number}</span>
           <button type="button" class="academic-id-copy-btn" onclick="copyStudentAcademicId(event, '${s.student_number}')" title="نسخ الرقم الأكاديمي">📋</button>
         </span>`
      : `<span style="color:var(--text-muted);">-</span>`;

    const standingExcuseBadge = s.standing_excuse_type === 'permanent'
      ? `<span class="badge-standing-permanent" title="عذر دائم مستمر: ${escapeHtml(s.standing_excuse_reason || 'ظرف خاص')}">🛡️ عذر دائم</span>`
      : (s.standing_excuse_type === 'until_next_session'
        ? `<span class="badge-standing-temporary" title="عذر مؤقت حتى الحضور القادم: ${escapeHtml(s.standing_excuse_reason || 'ظرف طارئ')}">⏳ عذر مؤقت</span>`
        : '');

    return `
    <tr>
      <td data-col="seq">${idx + 1}</td>
      <td data-col="student_number">${studentNumHtml}</td>
      <td data-col="circle_track">${typeof getStudentCircleTagHtml === 'function' ? getStudentCircleTagHtml(s) : (s.assigned_track_id ? `<span class="badge badge-neutral" style="font-size: 0.78rem;">حلقة #${s.assigned_track_id}</span>` : `<span style="color:var(--text-muted);">-</span>`)}</td>
      <td data-col="name"><strong style="color: var(--text-primary);">${s.name}</strong>${standingExcuseBadge}</td>
      <td data-col="nickname">${s.nickname || '-'}</td>
      <td data-col="gender"><span class="badge ${GenderGrammar.isFemaleStudent(s) ? 'badge-female' : 'badge-male'}">${GenderGrammar.isFemaleStudent(s) ? 'طالبة' : 'طالب'}</span></td>
      <td data-col="enrollment_date"><span class="badge badge-neutral" style="font-size: 0.82rem;">${s.enrollment_date || '-'}</span></td>
      <td data-col="nationality"><span class="badge badge-neutral">${s.nationality || '-'}</span></td>
      <td data-col="country">${s.country || '-'}</td>
      <td data-col="address" title="${s.address || ''}" style="max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${s.address || '-'}</td>
      <td data-col="dob">${s.dob || '-'}</td>
      <td data-col="phone" dir="ltr" style="text-align: right; color: var(--text-secondary);">${s.phone || '-'}</td>
      <td data-col="total_sessions"><span class="badge badge-present">${s.total_sessions || 0} جلسة</span></td>
      <td data-col="ijazah_count"><span class="badge badge-grade">${s.ijazah_count || 0} إجازة</span></td>
      <td data-col="actions">

        <div style="display: flex; gap: 0.35rem;">

          <button class="btn btn-outline btn-sm" onclick="viewStudentProfile(${s.id})" title="عرض الملف">👤 الملف</button>

          <button class="btn btn-emerald btn-sm" onclick="startSessionForStudent(${s.id})" title="تسجيل جلسة">📖 جلسة</button>

          <button class="btn btn-outline btn-sm" onclick="openStudentModal(${s.id})" title="تعديل">✏️</button>

          <button class="btn btn-danger btn-sm" onclick="deleteStudent(${s.id})" title="حذف">🗑️</button>

        </div>

      </td>

    </tr>
    `;
  }).join('');
}

function filterStudents() {

  const term = (document.getElementById('studentSearchInput')?.value || '').trim().toLowerCase();

  const sheikhFilter = document.getElementById('filterStudentSheikhSelect')?.value || '';

  const circleFilter = document.getElementById('filterStudentCircleSelect')?.value || '';

  const filtered = (appState.students || []).filter(s => {

    const matchesSearch = !term || (

      (s.name && s.name.toLowerCase().includes(term)) ||

      (s.nickname && s.nickname.toLowerCase().includes(term)) ||

      (s.student_number && s.student_number.toLowerCase().includes(term)) ||

      (s.nationality && s.nationality.toLowerCase().includes(term))

    );

    const matchesSheikh = !sheikhFilter || (s.assigned_sheikh_id == sheikhFilter);

    const matchesCircle = !circleFilter || (s.assigned_track_id == circleFilter);

    return matchesSearch && matchesSheikh && matchesCircle;

  });

  renderStudentsTable(filtered);

}

// [Duplicate filterStudents removed for Sheikh Scoping Law]

function viewStudentProfile(studentId) {
  appState.currentProfileStudentId = studentId;

  const targetStudent = (appState.students || []).find(s => s.id === parseInt(studentId));
  if (targetStudent && targetStudent.assigned_sheikh_id) {
    const sheikhSelect = document.getElementById('sessSheikhSelect');
    const headerSelect = document.getElementById('headerSheikhSelect');
    if (sheikhSelect) sheikhSelect.value = String(targetStudent.assigned_sheikh_id);
    if (headerSelect) headerSelect.value = String(targetStudent.assigned_sheikh_id);
    appState.activeSheikhId = targetStudent.assigned_sheikh_id;
    if (typeof syncSessionStudentsWithActiveSheikh === 'function') {
      syncSessionStudentsWithActiveSheikh(targetStudent.assigned_sheikh_id);
    }
  }

  if (typeof syncDossierStudentsWithActiveSheikh === 'function') {
    syncDossierStudentsWithActiveSheikh(appState.activeSheikhId, studentId);
  } else {
    const select = document.getElementById('profileStudentSelect');
    if (select) select.value = studentId;
  }

  switchScreen('screen-profile');
  loadStudentProfile(studentId);
}

async function startSessionForStudent(studentId) {

  const targetId = parseInt(studentId);
  const targetStudent = (appState.students || []).find(s => s.id === targetId);
  if (targetStudent && targetStudent.assigned_sheikh_id) {
    await syncGlobalActiveSheikh(targetStudent.assigned_sheikh_id, targetId);
  }

  if (appState.activeScreen === 'screen-sessions' && appState.activeSessionStudentId && appState.activeSessionStudentId !== targetId) {

    if (typeof hasUnsavedSessionChanges === 'function' && hasUnsavedSessionChanges()) {

      openUnsavedWarningModal({

        type: 'start_session',

        targetStudentId: targetId

      });

      return;

    }

  }

  const select = document.getElementById('sessStudentSelect');

  if (select) {

    select.value = targetId;

  }

  appState.activeSessionStudentId = targetId;

  onSessionStudentChanged(true);

  switchScreen('screen-sessions', true);

}

// دالة مساعدة لضبط خيارات القائمة المنسدلة للجنسيات والبلدان

function setSelectValueOrAppend(selectId, value) {

  const select = document.getElementById(selectId);

  if (!select) return;

  if (!select.options) {

    select.value = value || '';

    return;

  }

  if (!value) {

    select.value = '';

    return;

  }

  let found = false;

  for (let i = 0; i < select.options.length; i++) {

    if (select.options[i].value === value) {

      select.value = value;

      found = true;

      break;

    }

  }

  if (!found) {

    const opt = document.createElement('option');

    opt.value = value;

    opt.textContent = value;

    select.appendChild(opt);

    select.value = value;

  }

}

/**
 * دالة معيارية آمنة لضبط قيمة أي قائمة منسدلة مع حماية قطعية من سقوط التحديد إلى selectedIndex = -1
 * تدعم: المطابقة التامة، المطابقة الذكية للبادئة (Base match)، والحقن الديناميكي للتقديرات السابقة أو المخصصة
 */
function setSelectValueSafely(selectEl, targetVal, options = {}) {
  const el = (typeof selectEl === 'string') ? document.getElementById(selectEl) : selectEl;
  if (!el || el.tagName !== 'SELECT') return;

  const {
    allowDynamic = true,
    dynamicSuffix = ' (تقدير سابق/مخصص)',
    fallbackIndex = 0
  } = options;

  const rawVal = (targetVal !== null && targetVal !== undefined) ? String(targetVal).trim() : '';

  // 1. إذا كانت القيمة فارغة أو غير محددة: اختيار الخيار الافتراضي (فارغ)
  if (!rawVal) {
    el.value = '';
    if (el.selectedIndex === -1 && el.options.length > 0) {
      el.selectedIndex = (fallbackIndex >= 0 && fallbackIndex < el.options.length) ? fallbackIndex : 0;
    }
    return;
  }

  // 2. محاولة المطابقة التامة أولاً (Exact Match)
  for (let i = 0; i < el.options.length; i++) {
    const opt = el.options[i];
    if (opt.value === rawVal || opt.text.trim() === rawVal) {
      el.selectedIndex = i;
      return;
    }
  }

  // 3. محاولة المطابقة الذكية للبادئة (Smart Prefix / Base Match)
  // مثلاً: "ممتاز" يطابق "ممتاز (إتقان تام مع الضبط)"، أو "جيد" يطابق "جيد (يحتاج لمزيد تثبيت)"
  for (let i = 0; i < el.options.length; i++) {
    const opt = el.options[i];
    const optVal = (opt.value || '').trim();
    const optText = (opt.text || '').trim();
    if (!optVal) continue;

    const baseOpt = optVal.split('(')[0].trim();
    const baseTarget = rawVal.split('(')[0].trim();

    if (baseTarget && (optVal === baseTarget || optText.startsWith(baseTarget + ' ') || (baseOpt && baseOpt === baseTarget))) {
      el.selectedIndex = i;
      return;
    }
  }

  // 4. إذا لم يوجد أي تطابق، والخيارات الديناميكية مسموح بها: حقن الخيار ديناميكياً
  if (allowDynamic) {
    for (let i = 0; i < el.options.length; i++) {
      if (el.options[i].value === rawVal) {
        el.selectedIndex = i;
        return;
      }
    }

    const dynOpt = document.createElement('option');
    dynOpt.value = rawVal;
    dynOpt.textContent = rawVal + (rawVal.includes('(') ? '' : dynamicSuffix);
    dynOpt.dataset.dynamic = 'true';
    dynOpt.style.fontWeight = 'bold';
    el.appendChild(dynOpt);
    el.value = rawVal;
  }

  // 5. صمام أمان حديدي نهائي: منع بقاء القائمة في حالة selectedIndex = -1 نهائياً
  if (el.selectedIndex === -1) {
    el.selectedIndex = (fallbackIndex >= 0 && fallbackIndex < el.options.length) ? fallbackIndex : 0;
  }
}

// توليد الرقم الشخصي الأكاديمي التلقائي وفق النمط الذكي: [سنة الانتساب][سنة الميلاد]-[حرفين لاتينيين]-[تسلسل]

async function generateStudentNumberAuto(force = false) {

  const numberInput = document.getElementById('modalStudentNumber');

  if (!numberInput) return;

  const studentId = document.getElementById('modalStudentId')?.value;

  // فحص إذا كان الرقم الحالي مفقوداً أو من النمط القديم STU- أو غير مطابق للشروط الأكاديمية
  const curVal = (numberInput.value || '').trim();
  const isLegacyOrInvalid = !curVal || curVal.startsWith('STU-') || !/^\d{4}-[A-Za-z]{2}-\d{3}-K\d+-J\d+$/.test(curVal);

  if (!force && studentId && curVal && !isLegacyOrInvalid) {

    return;

  }

  const nameVal = document.getElementById('modalStudentName')?.value || '';

  const dobVal = document.getElementById('modalStudentDob')?.value || '';

  const enrVal = document.getElementById('modalStudentEnrollmentDate')?.value || '';

  try {

    const params = new URLSearchParams({

      name: nameVal,

      dob: dobVal,

      enrollment_date: enrVal

    });

    if (studentId) {

      params.set('student_id', studentId);

    }

    const sheikhId = document.getElementById('modalStudentSheikhId')?.value || appState.activeSheikhId;
    if (sheikhId) {
      params.set('sheikh_id', sheikhId);
    }

    const res = await fetch(`/api/students/generate-number?${params.toString()}`);

    if (res.ok) {

      const data = await res.json();

      if (data.student_number) {

        numberInput.value = data.student_number;

      }

    }

  } catch (e) {

    console.error('خطأ في استخراج الرقم الأكاديمي التلقائي:', e);

  }

}

window.generateStudentNumberAuto = generateStudentNumberAuto;

window.generateNumberForDob = generateStudentNumberAuto;

// ==============================================================================

// إدارة وسائل الاتصال والتواصل الاجتماعي الديناميكية للطلاب

// ==============================================================================

const SOCIAL_APPS_CONFIG = {

  whatsapp: { name: 'واتساب', icon: '🟢', tagClass: 'social-tag-whatsapp', placeholder: 'رقم الواتساب مع المفتاح الدولي، مثلاً: +96650...' },

  telegram: { name: 'تليجرام', icon: '✈️', tagClass: 'social-tag-telegram', placeholder: 'اسم المستخدم @username أو الرابط أو الرقم' },

  skype:    { name: 'سكايب', icon: '🔷', tagClass: 'social-tag-skype',    placeholder: 'اسم الحساب live:... أو البريد الإلكتروني' },

  zoom:     { name: 'زووم', icon: '📹', tagClass: 'social-tag-zoom',     placeholder: 'معرّف الحساب أو رابط الغرفة الدائمة' },

  meet:     { name: 'جوجل ميت', icon: '🎥', tagClass: 'social-tag-meet',     placeholder: 'رابط غرفة الاجتماع أو البريد المخصص' },

  facebook: { name: 'فيسبوك', icon: '📘', tagClass: 'social-tag-facebook', placeholder: 'رابط الحساب أو اسم المستخدم' },

  other:    { name: 'منصة أخرى', icon: '📝', tagClass: 'social-tag-other',    placeholder: 'اسم المنصة مع وسيلة أو رابط التواصل...' }

};

window.SOCIAL_APPS_CONFIG = SOCIAL_APPS_CONFIG;

function addExtraPhoneRow(value = '') {

  const container = document.getElementById('extraPhonesContainer');

  if (!container) return;

  const row = document.createElement('div');

  row.className = 'dynamic-contact-row';

  row.style.cssText = 'display: flex; flex-direction: column; width: 100%; gap: 0.35rem; margin-top: 0.5rem; background: transparent; border: none; padding: 0;';

  row.innerHTML = `

    <div style="display: flex; justify-content: space-between; align-items: center; width: 100%;">

      <span class="dynamic-contact-badge" style="font-size: 0.82rem; color: #475569; font-weight: 600;">📱 هاتف آخر:</span>

      <button type="button" class="btn-del-entry" style="width: 26px; height: 26px; font-size: 0.82rem; padding: 0; line-height: 1; border-radius: 4px;" title="حذف هذا الرقم" onclick="this.closest('.dynamic-contact-row').remove()">✖</button>

    </div>

    <input type="text" class="form-input ltr-input extra-phone-input" placeholder="+966501234567" value="${escapeHtml(value)}" style="height: 42px; width: 100%; box-sizing: border-box; direction: ltr !important; text-align: left !important;">

  `;

  container.appendChild(row);

  const input = row.querySelector('input');

  if (!value && input) input.focus();

}

window.addExtraPhoneRow = addExtraPhoneRow;

function addExtraEmailRow(value = '') {

  const container = document.getElementById('extraEmailsContainer');

  if (!container) return;

  const row = document.createElement('div');

  row.className = 'dynamic-contact-row';

  row.style.cssText = 'display: flex; flex-direction: column; width: 100%; gap: 0.35rem; margin-top: 0.5rem; background: transparent; border: none; padding: 0;';

  row.innerHTML = `

    <div style="display: flex; justify-content: space-between; align-items: center; width: 100%;">

      <span class="dynamic-contact-badge" style="font-size: 0.82rem; color: #475569; font-weight: 600;">✉️ بريد آخر:</span>

      <button type="button" class="btn-del-entry" style="width: 26px; height: 26px; font-size: 0.82rem; padding: 0; line-height: 1; border-radius: 4px;" title="حذف هذا البريد" onclick="this.closest('.dynamic-contact-row').remove()">✖</button>

    </div>

    <input type="email" class="form-input ltr-input extra-email-input" placeholder="student2@example.com" value="${escapeHtml(value)}" style="height: 42px; width: 100%; box-sizing: border-box; direction: ltr !important; text-align: left !important;">

  `;

  container.appendChild(row);

  const input = row.querySelector('input');

  if (!value && input) input.focus();

}

window.addExtraEmailRow = addExtraEmailRow;

function addSocialChannelRow(appType, value = '') {

  const container = document.getElementById('socialChannelsContainer');

  if (!container) return;

  const cfg = SOCIAL_APPS_CONFIG[appType] || SOCIAL_APPS_CONFIG.other;

  const row = document.createElement('div');

  row.className = 'social-channel-row';

  row.dataset.app = appType;

  row.style.cssText = 'display: flex; flex-direction: column; width: 100%; gap: 0.35rem; margin-top: 0.45rem; background: #ffffff; padding: 0.5rem 0.65rem; border: 1px solid #cbd5e1; border-radius: 6px; box-sizing: border-box;';

  row.innerHTML = `

    <div style="display: flex; justify-content: space-between; align-items: center; width: 100%;">

      <span class="social-tag ${cfg.tagClass}">${cfg.icon} ${cfg.name}</span>

      <button type="button" class="btn-del-entry" style="width: 26px; height: 26px; font-size: 0.82rem; padding: 0; line-height: 1; border-radius: 4px;" title="حذف هذا التطبيق" onclick="this.closest('.social-channel-row').remove()">✖</button>

    </div>

    <input type="text" class="form-input ltr-input social-input" data-app="${appType}" placeholder="${cfg.placeholder}" value="${escapeHtml(value)}" style="height: 42px; width: 100%; box-sizing: border-box; direction: ltr !important; text-align: left !important;">

  `;

  container.appendChild(row);

  const input = row.querySelector('input');

  if (!value && input) input.focus();

}

window.addSocialChannelRow = addSocialChannelRow;

function onSocialAppSelectChanged(selectEl) {

  if (!selectEl || !selectEl.value) return;

  const appType = selectEl.value;

  addSocialChannelRow(appType);

  selectEl.value = '';

}

window.onSocialAppSelectChanged = onSocialAppSelectChanged;

function collectExtraContacts() {

  const extraPhones = Array.from(document.querySelectorAll('#extraPhonesContainer .extra-phone-input'))

    .map(i => i.value.trim())

    .filter(Boolean);

  const extraEmails = Array.from(document.querySelectorAll('#extraEmailsContainer .extra-email-input'))

    .map(i => i.value.trim())

    .filter(Boolean);

  const social = Array.from(document.querySelectorAll('#socialChannelsContainer .social-channel-row'))

    .map(row => {

      const input = row.querySelector('.social-input');

      return {

        app: row.dataset.app || input?.dataset?.app || 'other',

        value: input ? input.value.trim() : ''

      };

    })

    .filter(s => Boolean(s.value));

  return {

    extra_phones: extraPhones,

    extra_emails: extraEmails,

    social: social

  };

}

window.collectExtraContacts = collectExtraContacts;

function renderStudentExtraContacts(extraContacts) {

  const pContainer = document.getElementById('extraPhonesContainer');

  const eContainer = document.getElementById('extraEmailsContainer');

  const sContainer = document.getElementById('socialChannelsContainer');

  if (pContainer) pContainer.innerHTML = '';

  if (eContainer) eContainer.innerHTML = '';

  if (sContainer) sContainer.innerHTML = '';

  const sel = document.getElementById('socialAppSelector');

  if (sel) sel.value = '';

  if (!extraContacts) return;

  let parsed = extraContacts;

  if (typeof parsed === 'string') {

    try {

      parsed = JSON.parse(parsed);

    } catch (e) {

      return;

    }

  }

  if (!parsed || typeof parsed !== 'object') return;

  if (Array.isArray(parsed.extra_phones)) {

    parsed.extra_phones.forEach(phone => {

      if (phone) addExtraPhoneRow(phone);

    });

  }

  if (Array.isArray(parsed.extra_emails)) {

    parsed.extra_emails.forEach(email => {

      if (email) addExtraEmailRow(email);

    });

  }

  if (Array.isArray(parsed.social)) {

    parsed.social.forEach(item => {

      if (item && item.app && item.value) {

        addSocialChannelRow(item.app, item.value);

      }

    });

  }

}

window.renderStudentExtraContacts = renderStudentExtraContacts;

function formatProfileContactsHtml(student) {

  let html = '';

  if (student.email) {

    html += `<li><span>البريد الإلكتروني:</span> <strong><a href="mailto:${escapeHtml(student.email)}" style="color: #0d9488; text-decoration: underline;">${escapeHtml(student.email)}</a></strong></li>`;

  }

  let extra = student.extra_contacts;

  if (typeof extra === 'string') {

    try { extra = JSON.parse(extra); } catch(e) { extra = null; }

  }

  if (extra && typeof extra === 'object') {

    if (Array.isArray(extra.extra_phones) && extra.extra_phones.length > 0) {

      extra.extra_phones.forEach((p, idx) => {

        if (p) html += `<li><span>هاتف إضافي (${idx+1}):</span> <strong style="direction: ltr; display: inline-block;">${escapeHtml(p)}</strong></li>`;

      });

    }

    if (Array.isArray(extra.extra_emails) && extra.extra_emails.length > 0) {

      extra.extra_emails.forEach((em, idx) => {

        if (em) html += `<li><span>بريد إضافي (${idx+1}):</span> <strong><a href="mailto:${escapeHtml(em)}" style="color: #0d9488;">${escapeHtml(em)}</a></strong></li>`;

      });

    }

    if (Array.isArray(extra.social) && extra.social.length > 0) {

      const socialBadges = extra.social.map(s => {

        const cfg = SOCIAL_APPS_CONFIG[s.app] || SOCIAL_APPS_CONFIG.other;

        return `<span class="social-tag ${cfg.tagClass}" style="margin: 2px 4px; display: inline-flex; font-size: 0.78rem;">${cfg.icon} ${cfg.name}: <strong style="margin-right: 4px; direction: ltr;">${escapeHtml(s.value)}</strong></span>`;

      }).join(' ');

      if (socialBadges.trim()) {

        html += `<li><span>تطبيقات التواصل:</span> <div style="display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px;">${socialBadges}</div></li>`;

      }

    }

  }

  return html;

}

window.formatProfileContactsHtml = formatProfileContactsHtml;

// نافذة منبثقة لإضافة / تعديل طالب

function onStudentExcuseTypeChanged(selectEl) {

  const val = selectEl ? selectEl.value : '';

  const badgePreview = document.getElementById('standingExcuseBadgePreview');

  const helpText = document.getElementById('standingExcuseHelpText');

  const reasonInput = document.getElementById('modalStudentExcuseReason');

  const reasonGroup = document.getElementById('standingExcuseReasonGroup');

  if (reasonGroup) {

    if (val === 'permanent' || val === 'until_next_session') {

      reasonGroup.style.display = 'block';

    } else {

      reasonGroup.style.display = 'none';

    }

  }

  if (val === 'permanent') {

    if (badgePreview) {

      badgePreview.textContent = '🛡️ عذر دائم مستمر';

      badgePreview.style.background = '#eff6ff';

      badgePreview.style.color = '#1d4ed8';

      badgePreview.style.border = '1px solid #bfdbfe';

    }

    if (helpText) {

      helpText.innerHTML = '💡 <strong>عذر دائم مستمر:</strong> يُحمى الطالب تماماً من رصد الغياب بدون عذر ومن النقل للمحذوفات، وتُسجل جلساته كـ "مُعتَذِر"، ويبقى فعالاً دائماً ولا ينتهي إلا بتعديل يدوي من المشرف.';

      helpText.style.color = '#1e40af';

      helpText.style.background = '#f0f9ff';

      helpText.style.borderColor = '#bae6fd';

    }

    if (reasonInput && !reasonInput.value) {

      reasonInput.placeholder = 'مثال: مرض مزمن، رعاية أطفال/أمومة، يدخل متى تيسر...';

    }

  } else if (val === 'until_next_session') {

    if (badgePreview) {

      badgePreview.textContent = '⏳ عذر مؤقت حتى الحضور';

      badgePreview.style.background = '#fffbeb';

      badgePreview.style.color = '#b45309';

      badgePreview.style.border = '1px solid #fde68a';

    }

    if (helpText) {

      helpText.innerHTML = '💡 <strong>عذر مؤقت حتى الحضور القادم:</strong> يُحمى الطالب خلال فترة تعطل جهازه أو انقطاع النت، <strong>وبمجرد تسجيل أول جلسة حضور وتسميع قادمة له ينتهي العذر تلقائياً وفورياً</strong> ويعود كباقي الطلاب.';

      helpText.style.color = '#92400e';

      helpText.style.background = '#fffbeb';

      helpText.style.borderColor = '#fde68a';

    }

    if (reasonInput && !reasonInput.value) {

      reasonInput.placeholder = 'مثال: انقطاع شبكة الإنترنت، تعطل الحاسوب، سفر طارئ...';

    }

  } else {

    if (badgePreview) {

      badgePreview.textContent = 'طالب منتظم';

      badgePreview.style.background = '#e2e8f0';

      badgePreview.style.color = '#475569';

      badgePreview.style.border = 'none';

    }

    if (helpText) {

      helpText.innerHTML = '• الطالب المنتظم يخضع لضوابط الغياب الأسبوعي الاعتيادي ونظام الأرشفة التلقائي.';

      helpText.style.color = '#64748b';

      helpText.style.background = '#fff';

      helpText.style.borderColor = '#e2e8f0';

    }

    if (reasonInput) {

      reasonInput.placeholder = 'مثال: ظروف صحية خاصة، يدخل متى تيسر';

    }

  }

}

window.onStudentExcuseTypeChanged = onStudentExcuseTypeChanged;

function syncModalDateDisplays() {
  const dobInput = document.getElementById('modalStudentDob');
  const dobDisp = document.getElementById('modalStudentDobDisplay');
  if (dobInput && dobDisp) {
    const val = (dobInput.value || '').trim();
    if (val) {
      dobDisp.textContent = val;
      dobDisp.classList.remove('empty-placeholder');
    } else {
      dobDisp.textContent = '----/--/--';
      dobDisp.classList.add('empty-placeholder');
    }
  }
  const enrInput = document.getElementById('modalStudentEnrollmentDate');
  const enrDisp = document.getElementById('modalStudentEnrollmentDateDisplay');
  if (enrInput && enrDisp) {
    const val = (enrInput.value || '').trim();
    if (val) {
      enrDisp.textContent = val;
      enrDisp.classList.remove('empty-placeholder');
    } else {
      enrDisp.textContent = '----/--/--';
      enrDisp.classList.add('empty-placeholder');
    }
  }
}
window.syncModalDateDisplays = syncModalDateDisplays;

function openStudentModal(studentId = null) {

  const modal = document.getElementById('studentModal');

  const title = document.getElementById('studentModalTitle');

  const form = document.getElementById('studentModalForm');

  form.reset();

  if (studentId) {

    const student = appState.students.find(s => String(s.id) === String(studentId));

    if (student) {

      title.textContent = 'تعديل بيانات الطالب';

      document.getElementById('modalStudentId').value = student.id;

      document.getElementById('modalStudentName').value = student.name;

      document.getElementById('modalStudentNickname').value = student.nickname || '';

      const genderSelect = document.getElementById('modalStudentGender');

      if (genderSelect) genderSelect.value = GenderGrammar.isFemaleStudent(student) ? 'طالبة' : 'طالب';

      document.getElementById('modalStudentDob').value = student.dob || '';

      document.getElementById('modalStudentEnrollmentDate').value = student.enrollment_date || (student.created_at ? student.created_at.substring(0, 10) : '');

      document.getElementById('modalStudentNumber').value = student.student_number || '';
      const stuNumVal = (student.student_number || '').trim();
      if (!stuNumVal || stuNumVal.startsWith('STU-') || !/^\d{4}-[A-Za-z]{2}-\d{3}-K\d+-J\d+$/.test(stuNumVal)) {
        generateStudentNumberAuto(true);
      }

      setSelectValueOrAppend('modalStudentNationality', student.nationality || '');

      setSelectValueOrAppend('modalStudentCountry', student.country || '');

      document.getElementById('modalStudentAddress').value = student.address || '';

      document.getElementById('modalStudentPhone').value = student.phone || '';

      document.getElementById('modalStudentEmail').value = student.email || '';

      if (typeof renderStudentExtraContacts === 'function') {

        renderStudentExtraContacts(student.extra_contacts);

      }

      const excuseTypeSelect = document.getElementById('modalStudentExcuseType');

      if (excuseTypeSelect) {

        excuseTypeSelect.value = student.standing_excuse_type || '';

      }

      const excuseReasonInput = document.getElementById('modalStudentExcuseReason');

      if (excuseReasonInput) {

        excuseReasonInput.value = student.standing_excuse_reason || '';

      }

      if (typeof onStudentExcuseTypeChanged === 'function') {

        onStudentExcuseTypeChanged(excuseTypeSelect);

      }

      document.getElementById('modalStudentNotes').value = student.notes || '';

      const levelSelect = document.getElementById('modalStudentLevel');

      if (levelSelect) levelSelect.value = student.student_level || 'متوسط (ضبط الرواية والأحكام)';

      const modeSelect = document.getElementById('modalStudentReadingMode');

      if (modeSelect) modeSelect.value = student.reading_mode || 'القراءة نظراً من المصحف';

      const targetQInput = document.getElementById('modalStudentTargetQiraat');

      if (targetQInput) targetQInput.value = student.target_qiraat || 'رواية حفص عن عاصم من طريق الشاطبية';

      const sheikhSelect = document.getElementById('modalStudentSheikhId');
      if (sheikhSelect) {
        sheikhSelect.value = student.assigned_sheikh_id || '';
        sheikhSelect.disabled = true; // منع تحويل الطالب أو تغيير مقرئه المشرف
        populateModalStudentTracks(student.assigned_sheikh_id, student.assigned_track_id);
      }

    }

  } else {

    const excuseTypeSelect = document.getElementById('modalStudentExcuseType');

    if (excuseTypeSelect) excuseTypeSelect.value = '';

    const excuseReasonInput = document.getElementById('modalStudentExcuseReason');

    if (excuseReasonInput) excuseReasonInput.value = '';

    if (typeof onStudentExcuseTypeChanged === 'function') {

      onStudentExcuseTypeChanged(excuseTypeSelect);

    }

    const sheikhSelect = document.getElementById('modalStudentSheikhId');
    if (sheikhSelect) {
      const activeShId = document.getElementById('sessSheikhSelect')?.value || document.getElementById('headerSheikhSelect')?.value || appState.activeSheikhId || '';
      sheikhSelect.value = activeShId;
      sheikhSelect.disabled = true; // تثبيت المقرئ المشرف ومنع إسناد طلاب لمقرئ آخر
    }

    title.textContent = 'إضافة طالب جديد';

    document.getElementById('modalStudentId').value = '';

    document.getElementById('modalStudentNumber').value = '';

    const phoneIn = document.getElementById('modalStudentPhone');

    if (phoneIn) phoneIn.value = '';

    const emailIn = document.getElementById('modalStudentEmail');

    if (emailIn) emailIn.value = '';

    if (typeof renderStudentExtraContacts === 'function') {

      renderStudentExtraContacts(null);

    }

    const genderSelect = document.getElementById('modalStudentGender');

    if (genderSelect) genderSelect.value = 'طالب';

    const levelSelect = document.getElementById('modalStudentLevel');

    if (levelSelect) levelSelect.value = 'متوسط (ضبط الرواية والأحكام)';

    const modeSelect = document.getElementById('modalStudentReadingMode');

    if (modeSelect) modeSelect.value = 'القراءة نظراً من المصحف';

    const targetQInput = document.getElementById('modalStudentTargetQiraat');

    if (targetQInput) targetQInput.value = 'رواية حفص عن عاصم من طريق الشاطبية';

    document.getElementById('modalStudentEnrollmentDate').value = new Date().toISOString().substring(0, 10);

    generateStudentNumberAuto();

  }

  syncModalDateDisplays();

  modal.classList.add('active');

}

function closeStudentModal() {

  document.getElementById('studentModal').classList.remove('active');

}

function initStudentModalEvents() {

  const nameInput = document.getElementById('modalStudentName');

  if (nameInput) {

    let nameTimeout = null;

    nameInput.addEventListener('input', () => {

      const studentId = document.getElementById('modalStudentId')?.value;
      const curNum = (document.getElementById('modalStudentNumber')?.value || '').trim();
      const isLegacy = !curNum || curNum.startsWith('STU-') || !/^\d{4}-[A-Za-z]{2}-\d{3}-K\d+-J\d+$/.test(curNum);

      if (!studentId || isLegacy) {
        clearTimeout(nameTimeout);
        nameTimeout = setTimeout(() => generateStudentNumberAuto(), 250);
      }
    });
  }

  const dobInput = document.getElementById('modalStudentDob');
  if (dobInput) {
    dobInput.addEventListener('change', () => {
      syncModalDateDisplays();
      const studentId = document.getElementById('modalStudentId')?.value;
      const curNum = (document.getElementById('modalStudentNumber')?.value || '').trim();
      const isLegacy = !curNum || curNum.startsWith('STU-') || !/^\d{4}-[A-Za-z]{2}-\d{3}-K\d+-J\d+$/.test(curNum);

      if (!studentId || isLegacy) {
        generateStudentNumberAuto();
      }
    });
    dobInput.addEventListener('input', syncModalDateDisplays);
  }

  const enrInput = document.getElementById('modalStudentEnrollmentDate');
  if (enrInput) {
    enrInput.addEventListener('change', () => {
      syncModalDateDisplays();
      const studentId = document.getElementById('modalStudentId')?.value;
      const curNum = (document.getElementById('modalStudentNumber')?.value || '').trim();
      const isLegacy = !curNum || curNum.startsWith('STU-') || !/^\d{4}-[A-Za-z]{2}-\d{3}-K\d+-J\d+$/.test(curNum);

      if (!studentId || isLegacy) {
        generateStudentNumberAuto();
      }
    });
    enrInput.addEventListener('input', syncModalDateDisplays);
  }

  const form = document.getElementById('studentModalForm');

  form.addEventListener('submit', async (e) => {

    e.preventDefault();

    const studentId = document.getElementById('modalStudentId').value;

    const payload = {

      name: document.getElementById('modalStudentName').value,

      nickname: document.getElementById('modalStudentNickname').value,

      gender: document.getElementById('modalStudentGender')?.value || 'طالب',

      student_number: document.getElementById('modalStudentNumber').value,

      nationality: document.getElementById('modalStudentNationality').value,

      country: document.getElementById('modalStudentCountry').value,

      address: document.getElementById('modalStudentAddress').value,

      dob: document.getElementById('modalStudentDob').value,

      enrollment_date: document.getElementById('modalStudentEnrollmentDate').value,

      phone: document.getElementById('modalStudentPhone')?.value?.trim() || null,

      email: document.getElementById('modalStudentEmail')?.value?.trim() || null,

      extra_contacts: (typeof collectExtraContacts === 'function') ? collectExtraContacts() : null,

      standing_excuse_type: document.getElementById('modalStudentExcuseType')?.value || null,

      standing_excuse_reason: document.getElementById('modalStudentExcuseReason')?.value?.trim() || null,

      notes: document.getElementById('modalStudentNotes').value,

      student_level: document.getElementById('modalStudentLevel')?.value || 'متوسط (ضبط الرواية والأحكام)',

      reading_mode: document.getElementById('modalStudentReadingMode')?.value || 'القراءة نظراً من المصحف',

      target_qiraat: document.getElementById('modalStudentTargetQiraat')?.value || 'رواية حفص عن عاصم من طريق الشاطبية',

      assigned_sheikh_id: document.getElementById('modalStudentSheikhId')?.value ? parseInt(document.getElementById('modalStudentSheikhId').value) : null,

      assigned_track_id: document.getElementById('modalStudentTrackId')?.value ? parseInt(document.getElementById('modalStudentTrackId').value) : null

    };

    try {

      const url = studentId ? `/api/students/${studentId}` : '/api/students';

      const method = studentId ? 'PUT' : 'POST';

      const res = await fetch(url, {

        method,

        headers: { 'Content-Type': 'application/json' },

        body: JSON.stringify(payload)

      });

      if (res.ok) {

        showToast(studentId ? 'تم تحديث بيانات الطالب بنجاح' : 'تم إضافة الطالب بنجاح', 'success');

        closeStudentModal();

        await loadStudents();

        await loadGlobalStats();

        // تحديث شارة الرقم الشخصي في بطاقة الجلسة فوراً إن كان الطالب المعروض
        if (appState.activeSessionStudentId && (studentId == appState.activeSessionStudentId)) {
          const updatedStu = (appState.students || []).find(s => s.id == studentId);
          const topBadge = document.getElementById('topStudentNumberBadge');
          if (topBadge && updatedStu) {
            topBadge.textContent = updatedStu.student_number || '';
            topBadge.style.display = updatedStu.student_number ? 'inline-flex' : 'none';
          }
        }

        if (studentId && appState.currentProfileStudentId == studentId) {

          await loadStudentProfile(studentId);

        }

      } else {

        const data = await res.json();

        showToast(data.detail || 'حدث خطأ أثناء الحفظ', 'error');

      }

    } catch (err) {

      showToast('تعذر الاتصال بالخادم', 'error');

    }

  });

}

async function deleteStudent(studentId) {

  const student = appState.students.find(s => s.id === studentId);

  const nameStr = student ? `"${student.name}"` : 'هذا الطالب';

  if (!confirm(`هل أنت متأكد من نقل ${nameStr} إلى قسم المحذوفات؟\n(لن يظهر في اختيار الطلاب للجلسات اليومية، ويمكنك استعادته في أي وقت من قسم المحذوفات)`)) {

    return;

  }

  try {

    const res = await fetch(`/api/students/${studentId}`, { method: 'DELETE' });

    if (res.ok) {

      showToast('تم نقل الطالب إلى قسم المحذوفات بنجاح', 'success');

      await loadStudents();

      await loadDeletedStudents();

      await loadGlobalStats();

      if (appState.currentProfileStudentId === studentId) {

        await loadStudentProfile(studentId);

      }

    } else {

      const data = await res.json();

      showToast(data.detail || 'تعذر نقل الطالب إلى قسم المحذوفات', 'error');

    }

  } catch (err) {

    showToast('خطأ في الاتصال بالخادم', 'error');

  }

}

/* =========================================================

   5. تسجيل الجلسة وتصحيح التجويد والبحث الفوري في المصحف

   ========================================================= */

function updateSessDateBadge() {

  const badge = document.getElementById('sessDateDayBadge');

  if (badge) badge.innerHTML = '';

  syncSessDateDisplay();

}

function syncSessDateDisplay() {

  const sessDateInput = document.getElementById('sessDate');

  const displayEl = document.getElementById('sessDateDisplay');

  if (sessDateInput && displayEl) {

    displayEl.textContent = sessDateInput.value || new Date().toISOString().split('T')[0];

  }

}

window.syncSessDateDisplay = syncSessDateDisplay;

async function triggerAutoMarkWeekdayAbsences() {

  const absenceDateInput = document.getElementById('absenceActionDate');

  const sessDateInput = document.getElementById('sessDate');

  let targetDate = (absenceDateInput && absenceDateInput.value) 

    ? absenceDateInput.value 

    : (sessDateInput && sessDateInput.value ? sessDateInput.value : new Date().toISOString().split('T')[0]);

  

  if (!targetDate) {

    showToast('يرجى تحديد تاريخ أولاً', 'error');

    return;

  }

  const d = new Date(targetDate + 'T00:00:00');

  const dayOfWeek = d.getDay();

  if (dayOfWeek === 0 || dayOfWeek === 6) {

    showToast('يوم السبت والأحد إجازة مستثناة من أيام الحلقات، ولا يُحتسب فيه غياب تلقائي', 'info');

    return;

  }

  const btn = document.getElementById('btnAutoMarkAbsences');

  if (btn) btn.disabled = true;

  try {

    const res = await fetch('/api/sessions/auto-mark-absences', {

      method: 'POST',

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify({ date: targetDate })

    });

    if (res.ok) {

      const data = await res.json();

      if (data.status === 'excluded_day') {

        showToast(data.message, 'info');

      } else if (data.marked_count > 0) {

        showToast(data.message, 'success');

        await loadRecentSessions();

        await loadGlobalStats();

        if (typeof loadAttendanceReport === 'function') {

          await loadAttendanceReport();

        }

      } else {

        const msg = data.message || 'اكتمل رصد جميع طلاب اليوم بنجاح: لا توجد حالات معلقة.';

        showToast(msg, 'info');

        await loadRecentSessions();

        await loadGlobalStats();

        if (typeof loadAttendanceReport === 'function') await loadAttendanceReport();

      }

    } else {

      showToast('حدث خطأ أثناء رصد الغياب التلقائي', 'error');

    }

  } catch (err) {

    showToast('تعذر الاتصال بالخادم', 'error');

  } finally {

    if (btn) btn.disabled = false;

  }

}

/* =========================================================

   نظام حماية البيانات غير المحفوظة وقائمة الانتظار (Waiting Queue)

   ========================================================= */

function getCurrentSessionFormState() {

  const studentSelect = document.getElementById('sessStudentSelect');

  const studentId = studentSelect && studentSelect.value ? parseInt(studentSelect.value) : null;

  const attendanceRadio = document.querySelector('input[name="attendanceStatus"]:checked');

  const attendanceStatus = attendanceRadio ? attendanceRadio.value : 'present';

  const readingMode = document.querySelector('input[name="sessionReadingMode"]:checked')?.value || 'القراءة غيباً من الحفظ';

  const qiraatType = document.querySelector('input[name="qiraatSelectionType"]:checked')?.value || appState.activeQiraatType || 'riwayah';

  const checkedQaris = Array.from(document.querySelectorAll('.qari-checkbox:checked')).map(cb => cb.value);

  let qari = document.getElementById('sessQariSelect')?.value || '';

  let rawi = document.getElementById('sessRawiSelect')?.value || '';

  if (qiraatType === 'jam') {

    qari = checkedQaris.length > 0 ? checkedQaris.join('، ') : qari;

    rawi = 'براوييه لجميع القراء المختارين (جمع قراءات)';

  } else if (qiraatType === 'qiraah') {

    const config = typeof QIRAAT_CONFIG !== 'undefined' ? QIRAAT_CONFIG[qari] : null;

    rawi = config ? config.bothRuwat : (rawi || 'براوييه معاً');

  }

  const tareeq = document.getElementById('sessTareeqSelect')?.value || '';

  const passageStatus = document.querySelector('input[name="sessionPassageStatus"]:checked')?.value || 'passed';

  const revisitNotes = document.getElementById('sessRevisitNotes')?.value || '';

  const surah = document.getElementById('sessSurah')?.value || '';

  const toSurah = document.getElementById('sessToSurah')?.value || '';

  const fromVerseVal = document.getElementById('sessFromVerse')?.value;

  const fromVerse = fromVerseVal ? parseInt(fromVerseVal) : null;

  const toVerseVal = document.getElementById('sessToVerse')?.value;

  const toVerse = toVerseVal ? parseInt(toVerseVal) : null;

  const pageVal = document.getElementById('sessPageNumber')?.value;

  const pageNumber = pageVal ? parseInt(pageVal) : null;

  const juzVal = document.getElementById('sessJuzNumber')?.value;

  const juzNumber = juzVal ? parseInt(juzVal) : null;

  const hizbVal = document.getElementById('sessHizbNumber')?.value;

  const hizbNumber = hizbVal ? parseInt(hizbVal) : null;

  const rubVal = document.getElementById('sessRubNumber')?.value;

  const rubNumber = rubVal ? parseInt(rubVal) : null;

  const rubOverallVal = document.getElementById('sessRubOverallNumber')?.value;

  const rubOverall = rubOverallVal ? parseInt(rubOverallVal) : null;

  const tajweedErrors = document.getElementById('tajweedErrorsArea')?.value || '';

  const grade = document.getElementById('sessGrade')?.value || '';

  const sheikhIdVal = (document.getElementById('headerSheikhSelect')?.value || document.getElementById('sessSheikhSelect')?.value);

  const sheikhId = sheikhIdVal ? parseInt(sheikhIdVal) : null;

  const absenceReason = document.getElementById('absenceReason')?.value || '';

  return {

    studentId,

    attendanceStatus,

    readingMode,

    qari,

    rawi,

    tareeq,

    passageStatus,

    revisitNotes,

    surah,

    toSurah,

    fromVerse,

    toVerse,

    pageNumber,

    juzNumber,

    hizbNumber,

    rubNumber,

    rubOverall,

    tajweedErrors,

    grade,

    sheikhId,

    absenceReason

  };

}

function markSessionFormDirty() {
  appState.sessionFormDirtyByUserInput = true;
}

function clearSessionFormDirty() {
  appState.sessionFormDirtyByUserInput = false;
}

window.markSessionFormDirty = markSessionFormDirty;
window.clearSessionFormDirty = clearSessionFormDirty;

function hasUnsavedSessionChanges() {
  const s = getCurrentSessionFormState();
  if (!s.studentId) return false;

  // إذا لم يقم المستخدم بأي تعديل يدوي حي على النموذج، فلا توجد تغييرات غير محفوظة
  if (!appState.sessionFormDirtyByUserInput) {
    return false;
  }

  const tajweedErrorsEl = document.getElementById('tajweedErrorsArea');
  const revisitNotesEl = document.getElementById('sessRevisitNotes');
  const hasManualErrors = tajweedErrorsEl && tajweedErrorsEl.value && tajweedErrorsEl.value.trim().length > 0;
  const hasManualNotes = revisitNotesEl && revisitNotesEl.value && revisitNotesEl.value.trim().length > 0;

  return Boolean(
    hasManualErrors ||
    hasManualNotes ||
    (s.passageStatus && s.passageStatus !== 'passed') ||
    appState.sessionRecitationActive
  );
}

/* =========================================================

   تصفير واجهة تسجيل الجلسات بالكامل وإعادتها لحالة البداية الافتراضية

   ========================================================= */

async function resetSessionFormToInitialDefault(showFeedback = false, preserveSheikh = false) {

  // 1. إعادة اختيار الطالب إلى: -- اختر الطالب --

  const studentSelect = document.getElementById('sessStudentSelect');

  if (studentSelect) {

    studentSelect.value = '';

  }

  appState.activeSessionStudentId = null;

  // 2. معالجة اختيار الشيخ المقرئ: الحفاظ عليه عند حفظ الجلسة أو تصفيره عند التصفير اليدوي

  const sessSheikh = document.getElementById('sessSheikhSelect');

  const headerSheikh = document.getElementById('headerSheikhSelect');

  if (preserveSheikh) {

    const activeSheikhId = (sessSheikh && sessSheikh.value) || appState.activeSheikhId || (headerSheikh && headerSheikh.value);

    if (activeSheikhId) {

      const parsedId = parseInt(activeSheikhId) || activeSheikhId;

      appState.activeSheikhId = parsedId;

      if (sessSheikh) sessSheikh.value = String(parsedId);

      if (headerSheikh) headerSheikh.value = String(parsedId);

      sessionStorage.setItem('activeSheikhId', String(parsedId));

      if (typeof updateSessSheikhUI === 'function') {

        updateSessSheikhUI(parsedId);

      }

      if (typeof syncSessionStudentsWithActiveSheikh === 'function') {

        syncSessionStudentsWithActiveSheikh(parsedId, null);

      }

    } else {
    await syncGlobalActiveSheikh(null);


      if (typeof syncSessionStudentsWithActiveSheikh === 'function') {

        syncSessionStudentsWithActiveSheikh(null);

      }

    }

  } else {

    if (sessSheikh) {

      sessSheikh.value = '';

    }

    if (headerSheikh) {

      headerSheikh.value = '';

    }

    appState.activeSheikhId = null;

    appState.activeSessionStudentId = null;

    appState.currentProfileStudentId = null;

    localStorage.removeItem('preferredSheikhId');

    sessionStorage.removeItem('activeSheikhId');

    if (typeof updateSessSheikhUI === 'function') {

      updateSessSheikhUI(null);

    }

    if (typeof syncSessionStudentsWithActiveSheikh === 'function') {

      syncSessionStudentsWithActiveSheikh(null);

    }

    if (typeof syncDossierStudentsWithActiveSheikh === 'function') {

      syncDossierStudentsWithActiveSheikh(null);

    }

    if (typeof updateTajweedNotesSheikhLabel === 'function') {

      updateTajweedNotesSheikhLabel(null);

    }

    window.currentSessionCircleId = null;

    if (typeof renderSessionCircleContextBar === 'function') {

      renderSessionCircleContextBar(null);

    }

    if (typeof selectSessionActiveCircle === 'function') {

      selectSessionActiveCircle(null);

    }

    window.recentSessionsCache = [];

    if (typeof loadRecentSessions === 'function') {

      await loadRecentSessions(null);

    }

    if (typeof updateRecentSessionsFilterCounts === 'function') {

      updateRecentSessionsFilterCounts();

    }

    if (typeof renderRecentSessionsList === 'function') {

      renderRecentSessionsList();

    }

    if (typeof loadStudents === 'function') {

      await loadStudents(null);

    }

    if (typeof loadGlobalStats === 'function') {

      await loadGlobalStats(null);

    }

  }

  // 3. إعادة قسم نظام التلاوة والإقراء إلى خيار: الرواية (رواية مفردة) بتهيئة برمجية صامتة

  appState.isSettingRecitationProgrammatically = true;

  try {

    if (typeof onQiraatTypeChanged === 'function') {

      onQiraatTypeChanged('riwayah');

    }

    const qariSelect = document.getElementById('sessQariSelect');

    if (qariSelect) {

      qariSelect.value = 'عاصم الكوفي';

    }

    if (typeof populateRuwatForQari === 'function') {

      populateRuwatForQari('عاصم الكوفي');

    }

    const rawiSelect = document.getElementById('sessRawiSelect');

    if (rawiSelect) {

      rawiSelect.value = 'حفص (عن عاصم)';

    }

    if (typeof populateTareeqForQari === 'function') {

      populateTareeqForQari('عاصم الكوفي');

    }

    const tareeqSelect = document.getElementById('sessTareeqSelect');

    if (tareeqSelect) {

      tareeqSelect.value = 'من طريق الشاطبية';

    }

    if (typeof updateSessionPathBadge === 'function') {

      updateSessionPathBadge();

    }

    appState.activeKhatmahPath = null;

    appState.pendingRecitationChange = null;

    const recModal = document.getElementById('recitationSystemConfirmModal');

    if (recModal) {

      recModal.style.display = 'none';

      recModal.classList.remove('active');

    }

  } finally {

    appState.isSettingRecitationProgrammatically = false;

  }

  // 4. إعادة طريقة القراءة إلى الوضع الافتراضي (نظراً من المصحف)

  const rNadhar = document.getElementById('sessReadingModeNadhar');

  const rGhayb = document.getElementById('sessReadingModeGhayb');

  if (rNadhar) rNadhar.checked = true;

  if (rGhayb) rGhayb.checked = false;

  appState.confirmedReadingMode = 'القراءة نظراً من المصحف';

  // 5. تصفير الحقول ومواضع الآيات والتجويد والملاحظات

  clearSessionFormDraft();

  // 6. استدعاء تفريغ شاشة الطالب وبطاقات المتابعة

  await onSessionStudentChanged(true);

  if (typeof hideLiveAyahViewer === 'function') {

    hideLiveAyahViewer();

  }

  appState.currentAyahData = null;
  appState.sessionRecitationActive = false;

  applySessionFormGenderConcordance(null);

  appState.pendingUnsavedAction = null;

  if (typeof updateRecentSessionsFilterCounts === 'function') {

    updateRecentSessionsFilterCounts();

  }

  if (typeof renderRecentSessionsList === 'function') {

    renderRecentSessionsList();

  }

  if (showFeedback && typeof showToast === 'function') {

    showToast('تم تصفير النموذج وتفريغ كافة الحقول بنجاح 🔄', 'info', 3000);

  }

  if (typeof toggleMasterySection === 'function') {
    toggleMasterySection(false);
  }

  clearSessionFormDirty();

}

window.resetSessionFormToInitialDefault = resetSessionFormToInitialDefault;

/* =========================================================
   نظام توقيت جلسات التسميع المباشر (Live Session Timer Engine)
   ========================================================= */
let sessionTimerState = {
  studentId: null,
  startTime: null,
  startTimeStr: null,
  accumulatedSeconds: 0,
  lastResumeTimestamp: null,
  isRunning: false,
  isPaused: false,
  intervalId: null
};

function formatArabicTime(date = new Date()) {
  const d = (date instanceof Date) ? date : new Date(date);
  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const isPM = hours >= 12;
  const ampm = isPM ? 'م' : 'ص';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  const hoursStr = String(hours).padStart(2, '0');
  return `${hoursStr}:${minutes} ${ampm}`;
}

function formatDurationDisplay(totalSeconds) {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) {
    return `${s} ثانية`;
  }
  if (s === 0) {
    return `${m} دقيقة`;
  }
  return `${m} د و ${s} ث`;
}

function formatTimerClock(totalSeconds) {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function updateLiveTimerUI() {
  const badge = document.getElementById('sessionLiveTimerBadge');
  if (!badge) return;

  const clockEl = document.getElementById('sessionTimerDisplay');
  const statusBadgeEl = document.getElementById('sessionTimerStatusBadge');

  if (!sessionTimerState.startTimeStr) {
    badge.style.display = 'inline-flex';
    badge.classList.add('is-idle');
    badge.classList.remove('is-paused');
    badge.title = 'عداد توقيت التسميع الحي (يبدأ تلقائياً عند المتابعة أو اضغط هنا للبدء/الإيقاف)';
    if (clockEl) clockEl.textContent = '00:00';
    if (statusBadgeEl) statusBadgeEl.textContent = 'جاهز';
    return;
  }

  badge.style.display = 'inline-flex';
  badge.classList.remove('is-idle');

  const now = Date.now();
  let currentTotal = sessionTimerState.accumulatedSeconds;
  if (sessionTimerState.isRunning && !sessionTimerState.isPaused && sessionTimerState.lastResumeTimestamp) {
    currentTotal += Math.floor((now - sessionTimerState.lastResumeTimestamp) / 1000);
  }

  if (clockEl) clockEl.textContent = formatTimerClock(currentTotal);

  if (sessionTimerState.isPaused) {
    badge.classList.add('is-paused');
    badge.title = `توقيت التسميع متوقف مؤقتاً (بدأ: ${sessionTimerState.startTimeStr}) - اضغط للاستئناف`;
    if (statusBadgeEl) statusBadgeEl.textContent = 'متوقف مؤقتاً';
  } else {
    badge.classList.remove('is-paused');
    badge.title = `توقيت التسميع المباشر نشط (بدأ: ${sessionTimerState.startTimeStr}) - اضغط للإيقاف المؤقت`;
    if (statusBadgeEl) statusBadgeEl.textContent = 'نشط';
  }
}

function toggleSessionTimerManual() {
  if (!sessionTimerState.isRunning && !sessionTimerState.isPaused) {
    const studentSelect = document.getElementById('sessStudentSelect');
    const studentId = studentSelect ? studentSelect.value : null;
    startSessionTimer(studentId || appState.activeSessionStudentId);
    showToast('تم بدء توقيت التسميع ⏱️', 'info');
  } else if (sessionTimerState.isRunning && !sessionTimerState.isPaused) {
    pauseSessionTimer();
    showToast('تم إيقاف التوقيت مؤقتاً ⏸️', 'info');
  } else if (sessionTimerState.isPaused) {
    resumeSessionTimer(null, sessionTimerState.studentId || appState.activeSessionStudentId);
    showToast('تم استئناف توقيت التسميع ▶️', 'info');
  }
}

function startSessionTimer(studentId) {
  if (sessionTimerState.intervalId) {
    clearInterval(sessionTimerState.intervalId);
    sessionTimerState.intervalId = null;
  }
  sessionTimerState.studentId = studentId || appState.activeSessionStudentId;
  sessionTimerState.startTime = new Date();
  sessionTimerState.startTimeStr = formatArabicTime(sessionTimerState.startTime);
  sessionTimerState.accumulatedSeconds = 0;
  sessionTimerState.lastResumeTimestamp = Date.now();
  sessionTimerState.isRunning = true;
  sessionTimerState.isPaused = false;

  updateLiveTimerUI();
  sessionTimerState.intervalId = setInterval(updateLiveTimerUI, 1000);
}

function pauseSessionTimer() {
  const now = Date.now();
  if (sessionTimerState.isRunning && !sessionTimerState.isPaused && sessionTimerState.lastResumeTimestamp) {
    sessionTimerState.accumulatedSeconds += Math.floor((now - sessionTimerState.lastResumeTimestamp) / 1000);
    sessionTimerState.lastResumeTimestamp = null;
  }
  if (sessionTimerState.intervalId) {
    clearInterval(sessionTimerState.intervalId);
    sessionTimerState.intervalId = null;
  }
  sessionTimerState.isRunning = false;
  sessionTimerState.isPaused = true;

  updateLiveTimerUI();

  if (!sessionTimerState.startTimeStr) {
    return null;
  }

  return {
    studentId: sessionTimerState.studentId,
    startTime: sessionTimerState.startTime,
    startTimeStr: sessionTimerState.startTimeStr,
    accumulatedSeconds: sessionTimerState.accumulatedSeconds,
    formattedDuration: formatDurationDisplay(sessionTimerState.accumulatedSeconds)
  };
}

function resumeSessionTimer(timingData, studentId) {
  if (sessionTimerState.intervalId) {
    clearInterval(sessionTimerState.intervalId);
    sessionTimerState.intervalId = null;
  }
  if (timingData) {
    sessionTimerState.studentId = studentId || timingData.studentId || appState.activeSessionStudentId;
    sessionTimerState.startTime = timingData.startTime ? new Date(timingData.startTime) : new Date();
    sessionTimerState.startTimeStr = timingData.startTimeStr || formatArabicTime(sessionTimerState.startTime);
    sessionTimerState.accumulatedSeconds = timingData.accumulatedSeconds || 0;
    sessionTimerState.lastResumeTimestamp = Date.now();
    sessionTimerState.isRunning = true;
    sessionTimerState.isPaused = false;
  } else {
    sessionTimerState.studentId = studentId || appState.activeSessionStudentId;
    sessionTimerState.startTime = new Date();
    sessionTimerState.startTimeStr = formatArabicTime(sessionTimerState.startTime);
    sessionTimerState.accumulatedSeconds = 0;
    sessionTimerState.lastResumeTimestamp = Date.now();
    sessionTimerState.isRunning = true;
    sessionTimerState.isPaused = false;
  }

  updateLiveTimerUI();
  sessionTimerState.intervalId = setInterval(updateLiveTimerUI, 1000);
}

function finalizeSessionTimer() {
  if (sessionTimerState.intervalId) {
    clearInterval(sessionTimerState.intervalId);
    sessionTimerState.intervalId = null;
  }
  const now = Date.now();
  if (sessionTimerState.isRunning && !sessionTimerState.isPaused && sessionTimerState.lastResumeTimestamp) {
    sessionTimerState.accumulatedSeconds += Math.floor((now - sessionTimerState.lastResumeTimestamp) / 1000);
    sessionTimerState.lastResumeTimestamp = null;
  }
  sessionTimerState.isRunning = false;
  sessionTimerState.isPaused = false;

  if (!sessionTimerState.startTimeStr) {
    return null;
  }

  const endTime = new Date();
  const endTimeStr = formatArabicTime(endTime);
  const totalSec = Math.max(1, sessionTimerState.accumulatedSeconds);
  const totalMin = Math.max(1, Math.round(totalSec / 60));
  const durDisplay = formatDurationDisplay(totalSec);

  return {
    start_time: sessionTimerState.startTimeStr,
    end_time: endTimeStr,
    duration_minutes: totalMin,
    duration_display: durDisplay,
    total_seconds: totalSec
  };
}

function resetSessionTimer() {
  if (sessionTimerState.intervalId) {
    clearInterval(sessionTimerState.intervalId);
    sessionTimerState.intervalId = null;
  }
  sessionTimerState = {
    studentId: null,
    startTime: null,
    startTimeStr: null,
    accumulatedSeconds: 0,
    lastResumeTimestamp: null,
    isRunning: false,
    isPaused: false,
    intervalId: null
  };
  updateLiveTimerUI();
}

window.formatArabicTime = formatArabicTime;
window.formatDurationDisplay = formatDurationDisplay;
window.startSessionTimer = startSessionTimer;
window.pauseSessionTimer = pauseSessionTimer;
window.resumeSessionTimer = resumeSessionTimer;
window.finalizeSessionTimer = finalizeSessionTimer;
window.resetSessionTimer = resetSessionTimer;
window.toggleSessionTimerManual = toggleSessionTimerManual;


function clearSessionFormDraft() {
  if (typeof resetSessionTimer === 'function') resetSessionTimer();

  const prevSetting = appState.isSettingRecitationProgrammatically;

  appState.isSettingRecitationProgrammatically = true;

  try {

    const ids = [

      

      'sessSurah', 'sessToSurah', 'sessFromVerse', 'sessToVerse',

      'sessPageNumber', 'sessJuzNumber', 'sessHizbNumber', 'sessRubNumber', 'sessRubOverallNumber',

      'tajweedErrorsArea', 'sessGrade', 'absenceReason', 'sessRevisitNotes'

    ];

    ids.forEach(id => {

      const el = document.getElementById(id);

      if (el) el.value = '';

    });

    const divBox = document.getElementById('quranDivisionIndicatorBox');

    if (divBox) divBox.style.display = 'none';

    if (typeof hideLiveAyahViewer === 'function') {

      hideLiveAyahViewer();

    }

    appState.currentAyahData = null;
  appState.sessionRecitationActive = false;

    const revisitBox = document.getElementById('sessRevisitNotesBox');

    if (revisitBox) revisitBox.style.display = 'none';

    const passedRadio = document.getElementById('sessPassagePassed');

    if (passedRadio) passedRadio.checked = true;

    if (typeof resetQiraatSelection === 'function') {

      resetQiraatSelection(false);

    }

    const rNadhar = document.getElementById('sessReadingModeNadhar');

    if (rNadhar) rNadhar.checked = true;

    appState.confirmedReadingMode = 'القراءة نظراً من المصحف';

    const rPresent = document.querySelector('input[name="attendanceStatus"][value="present"]');

    if (rPresent) rPresent.checked = true;

    const submitBtnSpan = document.querySelector('#sessionForm button[type="submit"] span');

    if (submitBtnSpan) {

      submitBtnSpan.textContent = 'حفظ الجلسة وتوثيقها';

    }

    const absenceBox = document.getElementById('absenceReasonBox');

    if (absenceBox) absenceBox.style.display = 'none';

    const recitationBox = document.getElementById('recitationDetailsBox');

    if (recitationBox) recitationBox.style.display = 'block';

    const gradeBox = document.getElementById('sessGradeContainer');

    if (gradeBox) gradeBox.style.display = 'block';

    const masterySec = document.getElementById('masteryTrackingSection');

    if (masterySec) masterySec.style.display = 'block';

  } finally {

    appState.isSettingRecitationProgrammatically = prevSetting;

  }

}

function formatTimeAgo(isoString) {

  if (!isoString) return '';

  const date = new Date(isoString);

  const diffMs = Date.now() - date.getTime();

  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return 'الآن';

  if (diffMins === 1) return 'منذ دقيقة';

  if (diffMins === 2) return 'منذ دقيقتين';

  if (diffMins < 11) return `منذ ${diffMins} دقائق`;

  if (diffMins < 60) return `منذ ${diffMins} دقيقة`;

  const diffHours = Math.floor(diffMins / 60);

  if (diffHours === 1) return 'منذ ساعة';

  if (diffHours === 2) return 'منذ ساعتين';

  if (diffHours < 24) return `منذ ${diffHours} ساعات`;

  const y = date.getFullYear();

  const m = String(date.getMonth() + 1).padStart(2, '0');

  const d = String(date.getDate()).padStart(2, '0');

  return `${y}-${m}-${d}`;

}

function renderWaitingQueue() {

  const queue = appState.waitingQueue || [];

  const badge = document.getElementById('waitingQueueCountBadge');

  const container = document.getElementById('waitingQueueList');

  if (badge) badge.textContent = queue.length;

  if (!container) return;

  if (queue.length === 0) {

    container.innerHTML = `

      <div class="waiting-empty-msg">

        لا يوجد طلاب في قائمة الانتظار حالياً. عند مغادرة أي طالب أثناء التسميع، اضغط زر "وضع في قائمة الانتظار" لحفظ قراءته واستئنافها فور عودته.

      </div>

    `;

    return;

  }

  container.innerHTML = queue.map(item => {

    const parts = [];

    if (item.surah) {

      const toSurahPart = (item.to_surah && item.to_surah !== item.surah) ? ` إلى ${item.to_surah}` : '';

      parts.push(`سورة ${item.surah}${toSurahPart}`);

    }

    if (item.from_verse && item.to_verse) {

      parts.push(`الآيات (${item.from_verse} - ${item.to_verse})`);

    } else if (item.from_verse) {

      parts.push(`من الآية ${item.from_verse}`);

    }

    if (item.grade) parts.push(`التقييم: ${item.grade}`);

    const detailsText = parts.length > 0 ? parts.join(' • ') : 'مسودة تسميع محفوظة';

    const timeAgo = formatTimeAgo(item.timestamp);

    return `

      <div class="waiting-item-card" id="waiting-item-${item.student_id}">

        <div class="waiting-item-top">

          <div class="waiting-item-name"><img class="app-icon app-icon-sm" src="/static/assets/icons/student.png" alt="طالب"> ${item.student_name}</div>

          <div class="waiting-item-time">${timeAgo}</div>

        </div>

        <div class="waiting-item-details">

          <img class="app-icon app-icon-sm" src="/static/assets/icons/quran.png" alt="موضع"> ${detailsText}

        </div>

        ${item.timing ? `
          <div class="waiting-item-timing">
            ⏱️ التسميع متوقف مؤقتاً عند: <strong>${item.timing.formattedDuration}</strong> (بدأ ${item.timing.startTimeStr})
          </div>
        ` : ''}

        <div class="waiting-item-actions">

          <button type="button" class="btn-resume-waiting" onclick="resumeWaitingStudent(${item.student_id})">

            <img class="app-icon app-icon-btn" src="/static/assets/icons/play.png" alt="استئناف"> استئناف التسميع

          </button>

          <button type="button" class="btn-remove-waiting" onclick="removeFromWaitingQueue(${item.student_id})" title="إلغاء وحذف من قائمة الانتظار">

            <img class="app-icon app-icon-btn" src="/static/assets/icons/trash.png" alt="حذف"> حذف

          </button>

        </div>

      </div>

    `;

  }).join('');

}

function putCurrentStudentOnHold(afterHoldCallback = null) {

  const s = getCurrentSessionFormState();

  if (!s.studentId) {

    showToast('يرجى اختيار طالب أولاً لوضعه في قائمة الانتظار', 'error');

    return;

  }

  if (s.attendanceStatus && s.attendanceStatus !== 'present') {

    showToast('وضع الطالب في قائمة الانتظار مخصص لجلسات التسميع الحاضرة فقط ⏳', 'warning');

    return;

  }

  const student = appState.students.find(st => st.id === s.studentId);

  const studentName = student ? (student.name + (student.nickname ? ` (${student.nickname})` : '')) : `طالب #${s.studentId}`;

  const timingData = (typeof pauseSessionTimer === 'function') ? pauseSessionTimer() : null;

  const entry = {
    timing: timingData,

    student_id: s.studentId,

    student_name: studentName,

    gender: student ? student.gender : 'ذكر',

    surah: s.surah,

    to_surah: s.toSurah,

    from_verse: s.fromVerse,

    to_verse: s.toVerse,

    page_number: s.pageNumber,

    juz_number: s.juzNumber,

    hizb_number: s.hizbNumber,

    rub_number: s.rubNumber,

    tajweed_errors_text: s.tajweedErrors,

    grade: s.grade,

    sheikh_id: s.sheikhId,

    ayah_text: appState.currentAyahData ? appState.currentAyahData.ayah_text : null,

    timestamp: new Date().toISOString()

  };

  appState.waitingQueue = (appState.waitingQueue || []).filter(item => item.student_id !== s.studentId);

  appState.waitingQueue.unshift(entry);

  try {

    localStorage.setItem('sessionWaitingQueue', JSON.stringify(appState.waitingQueue));

  } catch (e) {

    console.error('خطأ في حفظ قائمة الانتظار في التخزين المحلي:', e);

  }

  renderWaitingQueue();

  appState.activeKhatmahPath = null;

  appState.pendingRecitationChange = null;

  const recModalHold = document.getElementById('recitationSystemConfirmModal');

  if (recModalHold) {

    recModalHold.style.display = 'none';

    recModalHold.classList.remove('active');

  }

  clearSessionFormDraft();

  showToast(`تم وضع الطالب (${studentName}) في قائمة الانتظار لحين عودته ⏳`, 'success');

  if (typeof afterHoldCallback === 'function') {

    afterHoldCallback();

  } else {

    const studentSelect = document.getElementById('sessStudentSelect');

    if (studentSelect) {

      studentSelect.value = '';

    }

    appState.activeSessionStudentId = null;

    onSessionStudentChanged(true);

  }

}

async function resumeWaitingStudent(studentId, forceResume = false) {

  // تثبيت خيار "حاضر" تلقائياً عند استئناف جلسة الطالب من قائمة الانتظار

  const rPresentRes = document.querySelector('input[name="attendanceStatus"][value="present"]');

  if (rPresentRes) rPresentRes.checked = true;

  const absenceBoxRes = document.getElementById('absenceReasonBox');

  if (absenceBoxRes) absenceBoxRes.style.display = 'none';

  const recitationBoxRes = document.getElementById('recitationDetailsBox');

  if (recitationBoxRes) recitationBoxRes.style.display = 'block';

  const targetId = parseInt(studentId);

  if (!forceResume && hasUnsavedSessionChanges() && appState.activeSessionStudentId && appState.activeSessionStudentId !== targetId) {

    openUnsavedWarningModal({

      type: 'resume_waiting',

      targetStudentId: targetId

    });

    return;

  }

  const index = (appState.waitingQueue || []).findIndex(item => item.student_id === targetId);

  if (index === -1) {

    showToast('لم يتم العثور على الطالب في قائمة الانتظار', 'error');

    return;

  }

  const item = appState.waitingQueue[index];

  appState.waitingQueue.splice(index, 1);

  try {

    localStorage.setItem('sessionWaitingQueue', JSON.stringify(appState.waitingQueue));

  } catch (e) {

    console.error('خطأ في تحديث قائمة الانتظار:', e);

  }

  renderWaitingQueue();

  if (appState.activeScreen !== 'screen-sessions') {

    switchScreen('screen-sessions', true);

  }

  const studentSelect = document.getElementById('sessStudentSelect');

  if (studentSelect) {

    studentSelect.value = item.student_id;

  }

  appState.activeSessionStudentId = item.student_id;

  await onSessionStudentChanged(true);

  // استعادة مدخلات جلسة التسميع المحفوظة بدقة

  const surahEl = document.getElementById('sessSurah');

  if (surahEl && item.surah) {

    surahEl.value = item.surah;

    if (typeof updateSurahVersesCount === 'function') updateSurahVersesCount();

  }

  const toSurahEl = document.getElementById('sessToSurah');

  if (toSurahEl && item.to_surah) toSurahEl.value = item.to_surah;

  const fromVerseEl = document.getElementById('sessFromVerse');

  if (fromVerseEl && item.from_verse) fromVerseEl.value = item.from_verse;

  const toVerseEl = document.getElementById('sessToVerse');

  if (toVerseEl && item.to_verse) toVerseEl.value = item.to_verse;

  const pageEl = document.getElementById('sessPageNumber');

  if (pageEl && item.page_number) pageEl.value = item.page_number;

  const juzEl = document.getElementById('sessJuzNumber');

  if (juzEl && item.juz_number) juzEl.value = item.juz_number;

  const hizbEl = document.getElementById('sessHizbNumber');

  if (hizbEl && item.hizb_number) hizbEl.value = item.hizb_number;

  const rubEl = document.getElementById('sessRubNumber');

  if (rubEl && item.rub_number) rubEl.value = item.rub_number;

  const rubOverallEl = document.getElementById('sessRubOverallNumber');

  if (rubOverallEl && item.rub_overall) rubOverallEl.value = item.rub_overall;

  const tajweedArea = document.getElementById('tajweedErrorsArea');

  if (tajweedArea && item.tajweed_errors_text) tajweedArea.value = item.tajweed_errors_text;

  const gradeEl = document.getElementById('sessGrade');

  if (gradeEl) setSelectValueSafely(gradeEl, item.grade || '', { allowDynamic: true });

  if (item.sheikh_id) {

    const sheikhEl = document.getElementById('sessSheikhSelect') || document.getElementById('headerSheikhSelect');

    if (sheikhEl) sheikhEl.value = item.sheikh_id;

  }

  if (item.surah && item.from_verse) {

    if (typeof onAyahInput === 'function') {

      onAyahInput();

    } else if (typeof fetchLiveAyah === 'function') {

      fetchLiveAyah();

    }

  }

  const form = document.getElementById('sessionForm');

  if (form) {

    form.scrollIntoView({ behavior: 'smooth', block: 'start' });

  }

  if (item.timing) {
    resumeSessionTimer(item.timing, targetId);
  } else {
    startSessionTimer(targetId);
  }

  showToast(`تم استئناف جلسة الطالب (${item.student_name}) بنجاح ▶️`, 'success');

}

function removeFromWaitingQueue(studentId) {

  const item = (appState.waitingQueue || []).find(it => it.student_id == studentId);

  const studentName = item ? item.student_name : `طالب #${studentId}`;

  appState.waitingQueue = (appState.waitingQueue || []).filter(it => it.student_id != studentId);

  try {

    localStorage.setItem('sessionWaitingQueue', JSON.stringify(appState.waitingQueue));

  } catch (e) {

    console.error('خطأ في تحديث قائمة الانتظار:', e);

  }

  renderWaitingQueue();

  showToast(`تم إزالة الطالب (${studentName}) من قائمة الانتظار`, 'info');

}

function openUnsavedWarningModal(context) {

  appState.pendingUnsavedAction = context;

  const modal = document.getElementById('unsavedWarningModal');

  if (!modal) return;

  const currentId = appState.activeSessionStudentId || document.getElementById('sessStudentSelect')?.value;

  const currentStudent = appState.students.find(s => s.id == currentId);

  const studentName = currentStudent ? (currentStudent.name + (currentStudent.nickname ? ` (${currentStudent.nickname})` : '')) : `طالب #${currentId || '--'}`;

  const nameEl = document.getElementById('unsavedStudentName');

  if (nameEl) nameEl.textContent = studentName;

  applySessionFormGenderConcordance(currentStudent);
  if (currentStudent && currentStudent.assigned_sheikh_id) {
    updateTajweedNotesSheikhLabel(currentStudent.assigned_sheikh_id);
  }

  const summaryEl = document.getElementById('unsavedDetailsSummary');

  if (summaryEl) {

    const state = getCurrentSessionFormState();

    const parts = [];

    if (state.surah) {

      const toSurahPart = (state.toSurah && state.toSurah !== state.surah) ? ` إلى ${state.toSurah}` : '';

      parts.push(`📖 السورة: ${state.surah}${toSurahPart}`);

    }

    if (state.fromVerse && state.toVerse) {

      parts.push(`🔢 الآيات: (${state.fromVerse} إلى ${state.toVerse})`);

    } else if (state.fromVerse) {

      parts.push(`🔢 من الآية: ${state.fromVerse}`);

    }

    if (state.tajweedErrors && state.tajweedErrors.trim()) {

      const preview = state.tajweedErrors.trim().length > 40 ? state.tajweedErrors.trim().substring(0, 40) + '...' : state.tajweedErrors.trim();

      parts.push(`📝 أحكام التجويد: "${preview}"`);

    }

    if (state.grade) {

      parts.push(`⭐ التقييم: ${state.grade}`);

    }

    summaryEl.innerHTML = parts.length > 0 ? parts.join('<br>') : 'توجد بيانات تسميع مسجلة في النموذج لم يتم حفظها';

  }

  modal.classList.add('active');

}

function closeUnsavedWarningModal() {

  const modal = document.getElementById('unsavedWarningModal');

  if (modal) {

    modal.classList.remove('active');

  }

  // إذا كان الإجراء تغيير الطالب في القائمة، نعيد القائمة للطالب الأصلي

  if (appState.pendingUnsavedAction && appState.pendingUnsavedAction.type === 'change_student') {

    const studentSelect = document.getElementById('sessStudentSelect');

    if (studentSelect && appState.activeSessionStudentId) {

      studentSelect.value = appState.activeSessionStudentId;

    }

  }

  appState.pendingUnsavedAction = null;

}

function confirmPutOnHold() {

  const pending = appState.pendingUnsavedAction;

  appState.pendingUnsavedAction = null;

  const modal = document.getElementById('unsavedWarningModal');

  if (modal) modal.classList.remove('active');

  putCurrentStudentOnHold(() => {

    if (pending) {

      resolvePendingAction(pending);

    }

  });

}

function confirmSaveCurrentSession() {

  const modal = document.getElementById('unsavedWarningModal');

  if (modal) modal.classList.remove('active');

  const form = document.getElementById('sessionForm');

  if (form) {

    if (typeof form.requestSubmit === 'function') {

      form.requestSubmit();

    } else {

      const submitBtn = form.querySelector('button[type="submit"]');

      if (submitBtn) submitBtn.click();

    }

  }

}

function confirmDiscardSession() {

  const pending = appState.pendingUnsavedAction;

  appState.pendingUnsavedAction = null;

  clearSessionFormDraft();
  clearSessionFormDirty();

  const modal = document.getElementById('unsavedWarningModal');

  if (modal) modal.classList.remove('active');

  if (pending) {

    resolvePendingAction(pending);

  }

}

function resolvePendingAction(action) {

  if (!action) return;

  if (action.type === 'switch_screen') {

    switchScreen(action.targetScreen, true);

    if (action.targetSubTab) {

      switchMembersTab(action.targetSubTab);

    }

  } else if (action.type === 'change_student') {

    const studentSelect = document.getElementById('sessStudentSelect');

    if (studentSelect) {

      studentSelect.value = action.targetStudentId || '';

      appState.activeSessionStudentId = action.targetStudentId ? parseInt(action.targetStudentId) : null;

      onSessionStudentChanged(true);

    }

  } else if (action.type === 'start_session') {

    const studentSelect = document.getElementById('sessStudentSelect');

    if (studentSelect) {

      studentSelect.value = action.targetStudentId || '';

      appState.activeSessionStudentId = action.targetStudentId ? parseInt(action.targetStudentId) : null;

      switchScreen('screen-sessions', true);

      onSessionStudentChanged(true);

    }

  } else if (action.type === 'resume_waiting') {

    resumeWaitingStudent(action.targetStudentId, true);

  } else if (action.type === 'start_appointment_session') {

    startSessionFromAppointment(action.appointmentId);

  }

}

/* =========================================================

   أحداث نموذج تسجيل الجلسة اليومية

   ========================================================= */

function initSessionFormEvents() {

  // ربط مستمعات التعديل الحي للنموذج لتفعيل الحماية فقط عند الإدخال اليدوي الحقيقي
  const dirtyInputs = [
    'tajweedErrorsArea',
    'sessRevisitNotes',
    'sessSurah',
    'sessToSurah',
    'sessFromVerse',
    'sessToVerse',
    'sessGrade',
    'absenceReason'
  ];
  dirtyInputs.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', markSessionFormDirty);
      el.addEventListener('change', markSessionFormDirty);
    }
  });
  document.querySelectorAll('input[name="sessionPassageStatus"], input[name="attendanceStatus"]').forEach(radio => {
    radio.addEventListener('change', markSessionFormDirty);
  });

  const dateInp = document.getElementById('sessDate');

  if (dateInp) {

    dateInp.addEventListener('change', syncSessDateDisplay);

    dateInp.addEventListener('input', syncSessDateDisplay);

  }

  // التبديل بين الحضور والغياب

  const attendanceRadios = document.querySelectorAll('input[name="attendanceStatus"]');

  const absenceBox = document.getElementById('absenceReasonBox');

  const recitationBox = document.getElementById('recitationDetailsBox');

  const gradeBox = document.getElementById('sessGradeContainer');

  const masterySec = document.getElementById('masteryTrackingSection');

  attendanceRadios.forEach(radio => {

    radio.addEventListener('change', (e) => {

      const val = e.target.value;

      const isPresent = (val === 'present');

      const isExcused = (val === 'excused');

      const isAbsent = (val === 'absent');

      // 1. Recitation and grade only when present

      if (recitationBox) recitationBox.style.display = isPresent ? 'block' : 'none';

      if (gradeBox) gradeBox.style.display = isPresent ? 'block' : 'none';

      if (masterySec) masterySec.style.display = isPresent ? 'block' : 'none';

      // 2. Excuse box only when excused

      if (absenceBox) absenceBox.style.display = isExcused ? 'block' : 'none';

      const reasonInput = document.getElementById('absenceReason');

      if (isExcused) {

        if (reasonInput && (reasonInput.value === 'غياب بدون عذر' || reasonInput.value === 'غياب بدون عذر مسبق')) {

          reasonInput.value = '';

        }

      } else if (isAbsent) {

        if (reasonInput) {

          reasonInput.value = 'غياب بدون عذر';

        }

      }

      // 3. تحديث نص زر الحفظ الرئيسي ديناميكياً ليعكس طبيعة الإجراء

      const submitBtnSpan = document.querySelector('#sessionForm button[type="submit"] span');

      if (submitBtnSpan) {

        const activeStudent = (appState.students || []).find(s => s.id == appState.activeSessionStudentId);

        const isFem = (typeof GenderGrammar !== 'undefined') ? GenderGrammar.isFemaleStudent(activeStudent) : false;

        if (isExcused) {

          submitBtnSpan.textContent = isFem ? 'حفظ عذر الطالبة وتوثيق السجل' : 'حفظ عذر الطالب وتوثيق السجل';

        } else if (isAbsent) {

          submitBtnSpan.textContent = isFem ? 'تسجيل غياب الطالبة في السجل' : 'تسجيل غياب الطالب في السجل';

        } else {

          submitBtnSpan.textContent = 'حفظ الجلسة وتوثيقها';

        }

      }

    });

  });

  // إرسال نموذج الجلسة

  const form = document.getElementById('sessionForm');

  form.addEventListener('submit', async (e) => {

    e.preventDefault();

    const recModalEl = document.getElementById('recitationSystemConfirmModal');

    if (recModalEl && recModalEl.style.display !== 'none') {

      recModalEl.style.display = 'none';

      recModalEl.classList.remove('active');

    }

    const studentId = document.getElementById('sessStudentSelect').value;

    if (!studentId) {

      showToast('يرجى اختيار الطالب أولاً', 'error');

      return;

    }

    const attendanceRadio = document.querySelector('input[name="attendanceStatus"]:checked');

    const attendanceVal = attendanceRadio ? attendanceRadio.value : 'present';

    const isPresent = (attendanceVal === 'present');

    const isExcused = (attendanceVal === 'excused');

    const isAbsent = (attendanceVal === 'absent');

    const attendanceStatus = isPresent ? 'present' : 'absent';

    const sessionDate = document.getElementById('sessDate').value;

    // صمام أمان حديدي: إذا اختار المقرئ "حاضر"، يستحيل الحفظ بدون تحديد السورة

    if (isPresent) {

      const selectedSurah = (document.getElementById('sessSurah')?.value || '').trim();

      if (!selectedSurah) {

        showToast('⚠️ لا يمكن حفظ جلسة الحضور بدون تحديد السورة الكريمة المقروءة', 'warning', 5000);

        const surahEl = document.getElementById('sessSurah');

        if (surahEl) {

          surahEl.focus();

          surahEl.scrollIntoView({ behavior: 'smooth', block: 'center' });

        }

        return;

      }

    

      // صمام أمان مسار التلاوة القرآني أحادي الاتجاه

      let toSurahVal = (document.getElementById('sessToSurah')?.value || '').trim();

      const fromVerseVal = parseInt(document.getElementById('sessFromVerse')?.value) || 0;

      const toVerseVal = parseInt(document.getElementById('sessToVerse')?.value) || 0;

      if (selectedSurah && fromVerseVal > 0 && toVerseVal > 0) {

        const fromIdx = typeof getSurahIndex === 'function' ? getSurahIndex(selectedSurah) : -1;

        const fromMax = typeof getSurahAyasCount === 'function' ? getSurahAyasCount(selectedSurah) : 0;

        const surahsList = appState.surahs || (appState.surahsInfo ? appState.surahsInfo.map(s => s.name) : []);

        // صمام الأمان المعماري: إذا كانت سورة النهاية فارغة ولكن آية النهاية تتجاوز آيات سورة البداية (مثل الفاتحة 25)
        if (!toSurahVal && fromMax > 0 && toVerseVal > fromMax) {

          if (fromIdx !== -1 && fromIdx + 1 < surahsList.length) {

            const nextSurahName = surahsList[fromIdx + 1];

            const nextMax = typeof getSurahAyasCount === 'function' ? getSurahAyasCount(nextSurahName) : 286;

            if (toVerseVal <= nextMax) {

              toSurahVal = nextSurahName;

              const toSurahEl = document.getElementById('sessToSurah');

              if (toSurahEl) toSurahEl.value = nextSurahName;

            }

          }

        }

        const toIdx = toSurahVal ? (typeof getSurahIndex === 'function' ? getSurahIndex(toSurahVal) : -1) : fromIdx;

        if (toIdx !== -1 && fromIdx !== -1 && toIdx < fromIdx) {

          showToast(`⚠️ خطأ في مسار التلاوة: سورة النهاية (${toSurahVal}) تسبق سورة البداية (${selectedSurah}). التلاوة تسير للأمام دائماً.`, 'error', 6000);

          return;

        }

        if (toIdx === fromIdx && toVerseVal < fromVerseVal) {

          showToast(`⚠️ خطأ في مسار التلاوة: آية النهاية (${toVerseVal}) أقل من آية البداية (${fromVerseVal}) في نفس سورة ${selectedSurah}. لا يمكن القراءة إلى الخلف.`, 'error', 6000);

          return;

        }

      }

}

    const ayahText = isPresent && appState.currentAyahData ? appState.currentAyahData.ayah_text : null;

    let absenceReasonVal = null;

    if (isExcused) {

      absenceReasonVal = (document.getElementById('absenceReason')?.value || '').trim() ||

                         (document.getElementById('absenceReasonSelect')?.value || '').trim() ||

                         'عذر مسبق مقبول';

    } else if (isAbsent) {

      absenceReasonVal = 'غياب بدون عذر';

    }

    const sessionTiming = (typeof finalizeSessionTimer === 'function') ? finalizeSessionTimer() : null;

    const payload = {

      student_id: parseInt(studentId),

      start_time: sessionTiming ? sessionTiming.start_time : null,

      end_time: sessionTiming ? sessionTiming.end_time : null,

      duration_minutes: sessionTiming ? sessionTiming.duration_minutes : null,

      duration_display: sessionTiming ? sessionTiming.duration_display : null,

      session_date: sessionDate,

      attendance_status: isPresent ? 'present' : 'absent',

      absence_reason: absenceReasonVal,

      surah: attendanceStatus === 'present' ? document.getElementById('sessSurah').value : null,

      to_surah: attendanceStatus === 'present' ? (document.getElementById('sessToSurah')?.value || null) : null,

      from_verse: attendanceStatus === 'present' && document.getElementById('sessFromVerse').value ? parseInt(document.getElementById('sessFromVerse').value) : null,

      to_verse: attendanceStatus === 'present' && document.getElementById('sessToVerse').value ? parseInt(document.getElementById('sessToVerse').value) : null,

      page_number: attendanceStatus === 'present' && document.getElementById('sessPageNumber').value ? parseInt(document.getElementById('sessPageNumber').value) : null,

      juz_number: attendanceStatus === 'present' && document.getElementById('sessJuzNumber').value ? parseInt(document.getElementById('sessJuzNumber').value) : null,

      hizb_number: attendanceStatus === 'present' && document.getElementById('sessHizbNumber').value ? parseInt(document.getElementById('sessHizbNumber').value) : null,

      rub_number: attendanceStatus === 'present' && document.getElementById('sessRubNumber').value ? parseInt(document.getElementById('sessRubNumber').value) : null,

      rub_in_hizb: attendanceStatus === 'present' && document.getElementById('sessRubNumber').value ? parseInt(document.getElementById('sessRubNumber').value) : null,

      rub_overall: attendanceStatus === 'present' ? (document.getElementById('sessRubOverallNumber')?.value ? parseInt(document.getElementById('sessRubOverallNumber').value) : (appState.currentAyahData ? (appState.currentAyahData.rub_overall || null) : null)) : null,

      rub_start_text: attendanceStatus === 'present' && appState.currentAyahData ? (appState.currentAyahData.rub_start_text || appState.currentAyahData.start_text || null) : null,

      ayah_text: ayahText,

      tajweed_errors_text: attendanceStatus === 'present' ? document.getElementById('tajweedErrorsArea').value : null,

      grade: (attendanceStatus === 'present' && document.getElementById('sessGrade')?.value) ? document.getElementById('sessGrade').value : null,

      sheikh_id: (document.getElementById('headerSheikhSelect')?.value || document.getElementById('sessSheikhSelect')?.value) ? parseInt(document.getElementById('headerSheikhSelect')?.value || document.getElementById('sessSheikhSelect').value) : null,

      appointment_id: appState.activeAppointmentId || null,

      track_id: window.currentSessionCircleId || null,

      lesson_type: document.getElementById("sessLessonTypeSelect")?.value || null,

      reading_mode: attendanceStatus === 'present' ? (document.querySelector('input[name="sessionReadingMode"]:checked')?.value || 'القراءة غيباً من الحفظ') : null,

      qari: attendanceStatus === 'present' ? (() => {

        const qiraatType = document.querySelector('input[name="qiraatSelectionType"]:checked')?.value || appState.activeQiraatType || 'riwayah';

        if (qiraatType === 'jam') {

          const checkedQaris = Array.from(document.querySelectorAll('.qari-checkbox:checked')).map(cb => cb.value);

          return checkedQaris.length > 0 ? checkedQaris.join('، ') : (document.getElementById('sessQariSelect')?.value || null);

        }

        return document.getElementById('sessQariSelect')?.value || null;

      })() : null,

      rawi: attendanceStatus === 'present' ? (() => {

        const qiraatType = document.querySelector('input[name="qiraatSelectionType"]:checked')?.value || appState.activeQiraatType || 'riwayah';

        if (qiraatType === 'jam') {

          return 'براوييه لجميع القراء المختارين (جمع قراءات)';

        }

        if (qiraatType === 'qiraah') {

          const curQari = document.getElementById('sessQariSelect')?.value;

          const config = curQari && typeof QIRAAT_CONFIG !== 'undefined' ? QIRAAT_CONFIG[curQari] : null;

          return config ? config.bothRuwat : (document.getElementById('sessRawiSelect')?.value || null);

        }

        return document.getElementById('sessRawiSelect')?.value || null;

      })() : null,

      tareeq: attendanceStatus === 'present' ? (document.getElementById('sessTareeqSelect')?.value || null) : null,

      passage_status: attendanceStatus === 'present' ? (document.querySelector('input[name="sessionPassageStatus"]:checked')?.value || 'passed') : null,

      revisit_notes: attendanceStatus === 'present' ? (document.getElementById('sessRevisitNotes')?.value?.trim() || null) : null

    };

    // =========================================================================
    // تطبيق المنطق الشرطي الدقيق على زر حفظ الجلسة:
    // الشروط الحاكمة (حالات بدء أو إعادة الختمة):
    // 1. بدء ختمة جديدة لطالب جديد
    // 2. بدء ختمة جديدة لطالب سابق
    // 3. إعادة ختمة لطالب سابق
    // =========================================================================
    const isNewKhatmahSession = !appState.currentStudentSessionInfo || 
                                appState.currentStudentSessionInfo.is_new_khatmah === true || 
                                !appState.currentStudentSessionInfo.has_previous_session || 
                                !appState.currentStudentSessionInfo.last_recitation;

    if (isNewKhatmahSession && isPresent) {
      // 1. التحقق من المقرئ
      const sheikhSelect = document.getElementById('sessSheikhSelect');
      const headerSheikhSelect = document.getElementById('headerSheikhSelect');
      let sheikhId = (sheikhSelect && sheikhSelect.value) ? parseInt(sheikhSelect.value) : null;
      if (!sheikhId && headerSheikhSelect && headerSheikhSelect.value) {
        sheikhId = parseInt(headerSheikhSelect.value);
        if (sheikhSelect) sheikhSelect.value = sheikhId;
      }
      const studentObj = (appState.students || []).find(s => String(s.id) === String(studentId));
      if (!sheikhId && studentObj && studentObj.assigned_sheikh_id) {
        sheikhId = parseInt(studentObj.assigned_sheikh_id);
        if (sheikhSelect) sheikhSelect.value = sheikhId;
      }

      if (!sheikhId) {
        showToast('⚠️ يرجى اختيار وتحديد الشيخ المقرئ للطالب أولاً لاعتماد المسار وحفظ الجلسة الأولى للختمة', 'warning', 6000);
        if (sheikhSelect) {
          sheikhSelect.focus();
          sheikhSelect.style.borderColor = '#ef4444';
          sheikhSelect.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => sheikhSelect.style.borderColor = '', 2500);
        }
        return;
      }

      // 2. التحقق من المسار المحدد
      const qiraatType = document.querySelector('input[name="qiraatSelectionType"]:checked')?.value || appState.activeQiraatType || 'riwayah';
      if (qiraatType === 'jam') {
        const checkedQaris = Array.from(new Set(Array.from(document.querySelectorAll('.qari-checkbox:checked')).map(cb => cb.value)));
        if (checkedQaris.length < 2) {
          showToast('⚠️ في نظام الجمع، يجب اختيار قراءتين أو أكثر للمتابعة والاعتماد', 'warning', 6000);
          const qariContainer = document.getElementById('jamQariCheckboxesContainer') || document.querySelector('.qari-checkbox')?.closest('div');
          if (qariContainer) {
            qariContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
            qariContainer.style.outline = '2px solid #f59e0b';
            setTimeout(() => qariContainer.style.outline = '', 2500);
          }
          return;
        }
      }

      // 3. تخزين حمولة الحفظ الموحد وفتح نافذة التأكيد المنبثقة حصرياً هنا
      appState.pendingUnifiedKhatmahSave = {
        studentId: parseInt(studentId),
        sessionPayload: payload
      };

      const opened = openConfirmStudentPathModal();
      if (!opened && opened !== undefined) {
        appState.pendingUnifiedKhatmahSave = null;
        return;
      }
      // التوقف هنا وعدم الإرسال المباشر للخادم حتى ينقر المستخدم على تأكيد داخل النافذة المنبثقة
      return;
    }

    // ثانياً: في حال عدم تحقق أي شرط من الشروط أعلاه (جلسة اعتيادية ضمن ختمة جارية):
    // حفظ مباشر للجلسة دون أي نافذة منبثقة

    const submitBtn = e.target.querySelector('button[type="submit"]');

    if (submitBtn) {

      submitBtn.disabled = true;

    }

    try {

      const res = await fetch('/api/sessions', {

        method: 'POST',

        headers: { 'Content-Type': 'application/json' },

        body: JSON.stringify(payload)

      });

      if (res.status === 409) {

        const data = await res.json();

        openDuplicateSessionWarningModal(data.detail);

        if (submitBtn) submitBtn.disabled = false;

        return;

      }

      if (res.ok) {

        const respData = await res.json().catch(() => null);

        let toastMsg = (respData && respData.message) ? respData.message : null;

        const currentSelectedStu = appState.students?.find(s => String(s.id) === String(payload.student_id));

        if (currentSelectedStu && currentSelectedStu.standing_excuse_type === 'until_next_session' && payload.attendance_status === 'present') {

          toastMsg = '✨ تم تسجيل الحضور وإنهاء العذر المؤقت للطالب تلقائياً وعودته للمسار الاعتيادي بنجاح!';

        }

        if (!toastMsg) {

          if (isExcused) {

            toastMsg = 'تم حفظ عذر الطالب وتوثيق السجل بنجاح 🤝';

          } else if (attendanceVal === 'absent') {

            toastMsg = 'تم تسجيل غياب الطالب في السجل بنجاح ✕';

          } else {

            toastMsg = 'تم حفظ الجلسة بنجاح وتوثيق أخطاء التجويد في السجل 📖';

          }

        }

        showToast(toastMsg, 'success');

        appState.activeKhatmahPath = null;

        appState.pendingRecitationChange = null;

        const recModalSave = document.getElementById('recitationSystemConfirmModal');

        if (recModalSave) {

          recModalSave.style.display = 'none';

          recModalSave.classList.remove('active');

        }

        clearSessionFormDraft();
        clearSessionFormDirty();

        appState.activeAppointmentId = null;

        const pending = appState.pendingUnsavedAction;

        appState.pendingUnsavedAction = null;

        await loadRecentSessions();

        await loadGlobalStats();

        const curApptDate = document.getElementById('appointmentDateFilter')?.value;

        await loadAppointments(curApptDate);

        if (pending) {

          resolvePendingAction(pending);

        } else {

          await resetSessionFormToInitialDefault(false, true);

        }

      } else {

        const data = await res.json();

        if (data.detail && typeof data.detail === 'object' && data.detail.already_saved) {

          openDuplicateSessionWarningModal(data.detail);

        } else {

          showToast(typeof data.detail === 'string' ? data.detail : 'حدث خطأ أثناء حفظ الجلسة', 'error');

        }

      }

    } catch (err) {

      showToast('تعذر الاتصال بالخادم', 'error');

    } finally {

      if (submitBtn) submitBtn.disabled = false;

    }

  });

  // تهيئة منظومة القراءات والرواة وجمع القراءات

  if (typeof initQiraatControls === 'function') {

    initQiraatControls();

  }

}

/* --- دوال أسباب الغياب المصاغة والمعيارية --- */

async function loadAbsenceReasons() {

  try {

    const res = await fetch('/api/absence-reasons');

    if (res.ok) {

      const categories = await res.json();

      window.absenceCategoriesCache = categories;

      populateAbsenceReasons(categories);

      populateEditAbsenceReasons(categories);

    }

  } catch (err) {

    console.error('خطأ في تحميل أسباب الغياب:', err);

  }

}

function populateAbsenceReasons(categories) {

  const select = document.getElementById('absenceReasonSelect');

  const chipsContainer = document.getElementById('quickAbsenceChips');

  if (!select) return;

  select.innerHTML = '<option value="">-- اختر سبب الغياب من القائمة المصنفة --</option>';

  if (chipsContainer) chipsContainer.innerHTML = '';

  categories.forEach(cat => {

    const optgroup = document.createElement('optgroup');

    optgroup.label = cat.category;

    cat.reasons.forEach(r => {

      const opt = document.createElement('option');

      opt.value = r.reason_text;

      opt.textContent = `${r.reason_text} ${r.description ? `(${r.description})` : ''}`;

      optgroup.appendChild(opt);

      // إضافة الأعذار الشائعة كأزرار سريعة

      if (r.is_common && chipsContainer) {

        if (r.reason_text && r.reason_text.includes('بدون عذر')) return;

        const chip = document.createElement('span');

        chip.className = 'tag-chip';

        chip.textContent = r.reason_text;

        chip.onclick = () => onSelectAbsenceReason(r.reason_text);

        chipsContainer.appendChild(chip);

      }

    });

    select.appendChild(optgroup);

  });

}

function onSelectAbsenceReason(reasonText) {

  const input = document.getElementById('absenceReason');

  if (input && reasonText) {

    input.value = reasonText;

  }

}

function setAbsenceReason(reason) {

  onSelectAbsenceReason(reason);

}

function populateEditAbsenceReasons(categories) {

  const select = document.getElementById('editAbsenceReasonSelect');

  const chipsContainer = document.getElementById('editQuickAbsenceChips');

  if (!select) return;

  const cats = categories || window.absenceCategoriesCache;

  if (!cats) return;

  select.innerHTML = '<option value="">-- اختر سبب العذر من القائمة المصنفة --</option>';

  if (chipsContainer) chipsContainer.innerHTML = '';

  cats.forEach(cat => {

    const optgroup = document.createElement('optgroup');

    optgroup.label = cat.category;

    cat.reasons.forEach(r => {

      const opt = document.createElement('option');

      opt.value = r.reason_text;

      opt.textContent = `${r.reason_text} ${r.description ? `(${r.description})` : ''}`;

      optgroup.appendChild(opt);

      // إضافة الأعذار الشائعة كأزرار سريعة

      if (r.is_common && chipsContainer) {

        if (r.reason_text && r.reason_text.includes('بدون عذر')) return;

        const chip = document.createElement('span');

        chip.className = 'tag-chip';

        chip.textContent = r.reason_text;

        chip.onclick = () => onSelectEditAbsenceReason(r.reason_text);

        chipsContainer.appendChild(chip);

      }

    });

    select.appendChild(optgroup);

  });

}

function onSelectEditAbsenceReason(reasonText) {

  const input = document.getElementById('editAbsenceReason');

  if (input && reasonText) {

    input.value = reasonText;

  }

}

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

function onSessionReadingModeChanged(newMode) {

  const currentMode = appState.confirmedReadingMode || 'القراءة نظراً من المصحف';

  if (newMode === currentMode) return;

  // الخيار التلقائي هو القراءة نظراً، وفي حال تغييرها إلى غيباً تظهر نافذة تأكيد الخيار

  if (newMode === 'القراءة غيباً من الحفظ') {

    // إرجاع الراديو مؤقتاً إلى نظراً حتى يتم التأكيد

    const rNadhar = document.getElementById('sessReadingModeNadhar');

    if (rNadhar) rNadhar.checked = true;

    openReadingModeConfirmModal(currentMode, newMode);

  } else {

    // العودة إلى نظراً لا تحتاج نافذة تأكيد، يتم التحويل مباشرة

    appState.confirmedReadingMode = 'القراءة نظراً من المصحف';

    const rNadhar = document.getElementById('sessReadingModeNadhar');

    if (rNadhar) rNadhar.checked = true;

    showToast('تم التحويل إلى القراءة نظراً من المصحف', 'info');

  }

}

function openReadingModeConfirmModal(oldMode, newMode) {

  appState.pendingReadingMode = newMode;

  const modal = document.getElementById('readingModeConfirmModal');

  const oldBadge = document.getElementById('confirmOldModeBadge');

  const newBadge = document.getElementById('confirmNewModeBadge');

  if (oldBadge) {

    oldBadge.innerHTML = '📖 القراءة نظراً من المصحف';

  }

  if (newBadge) {

    newBadge.innerHTML = '🧠 القراءة غيباً من الحفظ';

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

  const rGhayb = document.getElementById('sessReadingModeGhayb');

  if (rGhayb) rGhayb.checked = true;

  const rNadhar = document.getElementById('sessReadingModeNadhar');

  if (rNadhar) rNadhar.checked = false;

  closeReadingModeConfirmModal();

  showToast(`تم تأكيد تغيير طريقة القراءة إلى: ${newMode}`, 'success');

}

function cancelReadingModeChange() {

  appState.confirmedReadingMode = 'القراءة نظراً من المصحف';

  const rNadhar = document.getElementById('sessReadingModeNadhar');

  if (rNadhar) rNadhar.checked = true;

  const rGhayb = document.getElementById('sessReadingModeGhayb');

  if (rGhayb) rGhayb.checked = false;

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

    const passRadio = document.getElementById('sessPassagePassed');

    if (passRadio) passRadio.checked = true;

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

  // تصفير مؤشر التعديل اليدوي بعد استكمال تحميل بيانات الطالب بنجاح
  clearSessionFormDirty();

}

async function continueFromLastSession() {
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

        ${s.revisit_notes ? `<div class="recent-session-revisit-box">⚠️ <strong>موضع الإعادة والتثبيت المطلوب:</strong> ${s.revisit_notes}</div>` : ''}

        ${s.tajweed_errors_text ? `<div class="recent-session-errors">🎯 <strong>الأخطاء والملاحظات:</strong> ${s.tajweed_errors_text}</div>` : ''}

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

/* =========================================================

   8. سجل الإجازات القرآنية (Ijazah Registry)

   ========================================================= */

async function loadIjazahs() {

  try {

    const res = await fetch('/api/ijazahs');

    if (res.ok) {

      const ijazahs = await res.json();

      renderIjazahsTable(ijazahs);

    }

  } catch (err) {

    console.error('خطأ في تحميل الإجازات:', err);

  }

}

function renderIjazahsTable(ijazahs) {

  const tbody = document.getElementById('ijazahTableBody');

  if (!tbody) return;

  if (ijazahs.length === 0) {

    tbody.innerHTML = '<tr><td colspan="9" class="text-center">لا توجد إجازات موثقة بعد في السجل.</td></tr>';

    return;

  }

  tbody.innerHTML = ijazahs.map((ij, idx) => `

    <tr>

      <td>${idx + 1}</td>

      <td><strong>${ij.student_name}</strong></td>

      <td><span class="badge badge-neutral">${ij.nationality || '-'}</span></td>

      <td>${ij.date_obtained}</td>

      <td><span class="badge badge-present" style="font-weight: 700;">${ij.ijazah_type}</span></td>

      <td>

        ${ij.sheikh_name ? `<div style="font-weight: 700; color: #1e3a8a; font-size: 0.88rem;">🎙️ ${ij.sheikh_title ? ij.sheikh_title + ' ' : ''}${ij.sheikh_name}</div>` : ''}

        <div style="font-size: 0.82rem; color: #475569;">${ij.rawi_sanad || '-'}</div>

      </td>

      <td style="max-width: 200px;">${ij.conditions || '-'}</td>

      <td><strong>${ij.certificate_number || '-'}</strong></td>

      <td>

        <div style="display: flex; gap: 0.35rem; align-items: center; justify-content: center; flex-wrap: wrap;">

          <button class="btn btn-ijazah-royal btn-sm" onclick="openRoyalIjazahStudio(${ij.id})" title="عرض وطباعة شهادة الإجازة القرآنية الملكية بالسند المتصل">👑 الشهادة الملكية</button>

          <button class="btn btn-outline btn-sm" onclick="openIjazahModal(${ij.id})" title="تعديل الإجازة" style="color: #047857; border-color: #a7f3d0;">✏️ تعديل</button>

          <button class="btn btn-danger btn-sm" onclick="deleteIjazah(${ij.id})" title="حذف">🗑️</button>

        </div>

      </td>

    </tr>

  `).join('');

}

async function openIjazahModal(ijazahId = null) {

  const form = document.getElementById('ijazahModalForm');

  form.reset();

  document.getElementById('modalIjazahId').value = ijazahId || '';

  // إعادة ضبط أزرار التعديل والحذف للقوائم المنسدلة

  const btnEditType = document.getElementById('btnEditSelectedType');

  const btnDeleteType = document.getElementById('btnDeleteSelectedType');

  if (btnEditType) btnEditType.style.display = 'none';

  if (btnDeleteType) btnDeleteType.style.display = 'none';

  const btnEditCond = document.getElementById('btnEditSelectedConditions');

  const btnDeleteCond = document.getElementById('btnDeleteSelectedConditions');

  if (btnEditCond) btnEditCond.style.display = 'none';

  if (btnDeleteCond) btnDeleteCond.style.display = 'none';

  // التأكد من تحميل القوالب في القوائم المنسدلة

  await loadIjazahTemplates();

  const titleEl = document.getElementById('ijazahModalTitle');

  const btnSave = document.getElementById('btnSaveIjazah');

  if (ijazahId) {

    if (titleEl) titleEl.textContent = 'تعديل بيانات الإجازة القرآنية';

    if (btnSave) btnSave.textContent = 'حفظ التعديلات على الإجازة';

    try {

      const res = await fetch(`/api/ijazahs/${ijazahId}`);

      if (res.ok) {

        const ij = await res.json();

        document.getElementById('modalIjazahStudentId').value = ij.student_id;

        document.getElementById('modalIjazahDate').value = ij.date_obtained || '';

        document.getElementById('modalIjazahType').value = ij.ijazah_type || '';

        document.getElementById('modalIjazahRawi').value = ij.rawi_sanad || '';

        document.getElementById('modalIjazahConditions').value = ij.conditions || '';

        document.getElementById('modalIjazahNumber').value = ij.certificate_number || '';

        const sheikhSelect = document.getElementById('modalIjazahSheikhId');

        if (sheikhSelect) {

          sheikhSelect.value = ij.sheikh_id || '';

        }

      }

    } catch (err) {

      console.error('خطأ في جلب بيانات الإجازة للتعديل:', err);

    }

  } else {

    if (titleEl) titleEl.textContent = 'توثيق إجازة قرآنية جديدة';

    if (btnSave) btnSave.textContent = 'توثيق وحفظ الإجازة';

    const today = new Date().toISOString().split('T')[0];

    document.getElementById('modalIjazahDate').value = today;

    const sheikhSelect = document.getElementById('modalIjazahSheikhId');

    if (sheikhSelect) {

      const preferredId = localStorage.getItem('preferredSheikhId');

      if (preferredId && appState.sheikhs.some(s => s.id == preferredId)) {

        sheikhSelect.value = preferredId;

      } else if (appState.sheikhs.length > 0) {

        sheikhSelect.value = appState.sheikhs[0].id;

      }

      onIjazahSheikhChanged();

    }

  }

  document.getElementById('ijazahModal').classList.add('active');

}

function closeIjazahModal() {

  document.getElementById('ijazahModal').classList.remove('active');

}

function initIjazahModalEvents() {

  const form = document.getElementById('ijazahModalForm');

  form.addEventListener('submit', async (e) => {

    e.preventDefault();

    const ijazahId = document.getElementById('modalIjazahId').value;

    const payload = {

      student_id: parseInt(document.getElementById('modalIjazahStudentId').value),

      sheikh_id: document.getElementById('modalIjazahSheikhId')?.value ? parseInt(document.getElementById('modalIjazahSheikhId').value) : null,

      date_obtained: document.getElementById('modalIjazahDate').value,

      ijazah_type: document.getElementById('modalIjazahType').value,

      rawi_sanad: document.getElementById('modalIjazahRawi').value,

      conditions: document.getElementById('modalIjazahConditions').value,

      certificate_number: document.getElementById('modalIjazahNumber').value

    };

    try {

      const url = ijazahId ? `/api/ijazahs/${ijazahId}` : '/api/ijazahs';

      const method = ijazahId ? 'PUT' : 'POST';

      const res = await fetch(url, {

        method,

        headers: { 'Content-Type': 'application/json' },

        body: JSON.stringify(payload)

      });

      if (res.ok) {

        showToast(ijazahId ? 'تم تعديل بيانات الإجازة بنجاح' : '🎉 مبارك! تم توثيق إتمام الختمة ومنح الإجازة بنجاح، وتجهيز ملف الطالب لبدء الختمة الجديدة من سورة الفاتحة', 'success', 6000);

        closeIjazahModal();

        if (!ijazahId) {

          await resetSessionFormToInitialDefault(false, true);

        }

        await loadIjazahs();

        await loadStudents();

        await loadGlobalStats();

        if (appState.currentProfileStudentId == payload.student_id) {

          await loadStudentProfile(payload.student_id);

        }

      } else {

        const data = await res.json();

        showToast(data.detail || 'حدث خطأ أثناء الحفظ', 'error');

      }

    } catch (err) {

      showToast('تعذر الاتصال بالخادم', 'error');

    }

  });

}

async function deleteIjazah(ijazahId) {

  if (!confirm('هل أنت متأكد من حذف هذا السجل للإجازة؟')) return;

  try {

    const res = await fetch(`/api/ijazahs/${ijazahId}`, { method: 'DELETE' });

    if (res.ok) {

      showToast('تم حذف الإجازة بنجاح', 'success');

      await loadIjazahs();

      await loadGlobalStats();

    } else {

      showToast('تعذر حذف الإجازة', 'error');

    }

  } catch (err) {

    showToast('خطأ في الاتصال', 'error');

  }

}

/* =========================================================

   9. موسوعة أحكام التجويد (Encyclopedia)

   ========================================================= */

function renderEncyclopedia() {

  const container = document.getElementById('encyclopediaContainer');

  if (!container || appState.tajweedRules.length === 0) return;

  container.innerHTML = appState.tajweedRules.map(cat => `

    <div class="card encyclopedia-card">

      <div class="card-header">

        <h3 style="color: var(--primary-dark); font-family: 'Amiri', serif; font-size: 1.25rem;">${cat.category_name}</h3>

      </div>

      <ul class="encyclopedia-rules-list">

        ${cat.rules.map(r => `

          <li>

            <span class="rule-title">${r.name}</span>

            <span class="rule-details">${r.details}</span>

            ${r.example ? `<span class="rule-example"><strong>مثال:</strong> ${r.example}</span>` : ''}

          </li>

        `).join('')}

      </ul>

    </div>

  `).join('');

}

/* =========================================================

   10. الإحصائيات العامة وشريط الترويسة (Global Stats)

   ========================================================= */

async function loadGlobalStats(forcedSheikhId) {

  try {

    let activeSh = forcedSheikhId;
    if (activeSh === undefined || activeSh === null) {
      activeSh = appState.activeSheikhId;
    }
    if (!activeSh) {
      const sessSel = document.getElementById('sessSheikhSelect');
      if (sessSel && sessSel.value) activeSh = sessSel.value;
    }
    const query = activeSh ? `?active_sheikh_id=${encodeURIComponent(activeSh)}` : '';
    const res = await fetch(`/api/dashboard/stats${query}`);

    if (res.ok) {

      const stats = await res.json();

      const elStudents = document.getElementById('statTotalStudents');
      const elSessions = document.getElementById('statTotalSessions');
      const elAttendance = document.getElementById('statAttendancePct');
      const elIjazahs = document.getElementById('statTotalIjazahs');
      const statSheikhs = document.getElementById('statTotalSheikhs');
      const statSheikhLabel = document.getElementById('statSheikhLabel');

      if (stats.is_active && stats.active_sheikh_name) {
        if (statSheikhLabel) statSheikhLabel.textContent = 'المقرئ المعتمد:';
        if (statSheikhs) statSheikhs.textContent = stats.active_sheikh_name;
        if (elStudents) elStudents.textContent = stats.total_students;
        if (elSessions) elSessions.textContent = stats.total_sessions;
        if (elAttendance) elAttendance.textContent = `${stats.attendance_pct}%`;
        if (elIjazahs) elIjazahs.textContent = stats.total_ijazahs;
      } else {
        if (statSheikhLabel) statSheikhLabel.textContent = 'المقرئ المعتمد:';
        if (statSheikhs) statSheikhs.textContent = 'غير مفعّل';
        if (elStudents) elStudents.textContent = '--';
        if (elSessions) elSessions.textContent = '--';
        if (elAttendance) elAttendance.textContent = '--%';
        if (elIjazahs) elIjazahs.textContent = '--';
      }

      // تحديث شارات الطلاب المحذوفين في شريط التبويبات وأزرار الإدارة

      const delCount = stats.deleted_students || 0;

      const navBadge = document.getElementById('navDeletedBadge');

      if (navBadge) {

        navBadge.textContent = delCount;

        navBadge.style.display = delCount > 0 ? 'inline-flex' : 'none';

      }

      const btnBadge = document.getElementById('btnDeletedStudentsCount');

      if (btnBadge) {

        btnBadge.textContent = delCount;

        btnBadge.style.display = delCount > 0 ? 'inline-flex' : 'none';

      }

    }

  } catch (err) {

    console.error('خطأ في تحميل الإحصائيات العامة:', err);

  }

}

/* =========================================================

   11. نظام التنبيهات المنبثقة (Toast Notification System)

   ========================================================= */

function showToast(message, type = 'info') {

  const container = document.getElementById('toastContainer');

  if (!container) return;

  const toast = document.createElement('div');

  toast.className = `toast ${type === 'error' ? 'toast-error' : ''}`;

  toast.innerHTML = `

    <span>${type === 'error' ? '⚠️' : '✅'}</span>

    <span>${message}</span>

  `;

  container.appendChild(toast);

  setTimeout(() => {

    toast.style.opacity = '0';

    toast.style.transform = 'translateY(10px)';

    toast.style.transition = 'all 0.3s ease';

    setTimeout(() => toast.remove(), 300);

  }, 3500);

}

/* =========================================================

   12. واجهة تعديل بيانات الجلسات المسجلة وحفظها (Edit Session Modal)

   ========================================================= */

function normalizeQariKey(qariName) {

  if (!qariName) return 'عاصم الكوفي';

  const clean = qariName.replace('الإمام ', '').trim();

  if (typeof QIRAAT_CONFIG !== 'undefined' && QIRAAT_CONFIG[clean]) return clean;

  if (typeof QIRAAT_CONFIG !== 'undefined') {

    for (const k in QIRAAT_CONFIG) {

      if (clean.includes(k) || k.includes(clean)) return k;

    }

  }

  return clean;

}

function populateEditSessionRuwatAndTareeq(qariName, targetRawi = null, targetTareeq = null) {

  const rawQari = qariName || document.getElementById('editSessionQari')?.value || 'عاصم الكوفي';

  const qari = normalizeQariKey(rawQari);

  const qariSelect = document.getElementById('editSessionQari');

  if (qariSelect && qariSelect.value !== qari) {

    for (let i = 0; i < qariSelect.options.length; i++) {

      if (qariSelect.options[i].value === qari || qariSelect.options[i].value.includes(qari)) {

        qariSelect.selectedIndex = i;

        break;

      }

    }

  }

  const rawiSelect = document.getElementById('editSessionRawi');

  const tareeqSelect = document.getElementById('editSessionTareeq');

  if (rawiSelect) {

    rawiSelect.innerHTML = '';

    const config = typeof QIRAAT_CONFIG !== 'undefined' ? QIRAAT_CONFIG[qari] : null;

    let matchedRawi = false;

    if (config && config.ruwat) {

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

        rawiSelect.appendChild(optBoth);

      }

    }

    if (targetRawi) {

      const tr = String(targetRawi).trim();

      for (let i = 0; i < rawiSelect.options.length; i++) {

        const optVal = rawiSelect.options[i].value;

        if (optVal === tr || optVal.includes(tr) || tr.includes(optVal)) {

          rawiSelect.selectedIndex = i;

          matchedRawi = true;

          break;

        }

      }

      if (!matchedRawi) {

        const coreNames = ['حفص', 'شعبة', 'قالون', 'ورش', 'البزي', 'قنبل', 'الدوري', 'السوسي', 'هشام', 'ابن ذكوان', 'خلف', 'خلاد', 'أبو الحارث', 'ابن وردان', 'ابن جماز', 'رويس', 'روح', 'إسحاق', 'إدريس'];

        for (const core of coreNames) {

          if (tr.includes(core)) {

            for (let i = 0; i < rawiSelect.options.length; i++) {

              if (rawiSelect.options[i].value.includes(core)) {

                rawiSelect.selectedIndex = i;

                matchedRawi = true;

                break;

              }

            }

            if (matchedRawi) break;

          }

        }

      }

      if (!matchedRawi && tr) {

        const customOpt = document.createElement('option');

        customOpt.value = tr;

        customOpt.textContent = tr;

        customOpt.selected = true;

        rawiSelect.insertBefore(customOpt, rawiSelect.firstChild);

      }

    }

  }

  if (tareeqSelect) {

    const rawiVal = rawiSelect ? rawiSelect.value : (targetRawi || '');

    const isDurrah = (typeof isDurrahQari === 'function' && isDurrahQari(qari)) ||

                     (typeof isDurrahRawi === 'function' && isDurrahRawi(rawiVal));

    let options = [];

    let defaultTareeq = '';

    if (isDurrah) {

      options = [

        { value: 'من طريق الدرة المضية', label: 'من طريق الدرة المضية' },

        { value: 'من طريق طيبة النشر', label: 'من طريق طيبة النشر' },

        { value: 'من طريق الشاطبية والدرة', label: 'من طريق الشاطبية والدرة' }

      ];

      defaultTareeq = 'من طريق الدرة المضية';

    } else {

      options = [

        { value: 'من طريق الشاطبية', label: 'من طريق الشاطبية' },

        { value: 'من طريق طيبة النشر', label: 'من طريق طيبة النشر' },

        { value: 'من طريق الشاطبية والدرة', label: 'من طريق الشاطبية والدرة' }

      ];

      defaultTareeq = 'من طريق الشاطبية';

    }

    tareeqSelect.innerHTML = '';

    options.forEach(opt => {

      const el = document.createElement('option');

      el.value = opt.value;

      el.textContent = opt.label;

      tareeqSelect.appendChild(el);

    });

    const prevVal = (targetTareeq !== null && targetTareeq !== undefined && String(targetTareeq).trim() !== '') ? String(targetTareeq).trim() : defaultTareeq;

    let matchedTareeq = false;

    for (let i = 0; i < tareeqSelect.options.length; i++) {

      const v = tareeqSelect.options[i].value;

      if (v === prevVal || prevVal.includes(v) || v.includes(prevVal)) {

        tareeqSelect.selectedIndex = i;

        matchedTareeq = true;

        break;

      }

    }

    if (!matchedTareeq && prevVal) {

      const customT = document.createElement('option');

      customT.value = prevVal;

      customT.textContent = prevVal;

      customT.selected = true;

      tareeqSelect.appendChild(customT);

    }

  }

}

function onEditSessionQariChanged() {

  const qari = document.getElementById('editSessionQari')?.value || 'عاصم الكوفي';

  populateEditSessionRuwatAndTareeq(qari);

}

function onEditSessionRawiChanged() {

  const rawi = document.getElementById('editSessionRawi')?.value || '';

  if (typeof RAWI_TO_QARI_MAP !== 'undefined') {

    for (const rKey in RAWI_TO_QARI_MAP) {

      if (rawi.includes(rKey) || rKey.includes(rawi)) {

        const mappedQari = RAWI_TO_QARI_MAP[rKey].qari;

        const qSelect = document.getElementById('editSessionQari');

        if (qSelect && mappedQari && qSelect.value !== mappedQari) {

          qSelect.value = mappedQari;

          populateEditSessionRuwatAndTareeq(mappedQari, rawi);

          return;

        }

      }

    }

  }

  const tareeqSelect = document.getElementById('editSessionTareeq');

  if (tareeqSelect && typeof isDurrahRawi === 'function') {

    if (isDurrahRawi(rawi)) {

      if (!tareeqSelect.value.includes('الدرة') && !tareeqSelect.value.includes('طيبة')) {

        tareeqSelect.value = 'من طريق الدرة المضية';

      }

    } else {

      if (tareeqSelect.value.includes('الدرة')) {

        tareeqSelect.value = 'من طريق الشاطبية';

      }

    }

  }

}

// فتح نافذة تعديل بيانات جلسة مسجلة

/**
 * بطاقة مسار جمع القراءات الذكية التكيفية لنافذة تعديل الجلسة
 * تبرز تلقائياً تفاصيل مسار الجمع المعتمد للطالب عند ابتداء الختمة
 */
function renderEditSessionJamCard(sess, student) {
  const container = document.getElementById('editSessionJamCardRow');
  if (!container) return;

  const studentTarget = (student?.target_qiraat || student?.primary_path_display || sess?.qari || '').trim();
  let jamTitle = 'نظام جمع القراءات العشر الصغرى';
  let qariScope = 'جميع الأئمة العشرة (نافع المدني، ابن كثير المكي، أبو عمرو البصري، ابن عامر الشامي، عاصم الكوفي، حمزة الكوفي، الكسائي الكوفي، أبو جعفر المدني، يعقوب الحضرمي، خلف العاشر)';
  let rawiScope = 'براوييه لجميع القراء المختارين (20 راوياً)';
  let tareeqDisplay = sess?.tareeq || 'من طريقي الشاطبية والدرة';

  if (studentTarget.includes('طيبة') || studentTarget.includes('الكبرى')) {
    jamTitle = 'نظام جمع القراءات العشر الكبرى';
    tareeqDisplay = sess?.tareeq || 'من طريق طيبة النشر';
  } else if (studentTarget.includes('السبع') && !studentTarget.includes('العشر')) {
    jamTitle = 'نظام جمع القراءات السبع الشاطبية';
    qariScope = 'الأئمة السبعة الشاطبيون (نافع، ابن كثير، أبو عمرو، ابن عامر، عاصم، حمزة، الكسائي)';
    rawiScope = 'براوييه لجميع القراء السبعة (14 راوياً)';
    tareeqDisplay = sess?.tareeq || 'من طريق حرز الأماني (الشاطبية)';
  } else if (studentTarget.includes('الدرة') && studentTarget.includes('الثلاث')) {
    jamTitle = 'نظام جمع القراءات الثلاث المتممة للعشر';
    qariScope = 'الأئمة الثلاثة المتممون للعشر (أبو جعفر المدني، يعقوب الحضرمي، خلف العاشر)';
    rawiScope = 'براوييه للأئمة الثلاثة (6 رواة)';
    tareeqDisplay = sess?.tareeq || 'من طريق الدرة المضية';
  }

  const khatmahNum = sess?.khatmah_number || student?.current_khatmah_number || 1;

  container.style.display = 'block';
  container.innerHTML = `
    <div class="edit-session-jam-box" style="width: 100%; background: linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%); border: 1.5px solid #059669; border-radius: 12px; padding: 14px 16px; margin-bottom: 8px; box-shadow: 0 2px 8px rgba(5,150,105,0.08);">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; flex-wrap: wrap; gap: 8px;">
        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <span style="font-size: 1.25rem;">✨</span>
          <strong style="color: #065f46; font-size: 1.02rem;">مسار الجلسة المعتمد: ${jamTitle}</strong>
          <span style="background: #059669; color: #fff; font-size: 0.75rem; padding: 2px 9px; border-radius: 20px; font-weight: 700;">متطابق مع الختمة #${khatmahNum}</span>
        </div>
        <span style="font-size: 0.82rem; color: #047857; font-weight: 600; background: #d1fae5; padding: 3px 10px; border-radius: 6px; border: 1px solid #a7f3d0;">🔒 مقفل تلقائياً وفق اختيار الطالب عند ابتداء الختمة</span>
      </div>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px; align-items: stretch;">
        <div style="background: #ffffff; padding: 9px 13px; border-radius: 8px; border: 1px solid #a7f3d0; box-shadow: 0 1px 3px rgba(0,0,0,0.02);">
          <div style="font-size: 0.76rem; color: #6b7280; margin-bottom: 3px; font-weight: 700;">نطاق القراء المشمولين في الجمع:</div>
          <div style="font-weight: 700; color: #111827; font-size: 0.86rem; line-height: 1.45;">${qariScope}</div>
        </div>
        <div style="background: #ffffff; padding: 9px 13px; border-radius: 8px; border: 1px solid #a7f3d0; box-shadow: 0 1px 3px rgba(0,0,0,0.02);">
          <div style="font-size: 0.76rem; color: #6b7280; margin-bottom: 3px; font-weight: 700;">منهج الرواة والأوجه المعتمدة:</div>
          <div style="font-weight: 700; color: #059669; font-size: 0.88rem; line-height: 1.45;">${rawiScope}</div>
        </div>
        <div style="background: #ffffff; padding: 9px 13px; border-radius: 8px; border: 1px solid #a7f3d0; box-shadow: 0 1px 3px rgba(0,0,0,0.02);">
          <div style="font-size: 0.76rem; color: #6b7280; margin-bottom: 3px; font-weight: 700;">طريق الجمع والتحريرات:</div>
          <div style="font-weight: 700; color: #1e40af; font-size: 0.88rem; line-height: 1.45;">${tareeqDisplay}</div>
        </div>
      </div>
    </div>
  `;
}
window.renderEditSessionJamCard = renderEditSessionJamCard;

async function openEditSessionModal(sessionId) {

  if (!sessionId) return;

  const modal = document.getElementById('editSessionModal');

  const form = document.getElementById('editSessionModalForm');

  if (!modal || !form) return;

  form.reset();

  document.getElementById('editSessionId').value = sessionId;

  try {

    const res = await fetch(`/api/sessions/${sessionId}`);

    if (!res.ok) {

      showToast('تعذر جلب بيانات الجلسة للتعديل', 'error');

      return;

    }

    const sess = await res.json();

    document.getElementById('editSessionStudentId').value = sess.student_id;

    document.getElementById('editSessionStudentName').value = sess.student_name + (sess.student_nickname ? ` (${sess.student_nickname})` : '');

    document.getElementById('editSessionDate').value = sess.session_date || '';

    // ملء وتجهيز خيارات الأعذار في نافذة التعديل

    if (window.absenceCategoriesCache) {

      populateEditAbsenceReasons(window.absenceCategoriesCache);

    } else {

      loadAbsenceReasons();

    }

    const isAbsent = (sess.attendance_status === 'absent');

    const hasValidExcuse = isAbsent && sess.absence_reason && !sess.absence_reason.includes('بدون عذر');

    let resolvedStatus = 'present';

    if (hasValidExcuse) {

      resolvedStatus = 'excused';

    } else if (isAbsent) {

      resolvedStatus = 'absent';

    }

    const editStatusEl = document.getElementById('editSessionStatus');

    if (editStatusEl) editStatusEl.value = resolvedStatus;

    const editReasonInput = document.getElementById('editAbsenceReason');

    if (editReasonInput) {

      editReasonInput.value = sess.absence_reason || (resolvedStatus === 'absent' ? 'غياب بدون عذر' : '');

    }

    const editReasonSelect = document.getElementById('editAbsenceReasonSelect');

    if (editReasonSelect) {

      editReasonSelect.value = sess.absence_reason || '';

    }

    const editSheikhSelect = document.getElementById('editSessionSheikhId');

    if (editSheikhSelect) {

      editSheikhSelect.value = sess.sheikh_id || '';

    }

    // طريقة القراءة والمسار القرائي ومتابعة الإتقان

    const editReadingMode = document.getElementById('editSessionReadingMode');
    if (editReadingMode) {
      editReadingMode.value = sess.reading_mode || 'القراءة غيباً من الحفظ';
    }

    // فحص وتحديد نوع المسار القرائي للجلسة (جمع القراءات / قراءة مفردة / رواية مفردة)
    const student = (window.appState && window.appState.allStudents) ? window.appState.allStudents.find(s => s.id === sess.student_id) : null;
    const isJam = (sess.qari && (sess.qari.includes('،') || sess.qari.includes('جمع') || sess.qari.includes('العشر') || sess.qari.includes('السبع'))) ||
                  (sess.rawi && (sess.rawi.includes('جمع') || sess.rawi.includes('جميع القراء'))) ||
                  (student && typeof detectStudentRecitationSystem === 'function' && detectStudentRecitationSystem(student)?.mode === 'jam');

    const isQiraah = !isJam && (
      (sess.rawi && (/بروايتي|براويي|كاملة/.test(sess.rawi))) ||
      (student && typeof detectStudentRecitationSystem === 'function' && detectStudentRecitationSystem(student)?.mode === 'qiraah')
    );

    if (!window.appState) window.appState = {};
    window.appState.editSessionActiveMode = isJam ? 'jam' : (isQiraah ? 'qiraah' : 'riwayah');
    if (isJam) {
      window.appState.editSessionJamData = {
        qari: sess.qari || (student ? student.target_qiraat : 'جمع القراءات العشر'),
        rawi: sess.rawi || 'براوييه لجميع القراء المختارين (جمع قراءات)',
        tareeq: sess.tareeq || 'من طريق الشاطبية والدرة'
      };
    } else {
      window.appState.editSessionJamData = null;
    }

    const jamCardRow = document.getElementById('editSessionJamCardRow');
    const stdTrackCols = document.querySelectorAll('.edit-standard-track-col');

    if (isJam) {
      stdTrackCols.forEach(col => col.style.display = 'none');
      renderEditSessionJamCard(sess, student);
    } else {
      if (jamCardRow) {
        jamCardRow.style.display = 'none';
        jamCardRow.innerHTML = '';
      }
      stdTrackCols.forEach(col => col.style.display = 'block');

      const editQari = document.getElementById('editSessionQari');
      const qariVal = sess.qari || 'عاصم الكوفي';
      if (editQari) {
        editQari.value = qariVal;
      }
      populateEditSessionRuwatAndTareeq(qariVal, sess.rawi, sess.tareeq);

      const rawiSelect = document.getElementById('editSessionRawi');
      if (rawiSelect) {
        if (isQiraah) {
          const bothVal = (typeof QIRAAT_CONFIG !== 'undefined' && QIRAAT_CONFIG[qariVal]?.bothRuwat)
            ? QIRAAT_CONFIG[qariVal].bothRuwat
            : (sess.rawi || 'براوييه معاً');
          rawiSelect.innerHTML = `<option value="${bothVal}" selected>🔒 ${bothVal}</option>`;
          rawiSelect.disabled = true;
          rawiSelect.title = 'مقفل تلقائياً لأن مسار الطالب قراءة كاملة للإمام بروايتيه معاً';
        } else {
          rawiSelect.disabled = false;
          rawiSelect.title = '';
        }
      }
    }

    const editPassageStatus = document.getElementById('editSessionPassageStatus');

    if (editPassageStatus) {

      editPassageStatus.value = sess.passage_status || 'passed';

    }

    const editRevisitNotes = document.getElementById('editSessionRevisitNotes');

    if (editRevisitNotes) {

      editRevisitNotes.value = sess.revisit_notes || '';

    }

    toggleEditSessionRevisitBox();

    // تعبئة حقول السورة والآيات

    const surahSelect = document.getElementById('editSessionSurah');

    if (surahSelect && sess.surah) {

      surahSelect.value = sess.surah;

    }

    const toSurahSelect = document.getElementById('editSessionToSurah');

    if (toSurahSelect) {

      toSurahSelect.value = sess.to_surah || '';

    }

    document.getElementById('editSessionFromVerse').value = sess.from_verse || '';

    document.getElementById('editSessionToVerse').value = sess.to_verse || '';

    document.getElementById('editSessionPage').value = sess.page_number || '';

    document.getElementById('editSessionJuz').value = sess.juz_number || '';

    document.getElementById('editSessionHizb').value = sess.hizb_number || '';

    document.getElementById('editSessionRub').value = sess.rub_in_hizb || sess.rub_number || '';

    const editRubOverall = document.getElementById('editSessionRubOverall');

    if (editRubOverall) editRubOverall.value = sess.rub_overall || '';

    document.getElementById('editSessionGrade').value = sess.grade || '';

    document.getElementById('editSessionAyahText').value = sess.ayah_text || '';

    document.getElementById('editSessionErrorsText').value = sess.tajweed_errors_text || '';

    toggleEditSessionStatusFields();

    // استعراض بطاقة التقسيم في النافذة إن كانت متوفرة

    if (sess.surah && sess.from_verse) {

      onEditModalAyahInput(false);

    } else {

      const card = document.getElementById('editDivisionCard');

      if (card) card.style.display = 'none';

    }

    modal.classList.add('active');

  } catch (err) {

    console.error('خطأ في تحميل الجلسة للتعديل:', err);

    showToast('حدث خطأ أثناء تحميل بيانات الجلسة', 'error');

  }

}

function closeEditSessionModal() {
  const modal = document.getElementById('editSessionModal');
  if (modal) modal.classList.remove('active');
  if (window.appState) {
    window.appState.editSessionActiveMode = null;
    window.appState.editSessionJamData = null;
  }
  const jamCardRow = document.getElementById('editSessionJamCardRow');
  if (jamCardRow) {
    jamCardRow.style.display = 'none';
    jamCardRow.innerHTML = '';
  }
  const stdTrackCols = document.querySelectorAll('.edit-standard-track-col');
  stdTrackCols.forEach(col => col.style.display = 'block');
  const rawiSelect = document.getElementById('editSessionRawi');
  if (rawiSelect) {
    rawiSelect.disabled = false;
    rawiSelect.title = '';
  }
}

function toggleEditSessionStatusFields() {

  const status = document.getElementById('editSessionStatus')?.value;

  const absenceGroup = document.getElementById('editAbsenceGroup');

  const absenceLabel = document.getElementById('editAbsenceLabel');

  const absenceInput = document.getElementById('editAbsenceReason');

  const recitationFields = document.getElementById('editRecitationFields');

  

  if (status === 'excused') {

    if (absenceGroup) {

      absenceGroup.style.display = 'flex';

      absenceGroup.style.flexDirection = 'column';

    }

    if (absenceLabel) absenceLabel.textContent = 'بيانات العذر المسبق والاستئذان المقبول:';

    if (recitationFields) recitationFields.style.display = 'none';

    if (absenceInput && absenceInput.value === 'غياب بدون عذر') absenceInput.value = '';

  } else if (status === 'absent') {

    if (absenceGroup) {

      absenceGroup.style.display = 'flex';

      absenceGroup.style.flexDirection = 'column';

    }

    if (absenceLabel) absenceLabel.textContent = 'سبب الغياب والتبرير:';

    if (recitationFields) recitationFields.style.display = 'none';

    if (absenceInput && !absenceInput.value.trim()) absenceInput.value = 'غياب بدون عذر';

  } else {

    if (absenceGroup) absenceGroup.style.display = 'none';

    if (recitationFields) recitationFields.style.display = 'block';

  }

}

let editModalLookupTimeout = null;

function onEditModalAyahInput(fetchAyahText = true) {

  clearTimeout(editModalLookupTimeout);

  editModalLookupTimeout = setTimeout(async () => {

    const surah = document.getElementById('editSessionSurah')?.value;

    const ayah = document.getElementById('editSessionFromVerse')?.value;

    const toSurah = document.getElementById('editSessionToSurah')?.value;

    const toAyah = document.getElementById('editSessionToVerse')?.value;

    if (!surah || !ayah) return;

    try {

      const hasEndAyah = toAyah && parseInt(toAyah) > 0;

      const editToSurahSelect = document.getElementById('editSessionToSurah');

      const fromSurahMax = typeof getSurahAyasCount === 'function' ? getSurahAyasCount(surah) : 0;

      const fromSurahIdx = typeof getSurahIndex === 'function' ? getSurahIndex(surah) : -1;

      const surahsList = appState.surahs || (appState.surahsInfo ? appState.surahsInfo.map(s => s.name) : []);

      let effectiveToSurah = toSurah;

      if (hasEndAyah && editToSurahSelect && (!toSurah || editToSurahSelect.dataset.autoAdvanced === 'true')) {

        const toAyahNum = parseInt(toAyah);

        const fromAyahNum = parseInt(ayah) || 1;

        if (fromSurahMax > 0 && toAyahNum > fromSurahMax) {

          if (fromSurahIdx !== -1 && fromSurahIdx + 1 < surahsList.length) {

            const nextSurahName = surahsList[fromSurahIdx + 1];

            const nextMax = typeof getSurahAyasCount === 'function' ? getSurahAyasCount(nextSurahName) : 286;

            if (toAyahNum <= nextMax) {

              editToSurahSelect.value = nextSurahName;

              editToSurahSelect.dataset.autoAdvanced = 'true';

              effectiveToSurah = nextSurahName;

            }

          }

        } else if (toAyahNum < fromAyahNum) {

          if (fromSurahIdx !== -1 && fromSurahIdx + 1 < surahsList.length) {

            const nextSurahName = surahsList[fromSurahIdx + 1];

            editToSurahSelect.value = nextSurahName;

            editToSurahSelect.dataset.autoAdvanced = 'true';

            effectiveToSurah = nextSurahName;

          }

        } else if (toAyahNum >= fromAyahNum && (fromSurahMax === 0 || toAyahNum <= fromSurahMax)) {

          if (editToSurahSelect.dataset.autoAdvanced === 'true') {

            editToSurahSelect.value = '';

            delete editToSurahSelect.dataset.autoAdvanced;

            effectiveToSurah = '';

          }

        }

      }

      const targetSurah = (hasEndAyah && effectiveToSurah && effectiveToSurah.trim()) ? effectiveToSurah.trim() : surah;

      const targetAyah = hasEndAyah ? parseInt(toAyah) : parseInt(ayah);

      const res = await fetch(`/api/quran/lookup?surah=${encodeURIComponent(targetSurah)}&ayah=${targetAyah}`);

      if (res.ok) {

        const data = await res.json();

        if (data.found) {

          const pageInput = document.getElementById('editSessionPage');

          const juzInput = document.getElementById('editSessionJuz');

          const hizbInput = document.getElementById('editSessionHizb');

          const rubInput = document.getElementById('editSessionRub');

          if (pageInput && data.page_number) pageInput.value = data.page_number;

          if (juzInput && data.juz_number) juzInput.value = data.juz_number;

          if (hizbInput && data.hizb_number) hizbInput.value = data.hizb_number;

          if (rubInput) rubInput.value = data.rub_in_hizb || data.rub_number || 1;

          const rubOverallInput = document.getElementById('editSessionRubOverall');

          if (rubOverallInput && data.rub_overall) rubOverallInput.value = data.rub_overall;

          const card = document.getElementById('editDivisionCard');

          const pills = document.getElementById('editDivisionPills');

          const textEl = document.getElementById('editDivisionStartText');

          if (card && pills && textEl) {

            card.style.display = 'block';

            pills.innerHTML = `

              <span class="badge" style="background: #047857; color: #fff;">الجزء ${data.juz_number}</span>

              <span class="badge" style="background: #0284c7; color: #fff;">الحزب ${data.hizb_number}</span>

              <span class="badge" style="background: #d97706; color: #fff;">${data.rub_in_hizb_label || `الربع ${data.rub_in_hizb || 1}`}</span>

              <span class="badge" style="background: #475569; color: #fff;">الربع ${data.rub_overall} عاماً</span>

            `;

            textEl.textContent = `۞ ${data.rub_start_text || data.start_text || ''} [سورة ${data.rub_surah_name || data.surah_name}: ${data.rub_start_ayah || data.start_ayah}] - ص ${data.rub_start_page || data.start_page}`;

          }

        }

      }

      if (fetchAyahText) {

        const ayahText = document.getElementById('editSessionAyahText');

        const startRes = await fetch(`/api/quran/lookup?surah=${encodeURIComponent(surah)}&ayah=${parseInt(ayah)}`);

        if (startRes.ok) {

          const startData = await startRes.json();

          if (startData.found && ayahText && startData.ayah_text) {

            ayahText.value = startData.ayah_text;

          }

        }

      }

    } catch (e) {

      console.error('خطأ في استعلام الآية بنافذة التعديل:', e);

    }

  }, 120);

}

function onEditModalToSurahChanged() {

  onEditModalAyahInput(false);

}

async function onEditModalSurahChanged() {

  const surah = document.getElementById('editSessionSurah')?.value;

  const fromAyah = document.getElementById('editSessionFromVerse');

  if (surah && fromAyah && !fromAyah.value) {

    fromAyah.value = 1;

  }

  onEditModalAyahInput(true);

}

async function onEditModalPageChanged() {

  const page = parseInt(document.getElementById('editSessionPage')?.value);

  if (!page || page < 1 || page > 604) return;

  try {

    const res = await fetch(`/api/quran/lookup?page=${page}`);

    if (res.ok) {

      const data = await res.json();

      if (data.found && data.ayahs && data.ayahs.length > 0) {

        const first = data.ayahs[0];

        const surahSelect = document.getElementById('editSessionSurah');

        const fromAyah = document.getElementById('editSessionFromVerse');

        const toAyah = document.getElementById('editSessionToVerse');

        if (surahSelect) surahSelect.value = first.surah_name;

        if (fromAyah) fromAyah.value = first.ayah_number;

        if (toAyah) toAyah.value = '';

        const editRubOverall = document.getElementById('editSessionRubOverall');

        if (editRubOverall && first.rub_overall) editRubOverall.value = first.rub_overall;

        onEditModalAyahInput(true);

      }

    }

  } catch (e) {

    console.error('خطأ في استعلام الصفحة بنافذة التعديل:', e);

  }

}

function initEditSessionModalEvents() {

  const form = document.getElementById('editSessionModalForm');

  if (!form) return;

  form.addEventListener('submit', async (e) => {

    e.preventDefault();

    const sessionId = document.getElementById('editSessionId')?.value;

    if (!sessionId) return;

    const studentId = parseInt(document.getElementById('editSessionStudentId')?.value);

    const sessionDate = document.getElementById('editSessionDate')?.value;

    const attendanceStatusVal = document.getElementById('editSessionStatus')?.value || 'present';

    const isPresent = (attendanceStatusVal === 'present');

    const isExcused = (attendanceStatusVal === 'excused');

    const attendanceStatus = isPresent ? 'present' : 'absent';

    let absenceReason = null;

    if (isExcused) {

      absenceReason = document.getElementById('editAbsenceReason')?.value?.trim() || 'عذر مسبق مقبول';

    } else if (attendanceStatusVal === 'absent') {

      absenceReason = document.getElementById('editAbsenceReason')?.value?.trim() || 'غياب بدون عذر';

    }

    const readingMode = document.getElementById('editSessionReadingMode')?.value || 'القراءة غيباً من الحفظ';

    let qari = null;
    let rawi = null;
    let tareeq = null;

    if (window.appState && window.appState.editSessionActiveMode === 'jam' && window.appState.editSessionJamData) {
      qari = window.appState.editSessionJamData.qari;
      rawi = window.appState.editSessionJamData.rawi;
      tareeq = window.appState.editSessionJamData.tareeq;
    } else {
      qari = document.getElementById('editSessionQari')?.value || null;
      rawi = document.getElementById('editSessionRawi')?.value || null;
      tareeq = document.getElementById('editSessionTareeq')?.value || null;
    }

    const passageStatus = document.getElementById('editSessionPassageStatus')?.value || 'passed';

    const revisitNotes = document.getElementById('editSessionRevisitNotes')?.value || null;

    const surah = document.getElementById('editSessionSurah')?.value || null;

    const toSurah = document.getElementById('editSessionToSurah')?.value || null;

    const fromVerse = parseInt(document.getElementById('editSessionFromVerse')?.value) || null;

    const toVerse = parseInt(document.getElementById('editSessionToVerse')?.value) || null;

    const pageNumber = parseInt(document.getElementById('editSessionPage')?.value) || null;

    const juzNumber = parseInt(document.getElementById('editSessionJuz')?.value) || null;

    const hizbNumber = parseInt(document.getElementById('editSessionHizb')?.value) || null;

    const rubNumber = parseInt(document.getElementById('editSessionRub')?.value) || null;

    const grade = document.getElementById('editSessionGrade')?.value || null;

    const ayahText = document.getElementById('editSessionAyahText')?.value || null;

    const tajweedErrorsText = document.getElementById('editSessionErrorsText')?.value || null;

    const sheikhId = document.getElementById('editSessionSheikhId')?.value ? parseInt(document.getElementById('editSessionSheikhId').value) : null;

    const payload = {

      student_id: studentId,

      sheikh_id: sheikhId,

      session_date: sessionDate,

      attendance_status: attendanceStatus,

      absence_reason: absenceReason,

      reading_mode: attendanceStatus === 'present' ? readingMode : null,

      qari: attendanceStatus === 'present' ? qari : null,

      rawi: attendanceStatus === 'present' ? rawi : null,

      tareeq: attendanceStatus === 'present' ? tareeq : null,

      passage_status: attendanceStatus === 'present' ? passageStatus : 'passed',

      revisit_notes: (attendanceStatus === 'present' && passageStatus === 'needs_revisit') ? revisitNotes : null,

      surah: attendanceStatus === 'present' ? surah : null,

      to_surah: (attendanceStatus === 'present' && toSurah && toSurah !== surah) ? toSurah : null,

      from_verse: attendanceStatus === 'present' ? fromVerse : null,

      to_verse: attendanceStatus === 'present' ? toVerse : null,

      page_number: attendanceStatus === 'present' ? pageNumber : null,

      juz_number: attendanceStatus === 'present' ? juzNumber : null,

      hizb_number: attendanceStatus === 'present' ? hizbNumber : null,

      rub_number: attendanceStatus === 'present' ? rubNumber : null,

      rub_in_hizb: attendanceStatus === 'present' ? rubNumber : null,

      rub_overall: attendanceStatus === 'present' && document.getElementById('editSessionRubOverall')?.value ? parseInt(document.getElementById('editSessionRubOverall').value) : null,

      grade: attendanceStatus === 'present' ? grade : null,

      ayah_text: attendanceStatus === 'present' ? ayahText : null,

      tajweed_errors_text: attendanceStatus === 'present' ? tajweedErrorsText : null

    };

    try {

      const res = await fetch(`/api/sessions/${sessionId}`, {

        method: 'PUT',

        headers: { 'Content-Type': 'application/json' },

        body: JSON.stringify(payload)

      });

      if (res.ok) {

        showToast('تم حفظ وتحديث بيانات الجلسة بنجاح', 'success');

        closeEditSessionModal();

        await loadRecentSessions();

        await loadAttendanceReport();

        await loadGlobalStats();

        if (appState.currentProfileStudentId == studentId) {

          await loadStudentProfile(studentId);

        }

        const activeStudentSelect = document.getElementById('sessStudentSelect');

        if (activeStudentSelect && activeStudentSelect.value == studentId) {

          await onSessionStudentChanged();

        }

      } else {

        const errData = await res.json();

        showToast(errData.detail || 'تعذر حفظ تعديل الجلسة', 'error');

      }

    } catch (err) {

      console.error('خطأ في إرسال تعديل الجلسة:', err);

      showToast('حدث خطأ في الاتصال بالخادم', 'error');

    }

  });

}

async function deleteSessionFromModal() {

  const sessionId = document.getElementById('editSessionId')?.value;

  if (!sessionId) return;

  await deleteSessionDirect(sessionId, true);

}

async function deleteSessionDirect(sessionId, fromModal = false) {

  if (!confirm('هل أنت متأكد من رغبتك في حذف هذه الجلسة نهائياً من سجل المقرأة؟')) {

    return;

  }

  try {

    const res = await fetch(`/api/sessions/${sessionId}`, {

      method: 'DELETE'

    });

    if (res.ok) {

      showToast('تم حذف الجلسة بنجاح', 'success');

      if (fromModal) {

        closeEditSessionModal();

      }

      await loadRecentSessions();

      await loadAttendanceReport();

      await loadGlobalStats();

      if (appState.currentProfileStudentId) {

        await loadStudentProfile(appState.currentProfileStudentId);

      }

      const activeStudentSelect = document.getElementById('sessStudentSelect');

      if (activeStudentSelect && activeStudentSelect.value) {

        await onSessionStudentChanged();

      }

    } else {

      const err = await res.json();

      showToast(err.detail || 'تعذر حذف الجلسة', 'error');

    }

  } catch (err) {

    console.error('خطأ في حذف الجلسة:', err);

    showToast('حدث خطأ أثناء محاولة الحذف', 'error');

  }

}

/* =========================================================

   14. قسم المحذوفات واستعادة الطلاب والحذف النهائي

   ========================================================= */

async function loadDeletedStudents() {

  const tbody = document.getElementById('deletedStudentsTableBody');

  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="10" class="text-center">جاري تحميل سجل المحذوفات...</td></tr>';

  try {

    const res = await fetch('/api/students/deleted');

    if (res.ok) {

      const deletedStudents = await res.json();

      appState.deletedStudents = deletedStudents;

      renderDeletedStudentsTable(deletedStudents);

      // تحديث شارات المحذوفات

      const count = deletedStudents.length;

      const navBadge = document.getElementById('navDeletedBadge');

      if (navBadge) {

        navBadge.textContent = count;

        navBadge.style.display = count > 0 ? 'inline-flex' : 'none';

      }

      const btnBadge = document.getElementById('btnDeletedStudentsCount');

      if (btnBadge) {

        btnBadge.textContent = count;

        btnBadge.style.display = count > 0 ? 'inline-flex' : 'none';

      }

    } else {

      tbody.innerHTML = '<tr><td colspan="10" class="text-center text-red">تعذر تحميل بيانات المحذوفات.</td></tr>';

    }

  } catch (err) {

    console.error('خطأ في استعلام المحذوفات:', err);

    tbody.innerHTML = '<tr><td colspan="10" class="text-center text-red">خطأ في الاتصال بالخادم.</td></tr>';

  }

}

function renderDeletedStudentsTable(students) {

  const tbody = document.getElementById('deletedStudentsTableBody');

  if (!tbody) return;

  if (!students || students.length === 0) {

    tbody.innerHTML = `

      <tr>

        <td colspan="10" class="text-center" style="padding: 2.5rem; color: #64748b;">

          <div style="font-size: 1.5rem; margin-bottom: 0.5rem;">🎉 سلة المحذوفات فارغة</div>

          <p style="font-size: 0.9rem;">لا يوجد أي طلاب محذوفين في هذا القسم حالياً.</p>

        </td>

      </tr>

    `;

    return;

  }

  tbody.innerHTML = students.map((s, idx) => {

    const safeName = (s.name || '').replace(/'/g, "\\'");

    return `

      <tr>

        <td>${idx + 1}</td>

        <td><span class="badge badge-code">${s.student_number || '-'}</span></td>

        <td><strong>${s.name}</strong></td>

        <td>${s.nickname || '-'}</td>

        <td><span class="badge ${GenderGrammar.isFemaleStudent(s) ? 'badge-female' : 'badge-male'}">${GenderGrammar.isFemaleStudent(s) ? 'طالبة' : 'طالب'}</span></td>

        <td><span class="badge badge-neutral">${s.nationality || '-'}</span></td>

        <td>

          <span class="badge badge-absent" style="font-size: 0.8rem;">${s.deleted_at ? s.deleted_at.substring(0, 10) : 'مؤخراً'}</span>

          ${s.deletion_reason ? `<div style="font-size: 0.72rem; color: #b91c1c; margin-top: 3px; max-width: 175px; line-height: 1.25;">⚠️ ${s.deletion_reason}</div>` : ''}

        </td>

        <td><span class="badge badge-present">${s.total_sessions || 0} جلسة</span></td>

        <td><span class="badge badge-grade">${s.ijazah_count || 0} إجازة</span></td>

        <td>

          <div style="display: flex; gap: 0.35rem; align-items: center; justify-content: center; flex-wrap: wrap;">

            <button class="btn btn-outline btn-sm" onclick="viewStudentProfile(${s.id})" title="عرض الملف الكامل">

              👁️ الملف

            </button>

            <button class="btn btn-restore btn-sm" onclick="restoreStudentDirect(${s.id}, '${safeName}')" title="استعادة الطالب لقائمة النشطين">

              ♻️ استعادة

            </button>

            <button class="btn btn-permanent-delete btn-sm" onclick="permanentDeleteStudentDirect(${s.id}, '${safeName}')" title="حذف نهائي بلا عودة">

              ⛔ حذف نهائي

            </button>

          </div>

        </td>

      </tr>

    `;

  }).join('');

}

async function restoreStudentDirect(studentId, studentName) {

  if (!confirm(`هل تريد استعادة الطالب "${studentName}" إلى قائمة الطلاب النشطين؟

سيظهر مجدداً في اختيار الطلاب للجلسات اليومية وسجل المقرأة.`)) {

    return;

  }

  try {

    const res = await fetch(`/api/students/${studentId}/restore`, { method: 'POST' });

    if (res.ok) {

      showToast(`تمت استعادة الطالب "${studentName}" بنجاح إلى النشطين`, 'success');

      await loadStudents();

      await loadDeletedStudents();

      await loadGlobalStats();

      if (appState.currentProfileStudentId == studentId) {

        await loadStudentProfile(studentId);

      }

    } else {

      const data = await res.json();

      showToast(data.detail || 'تعذر استعادة الطالب', 'error');

    }

  } catch (err) {

    showToast('خطأ في الاتصال بالخادم', 'error');

  }

}

async function permanentDeleteStudentDirect(studentId, studentName) {

  const confirmed = confirm(`⚠️ تحذير شديد وقاطع!

هل أنت متأكد تماماً من حذف الطالب "${studentName}" نهائياً بلا عودة؟

هذا الإجراء سيقوم بمسح الطالب وكافة سجلاته وجلساته وأخطائه التجويدية وإجازاته من قاعدة البيانات بشكل كامل ولا يمكن التراجع عنه!`);

  if (!confirmed) return;

  try {

    const res = await fetch(`/api/students/${studentId}/permanent`, { method: 'DELETE' });

    if (res.ok) {

      showToast(`تم حذف الطالب "${studentName}" وجميع سجلاته نهائياً بلا عودة`, 'success');

      await loadStudents();

      await loadDeletedStudents();

      await loadGlobalStats();

      if (appState.currentProfileStudentId === studentId) {

        closeStudentProfile();

      }

    } else {

      const data = await res.json();

      showToast(data.detail || 'تعذر الحذف النهائي للطالب', 'error');

    }

  } catch (err) {

    showToast('خطأ في الاتصال بالخادم', 'error');

  }

}

async function confirmDeleteStudentFromProfile(studentId, studentName) {

  if (!confirm(`هل أنت متأكد من حذف الطالب "${studentName}" ونقله إلى قسم المحذوفات؟

(لن يظهر في اختيار الطلاب للجلسات اليومية، ويمكنك استعادته لاحقاً من قسم المحذوفات)`)) {

    return;

  }

  try {

    const res = await fetch(`/api/students/${studentId}`, { method: 'DELETE' });

    if (res.ok) {

      showToast(`تم نقل الطالب "${studentName}" إلى قسم المحذوفات بنجاح`, 'success');

      await loadStudents();

      await loadDeletedStudents();

      await loadGlobalStats();

      await loadStudentProfile(studentId);

    } else {

      const data = await res.json();

      showToast(data.detail || 'تعذر نقل الطالب إلى قسم المحذوفات', 'error');

    }

  } catch (err) {

    showToast('خطأ في الاتصال بالخادم', 'error');

  }

}

async function loadIjazahTemplates() {

  try {

    const res = await fetch('/api/ijazah/templates');

    if (res.ok) {

      const allTemplates = await res.json();

      appState.ijazahTypeTemplates = allTemplates.filter(t => t.template_type === 'ijazah_type');

      appState.ijazahConditionsTemplates = allTemplates.filter(t => t.template_type === 'conditions');

      populateIjazahPresetDropdowns();

    }

  } catch (err) {

    console.error('خطأ في تحميل قوالب الإجازات:', err);

  }

}

function populateIjazahPresetDropdowns() {

  // 1. قائمة أنواع الإجازات

  const typeSelect = document.getElementById('modalIjazahTypePresetSelect');

  if (typeSelect) {

    const currentVal = typeSelect.value;

    typeSelect.innerHTML = '<option value="">-- 📜 اختر من قائمة أنواع الإجازات والروايات المحفوظة --</option>';

    appState.ijazahTypeTemplates.forEach(t => {

      const opt = document.createElement('option');

      opt.value = t.id;

      opt.dataset.content = t.content;

      opt.textContent = t.title || t.content;

      typeSelect.appendChild(opt);

    });

    if (currentVal) typeSelect.value = currentVal;

  }

  // 2. قائمة شروط الإجازة

  const condSelect = document.getElementById('modalIjazahConditionsPresetSelect');

  if (condSelect) {

    const currentVal = condSelect.value;

    condSelect.innerHTML = '<option value="">-- 📜 اختر صيغة شروط الإجازة من القائمة المحفوظة --</option>';

    appState.ijazahConditionsTemplates.forEach(t => {

      const opt = document.createElement('option');

      opt.value = t.id;

      opt.dataset.content = t.content;

      opt.textContent = t.title || (t.content.substring(0, 60) + '...');

      condSelect.appendChild(opt);

    });

    if (currentVal) condSelect.value = currentVal;

  }

}

function onIjazahTypePresetChanged() {

  const select = document.getElementById('modalIjazahTypePresetSelect');

  const input = document.getElementById('modalIjazahType');

  const btnEdit = document.getElementById('btnEditSelectedType');

  const btnDelete = document.getElementById('btnDeleteSelectedType');

  if (!select || !input) return;

  const selectedOpt = select.selectedOptions[0];

  if (select.value && selectedOpt && selectedOpt.dataset.content) {

    input.value = selectedOpt.dataset.content;

    if (btnEdit) btnEdit.style.display = 'inline-flex';

    if (btnDelete) btnDelete.style.display = 'inline-flex';

    showToast('تم إدراج نوع الإجازة، يمكنك التعديل عليه في الخانة', 'info');

  } else {

    if (btnEdit) btnEdit.style.display = 'none';

    if (btnDelete) btnDelete.style.display = 'none';

  }

}

function onIjazahConditionsPresetChanged() {

  const select = document.getElementById('modalIjazahConditionsPresetSelect');

  const textarea = document.getElementById('modalIjazahConditions');

  const btnEdit = document.getElementById('btnEditSelectedConditions');

  const btnDelete = document.getElementById('btnDeleteSelectedConditions');

  if (!select || !textarea) return;

  const selectedOpt = select.selectedOptions[0];

  if (select.value && selectedOpt && selectedOpt.dataset.content) {

    textarea.value = selectedOpt.dataset.content;

    if (btnEdit) btnEdit.style.display = 'inline-flex';

    if (btnDelete) btnDelete.style.display = 'inline-flex';

    showToast('تم إدراج صيغة الشروط، يمكنك التعديل عليها في الصندوق', 'info');

  } else {

    if (btnEdit) btnEdit.style.display = 'none';

    if (btnDelete) btnDelete.style.display = 'none';

  }

}

async function saveCurrentTypeAsTemplate() {

  const input = document.getElementById('modalIjazahType');

  const content = input ? input.value.trim() : '';

  if (!content) {

    showToast('يرجى كتابة نوع الإجازة والرواية في الخانة أولاً ليتم حفظه في القائمة', 'error');

    if (input) input.focus();

    return;

  }

  try {

    const res = await fetch('/api/ijazah/templates', {

      method: 'POST',

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify({

        template_type: 'ijazah_type',

        title: content,

        content: content

      })

    });

    if (res.ok) {

      const result = await res.json();

      showToast('تم حفظ نوع الإجازة بنجاح في القائمة المحفوظة', 'success');

      await loadIjazahTemplates();

      const select = document.getElementById('modalIjazahTypePresetSelect');

      if (select && result.id) {

        select.value = result.id;

        onIjazahTypePresetChanged();

      }

    } else {

      const data = await res.json();

      showToast(data.detail || 'تعذر حفظ القالب', 'error');

    }

  } catch (err) {

    showToast('خطأ في الاتصال بالخادم', 'error');

  }

}

async function saveCurrentConditionsAsTemplate() {

  const textarea = document.getElementById('modalIjazahConditions');

  const content = textarea ? textarea.value.trim() : '';

  if (!content) {

    showToast('يرجى كتابة صيغة الشروط في الخانة أولاً ليتم حفظها في القائمة', 'error');

    if (textarea) textarea.focus();

    return;

  }

  const defaultTitle = content.length > 50 ? content.substring(0, 50) + '...' : content;

  const title = prompt('أدخل اسماً أو عنواناً مختصراً لهذه الصيغة ليظهر في القائمة:', defaultTitle) || defaultTitle;

  try {

    const res = await fetch('/api/ijazah/templates', {

      method: 'POST',

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify({

        template_type: 'conditions',

        title: title.trim(),

        content: content

      })

    });

    if (res.ok) {

      const result = await res.json();

      showToast('تم حفظ صيغة الشروط بنجاح في القائمة المحفوظة', 'success');

      await loadIjazahTemplates();

      const select = document.getElementById('modalIjazahConditionsPresetSelect');

      if (select && result.id) {

        select.value = result.id;

        onIjazahConditionsPresetChanged();

      }

    } else {

      const data = await res.json();

      showToast(data.detail || 'تعذر حفظ القالب', 'error');

    }

  } catch (err) {

    showToast('خطأ في الاتصال بالخادم', 'error');

  }

}

async function editSelectedTypeTemplate() {

  const select = document.getElementById('modalIjazahTypePresetSelect');

  if (!select || !select.value) return;

  const tplId = parseInt(select.value);

  const tpl = appState.ijazahTypeTemplates.find(t => t.id === tplId);

  if (!tpl) return;

  const newContent = prompt('تعديل نص نوع الإجازة في القائمة المحفوظة:', tpl.content);

  if (newContent === null) return;

  const clean = newContent.trim();

  if (!clean) {

    showToast('لا يمكن حفظ نص فارغ', 'error');

    return;

  }

  try {

    const res = await fetch(`/api/ijazah/templates/${tplId}`, {

      method: 'PUT',

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify({

        template_type: 'ijazah_type',

        title: clean,

        content: clean

      })

    });

    if (res.ok) {

      showToast('تم تعديل القالب وحفظه في القائمة بنجاح', 'success');

      document.getElementById('modalIjazahType').value = clean;

      await loadIjazahTemplates();

      select.value = tplId;

      onIjazahTypePresetChanged();

    } else {

      const err = await res.json();

      showToast(err.detail || 'تعذر تحديث القالب', 'error');

    }

  } catch (e) {

    showToast('خطأ في الاتصال بالخادم', 'error');

  }

}

async function deleteSelectedTypeTemplate() {

  const select = document.getElementById('modalIjazahTypePresetSelect');

  if (!select || !select.value) return;

  const tplId = parseInt(select.value);

  const tpl = appState.ijazahTypeTemplates.find(t => t.id === tplId);

  if (!confirm(`هل أنت متأكد من حذف الخيار "${tpl ? (tpl.title || tpl.content) : ''}" نهائياً من القائمة المحفوظة؟`)) {

    return;

  }

  try {

    const res = await fetch(`/api/ijazah/templates/${tplId}`, { method: 'DELETE' });

    if (res.ok) {

      showToast('تم حذف الخيار من القائمة بنجاح', 'success');

      await loadIjazahTemplates();

      onIjazahTypePresetChanged();

    } else {

      showToast('تعذر حذف الخيار', 'error');

    }

  } catch (e) {

    showToast('خطأ في الاتصال بالخادم', 'error');

  }

}

async function editSelectedConditionsTemplate() {

  const select = document.getElementById('modalIjazahConditionsPresetSelect');

  if (!select || !select.value) return;

  const tplId = parseInt(select.value);

  const tpl = appState.ijazahConditionsTemplates.find(t => t.id === tplId);

  if (!tpl) return;

  const newContent = prompt('تعديل صيغة شروط الإجازة في القائمة المحفوظة:', tpl.content);

  if (newContent === null) return;

  const clean = newContent.trim();

  if (!clean) {

    showToast('لا يمكن حفظ نص فارغ', 'error');

    return;

  }

  try {

    const res = await fetch(`/api/ijazah/templates/${tplId}`, {

      method: 'PUT',

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify({

        template_type: 'conditions',

        title: clean.substring(0, 50) + (clean.length > 50 ? '...' : ''),

        content: clean

      })

    });

    if (res.ok) {

      showToast('تم تعديل صيغة الشروط وحفظها في القائمة بنجاح', 'success');

      document.getElementById('modalIjazahConditions').value = clean;

      await loadIjazahTemplates();

      select.value = tplId;

      onIjazahConditionsPresetChanged();

    } else {

      const err = await res.json();

      showToast(err.detail || 'تعذر تحديث القالب', 'error');

    }

  } catch (e) {

    showToast('خطأ في الاتصال بالخادم', 'error');

  }

}

async function deleteSelectedConditionsTemplate() {

  const select = document.getElementById('modalIjazahConditionsPresetSelect');

  if (!select || !select.value) return;

  const tplId = parseInt(select.value);

  const tpl = appState.ijazahConditionsTemplates.find(t => t.id === tplId);

  if (!confirm(`هل أنت متأكد من حذف هذه الصيغة نهائياً من القائمة المحفوظة؟`)) {

    return;

  }

  try {

    const res = await fetch(`/api/ijazah/templates/${tplId}`, { method: 'DELETE' });

    if (res.ok) {

      showToast('تم حذف الصيغة من القائمة بنجاح', 'success');

      await loadIjazahTemplates();

      onIjazahConditionsPresetChanged();

    } else {

      showToast('تعذر حذف الصيغة', 'error');

    }

  } catch (e) {

    showToast('خطأ في الاتصال بالخادم', 'error');

  }

}

// نافذة إدارة القوالب المتكاملة

function openTemplatesManagerModal(defaultTab = 'ijazah_type') {

  currentTplManagerTab = defaultTab;

  const modal = document.getElementById('ijazahTemplatesModal');

  if (!modal) return;

  switchTemplateManagerTab(defaultTab);

  cancelEditTemplate();

  modal.classList.add('active');

}

function closeTemplatesManagerModal() {

  const modal = document.getElementById('ijazahTemplatesModal');

  if (modal) modal.classList.remove('active');

}

function switchTemplateManagerTab(tab) {

  currentTplManagerTab = tab;

  const pillType = document.getElementById('pillTabType');

  const pillCond = document.getElementById('pillTabConditions');

  if (pillType) pillType.classList.toggle('active', tab === 'ijazah_type');

  if (pillCond) pillCond.classList.toggle('active', tab === 'conditions');

  const radioType = document.querySelector('input[name="tplManagerTab"][value="ijazah_type"]');

  const radioCond = document.querySelector('input[name="tplManagerTab"][value="conditions"]');

  if (radioType) radioType.checked = (tab === 'ijazah_type');

  if (radioCond) radioCond.checked = (tab === 'conditions');

  cancelEditTemplate();

  renderTemplatesManagerTable();

}

function renderTemplatesManagerTable() {

  const tbody = document.getElementById('templatesListTableBody');

  if (!tbody) return;

  const list = (currentTplManagerTab === 'ijazah_type') ? appState.ijazahTypeTemplates : appState.ijazahConditionsTemplates;

  if (!list || list.length === 0) {

    tbody.innerHTML = '<tr><td colspan="3" class="text-center" style="padding: 1.5rem; color: #64748b;">لا توجد خيارات محفوظة في هذا القسم حالياً.</td></tr>';

    return;

  }

  tbody.innerHTML = list.map((t, idx) => `

    <tr>

      <td>${idx + 1}</td>

      <td>

        <div style="font-weight: 700; color: #1e293b; margin-bottom: 0.2rem;">${t.title || '-'}</div>

        <div style="font-size: 0.83rem; color: #475569; line-height: 1.5;">${t.content}</div>

        ${t.is_default ? '<span class="badge badge-neutral" style="font-size: 0.72rem; margin-top: 0.25rem;">افتراضي</span>' : '<span class="badge badge-grade" style="font-size: 0.72rem; margin-top: 0.25rem;">مخصص</span>'}

      </td>

      <td style="text-align: center;">

        <div style="display: flex; gap: 0.35rem; justify-content: center;">

          <button class="btn btn-outline btn-sm" onclick="startEditTemplate(${t.id})" title="تعديل">✏️</button>

          <button class="btn btn-danger btn-sm" onclick="deleteTemplateFromModal(${t.id})" title="حذف">🗑️</button>

        </div>

      </td>

    </tr>

  `).join('');

}

function startEditTemplate(tplId) {

  const list = (currentTplManagerTab === 'ijazah_type') ? appState.ijazahTypeTemplates : appState.ijazahConditionsTemplates;

  const tpl = list.find(t => t.id === tplId);

  if (!tpl) return;

  document.getElementById('editingTemplateId').value = tpl.id;

  document.getElementById('tplInputTitle').value = tpl.title || '';

  document.getElementById('tplInputContent').value = tpl.content || '';

  document.getElementById('tplFormHeading').textContent = '✏️ تعديل القالب المحفوظ';

  document.getElementById('btnCancelEditTpl').style.display = 'inline-block';

  document.getElementById('tplInputContent').focus();

}

function cancelEditTemplate() {

  document.getElementById('editingTemplateId').value = '';

  document.getElementById('tplInputTitle').value = '';

  document.getElementById('tplInputContent').value = '';

  document.getElementById('tplFormHeading').textContent = '➕ إضافة خيار / قالب جديد للقائمة';

  const cancelBtn = document.getElementById('btnCancelEditTpl');

  if (cancelBtn) cancelBtn.style.display = 'none';

}

async function saveTemplateFromModal() {

  const tplId = document.getElementById('editingTemplateId').value;

  const title = document.getElementById('tplInputTitle').value.trim();

  const content = document.getElementById('tplInputContent').value.trim();

  if (!content) {

    showToast('يرجى كتابة النص الكامل للقالب أولاً', 'error');

    document.getElementById('tplInputContent').focus();

    return;

  }

  const payload = {

    template_type: currentTplManagerTab,

    title: title || (content.length > 50 ? content.substring(0, 50) + '...' : content),

    content: content

  };

  try {

    const url = tplId ? `/api/ijazah/templates/${tplId}` : '/api/ijazah/templates';

    const method = tplId ? 'PUT' : 'POST';

    const res = await fetch(url, {

      method,

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify(payload)

    });

    if (res.ok) {

      showToast(tplId ? 'تم تعديل القالب بنجاح' : 'تمت إضافة القالب الجديد بنجاح', 'success');

      cancelEditTemplate();

      await loadIjazahTemplates();

      renderTemplatesManagerTable();

    } else {

      const err = await res.json();

      showToast(err.detail || 'حدث خطأ أثناء الحفظ', 'error');

    }

  } catch (e) {

    showToast('خطأ في الاتصال بالخادم', 'error');

  }

}

async function deleteTemplateFromModal(tplId) {

  if (!confirm('هل أنت متأكد من حذف هذا القالب نهائياً من القائمة المحفوظة؟')) return;

  try {

    const res = await fetch(`/api/ijazah/templates/${tplId}`, { method: 'DELETE' });

    if (res.ok) {

      showToast('تم حذف القالب بنجاح', 'success');

      await loadIjazahTemplates();

      renderTemplatesManagerTable();

    } else {

      showToast('تعذر حذف القالب', 'error');

    }

  } catch (e) {

    showToast('خطأ في الاتصال بالخادم', 'error');

  }

}

/* =========================================================

   16. إدارة المشايخ والمقرئين (Sheikhs & Muqris Management)

   ========================================================= */

let sheikhSearchDebounce = null;

function onSheikhSearchInput() {

  clearTimeout(sheikhSearchDebounce);

  sheikhSearchDebounce = setTimeout(() => {

    const query = document.getElementById('sheikhSearchInput')?.value.trim() || '';

    loadSheikhs(query);

  }, 250);

}

async function loadSheikhs(search = '') {

  try {

    const url = search ? `/api/sheikhs?search=${encodeURIComponent(search)}` : '/api/sheikhs';

    const res = await fetch(url);

    if (res.ok) {

      const sheikhs = await res.json();

      if (!search) {

        appState.sheikhs = sheikhs;

        populateSheikhSelectors();

      }

      renderSheikhsTable(sheikhs);

      try {

        const savedMode = localStorage.getItem('tibyan_sheikh_stats_mode') || '3';

        setSheikhStatsMode(savedMode);

      } catch(e){}

    }

  } catch (err) {

    console.error('خطأ في تحميل سجل المشايخ والمقرئين:', err);

  }

}

function formatSheikhDisplayName(s) {

  if (!s) return '';

  const kunya = (s.title || s.title_kunya || '').trim();

  if (!kunya) return s.name;

  if (kunya.startsWith('د.') || kunya.startsWith('الشيخ') || kunya.startsWith('فضيلة') || kunya.startsWith('أستاذ')) {

    return `${kunya} ${s.name}`;

  }

  if (kunya === 'ابن عباس') {

    return `${s.name} ${kunya}`;

  }

  return `${s.name} (${kunya})`;

}

async function onHeaderSheikhChanged() {
  const headerSelect = document.getElementById('headerSheikhSelect');
  const sessSelect = document.getElementById('sessSheikhSelect');
  if (!headerSelect) return;
  const val = headerSelect.value;
  if (sessSelect) sessSelect.value = val;
  if (val) {
    localStorage.setItem('preferredSheikhId', val);
  } else {
    localStorage.removeItem('preferredSheikhId');
  }
  if (typeof onSessSheikhChanged === 'function') {
    await onSessSheikhChanged();
  }
}

// مزامنة بطاقة المقرئ العلوية وزر تعديل المقرئ

function updateSessSheikhUI(sheikhId) {

  const numericSheikhId = sheikhId ? parseInt(sheikhId) : null;

  const sheikhObj = numericSheikhId ? (appState.sheikhs || []).find(s => s.id === numericSheikhId) : null;

  const isFemSheikh = sheikhObj ? (sheikhObj.gender === 'أنثى') : false;

  

  const lbl = document.getElementById('topSheikhCardLabel');

  const icon = document.getElementById('topSheikhCardIcon');

  const editSheikhBtn = document.getElementById('btnEditSessSheikh');

  if (lbl) {

    lbl.textContent = isFemSheikh ? 'الشيخة:' : 'المقرئ:';

  }

  if (icon) {

    icon.innerHTML = isFemSheikh
      ? '<img class="app-icon app-icon-lg app-icon-pure" src="/static/assets/icons/person.png" alt="الشيخة">'
      : '<img class="app-icon app-icon-lg app-icon-pure" src="/static/assets/icons/sheikh.png" alt="المقرئ">';

  }

  if (editSheikhBtn) {

    editSheikhBtn.style.removeProperty('display');

    editSheikhBtn.style.display = 'inline-flex';

    editSheikhBtn.classList.remove('hidden');

    editSheikhBtn.innerHTML = `<span>✏️ ${isFemSheikh ? 'تعديل الشيخة' : 'تعديل المقرئ'}</span>`;

    editSheikhBtn.title = isFemSheikh ? 'تعديل بيانات الشيخة المقرئة المختارة' : 'تعديل بيانات الشيخ المقرئ المختار';

  }

}

window.updateSessSheikhUI = updateSessSheikhUI;

// ========================================================

// دالة فتح تعديل بيانات المقرئ المختار حالياً في مستطيل الإقراء

// ========================================================

function openCurrentSessionSheikhModal() {

  const sheikhSelect = document.getElementById('sessSheikhSelect');

  const sheikhId = (sheikhSelect && sheikhSelect.value) ? sheikhSelect.value : null;

  

  if (sheikhId) {

    if (typeof openSheikhModal === 'function') {

      openSheikhModal(parseInt(sheikhId));

    }

  } else {

    if (typeof showToast === 'function') {

      showToast('⚠️ يرجى اختيار مقرئ أولاً من القائمة لتعديل بياناته', 'warning');

    } else {

      alert('يرجى اختيار مقرئ أولاً من القائمة لتعديل بياناته');

    }

    if (sheikhSelect) {

      sheikhSelect.focus();

      try {

        if (typeof sheikhSelect.showPicker === 'function') {

          sheikhSelect.showPicker();

        }

      } catch (e) {}

    }

  }

}

window.openCurrentSessionSheikhModal = openCurrentSessionSheikhModal;

// ========================================================

// دالة فتح تعديل بيانات الطالب المختار حالياً في مستطيل الإقراء

// ========================================================

function openCurrentSessionStudentModal() {

  const studentSelect = document.getElementById('sessStudentSelect');

  const studentId = (studentSelect && studentSelect.value) ? studentSelect.value : null;

  if (studentId) {

    if (typeof openStudentModal === 'function') {

      openStudentModal(parseInt(studentId));

    }

  } else {

    if (typeof showToast === 'function') {

      showToast('⚠️ يرجى اختيار طالب أولاً من القائمة لتعديل بياناته', 'warning');

    } else {

      alert('يرجى اختيار طالب أولاً من القائمة لتعديل بياناته');

    }

    if (studentSelect) {

      studentSelect.focus();

      try {

        if (typeof studentSelect.showPicker === 'function') {

          studentSelect.showPicker();

        }

      } catch (e) {}

    }

  }

}

window.openCurrentSessionStudentModal = openCurrentSessionStudentModal;

// ==============================================================================

// مزامنة وترشيح طلاب الجلسة بناءً على الشيخ المقرئ المختار (Cascading Selection)

// ==============================================================================

function syncSessionStudentsWithActiveSheikh(sheikhId, preserveStudentId = null) {

  const sessSelect = document.getElementById('sessStudentSelect');

  const editBtn = document.getElementById('btnEditSessStudent');

  if (!sessSelect) return;

  const allStudents = appState.students || [];

  const numericSheikhId = sheikhId ? parseInt(sheikhId) : null;

  if (!numericSheikhId) {

    // حالة التصفير أو عدم تحديد مقرئ: قفل القائمة وعرض الرسالة التوجيهية

    sessSelect.innerHTML = '<option value="">-- يرجى اختيار المقرئ أولاً --</option>';

    sessSelect.value = '';

    sessSelect.disabled = true;

    if (editBtn) {

      editBtn.style.removeProperty('display');

      editBtn.style.display = 'inline-flex';

      editBtn.classList.remove('hidden');

    }

    if (appState.activeSessionStudentId) {

      appState.activeSessionStudentId = null;

      if (typeof onSessionStudentChanged === 'function') onSessionStudentChanged(true);

    }

    if (typeof applySessionFormGenderConcordance === 'function') {

      applySessionFormGenderConcordance(null);

    }

    return;

  }

  // تم اختيار مقرئ -> جلب جنس المقرئ وترشيح طلابه حصراً

  const sheikhObj = (appState.sheikhs || []).find(s => s.id === numericSheikhId);

  const isFemSheikh = sheikhObj ? (sheikhObj.gender === 'أنثى') : false;

  const filteredStudents = allStudents.filter(s => parseInt(s.assigned_sheikh_id) === numericSheikhId);

  if (filteredStudents.length === 0) {

    const emptyMsg = isFemSheikh 

      ? '-- لا توجد طالبات مسجلات مع هذه الشيخة بعد --'

      : '-- لا يوجد طلاب مسجلون مع هذا الشيخ بعد --';

    sessSelect.innerHTML = `<option value="">${emptyMsg}</option>`;

    sessSelect.value = '';

    sessSelect.disabled = true;

    if (editBtn) {

      editBtn.style.removeProperty('display');

      editBtn.style.display = 'inline-flex';

      editBtn.classList.remove('hidden');

    }

    if (appState.activeSessionStudentId) {

      appState.activeSessionStudentId = null;

      if (typeof onSessionStudentChanged === 'function') onSessionStudentChanged(true);

    }

    if (typeof applySessionFormGenderConcordance === 'function') {

      applySessionFormGenderConcordance(null);

    }

    return;

  }

  // يوجد طلاب لهذا الشيخ -> فتح القائمة وملؤها بالطلاب

  sessSelect.disabled = false;

  const defaultPrompt = isFemSheikh ? '-- اختر الطالبة --' : '-- اختر الطالب --';

  const males = filteredStudents.filter(s => !GenderGrammar.isFemaleStudent(s));

  const females = filteredStudents.filter(s => GenderGrammar.isFemaleStudent(s));

  const buildOptions = (studentList) => {

    return studentList.map(s => {

      const nickStr = s.nickname ? ` (${s.nickname})` : '';

      const natStr = s.nationality ? ` - ${s.nationality}` : '';

      const attendBadge = ` — [${s.present_count || 0} حضور / ${s.total_sessions || 0} جلسة]`;

      return `<option value="${s.id}">${s.name}${nickStr}${attendBadge}${natStr}</option>`;

    }).join('');

  };

  let optionsHtml = `<option value="">${defaultPrompt}</option>`;

  if (males.length > 0) {

    optionsHtml += `<optgroup label="👨 الطلاب (${males.length})">${buildOptions(males)}</optgroup>`;

  }

  if (females.length > 0) {

    optionsHtml += `<optgroup label="👩 الطالبات (${females.length})">${buildOptions(females)}</optgroup>`;

  }

  sessSelect.innerHTML = optionsHtml;

  // فحص الطالب الحالي: إن كان ينتمي لهذا الشيخ نحتفظ به، وإلا نصفره

  const targetId = preserveStudentId || appState.activeSessionStudentId;

  if (targetId && filteredStudents.some(s => s.id === parseInt(targetId))) {

    sessSelect.value = String(targetId);

    if (typeof onSessionStudentChanged === 'function') onSessionStudentChanged();

  } else {

    sessSelect.value = '';

    if (appState.activeSessionStudentId) {

      appState.activeSessionStudentId = null;

      if (typeof onSessionStudentChanged === 'function') onSessionStudentChanged(true);

    }

    if (typeof applySessionFormGenderConcordance === 'function') {

      applySessionFormGenderConcordance(null);

    }

  }

}

window.syncSessionStudentsWithActiveSheikh = syncSessionStudentsWithActiveSheikh;

// ==============================================================================
// مزامنة وترشيح قائمة الطلاب في ملف الطالب وسجل الإتقان والتلاوة بناءً على المقرئ النشط
// ==============================================================================
function syncDossierStudentsWithActiveSheikh(sheikhId, preserveStudentId = null) {
  const profSelect = document.getElementById('profileStudentSelect');
  if (!profSelect) return;

  const allStudents = (appState.students || []).filter(s => !s.is_deleted);
  const numericSheikhId = sheikhId ? parseInt(sheikhId) : null;

  if (!numericSheikhId) {
    profSelect.innerHTML = '<option value="">-- يرجى اختيار المقرئ أولاً --</option>';
    profSelect.value = '';
    profSelect.disabled = true;
    appState.currentProfileStudentId = null;
    const contentArea = document.getElementById('profileContentArea');
    if (contentArea) {
      contentArea.innerHTML = `
        <div class="empty-state-card" style="text-align: center; padding: 3rem 1.5rem; background: #fff; border-radius: 12px; border: 1px dashed var(--border-color, #e2e8f0); margin: 1.5rem 0;">
          <div style="font-size: 3rem; margin-bottom: 0.75rem;">👤</div>
          <h4 style="font-weight: 700; color: var(--text-main, #1e293b); margin-bottom: 0.5rem;">يرجى اختيار المقرئ أولاً</h4>
          <p style="color: var(--text-muted, #64748b); font-size: 0.95rem;">اختر المقرئ من شريط الأدوات العلوي لعرض قائمة طلابه وملفاتهم الأكاديمية.</p>
        </div>`;
    }
    return;
  }

  const sheikhObj = (appState.sheikhs || []).find(s => s.id === numericSheikhId);
  const isFemSheikh = sheikhObj ? (sheikhObj.gender === 'أنثى' || sheikhObj.gender === 'شيخة') : false;
  const filteredStudents = allStudents.filter(s => s.assigned_sheikh_id === numericSheikhId);

  if (filteredStudents.length === 0) {
    const emptyMsg = isFemSheikh
      ? '-- لا توجد طالبات مسجلات مع هذه الشيخة بعد --'
      : '-- لا يوجد طلاب مسجلون مع هذا الشيخ بعد --';
    profSelect.innerHTML = `<option value="">${emptyMsg}</option>`;
    profSelect.value = '';
    profSelect.disabled = true;
    appState.currentProfileStudentId = null;
    const contentArea = document.getElementById('profileContentArea');
    if (contentArea) {
      const sheikhName = sheikhObj ? sheikhObj.name : 'المقرئ المختار';
      const termTitle = isFemSheikh ? 'الشيخة الفاضلة' : 'الشيخ الفاضل';
      const termStudents = isFemSheikh ? 'طالبات مسجلات' : 'طلاب مسجلون';
      contentArea.innerHTML = `
        <div class="empty-state-card" style="text-align: center; padding: 3rem 1.5rem; background: #fff; border-radius: 12px; border: 1px dashed var(--border-color, #e2e8f0); margin: 1.5rem 0;">
          <div style="font-size: 3rem; margin-bottom: 0.75rem;">📚</div>
          <h4 style="font-weight: 700; color: var(--text-main, #1e293b); margin-bottom: 0.5rem;">لا يوجد ${termStudents} مع ${termTitle} (${sheikhName})</h4>
          <p style="color: var(--text-muted, #64748b); font-size: 0.95rem;">يمكنك تسجيل أو إسناد طلاب جدد لهذا المقرئ من قسم «دليل وسجل بيانات الطلاب».</p>
        </div>`;
    }
    return;
  }

  // يوجد طلاب لهذا الشيخ -> فتح القائمة وعرض طلابه فقط
  profSelect.disabled = false;
  const defaultPrompt = isFemSheikh ? '-- اختر الطالبة لعرض ملفها --' : '-- اختر الطالب لعرض ملفه --';

  const males = filteredStudents.filter(s => !GenderGrammar.isFemaleStudent(s));
  const females = filteredStudents.filter(s => GenderGrammar.isFemaleStudent(s));

  const buildOptions = (studentList) => {
    return studentList.map(s => {
      const nickStr = s.nickname ? ` (${s.nickname})` : '';
      const natStr = s.nationality ? ` - ${s.nationality}` : '';
      const attendBadge = ` — [${s.present_count || 0} حضور / ${s.total_sessions || 0} جلسة]`;
      const excuseTag = s.active_excuse ? (s.active_excuse.is_permanent ? ' [🛡️ عذر دائم]' : ' [⏳ عذر مؤقت]') : '';
      return `<option value="${s.id}">${s.name}${nickStr}${excuseTag}${attendBadge}${natStr}</option>`;
    }).join('');
  };

  let optionsHtml = `<option value="">${defaultPrompt}</option>`;
  if (males.length > 0) {
    optionsHtml += `<optgroup label="👨 الطلاب (${males.length})">${buildOptions(males)}</optgroup>`;
  }
  if (females.length > 0) {
    optionsHtml += `<optgroup label="👩 الطالبات (${females.length})">${buildOptions(females)}</optgroup>`;
  }

  profSelect.innerHTML = optionsHtml;

  // فحص الطالب الحالي أو التحديد التلقائي إذا كان هناك طالب واحد فقط
  const targetId = preserveStudentId || appState.currentProfileStudentId;
  const targetNumId = targetId ? parseInt(targetId) : null;

  if (targetNumId && filteredStudents.some(s => s.id === targetNumId)) {
    profSelect.value = String(targetNumId);
    if (typeof loadStudentProfile === 'function') loadStudentProfile(targetNumId);
  } else if (filteredStudents.length === 1) {
    // الشيخ له طالب واحد فقط -> تحديد تلقائي فوري دون نقرات زائدة!
    const singleStudent = filteredStudents[0];
    profSelect.value = String(singleStudent.id);
    if (typeof loadStudentProfile === 'function') loadStudentProfile(singleStudent.id);
  } else {
    profSelect.value = '';
    appState.currentProfileStudentId = null;
    const contentArea = document.getElementById('profileContentArea');
    if (contentArea) {
      const promptLabel = isFemSheikh ? 'طالبة' : 'طالباً';
      contentArea.innerHTML = `
        <div class="empty-state-card" style="text-align: center; padding: 3rem 1.5rem; background: #fff; border-radius: 12px; border: 1px dashed var(--border-color, #e2e8f0); margin: 1.5rem 0;">
          <div style="font-size: 3rem; margin-bottom: 0.75rem;">👤</div>
          <h4 style="font-weight: 700; color: var(--text-main, #1e293b); margin-bottom: 0.5rem;">اختر ${promptLabel} لعرض الملف الشامل</h4>
          <p style="color: var(--text-muted, #64748b); font-size: 0.95rem;">اختر اسماً من القائمة المنسدلة أعلاه لعرض سجل الإتقان وجلسات التلاوة والإجازات.</p>
        </div>`;
    }
  }
}

window.syncDossierStudentsWithActiveSheikh = syncDossierStudentsWithActiveSheikh;


// =========================================================
// المحرك المركزي الموحد لمزامنة المقرئ النشط (Single Source of Truth)
// =========================================================
async function syncGlobalActiveSheikh(sheikhId, preserveStudentId = null) {
  const numericSheikhId = sheikhId ? (parseInt(sheikhId) || null) : null;
  const strVal = numericSheikhId ? String(numericSheikhId) : '';

  // 1. تحديث الحالة المركزية والتخزين المحلي
  appState.activeSheikhId = numericSheikhId;
  if (numericSheikhId) {
    localStorage.setItem('preferredSheikhId', strVal);
    sessionStorage.setItem('activeSheikhId', strVal);
  } else {
    localStorage.removeItem('preferredSheikhId');
    sessionStorage.removeItem('activeSheikhId');
    appState.activeSessionStudentId = null;
    appState.currentProfileStudentId = null;
  }

  // 2. مزامنة قوائم المقرئ في شاشة الإقراء ورأس الصفحة
  const sessSheikh = document.getElementById('sessSheikhSelect');
  const headerSheikh = document.getElementById('headerSheikhSelect');
  if (sessSheikh && sessSheikh.value !== strVal) sessSheikh.value = strVal;
  if (headerSheikh && headerSheikh.value !== strVal) headerSheikh.value = strVal;
  if (typeof updateSessSheikhUI === 'function') updateSessSheikhUI(numericSheikhId);
  if (typeof updateTajweedNotesSheikhLabel === 'function') updateTajweedNotesSheikhLabel(strVal);

  // 3. مزامنة فلتر المشايخ في شاشة إدارة الطلاب وتصفية الجدول تلقائياً
  const filterSheikhSel = document.getElementById('filterStudentSheikhSelect');
  if (filterSheikhSel) {
    filterSheikhSel.value = strVal;
    if (typeof onFilterStudentSheikhChanged === 'function') {
      onFilterStudentSheikhChanged();
    } else if (typeof filterStudents === 'function') {
      filterStudents();
    }
  }

  // 4. مزامنة نافذة التقويم والعطلات القرآنية وإجازات المشايخ
  if (typeof scheduleState !== 'undefined') {
    scheduleState.currentScope = numericSheikhId ? strVal : 'global';
    const schedSelect = document.getElementById('scheduleSheikhSelect');
    if (schedSelect) schedSelect.value = scheduleState.currentScope;
    const grantSelect = document.getElementById('holidayGrantSheikhSelect');
    if (grantSelect) grantSelect.value = scheduleState.currentScope;
    if (typeof applyScheduleScopeData === 'function') {
      applyScheduleScopeData(scheduleState.currentScope);
    }
    if (typeof renderScheduleScopeCard === 'function') renderScheduleScopeCard();
  }

  // 5. مزامنة شاشة ونافذة المواعيد
  const apptFilter = document.getElementById('appointmentSheikhFilter');
  if (apptFilter) {
    apptFilter.value = strVal;
    if (typeof filterAppointmentsBySheikh === 'function') filterAppointmentsBySheikh();
  }
  const apptModalSheikh = document.getElementById('appointmentModalSheikhId');
  if (apptModalSheikh) apptModalSheikh.value = strVal;

  // 6. مزامنة نافذة أعذار المشايخ
  const apologySheikh = document.getElementById('sheikhApologySheikhSelect');
  if (apologySheikh) apologySheikh.value = strVal;
  if (typeof sheikhApologyState !== 'undefined') {
    sheikhApologyState.selectedSheikhId = numericSheikhId;
  }

  // 7. مزامنة نوافذ الختمات والإجازات
  const khatmSheikh = document.getElementById('khatmSheikhSelect');
  if (khatmSheikh) khatmSheikh.value = strVal;
  const khatmNoIjSheikh = document.getElementById('khatmNoIjSheikhSelect');
  if (khatmNoIjSheikh) khatmNoIjSheikh.value = strVal;
  const modalIjSheikh = document.getElementById('modalIjazahSheikhId');
  if (modalIjSheikh) modalIjSheikh.value = strVal;

  // 8. تحديث شريط الحلقات المباشر في شاشة الإقراء
  window.currentSessionCircleId = null;
  if (typeof renderSessionCircleContextBar === 'function') {
    renderSessionCircleContextBar(numericSheikhId);
  }

  // 9. تحميل الطلاب وتحديث القوائم
  if (typeof loadStudents === 'function') {
    await loadStudents(numericSheikhId);
  }

  // 10. مزامنة قائمة الطلاب في شاشة الإقراء مع القفل التام إن لم يكن هناك مقرئ
  if (typeof syncSessionStudentsWithActiveSheikh === 'function') {
    syncSessionStudentsWithActiveSheikh(numericSheikhId, preserveStudentId);
  }
  if (typeof syncDossierStudentsWithActiveSheikh === 'function') {
    syncDossierStudentsWithActiveSheikh(numericSheikhId);
  }

  // 11. تحديث قائمة الجلسات الأخيرة وتقارير الحضور
  if (typeof updateRecentSessionsFilterCounts === 'function') updateRecentSessionsFilterCounts();
  if (typeof renderRecentSessionsList === 'function') renderRecentSessionsList();
  if (typeof loadRecentSessions === 'function') loadRecentSessions(numericSheikhId);
  if (typeof loadAttendanceReport === 'function') loadAttendanceReport(50);

  // 12. تحديث المستطيلات الخمسة في شريط الإحصائيات السريعة حسب المقرئ المفعّل
  if (typeof loadGlobalStats === 'function') {
    await loadGlobalStats(numericSheikhId);
  }
}

window.syncGlobalActiveSheikh = syncGlobalActiveSheikh;

async function onSessSheikhChanged() {
  const sessSelect = document.getElementById('sessSheikhSelect');
  if (!sessSelect) return;
  const val = sessSelect.value;
  await syncGlobalActiveSheikh(val);
}

function populateSheikhSelectors(preserveSheikhId) {
  const targetSheikhId = preserveSheikhId || appState.activeSheikhId;
  const headerSheikhSelect = document.getElementById('headerSheikhSelect');

  const sessSheikhSelect = document.getElementById('sessSheikhSelect');

  const editSheikhSelect = document.getElementById('editSessionSheikhId');

  const modalIjazahSheikhSelect = document.getElementById('modalIjazahSheikhId');

  const buildSheikhOptions = (placeholder) => {

    let html = `<option value="">${placeholder}</option>`;

    appState.sheikhs.forEach(s => {

      const displayLabel = formatSheikhDisplayName(s);

      const activeStr = s.is_active ? '' : ' (غير نشط)';

      html += `<option value="${s.id}">${displayLabel}${activeStr}</option>`;

    });

    return html;

  };

  // عند تشغيل البرنامج تكون الحقول كلها مصفرة بما فيها حقل الشيخ
  if (headerSheikhSelect) {
    headerSheikhSelect.innerHTML = buildSheikhOptions('-- اختر الشيخ المقرئ --');
    headerSheikhSelect.value = '';
  }

  if (sessSheikhSelect) {
    sessSheikhSelect.innerHTML = buildSheikhOptions('اختر الشيخ المقرئ');
    sessSheikhSelect.value = '';
    appState.activeSheikhId = null;
    if (typeof updateSessSheikhUI === 'function') updateSessSheikhUI(null);
  }

  if (editSheikhSelect) {
    editSheikhSelect.innerHTML = buildSheikhOptions('-- اختر الشيخ المقرئ --');
    editSheikhSelect.value = '';
  }

  if (modalIjazahSheikhSelect) {

    const currentVal = modalIjazahSheikhSelect.value || targetSheikhId;

    let html = '<option value="">-- اختر الشيخ المقرئ المجيز بالسند المتصل --</option>';

    appState.sheikhs.forEach(s => {

      const displayLabel = formatSheikhDisplayName(s);

      const sanadBadge = s.qiraat_sanad ? ' [له إسناد متصل]' : '';

      html += `<option value="${s.id}">${displayLabel}${sanadBadge}</option>`;

    });

    modalIjazahSheikhSelect.innerHTML = html;

    if (currentVal && appState.sheikhs.some(s => s.id == currentVal)) {

      modalIjazahSheikhSelect.value = currentVal;

    }

  }

  const khatmSheikhSelect = document.getElementById('khatmSheikhSelect');

  if (khatmSheikhSelect) {

    const currentVal = khatmSheikhSelect.value || targetSheikhId;

    let html = '<option value="">-- اختر الشيخ المقرئ المجيز بالسند المتصل --</option>';

    appState.sheikhs.forEach(s => {

      const displayLabel = formatSheikhDisplayName(s);

      const sanadBadge = s.qiraat_sanad ? ' [له إسناد متصل]' : '';

      html += `<option value="${s.id}">${displayLabel}${sanadBadge}</option>`;

    });

    khatmSheikhSelect.innerHTML = html;

    if (currentVal && appState.sheikhs.some(s => s.id == currentVal)) {

      khatmSheikhSelect.value = currentVal;

    }

  }

  const apptSheikhFilter = document.getElementById('appointmentSheikhFilter');

  if (apptSheikhFilter) {

    const curVal = apptSheikhFilter.value;

    apptSheikhFilter.innerHTML = buildSheikhOptions('-- تصفية بحسب الشيخ المقرئ --');

    if (curVal) apptSheikhFilter.value = curVal;

  }

  const apptModalSheikhSelect = document.getElementById('appointmentModalSheikhId');

  if (apptModalSheikhSelect) {

    const curVal = apptModalSheikhSelect.value || targetSheikhId;

    apptModalSheikhSelect.innerHTML = buildSheikhOptions('-- اختر الشيخ المقرئ --');

    if (curVal && appState.sheikhs.some(s => s.id == curVal)) {

      apptModalSheikhSelect.value = curVal;

    }

  }

  
  const filterStudentSheikhSelect = document.getElementById('filterStudentSheikhSelect');
  if (filterStudentSheikhSelect) {
    if (targetSheikhId) {
      const curSh = (appState.sheikhs || []).find(s => s.id === targetSheikhId);
      const prefix = curSh && curSh.title_kunya ? `${curSh.title_kunya} ` : '';
      const shName = curSh ? `${prefix}${curSh.name}` : 'المقرئ المعتمد';
      filterStudentSheikhSelect.innerHTML = `
        <option value="${targetSheikhId}">👤 المقرئ: ${shName}</option>
        <option value="">🌐 جميع طلاب المقرأة</option>
      `;
      filterStudentSheikhSelect.value = String(targetSheikhId);
    } else {
      filterStudentSheikhSelect.innerHTML = `<option value="">جميع طلاب المقرأة</option>`;
      filterStudentSheikhSelect.value = '';
    }
  }
  const modalStudentSheikhSelect = document.getElementById('modalStudentSheikhId');

  if (modalStudentSheikhSelect) {

    const curVal = modalStudentSheikhSelect.value;

    modalStudentSheikhSelect.innerHTML = buildSheikhOptions('-- اختر الشيخ المقرئ المشرف --');

    if (curVal && appState.sheikhs.some(s => s.id == curVal)) {

      modalStudentSheikhSelect.value = curVal;

    }

  }

}

window.onHeaderSheikhChanged = onHeaderSheikhChanged;

window.onSessSheikhChanged = onSessSheikhChanged;

window.formatSheikhDisplayName = formatSheikhDisplayName;

function renderSheikhsTable(sheikhs) {

  const tbody = document.getElementById('sheikhsTableBody');

  if (!tbody) return;

  // تحديث بطاقات الأداء KPIs وشريط الترويسة

  const sheikhList = (appState.sheikhs && appState.sheikhs.length > 0) ? appState.sheikhs : (sheikhs || []);

  const totalCount = sheikhList.length;

  const activeCount = sheikhList.filter(s => s.is_active == 1).length;

  const totalSessions = sheikhList.reduce((sum, s) => sum + (s.sessions_count || 0), 0);

  const totalIjazahs = sheikhList.reduce((sum, s) => sum + (s.ijazahs_count || 0), 0);

  const kpiTotal = document.getElementById('sheikhKpiTotal');

  const kpiActive = document.getElementById('sheikhKpiActive');

  const kpiSessions = document.getElementById('sheikhKpiSessions');

  const kpiIjazahs = document.getElementById('sheikhKpiIjazahs');

  if (kpiTotal) kpiTotal.textContent = totalCount;

  if (kpiActive) kpiActive.textContent = activeCount;

  if (kpiSessions) kpiSessions.textContent = totalSessions;

  if (kpiIjazahs) kpiIjazahs.textContent = totalIjazahs;

  const kpiTotal4 = document.getElementById('sheikhKpiTotal4');

  const kpiActive4 = document.getElementById('sheikhKpiActive4');

  const kpiSessions4 = document.getElementById('sheikhKpiSessions4');

  const kpiIjazahs4 = document.getElementById('sheikhKpiIjazahs4');

  if (kpiTotal4) kpiTotal4.textContent = totalCount;

  if (kpiActive4) kpiActive4.textContent = activeCount;

  if (kpiSessions4) kpiSessions4.textContent = totalSessions;

  if (kpiIjazahs4) kpiIjazahs4.textContent = totalIjazahs;

  const statSheikhs = document.getElementById('statTotalSheikhs');

  if (statSheikhs) statSheikhs.textContent = totalCount;

  const badgeSheikhs = document.getElementById('badgeSheikhsTabCount');

  if (badgeSheikhs) badgeSheikhs.textContent = totalCount;

  if (sheikhs.length === 0) {

    tbody.innerHTML = '<tr><td colspan="10" class="text-center" style="padding: 2rem; color: #64748b;">لا يوجد مشايخ أو مقرئون مسجلون حالياً. اضغط "إضافة شيخ مقرئ جديد" للبدء.</td></tr>';

    return;

  }

  const currentPreferredId = localStorage.getItem('preferredSheikhId');

  tbody.innerHTML = sheikhs.map((s, idx) => {
    const isApproved = (currentPreferredId && parseInt(currentPreferredId) === s.id) || (!currentPreferredId && idx === 0 && s.is_active == 1);

    return `
    <tr class="${isApproved ? 'sheikh-row-approved' : ''}">
      <td>${idx + 1}</td>
      <td><span class="badge badge-neutral" style="font-weight: 700; color: var(--primary-base);">${s.title || '-'}</span></td>
      <td>
        <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap;">
          <span class="badge ${s.gender === 'أنثى' ? 'badge-female' : 'badge-neutral'}" style="font-size: 0.75rem;">${s.gender === 'أنثى' ? '🧕 شيخة مقرئة' : '👳‍♂️ شيخ مقرئ'}</span>
          <div style="font-weight: 700; font-size: 0.95rem; color: var(--text-primary);">${s.name}</div>
          ${isApproved ? '<span class="badge-approved-sheikh">⭐ المقرئ المعتمد للحلقات</span>' : ''}
        </div>
        ${s.notes ? `<div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 0.2rem;">${s.notes}</div>` : ''}
      </td>
      <td style="max-width: 280px;">
        <div style="font-size: 0.83rem; color: var(--text-secondary); line-height: 1.5; margin-bottom: 0.35rem;">${s.qiraat_sanad || '<span style="color:var(--text-muted);">-</span>'}</div>
        <button type="button" class="btn btn-outline btn-xs" onclick="viewSheikhSanadChain(${s.id})" style="border-color: var(--gold-accent); color: var(--gold-accent); display: inline-flex; align-items: center; gap: 0.3rem;">
          <span>📜</span>
          <span>عرض وثيقة السند المتصل</span>
        </button>
      </td>
      <td dir="ltr" style="text-align: right; font-size: 0.85rem; color: var(--text-secondary);">${s.phone || '-'}</td>
      <td><span class="badge badge-neutral">${s.country || '-'}</span></td>
      <td><span class="badge badge-present">${s.sessions_count || 0} جلسة</span></td>
      <td><span class="badge badge-grade">${s.ijazahs_count || 0} إجازة</span></td>
      <td>
        ${s.is_active 
          ? '<span class="badge badge-present">نشط</span>' 
          : '<span class="badge badge-absent">غير نشط</span>'}
      </td>
      <td style="text-align: center;">
        <div style="display: flex; gap: 0.35rem; justify-content: center; flex-wrap: wrap;">
          ${!isApproved ? `<button type="button" class="btn btn-outline btn-sm" onclick="setActiveApprovedSheikh(${s.id})" title="اعتماد هذا الشيخ كمقرئ رئيسي للحلقات وجلسات التسميع">⭐ اعتماد</button>` : ''}
          <button type="button" class="btn btn-outline btn-sm" onclick="openSheikhModal(${s.id})" title="تعديل بيانات الشيخ">✏️ تعديل</button>
          <button type="button" class="btn btn-danger btn-sm" onclick="deleteSheikhDirect(${s.id}, '${(s.name || '').replace(/'/g, "\\'")}')" title="حذف الشيخ">🗑️</button>
        </div>
      </td>
    </tr>
  `}).join('');

}

function openSheikhModal(sheikhId = null) {

  const form = document.getElementById('sheikhModalForm');

  if (form) form.reset();

  const titleEl = document.getElementById('sheikhModalTitle');

  const btnSave = document.getElementById('btnSaveSheikh');

  const idInput = document.getElementById('sheikhId');

  const shortcutBox = document.getElementById('sheikhModalAsanidShortcut');

  const asanidBadge = document.getElementById('sheikhModalAsanidCountBadge');

  if (idInput) idInput.value = sheikhId || '';

  if (sheikhId) {

    if (titleEl) titleEl.innerHTML = '<span>✏️</span> تعديل بيانات الشيخ المقرئ';

    if (btnSave) btnSave.textContent = '💾 حفظ التعديلات';

    if (shortcutBox) shortcutBox.style.display = 'block';

    fetch(`/api/sheikhs/${sheikhId}`)

      .then(res => res.json())

      .then(s => {

        const nameEl = document.getElementById('sheikhName');

        const titleInput = document.getElementById('sheikhTitle');

        const sanadEl = document.getElementById('sheikhSanad');

        const phoneEl = document.getElementById('sheikhPhone');

        const emailEl = document.getElementById('sheikhEmail');

        const countryEl = document.getElementById('sheikhCountry');

        const notesEl = document.getElementById('sheikhNotes');

        const activeEl = document.getElementById('sheikhIsActive');

        if (nameEl) nameEl.value = s.name || '';

        if (titleInput) titleInput.value = s.title || '';

        const genderEl = document.getElementById('sheikhGender');

        if (genderEl) genderEl.value = GenderGrammar.isFemaleSheikh(s) ? 'شيخة' : 'شيخ';

        if (typeof onSheikhModalGenderChange === 'function') onSheikhModalGenderChange();

        if (sanadEl) sanadEl.value = s.qiraat_sanad || '';

        if (phoneEl) phoneEl.value = s.phone || '';

        if (emailEl) emailEl.value = s.email || '';

        if (countryEl) countryEl.value = s.country || '';

        if (notesEl) notesEl.value = s.notes || '';

        if (activeEl) activeEl.value = (s.is_active !== undefined && s.is_active !== null) ? s.is_active : 1;

        if (asanidBadge) asanidBadge.textContent = s.asanid_count !== undefined ? s.asanid_count : '0';

      })

      .catch(err => {

        console.error('خطأ في جلب بيانات الشيخ:', err);

        showToast('تعذر تحميل بيانات الشيخ', 'error');

      });

  } else {

    if (titleEl) titleEl.innerHTML = '<span>🎙️</span> إضافة شيخ مقرئ جديد';

    const genderElNew = document.getElementById('sheikhGender');

    if (genderElNew) genderElNew.value = 'شيخ';

    if (typeof onSheikhModalGenderChange === 'function') onSheikhModalGenderChange();

    if (btnSave) btnSave.textContent = '💾 حفظ بيانات الشيخ المقرئ';

    if (shortcutBox) shortcutBox.style.display = 'none';

    const activeEl = document.getElementById('sheikhIsActive');

    if (activeEl) activeEl.value = '1';

  }

  const modal = document.getElementById('sheikhModal');

  if (modal) {

    modal.classList.add('active');

    setTimeout(() => {

      document.getElementById('sheikhName')?.focus();

    }, 60);

  }

}

function openAsanidFromCurrentSheikhModal() {

  const sheikhId = document.getElementById('sheikhId')?.value;

  closeSheikhModal();

  if (sheikhId) {

    openSheikhAsanidModal(parseInt(sheikhId));

  } else {

    openSheikhAsanidModal();

  }

}

function closeSheikhModal() {

  const modal = document.getElementById('sheikhModal');

  if (modal) modal.classList.remove('active');

}

function initSheikhModalEvents() {

  const modalEl = document.getElementById('sheikhModal');

  if (modalEl) {

    modalEl.addEventListener('click', (e) => {

      if (e.target === modalEl) closeSheikhModal();

    });

  }

  const btnOpen = document.getElementById('btnOpenSheikhModal');

  if (btnOpen) {

    btnOpen.addEventListener('click', (e) => {

      e.preventDefault();

      openSheikhModal();

    });

  }

}

async function saveSheikh(event) {

  if (event) event.preventDefault();

  const sheikhId = document.getElementById('sheikhId')?.value;

  const name = document.getElementById('sheikhName')?.value.trim();

  if (!name) {

    showToast('يرجى كتابة الاسم الكامل للشيخ المقرئ', 'error');

    document.getElementById('sheikhName')?.focus();

    return;

  }

  const payload = {

    name: name,

    gender: document.getElementById('sheikhGender')?.value || 'شيخ',

    title: document.getElementById('sheikhTitle')?.value.trim() || null,

    qiraat_sanad: document.getElementById('sheikhSanad')?.value.trim() || null,

    phone: document.getElementById('sheikhPhone')?.value.trim() || null,

    email: document.getElementById('sheikhEmail')?.value.trim() || null,

    country: document.getElementById('sheikhCountry')?.value.trim() || null,

    notes: document.getElementById('sheikhNotes')?.value.trim() || null,

    is_active: parseInt(document.getElementById('sheikhIsActive')?.value) || 1

  };

  try {

    const url = sheikhId ? `/api/sheikhs/${sheikhId}` : '/api/sheikhs';

    const method = sheikhId ? 'PUT' : 'POST';

    const res = await fetch(url, {

      method: method,

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify(payload)

    });

    if (res.ok) {

      showToast(sheikhId ? 'تم تحديث بيانات الشيخ المقرئ بنجاح' : 'تمت إضافة الشيخ المقرئ بنجاح', 'success');

      closeSheikhModal();

      await loadSheikhs();

      await loadGlobalStats();

    } else {

      const err = await res.json();

      showToast(err.detail || 'حدث خطأ أثناء حفظ بيانات الشيخ', 'error');

    }

  } catch (err) {

    console.error('خطأ في حفظ بيانات الشيخ:', err);

    showToast('خطأ في الاتصال بالخادم', 'error');

  }

}

async function deleteSheikhDirect(sheikhId, name) {

  if (!confirm(`هل أنت متأكد من حذف الشيخ المقرئ "${name}"؟\n\nلن يتم حذف جلسات التسميع أو الإجازات المسجلة سابقاً، بل ستبقى محفوظة في السجلات.`)) {

    return;

  }

  try {

    const res = await fetch(`/api/sheikhs/${sheikhId}`, { method: 'DELETE' });

    if (res.ok) {

      showToast(`تم حذف الشيخ المقرئ "${name}" بنجاح`, 'success');

      await loadSheikhs();

      await loadGlobalStats();

    } else {

      const err = await res.json();

      showToast(err.detail || 'تعذر حذف الشيخ', 'error');

    }

  } catch (err) {

    console.error('خطأ في حذف الشيخ:', err);

    showToast('خطأ في الاتصال بالخادم', 'error');

  }

}

function onIjazahSheikhChanged() {

  const sheikhId = document.getElementById('modalIjazahSheikhId')?.value;

  if (!sheikhId) return;

  const sheikh = appState.sheikhs.find(s => s.id == sheikhId);

  if (!sheikh) return;

  const rawiInput = document.getElementById('modalIjazahRawi');

  if (rawiInput) {

    const sheikhTitleName = `${sheikh.title ? sheikh.title + ' ' : ''}${sheikh.name}`;

    if (!rawiInput.value || rawiInput.dataset.autoFilled === 'true' || rawiInput.value.includes('إسناد') || rawiInput.value.includes('الشيخ')) {

      rawiInput.value = sheikh.qiraat_sanad ? `بإسناد ${sheikhTitleName}: ${sheikh.qiraat_sanad}` : `بإسناد فضيلة الشيخ ${sheikh.name} المتصل إلى رسول الله ﷺ`;

      rawiInput.dataset.autoFilled = 'true';

    }

  }

}

// تصدير الدوال إلى النطاق العام للنافذة window لضمان عمل كافة أزرار onclick

window.openSheikhModal = openSheikhModal;

window.closeSheikhModal = closeSheikhModal;

window.initSheikhModalEvents = initSheikhModalEvents;

window.saveSheikh = saveSheikh;

window.deleteSheikhDirect = deleteSheikhDirect;

window.onSheikhSearchInput = onSheikhSearchInput;

window.loadSheikhs = loadSheikhs;

// دوال حماية التسميع وقائمة الانتظار

window.hasUnsavedSessionChanges = hasUnsavedSessionChanges;

window.getCurrentSessionFormState = getCurrentSessionFormState;

window.clearSessionFormDraft = clearSessionFormDraft;

window.formatTimeAgo = formatTimeAgo;

window.renderWaitingQueue = renderWaitingQueue;

window.putCurrentStudentOnHold = putCurrentStudentOnHold;

window.resumeWaitingStudent = resumeWaitingStudent;

window.removeFromWaitingQueue = removeFromWaitingQueue;

window.openUnsavedWarningModal = openUnsavedWarningModal;

window.closeUnsavedWarningModal = closeUnsavedWarningModal;

window.confirmPutOnHold = confirmPutOnHold;

window.confirmSaveCurrentSession = confirmSaveCurrentSession;

window.confirmDiscardSession = confirmDiscardSession;

window.resolvePendingAction = resolvePendingAction;

// دوال تأكيد تغيير طريقة القراءة أثناء الجلسة

window.openReadingModeConfirmModal = openReadingModeConfirmModal;

window.closeReadingModeConfirmModal = closeReadingModeConfirmModal;

window.confirmReadingModeChange = confirmReadingModeChange;

window.cancelReadingModeChange = cancelReadingModeChange;

window.onSessionReadingModeChanged = onSessionReadingModeChanged;

// دوال إدارة القراءات والرواة وجمع القراءات

window.detectStudentRecitationSystem = detectStudentRecitationSystem;

window.RAWI_TO_QARI_MAP = RAWI_TO_QARI_MAP;

window.onQiraatTypeChanged = onQiraatTypeChanged;

window.autoSelectTareeqForQari = autoSelectTareeqForQari;

window.populateTareeqForQari = populateTareeqForQari;

window.onSessionQariChanged = onSessionQariChanged;

window.onSessionRawiChanged = onSessionRawiChanged;

window.onQariCheckboxChanged = onQariCheckboxChanged;

window.selectQiraatPreset = selectQiraatPreset;

window.resetQiraatSelection = resetQiraatSelection;

window.removeQariFromSelection = removeQariFromSelection;

window.populateRuwatForQari = populateRuwatForQari;

window.updateSessionPathBadge = updateSessionPathBadge;

window.initQiraatControls = initQiraatControls;

// دوال تحديد مواضع إعادة العرض والتثبيت وتعليق الشيخ

window.onRevisitSurahChanged = onRevisitSurahChanged;

window.onRevisitAyahInput = onRevisitAyahInput;

window.onRevisitPageInput = onRevisitPageInput;

window.addRevisitPassageToNotes = addRevisitPassageToNotes;

window.clearRevisitNotes = clearRevisitNotes;

window.syncRevisitFromCurrentRecitation = syncRevisitFromCurrentRecitation;

window.onPassageStatusChanged = onPassageStatusChanged;

window.populateEditSessionRuwatAndTareeq = populateEditSessionRuwatAndTareeq;

window.onEditSessionQariChanged = onEditSessionQariChanged;

window.onEditSessionRawiChanged = onEditSessionRawiChanged;

/* =========================================================

   21. شريط اليوم والتاريخ والوقت الحي المتزامن (Live Date & Time Widget)

   ========================================================= */

function updateLiveDateTime() {

  const now = new Date();

  // 1. اسم اليوم بالعربية

  const daysArabic = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  const dayName = daysArabic[now.getDay()];

  // 2. التاريخ الميلادي المنسق وفق نسق النظام القياسي (2026-10-23 م)

  const gregDay = String(now.getDate()).padStart(2, '0');

  const gregMonth = String(now.getMonth() + 1).padStart(2, '0');

  const gregYear = now.getFullYear();

  const gregFormatted = `${gregYear}-${gregMonth}-${gregDay} م`;

  // 3. دمج اليوم والتاريخ الميلادي في مستطيل واحد بدون كلمة يوم وبدون كلمة التاريخ (السبت: 17-10-2026 م)

  const elMerged = document.getElementById('liveDayAndGregorianDate');

  if (elMerged) {

    elMerged.textContent = `${dayName}: ${gregFormatted}`;

  }

  const elDay = document.getElementById('liveDayName');

  if (elDay) elDay.textContent = dayName;

  const elGreg = document.getElementById('liveGregorianDate');

  if (elGreg) elGreg.textContent = gregFormatted;

  // 4. التاريخ الهجري الدقيق بحساب أم القرى بالأرقام متبوعاً بـ هـ واحدة وبدون كلمة التاريخ

  const elHijri = document.getElementById('liveHijriDate');

  if (elHijri) {

    try {

      const hijriFormatter = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', {

        day: 'numeric',

        month: 'long',

        year: 'numeric'

      });

      const rawHijri = hijriFormatter.format(now);

      const cleanHijri = rawHijri.replace(/هـ/g, '').trim();

      elHijri.textContent = `${cleanHijri} هـ`;

    } catch (e) {

      elHijri.textContent = 'التقويم الهجري نشط';

    }

  }

  // 5. التوقيت بالأرقام المنسقة الحية وبدون كلمة التوقيت (HH:MM:SS)

  const elClock = document.getElementById('liveClockTime');

  if (elClock) {

    const hours = String(now.getHours()).padStart(2, '0');

    const minutes = String(now.getMinutes()).padStart(2, '0');

    const seconds = String(now.getSeconds()).padStart(2, '0');

    elClock.textContent = `${hours}:${minutes}:${seconds}`;

  }

}

function initLiveDateTimeTicker() {

  updateLiveDateTime();

  setInterval(updateLiveDateTime, 1000);

}

/* =========================================================

   22. قسم مواعيد القراءة اليوم وجدول الحلقات (Reading Appointments)

   ========================================================= */

// تم تعريف خريطة الرواة للأئمة RAWI_TO_QARI_MAP عالمياً في قسم تكوين القراءات بالأعلى

async function loadAppointments(dateStr = null) {

  const targetDate = dateStr || document.getElementById('appointmentDateFilter')?.value || new Date().toISOString().split('T')[0];

  appState.selectedAppointmentDate = targetDate;

  const filterInput = document.getElementById('appointmentDateFilter');

  if (filterInput && filterInput.value !== targetDate) {

    filterInput.value = targetDate;

  }

  try {

    const res = await fetch(`/api/appointments?date=${encodeURIComponent(targetDate)}`);

    if (res.ok) {

      appState.appointments = await res.json();

    } else {

      appState.appointments = [];

    }

  } catch (e) {

    console.error('Error loading appointments:', e);

    appState.appointments = [];

  }

  renderAppointmentsTable();

}

function renderAppointmentsTable() {

  const tbody = document.getElementById('appointmentsTableBody');

  const countBadge = document.getElementById('todayAppointmentsCountBadge');

  if (!tbody) return;

  const searchVal = (document.getElementById('appointmentSearchInput')?.value || '').trim().toLowerCase();

  const sheikhVal = document.getElementById('appointmentSheikhFilter')?.value || '';

  const rawiVal = document.getElementById('appointmentRawiFilter')?.value || '';

  const statusVal = document.getElementById('appointmentStatusFilter')?.value || 'all';

  const filtered = (appState.appointments || []).filter(item => {

    if (sheikhVal && item.sheikh_id != sheikhVal) return false;

    if (rawiVal && !(item.rawi && item.rawi.toLowerCase().includes(rawiVal.toLowerCase()))) return false;

    if (statusVal && statusVal !== 'all' && item.status !== statusVal) return false;

    if (searchVal) {

      const matchName = (item.student_name || '').toLowerCase().includes(searchVal);

      const matchNum = (item.student_number || '').toLowerCase().includes(searchVal);

      const matchRawi = (item.rawi || '').toLowerCase().includes(searchVal);

      const matchQari = (item.qari || '').toLowerCase().includes(searchVal);

      const matchTareeq = (item.tareeq || '').toLowerCase().includes(searchVal);

      const matchSheikh = (item.sheikh_name || '').toLowerCase().includes(searchVal);

      const matchNotes = (item.notes || '').toLowerCase().includes(searchVal);

      if (!matchName && !matchNum && !matchRawi && !matchQari && !matchTareeq && !matchSheikh && !matchNotes) {

        return false;

      }

    }

    return true;

  });

  if (countBadge) {

    countBadge.textContent = `${filtered.length} مواعيد`;

  }

  const tabBadge = document.getElementById('badgeAppointmentsCount');

  if (tabBadge) tabBadge.textContent = filtered.length;

  if (filtered.length === 0) {

    tbody.innerHTML = `

      <tr>

        <td colspan="7" class="text-center py-4 text-muted">

          <div style="font-size: 1.1rem; margin-bottom: 0.35rem;">📭 لا توجد مواعيد قراءة مسجلة لهذا التاريخ</div>

          <small>يمكنك النقر على زر «إضافة موعد قراءة جديد» أعلاه لجدولة جلسة تلاوة وإقراء.</small>

        </td>

      </tr>

    `;

    return;

  }

  let html = '';

  filtered.forEach(appt => {

    const timeDisplay = appt.end_time 

      ? `⏰ ${appt.start_time} - ${appt.end_time}`

      : `⏰ ${appt.start_time}`;

    const rawiDisplay = appt.rawi 

      ? `<span class="badge-rawi"><span class="rawi-icon">📖</span>${escapeHtml(appt.rawi)}</span>`

      : `<span class="text-muted">--</span>`;

    const sheikhDisplay = appt.sheikh_name 

      ? `🎙️ ${escapeHtml(appt.sheikh_name)}` 

      : `<span class="text-muted">الشيخ المقرئ العام</span>`;

    const pathText = appt.path_display || `${appt.qari ? appt.qari + ' - ' : ''}${appt.tareeq || ''}`;

    const pathDisplay = pathText 

      ? `<span style="font-weight: 600; color: #1e293b;">${escapeHtml(pathText)}</span>`

      : `<span class="text-muted">--</span>`;

    let statusClass = 'status-pill-scheduled';

    let statusLabel = 'قادمة (مجدولة)';

    if (appt.status === 'in_progress') {

      statusClass = 'status-pill-in_progress';

      statusLabel = '⚡ جارية الآن';

    } else if (appt.status === 'completed') {

      statusClass = 'status-pill-completed';

      statusLabel = '✓ مكتملة';

    } else if (appt.status === 'cancelled') {

      statusClass = 'status-pill-cancelled';

      statusLabel = '✕ ملغاة';

    }

    const statusPill = `<span class="status-pill ${statusClass}">${statusLabel}</span>`;

    let actionsHtml = `<div class="appt-actions-cell">`;

    if (appt.status !== 'completed') {

      actionsHtml += `

        <button type="button" class="btn-start-session-direct" onclick="startSessionFromAppointment(${appt.id})" title="بدء جلسة الإقراء وتصحيح التلاوة فوراً">

          🎙️ بدء الجلسة

        </button>

      `;

    } else {

      actionsHtml += `

        <span class="text-success" style="font-size: 0.82rem; font-weight: 700;">تمت التلاوة ✓</span>

      `;

    }

    actionsHtml += `

      <button type="button" class="btn btn-outline btn-edit-appt" onclick="openAppointmentModal(${appt.id})" title="تعديل الموعد">✏️</button>

      <button type="button" class="btn btn-outline btn-del-appt text-danger" onclick="deleteAppointment(${appt.id})" title="حذف الموعد">🗑️</button>

    </div>`;

    html += `

      <tr data-appointment-id="${appt.id}">

        <td><strong>${timeDisplay}</strong></td>

        <td>

          <a href="javascript:void(0)" onclick="viewStudentProfile(${appt.student_id})" style="font-weight: 700; color: #065f46; text-decoration: none;">

            ${escapeHtml(appt.student_name)}

          </a>

          ${appt.student_number ? `<span class="text-muted" style="font-size: 0.78rem;"> [${escapeHtml(appt.student_number)}]</span>` : ''}

        </td>

        <td>${rawiDisplay}</td>

        <td>${sheikhDisplay}</td>

        <td>${pathDisplay}</td>

        <td>${statusPill}</td>

        <td>${actionsHtml}</td>

      </tr>

    `;

  });

  tbody.innerHTML = html;

}

function goToTodayAppointments() {

  const today = new Date().toISOString().split('T')[0];

  const dateInput = document.getElementById('appointmentDateFilter');

  if (dateInput) dateInput.value = today;

  loadAppointments(today);

}

function changeAppointmentDate(deltaDays) {

  const dateInput = document.getElementById('appointmentDateFilter');

  const currentVal = dateInput?.value || new Date().toISOString().split('T')[0];

  const d = new Date(currentVal);

  if (isNaN(d.getTime())) return;

  d.setDate(d.getDate() + deltaDays);

  const nextDate = d.toISOString().split('T')[0];

  if (dateInput) dateInput.value = nextDate;

  loadAppointments(nextDate);

}

function onAppointmentDateFilterChange() {

  const dateInput = document.getElementById('appointmentDateFilter');

  if (dateInput) {

    loadAppointments(dateInput.value);

  }

}

function onAppointmentFilterChange() {

  renderAppointmentsTable();

}

function onAppointmentFilterInput() {

  renderAppointmentsTable();

}

async function startSessionFromAppointment(appointmentId) {

  const appt = (appState.appointments || []).find(a => a.id == appointmentId);

  if (!appt) {

    showToast('الموعد غير موجود', 'error');

    return;

  }

  // 1. التحقق من وجود تغييرات غير محفوظة في الجلسة الحالية

  if (typeof hasUnsavedSessionChanges === 'function' && hasUnsavedSessionChanges()) {

    openUnsavedWarningModal({

      type: 'start_appointment_session',

      appointmentId: appointmentId,

      targetStudentId: appt.student_id

    });

    return;

  }

  // 2. تعيين الموعد النشط

  appState.activeAppointmentId = appt.id;

  // 3. التبديل لشاشة الإقراء وتصحيح التلاوة

  switchScreen('screen-sessions', true);

  // 4. اختيار الطالب في النموذج

  const studentSelect = document.getElementById('sessStudentSelect');

  if (studentSelect) {

    studentSelect.value = appt.student_id;

    appState.activeSessionStudentId = appt.student_id;

    await onSessionStudentChanged(true);

  }

  // 5. ضبط الشيخ المقرئ

  if (appt.sheikh_id) {

    const headerSheikhSelect = document.getElementById('headerSheikhSelect');

    const sessSheikhSelect = document.getElementById('sessSheikhSelect');

    if (headerSheikhSelect) headerSheikhSelect.value = appt.sheikh_id;

    if (sessSheikhSelect) sessSheikhSelect.value = appt.sheikh_id;

    onHeaderSheikhChanged();

  }

  // 6. تحديث حالة الموعد إلى جارية الآن (in_progress)

  if (appt.status === 'scheduled') {

    try {

      await fetch(`/api/appointments/${appt.id}/status`, {

        method: 'PATCH',

        headers: { 'Content-Type': 'application/json' },

        body: JSON.stringify({ status: 'in_progress' })

      });

      appt.status = 'in_progress';

      renderAppointmentsTable();

    } catch (e) {

      console.warn('Could not update appointment status:', e);

    }

  }

  // 7. التمرير السلس إلى نموذج الجلسة

  const formEl = document.getElementById('sessionForm');

  if (formEl) {

    formEl.scrollIntoView({ behavior: 'smooth' });

  }

  showToast(`تم فتح جلسة الطالب: ${appt.student_name} (${appt.rawi || 'حفص'}) — تفضل بتسجيل التلاوة`, 'success');

}

function openAppointmentModal(appointmentId = null) {

  appState.editingAppointmentId = appointmentId;

  const modal = document.getElementById('appointmentModal');

  const modalTitle = document.getElementById('appointmentModalTitle');

  const btnDelete = document.getElementById('btnDeleteAppointment');

  const studentSelect = document.getElementById('appointmentModalStudentId');

  const sheikhSelect = document.getElementById('appointmentModalSheikhId');

  // تعبئة قائمة الطلاب

  if (studentSelect && (!studentSelect.options || studentSelect.options.length <= 1)) {

    if (typeof populateStudentSelectors === 'function') {

      populateStudentSelectors(appState.students);

    }

  }

  // تعبئة قائمة المشايخ

  if (sheikhSelect && (!sheikhSelect.options || sheikhSelect.options.length <= 1)) {

    if (typeof populateSheikhSelectors === 'function') {

      populateSheikhSelectors();

    }

  }

  if (appointmentId) {

    const appt = (appState.appointments || []).find(a => a.id == appointmentId);

    if (!appt) {

      showToast('الموعد غير موجود', 'error');

      return;

    }

    if (modalTitle) modalTitle.innerHTML = '<span>✏️</span> تعديل موعد قراءة وإقراء';

    if (btnDelete) btnDelete.style.display = 'inline-block';

    document.getElementById('appointmentModalId').value = appt.id;

    if (studentSelect) studentSelect.value = appt.student_id;

    if (sheikhSelect) sheikhSelect.value = appt.sheikh_id || '';

    document.getElementById('appointmentModalDate').value = appt.appointment_date;

    document.getElementById('appointmentModalStartTime').value = appt.start_time;

    document.getElementById('appointmentModalEndTime').value = appt.end_time || '';

    document.getElementById('appointmentModalStatus').value = appt.status || 'scheduled';

    document.getElementById('appointmentModalQari').value = appt.qari || '';

    document.getElementById('appointmentModalRawi').value = appt.rawi || 'حفص';

    document.getElementById('appointmentModalTareeq').value = appt.tareeq || '';

    document.getElementById('appointmentModalPathDisplay').value = appt.path_display || '';

    document.getElementById('appointmentModalNotes').value = appt.notes || '';

  } else {

    if (modalTitle) modalTitle.innerHTML = '<span>🗓️</span> إضافة موعد قراءة جديد';

    if (btnDelete) btnDelete.style.display = 'none';

    document.getElementById('appointmentModalId').value = '';

    const curDate = document.getElementById('appointmentDateFilter')?.value || new Date().toISOString().split('T')[0];

    document.getElementById('appointmentModalDate').value = curDate;

    const now = new Date();

    const curHour = String(now.getHours()).padStart(2, '0');

    const curMin = String(now.getMinutes()).padStart(2, '0');

    document.getElementById('appointmentModalStartTime').value = `${curHour}:${curMin}`;

    document.getElementById('appointmentModalEndTime').value = '';

    document.getElementById('appointmentModalStatus').value = 'scheduled';

    document.getElementById('appointmentModalQari').value = 'عاصم الكوفي';

    document.getElementById('appointmentModalRawi').value = 'حفص';

    document.getElementById('appointmentModalTareeq').value = 'الشاطبية';

    document.getElementById('appointmentModalPathDisplay').value = 'رواية حفص عن عاصم من طريق الشاطبية';

    document.getElementById('appointmentModalNotes').value = '';

    const preferredSheikh = localStorage.getItem('preferredSheikhId') || appState.selectedSheikhId;

    if (sheikhSelect && preferredSheikh) {

      sheikhSelect.value = preferredSheikh;

    }

  }

  if (modal) modal.classList.add('active');

}

function closeAppointmentModal() {

  const modal = document.getElementById('appointmentModal');

  if (modal) modal.classList.remove('active');

  appState.editingAppointmentId = null;

}

function onAppointmentModalRawiChanged() {

  const rawiSelect = document.getElementById('appointmentModalRawi');

  if (!rawiSelect) return;

  const rawi = rawiSelect.value;

  if (!rawi) return;

  const info = RAWI_TO_QARI_MAP[rawi];

  const qariSelect = document.getElementById('appointmentModalQari');

  const tareeqInput = document.getElementById('appointmentModalTareeq');

  if (info) {

    if (qariSelect && (!qariSelect.value || qariSelect.dataset.autoFilled === 'true')) {

      qariSelect.value = info.qari;

      qariSelect.dataset.autoFilled = 'true';

    }

    if (tareeqInput && (!tareeqInput.value || tareeqInput.dataset.autoFilled === 'true')) {

      tareeqInput.value = info.tareeq;

      tareeqInput.dataset.autoFilled = 'true';

    }

  }

  updateAppointmentPathDisplay();

}

function onAppointmentModalQariChanged() {

  updateAppointmentPathDisplay();

}

function updateAppointmentPathDisplay() {

  const rawi = document.getElementById('appointmentModalRawi')?.value || '';

  const qari = document.getElementById('appointmentModalQari')?.value || '';

  const tareeq = document.getElementById('appointmentModalTareeq')?.value || '';

  const displayInput = document.getElementById('appointmentModalPathDisplay');

  if (!displayInput) return;

  if (rawi && qari) {

    const tareeqStr = tareeq ? ` من ${tareeq.startsWith('طريق') ? tareeq : 'طريق ' + tareeq}` : '';

    displayInput.value = `رواية ${rawi} عن ${qari}${tareeqStr}`;

  } else if (rawi) {

    const tareeqStr = tareeq ? ` من ${tareeq.startsWith('طريق') ? tareeq : 'طريق ' + tareeq}` : '';

    displayInput.value = `رواية ${rawi}${tareeqStr}`;

  }

}

async function onAppointmentModalStudentChanged() {

  const studentSelect = document.getElementById('appointmentModalStudentId');

  if (!studentSelect) return;

  const studentId = studentSelect.value;

  if (!studentId) return;

  const student = (appState.students || []).find(s => s.id == studentId);

  if (!student) return;

  try {

    const res = await fetch(`/api/students/${studentId}/reading-paths`);

    if (res.ok) {

      const paths = await res.json();

      if (paths && paths.length > 0) {

        const p = paths[0];

        if (p.rawi) {

          const rawiSelect = document.getElementById('appointmentModalRawi');

          if (rawiSelect) {

            rawiSelect.value = p.rawi;

            onAppointmentModalRawiChanged();

          }

        }

        if (p.tareeq) {

          const tInput = document.getElementById('appointmentModalTareeq');

          if (tInput) tInput.value = p.tareeq;

        }

        if (p.path_display) {

          const dInput = document.getElementById('appointmentModalPathDisplay');

          if (dInput) dInput.value = p.path_display;

        }

        return;

      }

    }

  } catch (e) {

    console.warn('Error fetching reading paths:', e);

  }

  if (student.notes) {

    const notes = student.notes.toLowerCase();

    for (const rawiName in RAWI_TO_QARI_MAP) {

      if (notes.includes(rawiName.toLowerCase())) {

        const rawiSelect = document.getElementById('appointmentModalRawi');

        if (rawiSelect) {

          rawiSelect.value = rawiName;

          onAppointmentModalRawiChanged();

        }

        break;

      }

    }

  }

}

async function saveAppointment(event) {

  if (event) event.preventDefault();

  const id = document.getElementById('appointmentModalId')?.value;

  const studentId = document.getElementById('appointmentModalStudentId')?.value;

  const sheikhId = document.getElementById('appointmentModalSheikhId')?.value;

  const apptDate = document.getElementById('appointmentModalDate')?.value;

  const startTime = document.getElementById('appointmentModalStartTime')?.value;

  const endTime = document.getElementById('appointmentModalEndTime')?.value;

  const status = document.getElementById('appointmentModalStatus')?.value || 'scheduled';

  const qari = document.getElementById('appointmentModalQari')?.value || '';

  const rawi = document.getElementById('appointmentModalRawi')?.value || 'حفص';

  const tareeq = document.getElementById('appointmentModalTareeq')?.value || '';

  const pathDisplay = document.getElementById('appointmentModalPathDisplay')?.value || '';

  const notes = document.getElementById('appointmentModalNotes')?.value || '';

  if (!studentId || !apptDate || !startTime) {

    showToast('يرجى ملء الحقول الإلزامية: الطالب، التاريخ، ووقت البداية', 'error');

    return;

  }

  const payload = {

    student_id: parseInt(studentId),

    sheikh_id: sheikhId ? parseInt(sheikhId) : null,

    appointment_date: apptDate,

    start_time: startTime,

    end_time: endTime || null,

    status: status,

    qari: qari || null,

    rawi: rawi,

    tareeq: tareeq || null,

    path_display: pathDisplay || null,

    notes: notes || null

  };

  try {

    const url = id ? `/api/appointments/${id}` : '/api/appointments';

    const method = id ? 'PUT' : 'POST';

    const res = await fetch(url, {

      method: method,

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify(payload)

    });

    if (res.ok) {

      showToast(id ? 'تم تحديث موعد القراءة بنجاح' : 'تمت جدولة موعد القراءة بنجاح', 'success');

      closeAppointmentModal();

      await loadAppointments(apptDate);

    } else {

      const err = await res.json();

      showToast(err.detail || 'حدث خطأ أثناء حفظ الموعد', 'error');

    }

  } catch (e) {

    console.error('Error saving appointment:', e);

    showToast('خطأ في الاتصال بالخادم', 'error');

  }

}

async function deleteAppointment(appointmentId) {

  if (!confirm('هل أنت متأكد من رغبتك في حذف هذا الموعد؟')) {

    return;

  }

  try {

    const res = await fetch(`/api/appointments/${appointmentId}`, { method: 'DELETE' });

    if (res.ok) {

      showToast('تم حذف الموعد بنجاح', 'success');

      const curDate = document.getElementById('appointmentDateFilter')?.value;

      await loadAppointments(curDate);

    } else {

      const err = await res.json();

      showToast(err.detail || 'تعذر حذف الموعد', 'error');

    }

  } catch (e) {

    console.error('Error deleting appointment:', e);

    showToast('خطأ في الاتصال بالخادم', 'error');

  }

}

function deleteAppointmentFromModal() {

  const id = document.getElementById('appointmentModalId')?.value;

  if (id) {

    closeAppointmentModal();

    deleteAppointment(id);

  }

}

async function loadQiraatReference() {

  try {

    const res = await fetch('/api/qiraat/reference');

    if (res.ok) {

      appState.qiraatReference = await res.json();

    }

  } catch (e) {

    console.warn('Could not load qiraat reference:', e);

  }

}

// تصدير دوال المواعيد والشريط الحي إلى window

window.initLiveDateTimeTicker = initLiveDateTimeTicker;

window.updateLiveDateTime = updateLiveDateTime;

window.loadAppointments = loadAppointments;

window.renderAppointmentsTable = renderAppointmentsTable;

window.goToTodayAppointments = goToTodayAppointments;

window.changeAppointmentDate = changeAppointmentDate;

window.onAppointmentDateFilterChange = onAppointmentDateFilterChange;

window.onAppointmentFilterChange = onAppointmentFilterChange;

window.onAppointmentFilterInput = onAppointmentFilterInput;

window.startSessionFromAppointment = startSessionFromAppointment;

window.openAppointmentModal = openAppointmentModal;

window.closeAppointmentModal = closeAppointmentModal;

window.onAppointmentModalRawiChanged = onAppointmentModalRawiChanged;

window.onAppointmentModalQariChanged = onAppointmentModalQariChanged;

window.onAppointmentModalStudentChanged = onAppointmentModalStudentChanged;

window.updateAppointmentPathDisplay = updateAppointmentPathDisplay;

window.saveAppointment = saveAppointment;

window.deleteAppointment = deleteAppointment;

window.deleteAppointmentFromModal = deleteAppointmentFromModal;

window.loadQiraatReference = loadQiraatReference;

/* =========================================================

   19. مجلس ختم القرآن الكريم وإجازة الطالب بالسند المتصل

   (Khatm & Continuous Sanad Ijazah Modal)

   ========================================================= */

function makeModalDraggable(dialogEl, handleEl) {

  let isDragging = false;

  let startX = 0, startY = 0, startLeft = 0, startTop = 0;

  handleEl.style.cursor = 'grab';

  const onPointerDown = (e) => {

    // تجاهل النقر إذا كان على زر أو حقل إدخال

    if (e.target.closest('button, input, select, textarea, a, .btn-close')) return;

    isDragging = true;

    handleEl.style.cursor = 'grabbing';

    const clientX = e.type.startsWith('touch') ? e.touches[0].clientX : e.clientX;

    const clientY = e.type.startsWith('touch') ? e.touches[0].clientY : e.clientY;

    startX = clientX;

    startY = clientY;

    const rect = dialogEl.getBoundingClientRect();

    startLeft = rect.left;

    startTop = rect.top;

    dialogEl.style.transform = 'none';

    dialogEl.style.margin = '0';

    dialogEl.style.left = startLeft + 'px';

    dialogEl.style.top = startTop + 'px';

    document.addEventListener('mousemove', onPointerMove);

    document.addEventListener('mouseup', onPointerUp);

    document.addEventListener('touchmove', onPointerMove, { passive: false });

    document.addEventListener('touchend', onPointerUp);

    if (e.cancelable) e.preventDefault();

  };

  const onPointerMove = (e) => {

    if (!isDragging) return;

    const clientX = e.type.startsWith('touch') ? e.touches[0].clientX : e.clientX;

    const clientY = e.type.startsWith('touch') ? e.touches[0].clientY : e.clientY;

    const dx = clientX - startX;

    const dy = clientY - startY;

    let newLeft = startLeft + dx;

    let newTop = startTop + dy;

    // حصر الحركة داخل حدود الشاشة المرئية

    const maxLeft = Math.max(10, window.innerWidth - dialogEl.offsetWidth - 10);

    const maxTop = Math.max(10, window.innerHeight - dialogEl.offsetHeight - 10);

    newLeft = Math.max(10, Math.min(newLeft, maxLeft));

    newTop = Math.max(10, Math.min(newTop, maxTop));

    dialogEl.style.left = newLeft + 'px';

    dialogEl.style.top = newTop + 'px';

    if (e.cancelable && e.type.startsWith('touch')) e.preventDefault();

  };

  const onPointerUp = () => {

    if (!isDragging) return;

    isDragging = false;

    handleEl.style.cursor = 'grab';

    document.removeEventListener('mousemove', onPointerMove);

    document.removeEventListener('mouseup', onPointerUp);

    document.removeEventListener('touchmove', onPointerMove);

    document.removeEventListener('touchend', onPointerUp);

  };

  handleEl.addEventListener('mousedown', onPointerDown);

  handleEl.addEventListener('touchstart', onPointerDown, { passive: false });

}

/**

 * توليد الصيغة الرسمية لنوع الإجازة والقراءة وصفة الختمة تلقائياً بحسب مسار الطالب واختياره الفعلي في الختمة

 * يدعم: جمع القراءات العشر (صغرى/كبرى)، جمع ما دون العشرة، قراءة إمام كاملة، وروايات منفردة

 * ويربط صفة (عن ظهر قلب) مقابل (نظراً من المصحف) بما قرأ به الطالب فعلياً

 */

function generateAutoIjazahType(student) {

  if (!student) return 'إجازة في تلاوة القرآن الكريم وتجويده - ختماً كاملاً';

  // 1. تحديد صفة القراءة (عن ظهر قلب vs نظراً من المصحف) بحسب اختيار الطالب وختمته

  const mode = (student.reading_mode || (typeof appState !== 'undefined' && appState.confirmedReadingMode) || '').trim();

  const isGhaiban = mode.includes('غيب') || mode.includes('حفظ') || mode.includes('ظهر قلب');

  const modeSuffix = isGhaiban ? 'ختماً كاملاً عن ظهر قلب' : 'ختماً كاملاً نظراً من المصحف الشريف';

  // 2. تحديد وتنسيق مسار القراءة / الرواية / الجمع

  let target = (student.target_qiraat || student.primary_path_display || '').trim();

  // إزالة الأقواس المحيطة إن وجدت

  target = target.replace(/^\((.*?)\)$/, '$1').trim();

  target = target.replace(/•/g, ' ').replace(/من\s+من/g, 'من').replace(/\s+/g, ' ');

  let baseTitle = '';

  if (target.includes('جمع القراءات')) {

    if (target.includes('10') || target.includes('عشر') || target.includes('العشر')) {

      if (target.includes('طيبة') || target.includes('الكبرى')) {

        baseTitle = 'إجازة بالقراءات العشر الكبرى من طريق طيبة النشر';

      } else {

        baseTitle = 'إجازة بالقراءات العشر الصغرى من طريقي الشاطبية والدرة';

      }

    } else {

      // جمع لأقل من العشرة (مثلاً 4 قراء أو قراءتين)

      baseTitle = `إجازة في ${target}`;

    }

  } else if (target.startsWith('قراءة')) {

    baseTitle = `إجازة ب${target}`;

  } else if (target.startsWith('رواية')) {

    baseTitle = `إجازة ب${target}`;

  } else if (target) {

    baseTitle = `إجازة في ${target}`;

  } else {

    baseTitle = 'إجازة في تلاوة القرآن الكريم وتجويده';

  }

  // منع التكرارات اللفظية

  baseTitle = baseTitle.replace(/إجازة\s+بإجازة/g, 'إجازة').trim();

  return `${baseTitle} - ${modeSuffix}`;

}

function onKhatmStudentSelectChanged(studentId) {

  const hiddenStudentId = document.getElementById('khatmStudentId');

  const numDisplay = document.getElementById('khatmStudentNumDisplay');

  const duaaStudentName = document.getElementById('khatmDuaaStudentName');

  if (!studentId) {

    if (hiddenStudentId) hiddenStudentId.value = '';

    if (numDisplay) numDisplay.textContent = '--';

    if (duaaStudentName) duaaStudentName.textContent = '[اسم الطالب]';

    return;

  }

  const sId = parseInt(studentId);

  if (hiddenStudentId) hiddenStudentId.value = sId;

  const student = appState.students.find(s => s.id === sId);

  if (student) {

    const studentNum = student.student_number || `#${student.id}`;

    if (numDisplay) numDisplay.textContent = studentNum;

    if (duaaStudentName) duaaStudentName.textContent = student.name;

    // مزامنة حقل الطالب في شاشة الجلسة الرئيسية إن لم يكن محدداً

    const sessStudentSelect = document.getElementById('sessStudentSelect');

    if (sessStudentSelect && !sessStudentSelect.value) {

      sessStudentSelect.value = sId;

    }

    // التوثيق التلقائي لنوع الإجازة والقراءة وصفة الختمة فور اختيار الطالب

    const typeInput = document.getElementById('khatmIjazahType');

    if (typeInput) {

      typeInput.value = generateAutoIjazahType(student);

    }

  }

}

function openKhatmIjazahModal(e, targetStudentId = null) {

  if (e) {

    if (typeof e.preventDefault === 'function') e.preventDefault();

    if (typeof e.stopPropagation === 'function') e.stopPropagation();

  }

  try {

    // 1. ملء قائمة اختيار الطالب المجاز داخل النافذة

    const modalStudentSelect = document.getElementById('khatmModalStudentSelect');

    if (modalStudentSelect && appState.students) {

      let optionsHtml = '<option value="">-- اختر الطالب المجاز المراد إجازته --</option>';

      const activeSheikhId = appState.activeSheikhId;
      const filteredBySheikh = activeSheikhId 
        ? appState.students.filter(s => s.assigned_sheikh_id === activeSheikhId && !s.is_deleted)
        : [];
      const studentsList = filteredBySheikh.length > 0 ? filteredBySheikh : appState.students.filter(s => !s.is_deleted);

      studentsList.forEach(s => {

        const activeNick = s.nickname ? ` (${s.nickname})` : '';

        optionsHtml += `<option value="${s.id}">${s.name}${activeNick}</option>`;

      });

      modalStudentSelect.innerHTML = optionsHtml;

    }

    // 2. فحص إذا كان هناك طالب محدد مسبقاً في ملف الطالب أو شاشة الجلسات

    const profileStudentSelect = document.getElementById('profileStudentSelect');

    const sessStudentSelect = document.getElementById('sessStudentSelect');

    const preSelectedId = targetStudentId || 

      (profileStudentSelect && profileStudentSelect.value ? parseInt(profileStudentSelect.value) : null) ||

      (sessStudentSelect && sessStudentSelect.value ? parseInt(sessStudentSelect.value) : null) ||

      appState.activeSessionStudentId;

    if (preSelectedId && modalStudentSelect) {

      modalStudentSelect.value = preSelectedId;

    }

    const activeStudentId = (modalStudentSelect && modalStudentSelect.value) ? parseInt(modalStudentSelect.value) : preSelectedId;

    onKhatmStudentSelectChanged(activeStudentId);

    // 3. تحديث قائمة المشايخ واختيار الشيخ المستمع أو المفضل

    if (typeof populateSheikhSelectors === 'function') {

      populateSheikhSelectors();

    }

    const sessSheikhSelect = document.getElementById('sessSheikhSelect');

    const khatmSheikhSelect = document.getElementById('khatmSheikhSelect');

    if (khatmSheikhSelect && appState.sheikhs) {

      const studentObj = appState.students?.find(s => s.id === activeStudentId);

      if (studentObj && studentObj.assigned_sheikh_id) {

        khatmSheikhSelect.value = studentObj.assigned_sheikh_id;

      } else if (sessSheikhSelect && sessSheikhSelect.value) {

        khatmSheikhSelect.value = sessSheikhSelect.value;

      } else {

        const preferredId = localStorage.getItem('preferredSheikhId');

        if (preferredId && appState.sheikhs.some(s => s.id == preferredId)) {

          khatmSheikhSelect.value = preferredId;

        } else if (appState.sheikhs.length > 0) {

          khatmSheikhSelect.value = appState.sheikhs[0].id;

        }

      }

      onKhatmSheikhChanged();

    }

    // ضبط التاريخ الهجري والميلادي اليوم

    const today = new Date().toISOString().split('T')[0];

    const dateInput = document.getElementById('khatmDate');

    if (dateInput) {

      dateInput.value = today;

      const dateDisplay = document.getElementById('khatmDateDisplay');

      if (dateDisplay) dateDisplay.textContent = today;

    }

    // توليد رقم إجازة افتراضي

    const certInput = document.getElementById('khatmCertNumber');

    if (certInput && !certInput.value) {

      const yr = new Date().getFullYear();

      const rand = Math.floor(1000 + Math.random() * 9000);

      certInput.value = `IJZ-${yr}-${rand}`;

    }

    // ضبط نوع الإجازة الافتراضي

    const typeInput = document.getElementById('khatmIjazahType');

    const curStu = (appState.students || []).find(s => s.id === activeStudentId);

    if (typeInput && curStu) {

      typeInput.value = generateAutoIjazahType(curStu);

    } else if (typeInput && !typeInput.value) {

      typeInput.value = generateAutoIjazahType(curStu);

    }

    // ضبط الوصية والشروط الافتراضية

    const conditionsInput = document.getElementById('khatmConditions');

    if (conditionsInput && !conditionsInput.value) {

      conditionsInput.value = 'أوصيه ونفسي بتقوى الله العظيم في السر والعلن، وملازمة كتاب الله تلاوة وتدبراً وعملاً، وألا يقرئ إلا بما صح وتلقاه، وأن يذكرني ووالدي ومشايخي في صالح دعائه، وأجزته أن يروي عني ما صح وتلقاه في السجل المعتمد لطالب العلم.';

    }

    // إعادة وضع النافذة في المنتصف تماماً وتفعيل التحريك بالسحب

    const dialog = document.getElementById('khatmIjazahDialog');

    const handle = document.getElementById('khatmModalDragHandle');

    if (dialog) {

      dialog.style.left = '50%';

      dialog.style.top = '50%';

      dialog.style.transform = 'translate(-50%, -50%)';

      dialog.style.margin = '0';

      if (handle && !dialog.dataset.dragInit) {

        makeModalDraggable(dialog, handle);

        dialog.dataset.dragInit = 'true';

      }

    }

    // فتح النافذة المنبثقة

    const modal = document.getElementById('khatmIjazahModal');

    if (modal) {

      modal.classList.add('active');

      modal.style.display = 'flex';

      modal.style.visibility = 'visible';

      modal.style.opacity = '1';

    }

  } catch (err) {

    console.error('Error opening Khatm modal:', err);

    showToast('حدث خطأ أثناء فتح مجلس الختم: ' + err.message, 'error');

  }

}

function closeKhatmIjazahModal() {

  const modal = document.getElementById('khatmIjazahModal');

  if (modal) {

    modal.classList.remove('active');

    modal.style.display = 'none';

  }

}

async function onKhatmSheikhChanged() {

  const sheikhSelect = document.getElementById('khatmSheikhSelect');

  const sheikhDisplay = document.getElementById('khatmSheikhNameDisplay');

  const sanadInput = document.getElementById('khatmRawiSanad');

  if (!sheikhSelect) return;

  const sheikhId = sheikhSelect.value ? parseInt(sheikhSelect.value) : null;

  if (!sheikhId) {

    if (sheikhDisplay) sheikhDisplay.textContent = 'لم يُحدد بعد';

    return;

  }

  const sheikh = (appState.sheikhs || []).find(s => s.id === sheikhId);

  if (sheikh) {

    const titleName = `${sheikh.title ? sheikh.title + ' ' : ''}${sheikh.name}`;

    if (sheikhDisplay) sheikhDisplay.textContent = titleName;

  }

  // البحث التلقائي عن السند المتصل الشريف الخاص بهذا الشيخ في قاعدة البيانات

  await lookupAndFillMatchingSanad(sheikhId);

}

async function lookupAndFillMatchingSanad(sheikhId) {

  if (!sheikhId) return;

  const sanadInput = document.getElementById('khatmRawiSanad');

  const conditionsInput = document.getElementById('khatmConditions');

  const modalStudentSelect = document.getElementById('khatmModalStudentSelect');

  const sanadSelect = document.getElementById('khatmSanadSelect');

  const descEl = document.getElementById('khatmSanadSelectedDesc');

  const emptyAlert = document.getElementById('khatmSanadEmptyAlert');

  try {

    const res = await fetch(`/api/sheikhs/${sheikhId}/asanid`);

    if (res.ok) {

      const asanid = await res.json();

      appState.currentKhatmAsanid = asanid || [];

      if (sanadSelect) {

        if (asanid && asanid.length > 0) {

          if (emptyAlert) emptyAlert.style.display = 'none';

          sanadSelect.innerHTML = asanid.map((a, idx) => `

            <option value="${a.id}">

              ${a.title ? a.title : (a.qari || 'القارئ') + ' - ' + (a.rawi || 'الرواية')} ${a.tareeq ? '(' + a.tareeq + ')' : ''} ${a.is_default || a.is_primary ? '⭐ (السند الرئيسي)' : ''}

            </option>

          `).join('');

          // نختار السند الرئيسي أو السند الأول

          const primary = asanid.find(a => a.is_primary == 1 || a.is_default == 1) || asanid[0];

          sanadSelect.value = primary.id;

          if (modalStudentSelect) modalStudentSelect.dataset.matchedSanadId = primary.id;

          if (sanadInput && (!sanadInput.value || sanadInput.dataset.autoFilled === 'true')) {

            sanadInput.value = primary.sanad_chain || primary.direct_shuyookh || '';

            sanadInput.dataset.autoFilled = 'true';

          }

          if (conditionsInput && (!conditionsInput.value || conditionsInput.dataset.autoFilled === 'true')) {

            if (primary.wasiyyah) {

              conditionsInput.value = primary.wasiyyah;

              conditionsInput.dataset.autoFilled = 'true';

            }

          }

          if (descEl) {

            descEl.style.display = 'block';

            descEl.innerHTML = `✓ <strong>سند خاص وحصري بالشيخ:</strong> ${primary.title || primary.rawi}${primary.direct_shuyookh ? ' • الشيوخ المباشرون: ' + primary.direct_shuyookh.substring(0, 85) + '...' : ''}`;

          }

          return;

        } else {

          if (emptyAlert) emptyAlert.style.display = 'block';

          sanadSelect.innerHTML = '<option value="">-- لم يتم إدخال أسانيد خاصة بهذا الشيخ بعد (اضغط لإضافة سند له) --</option>';

          if (descEl) descEl.style.display = 'none';

        }

      }

    }

  } catch (err) {

    console.error('Error fetching sheikh asanid:', err);

  }

  // احتياطي في حال عدم وجود سجلات بالسند المخصص

  const sheikh = (appState.sheikhs || []).find(s => s.id === sheikhId);

  if (sheikh && sanadInput && (!sanadInput.value || sanadInput.dataset.autoFilled === 'true')) {

    const titleName = `${sheikh.title ? sheikh.title + ' ' : ''}${sheikh.name}`;

    sanadInput.value = sheikh.qiraat_sanad ?

      `إسناد فضيلة ${titleName}: ${sheikh.qiraat_sanad}` :

      `إسناد المقرئ ${sheikh.name} بسند متصل إلى رسول الله ﷺ`;

    sanadInput.dataset.autoFilled = 'true';

  }

}

function onKhatmSanadSelectChanged(sanadId) {

  if (!appState.currentKhatmAsanid || !sanadId) return;

  const sanad = appState.currentKhatmAsanid.find(a => a.id == sanadId);

  const sanadInput = document.getElementById('khatmRawiSanad');

  const conditionsInput = document.getElementById('khatmConditions');

  const modalStudentSelect = document.getElementById('khatmModalStudentSelect');

  const descEl = document.getElementById('khatmSanadSelectedDesc');

  if (sanad) {

    if (modalStudentSelect) modalStudentSelect.dataset.matchedSanadId = sanad.id;

    if (sanadInput) {

      sanadInput.value = sanad.sanad_chain || sanad.direct_shuyookh || '';

      sanadInput.dataset.autoFilled = 'true';

    }

    if (conditionsInput && sanad.wasiyyah) {

      conditionsInput.value = sanad.wasiyyah;

      conditionsInput.dataset.autoFilled = 'true';

    }

    if (descEl) {

      descEl.style.display = 'block';

      descEl.textContent = `✓ تم اختيار: ${sanad.title || sanad.qari + ' - ' + sanad.rawi}${sanad.direct_shuyookh ? ' • الشيوخ المباشرون: ' + sanad.direct_shuyookh.substring(0, 90) + '...' : ''}`;

    }

    showToast(`تم اختيار السند: ${sanad.title || sanad.rawi}`, 'info');

  }

}

function openSheikhAsanidFromKhatm() {

  const sheikhSelect = document.getElementById('khatmSheikhSelect');

  const sheikhId = sheikhSelect ? sheikhSelect.value : null;

  openSheikhAsanidModal(sheikhId ? parseInt(sheikhId) : null);

}

function onKhatmDateChanged() {

  const dateInput = document.getElementById('khatmDate');

  const dateDisplay = document.getElementById('khatmDateDisplay');

  if (dateInput && dateDisplay) {

    dateDisplay.textContent = dateInput.value || '--';

  }

}

function onKhatmTypeSelectChanged(val) {

  const typeInput = document.getElementById('khatmIjazahType');

  if (typeInput && val) {

    typeInput.value = val;

    showToast('تم اختيار صيغة نوع الإجازة، يمكنك التعديل عليها إذا رغبت', 'info');

  }

}

async function copyKhatmDuaa() {

  const duaaEl = document.getElementById('khatmDuaaText');

  if (!duaaEl) return;

  const text = duaaEl.innerText || duaaEl.textContent;

  try {

    await navigator.clipboard.writeText(text);

    showToast('تم نسخ دعاء ختم القرآن الكريم المبارك بنجاح', 'success');

  } catch (err) {

    const textarea = document.createElement('textarea');

    textarea.value = text;

    document.body.appendChild(textarea);

    textarea.select();

    document.execCommand('copy');

    document.body.removeChild(textarea);

    showToast('تم نسخ دعاء ختم القرآن الكريم المبارك بنجاح', 'success');

  }

}

function toggleKhatmDuaaFontSize() {

  const duaaEl = document.getElementById('khatmDuaaText');

  if (duaaEl) {

    duaaEl.classList.toggle('large-font');

    showToast(duaaEl.classList.contains('large-font') ? 'تم تكبير خط الدعاء' : 'تم استعادة حجم الخط العادي', 'info');

  }

}

async function submitKhatmIjazah(event) {

  if (event) event.preventDefault();

  const studentIdVal = document.getElementById('khatmStudentId')?.value || document.getElementById('khatmModalStudentSelect')?.value;

  const studentId = studentIdVal ? parseInt(studentIdVal) : null;

  if (!studentId) {

    showToast('يرجى تحديد أو اختيار الطالب المجاز أولاً لإتمام منح الإجازة بالسجل', 'error');

    const sel = document.getElementById('khatmModalStudentSelect');

    if (sel) sel.focus();

    return;

  }

  const ijazahTypeInput = document.getElementById('khatmIjazahType');

  const ijazahType = ijazahTypeInput ? ijazahTypeInput.value.trim() : '';

  if (!ijazahType) {

    showToast('يرجى تحديد أو كتابة نوع الإجازة والرواية المقروء بها', 'error');

    if (ijazahTypeInput) ijazahTypeInput.focus();

    return;

  }

  const sheikhIdVal = document.getElementById('khatmSheikhSelect')?.value;

  const sheikhId = sheikhIdVal ? parseInt(sheikhIdVal) : null;

  const dateObtained = document.getElementById('khatmDate')?.value || new Date().toISOString().split('T')[0];

  const rawiSanad = document.getElementById('khatmRawiSanad')?.value || '';

  const conditions = document.getElementById('khatmConditions')?.value || '';

  const certNumber = document.getElementById('khatmCertNumber')?.value || '';

  const matchedSanadId = document.getElementById('khatmModalStudentSelect')?.dataset.matchedSanadId || null;

  const readingMode = appState.confirmedReadingMode || 'القراءة غيباً من الحفظ';

  const submitBtn = document.getElementById('btnSubmitKhatmIjazah');

  const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';

  if (submitBtn) {

    submitBtn.disabled = true;

    submitBtn.innerHTML = '<span class="grant-btn-icon">⏳</span> <span>جارٍ توثيق الإجازة بالسجل وقاعدة البيانات...</span>';

  }

  const payload = {

    student_id: studentId,

    sheikh_id: sheikhId,

    date_obtained: dateObtained,

    ijazah_type: ijazahType,

    rawi_sanad: rawiSanad,

    conditions: conditions,

    certificate_number: certNumber,

    sanad_id: matchedSanadId ? parseInt(matchedSanadId) : null,

    reading_mode: readingMode

  };

  try {

    const res = await fetch('/api/ijazahs', {

      method: 'POST',

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify(payload)

    });

    if (res.ok) {

      const data = await res.json();

      const student = appState.students.find(s => s.id === studentId);

      const studentName = student ? student.name : `الطالب #${studentId}`;

      showToast(`🎉 هنيئاً ومبارك! تم توثيق إجازة «${studentName}» بنجاح في السجل وحفظها بقاعدة البيانات`, 'success', 6000);

      // إغلاق النافذة وتحديث الجداول والملفات الشخصية والإحصائيات
      closeKhatmIjazahModal();

      await loadIjazahs();
      await loadStudents();
      await loadGlobalStats();

      // إعادة اختيار الطالب وتحديث استمارة التسميع فورياً لبدء الختمة الجديدة من سورة الفاتحة
      const sessStudentSelect = document.getElementById('sessStudentSelect');
      if (sessStudentSelect && studentId) {
        sessStudentSelect.value = String(studentId);
        appState.activeSessionStudentId = studentId;
        await onSessionStudentChanged();
      } else {
        await resetSessionFormToInitialDefault(false, true);
      }

      if (appState.currentProfileStudentId == studentId) {

        await loadStudentProfile(studentId);

      }

      // فتح أستوديو لوحة الإجازة الملكية تلقائياً كتحفة نادرة ولؤلؤة مضيئة

      // openRoyalIjazahStudio removed

    } else {

      const err = await res.json();

      showToast(err.detail || 'حدث خطأ أثناء حفظ الإجازة في قاعدة البيانات', 'error');

    }

  } catch (err) {

    console.error('Error submitting Ijazah:', err);

    showToast('تعذر الاتصال بالخادم لحفظ الإجازة', 'error');

  } finally {

    if (submitBtn) {

      submitBtn.disabled = false;

      submitBtn.innerHTML = originalBtnHtml;

    }

  }

}

function openMasteryPedagogyModal() {

  const m = document.getElementById('masteryPedagogyModal');

  if (m) {

    m.style.display = 'flex';

    m.classList.add('active');

  }

}

window.openMasteryPedagogyModal = openMasteryPedagogyModal;

function closeMasteryPedagogyModal() {

  const m = document.getElementById('masteryPedagogyModal');

  if (m) {

    m.style.display = 'none';

    m.classList.remove('active');

  }

}

window.closeMasteryPedagogyModal = closeMasteryPedagogyModal;

// تصدير دوال مجلس الختم والإجازة إلى window

window.makeModalDraggable = makeModalDraggable;

window.openKhatmIjazahModal = openKhatmIjazahModal;

window.closeKhatmIjazahModal = closeKhatmIjazahModal;

window.onKhatmStudentSelectChanged = onKhatmStudentSelectChanged;

window.onKhatmSheikhChanged = onKhatmSheikhChanged;

window.onKhatmDateChanged = onKhatmDateChanged;

window.onKhatmTypeSelectChanged = onKhatmTypeSelectChanged;

window.copyKhatmDuaa = copyKhatmDuaa;

window.toggleKhatmDuaaFontSize = toggleKhatmDuaaFontSize;

window.submitKhatmIjazah = submitKhatmIjazah;

/* =========================================================

   مُعْجَمُ نُصُوصِ الأَسَانِيدِ الشَّرِيفَةِ الْمُعْتَمَدَةِ (AUTHENTIC SANAD SEEDS)

   ========================================================= */

const AUTHENTIC_ASIM_DIRECT_SHUYOOKH = "وَأُخْبِرُهُ أَنِّي قَرَأْتُ الْقُرْآنَ الْكَرِيمَ عَلَى عَدَدٍ مِنَ الشُّيُوخِ وَالْمُقْرِئِينَ، إِفْرَادًا وَجَمْعًا؛ مِنْهُمْ فَضِيلَةُ الشَّيْخِ رِيَاضٌ الْبَسْتَنْجِيُّ الأُرْدُنِيُّ بِقِرَاءَةِ الإِمَامِ عَاصِمٍ بِسَنَدِهِ، وَفَضِيلَةُ الشَّيْخِ مُحَمَّدٌ حِلْمِي الْمِصْرِيُّ بِسَنَدِهِ كَذَلِكَ، كَمَا قَرَأْتُ جَمْعًا بِالْقِرَاءَاتِ الْعَشْرِ الصُّغْرَى مِنْ طَرِيقَيِ الشَّاطِبِيَّةِ وَالدُّرَّةِ عَلَى فَضِيلَةِ الشَّيْخِ الْمُخْتَارِ بُومَدْيَنَ الْجَزَائِرِيِّ بِسَنَدِهِ - حَفِظَهُمُ اللَّهُ جَمِيعًا -.";

const AUTHENTIC_ASIM_SANAD_CHAIN = `وَأُخْبِرُهُ أَيْضًا أَنِّي قَرَأْتُ الْقُرْآنَ الْكَرِيمَ بِقِرَاءَةِ الْإِمَامِ عَاصِمٍ الْكُوفِيِّ بِرَاوِيَيْهِ مِنْ الطَّرِيقِ الْمَذْكُورِ عَلَى فَضِيلَةِ الشَّيْخِ [2] مُحَمَّدِ بْنِ يُونُسَ عَبْدِ الْغَنِيِّ الْغَلْبَانِ الدُّسُوقِيِّ (الْمَوْلُودِ فِي 26/03/1946 م، فِي قَرْيَةِ شَبَاسِ الْمِلْحِ، مَدِينَةِ دُسُوقَ، مُحَافَظَةِ كَفْرِ الشَّيْخِ، جُمْهُورِيَّةِ مِصْرَ الْعَرَبِيَّةِ) الَّذِي قَرَأَ الْقُرْآنَ الْكَرِيمَ بِالْقِرَاءَاتِ السَّبْعِ الْمُتَوَاتِرَةِ مِنْ طَرِيقِ الشَّاطِبِيَّةِ عَلَى فَضِيلَةِ الشَّيْخِ [3] الْعَلَّامَةِ الْمُقْرِئِ الْمُعَمَّرِ الْفَاضِلِيِّ بْنِ عَلِيِّ بْنِ أَبِي لَيْلَةَ الدُّسُوقِيِّ (ت: 1385 هـ) شَيْخِ الْقُرَّاءِ بِمَسْجِدِ إِبْرَاهِيمَ الدُّسُوقِيِّ، وَأَخْبَرَهُ فَضِيلَتُهُ أَنَّهُ قَرَأَ الْقُرْآنَ الْكَرِيمَ بِالْقِرَاءَاتِ الْعَشْرِ الصُّغْرَ ى عَلَى الشَّيْخِ [4] إِسْمَاعِيلَ بْنِ إِسْمَاعِيلَ بْنِ أَبِي النُّورِ الدُّسُوقِيِّ، وَهُوَ عَلَى الشَّيْخِ [5] عَبْدِ اللَّهِ بْنِ عَبْدِ الْعَظِيمِ الدُّسُوقِيِّ (كَانَ حَيًّا 1295 هـ) إِمَامِ جَامِعِ إِبْرَاهِيمَ الدُّسُوقِيِّ، وَهُوَ عَلَى الْعَلَّامَةِ الشَّيْخِ [6] عَلِيٍّ الْحَدَّادِيِّ الْأَزْهَرِيِّ، وَهُوَ عَلَى الْعَلَّامَةِ الْمُحَقِّقِ شَيْخِ الْإِقْرَاءِ بِمِصْرَ فِي وَقْتِهِ الشَّيْخِ [7] إِبْرَاهِيمَ الْعُبَيْدِيِّ الْمِصْرِيِّ الْأَزْهَرِيِّ الْمَالِكِيِّ مُحَرِّرِ الطَّيِّبَةِ، وَهُوَ مِنْ عُلَمَاءِ الْقَرْنِ الثَّالِثَ عَشَرَ الْهِجْرِيِّ (كان حيّا 1233 هـ).

وَقَرَأَ الشَّيْخُ إِبْرَاهِيمُ الْعُبَيْدِيُّ عَلَى شُيُوخٍ، مِنْهُمُ: الشَّيْخُ [8] الْعَلَّامَةُ أَبُو زَيْدٍ عَبْدُ الرَّحْمَنِ بْنُ حَسَنِ بْنِ عُمَرَ الْأُجْهُورِيُّ الْمَالِكِيُّ الْمُقْرِئُ الْأَزْهَرِيُّ الْمِصْرِيُّ (تُوُفِّيَ بِمِصْرَ عَامَ 1198 هـ).

وَقَرَأَ الشَّيْخُ إِبْرَاهِيمُ الْعُبَيْدِيُّ أَيْضًا عَلَى الشَّيخِ [8] الْمُحَقِّقِ الْمُدَقِّقِ عَلِيِّ بْنِ مُحَمَّدٍ الْبَدْرِيِّ الْعَوَضِيِّ الْحُسَيْنِيِّ الْأَزْهَرِيِّ، وَعَلَى الشَّيْخِ [8] مُحَمَّدِ بْنِ حَسَنِ بْنِ مُحَمَّدٍ السَّمَنُّودِيِّ الْأَزْهَرِيِّ الشَّافِعِيِّ المَعْرُوفِ بِـ (الْمُنَيِّرِ) (1099-1199 هـ).

(ح) أَمَّا الشَّيْخُ [8] عَبْدُ الرَّحْمَنِ بْنُ حَسَنِ بْنِ عُمَرَ الْأُجْهُورِيُّ فَقَدْ قَرَأَ عَلَى: الشَّيْخِ [9] أَبِي السَّمَاحِ أَحْمَدَ بْنِ رَجَبٍ الْبَقَرِيِّ الشَّافِعِيِّ، وَالشَّيْخِ [9] مُحَمَّدٍ الْأَزْبَكَاوِيِّ الْمُقْرِئِ الشَّهِيرِ بِالْأَزْهَرِ.

(ح) وَقَرَأَ الشَّيْخُ [8] عَلِيُّ بْنِ مُحَمَّدٍ الْبَدْرِيُّ عَلَى الشَّيخِ [9] مُحَمَّدٍ الْأَزْبَكَاوِيِّ.

(ح) وَقَرَأَ الشَّيْخُ [8] السَّمَنُّودِيُّ (الْمُنَيِّرِ) عَلَى الشَّيخِ [9] نُورِ الدِّينِ عَلِيِّ بْنِ مُحْسِنٍ الصَّعِيدِيِّ الرُّمَيْلِيِّ.

(ح) وَقَرَأَ هَؤُلَاءِ الثَّلَاثَةُ عَلَى الشَّيْخِ [10] الْعَلَّامَةِ شَمْسِ الدِّينِ مُحَمَّدِ بْنِ عُمَرَ بْنِ قَاسِمٍ الْبَقَرِيِّ الشَّنَّاوِيِّ الشَّافِعِيِّ، وَهُوَ عَلَى الشَّيخِ [11] زَيْنِ الدِّينِ عَبْدِ الرَّحْمَنِ بْنِ شَحَاذَةَ الْيَمَنِيِّ الشَّافِعِيِّ، وَهُوَ عَلَى وَالِدِهِ الشَّيْخِ [12] شَحَاذَةَ الْيَمَنِيِّ، وَهُوَ عَلَى الشَّيْخِ [13] نَاصِرِ الدِّينِ مُحَمَّدِ بْنِ سَالِمِ بْنِ عَلِيٍّ الطَّبْلَاوِيِّ، وَهُوَ عَلَى شَيْخِ [14] الْإِسْلَامِ زَيْنِ الدِّينِ زَكَرِيَّا بْنِ مُحَمَّدٍ الْأَنْصَارِيِّ، وَهُوَ عَلَى شُيُوخِهِ: رِضْوَانَ الْعَقْبِيِّ، وَطَاهِرِ بْنِ مُحَمَّدٍ النُّوَيْرِيِّ، وَأَحْمَدَ الْقَلْقِيلِيِّ، وَشِهَابِ الدِّينِ أَحْمَدَ بْنِ أَسَدٍ الْأُمْيُوطِيِّ، وَهَؤُلَاءِ جَمِيعًا عَلَى:

إِمَامِ الْحُفَّاظِ وَالْمُقْرِئِينَ الْعَلَّامَةِ [16] شَمْسِ الدِّينِ أَبِي الخَيْرِ مُحَمَّدِ بْنِ مُحَمَّدِ بْنِ مُحَمَّدِ بْنِ الْجَزَرِيِّ الشَّافِعِيِّ (ت 833 هـ).

وَقَرَأَ الْإِمَامُ ابْنُ الْجَزَرِيِّ عَلَى شَيْخِ إِقْرَاءِ مِصْرَ [17] أَبِي مُحَمَّدٍ عَبْدِ الرَّحْمَنِ بْنِ أَحْمَدَ الْبَغْدَادِيِّ، وَهُوَ عَلَى [18] أَبِي عَبْدِ اللَّهِ مُحَمَّدِ بْنِ أَحْمَدَ الصَّائِغِ، وَهُوَ عَلَى [19] كَمَالِ الدِّينِ ابْنِ شُجَاعٍ صِهْرِ الشَّاطِبِيِّ، وَهُوَ عَلَى [20] إِمَامِ الْقُرَّاءِ أَبِي الْقَاسِمِ بْنِ فِيرُّهْ الشَّاطِبِيِّ الرُّعَيْنِيِّ، وَهُوَ عَلَى [21] أَبِي الْحَسَنِ عَلِيِّ بْنِ هُذَيْلٍ الْبَلَنْسِيِّ، وَهُوَ عَلَى [22] أَبِي دَاوُدَ سُلَيْمَانَ بْنِ نَجَاحٍ، وَهُوَ عَلَى الْإِمَامِ الْحَافِظِ [23] أَبِي عَمْرٍو عُثْمَانَ بْنِ سَعِيدٍ الدَّانِيِّ الْأَنْدَلُسِيِّ صَاحِبِ التَّيْسِيرِ (ت 444 هـ).

فَأَمَّا رِوَايَةُ أَبِي بَكْرٍ شُعْبَةَ:

فَقَرَأَ بِهَا الإِمَامُ الدَّانِيُّ عَلَى [24] فَارِسِ بْنِ أَحْمَدَ المقْرِئِ، وَهُوَ عَلَى [25] عَبْدِ البَاقِيِّ بْنِ الحَسَنِ البَغْدَادِيِّ، وَهُوَ عَلَى [26] إِبْرَاهِيمَ بْنِ عَبْدِ الرَّحْمَنِ البَغْدَادِيِّ، وَهُوَ عَلَى [27] يُوسُفَ بْنِ يَعْقُوبَ الوَاسِطِيِّ، وَهُوَ عَلَى [28] شُعَيْبِ ابْنِ أَيُّوبَ الصَّرِيفِينِيِّ، وَهُوَ عَلَى [29] يَحْيَى بْنِ آدَمَ، وَهُوَ عَنْ [30] أَبِي بَكْرٍ شُعْبَةَ بْنِ عَيَّاشٍ، عَنِ الإِمَامِ [31] عَاصِمِ بْنِ أَبِي النَّجُودِ الكُوفِيِّ.

وَأَمَّا رِوَايَةُ حَفْصٍ:

فَقَرَأَ بِهَا الإِمَامُ الدَّانِيُّ عَلَى [24] أَبِي الحَسَنِ طَاهِرِ بْنِ غَلْبُونَ، وَهُوَ عَلَى [25] أَبِي الحَسَنِ عَلِيِّ بْنِ صَالِحٍ الهَاشِمِيِّ الضَّرِيرِ، وَهُوَ عَلَى [26] أَبِي العَبَّاسِ أَحْمَدَ بْنِ سَهْلٍ الأُشْنَانِيِّ، وَهُوَ عَلَى [27] أَبِي مُحَمَّدٍ عُبَيْدِ بْنِ الصَّبَّاحِ، وَهُوَ عَلَى [28] حَفْصِ بْنِ سُلَيْمَانَ بْنِ المُغِيرَةِ البَزَّازِ، عَنِ الإِمَامِ [29] عَاصِمِ بْنِ أَبِي النَّجُودِ الكُوفِيِّ.

وَقَرَأَ الإِمَامُ عَاصِمٌ عَلَى شَيْخَيْهِ:

أَبِي عَبْدِ الرَّحْمَنِ عَبْدِ اللَّهِ بْنِ حَبِيبٍ السُّلَمِيِّ، وَأَبِي مَرْيَمَ زِرِّ بْنِ حُبَيْشٍ.

وَقَرَأَ السُّلَمِيُّ وَزِرٌّ عَلَى سَادَاتِ الصَّحَابَةِ الْكِرَامِ:

عُثْمَانَ بْنِ عَفَّانَ، وَعَلِيِّ بْنِ أَبِي طَالِبٍ، وَأُبَيِّ بْنِ كَعْبٍ، وَزَيْدِ بْنِ ثَابِتٍ، وَعَبْدِ اللَّهِ بْنِ مَسْعُودٍ رَضِيَ اللَّهُ عَنْهُمْ أَجْمَعِينَ.

وَهُمْ عَنْ سَيِّدِ الوَلَدِ وَالْوَالِدِ، وَخَاتَمِ الأَنْبِيَاءِ وَالْمُرْسَلِينَ، نَبِيِّنَا وَشَفِيعِنَا أَبِي القَاسِمِ مُحَمَّدٍ صَلَّى اللهُ تَعَالَى عَلَيْهِ وَعَلَى آلِهِ وَسَلَّم.

عَنِ الرُّوحِ الأَمِينِ سَيِّدِنَا جِبْرِيلَ عَلَيْهِ السَّلَامُ.

عَنْ رَبِّ العِزَّةِ وَالْجَلَالِ تَبَارَكَ وَتَعَالَى، جَلَّ جَلَالُهُ وَتَقَدَّسَتْ أَسْمَاؤُهُ وَلَا إِلَهَ غَيْرُهُ.`;

const AUTHENTIC_ASIM_WASIYYAH = "أُوصِيهِ وَنَفْسِي بِتَقْوَى اللَّهِ فِي السِّرِّ وَالْعَلَنِ، وَأَنْ يَعْرِفَ قَدْرَ مَا وَصَلَ إِلَيْهِ، وَمَا مَنَّ اللَّهُ بِهِ عَلَيْهِ مِنْ هَذِهِ النِّعْمَةِ الْعَظِيمَةِ، وَالْمِنَّةِ الْجَسِيمَةِ، وَأَنْ يُعَظِّمَ كِتَابَ اللَّهِ، وَيَعْمَلَ بِمَضْمُونِهِ، وَيَتَزَوَّدَ مِنْ عُلُومِهِ، وَيُعْنَى بِقَارِئِيهِ وَطَالِبِي عُلُومِهِ رَاغِباً، وَلْيَخْفِضْ جَنَاحَهُ لِمَنْ أَتَاهُ طَالِباً، وَأَلَّا يَنْقُلَ عَنِّي إِلَّا مَا يَعْلَمُ يَقِيناً أَنِّي أَقُولُ بِهِ، وَأَسْأَلُهُ خَالِصَ الدَّعَوَاتِ فِي الْخَلَوَاتِ وَالْجَلَوَاتِ لِي وَلِوَالِدَيَّ وَلِمَشَايِخِي، وَأَرْجُو اللَّهَ تَعَالَى أَنْ يَجْعَلَ الْقُرْآنَ الْعَظِيمَ شَاهِداً لَهُ لَا عَلَيْهِ، إِنَّهُ وَلِيُّ ذَلِكَ وَالْقَادِرُ عَلَيْهِ.";

/* =========================================================

   إِدَارَةُ أَسَانِيدِ الْمَشَايِخِ وَالْمُقْرِئِينَ (SHEIKH ASANID ENGINE)

   ========================================================= */

const SANAD_PRESETS = {

  hafs_asim_shatibiyyah: {

    title: 'سند رواية حفص عن عاصم من طريق الشاطبية',

    qari: 'عاصم بن أبي النَّجود الكوفي',

    rawi: 'حفص بن سليمان بن المغيرة الأسدي الكوفي',

    tareeq: 'من طريق الشاطبية (حرز الأماني ووجه التهاني)'

  },

  shuba_asim_shatibiyyah: {

    title: 'سند رواية شعبة عن عاصم من طريق الشاطبية',

    qari: 'عاصم بن أبي النَّجود الكوفي',

    rawi: 'أبو بكر شعبة بن عياش الأسدي الكوفي',

    tareeq: 'من طريق الشاطبية (حرز الأماني ووجه التهاني)'

  },

  asim_kamil: {

    title: 'سند قراءة الإمام عاصم بروايتيه (شعبة وحفص) من طريق الشاطبية',

    qari: 'الإمام عاصم بن أبي النَّجود الكوفي',

    rawi: 'بروايتيه (شعبة وحفص)',

    tareeq: 'من طريق الشاطبية (حرز الأماني ووجه التهاني)'

  },

  warsh_azraq: {

    title: 'سند رواية ورش عن نافع من طريق الأزرق',

    qari: 'نافع بن عبد الرحمن بن أبي نعيم المدني',

    rawi: 'عثمان بن سعيد المصري (ورش)',

    tareeq: 'من طريق أبي يعقوب يوسف بن عمرو الأزرق'

  },

  warsh_asbahani: {

    title: 'سند رواية ورش عن نافع من طريق الأصبهاني',

    qari: 'نافع بن عبد الرحمن بن أبي نعيم المدني',

    rawi: 'عثمان بن سعيد المصري (ورش)',

    tareeq: 'من طريق أبي بكر محمد بن عبد الرحيم الأصبهاني'

  },

  qalun_shatibiyyah: {

    title: 'سند رواية قالون عن نافع من طريق أبي نشيط',

    qari: 'نافع بن عبد الرحمن بن أبي نعيم المدني',

    rawi: 'عيسى بن مينا المدني (قالون)',

    tareeq: 'من طريق أبي نشيط محمد بن هارون الربعي'

  },

  ibn_kathir: {

    title: 'سند قراءة الإمام ابن كثير المكي بروايتيه (البزي وقنبل)',

    qari: 'عبد الله بن كثير المكي',

    rawi: 'بروايتيه: أحمد بن محمد البزي، ومحمد بن عبد الرحمن (قنبل)',

    tareeq: 'من طريق الشاطبية (حرز الأماني)'

  },

  abu_amr_duri_soosi: {

    title: 'سند قراءة الإمام أبي عمرو البصري بروايتيه (الدوري والسوسي)',

    qari: 'أبو عمرو بن العلاء البصري',

    rawi: 'بروايتيه: الدوري والسوسي (عن يحيى اليزيدي)',

    tareeq: 'من طريق الشاطبية (حرز الأماني)'

  },

  ibn_aamir: {

    title: 'سند قراءة الإمام ابن عامر الشامي بروايتيه (هشام وابن ذكوان)',

    qari: 'عبد الله بن عامر اليحصبي الشامي',

    rawi: 'بروايتيه: هشام بن عمار وعبد الله بن أحمد بن ذكوان',

    tareeq: 'من طريق الشاطبية (حرز الأماني)'

  },

  hamzah: {

    title: 'سند قراءة الإمام حمزة الكوفي بروايتيه (خلف وخلاد)',

    qari: 'حمزة بن حبيب الزيات الكوفي',

    rawi: 'بروايتيه: خلف بن هشام البزار وخلاد بن خالد الصيرفي',

    tareeq: 'من طريق الشاطبية (حرز الأماني)'

  },

  kisai: {

    title: 'سند قراءة الإمام الكسائي بروايتيه (أبو الحارث والدوري)',

    qari: 'علي بن حمزة الكسائي النحوي الكوفي',

    rawi: 'بروايتيه: أبو الحارث الليث بن خالد، وحفص بن عمر الدوري',

    tareeq: 'من طريق الشاطبية (حرز الأماني)'

  },

  abu_jaafar_durrah: {

    title: 'سند قراءة الإمام أبي جعفر المدني بروايتيه (ابن وردان وابن جماز)',

    qari: 'أبو جعفر يزيد بن القعقاع المدني',

    rawi: 'بروايتيه: عيسى بن وردان المدني، وسليمان بن مسلم بن جماز',

    tareeq: 'من طريق الدرة المضية'

  },

  yaqoob_durrah: {

    title: 'سند قراءة الإمام يعقوب الحضرمي بروايتيه (رويس وروح)',

    qari: 'يعقوب بن إسحاق الحضرمي البصري',

    rawi: 'بروايتيه: محمد بن المتوكل اللؤلؤي (رويس)، وروح بن عبد المؤمن البصري',

    tareeq: 'من طريق الدرة المضية'

  },

  khalaf_durrah: {

    title: 'سند قراءة الإمام خلف العاشر بروايتيه (إسحاق وإدريس)',

    qari: 'خلف بن هشام البزار البغدادي (العاشر)',

    rawi: 'بروايتيه: إسحاق بن إبراهيم الوراق، وإدريس بن عبد الكريم الحداد',

    tareeq: 'من طريق الدرة المضية'

  },

  asharah_sughra: {

    title: 'سند القراءات العشر الصغرى من طريقي الشاطبية والدرة المضية',

    qari: 'الأئمة العشرة أئمة القراءات المتواترة',

    rawi: 'الرواة العشرون من أئمة القراءة والإقراء',

    tareeq: 'من طريقي الشاطبية (حرز الأماني) والدرة المضية ختماً كاملاً'

  },

  asharah_kubra: {

    title: 'سند القراءات العشر الكبرى من طريق طيبة النشر في القراءات العشر',

    qari: 'الأئمة العشرة أئمة القراءات المتواترة',

    rawi: 'الرواة العشرون بجميع طرقهم ورواياتهم',

    tareeq: 'من طريق طيبة النشر للإمام ابن الجزري ختماً كاملاً بالإفراد والجمع'

  }

};

function applySanadPreset(presetKey) {

  const p = SANAD_PRESETS[presetKey];

  if (!p) return;

  const titleEl = document.getElementById('sanadTitle');

  const qariEl = document.getElementById('sanadQari');

  const rawiEl = document.getElementById('sanadRawi');

  const tareeqEl = document.getElementById('sanadTareeq');

  if (titleEl) titleEl.value = p.title;

  if (qariEl) qariEl.value = p.qari;

  if (rawiEl) rawiEl.value = p.rawi;

  if (tareeqEl) tareeqEl.value = p.tareeq;

  const chainEl = document.getElementById('sanadChain');

  if (chainEl && !chainEl.value.trim() && presetKey.includes('asim')) {

    document.getElementById('sanadDirectShuyookh').value = AUTHENTIC_ASIM_DIRECT_SHUYOOKH;

    chainEl.value = AUTHENTIC_ASIM_SANAD_CHAIN;

    document.getElementById('sanadWasiyyah').value = AUTHENTIC_ASIM_WASIYYAH;

  }

  showToast(`تم تطبيق نموذج: ${p.title}`, 'info');

}

async function openSheikhAsanidModal(sheikhId = null) {

  const modal = document.getElementById('sheikhAsanidModal');

  if (!modal) return;

  const sheikhSelect = document.getElementById('asanidSheikhSelect');

  if (sheikhSelect) {

    sheikhSelect.innerHTML = '<option value="">-- اختر الشيخ المقرئ --</option>';

    (appState.sheikhs || []).forEach(s => {

      const opt = document.createElement('option');

      opt.value = s.id;

      opt.textContent = `${s.title ? s.title + ' ' : ''}${s.name}`;

      sheikhSelect.appendChild(opt);

    });

    if (sheikhId) {

      sheikhSelect.value = sheikhId;

    } else if (appState.sheikhs && appState.sheikhs.length > 0) {

      sheikhSelect.value = appState.sheikhs[0].id;

    }

  }

  cancelSanadEditor();

  modal.style.display = 'flex';

  modal.classList.add('active');

  const selectedId = sheikhSelect ? sheikhSelect.value : null;

  if (selectedId) {

    await onAsanidSheikhSelected(selectedId);

  }

}

function closeSheikhAsanidModal() {

  const modal = document.getElementById('sheikhAsanidModal');

  if (modal) {

    modal.style.display = 'none';

    modal.classList.remove('active');

  }

}

async function onAsanidSheikhSelected(sheikhId) {

  const container = document.getElementById('sheikhAsanidListContainer');

  if (!container) return;

  cancelSanadEditor();

  const activeHeader = document.getElementById('sheikhAsanidActiveHeader');

  const activeName = document.getElementById('activeSheikhNameDisplay');

  const activeTitle = document.getElementById('activeSheikhTitleBadge');

  const activeCount = document.getElementById('activeSheikhAsanidCountBadge');

  const editorSheikhName = document.getElementById('sanadEditorSheikhName');

  if (!sheikhId) {

    if (activeHeader) activeHeader.style.display = 'none';

    container.innerHTML = '<div class="alert alert-info" style="text-align: center; padding: 1.5rem;">يرجى اختيار شيخ مقرئ لعرض أسانيده الموثقة.</div>';

    return;

  }

  const sheikh = (appState.sheikhs || []).find(s => s.id == sheikhId);

  if (sheikh && activeHeader) {

    activeHeader.style.display = 'block';

    if (activeName) activeName.textContent = `${sheikh.title ? sheikh.title + ' ' : ''}${sheikh.name}`;

    if (activeTitle) activeTitle.textContent = sheikh.country ? `${sheikh.title || 'مقرئ'} (${sheikh.country})` : (sheikh.title || 'شيخ مقرئ');

    if (editorSheikhName) editorSheikhName.textContent = `${sheikh.title ? sheikh.title + ' ' : ''}${sheikh.name}`;

  }

  container.innerHTML = '<div style="text-align: center; padding: 2rem; color: #64748b;">جاري تحميل أسانيد الشيخ...</div>';

  try {

    const res = await fetch(`/api/sheikhs/${sheikhId}/asanid`);

    if (res.ok) {

      const asanid = await res.json();

      if (activeCount) activeCount.textContent = `${asanid.length} أسانيد مسجلة`;

      renderSheikhAsanidCards(asanid, sheikh);

    } else {

      container.innerHTML = '<div class="alert alert-error">تعذر تحميل أسانيد الشيخ من الخادم.</div>';

    }

  } catch (err) {

    console.error('Error loading asanid:', err);

    container.innerHTML = '<div class="alert alert-error">حدث خطأ أثناء جلب الأسانيد.</div>';

  }

}

function renderSheikhAsanidCards(asanid, sheikh) {

  const container = document.getElementById('sheikhAsanidListContainer');

  if (!container) return;

  if (!asanid || asanid.length === 0) {

    container.innerHTML = `

      <div style="background: #ffffff; border: 2px dashed #cbd5e1; border-radius: 12px; padding: 2.5rem 1.5rem; text-align: center;">

        <div style="font-size: 2.5rem; margin-bottom: 0.5rem;">📜</div>

        <h4 style="color: #334155; margin-bottom: 0.5rem; font-weight: 700;">لا توجد أسانيد موثقة حالياً لهذا الشيخ</h4>

        <p style="color: #64748b; font-size: 0.88rem; max-width: 480px; margin: 0 auto 1.2rem auto;">

          اضغط على الزر أدناه لإضافة سند متصل للشيخ ${sheikh ? '«' + sheikh.name + '»' : ''}، أو استورد السند الأصلي المعتمد بنقرة واحدة.

        </p>

        <button type="button" class="btn btn-emerald" onclick="openCreateSanadForm()">

          <span>➕</span> إضافة سند قرآني جديد للشيخ

        </button>

      </div>

    `;

    return;

  }

  container.innerHTML = asanid.map((a, idx) => {

    const isDef = (a.is_primary == 1 || a.is_default == 1);

    const shId = sheikh ? sheikh.id : a.sheikh_id;

    return `

    <div class="sanad-record-card ${isDef ? 'is-primary' : ''}">

      <div class="sanad-card-header">

        <div>

          <span style="background: ${isDef ? '#10b981' : '#ecfdf5'}; color: ${isDef ? '#fff' : '#065f46'}; border-radius: 4px; padding: 2px 8px; font-weight: 700; font-size: 0.82rem; margin-left: 0.5rem;">

            سند #${idx + 1}

          </span>

          <strong style="color: #064e3b; font-size: 1.08rem;">${a.title ? a.title : (a.qari || 'القارئ') + ' - ' + (a.rawi || 'الرواية')}</strong>

          <span style="color: #64748b; font-size: 0.84rem; margin-right: 0.5rem;">[${a.qari || '-'} • ${a.rawi || '-'}${a.tareeq ? ' • ' + a.tareeq : ''}]</span>

          ${isDef ? '<span class="badge badge-grade" style="margin-right: 0.5rem;">⭐ السند الرئيسي المعتمد للشيخ</span>' : ''}

        </div>

        <div style="display: flex; gap: 0.4rem; align-items: center;">

          ${!isDef ? `<button type="button" class="btn btn-outline btn-xs" onclick="setDefaultSanad(${a.id}, ${shId})" title="تعيين هذا السند كخيار رئيسي وافتراضي عند اختيار الشيخ">⭐ تعيين كافتراضي</button>` : ''}

          <button type="button" class="btn btn-outline btn-sm" onclick="editSanad(${a.id})" title="تعديل السند">✏️ تعديل</button>

          <button type="button" class="btn btn-danger btn-sm" onclick="deleteSanadRecord(${a.id})" title="حذف السند">🗑️</button>

        </div>

      </div>

      <div style="font-size: 0.86rem; color: #334155; line-height: 1.6; margin-top: 0.5rem;">

        <div style="font-size: 0.8rem; color: #059669; font-weight: 700; margin-bottom: 0.35rem;">

          🔒 سند خاص وحصري بفضيلة: ${sheikh ? sheikh.name : (a.sheikh_name || 'الشيخ')}

        </div>

        ${a.direct_shuyookh ? `<div style="margin-bottom: 0.4rem;"><strong>🎙️ الشيوخ المباشرون:</strong> ${a.direct_shuyookh.substring(0, 140)}...</div>` : ''}

        ${a.sanad_chain ? `<div><strong>🔗 سلسلة السند المتصل:</strong> ${a.sanad_chain.substring(0, 180)}...</div>` : ''}

      </div>

    </div>

  `}).join('');

}

async function setDefaultSanad(sanadId, sheikhId) {

  try {

    const res = await fetch(`/api/asanid/${sanadId}/set-default`, { method: 'POST' });

    if (res.ok) {

      showToast('تم تعيين السند كسند رئيسي معتمد للشيخ بنجاح ⭐', 'success');

      await onAsanidSheikhSelected(sheikhId);

      const khatmSheikhSelect = document.getElementById('khatmSheikhSelect');

      if (khatmSheikhSelect && khatmSheikhSelect.value == sheikhId) {

        await lookupAndFillMatchingSanad(sheikhId);

      }

    } else {

      showToast('تعذر تعيين السند كافتراضي', 'error');

    }

  } catch (err) {

    console.error('Error setting default sanad:', err);

    showToast('حدث خطأ أثناء تعيين السند الافتراضي', 'error');

  }

}

function openCreateSanadForm() {

  const sheikhSelect = document.getElementById('asanidSheikhSelect');

  const sheikhId = sheikhSelect ? sheikhSelect.value : null;

  if (!sheikhId) {

    showToast('يرجى اختيار الشيخ المقرئ أولاً لإضافة سند له', 'error');

    return;

  }

  const sheikh = (appState.sheikhs || []).find(s => s.id == sheikhId);

  const editorSheikhName = document.getElementById('sanadEditorSheikhName');

  if (editorSheikhName && sheikh) {

    editorSheikhName.textContent = `${sheikh.title ? sheikh.title + ' ' : ''}${sheikh.name}`;

  }

  const formCard = document.getElementById('sanadEditorFormCard');

  const form = document.getElementById('sanadForm');

  if (form) form.reset();

  document.getElementById('sanadId').value = '';

  document.getElementById('sanadSheikhId').value = sheikhId;

  if (document.getElementById('sanadTitle')) document.getElementById('sanadTitle').value = '';

  document.getElementById('sanadEditorTitle').textContent = `إضافة سند قرآني جديد خاص بفضيلة الشيخ: ${sheikh ? sheikh.name : ''}`;

  document.getElementById('sanadIsPrimary').checked = true;

  if (formCard) formCard.style.display = 'block';

  formCard.scrollIntoView({ behavior: 'smooth' });

}

async function editSanad(sanadId) {

  try {

    const res = await fetch(`/api/asanid/${sanadId}`);

    if (res.ok) {

      const s = await res.json();

      document.getElementById('sanadId').value = s.id;

      document.getElementById('sanadSheikhId').value = s.sheikh_id;

      if (document.getElementById('sanadTitle')) document.getElementById('sanadTitle').value = s.title || '';

      document.getElementById('sanadQari').value = s.qari || '';

      document.getElementById('sanadRawi').value = s.rawi || '';

      document.getElementById('sanadTareeq').value = s.tareeq || '';

      document.getElementById('sanadDirectShuyookh').value = s.direct_shuyookh || '';

      document.getElementById('sanadChain').value = s.sanad_chain || '';

      document.getElementById('sanadWasiyyah').value = s.wasiyyah || '';

      document.getElementById('sanadNotes').value = s.notes || '';

      document.getElementById('sanadIsPrimary').checked = (s.is_primary == 1 || s.is_default == 1);

      const editorSheikhName = document.getElementById('sanadEditorSheikhName');

      if (editorSheikhName) {

        editorSheikhName.textContent = s.sheikh_name || 'الشيخ';

      }

      document.getElementById('sanadEditorTitle').textContent = `تعديل السند القرآني: ${s.title || (s.qari + ' - ' + s.rawi)}`;

      const formCard = document.getElementById('sanadEditorFormCard');

      if (formCard) formCard.style.display = 'block';

      formCard.scrollIntoView({ behavior: 'smooth' });

    }

  } catch (err) {

    console.error('Error fetching sanad:', err);

    showToast('تعذر جلب تفاصيل السند', 'error');

  }

}

function cancelSanadEditor() {

  const formCard = document.getElementById('sanadEditorFormCard');

  if (formCard) formCard.style.display = 'none';

  const form = document.getElementById('sanadForm');

  if (form) form.reset();

}

function fillAuthenticAsimTemplate() {

  if (document.getElementById('sanadTitle')) {

    document.getElementById('sanadTitle').value = 'سند قراءة الإمام عاصم بروايتيه (شعبة وحفص) من طريق الشاطبية';

  }

  document.getElementById('sanadQari').value = 'الإمام عاصم بن أبي النَّجود الكوفي';

  document.getElementById('sanadRawi').value = 'بروايتيه (شعبة وحفص)';

  document.getElementById('sanadTareeq').value = 'من طريق الشاطبية (حرز الأماني ووجه التهاني)';

  document.getElementById('sanadDirectShuyookh').value = AUTHENTIC_ASIM_DIRECT_SHUYOOKH;

  document.getElementById('sanadChain').value = AUTHENTIC_ASIM_SANAD_CHAIN;

  document.getElementById('sanadWasiyyah').value = AUTHENTIC_ASIM_WASIYYAH;

  showToast('تم استيراد نصوص سند عاصم الشريف المعتمدة بنجاح، يمكنك التعديل عليها', 'info');

}

async function submitSanadForm(event) {

  if (event) event.preventDefault();

  const sanadIdVal = document.getElementById('sanadId').value;

  const sheikhIdVal = document.getElementById('sanadSheikhId').value;

  const sheikhId = parseInt(sheikhIdVal);

  const titleVal = document.getElementById('sanadTitle')?.value.trim() || 

                   `${document.getElementById('sanadQari').value.trim()} - ${document.getElementById('sanadRawi').value.trim()}`;

  const payload = {

    sheikh_id: sheikhId,

    title: titleVal,

    qari: document.getElementById('sanadQari').value.trim(),

    rawi: document.getElementById('sanadRawi').value.trim(),

    tareeq: document.getElementById('sanadTareeq').value.trim(),

    direct_shuyookh: document.getElementById('sanadDirectShuyookh').value.trim(),

    sanad_chain: document.getElementById('sanadChain').value.trim(),

    wasiyyah: document.getElementById('sanadWasiyyah').value.trim(),

    notes: document.getElementById('sanadNotes').value.trim(),

    is_primary: document.getElementById('sanadIsPrimary').checked ? 1 : 0

  };

  const isEdit = !!sanadIdVal;

  const url = isEdit ? `/api/asanid/${sanadIdVal}` : `/api/sheikhs/${sheikhId}/asanid`;

  const method = isEdit ? 'PUT' : 'POST';

  try {

    const res = await fetch(url, {

      method: method,

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify(payload)

    });

    if (res.ok) {

      showToast(isEdit ? 'تم تحديث بيانات السند القرآني بنجاح' : 'تم حفظ السند القرآني الجديد للشيخ بنجاح', 'success');

      cancelSanadEditor();

      await onAsanidSheikhSelected(sheikhId);

      const khatmSheikhSelect = document.getElementById('khatmSheikhSelect');

      if (khatmSheikhSelect && khatmSheikhSelect.value == sheikhId) {

        await lookupAndFillMatchingSanad(sheikhId);

      }

      loadSheikhs();

    } else {

      const err = await res.json();

      showToast(err.detail || 'حدث خطأ أثناء حفظ السند', 'error');

    }

  } catch (err) {

    console.error('Error saving sanad:', err);

    showToast('تعذر حفظ السند في قاعدة البيانات', 'error');

  }

}

async function deleteSanadRecord(sanadId) {

  if (!confirm('هل أنت متأكد من رغبتك في حذف هذا السند القرآني نهائياً من سجل الشيخ؟')) return;

  try {

    const res = await fetch(`/api/asanid/${sanadId}`, { method: 'DELETE' });

    if (res.ok) {

      showToast('تم حذف السند القرآني بنجاح', 'info');

      const sheikhSelect = document.getElementById('asanidSheikhSelect');

      if (sheikhSelect && sheikhSelect.value) {

        const shId = parseInt(sheikhSelect.value);

        await onAsanidSheikhSelected(shId);

        const khatmSheikhSelect = document.getElementById('khatmSheikhSelect');

        if (khatmSheikhSelect && khatmSheikhSelect.value == shId) {

          await lookupAndFillMatchingSanad(shId);

        }

        loadSheikhs();

      }

    } else {

      showToast('تعذر حذف السند القرآني', 'error');

    }

  } catch (err) {

    console.error('Error deleting sanad:', err);

    showToast('حدث خطأ أثناء محاولة حذف السند', 'error');

  }

}

/* =========================================================

   إِدَارَةُ مَعْرَضِ الأَطْرِ الْمَلَكِيَّةِ (IJAZAH FRAMES ENGINE)

   ========================================================= */

async function openIjazahFramesManager() {

  const modal = document.getElementById('ijazahFramesManagerModal');

  if (!modal) return;

  modal.style.display = 'flex';

  modal.classList.add('active');

  await loadIjazahFramesGrid();

}

function closeIjazahFramesManager() {

  const modal = document.getElementById('ijazahFramesManagerModal');

  if (modal) {

    modal.style.display = 'none';

    modal.classList.remove('active');

  }

}

async function loadIjazahFramesGrid() {

  const grid = document.getElementById('framesCardsGrid');

  if (!grid) return;

  grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 2rem; color: #64748b;">جاري تحميل الأطر...</div>';

  try {

    const res = await fetch('/api/ijazah-frames');

    if (res.ok) {

      const frames = await res.json();

      grid.innerHTML = frames.map(f => `

        <div class="frame-card">

          <div class="frame-card-preview" style="background: ${f.preview_color || '#c59b27'}; color: #fff;">

            <span>${f.name}</span>

          </div>

          <div class="frame-card-title">${f.name}</div>

          <div class="frame-card-meta">

            ${f.is_system ? '🛡️ إطار نظامي معتمد' : '✨ إطار مخصص إضافي'}

            ${f.is_default ? ' • 👑 افتراضي' : ''}

          </div>

          <div class="frame-card-actions">

            <button class="btn btn-emerald btn-sm" onclick="previewFrameInStudio('${f.border_style || 'gold-royal'}')">معاينة</button>

            ${!f.is_system ? `<button class="btn btn-danger btn-sm" onclick="deleteCustomFrame(${f.id}, '${f.name}')">حذف</button>` : ''}

          </div>

        </div>

      `).join('');

    }

  } catch (err) {

    console.error('Error loading frames:', err);

    grid.innerHTML = '<div class="alert alert-error" style="grid-column: 1/-1;">تعذر تحميل الأطر.</div>';

  }

}

function toggleAddFrameForm() {

  const formCard = document.getElementById('addFrameFormCard');

  if (!formCard) return;

  formCard.style.display = formCard.style.display === 'none' ? 'block' : 'none';

}

async function submitCustomFrame(event) {

  if (event) event.preventDefault();

  const name = document.getElementById('newFrameName').value.trim();

  const color = document.getElementById('newFrameColor').value;

  const frameType = document.getElementById('newFrameType').value;

  const customData = document.getElementById('newFrameCustomData').value.trim();

  const payload = {

    name: name,

    frame_type: frameType,

    preview_color: color,

    border_style: customData || 'gold-royal',

    custom_css: customData,

    is_system: 0,

    is_default: 0

  };

  try {

    const res = await fetch('/api/ijazah-frames', {

      method: 'POST',

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify(payload)

    });

    if (res.ok) {

      showToast('تمت إضافة الإطار الملكي الجديد بنجاح إلى المعرض', 'success');

      document.getElementById('addCustomFrameForm').reset();

      toggleAddFrameForm();

      await loadIjazahFramesGrid();

    } else {

      const err = await res.json();

      showToast(err.detail || 'تعذر حفظ الإطار', 'error');

    }

  } catch (err) {

    console.error('Error creating custom frame:', err);

    showToast('حدث خطأ أثناء حفظ الإطار', 'error');

  }

}

async function deleteCustomFrame(frameId, frameName) {

  if (!confirm(`هل أنت متأكد من حذف الإطار «${frameName}» من المعرض؟`)) return;

  try {

    const res = await fetch(`/api/ijazah-frames/${frameId}`, { method: 'DELETE' });

    if (res.ok) {

      showToast('تم حذف الإطار بنجاح', 'info');

      await loadIjazahFramesGrid();

    } else {

      const err = await res.json();

      showToast(err.detail || 'تعذر حذف الإطار', 'error');

    }

  } catch (err) {

    console.error('Error deleting frame:', err);

    showToast('حدث خطأ أثناء حذف الإطار', 'error');

  }

}

function previewFrameInStudio(borderStyle) {

  closeIjazahFramesManager();

  previewCurrentKhatmRoyalSheet(borderStyle);

}

/* =========================================================

   أَسْتُودْيُو لَوْحَةِ الإِجَازَةِ القُرْآنِيَّةِ المَلَكِيَّةِ (ROYAL STUDIO ENGINE)

   ========================================================= */

appState.royalStudio = {

  currentIjazahId: null,

  currentIjazahData: null,

  isLiveEdit: false,

  selectedFrame: 'gold-royal',

  selectedTitleFont: 'font-amiri-quran',

  selectedBodyFont: 'font-amiri',

  selectedPageFormat: 'a4-portrait'

};

async function openRoyalIjazahStudio(ijazahIdOrData, customFrameStyle = null) {

  const modal = document.getElementById('royalIjazahStudioModal');

  if (!modal) return;

  // تحميل قائمة الأطر المتاحة في القائمة المنسدلة

  await populateStudioFramesSelect();

  let ijazahData = null;

  if (typeof ijazahIdOrData === 'number' || typeof ijazahIdOrData === 'string') {

    appState.royalStudio.currentIjazahId = parseInt(ijazahIdOrData);

    try {

      const res = await fetch(`/api/ijazahs/${ijazahIdOrData}`);

      if (res.ok) {

        ijazahData = await res.json();

      }

    } catch (err) {

      console.error('Error fetching ijazah for royal studio:', err);

      showToast('تعذر جلب تفاصيل الإجازة', 'error');

      return;

    }

  } else if (typeof ijazahIdOrData === 'object' && ijazahIdOrData !== null) {

    ijazahData = ijazahIdOrData;

    appState.royalStudio.currentIjazahId = ijazahData.id || null;

  }

  if (!ijazahData) {

    showToast('لا تتوفر بيانات لعرض لوحة الإجازة', 'error');

    return;

  }

  // إذا لم يكن السند المفصل محملاً، نبحث عنه تلقائياً

  if (!ijazahData.sanad_chain && ijazahData.sheikh_id) {

    try {

      const sRes = await fetch(`/api/sheikhs/${ijazahData.sheikh_id}/asanid`);

      if (sRes.ok) {

        const asanid = await sRes.json();

        if (asanid && asanid.length > 0) {

          const primary = asanid.find(a => a.is_primary == 1) || asanid[0];

          ijazahData.sanad_chain = primary.sanad_chain;

          ijazahData.direct_shuyookh = primary.direct_shuyookh;

          if (!ijazahData.conditions && primary.wasiyyah) {

            ijazahData.conditions = primary.wasiyyah;

          }

        }

      }

    } catch (err) {

      console.error('Error matching sanad for studio:', err);

    }

  }

  appState.royalStudio.currentIjazahData = ijazahData;

  // ضبط الإطار

  if (customFrameStyle) {

    appState.royalStudio.selectedFrame = customFrameStyle;

  } else if (ijazahData.frame_style) {

    appState.royalStudio.selectedFrame = ijazahData.frame_style;

  } else {

    appState.royalStudio.selectedFrame = 'gold-royal';

  }

  const frameSelect = document.getElementById('studioFrameSelect');

  if (frameSelect) frameSelect.value = appState.royalStudio.selectedFrame;

  // ملء قائمة أسانيد الشيخ في شريط أدوات الأستوديو للتبديل السريع بين أسانيده المتعددة

  const studioSanadSelect = document.getElementById('studioSanadSelect');

  if (studioSanadSelect && ijazahData.sheikh_id) {

    try {

      const sRes = await fetch(`/api/sheikhs/${ijazahData.sheikh_id}/asanid`);

      if (sRes.ok) {

        const asanid = await sRes.json();

        appState.royalStudio.sheikhAsanid = asanid || [];

        if (asanid && asanid.length > 0) {

          studioSanadSelect.innerHTML = asanid.map(a => `

            <option value="${a.id}" ${ijazahData.sanad_id == a.id ? 'selected' : ''}>

              ${a.title ? a.title : (a.qari || 'القارئ') + ' - ' + (a.rawi || 'الرواية')} ${a.is_default || a.is_primary ? '⭐' : ''}

            </option>

          `).join('');

          if (studioSanadSelect.parentElement) studioSanadSelect.parentElement.style.display = 'flex';

        } else {

          if (studioSanadSelect.parentElement) studioSanadSelect.parentElement.style.display = 'none';

        }

      }

    } catch (err) {

      console.warn('Could not populate studioSanadSelect:', err);

    }

  }

  // بناء اللوحة الملكية

  renderRoyalIjazahSheet(ijazahData);

  modal.style.display = 'flex';

  modal.classList.add('active');

}

async function populateStudioFramesSelect() {

  const sel = document.getElementById('studioFrameSelect');

  if (!sel) return;

  try {

    const res = await fetch('/api/ijazah-frames');

    if (res.ok) {

      const frames = await res.json();

      sel.innerHTML = frames.map(f => `

        <option value="${f.border_style || 'gold-royal'}">${f.name}</option>

      `).join('');

    }

  } catch (err) {

    sel.innerHTML = `

      <option value="gold-royal">الإطار السلطاني الذهبي الملكي</option>

      <option value="navy-gold">إطار الكسوة الشريفة واللازورد الفاخر</option>

      <option value="vintage-parchment">إطار الرقاق الأندلسي العتيق</option>

      <option value="emerald-gold">إطار الزمرد الملكي المذهب</option>

    `;

  }

}

function previewCurrentKhatmRoyalSheet(customFrameStyle = null) {

  const studentIdVal = document.getElementById('khatmStudentId')?.value || document.getElementById('khatmModalStudentSelect')?.value;

  const studentId = studentIdVal ? parseInt(studentIdVal) : null;

  const sheikhIdVal = document.getElementById('khatmSheikhSelect')?.value;

  const sheikhId = sheikhIdVal ? parseInt(sheikhIdVal) : null;

  const ijazahType = document.getElementById('khatmIjazahType')?.value || 'إجازة برواية حفص عن عاصم من طريق الشاطبية';

  const rawiSanad = document.getElementById('khatmRawiSanad')?.value || '';

  const conditions = document.getElementById('khatmConditions')?.value || '';

  const certNumber = document.getElementById('khatmCertNumber')?.value || 'IJZ-PREVIEW';

  const dateObtained = document.getElementById('khatmDate')?.value || new Date().toISOString().split('T')[0];

  const student = (appState.students || []).find(s => s.id === studentId) || { name: 'اسم الطالب المجاز', gender: 'ذكر', student_number: 'STU-000' };

  const sheikh = (appState.sheikhs || []).find(s => s.id === sheikhId) || { name: 'فضيلة الشيخ المقرئ', title: 'فضيلة الشيخ المقرئ' };

  const previewData = {

    id: null,

    student_id: student.id,

    student_name: student.name,

    student_gender: (() => {
      const g = (student.gender || '').trim().toLowerCase();
      if (['ذكر', 'طالب', 'male', 'm'].includes(g)) return 'ذكر';
      if (['أنثى', 'طالبة', 'female', 'f'].includes(g)) return 'أنثى';
      const knownMale = ['حمزة', 'أسامة', 'طلحة', 'قتادة', 'حذيفة', 'عبيدة', 'عكرمة', 'سلمة', 'براء', 'علاء', 'بهاء', 'ضياء', 'يحيى', 'عيسى', 'موسى', 'مصطفى', 'مرتضى', 'مجتبى', 'رضا'];
      const first = (student.name || '').trim().split(/\s+/)[0];
      if (knownMale.includes(first) || knownMale.some(m => (student.name || '').includes(m))) return 'ذكر';
      if (student.name && /(فاطمة|مريم|خديجة|عائشة|زينب|نعمة|سارة|نور|آية|إيمان|هند|هدى|سلمى|ريم|ياسمين|سمية|أسماء)/.test(student.name.trim())) return 'أنثى';
      return 'ذكر';
    })(),

    student_number: student.student_number || 'STU-000',

    sheikh_id: sheikh.id,

    sheikh_name: sheikh.name,

    sheikh_title: sheikh.title || 'فضيلة الشيخ المقرئ',

    date_obtained: dateObtained,

    ijazah_type: ijazahType,

    rawi_sanad: rawiSanad,

    conditions: conditions,

    certificate_number: certNumber,

    reading_mode: appState.confirmedReadingMode || 'القراءة غيباً من الحفظ'

  };

  openRoyalIjazahStudio(previewData, customFrameStyle);

}

function renderRoyalIjazahSheet(data) {

  const sheet = document.getElementById('royalIjazahSheet');

  if (!sheet) return;

  const studio = appState.royalStudio;

  // ضبط الفئات (CSS Classes)

  sheet.className = `royal-ijazah-sheet frame-${studio.selectedFrame} ${studio.selectedPageFormat} ${studio.selectedBodyFont}`;

  if (studio.isLiveEdit) sheet.classList.add('editable-active');

  // محرك مطابقة التأنيث والتذكير العربي الدقيق (Gender Conjugation Engine)
  const explicitGender = (data.student_gender || '').toString().trim().toLowerCase();
  const knownMaleNames = ['حمزة', 'أسامة', 'طلحة', 'قتادة', 'حذيفة', 'عبيدة', 'عكرمة', 'سلمة', 'براء', 'علاء', 'بهاء', 'ضياء', 'يحيى', 'عيسى', 'موسى', 'مصطفى', 'مرتضى', 'مجتبى', 'رضا'];
  const stuNameFirst = (data.student_name || '').trim().split(/\s+/)[0];

  let isFemale = false;
  if (['أنثى', 'طالبة', 'female', 'f'].includes(explicitGender)) {
    isFemale = true;
  } else if (['ذكر', 'طالب', 'male', 'm'].includes(explicitGender)) {
    isFemale = false;
  } else if (knownMaleNames.includes(stuNameFirst)) {
    isFemale = false;
  } else if (data.student_name && /(فاطمة|مريم|خديجة|عائشة|زينب|نعمة|سارة|نور|آية|إيمان|هند|هدى|سلمى|ريم|ياسمين|سمية|أسماء|خولة|رقية|أم كلثوم|حفصة)/.test(data.student_name.trim())) {
    isFemale = true;
  } else if (data.student_name && !knownMaleNames.some(m => data.student_name.includes(m)) && /(ة)$/.test(stuNameFirst)) {
    isFemale = true;
  }

  const studentHonorific = isFemale ? 'الْأُخْتُ الْفَاضِلَةُ' : 'الْأَخُ الْفَاضِلُ';

  const verbRecited = isFemale ? 'قَرَأَتْ عَلَيَّ' : 'قَرَأَ عَلَيَّ';

  const studentTitle = isFemale ? 'حَامِلَةِ كِتَابِ اللَّهِ تَعَالَى' : 'حَامِلِ كِتَابِ اللَّهِ تَعَالَى';

  const roleLabel = isFemale ? 'المُجَازَةُ' : 'المُجَازُ';

  // طريقة القراءة (غيباً عن ظهر قلب / نظراً من المصحف الشريف)

  const isNazaran = data.reading_mode && data.reading_mode.includes('نظراً');

  const readingModeText = isNazaran ? 

    (isFemale ? 'نَظَراً مِنْ مُصْحَفِهَا الشَّرِيفِ' : 'نَظَراً مِنْ مُصْحَفِهِ الشَّرِيفِ') : 

    (isFemale ? 'غَيْباً عَنْ ظَهْرِ قَلْبِهَا' : 'غَيْباً عَنْ ظَهْرِ قَلْبِهِ');

  // صيغة الإجازة الصريحة

  const decreeText = isFemale ? 

    `وَإِنِّي لَمَّا رَأَيْتُ مِنْهَا حُسْنَ الْأَدَاءِ، وَتَمَامَ الضَّبْطِ وَالإِتْقَانِ، وَمُرَاعَاةَ أَحْكَامِ التَّجْوِيدِ وَمَخَارِجِ الحُرُوفِ وَصِفَاتِهَا؛ <span style="color:#b45309; font-weight:800; font-size:1.15rem;">« أَجَزْتُهَا »</span> إِجَازَةً صَحِيحَةً مُعْتَبَرَةً، وَأَذِنْتُ لَهَا أَنْ تَقْرَأَ وَتُقْرِئَ مَنْ شَاءَتْ كَمَا قَرَأَتْ عَلَيَّ، بِشَرْطِهِ الْمُعْتَبَرِ عِنْدَ أَهْلِ الأَثَرِ.` :

    `وَإِنِّي لَمَّا رَأَيْتُ مِنْهُ حُسْنَ الْأَدَاءِ، وَتَمَامَ الضَّبْطِ وَالإِتْقَانِ، وَمُرَاعَاةَ أَحْكَامِ التَّجْوِيدِ وَمَخَارِجِ الحُرُوفِ وَصِفَاتِهَا؛ <span style="color:#b45309; font-weight:800; font-size:1.15rem;">« أَجَزْتُهُ »</span> إِجَازَةً صَحِيحَةً مُعْتَبَرَةً، وَأَذِنْتُ لَهُ أَنْ يَقْرَأَ وَيُقْرِئَ مَنْ شَاءَ كَمَا قَرَأَ عَلَيَّ، بِشَرْطِهِ الْمُعْتَبَرِ عِنْدَ أَهْلِ الأَثَرِ.`;

  // الوصية بحسب الجنس

  let wasiyyahFinal = data.conditions || '';

  if (!wasiyyahFinal) {

    wasiyyahFinal = isFemale ?

      `أُوصِيهَا وَنَفْسِي بِتَقْوَى اللَّهِ فِي السِّرِّ وَالْعَلَنِ، وَأَنْ تَعْرِفَ قَدْرَ مَا وَصَلَتْ إِلَيْهِ، وَمَا مَنَّ اللَّهُ بِهِ عَلَيْهَا مِنْ هَذِهِ النِّعْمَةِ الْعَظِيمَةِ، وَالْمِنَّةِ الْجَسِيمَةِ، وَأَنْ تُعَظِّمَ كِتَابَ اللَّهِ، وَتَعْمَلَ بِمَضْمُونِهِ، وَتَتَزَوَّدَ مِنْ عُلُومِهِ، وَتُعْنَى بِقَارِئِيهِ وَطَالِبِي عُلُومِهِ رَاغِبَةً، وَلْتَخْفِضْ جَنَاحَهَا لِمَنْ أَتَاهَا طَالِبَةً، وَأَلَّا تَنْقُلَ عَنِّي إِلَّا مَا تَعْلَمُ يَقِيناً أَنِّي أَقُولُ بِهِ، وَأَسْأَلُهَا خَالِصَ الدَّعَوَاتِ فِي الْخَلَوَاتِ وَالْجَلَوَاتِ لِي وَلِوَالِدَيَّ وَلِمَشَايِخِي، وَأَرْجُو اللَّهَ تَعَالَى أَنْ يَجْعَلَ الْقُرْآنَ الْعَظِيمَ شَاهِداً لَهَا لَا عَلَيْهَا، إِنَّهُ وَلِيُّ ذَلِكَ وَالْقَادِرُ عَلَيْهِ.` :

      AUTHENTIC_ASIM_WASIYYAH;

  }

  // السند المتصل
  let sanadChainFinal = data.sanad_chain || data.rawi_sanad || AUTHENTIC_ASIM_SANAD_CHAIN;
  let directShuyookhFinal = data.direct_shuyookh || AUTHENTIC_ASIM_DIRECT_SHUYOOKH;

  // مطابقة صيغة الإخبار بالسند وفق جنس الطالب (وَأُخْبِرُهُ / وَأُخْبِرُهَا)
  if (isFemale) {
    sanadChainFinal = sanadChainFinal.replace(/وَأُخْبِرُهُ/g, 'وَأُخْبِرُهَا').replace(/وَأُعْلِمُهُ/g, 'وَأُعْلِمُهَا');
    if (directShuyookhFinal) {
      directShuyookhFinal = directShuyookhFinal.replace(/وَأُخْبِرُهُ/g, 'وَأُخْبِرُهَا').replace(/وَأُعْلِمُهُ/g, 'وَأُعْلِمُهَا');
    }
  } else {
    sanadChainFinal = sanadChainFinal.replace(/وَأُخْبِرُهَا/g, 'وَأُخْبِرُهُ').replace(/وَأُعْلِمُهَا/g, 'وَأُعْلِمُهُ');
    if (directShuyookhFinal) {
      directShuyookhFinal = directShuyookhFinal.replace(/وَأُخْبِرُهَا/g, 'وَأُخْبِرُهُ').replace(/وَأُعْلِمُهَا/g, 'وَأُعْلِمُهُ');
    }
  }

  const sheikhFullName = `${data.sheikh_title ? data.sheikh_title + ' ' : ''}${data.sheikh_name || 'الشيخ المقرئ المجيز'}`;

  const studentFullName = data.student_name || 'الطالب المجاز';

  const certNumberDisplay = data.certificate_number || 'IJZ-AUTO';

  const dateDisplay = data.date_obtained || new Date().toISOString().split('T')[0];

  sheet.innerHTML = `

    <!-- (1) البسملة الشريفة والحلية التذهيبية -->

    <div class="royal-header-ornament">

      <div class="royal-bismillah ${studio.selectedTitleFont}" contenteditable="${studio.isLiveEdit}">

        بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ

      </div>

      <div class="royal-shamsah-divider">

        <span>❖</span><span>✦</span><span>۞</span><span>✦</span><span>❖</span>

      </div>

    </div>

    <!-- (2) العنوان الشريف للوثيقة -->

    <div class="royal-main-title ${studio.selectedTitleFont}" contenteditable="${studio.isLiveEdit}">

      إِجَازَةُ القِرَاءَةِ وَالإِقْرَاءِ بِالسَّنَدِ الصَّحِيحِ المُتَّصِلِ<br>

      إِلَى رَسُولِ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَآلِهِ وَسَلَّمَ

    </div>

    <!-- (3) وشاح القراءة والرواية والطريق -->

    <div class="royal-riwayah-badge" contenteditable="${studio.isLiveEdit}">

      ${data.ijazah_type || 'إجازة برواية حفص عن عاصم من طريق الشاطبية'}

    </div>

    <!-- (4) الحمد والثناء والصلاة على النبي ﷺ -->

    <div class="royal-hamd-box" contenteditable="${studio.isLiveEdit}">

      الْحَمْدُ لِلَّهِ الَّذِي أَنْزَلَ عَلَى عَبْدِهِ الْكِتَابَ وَلَمْ يَجْعَلْ لَهُ عِوَجًا، قَيِّمًا لِيُنْذِرَ بَأْسًا شَدِيدًا مِنْ لَدُنْهُ وَيُبَشِّرَ الْمُؤْمِنِينَ الَّذِينَ يَعْمَلُونَ الصَّالِحَاتِ أَنَّ لَهُمْ أَجْرًا حَسَنًا، وَالصَّلَاةُ وَالسَّلَامُ عَلَى سَيِّدِنَا وَنَبِيِّنَا مُحَمَّدٍ الَّذِي تَلَقَّى الْقُرْآنَ مِنْ لَدُنْ حَكِيمٍ عَلِيمٍ، وَعَلَى آلِهِ وَأَصْحَابِهِ أَئِمَّةِ الْهُدَى وَيَنَابِيعِ الْعِلْمِ وَالتَّسْلِيمِ.

    </div>

    <!-- (5) بضع آيات من القرآن العظيم -->

    <div class="royal-ayah-box ${studio.selectedTitleFont}" contenteditable="${studio.isLiveEdit}">

      ﴿ إِنَّ الَّذِينَ يَتْلُونَ كِتَابَ اللَّهِ وَأَقَامُوا الصَّلَاةَ وَأَنْفَقُوا مِمَّا رَزَقْنَاهُمْ سِرًّا وَعَلَانِيَةً يَرْجُونَ تِجَارَةً لَنْ تَبُورَ * لِيُوَفِّيَهُمْ أُجُورَهُمْ وَيَزِيدَهُمْ مِنْ فَضْلِهِ إِنَّهُ غَفُورٌ شَكُورٌ ﴾

    </div>

    <!-- (6 & 7) خطبة الإجازة مع اسم الشيخ المقرئ واسم الطالب وطريقة القراءة -->

    <div class="royal-prose-block" contenteditable="${studio.isLiveEdit}">

      يَقُولُ الْفَقِيرُ إِلَى عَفْوِ رَبِّهِ وَرَحْمَتِهِ: <span class="royal-highlight-sheikh">${sheikhFullName}</span>، إِنَّهُ قَدْ ${verbRecited} ${studentHonorific}: <span class="royal-highlight-student">${studentFullName}</span>، ${studentTitle}، جَمِيعَ الْقُرْآنِ الْكَرِيمِ مِنْ فَاتِحَتِهِ إِلَى خَاتِمَتِهِ تِلَاوَةً مُحَقَّقَةً مُجَوَّدَةً <span class="royal-mode-highlight">${readingModeText}</span>، عَلَى مَا يُوَافِقُ رِوَايَةَ وَطَرِيقَ الإِقْرَاءِ المُعْتَمَدَةِ.

    </div>

    <!-- (8) إقرار الإجازة الصريح والنافذ -->

    <div class="royal-ijazah-decree" contenteditable="${studio.isLiveEdit}">

      ${decreeText}

    </div>

    <!-- (9) شيوخ المقرئ وسلسلة السند المتصل الشريف -->

    <div class="royal-sanad-wrapper">

      <div class="royal-sanad-title ${studio.selectedTitleFont}">

        سِلْسِلَةُ السَّنَدِ الْمُتَّصِلِ الشَّرِيفِ إِلَى النَّبِيِّ الْمُصْطَفَى ﷺ

      </div>

      ${directShuyookhFinal ? `<div class="royal-sanad-text" style="margin-bottom: 0.6rem;" contenteditable="${studio.isLiveEdit}"><strong>شُيُوخُ الْمُقْرِئِ الْمُبَاشِرُونَ:</strong> ${directShuyookhFinal}</div>` : ''}

      <div class="royal-sanad-text" contenteditable="${studio.isLiveEdit}">${sanadChainFinal}</div>

    </div>

    <!-- (10) الوصية الشريفة الجامعة للمجاز -->

    <div class="royal-wasiyyah-wrapper">

      <div class="royal-wasiyyah-title ${studio.selectedTitleFont}">

        الْوَصِيَّةُ الشَّرِيفَةُ وَالشُّرُوطُ الْمُقَرَّرَةُ

      </div>

      <div class="royal-wasiyyah-text" contenteditable="${studio.isLiveEdit}">${wasiyyahFinal}</div>

    </div>

    <!-- (11) شبكة التواقيع والشهود والختم الرسمي وتاريخ المنح -->

    <div class="royal-signatures-grid">

      <div class="royal-sig-box">

        <div class="royal-sig-role">الْمُقْرِئُ الْمُجِيزُ بالسَّنَدِ</div>

        <div class="royal-sig-name">${sheikhFullName}</div>

        <div class="royal-sig-line"></div>

        <div style="font-size: 0.76rem; color: #64748b;">التوقيع والاعتماد</div>

      </div>

      <div class="royal-sig-box">

        <div class="royal-sig-role">الشَّاهِدُ الْأَوَّلُ</div>

        <div class="royal-sig-name" contenteditable="${studio.isLiveEdit}">فضيلة الشيخ الشاهد</div>

        <div class="royal-sig-line"></div>

        <div style="font-size: 0.76rem; color: #64748b;">توقيع الشاهد</div>

      </div>

      <div class="royal-sig-box">

        <div class="royal-sig-role">الشَّاهِدُ الثَّانِي</div>

        <div class="royal-sig-name" contenteditable="${studio.isLiveEdit}">فضيلة الشيخ الشاهد</div>

        <div class="royal-sig-line"></div>

        <div style="font-size: 0.76rem; color: #64748b;">توقيع الشاهد</div>

      </div>

      <div class="royal-sig-box">

        <div class="royal-sig-role">الْخَتْمُ الرَّسْمِيُّ</div>

        <div class="royal-official-seal">

          <span>مَقْرَأَةُ التِّبْيَانِ</span>

          <span style="font-size: 0.95rem;">۞</span>

          <span>مُوَثَّقَة</span>

        </div>

      </div>

    </div>

    <!-- تذييل بيانات التوثيق -->

    <div class="royal-meta-footer">

      <div><strong>رقم الإجازة والسجل:</strong> <span contenteditable="${studio.isLiveEdit}">${certNumberDisplay}</span></div>

      <div><strong>تاريخ الختم والمجلس:</strong> <span contenteditable="${studio.isLiveEdit}">${dateDisplay} م</span></div>

      <div><strong>صفة القراءة:</strong> <span class="royal-mode-highlight">${data.reading_mode || 'القراءة غيباً'}</span></div>

      <div><strong>${roleLabel}:</strong> <span style="font-weight: 700;">${studentFullName}</span></div>

    </div>

  `;

}

function onStudioFrameChanged(frameClass) {
  appState.royalStudio.selectedFrame = frameClass;
  const sheet = document.getElementById('royalIjazahSheet');
  if (!sheet) return;
  sheet.classList.remove('frame-gold-royal', 'frame-navy-gold', 'frame-vintage-parchment', 'frame-emerald-gold', 'frame-islamic-royal-emerald');
  sheet.style.backgroundImage = '';
  sheet.style.border = '';
  sheet.classList.add(`frame-${frameClass}`);
}

function onStudioCustomBgUploaded(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    const sheet = document.getElementById('royalIjazahSheet');
    if (!sheet) return;
    sheet.classList.remove('frame-gold-royal', 'frame-navy-gold', 'frame-vintage-parchment', 'frame-emerald-gold', 'frame-islamic-royal-emerald');
    sheet.style.backgroundImage = `url("${e.target.result}")`;
    sheet.style.backgroundSize = '100% 100%';
    sheet.style.backgroundRepeat = 'no-repeat';
    sheet.style.backgroundPosition = 'center';
    sheet.style.border = 'none';
    if (typeof showToast === 'function') {
      showToast('تم تطبيق الإطار المخصص على لوحة الإجازة بنجاح', 'success');
    }
  };
  reader.readAsDataURL(file);
}

function onStudioSanadChanged(sanadId) {

  const asanid = appState.royalStudio.sheikhAsanid;

  if (!asanid || !appState.royalStudio.currentIjazahData) return;

  const s = asanid.find(a => a.id == sanadId);

  if (s) {

    appState.royalStudio.currentIjazahData.sanad_id = s.id;

    appState.royalStudio.currentIjazahData.sanad_chain = s.sanad_chain || s.sanad_text || '';

    appState.royalStudio.currentIjazahData.direct_shuyookh = s.direct_shuyookh || '';

    if (s.wasiyyah || s.wasiyyah_text) {

      appState.royalStudio.currentIjazahData.conditions = s.wasiyyah || s.wasiyyah_text;

    }

    renderRoyalIjazahSheet(appState.royalStudio.currentIjazahData);

    showToast(`تم تبديل السند في اللوحة الملكية إلى: ${s.title || s.rawi}`, 'info');

  }

}

function onStudioTitleFontChanged(fontClass) {

  appState.royalStudio.selectedTitleFont = fontClass;

  if (appState.royalStudio.currentIjazahData) {

    renderRoyalIjazahSheet(appState.royalStudio.currentIjazahData);

  }

}

function onStudioBodyFontChanged(fontClass) {

  appState.royalStudio.selectedBodyFont = fontClass;

  if (appState.royalStudio.currentIjazahData) {

    renderRoyalIjazahSheet(appState.royalStudio.currentIjazahData);

  }

}

function onStudioPageFormatChanged(formatClass) {

  appState.royalStudio.selectedPageFormat = formatClass;

  const sheet = document.getElementById('royalIjazahSheet');

  if (!sheet) return;

  sheet.classList.remove('a4-portrait', 'a4-landscape', 'a3-portrait');

  sheet.classList.add(formatClass);

}

function toggleStudioLiveEdit() {

  appState.royalStudio.isLiveEdit = !appState.royalStudio.isLiveEdit;

  const btn = document.getElementById('btnToggleLiveEdit');

  const label = document.getElementById('liveEditLabel');

  const icon = document.getElementById('liveEditIcon');

  const sheet = document.getElementById('royalIjazahSheet');

  if (appState.royalStudio.isLiveEdit) {

    if (btn) btn.classList.add('active');

    if (label) label.textContent = 'إيقاف التعديل';

    if (icon) icon.textContent = '🔒';

    if (sheet) sheet.classList.add('editable-active');

    showToast('تم تفعيل وضع التحرير المباشر: يمكنك النقر فوق أي نص في اللوحة وتعديله بحرية', 'info');

  } else {

    if (btn) btn.classList.remove('active');

    if (label) label.textContent = 'تعديل مباشر';

    if (icon) icon.textContent = '✏️';

    if (sheet) sheet.classList.remove('editable-active');

    showToast('تم إيقاف وضع التحرير المباشر وحفظ المظهر النهائي للطباعة', 'info');

  }

  // تحديث سمات contenteditable لجميع العناصر

  if (sheet) {

    const editables = sheet.querySelectorAll('[contenteditable]');

    editables.forEach(el => {

      el.setAttribute('contenteditable', appState.royalStudio.isLiveEdit ? 'true' : 'false');

    });

  }

}

async function saveStudioChanges() {

  const ijazahId = appState.royalStudio.currentIjazahId;

  const sheet = document.getElementById('royalIjazahSheet');

  if (!sheet) return;

  const fullHtml = sheet.innerHTML;

  const selectedFrame = appState.royalStudio.selectedFrame;

  if (ijazahId) {

    try {

      const res = await fetch(`/api/ijazahs/${ijazahId}`, {

        method: 'PUT',

        headers: { 'Content-Type': 'application/json' },

        body: JSON.stringify({

          full_text: fullHtml,

          notes: `إطار اللوحة: ${selectedFrame}`

        })

      });

      if (res.ok) {

        showToast('تم حفظ التعديلات ولوحة الإجازة بنجاح في قاعدة البيانات', 'success');

      } else {

        showToast('تعذر حفظ التعديلات في السجل', 'error');

      }

    } catch (err) {

      console.error('Error saving studio:', err);

      showToast('حدث خطأ أثناء حفظ الإجازة', 'error');

    }

  } else {

    showToast('تم حفظ التعديلات محلياً في مساحة العمل', 'success');

  }

}

function printRoyalIjazah() {

  document.body.classList.add('printing-royal-ijazah');

  // إيقاف وضع التحرير مؤقتاً لضمان عدم ظهور خطوط التحديد أثناء الطباعة

  const wasEditing = appState.royalStudio.isLiveEdit;

  if (wasEditing) toggleStudioLiveEdit();

  window.print();

  setTimeout(() => {

    document.body.classList.remove('printing-royal-ijazah');

    if (wasEditing) toggleStudioLiveEdit();

  }, 1000);

}

function closeRoyalIjazahStudio() {

  const modal = document.getElementById('royalIjazahStudioModal');

  if (modal) {

    modal.style.display = 'none';

    modal.classList.remove('active');

  }

}

// تصدير دوال الأسانيد والأطر والأستوديو الملكي إلى window

window.previewCurrentKhatmRoyalSheet = previewCurrentKhatmRoyalSheet;

window.lookupAndFillMatchingSanad = lookupAndFillMatchingSanad;

window.openSheikhAsanidModal = openSheikhAsanidModal;

window.closeSheikhAsanidModal = closeSheikhAsanidModal;

window.onAsanidSheikhSelected = onAsanidSheikhSelected;

window.openCreateSanadForm = openCreateSanadForm;

window.editSanad = editSanad;

window.cancelSanadEditor = cancelSanadEditor;

window.fillAuthenticAsimTemplate = fillAuthenticAsimTemplate;

window.submitSanadForm = submitSanadForm;

window.deleteSanadRecord = deleteSanadRecord;

window.openIjazahFramesManager = openIjazahFramesManager;

window.closeIjazahFramesManager = closeIjazahFramesManager;

window.toggleAddFrameForm = toggleAddFrameForm;

window.submitCustomFrame = submitCustomFrame;

window.deleteCustomFrame = deleteCustomFrame;

window.previewFrameInStudio = previewFrameInStudio;

window.openRoyalIjazahStudio = openRoyalIjazahStudio;

window.renderRoyalIjazahSheet = renderRoyalIjazahSheet;

window.onStudioFrameChanged = onStudioFrameChanged;

window.onStudioSanadChanged = onStudioSanadChanged;

window.onStudioTitleFontChanged = onStudioTitleFontChanged;

window.onStudioBodyFontChanged = onStudioBodyFontChanged;

window.onStudioPageFormatChanged = onStudioPageFormatChanged;

window.toggleStudioLiveEdit = toggleStudioLiveEdit;

window.saveStudioChanges = saveStudioChanges;

window.printRoyalIjazah = printRoyalIjazah;

window.closeRoyalIjazahStudio = closeRoyalIjazahStudio;

function setSheikhStatsMode(mode) {

  const row3 = document.getElementById('sheikhStatsRow3');

  const row4 = document.getElementById('sheikhStatsRow4');

  const btn3 = document.getElementById('btnStatsMode3');

  const btn4 = document.getElementById('btnStatsMode4');

  if (mode === '4') {

    if (row3) row3.style.display = 'none';

    if (row4) row4.style.display = 'grid';

    if (btn3) btn3.classList.remove('active');

    if (btn4) btn4.classList.add('active');

    try { localStorage.setItem('tibyan_sheikh_stats_mode', '4'); } catch(e){}

  } else {

    if (row3) row3.style.display = 'grid';

    if (row4) row4.style.display = 'none';

    if (btn3) btn3.classList.add('active');

    if (btn4) btn4.classList.remove('active');

    try { localStorage.setItem('tibyan_sheikh_stats_mode', '3'); } catch(e){}

  }

}

/* ── وظائف المحطة الثانية: عارض السند الشريف واعتماد المقرئ النشط ── */

async function viewSheikhSanadChain(sheikhId) {
  const modal = document.getElementById('modalViewSheikhSanad');
  if (!modal) return;

  const sheikh = (appState.sheikhs || []).find(s => s.id === sheikhId);
  const sheikhName = sheikh ? sheikh.name : 'فضيلة الشيخ المقرئ';

  document.getElementById('sanadCertSheikhName').textContent = sheikhName;
  document.getElementById('sanadViewerModalTitle').textContent = `سلسلة السند القرآني الشريف • ${sheikhName}`;

  try {
    const res = await fetch(`/api/sheikhs/${sheikhId}/asanid`);
    let asanid = [];
    if (res.ok) {
      asanid = await res.json();
    }

    if (!asanid || asanid.length === 0) {
      document.getElementById('sanadCertTitle').textContent = `السند المعتمد لفضيلة الشيخ`;
      document.getElementById('sanadCertBadges').innerHTML = `
        <span class="sanad-qiraat-pill">${sheikh && sheikh.qiraat_sanad ? sheikh.qiraat_sanad : 'مُجاز بالقراءات والأسانيد المتصلة'}</span>
      `;
      document.getElementById('sanadDirectShuyookhWrap').style.display = 'none';
      document.getElementById('sanadWasiyyahWrap').style.display = 'none';
      document.getElementById('sanadCertChainText').textContent = sheikh && sheikh.qiraat_sanad 
        ? `${sheikh.qiraat_sanad}\n\n(يُمكن إضافة وتفصيل كامل سلسلة الرجال والمجيزين عبر زر تعديل بيانات الشيخ أو ربط الأسانيد التفصيلية).`
        : 'لم يتم تدوين تفاصيل سلسلة السند لهذا الشيخ بعد.';
    } else {
      const activeSanad = asanid.find(a => a.is_default == 1 || a.is_primary == 1) || asanid[0];
      
      document.getElementById('sanadCertTitle').textContent = activeSanad.title || 'سلسلة السند المتصل الشريف';
      
      const badgesHtml = [];
      if (activeSanad.qari) badgesHtml.push(`<span class="sanad-qiraat-pill">القارئ: ${activeSanad.qari}</span>`);
      if (activeSanad.rawi) badgesHtml.push(`<span class="sanad-qiraat-pill">الرواية: ${activeSanad.rawi}</span>`);
      if (activeSanad.tareeq) badgesHtml.push(`<span class="sanad-qiraat-pill">طريق: ${activeSanad.tareeq}</span>`);
      if (activeSanad.is_default == 1 || activeSanad.is_primary == 1) {
        badgesHtml.push(`<span class="sanad-qiraat-pill" style="border-color: var(--gold-accent); color: var(--gold-accent);">⭐ السند المعتمد</span>`);
      }
      document.getElementById('sanadCertBadges').innerHTML = badgesHtml.join(' ');

      if (activeSanad.direct_shuyookh && activeSanad.direct_shuyookh.trim()) {
        document.getElementById('sanadDirectShuyookhWrap').style.display = 'block';
        document.getElementById('sanadCertDirectShuyookh').textContent = activeSanad.direct_shuyookh;
      } else {
        document.getElementById('sanadDirectShuyookhWrap').style.display = 'none';
      }

      const chain = activeSanad.sanad_text || activeSanad.sanad_chain || activeSanad.chain || 'سلسلة السند متصلة إلى النبي ﷺ.';
      document.getElementById('sanadCertChainText').textContent = chain;

      if (activeSanad.wasiyyah_text && activeSanad.wasiyyah_text.trim()) {
        document.getElementById('sanadWasiyyahWrap').style.display = 'block';
        document.getElementById('sanadCertWasiyyahText').textContent = activeSanad.wasiyyah_text;
      } else {
        document.getElementById('sanadWasiyyahWrap').style.display = 'none';
      }
    }

    modal.style.display = 'flex';
    modal.classList.add('active');
  } catch (err) {
    console.error('Error fetching sheikh sanad:', err);
    if (typeof showToast === 'function') showToast('تعذر استرجاع وثيقة السند من الخادم', 'error');
  }
}

function closeSheikhSanadViewer() {
  const modal = document.getElementById('modalViewSheikhSanad');
  if (modal) {
    modal.style.display = 'none';
    modal.classList.remove('active');
  }
}

function printSheikhSanadDocument() {
  window.print();
}

async function setActiveApprovedSheikh(sheikhId) {
  if (!sheikhId) return;
  localStorage.setItem('preferredSheikhId', sheikhId.toString());

  const headerSelect = document.getElementById('headerSheikhSelect');
  if (headerSelect) {
    headerSelect.value = sheikhId.toString();
  }
  const sessSelect = document.getElementById('sessSheikhSelect');
  if (sessSelect) {
    sessSelect.value = sheikhId.toString();
  }

  if (typeof updateSessSheikhUI === 'function') {
    updateSessSheikhUI(sheikhId);
  }
  if (typeof onHeaderSheikhChanged === 'function') {
    await onHeaderSheikhChanged();
  }

  // إعادة رسم الجدول ليعكس الشارة الملكية فوراً
  if (appState.sheikhs) {
    renderSheikhsTable(appState.sheikhs);
  }

  if (typeof showToast === 'function') {
    const sh = (appState.sheikhs || []).find(s => s.id === sheikhId);
    showToast(`تم تعيين «${sh ? sh.name : 'الشيخ'}» كمقرئ معتمد للحلقات بنجاح`, 'success');
  }
}

function copyStudentAcademicId(event, studentNumber) {
  if (event) {
    event.stopPropagation();
    event.preventDefault();
  }
  if (!studentNumber) return;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(studentNumber).then(() => {
      if (typeof showToast === 'function') {
        showToast(`تم نسخ الرقم الأكاديمي [${studentNumber}] للحافظة بنجاح`, 'success');
      }
    }).catch(() => {
      prompt('الرقم الأكاديمي للطالب:', studentNumber);
    });
  } else {
    prompt('الرقم الأكاديمي للطالب:', studentNumber);
  }
}

window.copyStudentAcademicId = copyStudentAcademicId;
window.viewSheikhSanadChain = viewSheikhSanadChain;
window.closeSheikhSanadViewer = closeSheikhSanadViewer;
window.printSheikhSanadDocument = printSheikhSanadDocument;
window.setActiveApprovedSheikh = setActiveApprovedSheikh;

window.onKhatmSanadSelectChanged = onKhatmSanadSelectChanged;

window.openSheikhAsanidFromKhatm = openSheikhAsanidFromKhatm;

window.setDefaultSanad = setDefaultSanad;

window.applySanadPreset = applySanadPreset;

window.openAsanidFromCurrentSheikhModal = openAsanidFromCurrentSheikhModal;

window.setSheikhStatsMode = setSheikhStatsMode;

// تصدير دوال إدارة مستطيلات الأحكام التجويدية السريعة

window.loadQuickTajweedChips = loadQuickTajweedChips;

window.renderQuickTajweedChips = renderQuickTajweedChips;

window.openManageQuickChipsModal = openManageQuickChipsModal;

window.closeManageQuickChipsModal = closeManageQuickChipsModal;

window.openAddQuickChipModal = openAddQuickChipModal;

window.renderQuickChipsModalList = renderQuickChipsModalList;

window.editQuickChip = editQuickChip;

window.cancelQuickChipEdit = cancelQuickChipEdit;

window.saveQuickChip = saveQuickChip;

window.deleteQuickChip = deleteQuickChip;

window.resetQuickChips = resetQuickChips;

// تصدير دوال تخصيص وإظهار/إخفاء أعمدة جدول الطلاب

window.onStudentColumnToggle = onStudentColumnToggle;

window.toggleAllStudentColumns = toggleAllStudentColumns;

window.resetStudentColumnsToDefault = resetStudentColumnsToDefault;

window.applyStudentColumnsVisibility = applyStudentColumnsVisibility;

// تصدير دوال منع التكرار وتأكيد القراءة وحذف الجلسات

window.openDuplicateSessionWarningModal = openDuplicateSessionWarningModal;

window.closeDuplicateSessionWarningModal = closeDuplicateSessionWarningModal;

window.onEditDuplicateSessionClicked = onEditDuplicateSessionClicked;

window.openReadingModeConfirmModal = openReadingModeConfirmModal;

window.closeReadingModeConfirmModal = closeReadingModeConfirmModal;

window.confirmReadingModeChange = confirmReadingModeChange;

window.cancelReadingModeChange = cancelReadingModeChange;

window.openSessionDeleteModal = openSessionDeleteModal;

window.closeSessionDeleteModal = closeSessionDeleteModal;

window.executeDeleteSession = executeDeleteSession;

/* =====================================================================

   وظائف نافذة إعراب الآيات القرآنية وتوجيه القراءات والجذور الصرفية

   ===================================================================== */

async function openLiveAyahIrabModal() {

  const modal = document.getElementById('ayahIrabModal');

  if (!modal) return;

  // تحديد السورة والآية الحالية من عارض الآيات أو من حقول الجلسة

  let surah = null;

  let ayah = null;

  if (appState.currentAyahData && appState.currentAyahData.surah_number && appState.currentAyahData.ayah_number) {

    surah = appState.currentAyahData.surah_name || appState.currentAyahData.surah_number;

    ayah = appState.currentAyahData.ayah_number;

  } else {

    const surahSelect = document.getElementById('sessSurah');

    const fromVerseInput = document.getElementById('sessFromVerse');

    if (surahSelect && surahSelect.value) surah = surahSelect.value;

    if (fromVerseInput && fromVerseInput.value) ayah = parseInt(fromVerseInput.value);

  }

  if (!surah || !ayah) {
    // توجيه تلقائي ذكي لسورة الفاتحة الآية 1 إذا لم يكن هناك تحديد مسبق
    surah = 'الفاتحة';
    ayah = 1;
    if (typeof showToast === 'function') {
      showToast('تم فتح إعراب الآية الأولى من سورة الفاتحة افتراضياً (يمكنك اختيار أي سورة أخرى)', 'info');
    }
  }

  // فتح النافذة وضبط وضع التحميل

  modal.style.display = 'flex';

  document.getElementById('modalAyahQuranText').textContent = 'جاري استدعاء الإعراب والتحليل النحوي...';

  document.getElementById('modalAyahSubMeta').textContent = `سورة ${surah} - الآية ${ayah}`;

  // إعادة ضبط التبويب الافتراضي

  switchIrabModalTab('irab');

  // جلب البيانات من الخادم

  await loadAyahIrabModalData(surah, ayah);

}

function closeAyahIrabModal() {

  const modal = document.getElementById('ayahIrabModal');

  if (modal) modal.style.display = 'none';

}

function switchIrabModalTab(tabName) {

  // أزرار التبويبات

  document.querySelectorAll('.irab-tab-btn').forEach(btn => btn.classList.remove('active'));

  document.querySelectorAll('.irab-tab-pane').forEach(pane => pane.style.display = 'none');

  if (tabName === 'irab') {

    document.getElementById('tabBtnIrab')?.classList.add('active');

    const pane = document.getElementById('irabTabContent');

    if (pane) pane.style.display = 'block';

  } else if (tabName === 'tawjeeh') {

    document.getElementById('tabBtnTawjeeh')?.classList.add('active');

    const pane = document.getElementById('tawjeehTabContent');

    if (pane) pane.style.display = 'block';

  } else if (tabName === 'roots') {

    document.getElementById('tabBtnRoots')?.classList.add('active');

    const pane = document.getElementById('rootsTabContent');

    if (pane) pane.style.display = 'block';

  }

}

async function loadAyahIrabModalData(surah, ayah) {

  try {

    const res = await fetch(`/api/quran/irab?surah=${encodeURIComponent(surah)}&ayah=${parseInt(ayah)}`);

    if (!res.ok) {

      showToast('تعذر استرجاع بيانات الإعراب', 'error');

      return;

    }

    const data = await res.json();

    if (!data.found) {

      document.getElementById('modalAyahQuranText').textContent = data.message || 'لا توجد بيانات إعراب مسجلة لهذه الآية';

      return;

    }

    // 1. رأس النافذة والآية

    // 1. رأس النافذة والآية بالرسم العثماني المصحفي والأقواس المزخرفة

    const rawAyah = (data.ayah_text || '').trim();

    const cleanAyah = rawAyah.replace(/^[\(﴿\s]+|[\)﴾\s]+$/g, '');

    if (cleanAyah) {

      document.getElementById('modalAyahQuranText').innerHTML = `

        <span class="quran-bracket quran-bracket-start">&#xFD3F;</span>

        <span class="quran-text-body">${escapeHtml(cleanAyah)}</span>

        <span class="quran-bracket quran-bracket-end">&#xFD3E;</span>

      `;

    } else {

      document.getElementById('modalAyahQuranText').textContent = `سورة ${data.surah_name || ''} [آية ${data.ayah_number || ''}]`;

    }

    document.getElementById('modalAyahSubMeta').textContent = `سورة ${data.surah_name || ''} - الآية ${data.ayah_number || ''}`;

    document.getElementById('modalAyahPageBadge').textContent = `📖 صفحة: ${data.page_number || '—'}`;

    document.getElementById('modalAyahJuzBadge').textContent = `۞ الجزء: ${data.juz_number || '—'}`;

    document.getElementById('modalAyahHizbBadge').textContent = `⚡ الحزب: ${data.hizb_number || '—'}`;

    // 2. إعراب الجمل والمفردات

    const sentBox = document.getElementById('modalSentencesBox');

    const sentText = document.getElementById('modalSentencesText');

    if (data.sentences_summary && data.sentences_summary.trim()) {

      sentBox.style.display = 'block';

      sentText.textContent = data.sentences_summary;

    } else {

      sentBox.style.display = 'none';

    }

    // قائمة الكلمات

    const wordsContainer = document.getElementById('modalWordsIrabContainer');

    wordsContainer.innerHTML = '';

    if (data.words_irab && data.words_irab.length > 0) {

      data.words_irab.forEach(w => {

        const row = document.createElement('div');

        row.className = 'word-irab-row';

        row.innerHTML = `

          <div class="word-irab-term">${escapeHtml(w.word_text)}</div>

          <div class="word-irab-desc">${escapeHtml(w.irab_text)}</div>

        `;

        wordsContainer.appendChild(row);

      });

    } else {

      wordsContainer.innerHTML = '<div style="color: #64748b; padding: 10px; font-size: 0.9rem;">إعراب الكلمات مدمج في نص الشرح التراثي بالأسفل.</div>';

    }

    // النص الموسع الكامل

    document.getElementById('modalFullIrabText').textContent = data.irab_text || 'لا يوجد نص إعرابي تفصيلي إضافي.';

    // 3. توجيه القراءات

    const tawjeehList = document.getElementById('modalTawjeehList');

    const noTawjeeh = document.getElementById('modalNoTawjeehBox');

    const tawjeehCount = document.getElementById('modalTawjeehCount');

    tawjeehList.innerHTML = '';

    const tawjeehItems = data.qiraat_tawjeeh || [];

    tawjeehCount.textContent = tawjeehItems.length;

    if (tawjeehItems.length > 0) {

      noTawjeeh.style.display = 'none';

      tawjeehItems.forEach(t => {

        const card = document.createElement('div');

        card.className = 'tawjeeh-card-item';

        let audioHtml = '';

        if (t.audio_url) {

          audioHtml = `

            <button type="button" class="btn btn-sm" style="background:#0f766e; color:#fff; border:none; border-radius:6px; padding:3px 10px; font-size:0.78rem; cursor:pointer;" onclick="playTawjeehAudio('${escapeHtml(t.audio_url)}')">

              ▶ استمع للنطق

            </button>

          `;

        }

        card.innerHTML = `

          <div class="tawjeeh-card-header">

            <span class="tawjeeh-word-badge">${escapeHtml(t.word)}</span>

            ${audioHtml}

          </div>

          <div class="tawjeeh-rule-text">${escapeHtml(t.tawjeeh_text)}</div>

          <div class="tawjeeh-reciters"><strong>القراء والرواة:</strong> ${escapeHtml(t.reciters)}</div>

        `;

        tawjeehList.appendChild(card);

      });

    } else {

      noTawjeeh.style.display = 'block';

    }

    // 4. جذور الكلمات

    const rootsSummaryText = document.getElementById('modalRootsSummaryText');

    const wordsRootsContainer = document.getElementById('modalWordsRootsContainer');

    const rootsCount = document.getElementById('modalRootsCount');

    wordsRootsContainer.innerHTML = '';

    const rootsItems = data.words_roots || [];

    const rootsSummary = data.roots_summary;

    rootsCount.textContent = rootsItems.filter(r => r.root).length;

    if (rootsSummary && rootsSummary.roots_list) {

      rootsSummaryText.textContent = rootsSummary.roots_list.split(',').join(' • ');

    } else {

      rootsSummaryText.textContent = '—';

    }

    if (rootsItems.length > 0) {

      rootsItems.forEach(r => {

        const card = document.createElement('div');

        card.className = 'root-morph-card';

        card.innerHTML = `

          <div style="display:flex; justify-content:space-between; align-items:center;">

            <span class="root-morph-word">${escapeHtml(r.word_text)}</span>

            <span class="root-morph-root">جذر: [${escapeHtml(r.root || 'جامد/حرف')}]</span>

          </div>

          <div class="root-morph-type">

            <span>اللفظ: <b>${escapeHtml(r.lemma || '—')}</b></span> • <span>${escapeHtml(r.pos_ar || '')}</span>

          </div>

        `;

        wordsRootsContainer.appendChild(card);

      });

    } else {

      wordsRootsContainer.innerHTML = '<div style="color:#64748b; padding:10px;">لا تتوفر جذور مسجلة لكلمات هذه الآية.</div>';

    }

  } catch (err) {

    console.error('خطأ في تحميل بيانات الإعراب:', err);

    showToast('حدث خطأ أثناء تحميل بيانات الإعراب', 'error');

  }

}

function playTawjeehAudio(url) {

  if (!url) return;

  const audio = new Audio(url);

  audio.play().catch(e => {

    console.warn('تعذر تشغيل الصوت:', e);

    showToast('تعذر تشغيل التسجيل الصوتي من المصدر', 'warning');

  });

}

// تصدير الدوال للنافذة العامة

window.openLiveAyahIrabModal = openLiveAyahIrabModal;

window.closeAyahIrabModal = closeAyahIrabModal;

window.switchIrabModalTab = switchIrabModalTab;

window.playTawjeehAudio = playTawjeehAudio;

/* =========================================================

   إدارة إتمام ختمة التلاوة وبدء ختمة جديدة (دون إجازة)

   ========================================================= */

function openKhatmNoIjazahModal(e, studentIdParam = null) {

  if (e) {

    if (typeof e.preventDefault === 'function') e.preventDefault();

    if (typeof e.stopPropagation === 'function') e.stopPropagation();

  }

  // 1. ملء قائمة الطلاب داخل النافذة

  const studentSelect = document.getElementById('khatmNoIjStudentSelect');

  if (studentSelect && appState.students) {

    let optionsHtml = '<option value="">-- اختر الطالب --</option>';

    const activeSheikhId = appState.activeSheikhId;
    const filteredBySheikh = activeSheikhId 
      ? appState.students.filter(s => s.assigned_sheikh_id === activeSheikhId && !s.is_deleted)
      : [];
    const studentsList = filteredBySheikh.length > 0 ? filteredBySheikh : appState.students.filter(s => !s.is_deleted);

    studentsList.forEach(s => {

      const nick = s.nickname ? ` (${s.nickname})` : '';

      optionsHtml += `<option value="${s.id}">${escapeHtml(s.name)}${nick}</option>`;

    });

    studentSelect.innerHTML = optionsHtml;

  }

  // 2. فحص الطالب المحدد مسبقاً (عبر الوسيط، أو في ملف الطالب، أو في شاشة الجلسات)

  const profileStudentSelect = document.getElementById('profileStudentSelect');

  const sessStudentSelect = document.getElementById('sessStudentSelect');

  let targetStudentId = studentIdParam ||

    (profileStudentSelect && profileStudentSelect.value ? parseInt(profileStudentSelect.value) : null) ||

    (sessStudentSelect && sessStudentSelect.value ? parseInt(sessStudentSelect.value) : null) ||

    appState.activeSessionStudentId;

  if (targetStudentId && studentSelect) {

    studentSelect.value = targetStudentId;

  } else if (!targetStudentId && appState.students && appState.students.length > 0) {

    targetStudentId = appState.students[0].id;

    if (studentSelect) studentSelect.value = targetStudentId;

  }

  // 3. ملء قائمة المشايخ

  const sheikhSelect = document.getElementById('khatmNoIjSheikhSelect');

  if (sheikhSelect && appState.sheikhs) {

    let shHtml = '<option value="">-- اختر الشيخ المقرئ --</option>';

    appState.sheikhs.forEach(sh => {

      const title = sh.title_kunya ? `${sh.title_kunya} ` : '';

      shHtml += `<option value="${sh.id}">فضيلة الشيخ ${title}${escapeHtml(sh.name)}</option>`;

    });

    sheikhSelect.innerHTML = shHtml;

    const studentObj = appState.students?.find(s => s.id === targetStudentId);

    const sessSheikhSelect = document.getElementById('sessSheikhSelect');

    if (studentObj && studentObj.assigned_sheikh_id) {

      sheikhSelect.value = studentObj.assigned_sheikh_id;

    } else if (sessSheikhSelect && sessSheikhSelect.value) {

      sheikhSelect.value = sessSheikhSelect.value;

    } else {

      const pref = localStorage.getItem('preferredSheikhId');

      if (pref && appState.sheikhs.some(s => s.id == pref)) {

        sheikhSelect.value = pref;

      } else if (appState.sheikhs.length > 0) {

        sheikhSelect.value = appState.sheikhs[0].id;

      }

    }

  }

  // 4. ضبط التاريخ اليوم

  const today = new Date().toISOString().split('T')[0];

  const dateInput = document.getElementById('khatmNoIjDate');

  if (dateInput) dateInput.value = today;

  // 5. تحديث بيانات الطالب المختار

  if (targetStudentId) {

    onKhatmNoIjStudentSelectChanged(targetStudentId);

  }

  // 6. عرض النافذة

  const modal = document.getElementById('khatmNoIjazahModal');

  if (modal) {

    modal.style.display = 'flex';

    modal.classList.add('active');

    const dialog = document.getElementById('khatmNoIjazahDialog');

    const header = modal.querySelector('.khatm-no-ijazah-modal-header');

    if (dialog && header && typeof makeModalDraggable === 'function') {

      makeModalDraggable(dialog, header);

    }

  }

}

function closeKhatmNoIjazahModal() {

  const modal = document.getElementById('khatmNoIjazahModal');

  if (modal) {

    modal.style.display = 'none';

    modal.classList.remove('active');

  }

}

async function onKhatmNoIjStudentSelectChanged(studentId) {

  if (!studentId) return;

  const sId = parseInt(studentId);

  const hiddenId = document.getElementById('khatmNoIjStudentId');

  if (hiddenId) hiddenId.value = sId;

  const student = (appState.students || []).find(s => s.id === sId);

  const nameEl = document.getElementById('khatmNoIjStudentNameDisplay');

  const numEl = document.getElementById('khatmNoIjStudentNumDisplay');

  const levelEl = document.getElementById('khatmNoIjStudentLevelDisplay');

  const avatarEl = document.getElementById('khatmNoIjAvatar');

  const pathInput = document.getElementById('khatmNoIjReadingPath');

  const statusSelect = document.getElementById('khatmNoIjStatusSelect');

  const statusText = document.getElementById('khatmNoIjStatusText');

  const seqBadge = document.getElementById('khatmNoIjKhatmahSeqBadge');

  if (student) {

    if (nameEl) nameEl.textContent = student.name + (student.nickname ? ` (${student.nickname})` : '');

    if (numEl) numEl.textContent = `الرقم: ${student.student_number || '#' + student.id}`;

    if (levelEl) levelEl.textContent = `المستوى: ${student.student_level || 'مبتدئ / تمهيدي'}`;

    if (avatarEl) avatarEl.textContent = student.name.charAt(0);

    // المسار القرائي

    let activePath = student.target_qiraat || 'رواية حفص عن عاصم من طريق الشاطبية';

    const sessQari = document.getElementById('sessQariSelect');

    const sessRawi = document.getElementById('sessRawiSelect');

    if (sessQari && sessRawi && sessQari.value && sessRawi.value) {

      if (appState.activeQiraatType === 'qiraah') {

        activePath = `قراءة الإمام ${sessQari.value} بروايتيه معاً`;

      } else if (appState.activeQiraatType === 'jam') {

        activePath = 'جمع القراءات المتعددة';

      } else {

        activePath = `قراءة الإمام ${sessQari.value} (رواية ${sessRawi.value})`;

      }

    }

    if (pathInput) pathInput.value = activePath;

    // استعلام الختمات السابقة لحساب رقم الختمة

    try {

      const res = await fetch(`/api/students/${sId}/khatmahs`);

      if (res.ok) {

        const khatmahs = await res.json();

        const currentNum = (khatmahs.length || 0) + 1;

        // استخراج التقرير التتابعي لفترات القراءة غيباً ونظراً للختمة

        try {

          const bRes = await fetch(`/api/students/${sId}/khatmahs/breakdown?khatmah_number=${currentNum}`);

          if (bRes.ok) {

            const bData = await bRes.json();

            const badgeEl = document.getElementById('khatmBreakdownBadge');

            const contentEl = document.getElementById('khatmNoIjBreakdownContent');

            if (badgeEl) {

              badgeEl.textContent = `${bData.ghaiban_percentage}% غيباً | ${bData.nazaran_percentage}% نظراً (${bData.total_present_sessions} جلسة)`;

            }

            if (contentEl) {

              let invHtml = '';

              if (bData.intervals && bData.intervals.length > 0) {

                invHtml = '<div style="margin-top: 0.5rem; display: flex; flex-direction: column; gap: 0.35rem; max-height: 180px; overflow-y: auto;">';

                bData.intervals.forEach((inv, idx) => {

                  const isGh = inv.mode.includes('غيب');

                  const icon = isGh ? '🧠 غيباً من الحفظ' : '📖 نظراً من المصحف';

                  const clr = isGh ? '#047857' : '#1d4ed8';

                  invHtml += `<div style="display: flex; justify-content: space-between; align-items: center; background: #ffffff; padding: 0.35rem 0.65rem; border-radius: 6px; border: 1px solid #e2e8f0; font-size: 0.82rem;">

                    <span><strong>فترة (${idx+1}):</strong> <span style="color: ${clr}; font-weight: 700;">${icon}</span> (من ${inv.start_position || inv.start_date} إلى ${inv.end_position || inv.end_date})</span>

                    <span class="badge" style="background: #f1f5f9; color: #475569; font-weight: 700;">${inv.session_count} جلسة</span>

                  </div>`;

                });

                invHtml += '</div>';

              }

              contentEl.innerHTML = `<div style="font-weight: 600;">${escapeHtml(bData.summary_text)}</div>${invHtml}`;

            }

          }

        } catch (errBreakdown) {

          console.warn('Could not load khatmah breakdown:', errBreakdown);

        }

        if (seqBadge) seqBadge.textContent = `الختمة المكتملة: رقم (${currentNum})`;

      }

    } catch (e) {

      console.warn('Error fetching student khatmahs:', e);

    }

  }

  // ضبط الصيغة الافتراضية

  const defaultStatus = 'إتمام ختمة تلاوة وعرض كاملة (دون منح إجازة) - توجيه لبدء ختمة جديدة لمزيد من التمكين والإتقان';

  if (statusSelect) statusSelect.value = defaultStatus;

  if (statusText && !statusText.value) statusText.value = defaultStatus;

}

function onKhatmNoIjStatusSelectChanged(val) {

  const statusText = document.getElementById('khatmNoIjStatusText');

  if (statusText) statusText.value = val;

}

async function submitKhatmNoIjazah(e) {

  if (e) {

    if (typeof e.preventDefault === 'function') e.preventDefault();

    if (typeof e.stopPropagation === 'function') e.stopPropagation();

  }

  const studentIdVal = document.getElementById('khatmNoIjStudentId')?.value;

  if (!studentIdVal) {

    showToast('يرجى اختيار الطالب أولاً', 'error');

    return;

  }

  const studentId = parseInt(studentIdVal);

  const sheikhIdVal = document.getElementById('khatmNoIjSheikhSelect')?.value;

  const sheikhId = sheikhIdVal ? parseInt(sheikhIdVal) : null;

  const compDate = document.getElementById('khatmNoIjDate')?.value;

  if (!compDate) {

    showToast('يرجى تحديد تاريخ إتمام الختمة', 'error');

    return;

  }

  const readingMode = document.getElementById('khatmNoIjReadingMode')?.value || 'القراءة نظراً من المصحف';

  const pathDisplay = document.getElementById('khatmNoIjReadingPath')?.value || '';

  const statusText = document.getElementById('khatmNoIjStatusText')?.value || '';

  const recommendations = document.getElementById('khatmNoIjRecommendations')?.value || '';

  if (!statusText.trim()) {

    showToast('يرجى إدخال صيغة التوثيق في السجل', 'error');

    return;

  }

  const submitBtn = document.getElementById('btnSubmitKhatmNoIj');

  const originalHtml = submitBtn ? submitBtn.innerHTML : '';

  if (submitBtn) {

    submitBtn.disabled = true;

    submitBtn.innerHTML = '<span>⏳ جاري التوثيق في السجل...</span>';

  }

  const payload = {

    student_id: studentId,

    sheikh_id: sheikhId,

    completion_date: compDate,

    status: 'completed_no_ijazah',

    status_text: statusText.trim(),

    reading_mode: readingMode,

    rawi: pathDisplay,

    recommendations: recommendations.trim()

  };

  try {

    const res = await fetch(`/api/students/${studentId}/khatmahs`, {

      method: 'POST',

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify(payload)

    });

    if (res.ok) {

      const data = await res.json();

      const student = (appState.students || []).find(s => s.id === studentId);

      const studentName = student ? student.name : `الطالب #${studentId}`;

      showToast(`🎉 مبارك! تم توثيق إتمام ختمة «${studentName}» بنجاح في السجل، وأصبح جاهزاً لبدء الختمة الجديدة`, 'success', 6000);

      closeKhatmNoIjazahModal();

      await loadStudents();

      await loadGlobalStats();

      // إعادة اختيار الطالب وتحديث استمارة التسميع فورياً لبدء الختمة الجديدة من سورة الفاتحة
      const sessStudentSelect = document.getElementById('sessStudentSelect');
      if (sessStudentSelect && studentId) {
        sessStudentSelect.value = String(studentId);
        appState.activeSessionStudentId = studentId;
        await onSessionStudentChanged();
      } else {
        await resetSessionFormToInitialDefault(false, true);
      }

      if (appState.currentProfileStudentId == studentId) {

        await loadStudentProfile(studentId);

      }

    } else {

      const err = await res.json();

      showToast(err.detail || 'حدث خطأ أثناء حفظ توثيق الختمة', 'error');

    }

  } catch (err) {

    console.error('Error submitting khatmah:', err);

    showToast('تعذر الاتصال بالخادم لحفظ توثيق الختمة', 'error');

  } finally {

    if (submitBtn) {

      submitBtn.disabled = false;

      submitBtn.innerHTML = originalHtml;

    }

  }

}

async function deleteStudentKhatmahDirect(khatmahId, studentId) {

  if (!confirm('هل أنت متأكد من رغبتك في حذف توثيق هذه الختمة من سجل الطالب؟')) return;

  try {

    const res = await fetch(`/api/students/khatmahs/${khatmahId}`, { method: 'DELETE' });

    if (res.ok) {

      showToast('تم حذف توثيق الختمة بنجاح', 'success');

      await loadStudentProfile(studentId);

    } else {

      showToast('تعذر حذف توثيق الختمة', 'error');

    }

  } catch (err) {

    showToast('خطأ في الاتصال بالخادم', 'error');

  }

}

// تصدير الدوال إلى window

window.openKhatmNoIjazahModal = openKhatmNoIjazahModal;

window.closeKhatmNoIjazahModal = closeKhatmNoIjazahModal;

window.onKhatmNoIjStudentSelectChanged = onKhatmNoIjStudentSelectChanged;

window.onKhatmNoIjStatusSelectChanged = onKhatmNoIjStatusSelectChanged;

window.submitKhatmNoIjazah = submitKhatmNoIjazah;

window.deleteStudentKhatmahDirect = deleteStudentKhatmahDirect;

/* ==============================================================================

   منظومة مرافقة نظام التلاوة لختمة الطالب وتأكيد التغيير (Recitation Companion & Guard)

   ============================================================================== */

function getCurrentlySelectedRecitationSystem() {

  const currentMode = document.querySelector('input[name="qiraatSelectionType"]:checked')?.value || appState.activeQiraatType || 'riwayah';

  const qari = document.getElementById('sessQariSelect')?.value || 'عاصم الكوفي';

  const rawi = document.getElementById('sessRawiSelect')?.value || 'حفص (عن عاصم)';

  let pathDisplay = '';

  if (currentMode === 'jam') {

    const activePresetBtn = document.querySelector('.qiraat-preset-btn.active');

    pathDisplay = activePresetBtn ? `جمع القراءات (${activePresetBtn.textContent.trim()})` : 'جمع القراءات المتعددة';

  } else if (currentMode === 'qiraah') {

    pathDisplay = `قراءة الإمام ${qari} بروايتيه معاً`;

  } else {

    pathDisplay = `رواية ${rawi} عن ${qari}`;

  }

  return { qari, rawi, qiraatType: currentMode, pathDisplay };

}

function applyRecitationSystemProgrammatically(system) {

  if (!system) return;

  appState.isSettingRecitationProgrammatically = true;

  try {

    const { qari, rawi, qiraatType } = system;

    if (qiraatType) {

      if (typeof onQiraatTypeChanged === 'function') onQiraatTypeChanged(qiraatType, { targetRawi: rawi });

    }

    const qSelect = document.getElementById('sessQariSelect');

    if (qSelect && qari && qiraatType !== 'jam') {

      qSelect.value = qari;

      if (typeof populateRuwatForQari === 'function') populateRuwatForQari(qari, rawi);

      if (typeof populateTareeqForQari === 'function') populateTareeqForQari(qari);

    }

    const rSelect = document.getElementById('sessRawiSelect');
    if (rSelect && rawi) {
      if (qiraatType === 'qiraah' && typeof QIRAAT_CONFIG !== 'undefined' && QIRAAT_CONFIG[qari]) {
        rSelect.value = QIRAAT_CONFIG[qari].bothRuwat;
      } else {
        rSelect.value = rawi;
      }
    }

    if (typeof updateSessionPathBadge === 'function') {

      updateSessionPathBadge();

    }

  } finally {

    appState.isSettingRecitationProgrammatically = false;

  }

}

function isRecitationSystemCompatible(activePath, newSelection) {

  if (!activePath || !newSelection) return true;

  if (!activePath.pathDisplay || !newSelection.pathDisplay) return true;

  if (activePath.pathDisplay === newSelection.pathDisplay) return true;

  const activeQari = (activePath.qari || '').trim();

  const newQari = (newSelection.qari || '').trim();

  // 1. إذا كان القارئ (الإمام) هو نفسه:

  // في علم القراءات: قراءة الإمام كاملة تشمل إفراد أي راوٍ من رواته (مثل قالون أو ورش للإمام نافع)

  // فلا يُعد اختيار قالون أو ورش أو الجمع بينهما خروجاً عن ختمة قراءة نافع ولا يستوجب إعادة الختمة من الفاتحة

  if (activeQari && newQari && activeQari === newQari) {

    return true;

  }

  // 2. إذا كان كلاهما نظام جمع القراءات

  if (activePath.qiraatType === 'jam' && newSelection.qiraatType === 'jam') {

    return true;

  }

  return false;

}

function checkRecitationSystemChange() {

  // تم تعطيل اعتراض المقرئ بنوافذ منبثقة عند تغيير القراء أو الروايات بناءً على اعتماد المجلس الهندسي
  // المقرئ له كامل الحرية في اختيار القارئ والراوي ونوع القراءة بسلاسة تامة دون أي نوافذ مباغتة
  return;

}

function triggerRecitationSystemConfirmation(proposedSystem) {

  // معطلة تماماً - الاعتماد والتوثيق محصور حصرياً في زر حفظ الجلسة وبدء الختمة
  return;

}

async function confirmRecitationSystemChange(resetToFatihah) {

  const modal = document.getElementById('recitationSystemConfirmModal');

  if (modal) {

    modal.style.display = 'none';

    modal.classList.remove('active');

  }

  const change = appState.pendingRecitationChange;

  if (!change || !appState.activeSessionStudentId) return;

  

  const studentId = appState.activeSessionStudentId;

  

  // 1. إرسال التحديث إلى الخادم لتثبيت المسار المرافق للختمة

  try {

    await fetch(`/api/students/${studentId}/active-khatmah-path`, {

      method: 'PUT',

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify({

        qari: change.qari,

        rawi: change.rawi,

        path_display: change.pathDisplay,

        reset_to_fatihah: resetToFatihah

      })

    });

  } catch (e) {

    console.error('Error saving active khatmah path:', e);

  }

  

  // 2. تحديث الحالة المحلية

  appState.activeKhatmahPath = {

    studentId: studentId,

    qari: change.qari,

    rawi: change.rawi,

    pathDisplay: change.pathDisplay,

    qiraatType: change.qiraatType

  };

  

  // 3. درع حماية موضع التلاوة: الحفاظ التام على تقدم الطالب وعدم مسح موضعه إلى الفاتحة

  if (resetToFatihah) {

    if (appState.lastRecitationData && appState.lastRecitationData.surah) {

      showToast(`✓ تم اعتماد نظام (${change.pathDisplay}) مع صيانة موضع التلاوة السابق للطالب (${appState.lastRecitationData.surah}) دون تصفير`, 'info', 5000);

    } else {

      const surahEl = document.getElementById('sessSurah');

      const fromVerseEl = document.getElementById('sessFromVerse');

      const toVerseEl = document.getElementById('sessToVerse');

      const toSurahEl = document.getElementById('sessToSurah');

      if (surahEl) surahEl.value = 'الفاتحة';

      if (fromVerseEl) fromVerseEl.value = '1';

      if (toVerseEl) toVerseEl.value = '7';

      if (toSurahEl) toSurahEl.value = 'الفاتحة';

      const badgeEl = document.getElementById('lastSessDateBadge');

      if (badgeEl) {

        badgeEl.textContent = `🌟 بدء ختمة جديدة بنظام (${change.pathDisplay}) من سورة الفاتحة`;

      }

      showToast(`🎉 تم اعتماد نظام (${change.pathDisplay}) وبدء الختمة من سورة الفاتحة بنجاح`, 'success', 5000);

    }

  } else {

    showToast(`✓ تم تغيير نظام التلاوة إلى (${change.pathDisplay}) والاستمرار في موضع القراءة الحالي`, 'info', 4000);

  }

  

  applyRecitationSystemProgrammatically(change);

  appState.pendingRecitationChange = null;

}

function cancelRecitationSystemChange() {

  const modal = document.getElementById('recitationSystemConfirmModal');

  if (modal) {

    modal.style.display = 'none';

    modal.classList.remove('active');

  }

  

  // إعادة القوائم إلى النظام السابق المعتمد للختمة

  if (appState.activeKhatmahPath) {

    applyRecitationSystemProgrammatically(appState.activeKhatmahPath);

  }

  appState.pendingRecitationChange = null;

  showToast('تم الإبقاء على نظام التلاوة المعتمد للختمة الحالية دون تغيير', 'info');

}

window.getCurrentlySelectedRecitationSystem = getCurrentlySelectedRecitationSystem;

window.applyRecitationSystemProgrammatically = applyRecitationSystemProgrammatically;

window.isRecitationSystemCompatible = isRecitationSystemCompatible;

window.checkRecitationSystemChange = checkRecitationSystemChange;

window.triggerRecitationSystemConfirmation = triggerRecitationSystemConfirmation;

window.confirmRecitationSystemChange = confirmRecitationSystemChange;

window.cancelRecitationSystemChange = cancelRecitationSystemChange;

/* ==============================================================================

   منظومة تثبيت واعتماد اختيار الطالب لشيخه ومساره القرائي طيلة الختمة

   (Confirm & Lock Student Khatmah Path & Sheikh)

   ============================================================================== */

function openConfirmStudentPathModal() {

  const studentSelect = document.getElementById('sessStudentSelect');

  const studentId = studentSelect && studentSelect.value ? parseInt(studentSelect.value) : null;

  

  if (!studentId) {

    showToast('يرجى تحديد الطالب أولاً من قائمة الطلاب في أعلى الصفحة', 'warning');

    if (studentSelect) {

      studentSelect.focus();

      studentSelect.style.borderColor = '#ef4444';

      setTimeout(() => studentSelect.style.borderColor = '', 2000);

    }

    return;

  }

  // البحث عن بيانات الطالب في الذاكرة

  let student = null;

  if (appState.students && Array.isArray(appState.students)) {

    student = appState.students.find(s => s.id === studentId);

  }

  const studentName = student ? student.name : (studentSelect.options[studentSelect.selectedIndex]?.textContent || `#${studentId}`);

  const studentNumber = student && student.student_number ? student.student_number : `#${studentId}`;

  // الشيخ المقرئ المختار مع فحص ذكي للرأس وسجل الطالب

  const sheikhSelect = document.getElementById('sessSheikhSelect');

  const headerSheikhSelect = document.getElementById('headerSheikhSelect');

  let sheikhId = sheikhSelect && sheikhSelect.value ? parseInt(sheikhSelect.value) : null;

  if (!sheikhId && headerSheikhSelect && headerSheikhSelect.value) {

    sheikhId = parseInt(headerSheikhSelect.value);

    if (sheikhSelect) sheikhSelect.value = sheikhId;

  }

  if (!sheikhId && student && student.assigned_sheikh_id) {

    sheikhId = parseInt(student.assigned_sheikh_id);

    if (sheikhSelect) sheikhSelect.value = sheikhId;

  }

  let sheikhName = '';

  if (sheikhSelect && sheikhSelect.selectedIndex >= 0 && sheikhSelect.value) {

    sheikhName = sheikhSelect.options[sheikhSelect.selectedIndex].textContent.replace('فضيلة الشيخ المقرئ:', '').trim();

  } else if (headerSheikhSelect && headerSheikhSelect.selectedIndex >= 0 && headerSheikhSelect.value) {

    sheikhName = headerSheikhSelect.options[headerSheikhSelect.selectedIndex].textContent.replace('فضيلة الشيخ المقرئ:', '').trim();

  } else if (student && student.assigned_sheikh_name) {

    sheikhName = student.assigned_sheikh_name;

  }

  if (!sheikhId) {

    showToast('يرجى اختيار الشيخ المقرئ للطالب من قائمة المقرئ في الأعلى قبل تثبيت المسار', 'warning');

    if (sheikhSelect) {

      sheikhSelect.focus();

      sheikhSelect.style.borderColor = '#ef4444';

      setTimeout(() => sheikhSelect.style.borderColor = '', 2000);

    }

    return;

  }

  // نظام التلاوة والإقراء الحالي

  const currentMode = appState.activeQiraatType || (document.querySelector('input[name="qiraatSelectionType"]:checked')?.value || 'riwayah');

  const qari = document.getElementById('sessQariSelect')?.value || 'عاصم الكوفي';

  const rawiSelect = document.getElementById('sessRawiSelect');

  let rawi = rawiSelect ? rawiSelect.value || '' : '';

  if (!rawi && rawiSelect && rawiSelect.options.length > 0) {

    rawi = rawiSelect.options[0].value;

    rawiSelect.selectedIndex = 0;

  }

  rawi = rawi || 'حفص (عن عاصم)';

  const tareeq = document.getElementById('sessTareeqSelect')?.value || 'من طريق الشاطبية';

  const readingMode = document.querySelector('input[name="sessionReadingMode"]:checked')?.value || appState.confirmedReadingMode || 'القراءة نظراً من المصحف';

  // بناء الصيغة الكاملة للمسار القرائي

  let modeTitle = 'الرواية المفردة';

  let pathDisplay = '';

  let checkedQaris = [];

  if (currentMode === 'jam') {

    modeTitle = 'جمع القراءات';

    checkedQaris = Array.from(new Set(Array.from(document.querySelectorAll('.qari-checkbox:checked')).map(cb => cb.value)));

    if (checkedQaris.length < 2) {

      showToast('⚠️ في نظام الجمع، يجب اختيار قراءتين أو أكثر للمتابعة والاعتماد', 'warning', 6000);

      const qariContainer = document.getElementById('jamQariCheckboxesContainer') || document.querySelector('.qari-checkbox')?.closest('div');

      if (qariContainer) {

        qariContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });

        qariContainer.style.outline = '2px solid #f59e0b';

        setTimeout(() => qariContainer.style.outline = '', 2500);

      }

      return false;

    }

    const count = checkedQaris.length;

    const qariShortNames = checkedQaris.map(q => q.replace('الإمام ', '').replace(' الكوفي', '').replace(' المدني', '').replace(' المكي', '').replace(' البصري', '').replace(' الشامي', '').replace(' الحضرمي', ''));

    pathDisplay = `جمع القراءات (${count} قراء: ${qariShortNames.join('، ')}) • ${tareeq}`;

  } else if (currentMode === 'qiraah') {

    modeTitle = 'القراءة الكاملة (براوييها)';

    const qariDisplay = qari.startsWith('الإمام') ? qari : `الإمام ${qari}`;

    const curQari = document.getElementById('sessQariSelect')?.value;

    const config = curQari && typeof QIRAAT_CONFIG !== 'undefined' ? QIRAAT_CONFIG[curQari] : null;

    const ruwatInfo = config ? ` (${config.bothRuwat})` : '';

    pathDisplay = `(قراءة ${qariDisplay}${ruwatInfo}) • ${tareeq}`;

  } else {

    modeTitle = 'الرواية المفردة';

    let rawiName = rawi;

    if (rawi.includes('(')) {

      rawiName = rawi.split('(')[0].trim();

    }

    pathDisplay = `(رواية ${rawiName} عن ${qari}) • ${tareeq}`;

  }

  // حفظ البيانات المعلقة للاعتماد

  appState.pendingConfirmPath = {

    studentId,

    studentName,

    sheikhId,

    sheikhName,

    qari,

    rawi,

    tareeq,

    readingMode,

    pathDisplay,

    currentMode,

    selectedQiraat: checkedQaris

  };

  // ملء الحقول في النافذة المنبثقة

  const elStudentName = document.getElementById('cspStudentName');

  const elStudentNum = document.getElementById('cspStudentNumber');

  const elSheikh = document.getElementById('cspSheikhName');

  const elMode = document.getElementById('cspModeBadge');

  const elPath = document.getElementById('cspPathDisplay');

  const elReadingMode = document.getElementById('cspReadingMode');

  if (elStudentName) elStudentName.textContent = studentName;

  if (elStudentNum) elStudentNum.textContent = studentNumber;

  if (elSheikh) elSheikh.textContent = sheikhName;

  if (elMode) elMode.textContent = modeTitle;

  if (elPath) elPath.textContent = pathDisplay;

  if (elReadingMode) elReadingMode.textContent = readingMode;

  const modal = document.getElementById('confirmStudentPathModal');

  if (modal) {

    modal.style.display = 'flex';

    modal.classList.add('active');

  }

  return true;

}

function closeConfirmStudentPathModal() {

  const modal = document.getElementById('confirmStudentPathModal');

  if (modal) {

    modal.style.display = 'none';

    modal.classList.remove('active');

  }

  appState.pendingConfirmPath = null;

  appState.pendingUnifiedKhatmahSave = null;

}

async function executeConfirmStudentPath() {

  const data = appState.pendingConfirmPath;

  if (!data || !data.studentId) {

    closeConfirmStudentPathModal();

    return;

  }

  const btn = document.getElementById('btnExecuteConfirmStudentPath');

  const originalHtml = btn ? btn.innerHTML : '';

  if (btn) {

    btn.disabled = true;

    btn.innerHTML = '⏳ جاري الحفظ والاعتماد...';

  }

  try {

    const res = await fetch(`/api/students/${data.studentId}/active-khatmah-path`, {

      method: 'PUT',

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify({

        qari: data.qari,

        rawi: data.rawi,

        tareeq: data.tareeq,

        path_display: data.pathDisplay,

        reading_mode: data.readingMode,

        assigned_sheikh_id: data.sheikhId,

        selected_qiraat: data.selectedQiraat || []

      })

    });

    if (res.ok) {

      // تحديث الحالة المحلية في قائمة الطلاب

      if (appState.students && Array.isArray(appState.students)) {

        const s = appState.students.find(st => st.id === data.studentId);

        if (s) {

          s.target_qiraat = data.pathDisplay;

          s.primary_path_display = data.pathDisplay;

          s.primary_qari = data.qari;

          s.primary_rawi = data.rawi;

          s.primary_tareeq = data.tareeq;

          s.assigned_sheikh_id = data.sheikhId;

          s.assigned_sheikh_name = data.sheikhName;

          s.reading_mode = data.readingMode;

          s.selected_qiraat = data.selectedQiraat || [];

          s.primary_path_notes = JSON.stringify({ selected_qiraat: data.selectedQiraat || [] });

        }

      }

      appState.activeKhatmahPath = {

        studentId: data.studentId,

        sheikhId: data.sheikhId,

        qari: data.qari,

        rawi: data.rawi,

        tareeq: data.tareeq,

        pathDisplay: data.pathDisplay,

        qiraatType: data.currentMode,

        selectedQiraat: data.selectedQiraat || []

      };

      // فحص إذا كان هناك حفظ موحد لجلسة معلقة
      if (appState.pendingUnifiedKhatmahSave && appState.pendingUnifiedKhatmahSave.sessionPayload) {

        if (btn) btn.innerHTML = '⏳ جاري توثيق وحفظ الجلسة...';

        const sessionPayload = appState.pendingUnifiedKhatmahSave.sessionPayload;

        sessionPayload.sheikh_id = data.sheikhId;

        sessionPayload.qari = data.qari;

        sessionPayload.rawi = data.rawi;

        sessionPayload.tareeq = data.tareeq;

        sessionPayload.reading_mode = data.readingMode;

        const sessionRes = await fetch('/api/sessions', {

          method: 'POST',

          headers: { 'Content-Type': 'application/json' },

          body: JSON.stringify(sessionPayload)

        });

        if (sessionRes.status === 409) {

          const dupData = await sessionRes.json().catch(() => ({}));

          closeConfirmStudentPathModal();

          openDuplicateSessionWarningModal(dupData.detail);

          return;

        }

        if (!sessionRes.ok) {

          const errData = await sessionRes.json().catch(() => ({}));

          showToast(errData.detail || 'حدث خطأ أثناء حفظ الجلسة بعد تثبيت المسار', 'error');

          return;

        }

        closeConfirmStudentPathModal();

        appState.pendingUnifiedKhatmahSave = null;
        appState.activeKhatmahPath = null;
        appState.pendingRecitationChange = null;
        appState.pendingUnsavedAction = null;
        clearSessionFormDraft();
        clearSessionFormDirty();
        appState.activeAppointmentId = null;

        showToast('🎉 تم بنجاح اعتماد وتثبيت مسار القراءة والمقرئ وحفظ الجلسة الأولى للختمة المباركة!', 'success', 6000);

        if (typeof updateSessionPathBadge === 'function') {
          updateSessionPathBadge();
        }

        if (typeof loadRecentSessions === 'function') {
          await loadRecentSessions();
        }
        if (typeof loadGlobalStats === 'function') {
          await loadGlobalStats();
        }
        const curApptDate = document.getElementById('appointmentDateFilter')?.value;
        if (typeof loadAppointments === 'function') {
          await loadAppointments(curApptDate);
        }
        if (typeof loadStudentsList === 'function') {
          await loadStudentsList();
        }

        if (typeof resetSessionFormToInitialDefault === 'function') {
          await resetSessionFormToInitialDefault(false, true);
        }
        return;

      }

      closeConfirmStudentPathModal();

      showToast(`🎉 تم بنجاح اعتماد وتثبيت مسار القراءة والمقرئ (${data.sheikhName}) للطالب [${data.studentName}] طيلة ختمته هذه!`, 'success', 6000);

      

      // تحديث شارة المسار

      if (typeof updateSessionPathBadge === 'function') {

        updateSessionPathBadge();

      }

    } else {

      const err = await res.json().catch(() => ({}));

      showToast(err.detail || 'تعذر اعتماد وتثبيت المسار في قاعدة البيانات', 'error');

    }

  } catch (err) {

    console.error('Error confirming student path:', err);

    showToast('حدث خطأ في الاتصال بالخادم أثناء التثبيت', 'error');

  } finally {

    if (btn) {

      btn.disabled = false;

      btn.innerHTML = originalHtml;

    }

  }

}

window.openConfirmStudentPathModal = openConfirmStudentPathModal;

window.closeConfirmStudentPathModal = closeConfirmStudentPathModal;

window.executeConfirmStudentPath = executeConfirmStudentPath;

/* ==========================================================================

   إجراء اعتذار الشيخ والغياب الجماعي لطلاب الأسبوع بأمر واحد

   ========================================================================== */

let sheikhApologyState = {

  reasons: [],

  preview: null,

  isManagementOpen: false,

  selectedSheikhId: null

};

async function populateSheikhApologySheikhSelect() {

  const select = document.getElementById('sheikhApologySheikhSelect');

  if (!select) return;

  let sheikhs = appState.sheikhs || [];

  if (!sheikhs || sheikhs.length === 0) {

    try {

      const res = await fetch('/api/sheikhs');

      if (res.ok) {

        sheikhs = await res.json();

        appState.sheikhs = sheikhs;

      }

    } catch (e) {

      console.error('Error fetching sheikhs:', e);

    }

  }

  const activeSheikhs = (sheikhs || []).filter(s => s.is_active !== 0);

  select.innerHTML = '';

  if (activeSheikhs.length === 0) {

    const opt = document.createElement('option');

    opt.value = '';

    opt.textContent = 'لا يوجد مشايخ مسجلون حالياً';

    select.appendChild(opt);

    return;

  }

  // تحديد الشيخ المفضل أو النشط حالياً

  const prefSheikhId = appState.activeSheikhId || activeSheikhs[0].id;

  activeSheikhs.forEach(sh => {

    const opt = document.createElement('option');

    opt.value = sh.id;

    const title = sh.title_kunya ? (sh.title_kunya + ' ') : '';

    opt.textContent = `فضيلة المقرئ: ${title}${sh.name}`;

    if (String(sh.id) === String(prefSheikhId)) {

      opt.selected = true;

      sheikhApologyState.selectedSheikhId = sh.id;

    }

    select.appendChild(opt);

  });

  if (!sheikhApologyState.selectedSheikhId && activeSheikhs.length > 0) {

    sheikhApologyState.selectedSheikhId = activeSheikhs[0].id;

  }

}

async function onSheikhApologySheikhChanged() {

  const select = document.getElementById('sheikhApologySheikhSelect');

  const sheikhId = select ? parseInt(select.value) : null;

  sheikhApologyState.selectedSheikhId = sheikhId;

  await loadSheikhBatchPreview(sheikhId);

}

async function openSheikhBatchApologyModal() {

  const modal = document.getElementById('sheikhBatchApologyModal');

  if (!modal) return;

  modal.classList.add('active');

  // إخفاء لوحة إدارة الأعذار في البداية

  const mgmtCard = document.getElementById('sheikhExcusesMgmtCard');

  if (mgmtCard) mgmtCard.style.display = 'none';

  sheikhApologyState.isManagementOpen = false;

  const toggleBtn = document.getElementById('btnToggleExcuseMgmt');

  if (toggleBtn) toggleBtn.textContent = '⚙️ إدارة وتعديل الأعذار (إضافة / حذف)';

  const newExcuseInput = document.getElementById('inputNewSheikhExcuse');

  if (newExcuseInput) newExcuseInput.value = '';

  // 1. تعبئة قائمة المشايخ وتحديد الشيخ النشط

  await populateSheikhApologySheikhSelect();

  // 2. تحميل الأعذار المعتمدة

  await loadSheikhAbsenceReasons();

  // 3. تحميل المعاينة الحية لطلاب هذا الشيخ حصراً

  const select = document.getElementById('sheikhApologySheikhSelect');

  const currentSheikhId = select && select.value ? parseInt(select.value) : sheikhApologyState.selectedSheikhId;

  await loadSheikhBatchPreview(currentSheikhId);

}

function closeSheikhBatchApologyModal() {

  const modal = document.getElementById('sheikhBatchApologyModal');

  if (modal) modal.classList.remove('active');

}

async function loadSheikhAbsenceReasons(selectedText = null) {

  const select = document.getElementById('sheikhAbsenceReasonSelect');

  const itemsList = document.getElementById('sheikhExcusesItemsList');

  if (!select) return;

  try {

    const res = await fetch('/api/absence-reasons/sheikh');

    if (!res.ok) throw new Error('فشل جلب الأعذار');

    const reasons = await res.json();

    sheikhApologyState.reasons = reasons;

    select.innerHTML = '';

    if (!reasons || reasons.length === 0) {

      const opt = document.createElement('option');

      opt.value = 'اعتذار من فضيلة الشيخ المقرئ لظرف طارئ';

      opt.textContent = 'اعتذار من فضيلة الشيخ المقرئ لظرف طارئ (افتراضي)';

      select.appendChild(opt);

    } else {

      reasons.forEach(r => {

        const opt = document.createElement('option');

        opt.value = r.reason_text;

        opt.textContent = r.reason_text + (r.is_common ? ' ★' : '');

        if (selectedText && r.reason_text === selectedText) {

          opt.selected = true;

        }

        select.appendChild(opt);

      });

    }

    // تعبئة لوحة إدارة الأعذار

    if (itemsList) {

      itemsList.innerHTML = '';

      if (!reasons || reasons.length === 0) {

        itemsList.innerHTML = '<span style="color: #94a3b8; font-size: 0.8rem; text-align: center; padding: 4px;">لا توجد أعذار مسجلة حالياً.</span>';

      } else {

        reasons.forEach(r => {

          const row = document.createElement('div');

          row.className = 'sheikh-excuse-item-row';

          row.innerHTML = `

            <span style="font-weight: 500;">${escapeHtml(r.reason_text)}</span>

            <button type="button" class="btn-delete-excuse" title="حذف هذا العذر من القائمة" onclick="deleteSheikhExcuse(${r.id}, '${escapeHtml(r.reason_text)}')">

              🗑️

            </button>

          `;

          itemsList.appendChild(row);

        });

      }

    }

  } catch (err) {

    console.error('Error loading sheikh absence reasons:', err);

    if (typeof showToast === 'function') showToast('تعذر تحميل قائمة أعذار المقرئ', 'error');

  }

}

async function loadSheikhBatchPreview(sheikhId = null) {

  const excuseCountElem = document.getElementById('sheikhStatToExcuseCount');

  const protectedCountElem = document.getElementById('sheikhStatProtectedCount');

  const listContainer = document.getElementById('sheikhPreviewListContainer');

  const execBtn = document.getElementById('btnExecuteSheikhApology');

  if (!sheikhId) {

    const select = document.getElementById('sheikhApologySheikhSelect');

    if (select && select.value) {

      sheikhId = parseInt(select.value);

    }

  }

  let url = '/api/sessions/batch-sheikh-apology/preview';

  if (sheikhId) {

    url += `?sheikh_id=${sheikhId}`;

  }

  try {

    const res = await fetch(url);

    if (!res.ok) throw new Error('فشل جلب المعاينة');

    const data = await res.json();

    sheikhApologyState.preview = data;

    const toExcuseCount = data.to_excuse_count || 0;

    const protectedCount = data.protected_count || 0;

    const sheikhName = data.sheikh_name ? `لطلاب (${data.sheikh_name})` : '';

    if (excuseCountElem) excuseCountElem.textContent = toExcuseCount;

    if (protectedCountElem) protectedCountElem.textContent = protectedCount;

    if (execBtn) {

      if (toExcuseCount === 0) {

        execBtn.disabled = true;

        execBtn.innerHTML = `⚡ لا يوجد طلاب مستحقون للعذر اليوم ${sheikhName}`;

        execBtn.style.opacity = '0.6';

      } else {

        execBtn.disabled = false;

        execBtn.innerHTML = `⚡ تطبيق الغياب بعذر على (${toExcuseCount}) من طلاب الشيخ بأمر واحد`;

        execBtn.style.opacity = '1';

      }

    }

    if (listContainer) {

      listContainer.innerHTML = '';

      const toExcuseList = data.to_excuse_students || [];

      const protectedList = data.protected_students || [];

      if (toExcuseList.length === 0 && protectedList.length === 0) {

        listContainer.innerHTML = `<span style="color: #64748b; font-size: 0.8rem; padding: 4px;">لا يوجد طلاب نشطون مسندون لهذا الشيخ سجلوا حضوراً بالأسبوع الأخير.</span>`;

      } else {

        toExcuseList.forEach(s => {

          const item = document.createElement('div');

          item.style.cssText = 'display: flex; justify-content: space-between; align-items: center; padding: 4px 8px; background: #eff6ff; border-radius: 4px; border-right: 3px solid #3b82f6;';

          item.innerHTML = `

            <span><strong>[${escapeHtml(s.student_number || '')}]</strong> ${escapeHtml(s.name)}</span>

            <span style="font-size: 0.74rem; background: #dbeafe; color: #1e40af; padding: 2px 6px; border-radius: 4px; font-weight: 700;">

              ${s.action === 'update' ? 'تحديث عذر' : 'تسجيل عذر'}

            </span>

          `;

          listContainer.appendChild(item);

        });

        protectedList.forEach(s => {

          const item = document.createElement('div');

          item.style.cssText = 'display: flex; justify-content: space-between; align-items: center; padding: 4px 8px; background: #ecfdf5; border-radius: 4px; border-right: 3px solid #10b981;';

          item.innerHTML = `

            <span><strong>[${escapeHtml(s.student_number || '')}]</strong> ${escapeHtml(s.name)}</span>

            <span style="font-size: 0.74rem; background: #d1fae5; color: #065f46; padding: 2px 6px; border-radius: 4px; font-weight: 700;">

              قرأ اليوم (محمي 100%)

            </span>

          `;

          listContainer.appendChild(item);

        });

      }

    }

  } catch (err) {

    console.error('Error loading sheikh batch preview:', err);

  }

}

function toggleSheikhExcuseManagement() {

  const card = document.getElementById('sheikhExcusesMgmtCard');

  const btn = document.getElementById('btnToggleExcuseMgmt');

  if (!card) return;

  sheikhApologyState.isManagementOpen = !sheikhApologyState.isManagementOpen;

  if (sheikhApologyState.isManagementOpen) {

    card.style.display = 'block';

    if (btn) btn.textContent = 'إخفاء لوحة إدارة الأعذار 🔼';

    const inp = document.getElementById('inputNewSheikhExcuse');

    if (inp) inp.focus();

  } else {

    card.style.display = 'none';

    if (btn) btn.textContent = '⚙️ إدارة وتعديل الأعذار (إضافة / حذف)';

  }

}

async function addCustomSheikhExcuse() {

  const input = document.getElementById('inputNewSheikhExcuse');

  if (!input) return;

  const reasonText = input.value.trim();

  if (!reasonText) {

    if (typeof showToast === 'function') showToast('يرجى كتابة نص العذر أولاً', 'warning');

    input.focus();

    return;

  }

  try {

    const res = await fetch('/api/absence-reasons/sheikh', {

      method: 'POST',

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify({ reason_text: reasonText })

    });

    if (!res.ok) {

      const err = await res.json().catch(() => ({}));

      throw new Error(err.detail || 'تعذر إضافة العذر');

    }

    const data = await res.json();

    if (typeof showToast === 'function') showToast(data.message || 'تمت إضافة العذر بنجاح', 'success');

    input.value = '';

    await loadSheikhAbsenceReasons(reasonText);

  } catch (err) {

    console.error('Error adding sheikh excuse:', err);

    if (typeof showToast === 'function') showToast(err.message || 'تعذر حفظ العذر الجديد', 'error');

  }

}

async function deleteSheikhExcuse(id, text) {

  if (!confirm(`هل أنت متأكد من حذف هذا العذر من القائمة:\n"${text}"؟`)) {

    return;

  }

  try {

    const res = await fetch(`/api/absence-reasons/sheikh/${id}`, {

      method: 'DELETE'

    });

    if (!res.ok) {

      const err = await res.json().catch(() => ({}));

      throw new Error(err.detail || 'تعذر حذف العذر');

    }

    const data = await res.json();

    if (typeof showToast === 'function') showToast(data.message || 'تم حذف العذر بنجاح', 'success');

    await loadSheikhAbsenceReasons();

  } catch (err) {

    console.error('Error deleting sheikh excuse:', err);

    if (typeof showToast === 'function') showToast(err.message || 'تعذر حذف العذر', 'error');

  }

}

async function executeSheikhBatchApology() {

  const sheikhSelect = document.getElementById('sheikhApologySheikhSelect');

  const sheikhId = sheikhSelect && sheikhSelect.value ? parseInt(sheikhSelect.value) : null;

  const sheikhName = sheikhSelect && sheikhSelect.selectedIndex >= 0 ? sheikhSelect.options[sheikhSelect.selectedIndex].textContent : 'الشيخ المحدد';

  if (!sheikhId) {

    if (typeof showToast === 'function') showToast('يرجى اختيار فضيلة الشيخ المقرئ أولاً', 'warning');

    return;

  }

  const select = document.getElementById('sheikhAbsenceReasonSelect');

  const excuseText = select ? select.value.trim() : '';

  if (!excuseText) {

    if (typeof showToast === 'function') showToast('يرجى اختيار عذر الغياب من القائمة المنسدلة', 'warning');

    return;

  }

  const preview = sheikhApologyState.preview;

  const count = preview ? preview.to_excuse_count : 0;

  const protectedCount = preview ? preview.protected_count : 0;

  if (count === 0) {

    if (typeof showToast === 'function') showToast(`لا يوجد طلاب مؤهلون لرصد العذر اليوم لـ ${sheikhName}`, 'info');

    return;

  }

  const confirmMsg = `تأكيد عزل النطاق ورصد العذر الدفعي:\n\n` +

    `هل أنت متأكد من منح غياب بعذر لجميع طلاب ${sheikhName} النشطين (${count} طالب) بالأسبوع الأخير بأمر واحد؟\n\n` +

    `• سبب العذر: "${excuseText}"\n` +

    `• الطلاب المحميون (قرؤوا اليوم ولن يُمسوا): ${protectedCount} طالب.\n` +

    `• تنبيه حاسم: هذا الإجراء معزول 100% ولا يمس أي طالب تابع للمشايخ الآخرين.\n\n` +

    `اضغط موافق للتنفيذ فوراً.`;

  if (!confirm(confirmMsg)) {

    return;

  }

  const btn = document.getElementById('btnExecuteSheikhApology');

  let originalHtml = '';

  if (btn) {

    originalHtml = btn.innerHTML;

    btn.disabled = true;

    btn.innerHTML = '⏳ جاري تنفيذ الإجراء وحفظ السجلات...';

  }

  try {

    const res = await fetch('/api/sessions/batch-sheikh-apology', {

      method: 'POST',

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify({

        absence_reason: excuseText,

        days_window: 7,

        sheikh_id: sheikhId

      })

    });

    if (!res.ok) {

      const err = await res.json().catch(() => ({}));

      throw new Error(err.detail || 'تعذر تنفيذ الإجراء');

    }

    const result = await res.json();

    if (typeof showToast === 'function') showToast(result.message || 'تم بنجاح رصد غياب بعذر لطلاب الشيخ بأمر واحد', 'success', 6000);

    closeSheikhBatchApologyModal();

    // تحديث الإحصائيات والجداول

    if (typeof loadGlobalStats === 'function') loadGlobalStats();

    if (typeof loadStudents === 'function') loadStudents();

    if (typeof loadSessions === 'function') loadSessions();

  } catch (err) {

    console.error('Error executing sheikh batch apology:', err);

    if (typeof showToast === 'function') showToast(err.message || 'حدث خطأ أثناء تنفيذ الإجراء الدفعي', 'error');

  } finally {

    if (btn) {

      btn.disabled = false;

      btn.innerHTML = originalHtml;

    }

  }

}

window.openSheikhBatchApologyModal = openSheikhBatchApologyModal;

window.closeSheikhBatchApologyModal = closeSheikhBatchApologyModal;

window.loadSheikhAbsenceReasons = loadSheikhAbsenceReasons;

window.loadSheikhBatchPreview = loadSheikhBatchPreview;

window.onSheikhApologySheikhChanged = onSheikhApologySheikhChanged;

window.toggleSheikhExcuseManagement = toggleSheikhExcuseManagement;

window.addCustomSheikhExcuse = addCustomSheikhExcuse;

window.deleteSheikhExcuse = deleteSheikhExcuse;

window.executeSheikhBatchApology = executeSheikhBatchApology;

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

    // مزامنة شريط تنقل كلمات الآية للقسم المكبر إن كان نشطاً مع الآية الجديدة
    const activeWordNav = document.querySelector('.albahes-section-maximized .albahes-maximized-word-nav');
    if (activeWordNav && data.words && data.words.length > 0) {
      const wordsLen = data.words.length;
      const firstWord = data.words[0];
      const safeEsc = (s) => typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));

      // تحديث الزر الرئيسي للمستطيل المخصص
      const triggerWord = activeWordNav.querySelector('.trigger-word-side');
      const triggerCount = activeWordNav.querySelector('.trigger-count-side');
      if (triggerWord && firstWord) {
        triggerWord.textContent = `1. ${firstWord.text}`;
      }
      if (triggerCount) {
        triggerCount.innerHTML = `(1 من ${wordsLen}) <span class="trigger-caret">▼</span>`;
      }

      // إعادة بناء عناصر عامود القائمة المنسدلة للآية الجديدة مع محاذاة الطرفين
      const menuEl = activeWordNav.querySelector('.albahes-custom-word-menu');
      if (menuEl) {
        menuEl.innerHTML = data.words.map((w, idx) => `
          <div class="albahes-custom-word-item ${idx === 0 ? 'active' : ''}" data-idx="${idx}" title="انقر لاختيار هذه الكلمة">
            <span class="item-word-side">${idx + 1}. ${safeEsc(w.text)}</span>
            <span class="item-count-side">(${idx + 1} من ${wordsLen})</span>
          </div>
        `).join('');

        menuEl.querySelectorAll('.albahes-custom-word-item').forEach(item => {
          item.addEventListener('click', (e) => {
            e.stopPropagation();
            const targetIdx = parseInt(item.getAttribute('data-idx'), 10);
            menuEl.style.display = 'none';
            if (!isNaN(targetIdx) && typeof selectAlbahesWord === 'function') {
              selectAlbahesWord(targetIdx);
            }
          });
        });
      }

      const wordSelect = activeWordNav.querySelector('.albahes-maximized-word-select');
      if (wordSelect) {
        wordSelect.innerHTML = data.words.map((w, idx) => `<option value="${idx}" ${idx === 0 ? 'selected' : ''}>${idx + 1}. ${safeEsc(w.text)} (${idx + 1} من ${data.words.length})</option>`).join('');
        wordSelect.value = 0;
      }
      const prevWordBtn = activeWordNav.querySelector('.btn-albahes-word-prev');
      const nextWordBtn = activeWordNav.querySelector('.btn-albahes-word-next');
      if (prevWordBtn) prevWordBtn.disabled = true;
      if (nextWordBtn) nextWordBtn.disabled = data.words.length <= 1;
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

  // تفعيل الشريحة
  document.querySelectorAll('.albahes-word-chip').forEach((chip, i) => {
    chip.classList.toggle('active', i === idx);
  });

  // مزامنة شريط تنقل كلمات الآية للقسم المكبر إن كان نشطاً
  const activeWordNav = document.querySelector('.albahes-section-maximized .albahes-maximized-word-nav');
  if (activeWordNav) {
    const wordsLen = (data && data.words) ? data.words.length : 0;
    const curWord = (data && data.words && data.words[idx]) ? data.words[idx] : null;

    // تحديث الزر الرئيسي للمستطيل المخصص
    const triggerWord = activeWordNav.querySelector('.trigger-word-side');
    const triggerCount = activeWordNav.querySelector('.trigger-count-side');
    if (triggerWord && curWord) {
      triggerWord.textContent = `${idx + 1}. ${curWord.text}`;
    }
    if (triggerCount) {
      triggerCount.innerHTML = `(${idx + 1} من ${wordsLen}) <span class="trigger-caret">▼</span>`;
    }

    // تحديث العنصر النشط في عامود القائمة المنسدلة
    const menuEl = activeWordNav.querySelector('.albahes-custom-word-menu');
    if (menuEl) {
      menuEl.querySelectorAll('.albahes-custom-word-item').forEach(item => {
        const itemIdx = parseInt(item.getAttribute('data-idx'), 10);
        item.classList.toggle('active', itemIdx === idx);
      });
    }

    const wordSelect = activeWordNav.querySelector('.albahes-maximized-word-select');
    if (wordSelect && wordSelect.value != idx) {
      wordSelect.value = idx;
    }
    const prevWordBtn = activeWordNav.querySelector('.btn-albahes-word-prev');
    const nextWordBtn = activeWordNav.querySelector('.btn-albahes-word-next');
    if (prevWordBtn) {
      prevWordBtn.disabled = (idx <= 0);
    }
    if (nextWordBtn) {
      nextWordBtn.disabled = (idx >= wordsLen - 1);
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

    const res = await fetch(`/api/albahes/search?q=${encodeURIComponent(query)}&limit=15`);

    const data = await res.json();

    if (!data.results || data.results.length === 0) {

      resultsContainer.innerHTML = '<div style="color:#94a3b8; padding:0.4rem;">لا توجد نتائج مطابقة لبحثك.</div>';

      return;

    }

    resultsContainer.innerHTML = data.results.map(r => `

      <div class="albahes-search-item" onclick="onSelectAlbahesSearchResult(${r.surah_no}, ${r.ayah_no})">

        <span style="display: flex; align-items: baseline; gap: 0.5rem; flex-wrap: wrap;">

          <span style="color: var(--gold-accent); font-weight: 700; white-space: nowrap;">📖 ${escapeHtml(r.surah_name)} <span style="font-size: 0.78rem; opacity: 0.85;">(${r.ayah_no})</span></span>

          <span class="font-quran-read" style="font-size: 1.05rem; line-height: 1.5;">${escapeHtml(r.text)}</span>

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

  // إزالة شريط تنقل كلمات الآية إن وُجد واستعادة ترويسة العنوان الأصلية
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

  // استخراج عنوان القسم للعرض في الشريط الطافي
  let sectionTitle = 'القسم المختار';
  const titleEl = sectionEl.querySelector('.albahes-card-title, .albahes-tajweed-title, .albahes-extra-title, .albahes-verse-hint');
  if (titleEl) {
    sectionTitle = titleEl.innerText.replace(/[⛶🗗🔍💡🎙️🔬⚖️📊📐📜🎯]/g, '').trim();
    if (sectionTitle.length > 50) sectionTitle = sectionTitle.slice(0, 47) + '...';
  } else if (sectionEl.classList.contains('albahes-verse-box')) {
    sectionTitle = 'الآية الكريمة والكلمات التفاعلية';
  } else if (sectionEl.classList.contains('albahes-tafsir-section')) {
    sectionTitle = 'مكتبة أمهات كتب التفسير';
  }

  // تهيئة مضاعف الخط للقسم المكبر بمقياس القراءة الحالي
  sectionEl.style.setProperty('--albahes-zoom-multiplier', albahesReaderScale.toString());
  sectionEl.style.setProperty('--albahes-reader-scale', albahesReaderScale.toString());

  // إنشاء شريط الترويسة الطافي المدمج
  const mainSurahSelect = document.getElementById('albahesSurahSelect');
  const mainAyahSelect = document.getElementById('albahesAyahSelect');
  const curSurah = albahesState.currentSurah || (mainSurahSelect ? mainSurahSelect.value : '1');
  const curAyah = albahesState.currentAyah || (mainAyahSelect ? mainAyahSelect.value : '1');

  const toolbar = document.createElement('div');
  toolbar.className = 'albahes-maximized-toolbar';
  toolbar.innerHTML = `
    <div class="albahes-maximized-title-badge">
      <span>🔍</span>
      <span>${typeof escapeHtml === 'function' ? escapeHtml(sectionTitle) : sectionTitle}</span>
    </div>

    <!-- شريط تغيير السورة والآية المدمج دائماً في وضع التكبير الشامل لجميع الأعمدة -->
    <div class="albahes-maximized-nav-wrap" title="تغيير السورة والآية مباشرة في وضع التكبير">
      <select class="albahes-maximized-select albahes-maximized-surah-select" title="اختيار السورة">
        ${mainSurahSelect ? mainSurahSelect.innerHTML : ''}
      </select>
      <select class="albahes-maximized-select albahes-maximized-ayah-select" title="اختيار رقم الآية">
        ${mainAyahSelect ? mainAyahSelect.innerHTML : ''}
      </select>
      <button type="button" class="btn-albahes-maximized-step btn-albahes-prev-step" title="الآية السابقة">◀ السابق</button>
      <button type="button" class="btn-albahes-maximized-step btn-albahes-next-step" title="الآية التالية">التالي ▶</button>
    </div>

    <!-- كتلة التحكم الموحدة: أدوات الخط مباشرة بجانب زر الإغلاق X -->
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

      <button type="button" class="btn-albahes-maximized-close" title="إغلاق واستعادة الحجم الطبيعي">
        &times;
      </button>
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

  // حقن شريط التنقل بين كلمات الآية في الجهة المقابلة لعنوان القسم دون استهلاك مساحة رأسية
  // يُستثنى قسم أحكام التجويد التطبيقية (#albahesTajweedBox) لأنه يخص الآية كاملة ولا فائدة من تنقل الكلمات فيه
  const isTajweedBox = sectionEl.id === 'albahesTajweedBox' || sectionEl.classList.contains('albahes-tajweed-box');
  const words = (albahesState.currentData && albahesState.currentData.words) ? albahesState.currentData.words : [];
  let headerEl = sectionEl.querySelector('.albahes-card-title, .albahes-extra-title, .albahes-tajweed-title');
  if (isTajweedBox && headerEl) {
    const oldWordNav = headerEl.querySelector('.albahes-maximized-word-nav');
    if (oldWordNav) oldWordNav.remove();
  }
  if (headerEl && words.length > 0 && !isTajweedBox) {
    // 1. تجميع عناصر العنوان الأصلية داخل مجموعة موحدة لمنع تشتتها
    let titleGroup = headerEl.querySelector('.albahes-card-title-group');
    if (!titleGroup) {
      titleGroup = document.createElement('div');
      titleGroup.className = 'albahes-card-title-group';
      const toMove = [];
      headerEl.childNodes.forEach(node => {
        if (node.nodeType === 1 && (node.classList.contains('albahes-card-expand-btn') || node.classList.contains('albahes-maximized-word-nav'))) {
          return;
        }
        toMove.push(node);
      });
      toMove.forEach(node => titleGroup.appendChild(node));
      headerEl.insertBefore(titleGroup, headerEl.firstChild);
    }

    // 2. إزالة أي شريط كلمات قديم
    const oldWordNav = headerEl.querySelector('.albahes-maximized-word-nav');
    if (oldWordNav) oldWordNav.remove();

    // 3. إنشاء شريط تنقل الكلمات في يسار سطر الترويسة مع عامود الكلمات الموزع للطرفين
    const currentWordIdx = typeof albahesState.selectedWordIndex === 'number' ? albahesState.selectedWordIndex : 0;
    const curWordObj = words[currentWordIdx] || words[0] || { text: '' };
    const wordNav = document.createElement('div');
    wordNav.className = 'albahes-maximized-word-nav';
    wordNav.title = 'التنقل المباشر بين كلمات الآية الكريمة المعروضة';
    const safeEsc = (s) => typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));

    wordNav.innerHTML = `
      <button type="button" class="btn-albahes-word-step btn-albahes-word-prev" title="الكلمة السابقة" ${currentWordIdx <= 0 ? 'disabled' : ''}>
        <span>◀</span>
        <span>السابقة</span>
      </button>

      <div class="albahes-custom-word-dropdown-wrap">
        <button type="button" class="albahes-custom-word-trigger" title="اختيار كلمة من كلمات الآية">
          <span class="trigger-word-side">${currentWordIdx + 1}. ${safeEsc(curWordObj.text)}</span>
          <span class="trigger-count-side">(${currentWordIdx + 1} من ${words.length}) <span class="trigger-caret">▼</span></span>
        </button>

        <div class="albahes-custom-word-menu" style="display: none;">
          ${words.map((w, idx) => `
            <div class="albahes-custom-word-item ${idx === currentWordIdx ? 'active' : ''}" data-idx="${idx}" title="انقر لاختيار هذه الكلمة">
              <span class="item-word-side">${idx + 1}. ${safeEsc(w.text)}</span>
              <span class="item-count-side">(${idx + 1} من ${words.length})</span>
            </div>
          `).join('')}
        </div>

        <select class="albahes-maximized-word-select" style="display: none;" title="اختيار كلمة">
          ${words.map((w, idx) => `<option value="${idx}" ${idx === currentWordIdx ? 'selected' : ''}>${idx + 1}. ${safeEsc(w.text)} (${idx + 1} من ${words.length})</option>`).join('')}
        </select>
      </div>

      <button type="button" class="btn-albahes-word-step btn-albahes-word-next" title="الكلمة التالية" ${currentWordIdx >= words.length - 1 ? 'disabled' : ''}>
        <span>التالية</span>
        <span>▶</span>
      </button>
    `;

    wordNav.addEventListener('click', (e) => e.stopPropagation());

    const triggerBtn = wordNav.querySelector('.albahes-custom-word-trigger');
    const menuEl = wordNav.querySelector('.albahes-custom-word-menu');
    const prevWordBtn = wordNav.querySelector('.btn-albahes-word-prev');
    const nextWordBtn = wordNav.querySelector('.btn-albahes-word-next');

    // فتح وإغلاق القائمة المنسدلة
    if (triggerBtn && menuEl) {
      triggerBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = menuEl.style.display !== 'none';
        document.querySelectorAll('.albahes-custom-word-menu').forEach(m => m.style.display = 'none');
        if (!isOpen) {
          menuEl.style.display = 'block';
          const activeItem = menuEl.querySelector('.albahes-custom-word-item.active');
          if (activeItem) {
            activeItem.scrollIntoView({ block: 'nearest' });
          }
        }
      });
    }

    // ربط نقر عناصر القائمة المنسدلة
    if (menuEl) {
      menuEl.querySelectorAll('.albahes-custom-word-item').forEach(item => {
        item.addEventListener('click', (e) => {
          e.stopPropagation();
          const targetIdx = parseInt(item.getAttribute('data-idx'), 10);
          menuEl.style.display = 'none';
          if (!isNaN(targetIdx) && typeof selectAlbahesWord === 'function') {
            selectAlbahesWord(targetIdx);
          }
        });
      });
    }

    if (prevWordBtn) {
      prevWordBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (menuEl) menuEl.style.display = 'none';
        const curIdx = typeof albahesState.selectedWordIndex === 'number' ? albahesState.selectedWordIndex : 0;
        if (curIdx > 0 && typeof selectAlbahesWord === 'function') {
          selectAlbahesWord(curIdx - 1);
        }
      });
    }

    if (nextWordBtn) {
      nextWordBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (menuEl) menuEl.style.display = 'none';
        const curIdx = typeof albahesState.selectedWordIndex === 'number' ? albahesState.selectedWordIndex : 0;
        if (curIdx < words.length - 1 && typeof selectAlbahesWord === 'function') {
          selectAlbahesWord(curIdx + 1);
        }
      });
    }

    // إغلاق القائمة عند النقر خارجها في أي مكان
    document.addEventListener('click', (e) => {
      if (!wordNav.contains(e.target)) {
        if (menuEl) menuEl.style.display = 'none';
      }
    });

    headerEl.appendChild(wordNav);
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
    '.albahes-verse-box, #albahesTajweedBox, .albahes-detail-card, .albahes-tafsir-section, .albahes-extra-box'
  );

  targetSections.forEach(sec => {
    // 1. تحديد عنصر الترويسة لكل قسم
    let headerEl = sec.querySelector('.albahes-card-title, .albahes-tajweed-title, .albahes-extra-title');
    if (!headerEl && sec.classList.contains('albahes-verse-box')) {
      headerEl = sec.querySelector('.albahes-verse-hint');
    }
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

        // حماية الأدوات التفاعلية (أزرار، حقول، شرائح، خطوط، وقوائم الكلمات المنسدلة...)
        if (e.target.closest('button, select, input, a, textarea, .albahes-word-chip, .albahes-tab-btn, .btn-albahes-action, .albahes-typography-toolbar, .albahes-size-controls, .albahes-font-control, .albahes-tafsir-body, .albahes-card-content, .albahes-extra-content, .albahes-tajweed-content, .albahes-words-wrap, .albahes-custom-word-dropdown-wrap, .albahes-custom-word-menu, .albahes-custom-word-item')) {
          return;
        }

        // إذا كان النقر على ترويسة القسم
        const trigger = e.target.closest('.albahes-expand-trigger, .albahes-card-title, .albahes-tajweed-title, .albahes-extra-title, .albahes-verse-hint');
        if (trigger) {
          const sec = trigger.closest('.albahes-verse-box, #albahesTajweedBox, .albahes-detail-card, .albahes-tafsir-section, .albahes-extra-box');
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

// =====================================================================

// نظام إدارة التقويم والعطلات الأسبوعية وإجازات المشايخ (Calendar & Holidays)

// =====================================================================

const SCHEDULE_DAYS = [

  { id: 5, name: 'السبت' },

  { id: 6, name: 'الأحد' },

  { id: 0, name: 'الإثنين' },

  { id: 1, name: 'الثلاثاء' },

  { id: 2, name: 'الأربعاء' },

  { id: 3, name: 'الخميس' },

  { id: 4, name: 'الجمعة' }

];

const TRACK_CATEGORY_ICONS = {

  'adults': '🎓',

  'kids': '🧒',

  'women': '🧕',

  'special': '⭐',

  'general': '🌐'

};

let scheduleState = {

  globalConfig: null,

  sheikhConfigs: [],

  sheikhTracks: [],

  currentScope: 'global',

  currentTrackId: null,

  currentOffDays: [5, 6],

  currentWorkDays: [0, 2, 4],

  requireWeeklyActivity: 1

};

async function openScheduleHolidaysModal() {

  const modal = document.getElementById('scheduleHolidaysModal');

  if (!modal) return;

  modal.style.display = 'flex';

  

  const grantDateInput = document.getElementById('holidayGrantDate');

  if (grantDateInput && !grantDateInput.value) {

    const today = new Date().toISOString().split('T')[0];

    grantDateInput.value = today;

  }

  

  // مزامنة نطاق التقويم والعطلات تلقائياً مع المقرئ النشط
  if (appState.activeSheikhId) {
    scheduleState.currentScope = String(appState.activeSheikhId);
  } else {
    scheduleState.currentScope = 'global';
  }
  switchScheduleTab('workdays');

  await loadScheduleConfigs();

}

function closeScheduleHolidaysModal() {

  const modal = document.getElementById('scheduleHolidaysModal');

  if (modal) modal.style.display = 'none';

}

function switchScheduleTab(tabName) {

  const tabs = ['workdays', 'grant', 'log'];

  tabs.forEach(t => {

    const btn = document.getElementById('tabBtnSchedule' + t.charAt(0).toUpperCase() + t.slice(1));

    const content = document.getElementById('tabContentSchedule' + t.charAt(0).toUpperCase() + t.slice(1));

    if (btn) {

      if (t === tabName) btn.classList.add('active');

      else btn.classList.remove('active');

    }

    if (content) {

      content.style.display = (t === tabName) ? 'block' : 'none';

    }

  });

  if (tabName === 'grant') {

    updateHolidayPreview();

  } else if (tabName === 'log') {

    loadScheduleHolidaysLog();

  }

}

async function loadScheduleConfigs() {

  try {

    const [cfgRes, tracksRes] = await Promise.all([

      fetch('/api/schedule/config'),

      fetch('/api/sheikh-tracks')

    ]);

    const data = await cfgRes.json();

    const tracks = await tracksRes.json();

    if (!data.success) throw new Error(data.message || 'فشل تحميل بيانات الجدولة');

    

    scheduleState.globalConfig = data.global_config;

    scheduleState.sheikhConfigs = data.sheikh_configs || [];

    scheduleState.sheikhTracks = Array.isArray(tracks) ? tracks : (tracks.value || []);

    scheduleState.tracksDraft = {};

    scheduleState.sheikhTracks.forEach(t => {

      scheduleState.tracksDraft[t.id] = {

        id: t.id,

        track_name: t.track_name,

        track_category: t.track_category || 'adults',

        circle_type: t.circle_type || 'memorization',

        lesson_curriculum: t.lesson_curriculum || '',

        target_gender: t.target_gender || 'all',

        display_order: t.display_order || 0,

        target_period: t.target_period || '',

        notes: t.notes || '',

        work_days: Array.isArray(t.work_days) ? [...t.work_days] : [0, 2, 4],

        off_days: Array.isArray(t.off_days) ? [...t.off_days] : [1, 3, 5, 6],

        require_weekly_activity: t.require_weekly_activity !== undefined ? t.require_weekly_activity : 1,

        is_active: t.is_active !== undefined ? t.is_active : 1

      };

    });

    

    populateScheduleSheikhSelects();

    applyScheduleScopeData(scheduleState.currentScope);

  } catch (err) {

    console.error('Error loading schedule configs:', err);

    if (typeof showToast === 'function') showToast('تعذر تحميل إعدادات التقويم والعطلات', 'error');

  }

}


// =========================================================
// بطاقة النطاق الذكية للمقرئ المعتمد في نافذة التقويم والعطلات
// =========================================================
function renderScheduleScopeCard() {
  const container = document.getElementById('scheduleScopeCardContainer');
  if (!container) return;

  const activeShId = appState.activeSheikhId;
  const sheikhObj = activeShId ? (appState.sheikhs || []).find(s => s.id === activeShId) : null;
  const sheikhName = sheikhObj ? (sheikhObj.title_kunya ? `${sheikhObj.title_kunya} ${sheikhObj.name}` : sheikhObj.name) : 'المقرئ المعتمد';

  let tracksCount = 0;
  if (activeShId && scheduleState.sheikhTracks) {
    tracksCount = scheduleState.sheikhTracks.filter(t => t.sheikh_id === activeShId).length;
  }

  const curScope = scheduleState.currentScope || (activeShId ? String(activeShId) : 'global');

  if (activeShId && sheikhObj) {
    container.innerHTML = `
      <div style="background: linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%); border: 1.5px solid #a7f3d0; border-radius: 12px; padding: 1.1rem; box-shadow: 0 2px 6px rgba(16, 185, 129, 0.08);">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 0.75rem;">
          <div style="display: flex; align-items: center; gap: 0.6rem;">
            <span style="font-size: 1.6rem;">👳‍♂️</span>
            <div>
              <strong style="color: #065f46; font-size: 1.05rem; display: block;">👤 المقرئ المعتمد والمشرف على الحلقات والتقويم:</strong>
              <div style="display: flex; align-items: center; gap: 0.4rem; margin-top: 0.2rem; flex-wrap: wrap;">
                <span style="color: #047857; font-size: 0.95rem; font-weight: 700;">فضيلة الشيخ: ${sheikhName}</span>
                <span style="background: #d1fae5; color: #065f46; border: 1px solid #86efac; padding: 0.15rem 0.55rem; border-radius: 6px; font-size: 0.8rem; font-weight: 700;">${tracksCount} حلقات مسجلة</span>
                <span style="background: #fef3c7; color: #92400e; border: 1px solid #fde68a; padding: 0.15rem 0.55rem; border-radius: 6px; font-size: 0.78rem; font-weight: 600;">🔒 محدد من الشاشة الرئيسية</span>
              </div>
            </div>
          </div>
          <div style="display: flex; gap: 0.45rem; align-items: center;">
            <button type="button" class="btn btn-sm ${curScope !== 'global' ? 'btn-emerald' : 'btn-outline'}" onclick="switchScheduleScope('${activeShId}')" style="font-weight: 700; border-radius: 8px; padding: 0.45rem 0.85rem;">
              <span>👤 جدول وحلقات الشيخ</span>
            </button>
            <button type="button" class="btn btn-sm ${curScope === 'global' ? 'btn-primary' : 'btn-outline'}" onclick="switchScheduleScope('global')" style="font-weight: 700; border-radius: 8px; padding: 0.45rem 0.85rem;">
              <span>🌐 الإعداد العام للمقرأة</span>
            </button>
          </div>
        </div>
        <div style="font-size: 0.82rem; color: #047857; border-top: 1px dashed #6ee7b7; padding-top: 0.55rem; display: flex; align-items: center; gap: 0.4rem;">
          <span>✅</span>
          <span>هذا الجدول مخصص ومقترن تلقائياً بفضيلة الشيخ المختار في شاشة الإقراء («${sheikhName}»). تغيير المقرئ يتم حصراً من مستطيل المقرئ بالشاشة الأولى.</span>
        </div>
        <input type="hidden" id="scheduleSheikhSelect" value="${curScope}">
      </div>
    `;
  } else {
    container.innerHTML = `
      <div style="background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%); border: 1.5px solid #cbd5e1; border-radius: 12px; padding: 1.1rem; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 0.6rem;">
          <div style="display: flex; align-items: center; gap: 0.6rem;">
            <span style="font-size: 1.6rem;">🌐</span>
            <div>
              <strong style="color: #1e293b; font-size: 1.05rem; display: block;">🌐 نطاق التطبيق المعتمد حالياً:</strong>
              <span style="color: #475569; font-size: 0.95rem; font-weight: 700;">الإعداد العام المعتمد لكافة مقرأة التبيان</span>
            </div>
          </div>
          <span style="background: #e2e8f0; color: #334155; padding: 0.25rem 0.65rem; border-radius: 6px; font-size: 0.82rem; font-weight: 600;">نطاق عام شامل للمقرأة</span>
        </div>
        <div style="font-size: 0.83rem; color: #b45309; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 0.65rem 0.85rem; margin-top: 0.5rem; display: flex; align-items: center; gap: 0.5rem;">
          <span style="font-size: 1.1rem;">💡</span>
          <span><strong>تنبيه إرشادي:</strong> مستطيل المقرئ غير مفعّل في الشاشة الأولى. لتخصيص جدول وحلقات شيخ معين، يُرجى اختياره أولاً من مستطيل المقرئ في شاشة الإقراء الرئيسية.</span>
        </div>
        <input type="hidden" id="scheduleSheikhSelect" value="global">
      </div>
    `;
  }
}

function switchScheduleScope(scope) {
  scheduleState.currentScope = scope;
  const hiddenInput = document.getElementById('scheduleSheikhSelect');
  if (hiddenInput) hiddenInput.value = scope;
  if (typeof applyScheduleScopeData === 'function') {
    applyScheduleScopeData(scope);
  }
  renderScheduleScopeCard();
}
window.switchScheduleScope = switchScheduleScope;
window.renderScheduleScopeCard = renderScheduleScopeCard;

function populateScheduleSheikhSelects() {
  const selectGrant = document.getElementById('holidayGrantSheikhSelect');
  const activeShId = appState.activeSheikhId;
  const sheikhObj = activeShId ? (appState.sheikhs || []).find(s => s.id === activeShId) : null;

  if (activeShId && scheduleState.sheikhConfigs.some(s => s.sheikh_id == activeShId)) {
    scheduleState.currentScope = String(activeShId);
  } else if (!activeShId) {
    scheduleState.currentScope = 'global';
  }

  // رسم بطاقة النطاق الذكية
  renderScheduleScopeCard();

  // ضبط حقل النطاق في تبويب منح الإجازة الاستثنائية
  if (selectGrant) {
    let html = '<option value="global">🌐 كافة مقرأة التبيان (عطلة عامة شاملة لكافة المشايخ والطلاب)</option>';
    if (activeShId && sheikhObj) {
      const prefix = sheikhObj.title_kunya ? `${sheikhObj.title_kunya} ` : '';
      html += `<option value="${activeShId}">👤 فضيلة الشيخ: ${prefix}${sheikhObj.name} (المقرئ المعتمد)</option>`;
    }
    selectGrant.innerHTML = html;
    selectGrant.value = scheduleState.currentScope;
  }
}

function onScheduleSheikhChange() {

  const select = document.getElementById('scheduleSheikhSelect');

  if (!select) return;

  scheduleState.currentScope = select.value;

  scheduleState.currentTrackId = null; // reset track when sheikh changes

  applyScheduleScopeData(scheduleState.currentScope);

}

function applyScheduleScopeData(scope) {

  const helpEl = document.getElementById('scheduleScopeHelp');

  const tracksSection = document.getElementById('sheikhTracksSection');

  const trackDetailsCard = document.getElementById('trackDetailsCard');

  const notesInput = document.getElementById('scheduleNotesInput');

  const reqActCheckbox = document.getElementById('scheduleRequireWeeklyActivity');

  

  if (scope === 'global') {

    if (tracksSection) tracksSection.style.display = 'none';

    if (trackDetailsCard) trackDetailsCard.style.display = 'none';

    if (helpEl) helpEl.textContent = 'الإعداد العام يطبق على جميع الطلاب الذين ليس لديهم جدول خاص أو مسار مخصص.';

    

    const cfg = scheduleState.globalConfig;

    if (cfg) {

      scheduleState.currentOffDays = Array.isArray(cfg.off_days) ? [...cfg.off_days] : [5, 6];

      scheduleState.requireWeeklyActivity = (cfg.require_weekly_activity !== undefined) ? cfg.require_weekly_activity : 1;

      if (notesInput) notesInput.value = cfg.notes || '';

      if (reqActCheckbox) reqActCheckbox.checked = (scheduleState.requireWeeklyActivity === 1);

    }

    renderWeekdayPills();

  } else {

    // A specific sheikh is selected

    const sheikhId = parseInt(scope);

    const sheikhTracks = scheduleState.sheikhTracks.filter(t => t.sheikh_id === sheikhId);

    

    if (tracksSection) tracksSection.style.display = 'block';

    if (helpEl) helpEl.innerHTML = '<span style="color: #0d9488; font-weight: 700;">✅ يمكنك تخصيص أيام وقوانين كل حلقة لهذا الشيخ (كبار، صغار، نساء) أدناه.</span>';

    renderSheikhTrackBadges(sheikhTracks);

    // If no track selected, select the first one or sheikh general

    if (sheikhTracks.length > 0) {

      const activeTrack = scheduleState.currentTrackId ? sheikhTracks.find(t => t.id === scheduleState.currentTrackId) : sheikhTracks[0];

      selectSheikhTrack(activeTrack ? activeTrack.id : sheikhTracks[0].id);

    } else {

      if (trackDetailsCard) trackDetailsCard.style.display = 'none';

      const cfg = scheduleState.sheikhConfigs.find(s => s.sheikh_id === sheikhId);

      if (cfg) {

        scheduleState.currentOffDays = Array.isArray(cfg.off_days) ? [...cfg.off_days] : [5, 6];

        scheduleState.requireWeeklyActivity = (cfg.require_weekly_activity !== undefined) ? cfg.require_weekly_activity : 1;

        if (notesInput) notesInput.value = cfg.notes || '';

        if (reqActCheckbox) reqActCheckbox.checked = (scheduleState.requireWeeklyActivity === 1);

      }

      renderWeekdayPills();

    }

  }

}

function renderSheikhTrackBadges(tracks) {

  const container = document.getElementById('sheikhTrackBadgesList');

  if (!container) return;

  if (tracks.length === 0) {

    container.innerHTML = '<span style="color: #64748b; font-size: 0.85rem;">لا توجد حلقات مخصصة لهذا الشيخ بعد. اضغط على "+ إضافة حلقة جديدة" لإنشاء حلقات الكبار والصغار والنساء.</span>';

    return;

  }

  let html = '';

  tracks.forEach(t => {

    const icon = TRACK_CATEGORY_ICONS[t.track_category] || '📖';

    const isActive = (scheduleState.currentTrackId === t.id) ? 'active' : '';

    html += `

      <div class="sheikh-track-pill ${isActive}" onclick="selectSheikhTrack(${t.id})" title="اضغط لضبط أيام وقوانين هذه الجلسة">

        <span>${icon}</span>

        <span>${t.track_name}</span>

        <span class="track-badge-count">${t.student_count} طالب</span>

      </div>

    `;

  });

  container.innerHTML = html;

}

function captureCurrentTrackDraft() {

  if (!scheduleState.currentTrackId || !scheduleState.tracksDraft) return;

  const tId = scheduleState.currentTrackId;

  if (!scheduleState.tracksDraft[tId]) {

    const orig = (scheduleState.sheikhTracks || []).find(t => t.id === tId);

    if (!orig) return;

    scheduleState.tracksDraft[tId] = { ...orig };

  }

  const nameInput = document.getElementById('scheduleTrackNameInput');

  const catSelect = document.getElementById('scheduleTrackCategorySelect');

  const periodInput = document.getElementById('scheduleTrackPeriodInput');

  const circleTypeSelect = document.getElementById('scheduleTrackCircleTypeSelect');

  const genderSelect = document.getElementById('scheduleTrackGenderSelect');

  const curriculumInput = document.getElementById('scheduleTrackCurriculumInput');

  const notesInput = document.getElementById('scheduleNotesInput');

  const reqActCheckbox = document.getElementById('scheduleRequireWeeklyActivity');

  if (nameInput) scheduleState.tracksDraft[tId].track_name = nameInput.value.trim();

  if (catSelect) scheduleState.tracksDraft[tId].track_category = catSelect.value;

  if (periodInput) scheduleState.tracksDraft[tId].target_period = periodInput.value.trim();

  if (circleTypeSelect) scheduleState.tracksDraft[tId].circle_type = circleTypeSelect.value;

  if (genderSelect) scheduleState.tracksDraft[tId].target_gender = genderSelect.value;

  if (curriculumInput) scheduleState.tracksDraft[tId].lesson_curriculum = curriculumInput.value.trim();

  if (notesInput) scheduleState.tracksDraft[tId].notes = notesInput.value.trim();

  if (reqActCheckbox) scheduleState.tracksDraft[tId].require_weekly_activity = reqActCheckbox.checked ? 1 : 0;

  scheduleState.tracksDraft[tId].off_days = [...scheduleState.currentOffDays];

  scheduleState.tracksDraft[tId].work_days = [0, 1, 2, 3, 4, 5, 6].filter(d => !scheduleState.currentOffDays.includes(d));

}

function selectSheikhTrack(trackId) {

  // Capture current open track draft before switching

  captureCurrentTrackDraft();

  scheduleState.currentTrackId = trackId;

  const track = (scheduleState.tracksDraft && scheduleState.tracksDraft[trackId]) || (scheduleState.sheikhTracks || []).find(t => t.id === trackId);

  if (!track) return;

  // Highlight badge

  const pills = document.querySelectorAll('.sheikh-track-pill');

  pills.forEach(p => p.classList.remove('active'));

  const currentPill = Array.from(pills).find(p => p.textContent.includes(track.track_name));

  if (currentPill) currentPill.classList.add('active');

  // Fill track details card

  const trackDetailsCard = document.getElementById('trackDetailsCard');

  if (trackDetailsCard) trackDetailsCard.style.display = 'block';

  // Update header toolbar in card

  const trackHeaderIcon = document.getElementById('trackHeaderIcon');

  const trackHeaderTitle = document.getElementById('trackHeaderTitle');

  const trackHeaderStudentCount = document.getElementById('trackHeaderStudentCount');

  if (trackHeaderIcon) trackHeaderIcon.textContent = TRACK_CATEGORY_ICONS[track.track_category] || '📖';

  if (trackHeaderTitle) trackHeaderTitle.textContent = track.track_name;

  if (trackHeaderStudentCount) trackHeaderStudentCount.textContent = `${track.student_count || 0} طالب`;

  const nameInput = document.getElementById('scheduleTrackNameInput');

  const catSelect = document.getElementById('scheduleTrackCategorySelect');

  const periodInput = document.getElementById('scheduleTrackPeriodInput');

  const circleTypeSelect = document.getElementById('scheduleTrackCircleTypeSelect');

  const genderSelect = document.getElementById('scheduleTrackGenderSelect');

  const curriculumInput = document.getElementById('scheduleTrackCurriculumInput');

  const notesInput = document.getElementById('scheduleNotesInput');

  const reqActCheckbox = document.getElementById('scheduleRequireWeeklyActivity');

  if (nameInput) nameInput.value = track.track_name || '';

  if (catSelect) catSelect.value = track.track_category || 'adults';

  if (periodInput) periodInput.value = track.target_period || '';

  if (circleTypeSelect) circleTypeSelect.value = track.circle_type || 'memorization';

  if (genderSelect) genderSelect.value = track.target_gender || 'all';

  if (curriculumInput) curriculumInput.value = track.lesson_curriculum || '';

  if (notesInput) notesInput.value = track.notes || '';

  if (reqActCheckbox) reqActCheckbox.checked = (track.require_weekly_activity === 1);

  scheduleState.currentOffDays = Array.isArray(track.off_days) ? [...track.off_days] : [1, 3, 5, 6];

  scheduleState.requireWeeklyActivity = track.require_weekly_activity;

  renderWeekdayPills();

}

function renderWeekdayPills() {

  const container = document.getElementById('weekdayPillsSelector');

  if (!container) return;

  let html = '';

  SCHEDULE_DAYS.forEach(d => {

    const isOff = scheduleState.currentOffDays.includes(d.id);

    const pillClass = isOff ? 'weekday-pill is-offday' : 'weekday-pill is-workday';

    const statusText = isOff ? '🏖️ عطلة رسمية' : '📖 يوم تسميع';

    const icon = isOff ? '⏸️' : '▶️';

    html += `

      <div class="${pillClass}" onclick="toggleWeekday(${d.id})" title="اضغط لتبديل الحالة بين عطلة ويوم تسميع">

        <span style="font-size: 1.1rem; margin-bottom: 0.15rem;">${icon}</span>

        <span class="day-name">${d.name}</span>

        <span class="day-status">${statusText}</span>

      </div>

    `;

  });

  container.innerHTML = html;

  updateScheduleSummaryBadge();

}

function toggleWeekday(dayId) {

  const idx = scheduleState.currentOffDays.indexOf(dayId);

  if (idx > -1) {

    scheduleState.currentOffDays.splice(idx, 1);

  } else {

    if (scheduleState.currentOffDays.length >= 6) {

      if (typeof showToast === 'function') showToast('يجب إبقاء يوم عمل وتسميع واحد على الأقل في الأسبوع', 'warning');

      return;

    }

    scheduleState.currentOffDays.push(dayId);

    scheduleState.currentOffDays.sort((a, b) => a - b);

  }

  renderWeekdayPills();

}

function updateScheduleSummaryBadge() {

  const badge = document.getElementById('scheduleSummaryBadge');

  if (!badge) return;

  const offNames = SCHEDULE_DAYS.filter(d => scheduleState.currentOffDays.includes(d.id)).map(d => d.name);

  const workNames = SCHEDULE_DAYS.filter(d => !scheduleState.currentOffDays.includes(d.id)).map(d => d.name);

  badge.innerHTML = `

    <div>

      <strong style="color: #92400e;">🏖️ أيام العطلة (${offNames.length}):</strong> ${offNames.length ? offNames.join('، ') : 'لا يوجد (جميع الأيام تسميع)'}

    </div>

    <div>

      <strong style="color: #166534;">📖 أيام التسميع والعمل (${workNames.length}):</strong> ${workNames.join('، ')}

    </div>

  `;

}

async function saveCurrentScheduleConfig() {

  try {

    const reqActCheckbox = document.getElementById('scheduleRequireWeeklyActivity');

    const notesInput = document.getElementById('scheduleNotesInput');

    if (scheduleState.currentTrackId) {

      // Update specific track

      const nameInput = document.getElementById('scheduleTrackNameInput');

      const catSelect = document.getElementById('scheduleTrackCategorySelect');

      const periodInput = document.getElementById('scheduleTrackPeriodInput');

      const workDays = [0, 1, 2, 3, 4, 5, 6].filter(d => !scheduleState.currentOffDays.includes(d));

      const payload = {

        track_name: nameInput ? nameInput.value.trim() : '',

        track_category: catSelect ? catSelect.value : 'adults',

        target_period: periodInput ? periodInput.value.trim() : '',

        work_days: workDays,

        off_days: scheduleState.currentOffDays,

        require_weekly_activity: reqActCheckbox && reqActCheckbox.checked ? 1 : 0,

        notes: notesInput ? notesInput.value.trim() : ''

      };

      const res = await fetch(`/api/sheikh-tracks/${scheduleState.currentTrackId}`, {

        method: 'PUT',

        headers: { 'Content-Type': 'application/json' },

        body: JSON.stringify(payload)

      });

      const data = await res.json();

      if (!data.success) throw new Error(data.message || 'فشل تحديث المسار');

      if (typeof showToast === 'function') showToast(`تم حفظ وتحديث جدول حلقة (${payload.track_name}) بنجاح ✅`, 'success');

      await loadScheduleConfigs();

    } else {

      // Update general schedule

      const sheikhId = (scheduleState.currentScope === 'global') ? null : parseInt(scheduleState.currentScope);

      const payload = {

        sheikh_id: sheikhId,

        off_days: scheduleState.currentOffDays,

        require_weekly_activity: reqActCheckbox && reqActCheckbox.checked ? 1 : 0,

        notes: notesInput ? notesInput.value.trim() : ''

      };

      const res = await fetch('/api/schedule/config', {

        method: 'POST',

        headers: { 'Content-Type': 'application/json' },

        body: JSON.stringify(payload)

      });

      const data = await res.json();

      if (!data.success) throw new Error(data.message || 'فشل حفظ الإعدادات');

      if (typeof showToast === 'function') showToast('تم حفظ وتحديث جدول أيام العطلات بنجاح ✅', 'success');

      await loadScheduleConfigs();

    }

  } catch (err) {

    console.error('Error saving schedule config:', err);

    if (typeof showToast === 'function') showToast('تعذر حفظ جدول العطلات: ' + err.message, 'error');

  }

}

function applyCurrentScheduleToAllTracks() {

  captureCurrentTrackDraft();

  const currentOff = [...scheduleState.currentOffDays];

  const currentWork = [0, 1, 2, 3, 4, 5, 6].filter(d => !currentOff.includes(d));

  const reqAct = document.getElementById('scheduleRequireWeeklyActivity')?.checked ? 1 : 0;

  if (!scheduleState.tracksDraft || Object.keys(scheduleState.tracksDraft).length === 0) {

    if (typeof showToast === 'function') showToast('لا توجد حلقات للتعميم عليها', 'warning');

    return;

  }

  let count = 0;

  for (const tId in scheduleState.tracksDraft) {

    scheduleState.tracksDraft[tId].off_days = [...currentOff];

    scheduleState.tracksDraft[tId].work_days = [...currentWork];

    scheduleState.tracksDraft[tId].require_weekly_activity = reqAct;

    count++;

  }

  const workNames = currentWork.map(d => {

    const dayObj = SCHEDULE_DAYS.find(sd => sd.id === d);

    return dayObj ? dayObj.name : d;

  }).join('، ');

  if (typeof showToast === 'function') {

    showToast(`تم تعميم أيام الدوام (${workNames}) على كافة حلقات الشيخ (${count} حلقات)! اضغط "حفظ جميع الحقول" لتثبيتها دفعة واحدة ✅`, 'success');

  }

}

async function saveAllSheikhTracksBatch() {

  try {

    const sheikhSelect = document.getElementById('scheduleSheikhSelect');

    const isSheikh = sheikhSelect && sheikhSelect.value !== 'global';

    

    if (!isSheikh || !scheduleState.currentSheikhId) {

      await saveCurrentScheduleConfig();

      return;

    }

    // Capture latest open inputs

    captureCurrentTrackDraft();

    const tracksList = Object.values(scheduleState.tracksDraft || {});

    if (tracksList.length === 0) {

      await saveCurrentScheduleConfig();

      return;

    }

    const payload = {

      sheikh_id: scheduleState.currentSheikhId,

      tracks: tracksList

    };

    const res = await fetch('/api/sheikh-tracks/batch-update', {

      method: 'POST',

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify(payload)

    });

    const data = await res.json();

    if (!data.success) {

      throw new Error(data.message || 'فشل الحفظ المجمع');

    }

    if (typeof showToast === 'function') {

      showToast(`تم حفظ وتحديث جميع حقول (${data.updated_count || tracksList.length}) حلقات دفعة واحدة بنجاح! 💾✨`, 'success');

    }

    await loadScheduleConfigs();

    if (typeof loadAllSheikhTracks === 'function') {

      await loadAllSheikhTracks();

    }

  } catch (err) {

    console.error('Error in saveAllSheikhTracksBatch:', err);

    if (typeof showToast === 'function') {

      showToast('تعذر الحفظ المجمع: ' + err.message, 'error');

    }

  }

}

// Dialog for creating or editing a track

function openNewTrackDialog(mode = 'create', trackId = null) {

  const sheikhSelect = document.getElementById('scheduleSheikhSelect');

  if (!sheikhSelect || sheikhSelect.value === 'global') {

    if (typeof showToast === 'function') showToast('يرجى اختيار شيخ أولاً لإدارة حلقاته', 'warning');

    return;

  }

  const modal = document.getElementById('newSheikhTrackModal');

  const modalTitle = document.getElementById('newSheikhTrackModalTitle');

  const modalIcon = document.getElementById('newSheikhTrackModalIcon');

  const submitBtn = document.getElementById('btnSubmitSheikhTrack');

  const editingIdInput = document.getElementById('editingTrackId');

  const newTrackSheikhSelect = document.getElementById('newTrackSheikhSelect');

  const nameInput = document.getElementById('newTrackNameInput');

  const catSelect = document.getElementById('newTrackCategorySelect');

  const circleTypeSelect = document.getElementById('newTrackCircleTypeSelect');

  const curriculumInput = document.getElementById('newTrackCurriculumInput');

  const genderSelect = document.getElementById('newTrackGenderSelect');

  const periodInput = document.getElementById('newTrackPeriodInput');

  const notesInput = document.getElementById('newTrackNotesInput');

  if (newTrackSheikhSelect) newTrackSheikhSelect.value = sheikhSelect.value;

  if (mode === 'edit') {

    const targetId = trackId || scheduleState.currentTrackId;

    const track = (scheduleState.sheikhTracks || []).find(t => t.id === targetId) || (window.allSheikhTracks || []).find(t => t.id === targetId);

    if (!track) {

      if (typeof showToast === 'function') showToast('تعذر العثور على بيانات الحلقة المراد تعديلها', 'error');

      return;

    }

    if (editingIdInput) editingIdInput.value = track.id;

    if (modalTitle) modalTitle.textContent = `تعديل بيانات الحلقة: ${track.track_name}`;

    if (modalIcon) modalIcon.textContent = '✏️';

    if (submitBtn) submitBtn.innerHTML = '💾 حفظ التعديلات';

    if (newTrackSheikhSelect && track.sheikh_id) newTrackSheikhSelect.value = track.sheikh_id;

    if (nameInput) nameInput.value = track.track_name || '';

    if (catSelect) catSelect.value = track.track_category || 'adults';

    if (circleTypeSelect) circleTypeSelect.value = track.circle_type || 'memorization';

    if (curriculumInput) curriculumInput.value = track.lesson_curriculum || '';

    if (genderSelect) genderSelect.value = track.target_gender || 'all';

    if (periodInput) periodInput.value = track.target_period || '';

    if (notesInput) notesInput.value = track.notes || '';

  } else {

    // Mode create

    if (editingIdInput) editingIdInput.value = '';

    if (modalTitle) modalTitle.textContent = 'إضافة حلقة جديدة';

    if (modalIcon) modalIcon.textContent = '✨';

    if (submitBtn) submitBtn.innerHTML = '💾 حفظ وإنشاء الحلقة';

    if (nameInput) nameInput.value = '';

    if (catSelect) catSelect.value = 'adults';

    if (circleTypeSelect) circleTypeSelect.value = 'memorization';

    if (curriculumInput) curriculumInput.value = '';

    if (genderSelect) genderSelect.value = 'all';

    if (periodInput) periodInput.value = '';

    if (notesInput) notesInput.value = '';

  }

  if (modal) modal.style.display = 'flex';

  if (nameInput) nameInput.focus();

}

function closeNewTrackDialog() {

  const modal = document.getElementById('newSheikhTrackModal');

  if (modal) modal.style.display = 'none';

}

function setQuickTrackName(name, category, period) {

  const nameInput = document.getElementById('newTrackNameInput');

  const catSelect = document.getElementById('newTrackCategorySelect');

  const periodInput = document.getElementById('newTrackPeriodInput');

  if (nameInput) nameInput.value = name;

  if (catSelect) catSelect.value = category;

  if (periodInput) periodInput.value = period;

}

async function submitCreateSheikhTrack() {

  const editingIdInput = document.getElementById('editingTrackId');

  const isEdit = editingIdInput && editingIdInput.value && editingIdInput.value !== '';

  const trackId = isEdit ? parseInt(editingIdInput.value) : null;

  const sheikhSelect = document.getElementById('newTrackSheikhSelect') || document.getElementById('scheduleSheikhSelect');

  const nameInput = document.getElementById('newTrackNameInput');

  const catSelect = document.getElementById('newTrackCategorySelect');

  const circleTypeSelect = document.getElementById('newTrackCircleTypeSelect');

  const curriculumInput = document.getElementById('newTrackCurriculumInput');

  const genderSelect = document.getElementById('newTrackGenderSelect');

  const periodInput = document.getElementById('newTrackPeriodInput');

  const notesInput = document.getElementById('newTrackNotesInput');

  if (!nameInput || !nameInput.value.trim()) {

    if (typeof showToast === 'function') showToast('يرجى كتابة اسم الحلقة أو الجلسة', 'warning');

    if (nameInput) nameInput.focus();

    return;

  }

  const sheikhId = parseInt(sheikhSelect?.value || document.getElementById('scheduleSheikhSelect')?.value || 3);

  const trackName = nameInput.value.trim();

  const category = catSelect ? catSelect.value : 'adults';

  const circleType = circleTypeSelect ? circleTypeSelect.value : 'memorization';

  const curriculum = curriculumInput ? curriculumInput.value.trim() : '';

  const targetGender = genderSelect ? genderSelect.value : 'all';

  const period = periodInput ? periodInput.value.trim() : '';

  const notes = notesInput ? notesInput.value.trim() : '';

  try {

    if (isEdit) {

      // PUT update

      const payload = {

        track_name: trackName,

        track_category: category,

        circle_type: circleType,

        lesson_curriculum: curriculum,

        target_gender: targetGender,

        target_period: period,

        notes: notes

      };

      const res = await fetch(`/api/sheikh-tracks/${trackId}`, {

        method: 'PUT',

        headers: { 'Content-Type': 'application/json' },

        body: JSON.stringify(payload)

      });

      const data = await res.json();

      if (!res.ok || !data.success) throw new Error(data.detail || data.message || 'فشل تحديث بيانات الحلقة');

      if (typeof showToast === 'function') showToast(`تم تعديل بيانات حلقة (${trackName}) بنجاح ✅`, 'success');

      closeNewTrackDialog();

      // Update draft if present

      if (scheduleState.tracksDraft && scheduleState.tracksDraft[trackId]) {

        scheduleState.tracksDraft[trackId].track_name = trackName;

        scheduleState.tracksDraft[trackId].track_category = category;

        scheduleState.tracksDraft[trackId].circle_type = circleType;

        scheduleState.tracksDraft[trackId].lesson_curriculum = curriculum;

        scheduleState.tracksDraft[trackId].target_gender = targetGender;

        scheduleState.tracksDraft[trackId].target_period = period;

        scheduleState.tracksDraft[trackId].notes = notes;

      }

      await loadAllSheikhTracks();

      if (typeof loadScheduleConfigs === 'function') await loadScheduleConfigs();

      selectSheikhTrack(trackId);

      if (typeof renderStudentsTable === 'function') renderStudentsTable();

      if (typeof populateSessionCirclesBar === 'function') populateSessionCirclesBar();

    } else {

      // POST create

      let defaultWorkDays = [0, 2, 4];

      let defaultOffDays = [1, 3, 5, 6];

      if (category === 'kids') {

        defaultWorkDays = [0, 2, 4];

        defaultOffDays = [1, 3, 5, 6];

      } else if (category === 'women') {

        defaultWorkDays = [1, 3];

        defaultOffDays = [0, 2, 4, 5, 6];

      } else if (category === 'matn') {

        defaultWorkDays = [4];

        defaultOffDays = [0, 1, 2, 3, 5, 6];

      }

      const payload = {

        sheikh_id: sheikhId,

        track_name: trackName,

        track_category: category,

        circle_type: circleType,

        lesson_curriculum: curriculum,

        target_gender: targetGender,

        display_order: 0,

        work_days: defaultWorkDays,

        off_days: defaultOffDays,

        require_weekly_activity: 1,

        target_period: period,

        notes: notes

      };

      const res = await fetch('/api/sheikh-tracks', {

        method: 'POST',

        headers: { 'Content-Type': 'application/json' },

        body: JSON.stringify(payload)

      });

      const data = await res.json();

      if (!data.success) throw new Error(data.message || 'فشل إنشاء الحلقة');

      if (typeof showToast === 'function') showToast(`تم إنشاء حلقة (${trackName}) بنجاح 🎉`, 'success');

      closeNewTrackDialog();

      

      // Reload tracks

      await loadAllSheikhTracks();

      if (window.scheduleState) {

        window.scheduleState.currentTrackId = data.track_id;

        if (typeof loadScheduleConfigs === 'function') await loadScheduleConfigs();

      }

      

      // Select this circle in session context bar

      if (typeof selectSessionActiveCircle === 'function') selectSessionActiveCircle(data.track_id);

    }

  } catch (err) {

    console.error('Error saving sheikh track:', err);

    if (typeof showToast === 'function') showToast('تعذر حفظ الحلقة: ' + err.message, 'error');

  }

}

// ----------------------------------------------------

// منظومة حذف الحلقة ونقل الطلاب بأمان

// ----------------------------------------------------

function promptDeleteSheikhTrack(trackId = null) {

  const targetId = trackId || scheduleState.currentTrackId;

  if (!targetId) {

    if (typeof showToast === 'function') showToast('يرجى اختيار الحلقة المراد حذفها أولاً', 'warning');

    return;

  }

  const sheikhTracks = scheduleState.sheikhTracks || [];

  if (sheikhTracks.length <= 1) {

    if (typeof showToast === 'function') showToast('⚠️ لا يمكن حذف هذه الحلقة لأنها الحلقة الوحيدة المتبقية لفضيلة الشيخ.', 'warning');

    return;

  }

  const track = sheikhTracks.find(t => t.id === targetId) || (window.allSheikhTracks || []).find(t => t.id === targetId);

  if (!track) {

    if (typeof showToast === 'function') showToast('تعذر العثور على بيانات الحلقة', 'error');

    return;

  }

  const modal = document.getElementById('deleteSheikhTrackModal');

  const deletingIdInput = document.getElementById('deletingTrackId');

  const nameLabel = document.getElementById('deleteTrackNameLabel');

  const warningBox = document.getElementById('deleteTrackWarningBox');

  const emptyBox = document.getElementById('deleteTrackEmptyBox');

  const studentCountSpan = document.getElementById('deleteTrackStudentCount');

  const transferSelect = document.getElementById('deleteTrackTransferSelect');

  if (deletingIdInput) deletingIdInput.value = track.id;

  if (nameLabel) nameLabel.textContent = track.track_name;

  const count = track.student_count || 0;

  if (studentCountSpan) studentCountSpan.textContent = count;

  if (count > 0) {

    if (warningBox) warningBox.style.display = 'block';

    if (emptyBox) emptyBox.style.display = 'none';

    // Populate other tracks of this sheikh

    if (transferSelect) {

      const otherTracks = sheikhTracks.filter(t => t.id !== targetId);

      transferSelect.innerHTML = otherTracks.map(t => `<option value="${t.id}">${t.track_name} (${t.student_count || 0} طالب)</option>`).join('');

    }

  } else {

    if (warningBox) warningBox.style.display = 'none';

    if (emptyBox) emptyBox.style.display = 'block';

  }

  if (modal) modal.style.display = 'flex';

}

function closeDeleteTrackDialog() {

  const modal = document.getElementById('deleteSheikhTrackModal');

  if (modal) modal.style.display = 'none';

}

function onDeleteTrackActionChange() {

  const actionRadio = document.querySelector('input[name="deleteTrackStudentAction"]:checked');

  const transferGroup = document.getElementById('deleteTrackTransferGroup');

  if (!transferGroup) return;

  if (actionRadio && actionRadio.value === 'transfer') {

    transferGroup.style.opacity = '1';

    transferGroup.style.pointerEvents = 'auto';

  } else {

    transferGroup.style.opacity = '0.4';

    transferGroup.style.pointerEvents = 'none';

  }

}

async function executeDeleteSheikhTrack() {

  const deletingIdInput = document.getElementById('deletingTrackId');

  const trackId = deletingIdInput ? parseInt(deletingIdInput.value) : null;

  if (!trackId) return;

  const actionRadio = document.querySelector('input[name="deleteTrackStudentAction"]:checked');

  const transferSelect = document.getElementById('deleteTrackTransferSelect');

  const warningBox = document.getElementById('deleteTrackWarningBox');

  const hasStudents = warningBox && warningBox.style.display !== 'none';

  let transferTo = null;

  if (hasStudents && actionRadio && actionRadio.value === 'transfer' && transferSelect) {

    transferTo = transferSelect.value ? parseInt(transferSelect.value) : null;

  }

  const btnConfirm = document.getElementById('btnConfirmDeleteTrack');

  if (btnConfirm) {

    btnConfirm.disabled = true;

    btnConfirm.innerHTML = 'جاري الحذف...';

  }

  try {

    let url = `/api/sheikh-tracks/${trackId}`;

    if (transferTo) url += `?transfer_to=${transferTo}`;

    const res = await fetch(url, { method: 'DELETE' });

    const data = await res.json();

    if (!res.ok || !data.success) {

      throw new Error(data.detail || data.message || 'فشل حذف الحلقة');

    }

    if (typeof showToast === 'function') {

      showToast(data.message || 'تم حذف الحلقة بنجاح ✅', 'success');

    }

    // Clean up draft

    if (scheduleState.tracksDraft && scheduleState.tracksDraft[trackId]) {

      delete scheduleState.tracksDraft[trackId];

    }

    closeDeleteTrackDialog();

    // Reload tracks

    await loadAllSheikhTracks();

    // Pick first remaining track for this sheikh

    const remaining = (window.allSheikhTracks || []).filter(t => t.sheikh_id === scheduleState.currentSheikhId);

    if (remaining.length > 0) {

      scheduleState.currentTrackId = remaining[0].id;

    } else {

      scheduleState.currentTrackId = null;

    }

    if (typeof loadScheduleConfigs === 'function') await loadScheduleConfigs();

    if (typeof renderStudentsTable === 'function') renderStudentsTable();

    if (typeof populateSessionCirclesBar === 'function') populateSessionCirclesBar();

  } catch (err) {

    console.error('Error deleting sheikh track:', err);

    if (typeof showToast === 'function') showToast(err.message, 'error');

  } finally {

    if (btnConfirm) {

      btnConfirm.disabled = false;

      btnConfirm.innerHTML = '<span>🗑️</span> تأكيد حذف الحلقة';

    }

  }

}

// Student Modal Track Population

async function populateModalStudentTracks(sheikhId, selectedTrackId = null) {

  const trackSelect = document.getElementById('modalStudentTrackId');

  if (!trackSelect) return;

  if (!sheikhId) {

    trackSelect.innerHTML = '<option value="">-- تتبع الجدول العام للمقرأة --</option>';

    return;

  }

  try {

    const res = await fetch(`/api/sheikh-tracks?sheikh_id=${sheikhId}`);

    const tracks = await res.json();

    if (!Array.isArray(tracks) || tracks.length === 0) {

      trackSelect.innerHTML = '<option value="">-- تتبع الجدول العام للشيخ --</option>';

      return;

    }

    let html = '<option value="">-- تتبع الجدول العام للشيخ --</option>';

    tracks.forEach(t => {

      const icon = TRACK_CATEGORY_ICONS[t.track_category] || '📖';

      html += `<option value="${t.id}">${icon} ${t.track_name} (${t.track_category_name})</option>`;

    });

    trackSelect.innerHTML = html;

    if (selectedTrackId) {

      trackSelect.value = String(selectedTrackId);

    }

  } catch (err) {

    console.error('Error populating student tracks:', err);

  }

}

function onModalStudentSheikhChanged() {

  const sheikhSelect = document.getElementById('modalStudentSheikhId');

  const shId = sheikhSelect ? sheikhSelect.value : null;

  populateModalStudentTracks(shId, null);

}

function setHolidayReason(reason) {

  const titleInput = document.getElementById('holidayGrantTitle');

  if (titleInput) {

    titleInput.value = reason;

    updateHolidayPreview();

  }

}

async function updateHolidayPreview(showToastNotice = false) {

  const dateInput = document.getElementById('holidayGrantDate');

  const scopeSelect = document.getElementById('holidayGrantSheikhSelect');

  const activeOnlyCheckbox = document.getElementById('holidayApplyActiveOnly');

  const previewBox = document.getElementById('holidayPreviewBox');

  if (!dateInput || !dateInput.value || !previewBox) return;

  try {

    let sheikhId = null;

    let trackId = null;

    if (scopeSelect && scopeSelect.value) {

      const parts = scopeSelect.value.split(':');

      if (parts[0] === 'sheikh') {

        sheikhId = parseInt(parts[1]);

      } else if (parts[0] === 'track') {

        trackId = parseInt(parts[1]);

      }

    }

    const payload = {

      holiday_date: dateInput.value,

      sheikh_id: sheikhId,

      track_id: trackId,

      apply_to_active_only: activeOnlyCheckbox && activeOnlyCheckbox.checked ? 1 : 0

    };

    const res = await fetch('/api/schedule/preview-holiday', {

      method: 'POST',

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify(payload)

    });

    const data = await res.json();

    previewBox.style.display = 'block';

    let html = `

      <div class="holiday-stat-chips">

        <div class="holiday-stat-chip chip-excuse">

          <span>🤝 المستحقون للعذر:</span>

          <strong>${data.to_excuse_count} طالب</strong>

        </div>

        <div class="holiday-stat-chip chip-protected">

          <span>🛡️ المحميّون بالتلاوة اليوم:</span>

          <strong>${data.protected_present_count} طالب</strong>

        </div>

        <div class="holiday-stat-chip chip-ineligible">

          <span>⚠️ مستبعدون لعدم النشاط الأسبوعي:</span>

          <strong>${data.ineligible_inactive_count} طالب</strong>

        </div>

      </div>

    `;

    if (data.to_excuse_students && data.to_excuse_students.length > 0) {

      const studentPills = data.to_excuse_students.map(s => {

        const actionLabel = s.action === 'update' ? '(تحديث عذر)' : '(جلسة عذر)';

        const trackTag = s.track_name ? ` [${s.track_name}]` : '';

        return `<span style="background: #f1f5f9; padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.8rem; color: #1e293b; border: 1px solid #cbd5e1;">${s.name}${trackTag} <small style="color: #64748b;">${actionLabel}</small></span>`;

      }).join(' ');

      html += `

        <div style="font-size: 0.82rem; color: #475569; margin-top: 0.5rem;">

          <strong>قائمة الطلاب المشمولين بالعذر:</strong>

          <div style="display: flex; flex-wrap: wrap; gap: 0.35rem; margin-top: 0.4rem; max-height: 120px; overflow-y: auto; padding: 0.3rem; background: #fafafa; border-radius: 6px;">

            ${studentPills}

          </div>

        </div>

      `;

    } else {

      html += '<p style="margin: 0.4rem 0 0 0; font-size: 0.83rem; color: #64748b;">لا يوجد طلاب مؤهلون للعذر وفق الشروط المحددة.</p>';

    }

    previewBox.innerHTML = html;

    if (showToastNotice && typeof showToast === 'function') {

      showToast(`تم فحص المعاينة: ${data.to_excuse_count} مستحق للعذر، و${data.protected_present_count} محمي بالتلاوة.`, 'info');

    }

  } catch (err) {

    console.error('Error fetching holiday preview:', err);

  }

}

async function executeGrantHoliday() {

  const dateInput = document.getElementById('holidayGrantDate');

  const scopeSelect = document.getElementById('holidayGrantSheikhSelect');

  const titleInput = document.getElementById('holidayGrantTitle');

  const activeOnlyCheckbox = document.getElementById('holidayApplyActiveOnly');

  const btn = document.getElementById('btnExecuteHolidayGrant');

  if (!dateInput || !dateInput.value) {

    if (typeof showToast === 'function') showToast('يرجى تحديد تاريخ الإجازة', 'warning');

    return;

  }

  const title = titleInput ? titleInput.value.trim() : '';

  if (!title) {

    if (typeof showToast === 'function') showToast('يرجى إدخال عنوان أو سبب الإجازة', 'warning');

    if (titleInput) titleInput.focus();

    return;

  }

  let sheikhId = null;

  let trackId = null;

  if (scopeSelect && scopeSelect.value) {

    const parts = scopeSelect.value.split(':');

    if (parts[0] === 'sheikh') {

      sheikhId = parseInt(parts[1]);

    } else if (parts[0] === 'track') {

      trackId = parseInt(parts[1]);

    }

  }

  const scopeText = scopeSelect ? scopeSelect.options[scopeSelect.selectedIndex].text : 'كافة حلقات المقرأة';

  if (!confirm(`هل أنت متأكد من اعتماد إجازة: "${title}" بتاريخ ${dateInput.value} لـ (${scopeText})؟\nسيتم رصد العذر الرسمي تلقائياً لجميع الطلاب المستحقين.`)) {

    return;

  }

  try {

    if (btn) btn.disabled = true;

    const payload = {

      holiday_date: dateInput.value,

      sheikh_id: sheikhId,

      track_id: trackId,

      title: title,

      apply_to_active_only: activeOnlyCheckbox && activeOnlyCheckbox.checked ? 1 : 0

    };

    const res = await fetch('/api/schedule/holidays', {

      method: 'POST',

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify(payload)

    });

    const data = await res.json();

    if (!data.success) throw new Error(data.message || 'فشل اعتماد الإجازة');

    if (typeof showToast === 'function') showToast(`تم اعتماد الإجازة ورصد عذر رسمي لـ ${data.to_excuse_count} من الطلاب بنجاح 🎉`, 'success');

    

    if (typeof loadSessions === 'function') loadSessions();

    if (typeof loadDashboardStats === 'function') loadDashboardStats();

    if (typeof loadAttendanceReport === 'function') loadAttendanceReport();

    switchScheduleTab('log');

  } catch (err) {

    console.error('Error granting holiday:', err);

    if (typeof showToast === 'function') showToast('تعذر اعتماد الإجازة: ' + err.message, 'error');

  } finally {

    if (btn) btn.disabled = false;

  }

}

async function loadScheduleHolidaysLog() {

  const tbody = document.getElementById('scheduleHolidaysTableBody');

  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 1.5rem; color: #64748b;">جاري تحميل سجل الإجازات...</td></tr>';

  try {

    const res = await fetch('/api/schedule/holidays');

    const holidays = await res.json();

    if (!Array.isArray(holidays) || holidays.length === 0) {

      tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 1.5rem; color: #94a3b8;">لا توجد إجازات استثنائية مسجلة حتى الآن.</td></tr>';

      return;

    }

    let html = '';

    holidays.forEach(h => {

      const activeOnlyBadge = h.apply_to_active_only ? '<span style="background: #fef3c7; color: #92400e; padding: 0.15rem 0.4rem; border-radius: 4px; font-size: 0.72rem; margin-right: 0.4rem;">نشطون فقط</span>' : '';

      const safeTitle = (h.title || '').replace(/'/g, "\\'");

      html += `

        <tr style="border-bottom: 1px solid #f1f5f9;">

          <td style="padding: 0.65rem 0.8rem; font-weight: 700; color: #0f172a;">${h.holiday_date}</td>

          <td style="padding: 0.65rem 0.8rem; color: #475569;">${h.day_name}</td>

          <td style="padding: 0.65rem 0.8rem; color: #0f766e; font-weight: 600;">${h.sheikh_name}</td>

          <td style="padding: 0.65rem 0.8rem;">

            <strong>${h.title}</strong>

            ${activeOnlyBadge}

            ${h.notes ? `<br><small style="color: #64748b;">${h.notes}</small>` : ''}

          </td>

          <td style="padding: 0.65rem 0.8rem; text-align: center;">

            <button type="button" class="btn btn-outline btn-sm" onclick="deleteHolidayRecord(${h.id}, '${safeTitle}')" style="color: #be123c; border-color: #fecdd3; padding: 0.25rem 0.5rem; font-size: 0.78rem;" title="إلغاء وحذف هذه الإجازة">

              🗑️ إلغاء

            </button>

          </td>

        </tr>

      `;

    });

    tbody.innerHTML = html;

  } catch (err) {

    console.error('Error loading holidays log:', err);

    tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 1.5rem; color: #e11d48;">تعذر تحميل سجل الإجازات.</td></tr>';

  }

}

async function deleteHolidayRecord(holidayId, title) {

  if (!confirm(`هل أنت متأكد من رغبتك في إلغاء وحذف إجازة: "${title}"؟`)) {

    return;

  }

  try {

    const res = await fetch(`/api/schedule/holidays/${holidayId}`, {

      method: 'DELETE'

    });

    const data = await res.json();

    if (!data.success) throw new Error(data.message || 'فشل حذف الإجازة');

    if (typeof showToast === 'function') showToast(data.message || 'تم حذف الإجازة بنجاح', 'success');

    loadScheduleHolidaysLog();

  } catch (err) {

    console.error('Error deleting holiday:', err);

    if (typeof showToast === 'function') showToast('تعذر حذف الإجازة: ' + err.message, 'error');

  }

}

// تصدير الدوال للنافذة

window.openScheduleHolidaysModal = openScheduleHolidaysModal;

window.closeScheduleHolidaysModal = closeScheduleHolidaysModal;

window.switchScheduleTab = switchScheduleTab;

window.onScheduleSheikhChange = onScheduleSheikhChange;

window.selectSheikhTrack = selectSheikhTrack;

window.openNewTrackDialog = openNewTrackDialog;

window.closeNewTrackDialog = closeNewTrackDialog;

window.setQuickTrackName = setQuickTrackName;

window.submitCreateSheikhTrack = submitCreateSheikhTrack;

window.submitCreateOrUpdateSheikhTrack = submitCreateSheikhTrack;

window.promptDeleteSheikhTrack = promptDeleteSheikhTrack;

window.closeDeleteTrackDialog = closeDeleteTrackDialog;

window.onDeleteTrackActionChange = onDeleteTrackActionChange;

window.executeDeleteSheikhTrack = executeDeleteSheikhTrack;

window.populateModalStudentTracks = populateModalStudentTracks;

window.onModalStudentSheikhChanged = onModalStudentSheikhChanged;

window.toggleWeekday = toggleWeekday;

window.saveCurrentScheduleConfig = saveCurrentScheduleConfig;

window.setHolidayReason = setHolidayReason;

window.updateHolidayPreview = updateHolidayPreview;

window.executeGrantHoliday = executeGrantHoliday;

window.loadScheduleHolidaysLog = loadScheduleHolidaysLog;

window.deleteHolidayRecord = deleteHolidayRecord;

// =========================================================================

// Universal Sheikh Multi-Circle & Lesson Management System (شريط الحلقات والدروس)

// =========================================================================

window.currentSessionCircleId = null;

window.allSheikhTracks = [];

async function loadAllSheikhTracks() {

  try {

    const res = await fetch('/api/sheikh-tracks');

    if (!res.ok) return;

    const data = await res.json();

    window.allSheikhTracks = Array.isArray(data) ? data : (data.value || []);

    

    // Update circle filter dropdown in students screen

    populateFilterCircleSelect();

    // Update new track sheikh selector

    populateNewTrackSheikhSelect();

    // Render circle context bar for active sheikh in recitation screen

    const activeShId = document.getElementById('sessSheikhSelect')?.value || document.getElementById('headerSheikhSelect')?.value;

    renderSessionCircleContextBar(activeShId);

  } catch (err) {

    console.error('Error loading sheikh tracks:', err);

  }

}

function populateFilterCircleSelect() {

  const sel = document.getElementById('filterStudentCircleSelect');

  if (!sel) return;

  const currentVal = sel.value;

  let html = '<option value="">جميع الحلقات والدروس</option>';

  

  const sheikhGroups = {};

  window.allSheikhTracks.forEach(t => {

    if (!sheikhGroups[t.sheikh_name]) sheikhGroups[t.sheikh_name] = [];

    sheikhGroups[t.sheikh_name].push(t);

  });

  

  for (const [shName, tracks] of Object.entries(sheikhGroups)) {

    html += `<optgroup label="حلقات ${shName}">`;

    tracks.forEach(t => {

      html += `<option value="${t.id}">${t.track_name} (${t.student_count || 0})</option>`;

    });

    html += `</optgroup>`;

  }

  sel.innerHTML = html;

  if (currentVal) sel.value = currentVal;

}

function populateNewTrackSheikhSelect() {

  const sel = document.getElementById('newTrackSheikhSelect');

  if (!sel || !appState || !appState.sheikhs) return;

  const currentVal = sel.value;

  sel.innerHTML = appState.sheikhs.map(sh => {

    const prefix = sh.title_kunya ? (sh.title_kunya + ' ') : '';

    return `<option value="${sh.id}">${prefix}${sh.name}</option>`;

  }).join('');

  if (currentVal) sel.value = currentVal;

}

function onFilterStudentSheikhChanged() {

  const shId = document.getElementById('filterStudentSheikhSelect')?.value;

  const circleSel = document.getElementById('filterStudentCircleSelect');

  if (circleSel) {

    if (!shId) {

      populateFilterCircleSelect();

    } else {

      let html = '<option value="">جميع حلقات الشيخ</option>';

      const filteredTracks = window.allSheikhTracks.filter(t => t.sheikh_id == shId);

      filteredTracks.forEach(t => {

        html += `<option value="${t.id}">${t.track_name} (${t.student_count || 0})</option>`;

      });

      circleSel.innerHTML = html;

    }

  }

  filterStudents();

}

function renderSessionCircleContextBar(sheikhId = null) {

  const container = document.getElementById('sessionCirclePillsList');

  const sheikhNameEl = document.getElementById('circleActiveSheikhName');

  if (!container) return;

  const activeShId = sheikhId ? parseInt(sheikhId) : (parseInt(document.getElementById('sessSheikhSelect')?.value) || null);

  

  // Find sheikh name

  let shObj = null;

  if (activeShId && appState && appState.sheikhs) {

    shObj = appState.sheikhs.find(s => s.id === activeShId);

  }

  if (sheikhNameEl) {

    sheikhNameEl.textContent = shObj ? (shObj.title_kunya ? `${shObj.title_kunya} ${shObj.name}` : shObj.name) : 'جميع المشايخ';

  }

  // Filter tracks

  let tracks = window.allSheikhTracks;

  if (activeShId) {

    tracks = window.allSheikhTracks.filter(t => t.sheikh_id === activeShId);

  }

  // Calculate total students count

  let totalInSheikh = 0;

  if (appState && appState.students) {

    totalInSheikh = activeShId ? appState.students.filter(s => s.assigned_sheikh_id === activeShId).length : appState.students.length;

  }

  let html = `

    <button type="button" class="circle-switcher-pill ${!window.currentSessionCircleId ? 'active' : ''}" data-track-id="" onclick="selectSessionActiveCircle(null)">

      <span class="pill-dot dot-all"></span>

      <span class="pill-title">جميع الحلقات</span>

      <span class="pill-badge">${totalInSheikh}</span>

    </button>

  `;

  tracks.forEach(t => {

    const isAct = window.currentSessionCircleId === t.id;

    const catClass = t.track_category || 'general';

    html += `

      <button type="button" class="circle-switcher-pill ${isAct ? 'active' : ''}" data-track-id="${t.id}" onclick="selectSessionActiveCircle(${t.id})" title="${t.notes || t.track_name}">

        <span class="pill-dot dot-${catClass}"></span>

        <span class="pill-title">${t.track_name}</span>

        <span class="pill-badge">${t.student_count || 0}</span>

      </button>

    `;

  });

  container.innerHTML = html;

  updateCircleActiveMetaStrip(window.currentSessionCircleId);

}

function updateCircleActiveMetaStrip(trackId) {

  const strip = document.getElementById('circleActiveMetaStrip');

  if (!strip) return;

  if (!trackId) {

    strip.style.display = 'none';

    return;

  }

  const track = window.allSheikhTracks.find(t => t.id === trackId);

  if (!track) {

    strip.style.display = 'none';

    return;

  }

  strip.style.display = 'flex';

  const nameEl = document.getElementById('activeCircleNameDisplay');

  const catEl = document.getElementById('activeCircleCategoryDisplay');

  const periodEl = document.getElementById('activeCirclePeriodDisplay');

  const currEl = document.getElementById('activeCircleCurriculumDisplay');

  if (nameEl) nameEl.textContent = track.track_name;

  if (catEl) {

    catEl.textContent = track.track_category_name || track.track_category;

    catEl.className = `badge-circle-cat badge-cat-${track.track_category || 'general'}`;

  }

  if (periodEl) periodEl.textContent = track.target_period ? `⏰ ${track.target_period}` : (track.work_day_names ? `📅 ${track.work_day_names.join('، ')}` : '');

  if (currEl) currEl.textContent = track.lesson_curriculum ? `📖 المنهج: ${track.lesson_curriculum}` : (track.notes || '');

}

async function selectSessionActiveCircle(trackId) {

  window.currentSessionCircleId = trackId ? parseInt(trackId) : null;

  

  // Re-render pills state

  const pills = document.querySelectorAll('.circle-switcher-pill');

  pills.forEach(p => {

    const pId = p.getAttribute('data-track-id');

    if ((!trackId && !pId) || (trackId && parseInt(pId) === parseInt(trackId))) {

      p.classList.add('active');

    } else {

      p.classList.remove('active');

    }

  });

  updateCircleActiveMetaStrip(window.currentSessionCircleId);

  // Filter student select in recitation form

  const sessSelect = document.getElementById('sessStudentSelect');

  if (!sessSelect) return;

  const activeShId = parseInt(document.getElementById('sessSheikhSelect')?.value) || null;

  if (!trackId) {

    // Show all students for this sheikh or all

    let candidates = appState.students || [];

    if (!activeShId) {
      sessSelect.innerHTML = '<option value="">-- يرجى اختيار المقرئ أولاً --</option>';
      sessSelect.value = '';
      sessSelect.disabled = true;
      appState.activeSessionStudentId = null;
    } else if (typeof syncSessionStudentsWithActiveSheikh === 'function') {
      syncSessionStudentsWithActiveSheikh(activeShId);
    } else {
      let candidates = (appState.students || []).filter(s => parseInt(s.assigned_sheikh_id) === activeShId);
      repopulateSessStudentSelectWithList(candidates, '-- اختر الطالب --');
    }

  } else {

    // Fetch circle students from API or filter

    try {

      const res = await fetch(`/api/sheikh-tracks/${trackId}/students`);

      if (res.ok) {

        const circleStudents = await res.json();

        repopulateSessStudentSelectWithList(circleStudents, `-- اختر طالباً من (${getTrackName(trackId)}) --`);

      } else {

        const filtered = (appState.students || []).filter(s => s.assigned_track_id === trackId);

        repopulateSessStudentSelectWithList(filtered, `-- اختر طالباً من (${getTrackName(trackId)}) --`);

      }

    } catch (e) {

      const filtered = (appState.students || []).filter(s => s.assigned_track_id === trackId);

      repopulateSessStudentSelectWithList(filtered, `-- اختر طالباً من (${getTrackName(trackId)}) --`);

    }

    // Auto adapt sessLessonTypeSelect based on circle type

    const track = window.allSheikhTracks.find(t => t.id === trackId);

    const lessonTypeSelect = document.getElementById('sessLessonTypeSelect');

    if (track && lessonTypeSelect) {

      if (track.circle_type === 'tajweed_matn' || track.track_category === 'matn') {

        lessonTypeSelect.value = 'تجويد نظري ومتون علمية';

      } else if (track.circle_type === 'revision') {

        lessonTypeSelect.value = 'مراجعة صغرى (الماضي القريب)';

      } else if (track.circle_type === 'ijazah_sanad') {

        lessonTypeSelect.value = 'إقراء بالسند وإجازة';

      } else if (track.circle_type === 'recitation_correction') {

        lessonTypeSelect.value = 'تصحيح تلاوة وتدبر';

      } else {

        lessonTypeSelect.value = 'تسميع حفظ جديد';

      }

    }

  }

}

function repopulateSessStudentSelectWithList(studentList, emptyPlaceholder) {
  const activeSheikhId = (document.getElementById('sessSheikhSelect') ? document.getElementById('sessSheikhSelect').value : null) || appState.activeSheikhId;
  if (!activeSheikhId) {
    const sessSelect = document.getElementById('sessStudentSelect');
    if (sessSelect) {
      sessSelect.innerHTML = '<option value="">-- يرجى اختيار المقرئ أولاً --</option>';
      sessSelect.value = '';
      sessSelect.disabled = true;
    }
    return;
  }


  const sessSelect = document.getElementById('sessStudentSelect');

  if (!sessSelect) return;

  const prevVal = sessSelect.value;

  const males = studentList.filter(s => !GenderGrammar.isFemaleStudent(s));

  const females = studentList.filter(s => GenderGrammar.isFemaleStudent(s));

  const buildOpts = (list) => list.map(s => {

    const attend = ` — [${s.present_count || 0} حضور / ${s.total_sessions || 0} جلسة]`;

    return `<option value="${s.id}">${s.name}${attend}</option>`;

  }).join('');

  let html = `<option value="">${emptyPlaceholder}</option>`;

  if (males.length > 0) {

    html += `<optgroup label="👨 الطلاب (${males.length})">${buildOpts(males)}</optgroup>`;

  }

  if (females.length > 0) {

    html += `<optgroup label="👩 الطالبات (${females.length})">${buildOpts(females)}</optgroup>`;

  }

  sessSelect.innerHTML = html;

  if (prevVal && studentList.some(s => s.id == prevVal)) {

    sessSelect.value = prevVal;

  }

  if (typeof onSessionStudentChanged === 'function') {

    onSessionStudentChanged();

  }

}

function getTrackName(trackId) {

  const t = window.allSheikhTracks.find(tr => tr.id === trackId);

  return t ? t.track_name : 'الحلقة';

}

function openNewTrackDialogFromSession() {

  const sessSheikhSelect = document.getElementById('sessSheikhSelect');

  const targetSheikhId = sessSheikhSelect?.value || (appState?.sheikhs?.[0]?.id || 3);

  const newTrackSheikhSelect = document.getElementById('newTrackSheikhSelect');

  if (newTrackSheikhSelect) newTrackSheikhSelect.value = targetSheikhId;

  openNewTrackDialog();

}

function getStudentCircleTagHtml(student) {

  if (!student.assigned_track_id) {

    return `<span class="text-muted" style="font-size: 0.8rem; color: #94a3b8;">-</span>`;

  }

  const track = (Array.isArray(window.allSheikhTracks) ? window.allSheikhTracks : []).find(t => t.id === student.assigned_track_id);

  if (!track) {

    return `<span class="badge badge-neutral" style="font-size: 0.78rem;">حلقة #${student.assigned_track_id}</span>`;

  }

  const catClass = track.track_category || 'general';

  return `<span class="badge-circle-cat badge-cat-${catClass}" title="${track.sheikh_name}: ${track.track_name}"><span class="pill-dot dot-${catClass}"></span> ${track.track_name}</span>`;

}

// Auto hook into initial load

document.addEventListener('DOMContentLoaded', () => {

  setTimeout(() => {

    loadAllSheikhTracks();

  }, 300);

});

// =====================================================================

// منظومة تقارير نشاط الطالب الشامل وفترات الختمات (نظراً وغيباً)

// =====================================================================

async function openStudentActivityReport(studentId) {

  if (!studentId) return;

  const modal = document.getElementById('modalStudentActivityReport');

  const body = document.getElementById('studentActivityReportBody');

  if (!modal || !body) return;

  modal.style.display = 'flex';

  modal.classList.add('active');

  body.innerHTML = '<div class="text-center" style="padding: 2.5rem; color: #64748b; font-size: 0.95rem;">⏳ جارٍ استخراج وتجميع سجلات ونشاط الطالب القرآني الشامل...</div>';

  try {

    const res = await fetch(`/api/students/${studentId}/activity-report`);

    if (!res.ok) throw new Error('فشل جلب تقرير نشاط الطالب');

    const data = await res.json();

    const stu = data.student || {};

    const stats = data.statistics || {};

    const khatmahs = data.completed_khatmahs || [];

    const currBd = data.current_khatmah_breakdown || {};

    const ijazahs = data.ijazahs || [];

    let html = `

      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 1.25rem; margin-bottom: 1.25rem; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">

        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #f1f5f9; padding-bottom: 0.85rem; margin-bottom: 1rem; flex-wrap: wrap; gap: 0.5rem;">

          <div>

            <h2 style="margin: 0; color: #065f46; font-size: 1.35rem; font-weight: 800;">${escapeHtml(stu.name)}</h2>

            <div style="color: #64748b; font-size: 0.85rem; margin-top: 0.25rem;">

              <span>الرقم الأكاديمي: <strong>${stu.student_number || stu.id}</strong></span> • 

              <span>تاريخ التسجيل: <strong>${stu.enrollment_date || 'غير محدد'}</strong></span> • 

              <span>المقرأة: <strong>مقرأة التبيان لعلوم القرآن</strong></span>

            </div>

          </div>

          <div style="text-align: left;">

            <span class="badge" style="background: #ecfdf5; color: #065f46; font-size: 0.9rem; font-weight: 800; padding: 0.35rem 0.85rem; border: 1px solid #a7f3d0; border-radius: 20px;">

              الختمة الجارية: رقم (${data.current_khatmah_number || 1})

            </span>

          </div>

        </div>

        <!-- ملخص مؤشرات الأداء والحضور -->

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 0.75rem; margin-bottom: 1rem;">

          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0.75rem; text-align: center;">

            <div style="font-size: 0.78rem; color: #64748b; font-weight: 700;">إجمالي الجلسات</div>

            <div style="font-size: 1.3rem; font-weight: 800; color: #0f172a; margin-top: 0.2rem;">${stats.total_sessions}</div>

          </div>

          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 0.75rem; text-align: center;">

            <div style="font-size: 0.78rem; color: #166534; font-weight: 700;">جلسات الحضور</div>

            <div style="font-size: 1.3rem; font-weight: 800; color: #15803d; margin-top: 0.2rem;">${stats.present_count}</div>

          </div>

          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 0.75rem; text-align: center;">

            <div style="font-size: 0.78rem; color: #1e40af; font-weight: 700;">نسبة الالتزام</div>

            <div style="font-size: 1.3rem; font-weight: 800; color: #2563eb; margin-top: 0.2rem;">${stats.attendance_rate}%</div>

          </div>

          <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 0.75rem; text-align: center;">

            <div style="font-size: 0.78rem; color: #991b1b; font-weight: 700;">الغياب غير المبرر</div>

            <div style="font-size: 1.3rem; font-weight: 800; color: #dc2626; margin-top: 0.2rem;">${stats.unexcused_absent_count}</div>

          </div>

          <div style="background: #fdf4ff; border: 1px solid #f5d0fe; border-radius: 8px; padding: 0.75rem; text-align: center;">

            <div style="font-size: 0.78rem; color: #86198f; font-weight: 700;">الختمات المعتمدة</div>

            <div style="font-size: 1.3rem; font-weight: 800; color: #a21caf; margin-top: 0.2rem;">${khatmahs.length}</div>

          </div>

        </div>

        <div style="font-size: 0.85rem; color: #475569; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem; background: #f8fafc; padding: 0.6rem 0.85rem; border-radius: 6px;">

          <span><strong>الشيخ المشرف الملازم:</strong> ${escapeHtml(stu.sheikh_name || 'غير محدد')}</span>

          <span><strong>الحلقة والمسار:</strong> ${escapeHtml(stu.track_name || 'حلقة عامة')}</span>

          <span><strong>الرواية المستهدفة:</strong> ${escapeHtml(stu.target_qiraat || 'حفص عن عاصم')}</span>

          <span><strong>أسلوب التسميع المعتمد:</strong> ${escapeHtml(stu.reading_mode || 'القراءة نظراً من المصحف')}</span>

        </div>

      </div>

      <!-- فترات الختمة الجارية -->

      <div style="background: #ffffff; border: 1.5px solid #bbf7d0; border-radius: 10px; padding: 1.25rem; margin-bottom: 1.25rem;">

        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem; flex-wrap: wrap; gap: 0.5rem;">

          <h3 style="margin: 0; color: #065f46; font-size: 1.05rem; font-weight: 800;">📖 فترات التلاوة الموثقة للختمة الحالية (#${data.current_khatmah_number || 1})</h3>

          <span class="badge" style="background: #dcfce7; color: #166534; font-weight: 700;">

            ${currBd.ghaiban_percentage || 0}% غيباً | ${currBd.nazaran_percentage || 0}% نظراً

          </span>

        </div>

        <div style="font-size: 0.88rem; color: #334155; margin-bottom: 0.6rem; font-weight: 600;">

          ${escapeHtml(currBd.summary_text || 'لا توجد جلسات مسجلة')}

        </div>

        ${renderIntervalsTable(currBd.intervals || [])}

      </div>

      <!-- أرشيف الختمات السابقة المكتملة -->

      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 1.25rem; margin-bottom: 1.25rem;">

        <h3 style="margin: 0 0 0.85rem 0; color: #0f172a; font-size: 1.05rem; font-weight: 800;">📚 الأرشيف التاريخي للختمات المعتمدة للطالب</h3>

        ${khatmahs.length === 0 ? `

          <div style="color: #64748b; font-size: 0.88rem; padding: 0.75rem; background: #f8fafc; border-radius: 6px;">

            لا توجد ختمات سابقة مكتملة؛ الطالب يخوض ختمته الأولى حالياً.

          </div>

        ` : `

          <div style="display: flex; flex-direction: column; gap: 0.85rem;">

            ${khatmahs.map(k => `

              <div style="border: 1px solid #e2e8f0; border-right: 5px solid ${k.status === 'completed_no_ijazah' ? '#2563eb' : '#059669'}; border-radius: 8px; padding: 0.95rem; background: #ffffff;">

                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.45rem; flex-wrap: wrap; gap: 0.5rem;">

                  <div>

                    <strong style="color: #0f172a; font-size: 0.95rem;">الختمة رقم (${k.khatmah_number})</strong>

                    <span style="font-size: 0.8rem; color: #64748b; margin-right: 0.5rem;">تاريخ الختم: <strong>${k.completion_date}</strong></span>

                  </div>

                  <span class="badge" style="background: ${k.status === 'completed_no_ijazah' ? '#eff6ff' : '#ecfdf5'}; color: ${k.status === 'completed_no_ijazah' ? '#1e40af' : '#065f46'}; font-weight: 700;">

                    ${k.status === 'completed_no_ijazah' ? '🔄 إتمام دون إجازة' : '👑 إتمام مع منح الإجازة بالسند'}

                  </span>

                </div>

                <div style="font-size: 0.85rem; color: #334155; margin-bottom: 0.45rem;">

                  <strong>الرواية والشيخ:</strong> ${escapeHtml(k.rawi || stu.target_qiraat || 'حفص')} ${k.sheikh_name ? 'بإشراف ' + escapeHtml(k.sheikh_name) : ''}

                </div>

                ${k.breakdown ? `

                  <div style="background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 6px; padding: 0.45rem 0.75rem; font-size: 0.82rem; color: #475569;">

                    <strong>نسب التلاوة:</strong> <span style="color: #047857; font-weight: 700;">${k.breakdown.ghaiban_percentage}% غيباً</span> • <span style="color: #2563eb; font-weight: 700;">${k.breakdown.nazaran_percentage}% نظراً</span> (${k.breakdown.total_present_sessions} جلسة)

                  </div>

                  ${renderIntervalsTable(k.breakdown.intervals || [], false)}

                ` : ''}

              </div>

            `).join('')}

          </div>

        `}

      </div>

      <!-- الإجازات الممنوحة بالسند -->

      ${ijazahs.length > 0 ? `

        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 1.25rem;">

          <h3 style="margin: 0 0 0.85rem 0; color: #92400e; font-size: 1.05rem; font-weight: 800;">👑 الإجازات القرآنية الموثقة بالسند المتصل</h3>

          <div style="display: flex; flex-direction: column; gap: 0.65rem;">

            ${ijazahs.map(ij => `

              <div style="background: #fffbeb; border: 1px solid #fef3c7; border-radius: 8px; padding: 0.75rem 1rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem;">

                <div>

                  <strong style="color: #78350f;">${escapeHtml(ij.ijazah_type || 'إجازة قرآنية بالسند المتصل')}</strong>

                  <div style="font-size: 0.8rem; color: #92400e; margin-top: 0.2rem;">

                    <span>المقرئ المجيز: ${escapeHtml(ij.sheikh_name || '')}</span> • 

                    <span>تاريخ المنح: ${ij.date_obtained}</span> • 

                    <span>رقم الوثيقة: ${escapeHtml(ij.certificate_number || 'معتمد')}</span>

                  </div>

                </div>

              </div>

            `).join('')}

          </div>

        </div>

      ` : ''}

    `;

    body.innerHTML = html;

  } catch (e) {

    body.innerHTML = `<div class="text-center" style="color: #dc2626; padding: 2rem;">خطأ أثناء استخراج تقرير النشاط: ${escapeHtml(e.message)}</div>`;

  }

}

function renderIntervalsTable(intervals, isCollapsible = true) {

  if (!intervals || intervals.length === 0) {

    return '<div style="font-size: 0.82rem; color: #64748b; margin-top: 0.35rem;">لا توجد فترات تلاوة مسجلة بعد.</div>';

  }

  let rows = intervals.map((inv, idx) => {

    const isGh = inv.mode.includes('غيب');

    const color = isGh ? '#047857' : '#1d4ed8';

    const bg = isGh ? '#f0fdf4' : '#eff6ff';

    const icon = isGh ? '🧠 غيباً من الحفظ' : '📖 نظراً من المصحف';

    return `

      <tr style="border-bottom: 1px solid #f1f5f9;">

        <td style="padding: 0.4rem 0.6rem; font-weight: 700; color: #475569;">#${idx + 1}</td>

        <td style="padding: 0.4rem 0.6rem;"><span style="background: ${bg}; color: ${color}; font-weight: 700; font-size: 0.78rem; padding: 0.15rem 0.45rem; border-radius: 4px;">${icon}</span></td>

        <td style="padding: 0.4rem 0.6rem; font-size: 0.82rem; color: #1e293b;">من <strong>${escapeHtml(inv.start_position || inv.start_date)}</strong> إلى <strong>${escapeHtml(inv.end_position || inv.end_date)}</strong></td>

        <td style="padding: 0.4rem 0.6rem; font-size: 0.82rem; color: #64748b;">${inv.start_date} ← ${inv.end_date}</td>

        <td style="padding: 0.4rem 0.6rem; text-align: center; font-weight: 700; color: #334155;">${inv.session_count}</td>

      </tr>

    `;

  }).join('');

  return `

    <div style="margin-top: 0.5rem; overflow-x: auto; border: 1px solid #e2e8f0; border-radius: 6px;">

      <table style="width: 100%; border-collapse: collapse; text-align: right; font-size: 0.83rem;">

        <thead style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569;">

          <tr>

            <th style="padding: 0.45rem 0.6rem;">الفترة</th>

            <th style="padding: 0.45rem 0.6rem;">أسلوب التلاوة</th>

            <th style="padding: 0.45rem 0.6rem;">النطاق القرآني</th>

            <th style="padding: 0.45rem 0.6rem;">الفترة الزمنية</th>

            <th style="padding: 0.45rem 0.6rem; text-align: center;">الجلسات</th>

          </tr>

        </thead>

        <tbody>

          ${rows}

        </tbody>

      </table>

    </div>

  `;

}

function closeStudentActivityReportModal() {

  const modal = document.getElementById('modalStudentActivityReport');

  if (modal) {

    modal.style.display = 'none';

    modal.classList.remove('active');

  }

}

function printStudentActivityReport() {

  const reportContent = document.getElementById('studentActivityReportBody');

  if (!reportContent) return;

  const printWindow = window.open('', '_blank', 'width=900,height=700');

  if (!printWindow) {

    if (typeof showToast === 'function') showToast('يرجى السماح بالنوافذ المنبثقة لطباعة التقرير', 'warning');

    return;

  }

  printWindow.document.write(`

    <!DOCTYPE html>

    <html dir="rtl" lang="ar">

    <head>

      <meta charset="utf-8">

      <title>تقرير نشاط الطالب القرآني - مقرأة التبيان</title>

      <style>

        body { font-family: 'Amiri', 'Traditional Arabic', sans-serif; padding: 2rem; background: #fff; color: #000; direction: rtl; }

        .badge { padding: 0.2rem 0.5rem; border-radius: 4px; font-weight: bold; border: 1px solid #ccc; }

        table { width: 100%; border-collapse: collapse; margin-top: 1rem; }

        th, td { border: 1px solid #ddd; padding: 0.5rem; text-align: right; }

        th { background: #f5f5f5; }

        @media print { button { display: none; } }

      </style>

    </head>

    <body>

      <div style="text-align: center; border-bottom: 2px solid #065f46; padding-bottom: 1rem; margin-bottom: 1.5rem;">

        <h1 style="color: #065f46; margin: 0;">مقرأة التبيان لعلوم القرآن</h1>

        <p style="margin: 0.3rem 0; color: #555;">تقرير إنجاز ونشاط الطالب القرآني وسجل الختمات المعتمدة</p>

      </div>

      ${reportContent.innerHTML}

      <div style="margin-top: 2rem; display: flex; justify-content: space-between; font-weight: bold;">

        <div>توقيع المقرئ المشرف: ....................</div>

        <div>اعتماد إدارة المقرأة: ....................</div>

      </div>

      <script>

        window.onload = function() { window.print(); }

      </script>

    </body>

    </html>

  `);

  printWindow.document.close();

}

async function viewKhatmahBreakdownModal(khatmahId, studentId, khatmahNumber) {

  openStudentActivityReport(studentId);

}

window.openStudentActivityReport = openStudentActivityReport;

window.closeStudentActivityReportModal = closeStudentActivityReportModal;

window.printStudentActivityReport = printStudentActivityReport;

window.viewKhatmahBreakdownModal = viewKhatmahBreakdownModal;

/* --- وظائف الخروج الآمن وتحرير ملفات ويندوز بالكامل 100% --- */

function confirmSystemShutdown() {

  const modal = document.getElementById('shutdownConfirmModal');

  if (modal) {

    modal.style.display = 'flex';

  } else if (confirm('هل تريد إغلاق منظومة المقرأة بالكامل وتحرير جميع الملفات في ويندوز؟')) {

    executeSystemShutdown();

  }

}

function closeShutdownModal() {

  const modal = document.getElementById('shutdownConfirmModal');

  if (modal) modal.style.display = 'none';

}

async function executeSystemShutdown() {
  window.isSystemShuttingDown = true;
  window.onbeforeunload = null;
  closeShutdownModal();

  const overlay = document.getElementById('systemShutdownOverlay');
  if (overlay) overlay.style.display = 'flex';

  try {
    await fetch('/api/system/shutdown', { method: 'POST' });
  } catch (err) {
    console.warn('Shutdown request sent (server shutting down):', err);
  }
}

function closeShutdownWindow() {
  window.isSystemShuttingDown = true;
  window.onbeforeunload = null;
  try {
    window.close();
  } catch (e) {
    console.warn('window.close error:', e);
  }
}

window.confirmSystemShutdown = confirmSystemShutdown;
window.closeShutdownModal = closeShutdownModal;
window.executeSystemShutdown = executeSystemShutdown;
window.closeShutdownWindow = closeShutdownWindow;

// ========================================================
// دالة طي وفرد قسم الضبط والملاحظات
// ========================================================
function toggleTajweedPicker(forceOpen = null) {
  const container = document.getElementById('tajweedPickerCollapsible');
  const header = document.getElementById('tajweedPickerHeader');
  const badgeText = document.getElementById('tajweedPickerToggleText');
  const pickerBox = document.querySelector('.smart-tajweed-picker');
  if (!container) return;

  const willBeOpen = forceOpen !== null ? forceOpen : container.classList.contains('collapsed');

  if (willBeOpen) {
    container.classList.remove('collapsed');
    if (pickerBox) pickerBox.classList.remove('is-collapsed');
    if (header) {
      header.classList.add('is-open');
      header.title = 'اضغط لطي قسم الضبط والملاحظات';
    }
    if (badgeText) badgeText.textContent = 'إخفاء قسم الضبط والملاحظات';
    localStorage.setItem('tajweed_picker_collapsed', 'false');
  } else {
    container.classList.add('collapsed');
    if (pickerBox) pickerBox.classList.add('is-collapsed');
    if (header) {
      header.classList.remove('is-open');
      header.title = 'اضغط لعرض قسم الضبط والملاحظات';
    }
    if (badgeText) badgeText.textContent = 'عرض قسم الضبط والملاحظات';
    localStorage.setItem('tajweed_picker_collapsed', 'true');
  }
}

function initTajweedPickerCollapse() {
  const container = document.getElementById('tajweedPickerCollapsible');
  if (!container) return;
  const saved = localStorage.getItem('tajweed_picker_collapsed');
  // افتراضياً تكون مطوية (مخفية) كما طلب المستخدم تماماً إلا إذا فتحها يدوياً
  const shouldOpen = (saved === 'false');
  toggleTajweedPicker(shouldOpen);
}

// ========================================================
// دالة طي وفرد قسم الملاحظات الخاصة
// ========================================================
function toggleMasterySection(forceOpen = null) {
  const card = document.getElementById('masteryTrackingSection');
  const body = document.getElementById('masterySectionBody');
  const header = document.getElementById('masterySectionHeaderToggle');
  const badgeText = document.getElementById('masteryToggleText');
  if (!card || !body) return;

  const isCurrentlyOpen = (body.style.display !== 'none');
  const willBeOpen = forceOpen !== null ? forceOpen : !isCurrentlyOpen;

  if (willBeOpen) {
    body.style.display = 'block';
    card.classList.add('is-open');
    if (header) header.title = 'اضغط لطي الملاحظات الخاصة';
    if (badgeText) badgeText.textContent = 'إخفاء الملاحظات الخاصة';
  } else {
    body.style.display = 'none';
    card.classList.remove('is-open');
    if (header) header.title = 'اضغط لعرض الملاحظات الخاصة';
    if (badgeText) badgeText.textContent = 'عرض الملاحظات الخاصة';
  }
}
window.toggleMasterySection = toggleMasterySection;

// ============================================================================

// --- إدارة نافذة وبوابة ميزان الإتقان والاستحقاق (قرارات ختام الختمة القرآنيّة) ---

function populateMizanSurahsList() {
  const customSelect = document.getElementById('mizanCustomSurahSelect');
  if (!customSelect || customSelect.options.length > 5) return;

  const sessSurah = document.getElementById('sessSurah');
  if (sessSurah && sessSurah.options.length > 1) {
    customSelect.innerHTML = '';
    for (let i = 0; i < sessSurah.options.length; i++) {
      const opt = sessSurah.options[i];
      if (!opt.value) continue;
      const newOpt = document.createElement('option');
      newOpt.value = opt.value;
      newOpt.textContent = opt.textContent;
      if (opt.value === 'الفاتحة' || opt.value.includes('الفاتحة')) {
        newOpt.selected = false;
      }
      customSelect.appendChild(newOpt);
    }
    // اختيار سورة البقرة كأول خيار بديل نموذجي
    if (customSelect.options.length > 1) {
      customSelect.selectedIndex = 1;
    }
  } else if (window.appState && window.appState.surahsInfo) {
    customSelect.innerHTML = '';
    window.appState.surahsInfo.forEach(s => {
      const newOpt = document.createElement('option');
      newOpt.value = s.name;
      newOpt.textContent = `${s.number}. سورة ${s.name}`;
      newOpt.dataset.ayahCount = s.ayah_count || 100;
      customSelect.appendChild(newOpt);
    });
    if (customSelect.options.length > 1) {
      customSelect.selectedIndex = 1;
    }
  }
}
window.populateMizanSurahsList = populateMizanSurahsList;

function toggleMizanStartSurahCustom(isCustom) {
  const customBox = document.getElementById('mizanCustomFieldsBox');
  const lblFatihah = document.getElementById('lblMizanStartChoiceFatihah');
  const lblCustom = document.getElementById('lblMizanStartChoiceCustom');
  const radFatihah = document.getElementById('mizanStartChoiceFatihah');
  const radCustom = document.getElementById('mizanStartChoiceCustom');

  if (isCustom) {
    if (customBox) customBox.style.display = 'flex';
    if (lblFatihah) lblFatihah.classList.remove('active');
    if (lblCustom) lblCustom.classList.add('active');
    if (radCustom) radCustom.checked = true;
    populateMizanSurahsList();
  } else {
    if (customBox) customBox.style.display = 'none';
    if (lblFatihah) lblFatihah.classList.add('active');
    if (lblCustom) lblCustom.classList.remove('active');
    if (radFatihah) radFatihah.checked = true;
  }
}
window.toggleMizanStartSurahCustom = toggleMizanStartSurahCustom;

function onMizanCustomSurahChanged(surahVal) {
  const fromInput = document.getElementById('mizanCustomFromVerse');
  const toInput = document.getElementById('mizanCustomToVerse');
  if (fromInput) fromInput.value = 1;
  if (toInput) toInput.value = 7;
}
window.onMizanCustomSurahChanged = onMizanCustomSurahChanged;

function validateMizanCustomVerses() {
  const fromInput = document.getElementById('mizanCustomFromVerse');
  const toInput = document.getElementById('mizanCustomToVerse');
  if (fromInput && parseInt(fromInput.value) < 1) fromInput.value = 1;
  if (toInput && fromInput && parseInt(toInput.value) < parseInt(fromInput.value)) {
    toInput.value = fromInput.value;
  }
}
window.validateMizanCustomVerses = validateMizanCustomVerses;

function openMizanKhatmahModal() {
  const modal = document.getElementById('mizanKhatmahModal');
  if (!modal) return;

  // إعادة ضبط خيار الابتداء دائماً على سورة الفاتحة (الخيار التلقائي)
  toggleMizanStartSurahCustom(false);

  // جلب اسم الطالب الحالي من استمارة الجلسات أو ملف الطالب
  const sessStudentSelect = document.getElementById('sessStudentSelect');
  const profileStudentSelect = document.getElementById('profileStudentSelect');
  const studentId = (sessStudentSelect && sessStudentSelect.value ? parseInt(sessStudentSelect.value) : null) ||
                    (profileStudentSelect && profileStudentSelect.value ? parseInt(profileStudentSelect.value) : null) ||
                    (window.appState && window.appState.activeSessionStudentId ? window.appState.activeSessionStudentId : null);

  const studentNameEl = document.getElementById('mizanCurrentStudentName');
  const statusBadgeEl = document.getElementById('mizanStudentStatusBadge');

  if (studentId && window.appState && window.appState.students) {
    const studentObj = window.appState.students.find(s => s.id === studentId);
    if (studentObj) {
      const nick = studentObj.nickname ? ` (${studentObj.nickname})` : '';
      if (studentNameEl) studentNameEl.textContent = `${studentObj.name}${nick}`;
      if (statusBadgeEl) {
        statusBadgeEl.textContent = 'جاهز للتقييم والتوثيق';
        statusBadgeEl.style.background = '#e0f2fe';
        statusBadgeEl.style.color = '#0369a1';
        statusBadgeEl.style.borderColor = '#bae6fd';
      }
    } else if (sessStudentSelect && sessStudentSelect.selectedIndex > 0) {
      if (studentNameEl) studentNameEl.textContent = sessStudentSelect.options[sessStudentSelect.selectedIndex].text;
      if (statusBadgeEl) {
        statusBadgeEl.textContent = 'جاهز للتقييم والتوثيق';
        statusBadgeEl.style.background = '#e0f2fe';
        statusBadgeEl.style.color = '#0369a1';
        statusBadgeEl.style.borderColor = '#bae6fd';
      }
    }
  } else if (sessStudentSelect && sessStudentSelect.selectedIndex > 0) {
    if (studentNameEl) studentNameEl.textContent = sessStudentSelect.options[sessStudentSelect.selectedIndex].text;
    if (statusBadgeEl) {
      statusBadgeEl.textContent = 'جاهز للتقييم والتوثيق';
      statusBadgeEl.style.background = '#e0f2fe';
      statusBadgeEl.style.color = '#0369a1';
      statusBadgeEl.style.borderColor = '#bae6fd';
    }
  } else {
    if (studentNameEl) studentNameEl.textContent = '⚠️ لم يتم تحديد طالب بعد من الاستمارة';
    if (statusBadgeEl) {
      statusBadgeEl.textContent = 'تنبيه: اختر طالباً';
      statusBadgeEl.style.background = '#fef3c7';
      statusBadgeEl.style.color = '#92400e';
      statusBadgeEl.style.borderColor = '#fde68a';
    }
  }

  modal.style.display = 'flex';
  modal.classList.add('active');

  // إغلاق النافذة عند النقر على الخلفية المعتمة
  if (!modal.dataset.overlayClickBound) {
    modal.addEventListener('click', function(ev) {
      if (ev.target === modal) {
        closeMizanKhatmahModal();
      }
    });
    modal.dataset.overlayClickBound = 'true';
  }

  // تفعيل سحب النافذة
  const dialog = document.getElementById('mizanKhatmahDialog');
  const handle = document.getElementById('mizanModalDragHandle');
  if (dialog && handle && typeof makeModalDraggable === 'function' && !dialog.dataset.dragInit) {
    makeModalDraggable(dialog, handle);
    dialog.dataset.dragInit = 'true';
  }
}
window.openMizanKhatmahModal = openMizanKhatmahModal;

function closeMizanKhatmahModal() {
  const modal = document.getElementById('mizanKhatmahModal');
  if (modal) {
    modal.style.display = 'none';
    modal.classList.remove('active');
  }
}
window.closeMizanKhatmahModal = closeMizanKhatmahModal;

async function handleMizanDecisionClick(decisionType) {
  // فحص خيار الابتداء المختار (سورة الفاتحة تلقائياً أو موضع مخصص يحدده المقرئ)
  const radCustom = document.getElementById('mizanStartChoiceCustom');
  const isCustom = radCustom && radCustom.checked;

  let startSurah = 'الفاتحة';
  let startFromVerse = 1;
  let startToVerse = 7;

  if (isCustom) {
    const selSurah = document.getElementById('mizanCustomSurahSelect');
    const inFrom = document.getElementById('mizanCustomFromVerse');
    const inTo = document.getElementById('mizanCustomToVerse');
    if (selSurah && selSurah.value) {
      startSurah = selSurah.value;
    }
    if (inFrom && inFrom.value) {
      startFromVerse = parseInt(inFrom.value) || 1;
    }
    if (inTo && inTo.value) {
      startToVerse = parseInt(inTo.value) || startFromVerse;
    }
  }

  // حفظ موضع البداية في حالة التطبيق للاستخدام عند إعادة التهيئة بعد التوثيق
  const sessStudentSelect = document.getElementById('sessStudentSelect');
  const studentId = sessStudentSelect && sessStudentSelect.value ? parseInt(sessStudentSelect.value) : null;
  if (studentId) {
    appState.pendingKhatmahStart = {
      studentId: studentId,
      surah: startSurah,
      fromVerse: startFromVerse,
      toVerse: startToVerse
    };
  }

  // تطبيق موضع الابتداء فورياً على استمارة الجلسات الرئيسية
  const sessSurah = document.getElementById('sessSurah');
  const sessFrom = document.getElementById('sessFromVerse');
  const sessTo = document.getElementById('sessToVerse');

  if (sessSurah) {
    sessSurah.value = startSurah;
    if (typeof onSurahChanged === 'function') {
      try { await onSurahChanged(); } catch (e) {}
    }
  }
  if (sessFrom) sessFrom.value = startFromVerse;
  if (sessTo) sessTo.value = startToVerse;

  // إخفاء زر متابعة من حيث توقف وتصفير بطاقة الجلسة السابقة
  const continueBtn = document.getElementById('btnContinueFromLast');
  if (continueBtn) continueBtn.style.display = 'none';
  if (typeof resetBoxes === 'function') resetBoxes('-');

  // تحديث الحسابات والتذييل
  if (typeof onAyahInput === 'function') {
    try { onAyahInput(); } catch (e) {}
  }
  if (typeof calculateJuzAndRub === 'function') {
    try {
      const pageEl = document.getElementById('sessPageNumber');
      if (pageEl && pageEl.value) {
        calculateJuzAndRub(parseInt(pageEl.value));
      }
    } catch (e) {}
  }

  // تحديث شارة الجلسة في شاشة التسميع
  const badgeEl = document.getElementById('lastSessDateBadge');
  if (badgeEl) {
    badgeEl.textContent = `بداية ختمة جديدة - سورة ${startSurah} (${startFromVerse}-${startToVerse})`;
    badgeEl.title = `تم توجيه الطالب لبدء الختمة الجديدة من سورة ${startSurah}`;
  }

  // إغلاق نافذة الميزان
  closeMizanKhatmahModal();

  // فتح نافذة التوثيق الرسمية المعتمدة
  if (decisionType === 'ijazah') {
    if (typeof handleMainKhatmIjazahClick === 'function') {
      handleMainKhatmIjazahClick();
    }
  } else if (decisionType === 'no-ijazah') {
    if (typeof handleMainKhatmNoIjazahClick === 'function') {
      handleMainKhatmNoIjazahClick();
    }
  }

  // إشعار تأكيدي للمقرئ
  if (typeof showToast === 'function') {
    if (!isCustom) {
      showToast('🌿 تم توجيه الطالب لبدء الختمة الجديدة من سورة الفاتحة تلقائياً، واستمارة التسميع مهيأة للمتابعة', 'success', 5000);
    } else {
      showToast(`⚙️ تم توجيه الطالب لبدء الختمة الجديدة من سورة ${startSurah} (${startFromVerse}-${startToVerse}) حسب تحديدكم`, 'success', 5000);
    }
  }
}
window.handleMizanDecisionClick = handleMizanDecisionClick;

// ============================================================================

// --- دوال أزرار توثيق الختمة القرآنيّة في شاشة الجلسات الرئيسية ---

// ============================================================================

function handleMainKhatmIjazahClick() {

  const sessStudentSelect = document.getElementById('sessStudentSelect');

  const studentId = sessStudentSelect && sessStudentSelect.value ? parseInt(sessStudentSelect.value) : null;

  if (!studentId) {

    if (typeof showToast === 'function') {

      showToast('يرجى اختيار طالب أولاً من قائمة الطلاب لتوثيق الختمة', 'warning');

    }

    if (sessStudentSelect) sessStudentSelect.focus();

    return;

  }

  if (typeof openKhatmIjazahModal === 'function') {

    openKhatmIjazahModal(null, studentId);

  }

}

window.handleMainKhatmIjazahClick = handleMainKhatmIjazahClick;

function handleMainKhatmNoIjazahClick() {

  const sessStudentSelect = document.getElementById('sessStudentSelect');

  const studentId = sessStudentSelect && sessStudentSelect.value ? parseInt(sessStudentSelect.value) : null;

  if (!studentId) {

    if (typeof showToast === 'function') {

      showToast('يرجى اختيار طالب أولاً من قائمة الطلاب لتوثيق الختمة', 'warning');

    }

    if (sessStudentSelect) sessStudentSelect.focus();

    return;

  }

  if (typeof openKhatmNoIjazahModal === 'function') {

    openKhatmNoIjazahModal(null, studentId);

  }

}

window.handleMainKhatmNoIjazahClick = handleMainKhatmNoIjazahClick;

function toggleKhatmReasonChip(chipEl, reasonText) {

  const textarea = document.getElementById('khatmNoIjRecommendations');

  if (!textarea) return;

  const currentVal = textarea.value.trim();

  const cleanReason = reasonText.trim();

  if (currentVal.includes(cleanReason)) {

    let updated = currentVal

      .replace(new RegExp('(?:^|\\s*•\\s*)' + cleanReason.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), '')

      .trim();

    if (updated.startsWith('•')) {

      updated = updated.substring(1).trim();

    }

    textarea.value = updated;

    if (chipEl) chipEl.classList.remove('active');

  } else {

    if (currentVal.length > 0) {

      textarea.value = currentVal + ' • ' + cleanReason;

    } else {

      textarea.value = cleanReason;

    }

    if (chipEl) chipEl.classList.add('active');

    if (typeof showToast === 'function') {

      showToast('أُضيف السبب لملاحظات وتوجيهات الختمة', 'info');

    }

  }

  textarea.dispatchEvent(new Event('input', { bubbles: true }));

}

window.toggleKhatmReasonChip = toggleKhatmReasonChip;


// Safe stubs for editor modals
window.openSheikhAsanidModal = function() { console.log('[Info] Sheikh Asanid Editor is disabled.'); };
window.closeSheikhAsanidModal = function() {};
window.openIjazahFramesManager = function() { console.log('[Info] Ijazah Frames Manager is disabled.'); };
window.closeIjazahFramesManager = function() {};
window.openTemplatesManagerModal = function() {};
window.closeTemplatesManagerModal = function() {};
window.openAsanidFromCurrentSheikhModal = function() {};


/* ==========================================================================
   إدارة وتخصيص جمل تقدير الأداء العام (Performance Grades Management)
   ========================================================================== */

async function loadPerformanceGrades(preservedVal = null) {
  try {
    const res = await fetch('/api/grades');
    if (res.ok) {
      const grades = await res.json();
      appState.performanceGrades = grades;
      populateGradeSelect(grades, preservedVal);
    }
  } catch (err) {
    console.error('خطأ في تحميل جمل التقدير:', err);
  }
}

function populateGradeSelect(grades, targetVal = null) {
  const select = document.getElementById('sessGrade');
  if (!select) return;

  const currentVal = targetVal !== null ? targetVal : select.value;
  select.innerHTML = '<option value="">-- تقدير الأداء العام (لم يُحدد بعد) --</option>';

  (grades || []).forEach(g => {
    const opt = document.createElement('option');
    opt.value = g.grade_text;
    opt.textContent = g.grade_text;
    select.appendChild(opt);
  });

  setSelectValueSafely(select, currentVal || '', { allowDynamic: true });
}

function openGradeManagementModal() {
  const modal = document.getElementById('gradeManagementModal');
  if (!modal) return;
  modal.style.display = 'flex';
  const input = document.getElementById('newGradeInput');
  if (input) {
    input.value = '';
    setTimeout(() => input.focus(), 150);
  }
  renderGradeManagementList();
}

function closeGradeManagementModal() {
  const modal = document.getElementById('gradeManagementModal');
  if (!modal) return;
  modal.style.display = 'none';
}

function renderGradeManagementList() {
  const container = document.getElementById('gradeManagementList') || document.getElementById('gradesManagementList');
  if (!container) return;

  const grades = appState.performanceGrades || [];
  if (grades.length === 0) {
    container.innerHTML = '<div style="text-align: center; color: #64748b; padding: 2rem;">لا توجد خيارات تقدير حالياً. أضف خياراً جديداً من الأعلى أو اضغط استعادة الافتراضي.</div>';
    return;
  }

  container.innerHTML = grades.map((g, idx) => {
    const isFirst = idx === 0;
    const isLast = idx === grades.length - 1;
    return `
    <div class="grade-item-row" data-id="${g.id}">
      <div class="grade-reorder-group">
        <button type="button" class="btn-grade-reorder" onclick="moveGrade(${g.id}, 'up')" ${isFirst ? 'disabled' : ''} title="${isFirst ? 'أعلى القائمة' : 'تقديم للأعلى'}">
          ▲
        </button>
        <button type="button" class="btn-grade-reorder" onclick="moveGrade(${g.id}, 'down')" ${isLast ? 'disabled' : ''} title="${isLast ? 'أسفل القائمة' : 'تأخير للأسفل'}">
          ▼
        </button>
      </div>
      <span class="grade-item-text" id="gradeText_${g.id}">${escapeHtml(g.grade_text)}</span>
      <div style="display: flex; gap: 0.4rem; align-items: center;">
        <button type="button" class="btn-grade-action edit" onclick="editGrade(${g.id})" title="تعديل هذا التقدير">
          ✏️ تعديل
        </button>
        <button type="button" class="btn-grade-action delete" onclick="deleteGrade(${g.id})" title="حذف هذا التقدير">
          🗑️ حذف
        </button>
      </div>
    </div>
  `;
  }).join('');
}

let isReorderingGrades = false;
async function moveGrade(gradeId, direction) {
  if (isReorderingGrades) return;
  const grades = appState.performanceGrades || [];
  const idx = grades.findIndex(g => g.id === gradeId);
  if (idx === -1) return;

  if (direction === 'up' && idx > 0) {
    const temp = grades[idx];
    grades[idx] = grades[idx - 1];
    grades[idx - 1] = temp;
  } else if (direction === 'down' && idx < grades.length - 1) {
    const temp = grades[idx];
    grades[idx] = grades[idx + 1];
    grades[idx + 1] = temp;
  } else {
    return;
  }

  // تحديث فوري وسريع للواجهة (Optimistic UI Update)
  renderGradeManagementList();
  const currentVal = document.getElementById('sessGrade')?.value;
  populateGradeSelect(grades, currentVal);

  isReorderingGrades = true;
  try {
    const orderedIds = grades.map(g => g.id);
    const res = await fetch('/api/grades/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ordered_ids: orderedIds })
    });
    if (res.ok) {
      const data = await res.json();
      if (data.grades) {
        appState.performanceGrades = data.grades;
        populateGradeSelect(data.grades, currentVal);
      }
    } else {
      showToast('تعذر حفظ الترتيب الجديد', 'error');
      await loadPerformanceGrades(currentVal);
      renderGradeManagementList();
    }
  } catch (err) {
    console.error('خطأ في إعادة الترتيب:', err);
    showToast('خطأ في الاتصال بالخادم', 'error');
  } finally {
    isReorderingGrades = false;
  }
}

async function addNewGrade() {
  const input = document.getElementById('newGradeInput');
  if (!input) return;
  const text = input.value.trim();
  if (!text) {
    showToast('يرجى كتابة نص التقدير أولاً', 'warning');
    input.focus();
    return;
  }

  try {
    const res = await fetch('/api/grades', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ grade_text: text })
    });
    const data = await res.json();
    if (res.ok) {
      showToast('تمت إضافة جملة التقدير بنجاح', 'success');
      input.value = '';
      await loadPerformanceGrades();
      renderGradeManagementList();
    } else {
      showToast(data.detail || 'حدث خطأ أثناء الإضافة', 'error');
    }
  } catch (e) {
    showToast('خطأ في الاتصال بالخادم', 'error');
  }
}

async function editGrade(id) {
  const grade = (appState.performanceGrades || []).find(g => g.id === id);
  if (!grade) return;

  const currentVal = document.getElementById('sessGrade')?.value;
  const newText = prompt('تعديل نص التقدير:', grade.grade_text);
  if (newText === null) return;
  const trimmed = newText.trim();
  if (!trimmed) {
    showToast('لا يمكن حفظ نص فارغ للتقدير', 'warning');
    return;
  }
  if (trimmed === grade.grade_text) return;

  try {
    const res = await fetch(`/api/grades/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ grade_text: trimmed })
    });
    const data = await res.json();
    if (res.ok) {
      showToast('تم تعديل التقدير بنجاح', 'success');
      // If the currently selected grade was the one edited, update the selection too
      const nextVal = (currentVal === grade.grade_text) ? trimmed : currentVal;
      await loadPerformanceGrades(nextVal);
      renderGradeManagementList();
    } else {
      showToast(data.detail || 'حدث خطأ أثناء التعديل', 'error');
    }
  } catch (e) {
    showToast('خطأ في الاتصال بالخادم', 'error');
  }
}

async function deleteGrade(id) {
  const grade = (appState.performanceGrades || []).find(g => g.id === id);
  if (!grade) return;

  if (!confirm(`هل أنت متأكد من حذف التقدير: "${grade.grade_text}"؟`)) {
    return;
  }

  const currentVal = document.getElementById('sessGrade')?.value;

  try {
    const res = await fetch(`/api/grades/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('تم حذف التقدير بنجاح', 'info');
      // If the currently selected grade was deleted, reset to empty
      const nextVal = (currentVal === grade.grade_text) ? '' : currentVal;
      await loadPerformanceGrades(nextVal);
      renderGradeManagementList();
    } else {
      showToast('تعذر حذف التقدير', 'error');
    }
  } catch (e) {
    showToast('خطأ في الاتصال بالخادم', 'error');
  }
}

async function resetDefaultGrades() {
  if (!confirm('هل أنت متأكد من استعادة خيارات التقدير الافتراضية؟ سيتم إعادة تعيين القائمة إلى الجمل النموذجية الخمس.')) {
    return;
  }

  try {
    const res = await fetch('/api/grades/reset', { method: 'POST' });
    if (res.ok) {
      showToast('تمت استعادة خيارات التقدير الافتراضية بنجاح', 'success');
      await loadPerformanceGrades();
      renderGradeManagementList();
    }
  } catch (e) {
    showToast('خطأ في الاتصال بالخادم', 'error');
  }
}

window.loadPerformanceGrades = loadPerformanceGrades;
window.populateGradeSelect = populateGradeSelect;
window.openGradeManagementModal = openGradeManagementModal;
window.closeGradeManagementModal = closeGradeManagementModal;
window.renderGradeManagementList = renderGradeManagementList;
window.addNewGrade = addNewGrade;
window.editGrade = editGrade;
window.deleteGrade = deleteGrade;
window.resetDefaultGrades = resetDefaultGrades;
window.moveGrade = moveGrade;

// ==========================================
// نسخ بريد المشرف العام لإرسال المقترحات
// ==========================================
function copyFeedbackEmail() {
  const email = 'ibnabbaspl@gmail.com';
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(email).then(function() {
      if (typeof showToast === 'function') {
        showToast('تم نسخ البريد الإلكتروني بنجاح: ' + email, 'success');
      } else {
        alert('تم نسخ البريد الإلكتروني: ' + email);
      }
    }).catch(function() {
      fallbackCopyFeedbackEmail(email);
    });
  } else {
    fallbackCopyFeedbackEmail(email);
  }
}

function fallbackCopyFeedbackEmail(text) {
  var ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  try {
    document.execCommand('copy');
    if (typeof showToast === 'function') {
      showToast('تم نسخ البريد الإلكتروني بنجاح: ' + text, 'success');
    } else {
      alert('تم نسخ البريد الإلكتروني: ' + text);
    }
  } catch (err) {
    prompt('عنوان البريد الإلكتروني (انسخه من هنا):', text);
  }
  document.body.removeChild(ta);
}

// ==========================================
// التبديل بين شاشات قسم حول المنظومة الفرعية
// ==========================================
function switchAboutSubtab(subtabId) {
  var subviews = ['aboutSubViewWaqf', 'aboutSubViewFeedback', 'aboutSubViewSysInfo', 'aboutSubViewFuture'];
  subviews.forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });

  var buttons = ['btnSubtabWaqf', 'btnSubtabFeedback', 'btnSubtabSysInfo', 'btnSubtabFuture'];
  buttons.forEach(function(id) {
    var btn = document.getElementById(id);
    if (btn) btn.classList.remove('active');
  });

  var titleEl = document.getElementById('aboutMainTitle');
  var descEl = document.getElementById('aboutMainDesc');

  if (subtabId === 'waqf') {
    var v = document.getElementById('aboutSubViewWaqf');
    if (v) v.style.display = 'block';
    var b = document.getElementById('btnSubtabWaqf');
    if (b) b.classList.add('active');
    if (titleEl) titleEl.textContent = 'حول المنظومة المباركة (وقفٌ للهِ تعالى)';
    if (descEl) descEl.textContent = 'التعريف بمقرأة التبيان لعلوم القرآن، وإعلان الوقف الخالص لوجه الله لكل مسلم يتصدر لإقراء كتاب الله، وكلمة خادم القرآن الشيخ ابن عباس الفلسطيني.';
  } else if (subtabId === 'feedback') {
    var v = document.getElementById('aboutSubViewFeedback');
    if (v) v.style.display = 'block';
    var b = document.getElementById('btnSubtabFeedback');
    if (b) b.classList.add('active');
    if (titleEl) titleEl.textContent = 'رَجَاءٌ وَدَعْوَةٌ لِأَهْلِ الْقُرْآنِ (المقترحات والتواصل)';
    if (descEl) descEl.textContent = 'باب الشورى والتناصح مفتوح لأهل القرآن الكريم لتقديم ملحوظاتهم ومقترحاتهم للارتقاء بهذا العمل الوقفي المبارك.';
  } else if (subtabId === 'sysinfo') {
    var v = document.getElementById('aboutSubViewSysInfo');
    if (v) v.style.display = 'block';
    var b = document.getElementById('btnSubtabSysInfo');
    if (b) b.classList.add('active');
    if (titleEl) titleEl.textContent = 'بيئة التشغيل المعتمدة والتوافق التقني';
    if (descEl) descEl.textContent = 'المواصفات الفنية وبيئات التشغيل المعتمدة لمنظومة مقرأة التبيان لأنظمة ويندوز 10 و 11.';
  } else if (subtabId === 'future') {
    var v = document.getElementById('aboutSubViewFuture');
    if (v) v.style.display = 'block';
    var b = document.getElementById('btnSubtabFuture');
    if (b) b.classList.add('active');
    if (titleEl) titleEl.textContent = 'الآفاق والترقيات المستقبلية للمنظومة';
    if (descEl) descEl.textContent = 'خارطة التطوير الهندسي: توثيق أسانيد الشيوخ بالسند المتصل وتحرير الإجازات القرآنية بنقرة زر واحدة.';
  }
}

/* =========================================================
   إدارة قائمة الإعدادات المنسدلة والتحديثات واستعادة قاعدة البيانات
   ========================================================= */

window.toggleNavSettingsMenu = function(event) {
  if (event) event.stopPropagation();
  const menu = document.getElementById('navSettingsMenu');
  const btn = document.getElementById('btnNavSettings');
  if (!menu) return;
  const isHidden = menu.classList.contains('hidden') || menu.style.display === 'none';
  if (isHidden) {
    menu.classList.remove('hidden');
    menu.style.display = 'block';
    if (btn) btn.classList.add('open');
  } else {
    menu.classList.add('hidden');
    menu.style.display = 'none';
    if (btn) btn.classList.remove('open');
  }
};

window.closeNavSettingsMenu = function() {
  const menu = document.getElementById('navSettingsMenu');
  const btn = document.getElementById('btnNavSettings');
  if (menu) {
    menu.classList.add('hidden');
    menu.style.display = 'none';
  }
  if (btn) btn.classList.remove('open');
};

document.addEventListener('click', function(e) {
  const wrap = document.getElementById('navSettingsDropdownWrap');
  if (wrap && !wrap.contains(e.target)) {
    closeNavSettingsMenu();
  }
});

window.onNavAboutMenuItemClick = function() {
  closeNavSettingsMenu();
  if (typeof switchScreen === 'function') {
    switchScreen('screen-about');
  }
};

// ---------------------------------------------------------
// منظومة التحديث التلقائي والترقية المباشرة
// ---------------------------------------------------------

appState.latestUpdateData = null;

window.checkForAppUpdates = async function(isManual = false) {
  try {
    const res = await fetch(`/api/system/check-updates?force=${isManual ? 'true' : 'false'}`);
    if (!res.ok) {
      if (isManual && typeof showToast === 'function') {
        showToast('تعذر الاتصال بخادم التحديثات حالياً', 'warning');
      }
      return;
    }
    const data = await res.json();
    appState.latestUpdateData = data;

    const badgeDot = document.getElementById('navUpdateBadgeDot');
    const itemBadge = document.getElementById('settingsItemUpdateBadge');
    const itemDesc = document.getElementById('settingsItemUpdateDesc');
    const banner = document.getElementById('updateNotificationBanner');
    const bannerVer = document.getElementById('updateBannerVersion');

    if (data.has_update) {
      if (badgeDot) badgeDot.classList.remove('hidden');
      if (itemBadge) itemBadge.classList.remove('hidden');
      if (itemDesc) itemDesc.textContent = `يتوفر الإصدار الجديد (v${data.latest_version}) 🚀`;
      if (bannerVer) bannerVer.textContent = `v${data.latest_version}`;

      const snoozed = sessionStorage.getItem('tibyan_update_snooze');
      if (banner && !snoozed) {
        banner.classList.remove('hidden');
        banner.style.display = 'block';
      }

      if (isManual) {
        openUpdateModal();
      }
    } else {
      if (badgeDot) badgeDot.classList.add('hidden');
      if (itemBadge) itemBadge.classList.add('hidden');
      if (itemDesc) itemDesc.textContent = `أنت تستخدم أحدث إصدار (v${data.current_version})`;
      if (banner) {
        banner.classList.add('hidden');
        banner.style.display = 'none';
      }

      if (isManual && typeof showToast === 'function') {
        if (data.status === 'offline') {
          showToast('أنت في وضع عدم الاتصال (لم يتم فحص GitHub)', 'info');
        } else {
          showToast(`أنت تستخدم أحدث إصدار للمقرأة بالفعل (v${data.current_version}) 🟢`, 'success');
        }
      }
    }
  } catch (err) {
    if (isManual && typeof showToast === 'function') {
      showToast('تعذر فحص التحديثات (وضع عدم الاتصال)', 'info');
    }
  }
};

window.onCheckUpdatesMenuItemClick = function() {
  closeNavSettingsMenu();
  checkForAppUpdates(true);
};

window.dismissUpdateBanner = function() {
  const banner = document.getElementById('updateNotificationBanner');
  if (banner) {
    banner.classList.add('hidden');
    banner.style.display = 'none';
  }
  sessionStorage.setItem('tibyan_update_snooze', 'true');
};

window.openUpdateModal = function() {
  closeNavSettingsMenu();
  const modal = document.getElementById('updateAppModal');
  if (!modal) return;

  const data = appState.latestUpdateData || {
    current_version: '1.0.0',
    latest_version: '1.0.0',
    release_title: 'مقرأة التبيان لعلوم القرآن',
    release_notes: 'لا توجد ملاحظات إصدار متاحة حالياً.',
    html_url: 'https://github.com/ibnabbaspl-ship-it/Tibyan-Quran-Desktop-App/releases/latest',
    download_url: 'https://github.com/ibnabbaspl-ship-it/Tibyan-Quran-Desktop-App/releases/latest',
    asset_size_mb: 44.2
  };

  const curEl = document.getElementById('updateModalCurrentVer');
  const latEl = document.getElementById('updateModalLatestVer');
  const titleEl = document.getElementById('updateModalReleaseTitle');
  const dateEl = document.getElementById('updateModalReleaseDate');
  const notesEl = document.getElementById('updateModalNotesContent');
  const dlBtn = document.getElementById('btnDownloadUpdateDirect');
  const ghBtn = document.getElementById('btnOpenGitHubRelease');
  const sizeEl = document.getElementById('updateModalAssetSize');

  if (curEl) curEl.textContent = `v${data.current_version}`;
  if (latEl) latEl.textContent = `v${data.latest_version}`;
  if (titleEl) titleEl.textContent = data.release_title || `الإصدار v${data.latest_version}`;
  if (dateEl) dateEl.textContent = data.published_at ? `تاريخ النشر: ${data.published_at.substring(0, 10)}` : '';
  if (notesEl) notesEl.textContent = data.release_notes || 'تحسينات عامة على المنظومة واستقرار الواجهات.';
  if (dlBtn) dlBtn.href = data.download_url || data.html_url;
  if (ghBtn) ghBtn.href = data.html_url || 'https://github.com/ibnabbaspl-ship-it/Tibyan-Quran-Desktop-App/releases';
  if (sizeEl && data.asset_size_mb) sizeEl.textContent = `(${data.asset_size_mb} MB)`;

  modal.style.display = 'flex';
};

window.closeUpdateModal = function() {
  const modal = document.getElementById('updateAppModal');
  if (modal) modal.style.display = 'none';
};

// ---------------------------------------------------------
// منظومة استعادة قاعدة البيانات والرجوع للنسخ السابقة
// ---------------------------------------------------------

let selectedRestoreBackup = null;

window.openRestoreDatabaseModal = function() {
  closeNavSettingsMenu();
  const modal = document.getElementById('restoreDatabaseModal');
  if (!modal) return;
  modal.style.display = 'flex';
  loadAvailableBackupsList();
};

window.closeRestoreDatabaseModal = function() {
  const modal = document.getElementById('restoreDatabaseModal');
  if (modal) modal.style.display = 'none';
  selectedRestoreBackup = null;
};

window.loadAvailableBackupsList = async function() {
  const listEl = document.getElementById('restoreBackupsList');
  const btnConfirm = document.getElementById('btnConfirmRestore');
  const summaryEl = document.getElementById('restoreSelectedSummary');
  if (!listEl) return;

  listEl.innerHTML = '<div style="text-align: center; padding: 2rem; color: #64748b;">جاري قراءة النسخ الاحتياطية المتوفرة...</div>';
  if (btnConfirm) {
    btnConfirm.disabled = true;
    btnConfirm.style.opacity = '0.5';
    btnConfirm.style.cursor = 'not-allowed';
    btnConfirm.textContent = 'تأكيد استرجاع النسخة المحددة';
  }
  if (summaryEl) summaryEl.textContent = 'يرجى تحديد نقطة استرجاع من القائمة أعلاه';
  selectedRestoreBackup = null;

  try {
    const res = await fetch('/api/system/backups');
    if (!res.ok) throw new Error('فشل جلب النسخ الاحتياطية');
    const data = await res.json();
    const backups = data.backups || [];

    if (backups.length === 0) {
      listEl.innerHTML = '<div style="text-align: center; padding: 2rem; color: #64748b; background: #f8fafc; border-radius: 8px;">لا توجد نسخ احتياطية مسجلة بعد في مجلد auto_backups.</div>';
      return;
    }

    let html = '';
    backups.forEach((b, idx) => {
      const isRec = b.is_recommended;
      const recClass = isRec ? 'recommended' : '';
      const recBadge = isRec ? '<span class="backup-card-badge-rec">⭐ موصى به (الأحدث)</span>' : '';
      const preBadge = b.is_pre_restore ? '<span style="background: #e0e7ff; color: #3730a3; font-size: 0.72rem; font-weight: 700; padding: 0.15rem 0.5rem; border-radius: 999px;">نسخة أمان استرجاع سابق</span>' : '';
      
      const s = b.summary || { students: 0, sheikhs: 0, sessions: 0 };
      const contentSummary = `${s.students} طلاب • ${s.sheikhs} مقرئين • ${s.sessions} جلسة مسجلة`;

      html += `
        <div class="backup-restore-card ${recClass}" id="backupCard_${idx}" onclick="selectBackupItem('${b.filename}', '${b.datetime_str}', ${idx})">
          <div style="display: flex; align-items: flex-start; gap: 0.85rem; flex: 1;">
            <input type="radio" name="selectedBackupRadio" id="radioBackup_${idx}" style="margin-top: 0.35rem; cursor: pointer; accent-color: #047857;">
            <div>
              <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem; flex-wrap: wrap;">
                <strong style="color: #0f172a; font-size: 1rem;">${b.datetime_str}</strong>
                ${recBadge}
                ${preBadge}
                <span style="font-size: 0.78rem; color: #94a3b8; font-family: monospace;">(${b.size_mb} MB)</span>
              </div>
              <div style="font-size: 0.84rem; color: #475569; display: flex; align-items: center; gap: 0.4rem;">
                <span>📊 المحتوى المحفوظ:</span>
                <span style="font-weight: 600; color: #047857;">${contentSummary}</span>
              </div>
            </div>
          </div>
          <button type="button" class="btn btn-outline" style="font-size: 0.82rem; padding: 0.35rem 0.85rem; border-radius: 6px; white-space: nowrap;">
            تحديد 👈
          </button>
        </div>
      `;
    });

    listEl.innerHTML = html;

    if (backups.length > 0) {
      selectBackupItem(backups[0].filename, backups[0].datetime_str, 0);
    }
  } catch (err) {
    listEl.innerHTML = `<div style="text-align: center; padding: 2rem; color: #dc2626;">تعذر تحميل قائمة النسخ الاحتياطية: ${err.message}</div>`;
  }
};

window.selectBackupItem = function(filename, datetimeStr, index) {
  selectedRestoreBackup = { filename, datetimeStr };
  
  document.querySelectorAll('.backup-restore-card').forEach(c => c.style.outline = 'none');
  const card = document.getElementById(`backupCard_${index}`);
  if (card) card.style.outline = '2px solid #047857';

  const radio = document.getElementById(`radioBackup_${index}`);
  if (radio) radio.checked = true;

  const btnConfirm = document.getElementById('btnConfirmRestore');
  const summaryEl = document.getElementById('restoreSelectedSummary');

  if (btnConfirm) {
    btnConfirm.disabled = false;
    btnConfirm.style.opacity = '1';
    btnConfirm.style.cursor = 'pointer';
    btnConfirm.textContent = `تأكيد استرجاع نسخة (${datetimeStr})`;
  }

  if (summaryEl) {
    summaryEl.innerHTML = `النسخة المختارة: <strong style="color: #047857;">${datetimeStr}</strong>`;
  }
};

window.executeDatabaseRestore = async function() {
  if (!selectedRestoreBackup || !selectedRestoreBackup.filename) {
    if (typeof showToast === 'function') showToast('يرجى تحديد نقطة استرجاع أولاً', 'warning');
    return;
  }

  const ok = confirm(`تأكيد نهائي لاستعادة قاعدة البيانات:\n\nسيتم استرجاع سجلات المقرأة إلى تاريخ: (${selectedRestoreBackup.datetimeStr}).\nأي جلسات أو بيانات سُجلت بعد هذا التاريخ لن تظهر في النسخة المستعادة.\n\n(ملاحظة أمان: سيقوم النظام بحفظ نسخة احتياطية من حالتك الحالية فوراً قبل الاسترجاع).\n\nهل تريد المتابعة وتأكيد الاسترجاع الآن؟`);
  if (!ok) return;

  const btnConfirm = document.getElementById('btnConfirmRestore');
  if (btnConfirm) {
    btnConfirm.disabled = true;
    btnConfirm.textContent = 'جاري أخذ نسخة الأمان واسترجاع البيانات...';
  }

  try {
    const res = await fetch('/api/system/restore-backup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: selectedRestoreBackup.filename })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'فشلت عملية الاسترجاع');

    if (typeof showToast === 'function') {
      showToast('تمت استعادة قاعدة البيانات بنجاح تام وحفظ نسخة الأمان 🟢', 'success');
    }

    closeRestoreDatabaseModal();

    setTimeout(() => {
      window.location.reload();
    }, 1200);

  } catch (err) {
    alert(`تعذر استرجاع قاعدة البيانات: ${err.message}`);
    if (btnConfirm) {
      btnConfirm.disabled = false;
      btnConfirm.textContent = `تأكيد استرجاع نسخة (${selectedRestoreBackup.datetimeStr})`;
    }
  }
};

// فحص التحديثات التلقائي الهادئ عند الإقلاع
setTimeout(() => {
  if (typeof checkForAppUpdates === 'function') {
    checkForAppUpdates(false);
  }
}, 3000);

// فحص دوري كل 4 ساعات
setInterval(() => {
  if (typeof checkForAppUpdates === 'function') {
    checkForAppUpdates(false);
  }
}, 4 * 60 * 60 * 1000);

// ==========================================================================
// نظام عزل تمرير عجلة الماوس وحماية النوافذ الخلفية (Scroll Chaining & Isolation)
// ==========================================================================
function initUniversalScrollIsolation() {
  if (window._universalScrollIsolationInitialized) return;
  window._universalScrollIsolationInitialized = true;

  const overlaySelectors = [
    '.modal.active',
    '.modal-overlay.active',
    '.modal-dialog.active',
    '.albahes-modal.active',
    '.swal2-container',
    '[role="dialog"].active'
  ].join(', ');

  window.addEventListener('wheel', function(e) {
    const overlay = e.target.closest(overlaySelectors);
    if (!overlay) return;
    if (overlay.offsetParent === null && window.getComputedStyle(overlay).display === 'none') return;

    const deltaY = e.deltaY;
    if (deltaY !== 0) {
      let scrollableY = null;
      let node = e.target;
      while (node && node !== document.body && node !== document.documentElement) {
        const style = window.getComputedStyle(node);
        const canScrollY = (style.overflowY === 'auto' || style.overflowY === 'scroll') && (node.scrollHeight > node.clientHeight);
        if (canScrollY) {
          scrollableY = node;
          break;
        }
        if (node === overlay) break;
        node = node.parentElement;
      }

      if (!scrollableY) {
        return;
      }

      const isAtTop = scrollableY.scrollTop <= 0;
      const isAtBottom = Math.ceil(scrollableY.scrollTop + scrollableY.clientHeight) >= (scrollableY.scrollHeight - 1.5);

      if ((deltaY < 0 && isAtTop) || (deltaY > 0 && isAtBottom)) {
        e.preventDefault();
      }
    }
  }, { passive: false });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initUniversalScrollIsolation);
} else {
  initUniversalScrollIsolation();
}


/* ==========================================================================
   🌙☀️ نظام تبديل الوضع الداكن / الفاتح — المحطة الأولى
   ========================================================================== */

/**
 * تبديل الوضع بين الداكن والفاتح
 * يحفظ التفضيل في localStorage ويستعيده تلقائياً عند إعادة التحميل
 */
function toggleDarkMode() {
  const html = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';

  // تفعيل انتقال سلس
  html.classList.add('theme-transitioning');

  if (isDark) {
    html.removeAttribute('data-theme');
    localStorage.setItem('tibyan-theme', 'light');
  } else {
    html.setAttribute('data-theme', 'dark');
    localStorage.setItem('tibyan-theme', 'dark');
  }

  // إزالة صنف الانتقال بعد اكتمال الحركة
  setTimeout(() => {
    html.classList.remove('theme-transitioning');
  }, 350);
}

/**
 * تهيئة الوضع المحفوظ عند تحميل الصفحة
 * يُنفّذ فوراً لمنع الوميض (FOUC)
 */
(function initTheme() {
  const saved = localStorage.getItem('tibyan-theme');
  if (saved === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
