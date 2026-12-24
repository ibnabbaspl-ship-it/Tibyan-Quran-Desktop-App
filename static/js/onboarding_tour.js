/* ============================================================================
   جولة تبيان التعريفية التفاعلية (Spotlight Onboarding Tour — RTL & Zero-Deps)
   ============================================================================ */
(function () {
  'use strict';

  const STORAGE_KEY = 'tibyan_onboarding_tour_v1_done';
  let currentStepIdx = 0;
  let active = false;
  let overlayEl = null;
  let spotlightEl = null;
  let popoverEl = null;

  const STEPS = [
    {
      screen: 'screen-sessions',
      scrollTop: true,
      resolveTarget: () => document.querySelector('#sessionTopParticipantsBanner .top-participants-pair') || document.getElementById('sessionTopParticipantsBanner'),
      title: 'المقرئ والطالب التجريبي',
      text: 'من هنا تختار المقرئ والطالب. أضفنا لك مقرئاً وطالباً تجريبياً بجلستَين سابقتَين لتجرّب البرنامج فوراً، ويمكنك تعديلهما أو استبدالهما ببياناتك في أي وقت.',
    },
    {
      screen: 'screen-sessions',
      scrollTop: true,
      resolveTarget: () => document.getElementById('qiraatModeSelectionBanner'),
      title: 'نظام التلاوة والإقراء (رواية / قراءة / جمع)',
      text: 'اختر نظام الإقراء المناسب للختمة: رواية مفردة، أو قراءة براوييها معاً، أو جمع القراءات المتعددة.',
    },
    {
      screen: 'screen-sessions',
      scrollTop: true,
      resolveTarget: () => document.getElementById('confirmPathBtnGroup') || document.getElementById('btnConfirmStudentPath'),
      title: 'تثبيت المسار والمقرئ',
      text: 'بعد اختيار الرواية أو القراءة أو الجمع، اضغط «تثبيت المسار والمقرئ» لاعتماده طيلة ختمة الطالب فلا تحتاج لإعادة اختياره في كل جلسة.',
    },
    {
      screen: 'screen-sessions',
      resolveTarget: () => {
        const t = document.getElementById('lastSessBannerTitleText');
        return (t && (t.closest('.last-session-summary-box') || t.closest('.last-session-card') || t.parentElement?.parentElement)) || null;
      },
      title: 'استئناف التلاوة من حيث توقّف الطالب',
      text: 'بمجرد اختيار الطالب، يعرض البرنامج تلقائياً آخر سورة وآية توقّف عندها، ويُهيّئ الجلسة الجديدة لتبدأ من الموضع التالي مباشرةً دون عناء البحث.',
    },
    {
      screen: 'screen-maqraa-hub',
      scrollTop: true,
      resolveTarget: () => document.querySelector('.maqraa-hub-card[onclick*="screen-sheikhs"]'),
      title: 'كيف تُضيف مقرئاً جديداً؟',
      text: 'من بوابة «إدارة المقرأة» اختر «إدارة المقرئين» لإضافة المقرئ الجديد، وإدخال سنده المتصل، وتفعيله للبدء بتسجيل الجلسات.',
    },
    {
      screen: 'screen-maqraa-hub',
      scrollTop: true,
      resolveTarget: () => document.querySelector('.maqraa-hub-card[onclick*="screen-students"]'),
      title: 'كيف تُضيف طالباً جديداً؟',
      text: 'ومن «إدارة الطلاب» تسجّل طلابك الجدد وتُسندهم للمقرئ وتتابع ختماتهم وإجازاتهم، ويمكنك حذف الطالب التجريبي متى شئت.',
    },
    {
      screen: 'screen-sessions',
      scrollTop: true,
      resolveTarget: () => document.getElementById('btnNavOpenMushaf') || document.getElementById('btnNavOpenAlbahes'),
      title: 'المصحف الشريف والتفسير وعلوم الآية',
      text: 'من هنا تفتح «مصحف التبيان الجامع» بالقراءات العشر والدرج العلمي وعلامات الركوع والمتشابهات، وبجانبه موسوعة «التفسير وعلوم الآية».',
    },
    {
      screen: 'screen-sessions',
      scrollTop: true,
      resolveTarget: () => document.getElementById('btnNavSettings'),
      title: 'الإعدادات والتصدير والاستيراد',
      text: 'من قائمة الإعدادات تختار الألوان المريحة للعين، وتستورد أو تصدّر قواعد البيانات وملفات Excel، ويمكنك إعادة هذه الجولة التعريفية في أي وقت.',
    },
  ];

  function toArDigits(n) {
    return String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
  }

  function ensureElements() {
    if (overlayEl) return;
    overlayEl = document.createElement('div');
    overlayEl.id = 'tibyanTourOverlay';
    overlayEl.className = 'tibyan-tour-overlay hidden';
    overlayEl.setAttribute('aria-hidden', 'true');

    spotlightEl = document.createElement('div');
    spotlightEl.id = 'tibyanTourSpotlight';
    spotlightEl.className = 'tibyan-tour-spotlight hidden';

    popoverEl = document.createElement('div');
    popoverEl.id = 'tibyanTourPopover';
    popoverEl.className = 'tibyan-tour-popover hidden';
    popoverEl.setAttribute('role', 'dialog');
    popoverEl.setAttribute('aria-modal', 'true');
    popoverEl.setAttribute('dir', 'rtl');

    document.body.appendChild(overlayEl);
    document.body.appendChild(spotlightEl);
    document.body.appendChild(popoverEl);

    overlayEl.addEventListener('click', () => endTour(true));
    window.addEventListener('resize', () => { if (active) positionCurrentStep(false); });
    window.addEventListener('scroll', () => { if (active) positionCurrentStep(false); }, true);
    document.addEventListener('keydown', (e) => {
      if (!active) return;
      if (e.key === 'Escape') { e.preventDefault(); endTour(true); }
      else if (e.key === 'ArrowLeft' || e.key === 'Enter') { e.preventDefault(); nextStep(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); prevStep(); }
    });
  }

  function positionCurrentStep(doScroll) {
    const step = STEPS[currentStepIdx];
    if (!step) return;
    const target = step.resolveTarget ? step.resolveTarget() : null;
    if (!target || target.offsetParent === null) {
      // احتياطي: وسط الشاشة إذا كان العنصر مخفياً
      spotlightEl.classList.add('hidden');
      popoverEl.style.top = '50%';
      popoverEl.style.left = '50%';
      popoverEl.style.transform = 'translate(-50%, -50%)';
      return;
    }

    if (doScroll) {
      try {
        if (step.scrollTop) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        }
      } catch (_) {}
    }

    const rect = target.getBoundingClientRect();
    const pad = 7;
    const top = Math.max(4, rect.top - pad);
    const left = Math.max(4, rect.left - pad);
    const width = Math.min(window.innerWidth - 8, rect.width + pad * 2);
    const height = Math.min(window.innerHeight - 8, rect.height + pad * 2);

    spotlightEl.classList.remove('hidden');
    spotlightEl.style.top = `${top}px`;
    spotlightEl.style.left = `${left}px`;
    spotlightEl.style.width = `${width}px`;
    spotlightEl.style.height = `${height}px`;

    popoverEl.style.transform = 'none';
    const pw = Math.min(360, window.innerWidth - 24);
    popoverEl.style.width = `${pw}px`;
    const ph = popoverEl.offsetHeight || 165;

    let popTop = top + height + 14;
    if (popTop + ph > window.innerHeight - 12) {
      popTop = Math.max(12, top - ph - 14);
    }
    let popLeft = left + (width / 2) - (pw / 2);
    popLeft = Math.max(12, Math.min(window.innerWidth - pw - 12, popLeft));

    popoverEl.style.top = `${popTop}px`;
    popoverEl.style.left = `${popLeft}px`;
  }

  function renderStep() {
    const step = STEPS[currentStepIdx];
    if (!step) { endTour(true); return; }

    if (step.screen && document.getElementById(step.screen) && typeof window.switchScreen === 'function') {
      try { window.switchScreen(step.screen); } catch (_) {}
    }

    const isFirst = currentStepIdx === 0;
    const isLast = currentStepIdx === STEPS.length - 1;
    popoverEl.innerHTML = `
      <div class="tibyan-tour-head">
        <span class="tibyan-tour-title">🧭 ${step.title}</span>
        <span class="tibyan-tour-counter">${toArDigits(currentStepIdx + 1)} من ${toArDigits(STEPS.length)}</span>
      </div>
      <p class="tibyan-tour-text">${step.text}</p>
      <div class="tibyan-tour-actions">
        <div class="tibyan-tour-nav-group">
          <button type="button" class="tibyan-tour-btn-primary" id="tibyanTourNextBtn">${isLast ? 'تم' : 'التالي'}</button>
          ${!isFirst ? '<button type="button" class="tibyan-tour-btn-sec" id="tibyanTourPrevBtn">السابق</button>' : ''}
        </div>
        <button type="button" class="tibyan-tour-btn-skip" id="tibyanTourSkipBtn">تخطّ</button>
      </div>
    `;

    popoverEl.querySelector('#tibyanTourNextBtn')?.addEventListener('click', nextStep);
    popoverEl.querySelector('#tibyanTourPrevBtn')?.addEventListener('click', prevStep);
    popoverEl.querySelector('#tibyanTourSkipBtn')?.addEventListener('click', () => endTour(true));

    // انتظار وجيز لاكتمال تبديل الشاشة أو التمرير ثم ضبط الإطار المضيء
    setTimeout(() => positionCurrentStep(true), 140);
    setTimeout(() => positionCurrentStep(false), 420);
  }

  function nextStep() {
    if (currentStepIdx + 1 >= STEPS.length) {
      endTour(true);
    } else {
      currentStepIdx += 1;
      renderStep();
    }
  }

  function prevStep() {
    if (currentStepIdx > 0) {
      currentStepIdx -= 1;
      renderStep();
    }
  }

  function endTour(markDone) {
    active = false;
    if (markDone) {
      try { localStorage.setItem(STORAGE_KEY, '1'); } catch (_) {}
    }
    if (overlayEl) overlayEl.classList.add('hidden');
    if (spotlightEl) spotlightEl.classList.add('hidden');
    if (popoverEl) popoverEl.classList.add('hidden');
    if (document.getElementById('screen-sessions') && typeof window.switchScreen === 'function') {
      try { window.switchScreen('screen-sessions'); } catch (_) {}
    }
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) {}
  }

  window.startTibyanOnboardingTour = function startTibyanOnboardingTour(forceRestart) {
    if (!forceRestart) {
      try {
        if (localStorage.getItem(STORAGE_KEY) === '1') return;
      } catch (_) {}
    }
    // إغلاق قائمة الإعدادات إن كانت مفتوحة مع مزامنة زر الفتح
    if (typeof window.closeNavSettingsMenu === 'function') {
      window.closeNavSettingsMenu();
    } else {
      const menu = document.getElementById('navSettingsMenu');
      if (menu) { menu.classList.add('hidden'); menu.style.display = 'none'; }
    }

    ensureElements();
    currentStepIdx = 0;
    active = true;
    overlayEl.classList.remove('hidden');
    popoverEl.classList.remove('hidden');
    renderStep();
  };

  // تشغيل تلقائي لمرة واحدة فقط عند أول فتح للبرنامج بعد اكتمال التحميل
  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      try {
        if (localStorage.getItem(STORAGE_KEY) === '1') return;
        // لا نبدأ الجولة فوق نافذة منبثقة مفتوحة (مثل نافذة اختيار اللغة)
        const openModal = document.querySelector('.modal-overlay:not(.hidden), .modal:not(.hidden)[style*="flex"]');
        if (openModal) return;
        window.startTibyanOnboardingTour(false);
      } catch (_) {}
    }, 1350);
  });
})();
