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

            <button type="button" class="btn btn-outline btn-sm btn-edit-session-card" onclick="openEditSessionModal(${s.id})" title="تعديل بيانات الجلسة">✏️ تعديل</button>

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

          <div class="deleted-student-alert-title">${isFemale ? "هذه الطالبة مطوي قيدها حالياً في ديوان الأرشيف" : "هذا الطالب مطوي قيده حالياً في ديوان الأرشيف"}</div>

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

                    <button type="button" class="btn btn-outline btn-sm" onclick="openEditSessionModal(${p.id})" style="border-color: #ef4444; color: #b91c1c; padding: 0.2rem 0.5rem; font-size: 0.78rem;">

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

                📁 طي قيد ${isFemale ? "الطالبة" : "الطالب"} (نقل إلى ديوان الأرشيف)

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

                          ✕ إلغاء التوثيق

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

                          <button type="button" class="btn btn-outline btn-sm" onclick="openEditSessionModal(${s.id})" title="تعديل بيانات الجلسة" style="padding: 0.25rem 0.55rem; font-size: 0.8rem; border-color: #10b981; color: #047857;">✏️ تعديل</button>

                          <button type="button" class="btn btn-outline btn-sm" onclick="openSessionDeleteModal(${s.id}, '${s.session_date}', '${(s.surah || '').replace(/'/g, "\\'")}')" title="حذف الجلسة نهائياً من السجل" style="padding: 0.25rem 0.55rem; font-size: 0.8rem; border-color: #ef4444; color: #dc2626;">✕ حذف</button>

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
