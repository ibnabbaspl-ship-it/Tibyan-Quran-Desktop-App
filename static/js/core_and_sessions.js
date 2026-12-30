const GenderGrammar = {
  isFemaleStudent: (stu) => {
    if (!stu) return false;
    if (typeof stu === 'string') return stu.includes('أنثى') || stu.includes('طالبة');
    return (stu.gender || stu.student_gender || '').includes('أنثى') || (stu.gender || stu.student_gender || '').includes('طالبة');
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
    rmSectionLbl.textContent = `طريقة القراءة ${isFem ? 'لهذه الطالبة:' : 'لهذا الطالب:'}`;
  }
  const rmSubHint = document.getElementById('readingModeSubHint');
  if (rmSubHint) {
    rmSubHint.textContent = `💡 تحديد أسلوب التسميع المعتمد ${isFem ? 'للطالبة، مع مرونة التبديل بين الحفظ والنظر بالاتفاق مع المقرئة أو المقرئ' : 'للطالب، مع مرونة التبديل بين الحفظ والنظر بالاتفاق مع المقرئ'}`;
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
  if (pillExcusedText) pillExcusedText.textContent = 'عذر';
  const quickStandingBtn = document.getElementById('btnQuickStandingExcuse');
  if (quickStandingBtn) {
    const hasStanding = Boolean(student && (student.standing_excuse_type === 'permanent' || student.standing_excuse_type === 'until_next_session'));
    quickStandingBtn.classList.toggle('is-active', hasStanding);
    if (student && student.standing_excuse_type === 'permanent') {
      quickStandingBtn.title = `عذر استثنائي دائم مفعّل${student.standing_excuse_reason ? ': ' + student.standing_excuse_reason : ''} — اضغط للتعديل`;
    } else if (student && student.standing_excuse_type === 'until_next_session') {
      quickStandingBtn.title = `عذر استثنائي مؤقت مفعّل حتى الحضور القادم${student.standing_excuse_reason ? ': ' + student.standing_excuse_reason : ''} — اضغط للتعديل`;
    } else {
      quickStandingBtn.title = 'إدارة حالة العذر الاستثنائي المعتمد للطالب (دائم أو مؤقت) في نافذة مستقلة';
    }
  }

  // مزامنة زر تعديل الطالب في البطاقة العلوية
  const editStudentBtn = document.getElementById('btnEditSessStudent');
  if (editStudentBtn) {
    editStudentBtn.style.removeProperty('display');
    editStudentBtn.style.display = 'inline-flex';
    editStudentBtn.classList.remove('hidden');
    if (student) {
      editStudentBtn.innerHTML = `<span>✏️ تعديل</span>`;
      editStudentBtn.title = isFem ? 'تعديل بيانات هذه الطالبة المختارة' : 'تعديل بيانات هذا الطالب المختار';
    } else {
      editStudentBtn.innerHTML = `<span>✏️ تعديل</span>`;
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
    const parsedQueue = JSON.parse(localStorage.getItem('sessionWaitingQueue') || '[]');
    appState.waitingQueue = normalizeWaitingQueue(parsedQueue);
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
    if (window.isSystemShuttingDown) {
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
  const MAQRAA_HUB_SCREENS = new Set([
    'screen-maqraa-hub',
    'screen-students',
    'screen-sheikhs',
    'screen-profile',
    'screen-deleted-students'
  ]);
  document.querySelectorAll('.nav-tab[data-screen]').forEach(t => {
    const ds = t.dataset.screen;
    const isMatched = (ds === targetScreen) || (ds === 'screen-maqraa-hub' && MAQRAA_HUB_SCREENS.has(targetScreen));
    t.classList.toggle('active', isMatched);
  });
  document.querySelectorAll('.screen-view').forEach(s => {
    s.classList.toggle('active', s.id === targetScreen);
  });
  if (targetScreen === 'screen-maqraa-hub') {
    const stuBadge = document.getElementById('hubStudentsCountBadge');
    const shBadge = document.getElementById('hubSheikhsCountBadge');
    const ijBadge = document.getElementById('hubIjazahsCountBadge');
    const archBadge = document.getElementById('hubArchiveCountBadge');
    if (stuBadge) {
      const n = (Array.isArray(appState.students) && appState.students.length)
        ? appState.students.length
        : (document.getElementById('statTotalStudents')?.textContent || '—');
      stuBadge.textContent = `${n} طالب`;
    }
    if (shBadge) {
      const n = Array.isArray(appState.sheikhs) ? appState.sheikhs.length : '—';
      shBadge.textContent = `${n} مقرئ`;
    }
    if (ijBadge) {
      const n = document.getElementById('statTotalIjazahs')?.textContent || '0';
      ijBadge.textContent = `${n} إجازة`;
    }
    if (archBadge) {
      const n = document.getElementById('deletedStudentsBadge')?.textContent || '0';
      archBadge.textContent = `${n} سجل`;
    }
  }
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

          <button type="button" class="btn-chip-tool btn-chip-tool-del" onclick="deleteQuickChip(${chip.id}, '${safeName}')" title="حذف هذا المستطيل">✕ حذف</button>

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
  if (!(await tibyanConfirm(`هل أنت متأكد من إزالة المستطيل "${name}" نهائياً من شريط الأحكام السريعة؟`, { title: 'إزالة مستطيل حكم سريع', tone: 'danger', confirmText: 'إزالة' }))) {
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
  if (!(await tibyanConfirm('هل تريد بالتأكيد استعادة مستطيلات الأحكام السريعة العشرة الأصلية والافتراضية؟ سيتم استبدال أي تعديلات بتوليفة المصنع.', { title: 'استعادة الإعدادات الافتراضية', tone: 'warning', confirmText: 'استعادة' }))) {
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

          <button class="btn btn-danger btn-sm" onclick="deleteStudent(${s.id})" title="حذف">✕</button>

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

function onQuickStandingExcuseTypeChanged(selectEl) {
  const val = selectEl ? selectEl.value : '';
  const badgePreview = document.getElementById('quickStandingExcuseBadgePreview');
  const helpText = document.getElementById('quickStandingExcuseHelpText');
  const reasonInput = document.getElementById('quickStandingExcuseReason');
  const reasonGroup = document.getElementById('quickStandingExcuseReasonGroup');
  if (reasonGroup) {
    reasonGroup.style.display = (val === 'permanent' || val === 'until_next_session') ? 'block' : 'none';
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
      reasonInput.placeholder = 'مثال: ظروف صحية خاصة، رعاية أطفال، يدخل متى تيسر';
    }
  } else if (val === 'until_next_session') {
    if (badgePreview) {
      badgePreview.textContent = '⏳ عذر مؤقت حتى الحضور القادم';
      badgePreview.style.background = '#fffbeb';
      badgePreview.style.color = '#b45309';
      badgePreview.style.border = '1px solid #fde68a';
    }
    if (helpText) {
      helpText.innerHTML = '⏳ <strong>عذر مؤقت حتى الحضور القادم:</strong> يُعفى الطالب مؤقتاً من رصد الغياب حتى يحضر أول جلسة تسميع قادمة، فيُعاد تلقائياً إلى حالة "طالب منتظم".';
      helpText.style.color = '#92400e';
      helpText.style.background = '#fffbeb';
      helpText.style.borderColor = '#fde68a';
    }
    if (reasonInput && !reasonInput.value) {
      reasonInput.placeholder = 'مثال: سفر طارئ، انقطاع إنترنت، اختبارات';
    }
  } else {
    if (badgePreview) {
      badgePreview.textContent = 'طالب منتظم';
      badgePreview.style.background = '#e2e8f0';
      badgePreview.style.color = '#475569';
      badgePreview.style.border = '1px solid transparent';
    }
    if (helpText) {
      helpText.innerHTML = '• الطالب المنتظم يخضع لضوابط الغياب الأسبوعي الاعتيادي ونظام الأرشفة التلقائي.';
      helpText.style.color = '#475569';
      helpText.style.background = '#f8fafc';
      helpText.style.borderColor = '#e2e8f0';
    }
  }
}

function openQuickStandingExcuseModal() {
  const selEl = document.getElementById('sessStudentSelect');
  const studentId = selEl ? String(selEl.value || '').trim() : '';
  if (!studentId) {
    if (typeof showToast === 'function') {
      showToast('يرجى اختيار الطالب أولاً لضبط حالة العذر الاستثنائي.', 'warning');
    } else {
      alert('يرجى اختيار الطالب أولاً لضبط حالة العذر الاستثنائي.');
    }
    return;
  }
  const student = (appState.students || []).find(s => String(s.id) === studentId);
  if (!student) {
    if (typeof showToast === 'function') showToast('تعذر العثور على بيانات الطالب المختار.', 'error');
    return;
  }
  const modal = document.getElementById('quickStandingExcuseModal');
  const idInput = document.getElementById('quickStandingExcuseStudentId');
  const nameSpan = document.getElementById('quickStandingExcuseStudentName');
  const typeSel = document.getElementById('quickStandingExcuseType');
  const reasonInput = document.getElementById('quickStandingExcuseReason');
  if (idInput) idInput.value = String(student.id);
  if (nameSpan) nameSpan.textContent = student.name || '—';
  if (typeSel) typeSel.value = student.standing_excuse_type || '';
  if (reasonInput) reasonInput.value = student.standing_excuse_reason || '';
  onQuickStandingExcuseTypeChanged(typeSel);
  if (modal) {
    modal.style.display = 'flex';
    modal.classList.add('active');
  }
}

function closeQuickStandingExcuseModal() {
  const modal = document.getElementById('quickStandingExcuseModal');
  if (modal) {
    modal.style.display = 'none';
    modal.classList.remove('active');
  }
}

async function saveQuickStandingExcuse() {
  const idInput = document.getElementById('quickStandingExcuseStudentId');
  const typeSel = document.getElementById('quickStandingExcuseType');
  const reasonInput = document.getElementById('quickStandingExcuseReason');
  const saveBtn = document.getElementById('btnSaveQuickStandingExcuse');
  const studentId = idInput ? String(idInput.value || '').trim() : '';
  if (!studentId) return;
  const standing_excuse_type = typeSel ? (typeSel.value || null) : null;
  const standing_excuse_reason = reasonInput ? (reasonInput.value.trim() || null) : null;
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.textContent = 'جاري الحفظ...';
  }
  try {
    const res = await fetch(`/api/students/${encodeURIComponent(studentId)}/standing-excuse`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ standing_excuse_type, standing_excuse_reason })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || 'تعذر حفظ حالة العذر الاستثنائي');
    }
    const stuObj = (appState.students || []).find(s => String(s.id) === studentId);
    if (stuObj) {
      stuObj.standing_excuse_type = data.standing_excuse_type || null;
      stuObj.standing_excuse_reason = data.standing_excuse_reason || null;
      stuObj.standing_excuse_date = data.standing_excuse_date || null;
      if (typeof syncSessionGenderUI === 'function') syncSessionGenderUI(stuObj);
    }
    closeQuickStandingExcuseModal();
    if (typeof showToast === 'function') {
      showToast(data.message || 'تم حفظ حالة العذر الاستثنائي بنجاح', 'success');
    }
    if (typeof loadStudents === 'function') {
      await loadStudents();
    }
  } catch (err) {
    if (typeof showToast === 'function') {
      showToast(err.message || 'حدث خطأ أثناء حفظ العذر الاستثنائي', 'error');
    } else {
      alert(err.message || 'حدث خطأ أثناء حفظ العذر الاستثنائي');
    }
  } finally {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = '💾 حفظ حالة العذر الاستثنائي';
    }
  }
}

window.openQuickStandingExcuseModal = openQuickStandingExcuseModal;
window.closeQuickStandingExcuseModal = closeQuickStandingExcuseModal;
window.onQuickStandingExcuseTypeChanged = onQuickStandingExcuseTypeChanged;
window.saveQuickStandingExcuse = saveQuickStandingExcuse;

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
        if (res.status === 409 && data.detail && data.detail.code === 'DUPLICATE_STUDENT') {
          const info = data.detail;
          const ex = info.existing || {};
          if (ex.is_archived) {
            const reasonLine = ex.deletion_reason ? `\nسبب طيّ القيد: ${ex.deletion_reason}` : '';
            const okRestore = await tibyanConfirm(
              `الطالب «${ex.name || payload.name}» مسجّل مسبقاً في ديوان الأرشيف (مطوي القيد) برقم أكاديمي:\n${ex.student_number || '—'}\n(${ex.match_reason || 'تطابق بيانات'})${reasonLine}\n\nلا يُسمح بإصدار رقم أكاديمي ثانٍ لنفس الطالب. هل تريد إعادة قيده الآن بنفس رقمه الأكاديمي الأصلي؟`,
              { title: 'الطالب موجود في ديوان الأرشيف', tone: 'archive', confirmText: 'إعادة قيده برقمه الأصلي', cancelText: 'إلغاء' }
            );
            if (okRestore && ex.id) {
              const rRes = await fetch(`/api/students/${ex.id}/restore`, { method: 'POST' });
              if (rRes.ok) {
                showToast(`تمت إعادة قيد الطالب «${ex.name}» بنفس رقمه الأكاديمي (${ex.student_number})`, 'success');
                closeStudentModal();
                await loadStudents();
                await loadGlobalStats();
              } else {
                showToast('تعذرت إعادة قيد الطالب من الأرشيف', 'error');
              }
            }
          } else if (info.level === 'hard') {
            await tibyanAlert(
              `يوجد طالب مسجّل بالفعل بهذه البيانات (${ex.match_reason || 'تطابق مؤكد'}) برقم أكاديمي:\n${ex.student_number || '—'}\n\nلا يُسمح بتسجيل نفس الطالب برقم أكاديمي ثانٍ.`,
              { title: 'منع تكرار الرقم الأكاديمي', tone: 'danger' }
            );
          } else {
            const okHomonym = await tibyanConfirm(
              `يوجد طالب نشط مسجّل بنفس الاسم «${ex.name || payload.name}» برقم أكاديمي:\n${ex.student_number || '—'}\n\nهل أنت متأكد أنه شخص آخر مختلف تماماً (تشابه أسماء فقط) وتريد إنشاء رقم أكاديمي مستقل له؟`,
              { title: 'تنبيه: تشابه اسم مع طالب مسجّل', tone: 'warning', confirmText: 'نعم، شخص آخر مختلف', cancelText: 'إلغاء' }
            );
            if (okHomonym) {
              const retryRes = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...payload, allow_homonym: true })
              });
              if (retryRes.ok) {
                showToast('تم إضافة الطالب بنجاح برقم أكاديمي مستقل', 'success');
                closeStudentModal();
                await loadStudents();
                await loadGlobalStats();
              } else {
                const retryErr = await retryRes.json().catch(() => ({}));
                showToast((retryErr.detail && retryErr.detail.message) || retryErr.detail || 'تعذر الحفظ', 'error');
              }
            }
          }
        } else {
          const errMsg = (data.detail && typeof data.detail === 'object') ? (data.detail.message || 'حدث خطأ أثناء الحفظ') : (data.detail || 'حدث خطأ أثناء الحفظ');
          showToast(errMsg, 'error');
        }
      }
    } catch (err) {
      showToast('تعذر الاتصال بالخادم', 'error');
    }
  });
}

async function deleteStudent(studentId) {
  const student = appState.students.find(s => s.id === studentId);
  const nameStr = student ? `"${student.name}"` : 'هذا الطالب';
  if (!(await tibyanConfirm(`هل أنت متأكد من طي قيد ${nameStr} ونقله إلى ديوان الأرشيف؟\n(لن يظهر في اختيار الطلاب للجلسات اليومية، وتبقى كافة جلساته وإجازاته محفوظة ويمكنك استعادته في أي وقت من ديوان الأرشيف)`, { title: 'طي قيد الطالب ونقله للأرشيف', tone: 'archive', confirmText: 'نقل للأرشيف' }))) {
    return;
  }
  try {
    const res = await fetch(`/api/students/${studentId}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('تم نقل الطالب إلى ديوان الأرشيف بنجاح', 'success');
      await loadStudents();
      await loadDeletedStudents();
      await loadGlobalStats();
      if (appState.currentProfileStudentId === studentId) {
        await loadStudentProfile(studentId);
      }
    } else {
      const data = await res.json();
      showToast(data.detail || 'تعذر نقل الطالب إلى ديوان الأرشيف', 'error');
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
  const passageStatus = document.querySelector('input[name="sessionPassageStatus"]:checked')?.value || null;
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

function hasUnsavedSessionChanges() {
  const s = getCurrentSessionFormState();
  if (!s.studentId) return false;

  // إذا لم يبدأ التسميع الفعلي بعد وكان مجرد استعراض وتصفح لأسماء الطلاب في القائمة
  if (!appState.sessionRecitationActive) {
    const tajweedErrorsEl = document.getElementById('sessTajweedErrors');
    const revisitNotesEl = document.getElementById('sessRevisitNotes');
    const hasManualErrors = tajweedErrorsEl && tajweedErrorsEl.value && tajweedErrorsEl.value.trim().length > 0;
    const hasManualNotes = revisitNotesEl && revisitNotesEl.value && revisitNotesEl.value.trim().length > 0;
    return Boolean(hasManualErrors || hasManualNotes);
  }
  return Boolean(
    (s.tajweedErrors && s.tajweedErrors.trim().length > 0) ||
    s.grade ||
    s.revisitNotes ||
    (s.passageStatus && s.passageStatus !== 'passed')
  );
}

/* =========================================================
   تصفير واجهة تسجيل الجلسات بالكامل وإعادتها لحالة البداية الافتراضية
   ========================================================= */

async function resetSessionFormToInitialDefault(showFeedback = false, preserveSheikh = false) {

  // 1. إعادة اختيار الطالب إلى: -- اختر الطالب --
  if (typeof clearSessionVoiceRecording === 'function') {
    clearSessionVoiceRecording();
  }
  const studentSelect = document.getElementById('sessStudentSelect');
  if (studentSelect) {
    studentSelect.value = '';
  }
  appState.activeSessionStudentId = null;

  // 2. معالجة اختيار الشيخ المقرئ: الحفاظ عليه عند حفظ الجلسة أو تصفيره عند التصفير اليدوي
  const sessSheikh = document.getElementById('sessSheikhSelect');
  const headerSheikh = document.getElementById('headerSheikhSelect');
  if (preserveSheikh) {
    const activeSheikhId = (sessSheikh && sessSheikh.value)
      || appState.activeSheikhId
      || (headerSheikh && headerSheikh.value)
      || sessionStorage.getItem('activeSheikhId');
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
}

window.resetSessionFormToInitialDefault = resetSessionFormToInitialDefault;

// ============================================================================
// أدوات الإملاء الصوتي وتسجيل التصحيح الصوتي في قسم الضبط والملاحظات
// ============================================================================
const sessionVoiceState = {
  speechRec: null,
  mediaRec: null,
  mediaStream: null,
  pendingBlob: null,
  pendingMime: 'audio/webm',
  pendingUrl: null,
  timerId: null,
  elapsedSec: 0,
};

function _formatVoiceDuration(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function _setSessionVoiceStatus(msg, isError = false) {
  const el = document.getElementById('sessionVoiceStatus');
  if (!el) return;
  el.textContent = msg || '';
  el.classList.toggle('is-error', Boolean(isError));
}

function toggleSessionDictation() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const btn = document.getElementById('btnSessionDictate');
  const lbl = document.getElementById('btnSessionDictateLabel');
  const area = document.getElementById('tajweedErrorsArea');
  if (!SR) {
    _setSessionVoiceStatus('الإملاء الصوتي غير مدعوم في هذا المتصفح (يمكنك استخدام التسجيل الصوتي المحلي).', true);
    if (typeof showToast === 'function') {
      showToast('الإملاء الصوتي غير مدعوم في هذا المتصفح — يمكنك استخدام التسجيل الصوتي المحلي', 'warning');
    }
    return;
  }
  if (sessionVoiceState.speechRec) {
    try { sessionVoiceState.speechRec.stop(); } catch (e) {}
    sessionVoiceState.speechRec = null;
    if (btn) btn.classList.remove('is-active');
    if (lbl) lbl.textContent = 'إملاء صوتي';
    _setSessionVoiceStatus('تم إيقاف الإملاء الصوتي.');
    return;
  }
  try {
    const rec = new SR();
    rec.lang = 'ar-SA';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (ev) => {
      if (!area) return;
      let added = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) {
          added += ev.results[i][0].transcript + ' ';
        }
      }
      const clean = added.trim();
      if (clean) {
        const cur = area.value.trim();
        area.value = cur ? `${cur}، ${clean}` : clean;
        area.dispatchEvent(new Event('input', { bubbles: true }));
      }
    };
    rec.onerror = (ev) => {
      sessionVoiceState.speechRec = null;
      if (btn) btn.classList.remove('is-active');
      if (lbl) lbl.textContent = 'إملاء صوتي';
      const msg = (ev && ev.error === 'not-allowed')
        ? 'تم رفض إذن الميكروفون — يرجى السماح بالوصول للميكروفون.'
        : 'تعذر الإملاء الصوتي (تحقق من الاتصال والميكروفون).';
      _setSessionVoiceStatus(msg, true);
    };
    rec.onend = () => {
      sessionVoiceState.speechRec = null;
      if (btn) btn.classList.remove('is-active');
      if (lbl) lbl.textContent = 'إملاء صوتي';
    };
    sessionVoiceState.speechRec = rec;
    rec.start();
    if (btn) btn.classList.add('is-active');
    if (lbl) lbl.textContent = 'إيقاف الإملاء';
    _setSessionVoiceStatus('جاري الاستماع للإملاء الصوتي...');
  } catch (e) {
    sessionVoiceState.speechRec = null;
    _setSessionVoiceStatus('تعذر تشغيل الإملاء الصوتي.', true);
  }
}

async function toggleSessionVoiceRecord() {
  const btn = document.getElementById('btnSessionVoiceRec');
  const lbl = document.getElementById('btnSessionVoiceRecLabel');
  const timerEl = document.getElementById('sessionVoiceTimer');
  if (sessionVoiceState.mediaRec && sessionVoiceState.mediaRec.state === 'recording') {
    sessionVoiceState.mediaRec.stop();
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
    _setSessionVoiceStatus('التسجيل الصوتي غير مدعوم في هذا المتصفح.', true);
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const chunks = [];
    const mr = new MediaRecorder(stream);
    sessionVoiceState.mediaRec = mr;
    sessionVoiceState.mediaStream = stream;
    sessionVoiceState.elapsedSec = 0;
    if (timerEl) {
      timerEl.textContent = '00:00';
      timerEl.classList.remove('hidden');
    }
    if (sessionVoiceState.timerId) clearInterval(sessionVoiceState.timerId);
    sessionVoiceState.timerId = setInterval(() => {
      sessionVoiceState.elapsedSec += 1;
      if (timerEl) timerEl.textContent = _formatVoiceDuration(sessionVoiceState.elapsedSec);
    }, 1000);
    if (btn) btn.classList.add('is-active');
    if (lbl) lbl.textContent = 'إيقاف التسجيل';
    _setSessionVoiceStatus('جاري تسجيل التصحيح الصوتي...');

    mr.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    mr.onstop = () => {
      if (sessionVoiceState.timerId) {
        clearInterval(sessionVoiceState.timerId);
        sessionVoiceState.timerId = null;
      }
      stream.getTracks().forEach(t => t.stop());
      sessionVoiceState.mediaRec = null;
      sessionVoiceState.mediaStream = null;
      if (btn) btn.classList.remove('is-active');
      if (lbl) lbl.textContent = 'تسجيل تصحيح صوتي';

      if (!chunks.length) {
        if (timerEl) timerEl.classList.add('hidden');
        return;
      }
      const mime = mr.mimeType || 'audio/webm';
      const blob = new Blob(chunks, { type: mime });
      if (sessionVoiceState.pendingUrl) URL.revokeObjectURL(sessionVoiceState.pendingUrl);
      const url = URL.createObjectURL(blob);
      sessionVoiceState.pendingBlob = blob;
      sessionVoiceState.pendingMime = mime;
      sessionVoiceState.pendingUrl = url;

      const wrap = document.getElementById('sessionVoicePlayerWrap');
      const audioEl = document.getElementById('sessionVoiceAudioEl');
      const dlBtn = document.getElementById('btnSessionVoiceDownload');
      if (audioEl) audioEl.src = url;
      if (dlBtn) {
        const ext = mime.includes('ogg') ? 'ogg' : mime.includes('mp4') ? 'm4a' : 'webm';
        dlBtn.href = url;
        dlBtn.download = `تصحيح_صوتي.${ext}`;
      }
      if (wrap) wrap.classList.remove('hidden');
      _setSessionVoiceStatus('✓ جاهز — سيُحفظ المقطع تلقائياً عند حفظ الجلسة.');
    };
    mr.start();
  } catch (e) {
    sessionVoiceState.mediaRec = null;
    _setSessionVoiceStatus('تعذر الوصول للميكروفون — تحقق من أذونات الجهاز.', true);
  }
}

function clearSessionVoiceRecording() {
  if (sessionVoiceState.speechRec) {
    try { sessionVoiceState.speechRec.stop(); } catch (e) {}
    sessionVoiceState.speechRec = null;
  }
  if (sessionVoiceState.mediaRec && sessionVoiceState.mediaRec.state === 'recording') {
    try { sessionVoiceState.mediaRec.stop(); } catch (e) {}
  }
  if (sessionVoiceState.mediaStream) {
    sessionVoiceState.mediaStream.getTracks().forEach(t => t.stop());
    sessionVoiceState.mediaStream = null;
  }
  if (sessionVoiceState.timerId) {
    clearInterval(sessionVoiceState.timerId);
    sessionVoiceState.timerId = null;
  }
  if (sessionVoiceState.pendingUrl) {
    URL.revokeObjectURL(sessionVoiceState.pendingUrl);
    sessionVoiceState.pendingUrl = null;
  }
  sessionVoiceState.pendingBlob = null;
  const wrap = document.getElementById('sessionVoicePlayerWrap');
  const audioEl = document.getElementById('sessionVoiceAudioEl');
  const timerEl = document.getElementById('sessionVoiceTimer');
  const dictBtn = document.getElementById('btnSessionDictate');
  const dictLbl = document.getElementById('btnSessionDictateLabel');
  const recBtn = document.getElementById('btnSessionVoiceRec');
  const recLbl = document.getElementById('btnSessionVoiceRecLabel');
  if (audioEl) { audioEl.pause(); audioEl.removeAttribute('src'); audioEl.load(); }
  if (wrap) wrap.classList.add('hidden');
  if (timerEl) { timerEl.textContent = '00:00'; timerEl.classList.add('hidden'); }
  if (dictBtn) dictBtn.classList.remove('is-active');
  if (dictLbl) dictLbl.textContent = 'إملاء صوتي';
  if (recBtn) recBtn.classList.remove('is-active');
  if (recLbl) recLbl.textContent = 'تسجيل تصحيح صوتي';
  _setSessionVoiceStatus('');
}

async function uploadPendingSessionAudio(sessionId) {
  if (!sessionId || !sessionVoiceState.pendingBlob) return false;
  try {
    const res = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}/audio-note`, {
      method: 'POST',
      headers: { 'Content-Type': sessionVoiceState.pendingMime || 'audio/webm' },
      body: sessionVoiceState.pendingBlob,
    });
    if (res.ok) {
      clearSessionVoiceRecording();
      return true;
    }
  } catch (e) {
    console.warn('تعذر رفع الملاحظة الصوتية للجلسة:', e);
  }
  return false;
}

window.toggleSessionDictation = toggleSessionDictation;
window.toggleSessionVoiceRecord = toggleSessionVoiceRecord;
window.clearSessionVoiceRecording = clearSessionVoiceRecording;
window.uploadPendingSessionAudio = uploadPendingSessionAudio;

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
    document.querySelectorAll('input[name="sessionPassageStatus"]').forEach(r => {
      r.checked = false;
      r.dataset.wasChecked = 'false';
    });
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

function normalizeWaitingQueue(rawQueue) {
  if (!Array.isArray(rawQueue)) return [];
  return rawQueue.filter(item => item && typeof item === 'object' && item.student_id != null);
}

function renderWaitingQueue() {
  const queue = normalizeWaitingQueue(appState.waitingQueue);
  appState.waitingQueue = queue;
  const card = document.getElementById('waitingQueueCard');
  const badge = document.getElementById('waitingQueueCountBadge');
  const container = document.getElementById('waitingQueueList');
  const isEmpty = queue.length === 0;
  if (badge) badge.textContent = queue.length;
  if (card) {
    card.classList.toggle('hidden', isEmpty);
    card.hidden = isEmpty;
    card.setAttribute('aria-hidden', isEmpty ? 'true' : 'false');
  }
  if (!container) {
    if (typeof syncSidebarHeight === 'function') syncSidebarHeight();
    return;
  }
  if (isEmpty) {
    container.innerHTML = '';
    if (typeof syncSidebarHeight === 'function') syncSidebarHeight();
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

            ✕ حذف

          </button>

        </div>

      </div>

    `;
  }).join('');
  if (typeof syncSidebarHeight === 'function') syncSidebarHeight();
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
    if (!requireActiveSessionStudent('حفظ الجلسة وتوثيقها')) {
      return;
    }
    const studentId = document.getElementById('sessStudentSelect').value;
    if (appState.activeSessionStudentId && String(appState.activeSessionStudentId) !== String(studentId)) {
      showToast('⚠️ تعارض في تحديد الطالب النشط: يرجى إعادة اختيار الطالب المقصود قبل الحفظ.', 'error', 6000);
      return;
    }
    const attendanceRadio = document.querySelector('input[name="attendanceStatus"]:checked');
    const attendanceVal = attendanceRadio ? attendanceRadio.value : 'present';
    const isPresent = (attendanceVal === 'present');
    const isExcused = (attendanceVal === 'excused');
    const isAbsent = (attendanceVal === 'absent');
    const attendanceStatus = isPresent ? 'present' : 'absent';
    const sessionDate = document.getElementById('sessDate').value;

    // صمام أمان حديدي: عند الحضور، يجب استكمال سورة البداية وآية البداية وسورة النهاية وآية النهاية والتحقق من النطاق
    if (isPresent) {
      const validationOk = validateRecitationRangeAndFields({
        surahEl: document.getElementById('sessSurah'),
        fromVerseEl: document.getElementById('sessFromVerse'),
        toSurahEl: document.getElementById('sessToSurah'),
        toVerseEl: document.getElementById('sessToVerse')
      });
      if (!validationOk) {
        return;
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
      passage_status: attendanceStatus === 'present' ? (document.querySelector('input[name="sessionPassageStatus"]:checked')?.value || null) : null,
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
        if (respData && respData.id && typeof uploadPendingSessionAudio === 'function') {
          await uploadPendingSessionAudio(respData.id);
        }
        clearSessionFormDraft();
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

// =========================================================
// التحقق الموحد من اكتمال حقول القراءة ونطاق الآيات والسور
// =========================================================
let _pendingValidationFocusEl = null;

function clearFieldValidationErrors(elements) {
  (elements || []).forEach(el => {
    if (el) el.classList.remove('field-validation-error');
  });
}

function markFieldValidationError(el) {
  if (!el) return;
  el.classList.add('field-validation-error');
  const clearOnce = () => {
    el.classList.remove('field-validation-error');
    el.removeEventListener('input', clearOnce);
    el.removeEventListener('change', clearOnce);
  };
  el.addEventListener('input', clearOnce);
  el.addEventListener('change', clearOnce);
}

function openSessionValidationModal(errorsList, firstInvalidEl) {
  _pendingValidationFocusEl = firstInvalidEl || null;
  const modal = document.getElementById('sessionValidationModal');
  const listEl = document.getElementById('sessionValidationErrorList');
  if (modal && listEl) {
    listEl.innerHTML = '';
    errorsList.forEach(msg => {
      const li = document.createElement('li');
      li.textContent = msg;
      listEl.appendChild(li);
    });
    modal.classList.add('active');
    modal.style.display = 'flex';
  } else if (typeof showToast === 'function') {
    showToast(errorsList.join(' — '), 'error', 6000);
    if (firstInvalidEl) {
      firstInvalidEl.focus();
      firstInvalidEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
}

function closeSessionValidationModal() {
  const modal = document.getElementById('sessionValidationModal');
  if (modal) {
    modal.classList.remove('active');
    modal.style.display = 'none';
  }
  if (_pendingValidationFocusEl) {
    try {
      _pendingValidationFocusEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      _pendingValidationFocusEl.focus();
    } catch (e) {}
    _pendingValidationFocusEl = null;
  }
}
window.closeSessionValidationModal = closeSessionValidationModal;

function validateRecitationRangeAndFields({ surahEl, fromVerseEl, toSurahEl, toVerseEl }) {
  const fields = [surahEl, fromVerseEl, toSurahEl, toVerseEl];
  clearFieldValidationErrors(fields);
  const errors = [];
  let firstInvalid = null;
  const addErr = (el, msg) => {
    errors.push(msg);
    markFieldValidationError(el);
    if (!firstInvalid && el) firstInvalid = el;
  };
  const fromSurah = (surahEl?.value || '').trim();
  const rawToSurah = (toSurahEl?.value || '').trim();
  // إذا كان حقل سورة النهاية على الخيار الافتراضي (-- نفس السورة --)، فالمقصود نفس سورة البداية
  const toSurah = rawToSurah || fromSurah;
  const fromVerseRaw = (fromVerseEl?.value || '').trim();
  const toVerseRaw = (toVerseEl?.value || '').trim();
  const fv = parseInt(fromVerseRaw, 10);
  const tv = parseInt(toVerseRaw, 10);
  if (!fromSurah) addErr(surahEl, 'تحديد سورة بداية القراءة.');
  if (!fromVerseRaw || isNaN(fv) || fv < 1) addErr(fromVerseEl, 'تحديد رقم آية بداية القراءة بشكل صحيح.');
  if (!toSurah) addErr(toSurahEl, 'تحديد سورة نهاية القراءة.');
  if (!toVerseRaw || isNaN(tv) || tv < 1) addErr(toVerseEl, 'تحديد رقم آية نهاية القراءة بشكل صحيح.');
  if (errors.length === 0) {
    const fromIdx = typeof getSurahIndex === 'function' ? getSurahIndex(fromSurah) : -1;
    const toIdx = typeof getSurahIndex === 'function' ? getSurahIndex(toSurah) : -1;
    const fromMax = typeof getSurahAyasCount === 'function' ? getSurahAyasCount(fromSurah) : 0;
    const toMax = typeof getSurahAyasCount === 'function' ? getSurahAyasCount(toSurah) : 0;
    if (fromMax > 0 && (fv < 1 || fv > fromMax)) {
      addErr(fromVerseEl, `آية البداية (${fv}) خارج نطاق سورة ${fromSurah} (من 1 إلى ${fromMax}).`);
    }
    if (toMax > 0 && (tv < 1 || tv > toMax)) {
      addErr(toVerseEl, `آية النهاية (${tv}) خارج نطاق سورة ${toSurah} (من 1 إلى ${toMax}).`);
    }
    if (fromIdx !== -1 && toIdx !== -1) {
      // السماح بالالتفاف من أواخر المصحف (جزء عمّ حتى الناس) إلى بدايته (الفاتحة / البقرة) لإتمام الختمة
      const isKhatmahWrap = (fromIdx >= 77 && toIdx <= 1);
      if (toIdx < fromIdx && !isKhatmahWrap) {
        addErr(toSurahEl, `سورة النهاية (${toSurah}) تسبق سورة البداية (${fromSurah}) في ترتيب المصحف.`);
      } else if (toIdx === fromIdx && tv < fv) {
        addErr(toVerseEl, `آية النهاية (${tv}) أقل من آية البداية (${fv}) في نفس سورة ${fromSurah}.`);
      }
    }
  }
  if (errors.length > 0) {
    openSessionValidationModal(errors, firstInvalid);
    return false;
  }
  return true;
}
window.validateRecitationRangeAndFields = validateRecitationRangeAndFields;

function requireActiveSessionStudent(actionLabel = 'المتابعة') {
  const sheikhEl = document.getElementById('sessSheikhSelect');
  const studentEl = document.getElementById('sessStudentSelect');
  clearFieldValidationErrors([sheikhEl, studentEl]);
  const focusWithHighlight = (el, msg) => {
    markFieldValidationError(el);
    if (el) {
      try {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus();
      } catch (e) {}
    }
    if (typeof showToast === 'function' && msg) {
      showToast(msg, 'warning', 3500);
    }
  };
  const activeSheikh = (sheikhEl && sheikhEl.value) || appState.activeSheikhId || document.getElementById('headerSheikhSelect')?.value;
  if (!activeSheikh) {
    focusWithHighlight(sheikhEl, `يرجى اختيار الشيخ المقرئ أولاً قبل ${actionLabel}.`);
    return false;
  }
  const activeStudent = studentEl && studentEl.value ? String(studentEl.value).trim() : '';
  if (!activeStudent) {
    focusWithHighlight(studentEl, `يرجى اختيار الطالب أولاً قبل ${actionLabel}.`);
    return false;
  }
  return true;
}
window.requireActiveSessionStudent = requireActiveSessionStudent;
window.openSessionValidationModal = openSessionValidationModal;
window.markFieldValidationError = markFieldValidationError;
window.clearFieldValidationErrors = clearFieldValidationErrors;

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

/* تكيّف النوافذ المنبثقة تلقائياً مع لوحة المفاتيح على الأجهزة اللمسية */
(function initMobileKeyboardModalSupport() {
  if (typeof window === 'undefined' || !window.document) return;
  var baselineHeight = window.innerHeight || 0;
  function syncVisualViewport() {
    try {
      var vv = window.visualViewport;
      var vh = vv ? vv.height : window.innerHeight;
      var vw = vv ? vv.width : window.innerWidth;
      if (vh > baselineHeight && vw >= 600) {
        baselineHeight = vh;
      }
      var isTouch = window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
      var keyboardLikelyOpen = isTouch && ((baselineHeight - vh > 110) || (vh > 0 && vh < 300));
      document.documentElement.style.setProperty('--visual-vh', Math.round(vh) + 'px');
      document.body.classList.toggle('keyboard-open', !!keyboardLikelyOpen);
      document.querySelectorAll('.modal-overlay').forEach(function (ov) {
        ov.classList.toggle('keyboard-open', !!keyboardLikelyOpen);
      });
    } catch (e) {}
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncVisualViewport);
    window.visualViewport.addEventListener('scroll', syncVisualViewport);
  }
  window.addEventListener('resize', syncVisualViewport);
  document.addEventListener('focusin', function (ev) {
    var target = ev.target;
    if (!target || !target.matches || !target.matches('input, textarea, select')) return;
    var modal = target.closest('.modal-overlay, .modal');
    if (!modal) return;
    setTimeout(function () {
      syncVisualViewport();
      try {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch (e) {}
    }, 180);
  });
  document.addEventListener('focusout', function () {
    setTimeout(syncVisualViewport, 180);
  });
})();
