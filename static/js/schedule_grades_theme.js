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
      btnConfirm.innerHTML = '<span>✕</span> تأكيد حذف الحلقة';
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
  if (!(await tibyanConfirm(`هل أنت متأكد من اعتماد إجازة: "${title}" بتاريخ ${dateInput.value} لـ (${scopeText})؟\nسيتم رصد العذر الرسمي تلقائياً لجميع الطلاب المستحقين.`, { title: 'اعتماد إجازة رسمية', tone: 'confirm', confirmText: 'اعتماد الإجازة' }))) {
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

              ✕ إلغاء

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
  if (!(await tibyanConfirm(`هل أنت متأكد من رغبتك في إلغاء وحذف إجازة: "${title}"؟`, { title: 'إلغاء إجازة رسمية', tone: 'danger', confirmText: 'إلغاء الإجازة' }))) {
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

async function openStudentActivityReport(studentId, preserveScroll = false) {
  if (!studentId) return;
  const modal = document.getElementById('modalStudentActivityReport');
  const body = document.getElementById('studentActivityReportBody');
  if (!modal || !body) return;
  window._currentActivityReportStudentId = studentId;
  const savedScrollTop = preserveScroll ? body.scrollTop : 0;
  modal.style.display = 'flex';
  modal.classList.add('active');
  if (!preserveScroll) {
    body.innerHTML = '<div class="text-center" style="padding: 2.5rem; color: #64748b; font-size: 0.95rem;">⏳ جارٍ استخراج وتجميع سجلات ونشاط الطالب القرآني الشامل...</div>';
  }
  try {
    const res = await fetch(`/api/students/${studentId}/activity-report`);
    if (!res.ok) throw new Error('فشل جلب تقرير نشاط الطالب');
    const data = await res.json();
    const stu = data.student || {};
    const stats = data.statistics || {};
    const khatmahs = data.completed_khatmahs || [];
    const currBd = data.current_khatmah_breakdown || {};
    const ijazahs = data.ijazahs || [];
    const readSum = data.reading_summary || {};
    const completedKhCount = (data.completed_khatmahs_count !== undefined && data.completed_khatmahs_count !== null)
      ? data.completed_khatmahs_count
      : khatmahs.filter(k => k.status !== 'in_progress').length;
    window._activeActivityReportData = { studentId, student: stu, khatmahs, ijazahs };
    let html = `

      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 1.25rem; margin-bottom: 1.25rem; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">

        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #f1f5f9; padding-bottom: 0.85rem; margin-bottom: 1rem; flex-wrap: wrap; gap: 0.5rem;">

          <div style="min-width: 0;">

            <h2 style="margin: 0; color: #065f46; font-size: 1.35rem; font-weight: 800;">${escapeHtml(stu.name)}</h2>

            <div style="color: #64748b; font-size: 0.85rem; margin-top: 0.25rem; display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem;">

              <span>الرقم الأكاديمي: <strong dir="ltr" style="unicode-bidi: isolate; display: inline-block; font-family: monospace; color: #065f46; background: #ecfdf5; padding: 0.05rem 0.45rem; border-radius: 5px; border: 1px solid #a7f3d0;">${escapeHtml(String(stu.student_number || stu.id))}</strong></span> • 

              <span>تاريخ الانتساب: <strong dir="ltr" style="unicode-bidi: isolate; display: inline-block;">${escapeHtml(stu.enrollment_date || 'غير محدد')}</strong></span> • 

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

            <div style="font-size: 0.78rem; color: #86198f; font-weight: 700;">الختمات المكتملة</div>

            <div style="font-size: 1.3rem; font-weight: 800; color: #a21caf; margin-top: 0.2rem;">${completedKhCount}</div>

          </div>

        </div>

        <div style="font-size: 0.85rem; color: #475569; display: flex; flex-direction: column; gap: 0.45rem; background: #f8fafc; padding: 0.7rem 0.9rem; border-radius: 6px; border: 1px solid #e2e8f0;">

          <div style="display: flex; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem;">
            <span><strong>الشيخ المشرف الملازم:</strong> ${escapeHtml(stu.sheikh_name || 'غير محدد')}</span>
            <span><strong>الحلقة والمسار:</strong> ${escapeHtml(stu.track_name || 'حلقة عامة')}</span>
            <span><strong>القراءة الجارية:</strong> ${escapeHtml(readSum.current_riwayah || stu.target_qiraat || 'حفص عن عاصم')}</span>
          </div>

          <div style="display: flex; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem;">
            <span><strong>أسلوب القراءة:</strong> ${escapeHtml(readSum.reading_mode_summary || stu.reading_mode || 'القراءة نظراً من المصحف')}</span>
            ${(readSum.readings_list && readSum.readings_list.length > 1) ? `<span><strong>القراءات المسجلة (${readSum.readings_list.length}):</strong> ${escapeHtml(readSum.readings_list.join(' • '))}</span>` : ''}
          </div>

        </div>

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
            ${khatmahs.map(k => {
              const isInProg = (k.status === 'in_progress');
              const isNoIj = (k.status === 'completed_no_ijazah');
              const borderCol = isInProg ? '#d97706' : (isNoIj ? '#2563eb' : '#059669');
              const badgeBg = isInProg ? '#fffbeb' : (isNoIj ? '#eff6ff' : '#ecfdf5');
              const badgeTxt = isInProg ? '#b45309' : (isNoIj ? '#1e40af' : '#065f46');
              const badgeLbl = isInProg ? '📖 قيد القراءة (جارية)' : (isNoIj ? '🔄 إتمام دون إجازة' : '👑 إتمام مع منح الإجازة بالسند');
              return `

              <div style="border: 1px solid #e2e8f0; border-right: 5px solid ${borderCol}; border-radius: 8px; padding: 0.95rem; background: #ffffff;">

                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.45rem; flex-wrap: wrap; gap: 0.5rem;">

                  <div>

                    <strong style="color: #0f172a; font-size: 0.95rem;">الختمة رقم (${k.khatmah_number})</strong>

                    ${k.start_date ? `<span style="font-size: 0.8rem; color: #64748b; margin-inline-start: 0.5rem;">البداية: <strong dir="ltr" style="unicode-bidi: isolate; display: inline-block;">${escapeHtml(k.start_date)}</strong></span>` : ''}

                    ${!isInProg ? `<span style="font-size: 0.8rem; color: #64748b; margin-inline-start: 0.5rem;">تاريخ الختم: <strong dir="ltr" style="unicode-bidi: isolate; display: inline-block;">${escapeHtml(k.completion_date || '—')}</strong></span>` : ''}

                  </div>

                  <div style="display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap;">
                    <span class="badge" style="background: ${badgeBg}; color: ${badgeTxt}; font-weight: 700;">
                      ${badgeLbl}
                    </span>
                    <button type="button" class="btn btn-outline btn-sm no-print" onclick="openEditKhatmahFromReport(${k.id})" title="تعديل كافة معلومات هذه الختمة" style="padding: 0.2rem 0.55rem; font-size: 0.78rem;">✏️ تعديل</button>
                    <button type="button" class="btn btn-outline btn-sm no-print" onclick="deleteKhatmahFromReport(${k.id})" title="حذف توثيق هذه الختمة" style="padding: 0.2rem 0.55rem; font-size: 0.78rem; color: #dc2626; border-color: #fecaca;">✕ حذف</button>
                  </div>

                </div>

                <div style="font-size: 0.85rem; color: #334155; margin-bottom: 0.45rem;">

                  ${formatKhatmahReadingHtml(k, stu)}${k.sheikh_name ? ` <span style="color: #94a3b8; margin-inline: 0.35rem;">|</span> <strong>بإشراف:</strong> ${escapeHtml(k.sheikh_name)}` : ''}
                  ${k.reading_mode ? `<span style="margin-inline-start: 0.5rem; color: #047857; font-weight: 600;">(${escapeHtml(formatKhatmahReadingModeDisplay(k))})</span>` : ''}

                </div>

                ${(k.recommendations || k.notes) ? `
                  <div style="font-size: 0.82rem; color: #475569; margin-bottom: 0.25rem; padding: 0.35rem 0.65rem; background: #f8fafc; border-radius: 6px;">
                    ${k.recommendations ? `<div><strong>التوصيات:</strong> ${escapeHtml(k.recommendations)}</div>` : ''}
                    ${k.notes ? `<div><strong>الملاحظات:</strong> ${escapeHtml(k.notes)}</div>` : ''}
                  </div>
                ` : ''}

              </div>

            `; }).join('')}
          </div>
        `}

      </div>

    `;
    body.innerHTML = html;
    if (preserveScroll) {
      requestAnimationFrame(() => {
        body.scrollTop = savedScrollTop;
      });
    }
  } catch (e) {
    body.innerHTML = `<div class="text-center" style="color: #dc2626; padding: 2rem;">خطأ أثناء استخراج تقرير النشاط: ${escapeHtml(e.message)}</div>`;
  }
}

function _ensureReportRecordEditModal() {
  let el = document.getElementById('modalReportRecordEditor');
  if (el) return el;
  el = document.createElement('div');
  el.id = 'modalReportRecordEditor';
  el.className = 'modal-overlay';
  el.style.cssText = 'display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.62); backdrop-filter: blur(3px); align-items: center; justify-content: center; z-index: 10700;';
  el.onclick = (e) => { if (e.target === el) closeReportRecordEditModal(); };
  el.innerHTML = `
    <div style="max-width: 620px; width: 94%; max-height: 90vh; display: flex; flex-direction: column; background: var(--bg-card, #ffffff); color: var(--text-primary, #1e293b); border: 1px solid var(--border-default, #e2e8f0); border-radius: 14px; overflow: hidden; box-shadow: 0 25px 55px rgba(15, 23, 42, 0.32);">
      <div id="rreHeader" style="background: linear-gradient(135deg, #065f46 0%, #047857 100%); color: #ffffff; padding: 0.9rem 1.25rem; display: flex; align-items: center; justify-content: space-between; flex-shrink: 0;">
        <h3 id="rreTitle" style="margin: 0; font-size: 1rem; font-weight: 700; color: #ffffff;">تعديل السجل</h3>
        <button type="button" class="btn-close" onclick="closeReportRecordEditModal()" aria-label="إغلاق" style="color: #ffffff; background: transparent; border: none; font-size: 1.4rem; cursor: pointer;">&times;</button>
      </div>
      <div id="rreBody" style="padding: 1.25rem 1.35rem; overflow-y: auto; flex: 1; min-height: 0; background: var(--bg-card, #ffffff);"></div>
      <div style="padding: 0.85rem 1.3rem; display: flex; align-items: center; justify-content: flex-end; gap: 0.6rem; border-top: 1px solid var(--border-default, #e2e8f0); background: var(--bg-card-header, #f8fafc); flex-shrink: 0;">
        <button type="button" class="btn btn-outline" onclick="closeReportRecordEditModal()">إلغاء</button>
        <button type="button" class="btn btn-primary" id="rreSaveBtn">💾 حفظ التعديلات</button>
      </div>
    </div>
  `;
  document.body.appendChild(el);
  return el;
}

function closeReportRecordEditModal() {
  const el = document.getElementById('modalReportRecordEditor');
  if (el) el.style.display = 'none';
}

function _buildSheikhOptionsHtml(selectedId) {
  const list = (typeof appState !== 'undefined' && Array.isArray(appState.sheikhs)) ? appState.sheikhs : [];
  let opts = '<option value="">— غير محدد —</option>';
  list.forEach(sh => {
    const sel = String(sh.id) === String(selectedId || '') ? 'selected' : '';
    opts += `<option value="${sh.id}" ${sel}>${escapeHtml(sh.name || '')}</option>`;
  });
  return opts;
}

function _getCanonicalQiraatList() {
  const ref = (typeof appState !== 'undefined') ? appState.qiraatReference : null;
  if (Array.isArray(ref)) return ref;
  if (ref && Array.isArray(ref.reference)) return ref.reference;
  if (ref && Array.isArray(ref.qiraat)) return ref.qiraat;
  return [
    { qari: 'نافع المدني', ruwat: [{ rawi: 'قالون', turuq: ['طريق الشاطبية (أبي نشيط)', 'طريق طيبة النشر'] }, { rawi: 'ورش', turuq: ['طريق الأزرق', 'طريق الأصبهاني', 'طريق الشاطبية'] }] },
    { qari: 'ابن كثير المكي', ruwat: [{ rawi: 'البزي', turuq: ['طريق الشاطبية (أبي ربيعة)', 'طريق طيبة النشر'] }, { rawi: 'قنبل', turuq: ['طريق الشاطبية (ابن مجاهد)', 'طريق طيبة النشر'] }] },
    { qari: 'أبو عمرو البصري', ruwat: [{ rawi: 'الدوري عن أبي عمرو', turuq: ['طريق الشاطبية (أبي الزعراء)', 'طريق طيبة النشر'] }, { rawi: 'السوسي', turuq: ['طريق الشاطبية (ابن جرير)', 'طريق طيبة النشر'] }] },
    { qari: 'ابن عامر الشامي', ruwat: [{ rawi: 'هشام', turuq: ['طريق الشاطبية (الحلواني)', 'طريق طيبة النشر'] }, { rawi: 'ابن ذكوان', turuq: ['طريق الشاطبية (الأخفش)', 'طريق طيبة النشر'] }] },
    { qari: 'عاصم الكوفي', ruwat: [{ rawi: 'حفص', turuq: ['طريق الشاطبية', 'طريق طيبة النشر (الفيل)', 'طريق طيبة النشر (زرعان)'] }, { rawi: 'شعبة', turuq: ['طريق الشاطبية (يحيى العليمي)', 'طريق طيبة النشر'] }] },
    { qari: 'حمزة الكوفي', ruwat: [{ rawi: 'خلف عن حمزة', turuq: ['طريق الشاطبية (إدريس)', 'طريق طيبة النشر'] }, { rawi: 'خلاد', turuq: ['طريق الشاطبية (ابن شاذان)', 'طريق طيبة النشر'] }] },
    { qari: 'الكسائي الكوفي', ruwat: [{ rawi: 'أبو الحارث', turuq: ['طريق الشاطبية (محمد بن يحيى)', 'طريق طيبة النشر'] }, { rawi: 'الدوري عن الكسائي', turuq: ['طريق الشاطبية (جعفر بن محمد)', 'طريق طيبة النشر'] }] },
    { qari: 'أبو جعفر المدني', ruwat: [{ rawi: 'ابن وردان', turuq: ['طريق الدرة', 'طريق طيبة النشر'] }, { rawi: 'ابن جماز', turuq: ['طريق الدرة', 'طريق طيبة النشر'] }] },
    { qari: 'يعقوب الحضرمي', ruwat: [{ rawi: 'رويس', turuq: ['طريق الدرة', 'طريق طيبة النشر'] }, { rawi: 'روح', turuq: ['طريق الدرة', 'طريق طيبة النشر'] }] },
    { qari: 'خلف العاشر', ruwat: [{ rawi: 'إسحاق', turuq: ['طريق الدرة', 'طريق طيبة النشر'] }, { rawi: 'إدريس', turuq: ['طريق الدرة', 'طريق طيبة النشر'] }] },
  ];
}
const _RRE_COLLECTIVE_QIRAAT = [
  'القراءات السبع',
  'القراءات الثلاث المتممة للعشر',
  'القراءات العشر الصغرى',
  'القراءات العشر الكبرى',
  'جمع الأربعة الأوائل (نافع وابن كثير وأبو عمرو وابن عامر)',
];
const _RRE_COMMON_TURUQ = [
  'طريق الشاطبية',
  'طريق الأزرق',
  'طريق الأزرق بتوسط البدل',
  'طريق الأزرق بقصر البدل',
  'طريق الأزرق بأوجه البدل الثلاثة',
  'طريق الأصبهاني',
  'طريق الدرة المضية',
  'طريقي الشاطبية والدرة',
  'طريق طيبة النشر',
];

function _populateRreQiraatDropdowns(prefix, initQari, initRawi, initTareeq) {
  const qSel = document.getElementById(`${prefix}Qari`);
  const rSel = document.getElementById(`${prefix}Rawi`);
  const tSel = document.getElementById(`${prefix}Tareeq`);
  if (!qSel || !rSel || !tSel) return;
  const list = _getCanonicalQiraatList();
  function fillQari(selectedQ) {
    const vals = [];
    let html = '<option value="">— اختر القارئ / القراءة —</option>';
    list.forEach(item => {
      vals.push(item.qari);
      html += `<option value="${escapeHtml(item.qari)}">${escapeHtml(item.qari)}</option>`;
    });
    html += '<optgroup label="الجمع والقراءات المتعددة">';
    _RRE_COLLECTIVE_QIRAAT.forEach(cq => {
      vals.push(cq);
      html += `<option value="${escapeHtml(cq)}">${escapeHtml(cq)}</option>`;
    });
    html += '</optgroup>';
    if (selectedQ && !vals.includes(selectedQ)) {
      html += `<option value="${escapeHtml(selectedQ)}">${escapeHtml(selectedQ)} (حالي)</option>`;
    }
    qSel.innerHTML = html;
    qSel.value = selectedQ || '';
  }
  function fillRawi(qariVal, selectedR) {
    const vals = [];
    let html = '<option value="">— اختر الرواية / القراءة —</option>';
    const foundQ = list.find(item => item.qari === qariVal);
    if (foundQ && Array.isArray(foundQ.ruwat)) {
      const fullReadingLabel = `قراءة ${foundQ.qari} كاملة (براوييه)`;
      vals.push(fullReadingLabel);
      html += `<option value="${escapeHtml(fullReadingLabel)}">${escapeHtml(fullReadingLabel)}</option>`;
      foundQ.ruwat.forEach(rw => {
        vals.push(rw.rawi);
        html += `<option value="${escapeHtml(rw.rawi)}">${escapeHtml(rw.rawi)}</option>`;
      });
    } else if (_RRE_COLLECTIVE_QIRAAT.includes(qariVal)) {
      vals.push(qariVal);
      html += `<option value="${escapeHtml(qariVal)}">${escapeHtml(qariVal)}</option>`;
    } else {
      list.forEach(item => {
        const fullReadingLabel = `قراءة ${item.qari}`;
        vals.push(fullReadingLabel);
        html += `<option value="${escapeHtml(fullReadingLabel)}">${escapeHtml(fullReadingLabel)}</option>`;
        (item.ruwat || []).forEach(rw => {
          vals.push(rw.rawi);
          html += `<option value="${escapeHtml(rw.rawi)}">${escapeHtml(rw.rawi)}</option>`;
        });
      });
    }
    if (selectedR && !vals.includes(selectedR)) {
      html += `<option value="${escapeHtml(selectedR)}">${escapeHtml(selectedR)} (حالي)</option>`;
    }
    rSel.innerHTML = html;
    rSel.value = selectedR || '';
  }
  function fillTareeq(qariVal, rawiVal, selectedT) {
    const vals = [];
    let html = '<option value="">— اختر الطريق —</option>';
    const foundQ = list.find(item => item.qari === qariVal);
    const foundR = foundQ && Array.isArray(foundQ.ruwat)
      ? foundQ.ruwat.find(rw => rw.rawi === rawiVal)
      : null;
    const turuqList = (foundR && Array.isArray(foundR.turuq) && foundR.turuq.length)
      ? [...foundR.turuq, ..._RRE_COMMON_TURUQ.filter(t => !foundR.turuq.includes(t))]
      : _RRE_COMMON_TURUQ;
    turuqList.forEach(tr => {
      if (!vals.includes(tr)) {
        vals.push(tr);
        html += `<option value="${escapeHtml(tr)}">${escapeHtml(tr)}</option>`;
      }
    });
    if (selectedT && !vals.includes(selectedT)) {
      html += `<option value="${escapeHtml(selectedT)}">${escapeHtml(selectedT)} (حالي)</option>`;
    }
    tSel.innerHTML = html;
    tSel.value = selectedT || '';
  }
  fillQari(initQari || '');
  fillRawi(initQari || '', initRawi || '');
  fillTareeq(initQari || '', initRawi || '', initTareeq || '');
  qSel.onchange = () => {
    fillRawi(qSel.value, '');
    fillTareeq(qSel.value, '', '');
  };
  rSel.onchange = () => {
    fillTareeq(qSel.value, rSel.value, tSel.value);
  };
}

const TIBYAN_MIXED_READING_MODE = 'القراءة غيباً من الحفظ ثم إكمالاً نظراً من المصحف';
window.TIBYAN_MIXED_READING_MODE = TIBYAN_MIXED_READING_MODE;

function _isMixedReadingMode(mode) {
  const s = String(mode || '');
  return s.includes('غيب') && s.includes('نظر');
}
window.isMixedReadingMode = _isMixedReadingMode;

function _normalizeSurahBaseName(name) {
  return String(name || '').replace(/^\d+\s*[.\-–]\s*/, '').replace(/^سورة\s+/, '').trim();
}

function getSurahMaxAyahs(surahName) {
  const base = _normalizeSurahBaseName(surahName);
  if (!base) return 286;
  const info = (window.appState && Array.isArray(window.appState.surahsInfo)) ? window.appState.surahsInfo : [];
  const found = info.find(s => _normalizeSurahBaseName(s.name) === base || String(s.name || '').trim() === String(surahName || '').trim());
  if (found && (found.ayah_count || found.ayas || found.verses_count)) {
    return Number(found.ayah_count || found.ayas || found.verses_count) || 286;
  }
  const names = (window.appState && Array.isArray(window.appState.surahs)) ? window.appState.surahs : [];
  const idx = names.findIndex(n => _normalizeSurahBaseName(n) === base);
  if (idx >= 0 && typeof QURAN_SURAHS_AYAS_COUNT !== 'undefined' && QURAN_SURAHS_AYAS_COUNT[idx]) {
    return QURAN_SURAHS_AYAS_COUNT[idx];
  }
  return 286;
}
window.getSurahMaxAyahs = getSurahMaxAyahs;

function buildQuranSurahOptionsHtml(selectedSurah) {
  const selBase = _normalizeSurahBaseName(selectedSurah);
  let surahNames = [];
  if (window.appState && Array.isArray(window.appState.surahsInfo) && window.appState.surahsInfo.length >= 114) {
    surahNames = window.appState.surahsInfo.map(s => s.name);
  } else if (window.appState && Array.isArray(window.appState.surahs) && window.appState.surahs.length >= 114) {
    surahNames = window.appState.surahs;
  } else if (typeof QURAN_SURAHS_LIST !== 'undefined' && Array.isArray(QURAN_SURAHS_LIST)) {
    surahNames = QURAN_SURAHS_LIST.map(s => s.name);
  }
  let html = '<option value="">— اختر السورة —</option>';
  let matched = false;
  surahNames.forEach((rawName, idx) => {
    const clean = String(rawName || '').trim();
    const base = _normalizeSurahBaseName(clean);
    const label = clean.startsWith('سورة ') ? clean : `سورة ${clean}`;
    const isSel = !!(selBase && base === selBase);
    if (isSel) matched = true;
    html += `<option value="${escapeHtml(label)}" ${isSel ? 'selected' : ''}>${idx + 1}. ${escapeHtml(label)}</option>`;
  });
  if (selectedSurah && !matched) {
    const fallbackLabel = String(selectedSurah).trim();
    html += `<option value="${escapeHtml(fallbackLabel)}" selected>${escapeHtml(fallbackLabel)}</option>`;
  }
  return html;
}
window.buildQuranSurahOptionsHtml = buildQuranSurahOptionsHtml;

function formatKhatmahReadingModeDisplay(k) {
  const mode = String(k?.reading_mode || '').trim();
  if (!mode) return '';
  if (_isMixedReadingMode(mode)) {
    const sRaw = String(k?.ghaiban_until_surah || '').trim();
    const sLabel = sRaw ? (sRaw.startsWith('سورة ') ? sRaw : `سورة ${sRaw}`) : '';
    const ayNum = k?.ghaiban_until_ayah ? parseInt(k.ghaiban_until_ayah, 10) : 0;
    if (ayNum > 0 && sLabel) {
      return `غيباً من الحفظ (إلى الآية ${ayNum} من ${sLabel}) ثم إكمالاً نظراً من المصحف`;
    }
    if (sLabel) {
      return `غيباً من الحفظ (إلى ${sLabel}) ثم إكمالاً نظراً من المصحف`;
    }
    if (ayNum > 0) {
      return `غيباً من الحفظ (إلى الآية ${ayNum}) ثم إكمالاً نظراً من المصحف`;
    }
    return TIBYAN_MIXED_READING_MODE;
  }
  return mode;
}
window.formatKhatmahReadingModeDisplay = formatKhatmahReadingModeDisplay;

function _syncRreMixedReadingBox() {
  const modeVal = document.getElementById('rreKhReadingMode')?.value || '';
  const box = document.getElementById('rreKhGhaibanUntilBox');
  if (box) {
    box.style.display = _isMixedReadingMode(modeVal) ? 'block' : 'none';
  }
  _syncRreMixedAyahMax();
}

function _syncRreMixedAyahMax() {
  const surahVal = document.getElementById('rreKhGhaibanUntilSurah')?.value || '';
  const ayInput = document.getElementById('rreKhGhaibanUntilAyah');
  if (!ayInput) return;
  const maxAy = getSurahMaxAyahs(surahVal);
  ayInput.max = String(maxAy);
  ayInput.placeholder = surahVal ? `1 - ${maxAy}` : 'رقم الآية';
}

function openEditKhatmahFromReport(khatmahId) {
  const state = window._activeActivityReportData || {};
  const k = (state.khatmahs || []).find(item => String(item.id) === String(khatmahId));
  if (!k) return;
  const modal = _ensureReportRecordEditModal();
  const titleEl = document.getElementById('rreTitle');
  const bodyEl = document.getElementById('rreBody');
  const saveBtn = document.getElementById('rreSaveBtn');
  const rawMode = String(k.reading_mode || '').trim();
  const isMixed = _isMixedReadingMode(rawMode);
  const isPureGhayb = !isMixed && rawMode.includes('غيب');
  const isPureNadhar = !isMixed && rawMode.includes('نظر');
  if (titleEl) titleEl.textContent = `✏️ تعديل بيانات الختمة رقم (${k.khatmah_number || ''})`;
  if (bodyEl) {
    bodyEl.innerHTML = `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.85rem;">
        <div class="form-group">
          <label for="rreKhNumber">رقم الختمة:</label>
          <input type="number" id="rreKhNumber" class="form-input" min="1" value="${escapeHtml(String(k.khatmah_number || 1))}">
        </div>
        <div class="form-group">
          <label for="rreKhStatus">حالة الختمة:</label>
          <select id="rreKhStatus" class="form-input">
            <option value="completed_with_ijazah" ${k.status === 'completed_with_ijazah' ? 'selected' : ''}>👑 إتمام مع منح الإجازة بالسند</option>
            <option value="completed_no_ijazah" ${k.status === 'completed_no_ijazah' ? 'selected' : ''}>🔄 إتمام دون إجازة</option>
            <option value="in_progress" ${k.status === 'in_progress' ? 'selected' : ''}>📖 قيد القراءة (جارية لم تكتمل بعد)</option>
          </select>
        </div>
        <div class="form-group">
          <label for="rreKhStartDate">تاريخ البداية:</label>
          <input type="date" id="rreKhStartDate" class="form-input" value="${escapeHtml((k.start_date || '').slice(0, 10))}">
        </div>
        <div class="form-group">
          <label for="rreKhCompletionDate">تاريخ الختم:</label>
          <input type="date" id="rreKhCompletionDate" class="form-input" value="${escapeHtml((k.completion_date || '').slice(0, 10))}">
        </div>
        <div class="form-group">
          <label for="rreKhQari">القارئ / القراءة:</label>
          <select id="rreKhQari" class="form-input"></select>
        </div>
        <div class="form-group">
          <label for="rreKhRawi">الرواية:</label>
          <select id="rreKhRawi" class="form-input"></select>
        </div>
        <div class="form-group">
          <label for="rreKhTareeq">الطريق:</label>
          <select id="rreKhTareeq" class="form-input"></select>
        </div>
        <div class="form-group">
          <label for="rreKhReadingMode">طريقة التلاوة:</label>
          <select id="rreKhReadingMode" class="form-input">
            <option value="" ${!rawMode ? 'selected' : ''}>— غير محددة —</option>
            <option value="القراءة غيباً من الحفظ" ${isPureGhayb ? 'selected' : ''}>القراءة غيباً من الحفظ</option>
            <option value="القراءة نظراً من المصحف" ${isPureNadhar ? 'selected' : ''}>القراءة نظراً من المصحف</option>
            <option value="${TIBYAN_MIXED_READING_MODE}" ${isMixed ? 'selected' : ''}>${TIBYAN_MIXED_READING_MODE}</option>
          </select>
        </div>
        <div id="rreKhGhaibanUntilBox" style="grid-column: 1 / -1; display: ${isMixed ? 'block' : 'none'}; background: var(--bg-subtle, #f0fdf4); border: 1.5px dashed #10b981; border-radius: 10px; padding: 0.75rem 0.9rem;">
          <div style="font-size: 0.82rem; font-weight: 700; color: #065f46; margin-bottom: 0.55rem; display: flex; align-items: center; gap: 0.35rem;">
            <span>📌</span>
            <span>تحديد موضع التحوّل من الحفظ (غيباً) إلى المصحف (نظراً):</span>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1.6fr; gap: 0.75rem; align-items: end;">
            <div class="form-group" style="margin-bottom: 0;">
              <label for="rreKhGhaibanUntilAyah">غيباً إلى الآية:</label>
              <input type="number" id="rreKhGhaibanUntilAyah" class="form-input" min="1" value="${k.ghaiban_until_ayah ? escapeHtml(String(k.ghaiban_until_ayah)) : ''}" placeholder="رقم الآية">
            </div>
            <div class="form-group" style="margin-bottom: 0;">
              <label for="rreKhGhaibanUntilSurah">من سورة:</label>
              <select id="rreKhGhaibanUntilSurah" class="form-input">${buildQuranSurahOptionsHtml(k.ghaiban_until_surah || '')}</select>
            </div>
          </div>
        </div>
        <div class="form-group" style="grid-column: 1 / -1;">
          <label for="rreKhSheikhId">الشيخ المشرف:</label>
          <select id="rreKhSheikhId" class="form-input">${_buildSheikhOptionsHtml(k.sheikh_id)}</select>
        </div>
        <div class="form-group" style="grid-column: 1 / -1;">
          <label for="rreKhRecommendations">التوصيات:</label>
          <textarea id="rreKhRecommendations" class="form-input" rows="2" placeholder="توصيات الشيخ بعد الختمة...">${escapeHtml(k.recommendations || '')}</textarea>
        </div>
        <div class="form-group" style="grid-column: 1 / -1;">
          <label for="rreKhNotes">الملاحظات:</label>
          <textarea id="rreKhNotes" class="form-input" rows="2" placeholder="ملاحظات إضافية...">${escapeHtml(k.notes || '')}</textarea>
        </div>
      </div>
    `;
    _populateRreQiraatDropdowns('rreKh', k.qari || '', k.rawi || '', k.tareeq || '');
    const modeSel = document.getElementById('rreKhReadingMode');
    if (modeSel) modeSel.addEventListener('change', _syncRreMixedReadingBox);
    const surahSel = document.getElementById('rreKhGhaibanUntilSurah');
    if (surahSel) surahSel.addEventListener('change', _syncRreMixedAyahMax);
    _syncRreMixedAyahMax();
  }
  if (saveBtn) {
    saveBtn.onclick = () => saveEditedKhatmahFromReport(k.id);
  }
  modal.style.display = 'flex';
  if (typeof window.tibyanSyncModalScrollLock === 'function') window.tibyanSyncModalScrollLock();
}
const _TIBYAN_IMAMS_RUWAT_MAP = [
  { key: 'نافع', imam: 'نافع المدني', ruwat: 'قالون وورش' },
  { key: 'ابن كثير', imam: 'ابن كثير المكي', ruwat: 'البزي وقنبل' },
  { key: 'ابو عمرو', imam: 'أبو عمرو البصري', ruwat: 'الدوري والسوسي' },
  { key: 'ابي عمرو', imam: 'أبو عمرو البصري', ruwat: 'الدوري والسوسي' },
  { key: 'ابن عامر', imam: 'ابن عامر الشامي', ruwat: 'هشام وابن ذكوان' },
  { key: 'عاصم', imam: 'عاصم الكوفي', ruwat: 'شعبة وحفص' },
  { key: 'حمزه', imam: 'حمزة الكوفي', ruwat: 'خلف وخلاد' },
  { key: 'الكسائي', imam: 'الكسائي الكوفي', ruwat: 'أبو الحارث والدوري' },
  { key: 'ابو جعفر', imam: 'أبو جعفر المدني', ruwat: 'ابن وردان وابن جماز' },
  { key: 'ابي جعفر', imam: 'أبو جعفر المدني', ruwat: 'ابن وردان وابن جماز' },
  { key: 'يعقوب', imam: 'يعقوب الحضرمي', ruwat: 'رويس وروح' },
  { key: 'خلف العاشر', imam: 'خلف العاشر', ruwat: 'إسحاق وإدريس' },
];

function _normQiraatAr(s) {
  return String(s || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatKhatmahReadingHtml(k, stu) {
  const rawi = String(k?.rawi || '').trim();
  const qari = String(k?.qari || '').trim();
  const tareeqRaw = String(k?.tareeq || '').trim();
  const tareeq = (tareeqRaw && tareeqRaw !== 'جمع') ? tareeqRaw : '';
  const qType = _normQiraatAr(k?.qiraat_type || '');
  const nRawi = _normQiraatAr(rawi);
  const nQari = _normQiraatAr(qari);
  const combined = `${nRawi} ${nQari} ${qType}`;

  // 1) الجمع بالقراءات
  const isCollective = qType.includes('جمع')
    || tareeqRaw === 'جمع'
    || /(جمع|القراءات السبع|القراءات العشر|القراءات الثلاث|السبع من الشاطبيه|العشر الصغري|العشر الكبري)/.test(combined)
    || (typeof _RRE_COLLECTIVE_QIRAAT !== 'undefined' && (_RRE_COLLECTIVE_QIRAAT.includes(qari) || _RRE_COLLECTIVE_QIRAAT.includes(rawi)));
  if (isCollective) {
    let desc = '';
    if (combined.includes('السبع')) {
      desc = 'القراءات السبع (نافع، ابن كثير، أبو عمرو، ابن عامر، عاصم، حمزة، الكسائي)';
    } else if (combined.includes('الثلاث')) {
      desc = 'القراءات الثلاث المتممة للعشر (أبو جعفر، يعقوب، خلف العاشر)';
    } else if (combined.includes('الكبري') || combined.includes('طيبه')) {
      desc = 'القراءات العشر الكبرى (نافع، ابن كثير، أبو عمرو، ابن عامر، عاصم، حمزة، الكسائي، أبو جعفر، يعقوب، خلف العاشر — طريق طيبة النشر)';
    } else if (combined.includes('العشر')) {
      desc = 'القراءات العشر الصغرى (نافع، ابن كثير، أبو عمرو، ابن عامر، عاصم، حمزة، الكسائي، أبو جعفر، يعقوب، خلف العاشر — طريق الشاطبية والدرة)';
    } else {
      const base = (rawi.length >= qari.length ? rawi : qari).replace(/^جمع\s+/i, '').trim() || 'القراءات';
      desc = tareeq && !_normQiraatAr(base).includes(_normQiraatAr(tareeq)) ? `${base} (${tareeq})` : base;
    }
    return `<strong>بالجمع:</strong> ${escapeHtml(desc)}`;
  }

  // 2) قراءة إمام كامل براوييه
  const isFullQiraah = (qType.includes('قراء') && !qType.includes('جمع'))
    || nRawi.startsWith('قراءه ')
    || nRawi.includes('براويي')
    || nRawi.includes('كامله')
    || (!rawi && !!qari);
  if (isFullQiraah) {
    const imamObj = _TIBYAN_IMAMS_RUWAT_MAP.find((item) => nQari.includes(item.key) || nRawi.includes(item.key));
    const imamName = imamObj ? imamObj.imam : (qari || rawi.replace(/^قراءة\s+/, '').replace(/\(.*?\)/g, '').replace(/كاملة/g, '').trim());
    const detailParts = [];
    if (imamObj) detailParts.push(`براوييه: ${imamObj.ruwat}`);
    if (tareeq) detailParts.push(tareeq);
    const detailStr = detailParts.length ? ` (${detailParts.join(' — ')})` : '';
    return `<strong>بقراءة:</strong> ${escapeHtml(imamName)}${escapeHtml(detailStr)}`;
  }

  // 3) رواية مفردة
  let rClean = rawi.replace(/^رواية\s+/, '').trim();
  let qClean = qari.trim();
  if (!rClean && !qClean) {
    rClean = String(stu?.target_qiraat || 'حفص - عاصم الكوفي').replace(/^رواية\s+/, '').trim();
  }
  // منع التكرار في السجلات القديمة مثل: "حفص عن عاصم" + "عاصم الكوفي"
  const mAn = rClean.match(/^(.+?)\s+عن\s+(.+)$/);
  if (mAn) {
    rClean = mAn[1].trim();
    if (!qClean) qClean = mAn[2].trim();
  }
  const imamObj = _TIBYAN_IMAMS_RUWAT_MAP.find((item) => _normQiraatAr(qClean).includes(item.key));
  if (imamObj) qClean = imamObj.imam;
  const core = (rClean && qClean && _normQiraatAr(rClean) !== _normQiraatAr(qClean))
    ? `${rClean} - ${qClean}`
    : (rClean || qClean || 'حفص - عاصم الكوفي');
  const tareeqSuffix = (tareeq && !_normQiraatAr(core).includes(_normQiraatAr(tareeq))) ? ` (${tareeq})` : '';
  return `<strong>برواية:</strong> ${escapeHtml(core)}${escapeHtml(tareeqSuffix)}`;
}
window.formatKhatmahReadingHtml = formatKhatmahReadingHtml;

async function saveEditedKhatmahFromReport(khatmahId) {
  const saveBtn = document.getElementById('rreSaveBtn');
  const statusVal = document.getElementById('rreKhStatus')?.value || 'completed_no_ijazah';
  const qariVal = document.getElementById('rreKhQari')?.value?.trim() || '';
  const rawiVal = document.getElementById('rreKhRawi')?.value?.trim() || '';
  const tareeqVal = document.getElementById('rreKhTareeq')?.value?.trim() || '';
  const nComb = _normQiraatAr(`${qariVal} ${rawiVal} ${tareeqVal}`);
  const derivedQiraatType = (nComb.includes('جمع') || nComb.includes('القراءات السبع') || nComb.includes('القراءات العشر') || nComb.includes('القراءات الثلاث'))
    ? 'جمع بالقراءات'
    : ((nComb.includes('براويي') || nComb.includes('قراءه ')) ? 'قراءة براوييها' : 'رواية مفردة');
  const readingModeVal = document.getElementById('rreKhReadingMode')?.value || '';
  const isMixedSelected = _isMixedReadingMode(readingModeVal);
  const ghaibanSurahVal = isMixedSelected ? (document.getElementById('rreKhGhaibanUntilSurah')?.value?.trim() || '') : '';
  const rawGhaibanAyah = isMixedSelected ? (document.getElementById('rreKhGhaibanUntilAyah')?.value || '') : '';
  const ghaibanAyahVal = rawGhaibanAyah ? (parseInt(rawGhaibanAyah, 10) || null) : null;
  if (isMixedSelected && ghaibanSurahVal && ghaibanAyahVal) {
    const maxAy = getSurahMaxAyahs(ghaibanSurahVal);
    if (ghaibanAyahVal < 1 || ghaibanAyahVal > maxAy) {
      if (typeof showToast === 'function') showToast(`رقم الآية غير صحيح لـ ${ghaibanSurahVal} (المسموح من 1 إلى ${maxAy})`, 'warning');
      return;
    }
  }
  const payload = {
    khatmah_number: parseInt(document.getElementById('rreKhNumber')?.value || '1', 10) || 1,
    status: statusVal,
    status_text: statusVal === 'completed_with_ijazah'
      ? 'إتمام مع منح الإجازة بالسند المتصل'
      : (statusVal === 'in_progress'
        ? 'ختمة جارية قيد القراءة (لم تكتمل بعد)'
        : 'إتمام ختمة تلاوة وعرض (دون منح إجازة)'),
    start_date: document.getElementById('rreKhStartDate')?.value || '',
    completion_date: document.getElementById('rreKhCompletionDate')?.value || '',
    qari: qariVal,
    rawi: rawiVal,
    tareeq: tareeqVal,
    qiraat_type: derivedQiraatType,
    reading_mode: readingModeVal,
    ghaiban_until_surah: ghaibanSurahVal || null,
    ghaiban_until_ayah: ghaibanAyahVal,
    sheikh_id: document.getElementById('rreKhSheikhId')?.value ? parseInt(document.getElementById('rreKhSheikhId').value, 10) : null,
    recommendations: document.getElementById('rreKhRecommendations')?.value?.trim() || '',
    notes: document.getElementById('rreKhNotes')?.value?.trim() || '',
  };
  if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'جاري الحفظ...'; }
  try {
    const res = await fetch(`/api/students/khatmahs/${khatmahId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'تعذر حفظ تعديلات الختمة');
    closeReportRecordEditModal();
    if (typeof showToast === 'function') showToast(data.message || 'تم تعديل بيانات الختمة بنجاح', 'success');
    const sid = window._currentActivityReportStudentId;
    // مزامنة فورية للواجهة الرئيسية إذا كانت الختمة المعدّلة هي الختمة الجارية للطالب المختار حالياً
    if (statusVal === 'in_progress' && readingModeVal && sid) {
      const activeMainStuMode = (!isMixedSelected && readingModeVal.includes('غيب'))
        ? 'القراءة غيباً من الحفظ'
        : 'القراءة نظراً من المصحف';
      if (window.appState && Array.isArray(window.appState.students)) {
        const cachedStu = window.appState.students.find(s => String(s.id) === String(sid));
        if (cachedStu) cachedStu.reading_mode = activeMainStuMode;
      }
      const sessStuSel = document.getElementById('sessStudentSelect');
      if (sessStuSel && String(sessStuSel.value) === String(sid)) {
        if (window.appState) window.appState.confirmedReadingMode = activeMainStuMode;
        if (typeof syncSessionReadingModeRadios === 'function') {
          syncSessionReadingModeRadios(activeMainStuMode);
        }
      }
    }
    if (sid) await openStudentActivityReport(sid, true);
    if (typeof loadStudents === 'function') loadStudents();
  } catch (err) {
    if (typeof showToast === 'function') showToast(err.message || 'خطأ في الحفظ', 'error');
  } finally {
    if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = '💾 حفظ التعديلات'; }
  }
}

async function deleteKhatmahFromReport(khatmahId) {
  const confirmed = typeof tibyanConfirm === 'function'
    ? await tibyanConfirm('هل أنت متأكد من حذف توثيق هذه الختمة من سجل الطالب نهائياً؟', { title: 'تأكيد حذف الختمة', confirmText: 'نعم، احذف', cancelText: 'إلغاء', tone: 'danger' })
    : confirm('هل أنت متأكد من حذف توثيق هذه الختمة نهائياً؟');
  if (!confirmed) return;
  try {
    const res = await fetch(`/api/students/khatmahs/${khatmahId}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'تعذر حذف الختمة');
    if (typeof showToast === 'function') showToast(data.message || 'تم حذف توثيق الختمة بنجاح', 'success');
    const sid = window._currentActivityReportStudentId;
    if (sid) await openStudentActivityReport(sid, true);
    if (typeof loadStudents === 'function') loadStudents();
  } catch (err) {
    if (typeof showToast === 'function') showToast(err.message || 'حدث خطأ أثناء الحذف', 'error');
  }
}

function openEditIjazahFromReport(ijazahId) {
  const state = window._activeActivityReportData || {};
  const ij = (state.ijazahs || []).find(item => String(item.id) === String(ijazahId));
  if (!ij) return;
  const modal = _ensureReportRecordEditModal();
  const titleEl = document.getElementById('rreTitle');
  const bodyEl = document.getElementById('rreBody');
  const saveBtn = document.getElementById('rreSaveBtn');
  if (titleEl) titleEl.textContent = '✏️ تعديل بيانات الإجازة القرآنية';
  if (bodyEl) {
    bodyEl.innerHTML = `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.85rem;">
        <div class="form-group" style="grid-column: 1 / -1;">
          <label for="rreIjType" class="required">نوع الإجازة / الرواية:</label>
          <input type="text" id="rreIjType" class="form-input" value="${escapeHtml(ij.ijazah_type || '')}" placeholder="مثال: إجازة في رواية ورش عن نافع">
        </div>
        <div class="form-group">
          <label for="rreIjDate" class="required">تاريخ المنح:</label>
          <input type="date" id="rreIjDate" class="form-input" value="${escapeHtml((ij.date_obtained || '').slice(0, 10))}">
        </div>
        <div class="form-group">
          <label for="rreIjCertNum">رقم الوثيقة:</label>
          <input type="text" id="rreIjCertNum" class="form-input" value="${escapeHtml(ij.certificate_number || '')}" placeholder="مثال: IJ-2025-001">
        </div>
        <div class="form-group">
          <label for="rreIjSheikhId">المقرئ المجيز:</label>
          <select id="rreIjSheikhId" class="form-input">${_buildSheikhOptionsHtml(ij.sheikh_id)}</select>
        </div>
        <div class="form-group">
          <label for="rreIjReadingMode">طريقة القراءة:</label>
          <select id="rreIjReadingMode" class="form-input">
            <option value="" ${!ij.reading_mode ? 'selected' : ''}>— غير محددة —</option>
            <option value="القراءة غيباً من الحفظ" ${(ij.reading_mode || '').includes('غيب') ? 'selected' : ''}>القراءة غيباً من الحفظ</option>
            <option value="القراءة نظراً من المصحف" ${(ij.reading_mode || '').includes('نظر') ? 'selected' : ''}>القراءة نظراً من المصحف</option>
          </select>
        </div>
        <div class="form-group">
          <label for="rreIjQari">القارئ / القراءة:</label>
          <select id="rreIjQari" class="form-input"></select>
        </div>
        <div class="form-group">
          <label for="rreIjRawi">الرواية:</label>
          <select id="rreIjRawi" class="form-input"></select>
        </div>
        <div class="form-group">
          <label for="rreIjTareeq">الطريق:</label>
          <select id="rreIjTareeq" class="form-input"></select>
        </div>
        <div class="form-group">
          <label for="rreIjWitnesses">الشهود:</label>
          <input type="text" id="rreIjWitnesses" class="form-input" value="${escapeHtml(ij.witnesses || '')}">
        </div>
        <div class="form-group" style="grid-column: 1 / -1;">
          <label for="rreIjConditions">الشروط والوصية:</label>
          <textarea id="rreIjConditions" class="form-input" rows="3">${escapeHtml(ij.conditions || '')}</textarea>
        </div>
      </div>
    `;
    _populateRreQiraatDropdowns('rreIj', ij.qari || '', ij.rawi || '', ij.tareeq || '');
  }
  if (saveBtn) {
    saveBtn.onclick = () => saveEditedIjazahFromReport(ij);
  }
  modal.style.display = 'flex';
}

async function saveEditedIjazahFromReport(origIj) {
  const saveBtn = document.getElementById('rreSaveBtn');
  const ijazahType = document.getElementById('rreIjType')?.value?.trim() || '';
  const dateObtained = document.getElementById('rreIjDate')?.value || origIj.date_obtained || '';
  if (!ijazahType) {
    if (typeof showToast === 'function') showToast('نوع الإجازة مطلوب', 'warning');
    return;
  }
  const payload = {
    student_id: origIj.student_id || window._currentActivityReportStudentId,
    date_obtained: dateObtained,
    ijazah_type: ijazahType,
    certificate_number: document.getElementById('rreIjCertNum')?.value?.trim() || '',
    sheikh_id: document.getElementById('rreIjSheikhId')?.value ? parseInt(document.getElementById('rreIjSheikhId').value, 10) : null,
    reading_mode: document.getElementById('rreIjReadingMode')?.value || '',
    qari: document.getElementById('rreIjQari')?.value?.trim() || '',
    rawi: document.getElementById('rreIjRawi')?.value?.trim() || '',
    tareeq: document.getElementById('rreIjTareeq')?.value?.trim() || '',
    witnesses: document.getElementById('rreIjWitnesses')?.value?.trim() || '',
    conditions: document.getElementById('rreIjConditions')?.value?.trim() || '',
    rawi_sanad: origIj.rawi_sanad || null,
    sanad_id: origIj.sanad_id || null,
    frame_id: origIj.frame_id || null,
    full_text: origIj.full_text || null,
  };
  if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'جاري الحفظ...'; }
  try {
    const res = await fetch(`/api/ijazahs/${origIj.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'تعذر حفظ تعديلات الإجازة');
    closeReportRecordEditModal();
    if (typeof showToast === 'function') showToast(data.message || 'تم تعديل وحفظ بيانات الإجازة بنجاح', 'success');
    const sid = window._currentActivityReportStudentId;
    if (sid) await openStudentActivityReport(sid, true);
    if (typeof loadIjazahs === 'function') loadIjazahs();
  } catch (err) {
    if (typeof showToast === 'function') showToast(err.message || 'خطأ في الحفظ', 'error');
  } finally {
    if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = '💾 حفظ التعديلات'; }
  }
}

async function deleteIjazahFromReport(ijazahId) {
  const confirmed = typeof tibyanConfirm === 'function'
    ? await tibyanConfirm('هل أنت متأكد من حذف هذه الإجازة من سجل الطالب نهائياً؟', { title: 'تأكيد حذف الإجازة', confirmText: 'نعم، احذف', cancelText: 'إلغاء', tone: 'danger' })
    : confirm('هل أنت متأكد من حذف هذه الإجازة نهائياً؟');
  if (!confirmed) return;
  try {
    const res = await fetch(`/api/ijazahs/${ijazahId}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'تعذر حذف الإجازة');
    if (typeof showToast === 'function') showToast(data.message || 'تم حذف الإجازة بنجاح', 'success');
    const sid = window._currentActivityReportStudentId;
    if (sid) await openStudentActivityReport(sid, true);
    if (typeof loadIjazahs === 'function') loadIjazahs();
  } catch (err) {
    if (typeof showToast === 'function') showToast(err.message || 'حدث خطأ أثناء الحذف', 'error');
  }
}

window.openEditKhatmahFromReport = openEditKhatmahFromReport;
window.deleteKhatmahFromReport = deleteKhatmahFromReport;
window.openEditIjazahFromReport = openEditIjazahFromReport;
window.deleteIjazahFromReport = deleteIjazahFromReport;
window.closeReportRecordEditModal = closeReportRecordEditModal;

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

        <td style="padding: 0.4rem 0.6rem; font-size: 0.82rem; color: #1e293b;">${(inv.start_page && inv.end_page) ? `من <strong>ص ${inv.start_page}</strong> (${escapeHtml(inv.start_position || '')}) إلى <strong>ص ${inv.end_page}</strong> (${escapeHtml(inv.end_position || '')})` : `من <strong>${escapeHtml(inv.start_position || inv.start_date)}</strong> إلى <strong>${escapeHtml(inv.end_position || inv.end_date)}</strong>`}</td>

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

async function _fetchCurrentGuardianSummary() {
  const sid = window._currentActivityReportStudentId;
  if (!sid) {
    if (typeof showToast === 'function') showToast('يرجى فتح تقرير طالب أولاً', 'warning');
    return null;
  }
  const headers = {};
  if (typeof appState !== 'undefined' && appState.activeSheikhId) {
    headers['X-Active-Sheikh-Id'] = String(appState.activeSheikhId);
  }
  const res = await fetch(`/api/students/${sid}/guardian-summary`, { headers });
  if (!res.ok) throw new Error('تعذر جلب ملخص ولي الأمر');
  return await res.json();
}

async function copyGuardianWhatsappSummary() {
  try {
    const data = await _fetchCurrentGuardianSummary();
    if (!data || !data.whatsapp_text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(data.whatsapp_text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = data.whatsapp_text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    if (typeof showToast === 'function') showToast('تم نسخ ملخص متابعة ولي الأمر بنجاح', 'success');
  } catch (e) {
    if (typeof showToast === 'function') showToast(e.message || 'تعذر نسخ الملخص', 'error');
  }
}

async function openGuardianWhatsappLink() {
  try {
    const data = await _fetchCurrentGuardianSummary();
    if (!data || !data.whatsapp_text) return;
    const rawPhone = (data.student && data.student.phone ? String(data.student.phone) : '').replace(/[^\d]/g, '');
    const encoded = encodeURIComponent(data.whatsapp_text);
    const url = rawPhone.length >= 8
      ? `https://wa.me/${rawPhone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  } catch (e) {
    if (typeof showToast === 'function') showToast(e.message || 'تعذر فتح رابط واتساب', 'error');
  }
}

window.copyGuardianWhatsappSummary = copyGuardianWhatsappSummary;
window.openGuardianWhatsappLink = openGuardianWhatsappLink;
let _syncLockoutTimer = null;

function _populateLanSyncSheikhs() {
  const sel = document.getElementById('lanSyncSheikhSelect');
  if (!sel) return;
  const activeSel = document.getElementById('sheikhSelect') || document.getElementById('recitationSheikhSelect');
  const currentVal = activeSel ? activeSel.value : '';
  sel.innerHTML = '';
  const optAll = document.createElement('option');
  optAll.value = '0';
  optAll.textContent = 'كافة المقرئين (إدارة المقرأة الكاملة)';
  sel.appendChild(optAll);
  if (activeSel) {
    Array.from(activeSel.options).forEach(o => {
      if (!o.value) return;
      const opt = document.createElement('option');
      opt.value = o.value;
      opt.textContent = o.textContent;
      sel.appendChild(opt);
    });
  }
  if (currentVal) {
    sel.value = currentVal;
  } else {
    const savedSid = localStorage.getItem('tibyanLanSyncSheikhId');
    if (savedSid !== null) sel.value = savedSid;
  }
}

async function onLanSyncSheikhChanged() {
  const sel = document.getElementById('lanSyncSheikhSelect');
  const sid = sel ? (parseInt(sel.value, 10) || 0) : 0;
  localStorage.setItem('tibyanLanSyncSheikhId', String(sid));
  try {
    const res = await fetch(`/api/sync/saved-credentials?sheikh_id=${sid}`);
    if (!res.ok) return;
    const data = await res.json();
    const item = (data.items || [])[0];
    const idInp = document.getElementById('lanSyncIdInput');
    const passInp = document.getElementById('lanSyncPassphraseInput');
    if (item) {
      if (idInp) idInp.value = item.sync_id || '';
      if (passInp) passInp.value = item.passphrase || '';
    } else {
      if (idInp) idInp.value = '';
      if (passInp) passInp.value = '';
    }
  } catch (e) {}
}

function openDeviceSyncModal() {
  if (typeof closeNavSettingsMenu === 'function') closeNavSettingsMenu();
  const modal = document.getElementById('deviceSyncModal');
  if (modal) {
    modal.style.display = 'flex';
    const savedPeer = localStorage.getItem('tibyanLanPeerUrl') || '';
    const inp = document.getElementById('lanSyncPeerUrl');
    if (inp && savedPeer) inp.value = savedPeer;
    _populateLanSyncSheikhs();
    onLanSyncSheikhChanged();
    refreshSyncLockoutStatus();
    const autoToggle = document.getElementById('lanAutoSyncToggle');
    if (autoToggle) autoToggle.checked = localStorage.getItem('tibyanAutoLanSyncEnabled') === '1';
    const lastSpan = document.getElementById('lanAutoSyncLastTime');
    const lastTs = localStorage.getItem('tibyanAutoLanSyncLast') || '';
    if (lastSpan) lastSpan.textContent = lastTs ? `آخر مزامنة تلقائية: ${lastTs}` : '';
  }
}

function closeDeviceSyncModal() {
  const modal = document.getElementById('deviceSyncModal');
  if (modal) modal.style.display = 'none';
  if (_syncLockoutTimer) {
    clearInterval(_syncLockoutTimer);
    _syncLockoutTimer = null;
  }
}

function toggleLanSyncPassVisibility() {
  const inp = document.getElementById('lanSyncPassphraseInput');
  const btn = document.getElementById('btnToggleLanSyncPass');
  if (!inp) return;
  const isPass = inp.type === 'password';
  inp.type = isPass ? 'text' : 'password';
  if (btn) btn.textContent = isPass ? '🙈' : '👁️';
}

function _isStrongSyncPassphrase(pass) {
  if (!pass || pass.length < 8) return false;
  return /[A-Z]/.test(pass) && /[a-z]/.test(pass) && /[0-9]/.test(pass) && /[^A-Za-z0-9\s]/.test(pass);
}

function _applySyncLockoutUI(lockout, msg) {
  const banner = document.getElementById('lanSyncLockoutBanner');
  const btn = document.getElementById('btnRunLanSync');
  if (_syncLockoutTimer) {
    clearInterval(_syncLockoutTimer);
    _syncLockoutTimer = null;
  }
  if (!lockout || !lockout.locked || (lockout.remaining_seconds || 0) <= 0) {
    if (banner) banner.style.display = 'none';
    if (btn) btn.disabled = false;
    return;
  }
  if (btn) btn.disabled = true;
  let rem = parseInt(lockout.remaining_seconds, 10) || 0;
  const renderCountdown = () => {
    if (!banner) return;
    if (rem <= 0) {
      banner.style.display = 'none';
      if (btn) btn.disabled = false;
      clearInterval(_syncLockoutTimer);
      _syncLockoutTimer = null;
      return;
    }
    const hrs = Math.floor(rem / 3600);
    const mins = Math.floor((rem % 3600) / 60);
    const secs = rem % 60;
    const clock = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    banner.style.display = 'block';
    banner.textContent = `🔒 ${msg || 'تم إغلاق قسم المزامنة مؤقتاً بسبب تكرار المحاولات الفاشلة.'} — الوقت المتبقي: ${clock}`;
    rem -= 1;
  };
  renderCountdown();
  _syncLockoutTimer = setInterval(renderCountdown, 1000);
}

async function refreshSyncLockoutStatus() {
  try {
    const res = await fetch('/api/sync/lockout-status');
    if (!res.ok) return;
    const data = await res.json();
    _applySyncLockoutUI(data.lockout, data.message);
  } catch (e) {}
}

function _setSyncStatus(msg, isError = false) {
  const box = document.getElementById('deviceSyncStatusBox');
  if (!box) return;
  box.style.display = 'block';
  box.style.background = isError ? 'rgba(220, 38, 38, 0.1)' : 'rgba(16, 185, 129, 0.12)';
  box.style.color = isError ? '#dc2626' : '#059669';
  box.textContent = msg;
}

async function clearSavedSyncCredentials() {
  const sid = parseInt(document.getElementById('lanSyncSheikhSelect')?.value || '0', 10) || 0;
  try {
    const res = await fetch(`/api/sync/saved-credentials?sheikh_id=${sid}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('تعذر المسح');
    const idInp = document.getElementById('lanSyncIdInput');
    const passInp = document.getElementById('lanSyncPassphraseInput');
    if (idInp) idInp.value = '';
    if (passInp) passInp.value = '';
    _setSyncStatus('✕ تم مسح بيانات المزامنة المحفوظة لهذا المقرئ من الجهاز.');
  } catch (e) {
    _setSyncStatus('تعذر مسح البيانات المحفوظة.', true);
  }
}

function onDiscoveredPeerSelected(sel) {
  const url = sel ? sel.value : '';
  if (!url) return;
  const urlInp = document.getElementById('lanSyncPeerUrl');
  if (urlInp) urlInp.value = url;
  const optText = sel.options[sel.selectedIndex]?.textContent || url;
  _setSyncStatus(`تم اختيار الجهاز: ${optText}`);
}

async function saveLanSyncCredentials() {
  const sid = parseInt(document.getElementById('lanSyncSheikhSelect')?.value || '0', 10) || 0;
  const syncId = (document.getElementById('lanSyncIdInput')?.value || '').trim();
  const pass = (document.getElementById('lanSyncPassphraseInput')?.value || '').trim();
  if (syncId.length < 2) {
    _setSyncStatus('يرجى إدخال معرّف المزامنة أولاً (لا يقل عن حرفين).', true);
    return;
  }
  if (!_isStrongSyncPassphrase(pass)) {
    _setSyncStatus('كلمة المرور يجب أن تحتوي على 8 خانات على الأقل: حرف كبير، حرف صغير، رقم، ورمز خاص (مثل SQe397Xk@).', true);
    return;
  }
  localStorage.setItem('tibyanLanSyncId', syncId);
  try {
    const res = await fetch('/api/sync/register-beacon', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sync_id: syncId, passphrase: pass, sheikh_id: sid, save_local: true })
    });
    const raw = await res.text();
    let data = {};
    try { data = JSON.parse(raw); } catch (_) {}
    if (!res.ok) {
      const det = data.detail;
      if (det && det.lockout) _applySyncLockoutUI(det.lockout, det.message);
      _setSyncStatus((det && det.message) || det || raw || 'تعذر حفظ بيانات المزامنة.', true);
      return;
    }
    const infoBox = document.getElementById('lanLocalIpInfo');
    if (infoBox) {
      const ips = (data.local_ips || []).map(ip => `http://${ip}:${data.port || 8000}`).join(' | ');
      infoBox.style.display = 'block';
      infoBox.innerHTML = `✅ تم الحفظ وتفعيل الاستقبال تلقائياً. ${ips ? `عنوان هذا الجهاز: <code dir="ltr">${ips}</code>` : ''}`;
    }
    _setSyncStatus('✅ تم حفظ المعرّف وكلمة المرور مشفرةً على هذا الجهاز وتفعيل الاستقبال.');
  } catch (e) {
    _setSyncStatus('تعذر حفظ بيانات المزامنة على هذا الجهاز.', true);
  }
}

async function discoverLanPeers() {
  const sid = parseInt(document.getElementById('lanSyncSheikhSelect')?.value || '0', 10) || 0;
  const syncId = (document.getElementById('lanSyncIdInput')?.value || '').trim();
  const pass = (document.getElementById('lanSyncPassphraseInput')?.value || '').trim();
  const wrapBox = document.getElementById('lanDiscoveredPeerWrap');
  const selBox = document.getElementById('lanDiscoveredPeerSelect');
  const infoBox = document.getElementById('lanLocalIpInfo');
  _setSyncStatus('🔍 جارٍ البحث عن أجهزة مقرأة التبيان المتصلة على نفس الشبكة المحلية...');
  try {
    // تفعيل استقبال هذا الجهاز تلقائياً في الذاكرة إذا أُدخلت بيانات صالحة
    if (syncId.length >= 2 && _isStrongSyncPassphrase(pass)) {
      fetch('/api/sync/register-beacon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sync_id: syncId, passphrase: pass, sheikh_id: sid, save_local: false })
      }).catch(() => {});
    }
    const q = syncId ? `?sync_id=${encodeURIComponent(syncId)}` : '';
    const res = await fetch(`/api/sync/discover${q}`);
    const data = await res.json();
    if (infoBox && (data.local_ips || []).length) {
      const ips = data.local_ips.map(ip => `http://${ip}:${data.port || 8000}`).join(' | ');
      infoBox.style.display = 'block';
      infoBox.innerHTML = `📡 عنوان هذا الجهاز على الشبكة: <code dir="ltr">${ips}</code>`;
    }
    const peers = data.peers || [];
    if (selBox) {
      if (wrapBox) wrapBox.style.display = 'block';
      selBox.innerHTML = '';
      if (peers.length) {
        const placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = `-- اختر الجهاز المكتشف (${peers.length}) --`;
        selBox.appendChild(placeholder);
        let firstMatchedUrl = '';
        peers.forEach(p => {
          const opt = document.createElement('option');
          opt.value = p.url;
          const badge = p.matched ? '✅ متطابق المعرّف' : (p.has_beacon ? '🔒 معرّف مختلف' : '⏳ غير مفعّل');
          opt.textContent = `${badge} — ${p.device || p.ip} (${p.url})`;
          selBox.appendChild(opt);
          if (p.matched && !firstMatchedUrl) firstMatchedUrl = p.url;
        });
        const chosenUrl = firstMatchedUrl || peers[0].url;
        selBox.value = chosenUrl;
        const urlInp = document.getElementById('lanSyncPeerUrl');
        if (urlInp) urlInp.value = chosenUrl;
        _setSyncStatus(`✅ تم اكتشاف ${peers.length} جهاز على الشبكة المحلية.`);
      } else {
        const emptyOpt = document.createElement('option');
        emptyOpt.value = '';
        emptyOpt.textContent = '-- لم يُعثر على أجهزة أخرى حالياً على الشبكة --';
        selBox.appendChild(emptyOpt);
        _setSyncStatus('لم يُكتشف جهاز آخر على الشبكة؛ تأكد من فتح البرنامج في الجهاز الآخر واتصاله بنفس الواي فاي، أو أدخل عنوانه يدوياً.', true);
      }
    }
  } catch (e) {
    _setSyncStatus('تعذر فحص الشبكة المحلية.', true);
  }
}

async function runLanBidirectionalSync() {
  const sid = parseInt(document.getElementById('lanSyncSheikhSelect')?.value || '0', 10) || 0;
  const inp = document.getElementById('lanSyncPeerUrl');
  const peerUrl = inp ? inp.value.trim() : '';
  const syncId = (document.getElementById('lanSyncIdInput')?.value || '').trim();
  const pass = (document.getElementById('lanSyncPassphraseInput')?.value || '').trim();
  if (syncId.length < 2) {
    _setSyncStatus('يرجى إدخال معرّف المزامنة أولاً.', true);
    return;
  }
  if (!_isStrongSyncPassphrase(pass)) {
    _setSyncStatus('كلمة المرور يجب أن تحتوي على 8 خانات على الأقل: حرف كبير، حرف صغير، رقم، ورمز خاص (مثل SQe397Xk@).', true);
    return;
  }
  if (!peerUrl) {
    _setSyncStatus('يرجى اكتشاف الجهاز الآخر واختياره أو إدخال عنوانه أولاً.', true);
    return;
  }
  localStorage.setItem('tibyanLanPeerUrl', peerUrl);
  localStorage.setItem('tibyanLanSyncId', syncId);
  _setSyncStatus('⏳ جارٍ الاتصال والدمج الذكي المشفّر (AES-256-GCM) للمقرئ المعني...');
  try {
    const res = await fetch('/api/sync/lan-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ peer_url: peerUrl, sheikh_id: sid, sync_id: syncId, passphrase: pass, save_local: false })
    });
    const rawText = await res.text();
    let data = {};
    try { data = JSON.parse(rawText); } catch (_) { data = { detail: rawText }; }
    if (!res.ok) {
      const det = data.detail;
      if (det && det.lockout) _applySyncLockoutUI(det.lockout, det.message);
      const errMsg = (det && det.message) || (typeof det === 'string' ? det : '') || `خطأ من الخادم (${res.status})`;
      _setSyncStatus(`🔒 ${errMsg}`, true);
      return;
    }
    if (data.status === 'success') {
      _applySyncLockoutUI({ locked: false }, '');
      const lm = data.local_merge || {};
      _setSyncStatus(`✅ ${data.message} (أُضيف: ${lm.students_added || 0} طالب، ${lm.sessions_added || 0} جلسة، حُدّث: ${lm.sessions_updated || 0}).`);
      if (typeof showToast === 'function') showToast('تمت المزامنة المشفرة والدمج بنجاح', 'success');
    } else {
      _setSyncStatus(`ℹ️ ${data.message || 'الجهاز الآخر غير متاح حالياً'}`, true);
    }
  } catch (e) {
    _setSyncStatus(`تعذر الاتصال بالخادم المحلي: ${e && e.message ? e.message : 'تحقق من الشبكة'}`, true);
  }
}

async function downloadSyncBundleFile() {
  try {
    const res = await fetch('/api/sync/export');
    if (!res.ok) throw new Error('تعذر التصدير');
    const data = await res.json();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `tibyan_sync_bundle_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    _setSyncStatus('✅ تم تنزيل حزمة المزامنة الذكية بنجاح.');
  } catch (e) {
    _setSyncStatus('تعذر تصدير حزمة المزامنة', true);
  }
}

async function importAndMergeSyncBundle(inputEl) {
  const file = inputEl && inputEl.files && inputEl.files[0];
  if (!file) return;
  try {
    _setSyncStatus('⏳ جارٍ قراءة ودمج الحزمة بأمان...');
    const text = await file.text();
    const bundle = JSON.parse(text);
    const res = await fetch('/api/sync/merge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bundle)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'فشل الدمج');
    _setSyncStatus(`✅ تم الدمج بنجاح! أُضيف: ${data.students_added || 0} طالب، ${data.sessions_added || 0} جلسة جديدة، ${data.sessions_updated || 0} تحديث.`);
    if (typeof showToast === 'function') showToast('تم دمج البيانات بنجاح دون فقدان أي سجل', 'success');
  } catch (e) {
    _setSyncStatus(`خطأ أثناء الدمج: ${e.message}`, true);
  } finally {
    inputEl.value = '';
  }
}

window.openDeviceSyncModal = openDeviceSyncModal;
window.closeDeviceSyncModal = closeDeviceSyncModal;
window.onLanSyncSheikhChanged = onLanSyncSheikhChanged;
window.onDiscoveredPeerSelected = onDiscoveredPeerSelected;
window.onToggleAutoLanSync = onToggleAutoLanSync;
window.saveLanSyncCredentials = saveLanSyncCredentials;
window.clearSavedSyncCredentials = clearSavedSyncCredentials;
window.toggleLanSyncPassVisibility = toggleLanSyncPassVisibility;
window.discoverLanPeers = discoverLanPeers;
window.runLanBidirectionalSync = runLanBidirectionalSync;
window.downloadSyncBundleFile = downloadSyncBundleFile;
window.importAndMergeSyncBundle = importAndMergeSyncBundle;
let _autoLanSyncInFlight = false;
let _autoLanSyncIntervalId = null;

function onToggleAutoLanSync(el) {
  const enabled = Boolean(el && el.checked);
  localStorage.setItem('tibyanAutoLanSyncEnabled', enabled ? '1' : '0');
  if (enabled) {
    _setSyncStatus('✅ تم تفعيل المزامنة التلقائية في الخلفية (كل 5 دقائق عند وجود جهاز متطابق المعرّف).');
    setTimeout(runSilentAutoLanSync, 1500);
  } else {
    _setSyncStatus('⏸️ تم إيقاف المزامنة التلقائية في الخلفية.');
  }
}

async function runSilentAutoLanSync() {
  if (_autoLanSyncInFlight) return;
  if (localStorage.getItem('tibyanAutoLanSyncEnabled') !== '1') return;
  _autoLanSyncInFlight = true;
  try {
    const lockRes = await fetch('/api/sync/lockout-status');
    if (!lockRes.ok) return;
    const lockData = await lockRes.json();
    if (lockData.lockout && lockData.lockout.locked) return;
    const savedSid = parseInt(localStorage.getItem('tibyanLanSyncSheikhId') || '0', 10) || 0;
    const credRes = await fetch(`/api/sync/saved-credentials?sheikh_id=${savedSid}`);
    if (!credRes.ok) return;
    const credData = await credRes.json();
    const cred = (credData.items || [])[0];
    if (!cred || !cred.sync_id || !cred.passphrase) return;
    const discRes = await fetch(`/api/sync/discover?sync_id=${encodeURIComponent(cred.sync_id)}`);
    if (!discRes.ok) return;
    const discData = await discRes.json();
    const matchedPeer = (discData.peers || []).find(p => p.matched);
    if (!matchedPeer || !matchedPeer.url) return;
    const syncRes = await fetch('/api/sync/lan-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        peer_url: matchedPeer.url,
        sheikh_id: cred.sheikh_id || 0,
        sync_id: cred.sync_id,
        passphrase: cred.passphrase,
        save_local: false
      })
    });
    if (!syncRes.ok) return;
    const syncData = await syncRes.json();
    if (syncData.status === 'success') {
      const nowTxt = new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
      localStorage.setItem('tibyanAutoLanSyncLast', nowTxt);
      const lastSpan = document.getElementById('lanAutoSyncLastTime');
      if (lastSpan) lastSpan.textContent = `آخر مزامنة تلقائية: ${nowTxt}`;
      const lm = syncData.local_merge || {};
      if ((lm.sessions_added || 0) + (lm.sessions_updated || 0) + (lm.students_added || 0) > 0) {
        if (typeof showToast === 'function') showToast('تمت المزامنة التلقائية بالخلفية بنجاح', 'success');
      }
    }
  } catch (e) {
    // تخطٍ صامت آمن عند عدم توفر الشبكة
  } finally {
    _autoLanSyncInFlight = false;
  }
}
(function initAutoLanSyncScheduler() {
  if (typeof window === 'undefined') return;
  if (_autoLanSyncIntervalId) return;
  setTimeout(runSilentAutoLanSync, 12000);
  _autoLanSyncIntervalId = setInterval(runSilentAutoLanSync, 5 * 60 * 1000);
})();

/* --- وظائف الخروج الآمن وتحرير ملفات ويندوز بالكامل 100% --- */

function confirmSystemShutdown() {
  executeSystemShutdown();
}

function closeShutdownModal() {
  const modal = document.getElementById('shutdownConfirmModal');
  if (modal) modal.style.display = 'none';
}

async function executeSystemShutdown() {
  window.isSystemShuttingDown = true;
  window.onbeforeunload = null;
  closeShutdownModal();
  try {
    await fetch('/api/system/shutdown', { method: 'POST' });
  } catch (err) {
    console.warn('Shutdown request sent (server shutting down):', err);
  }
  closeShutdownWindow();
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
window.toggleTajweedPicker = toggleTajweedPicker;

function initTajweedPickerCollapse() {
  const container = document.getElementById('tajweedPickerCollapsible');
  if (!container) return;
  const saved = localStorage.getItem('tajweed_picker_collapsed');
  // افتراضياً تكون مطوية (مخفية) كما طلب المستخدم تماماً إلا إذا فتحها يدوياً
  const shouldOpen = (saved === 'false');
  toggleTajweedPicker(shouldOpen);
}
window.initTajweedPickerCollapse = initTajweedPickerCollapse;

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

// ========================================================
// دالة طي وفرد عارض الآيات القرآنية المباشر
// ========================================================
function toggleLiveAyahViewer(forceOpen = null) {
  const viewer = document.getElementById('liveAyahViewer');
  const header = document.getElementById('liveAyahHeaderToggle');
  if (!viewer) return;
  const willBeOpen = forceOpen !== null ? forceOpen : viewer.classList.contains('is-collapsed');
  if (willBeOpen) {
    viewer.classList.remove('is-collapsed');
    viewer.classList.add('is-open');
    if (header) header.title = 'اضغط لطي عارض الآيات';
    localStorage.setItem('live_ayah_viewer_collapsed', 'false');
  } else {
    viewer.classList.add('is-collapsed');
    viewer.classList.remove('is-open');
    if (header) header.title = 'اضغط لعرض الآية وخياراتها';
    localStorage.setItem('live_ayah_viewer_collapsed', 'true');
  }
}
window.toggleLiveAyahViewer = toggleLiveAyahViewer;

function initLiveAyahViewerCollapse() {
  const viewer = document.getElementById('liveAyahViewer');
  if (!viewer) return;
  const saved = localStorage.getItem('live_ayah_viewer_collapsed');
  // افتراضياً يكون مطوياً (مخفياً) ما لم يفتحه المستخدم يدوياً
  const shouldOpen = (saved === 'false');
  toggleLiveAyahViewer(shouldOpen);
}
window.initLiveAyahViewerCollapse = initLiveAyahViewerCollapse;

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

function openMizanKhatmahModal(isTourPreview = false) {
  const modal = document.getElementById('mizanKhatmahModal');
  if (!modal) return;

  // صمام أمان: التحقق من اختيار المقرئ والطالب ثم استكمال نطاق التلاوة (بما فيه «إلى آية») قبل فتح الميزان
  if (isTourPreview !== true) {
    if (typeof window.requireActiveSessionStudent === 'function') {
      if (!window.requireActiveSessionStudent('فتح ميزان الإتقان والاستحقاق')) return;
    }
    const attRadio = document.querySelector('input[name="attendanceStatus"]:checked');
    const isPresentNow = !attRadio || attRadio.value === 'present';
    if (isPresentNow && typeof window.validateRecitationRangeAndFields === 'function') {
      const rangeOk = window.validateRecitationRangeAndFields({
        surahEl: document.getElementById('sessSurah'),
        fromVerseEl: document.getElementById('sessFromVerse'),
        toSurahEl: document.getElementById('sessToSurah'),
        toVerseEl: document.getElementById('sessToVerse'),
      });
      if (!rangeOk) return;
    }
  }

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
  if (typeof window.requireActiveSessionStudent === 'function') {
    const actionTxt = decisionType === 'ijazah' ? 'توثيق الإجازة' : 'توثيق الختمة';
    if (!window.requireActiveSessionStudent(actionTxt)) {
      closeMizanKhatmahModal();
      return;
    }
  }
  const sessStudentSelect = document.getElementById('sessStudentSelect');
  const studentId = sessStudentSelect && sessStudentSelect.value ? parseInt(sessStudentSelect.value) : null;
  if (studentId) {
    // طبقة حماية ثانية: التأكد من اكتمال «إلى آية» ونطاق التلاوة قبل متابعة قرار الختم
    const curAttRadioGuard = document.querySelector('input[name="attendanceStatus"]:checked');
    const curAttValGuard = curAttRadioGuard ? curAttRadioGuard.value : 'present';
    if (curAttValGuard === 'present' && typeof window.validateRecitationRangeAndFields === 'function') {
      const rangeOk = window.validateRecitationRangeAndFields({
        surahEl: document.getElementById('sessSurah'),
        fromVerseEl: document.getElementById('sessFromVerse'),
        toSurahEl: document.getElementById('sessToSurah'),
        toVerseEl: document.getElementById('sessToVerse'),
      });
      if (!rangeOk) {
        closeMizanKhatmahModal();
        return;
      }
    }
    appState.pendingKhatmahStart = {
      studentId: studentId,
      surah: startSurah,
      fromVerse: startFromVerse,
      toVerse: startToVerse
    };

    // التقاط جلسة القراءة الحالية المرتبطة بإتمام الختمة قبل تغيير حقول الاستمارة للختمة الجديدة
    const curAttRadio = document.querySelector('input[name="attendanceStatus"]:checked');
    const curAttVal = curAttRadio ? curAttRadio.value : 'present';
    const curSurah = (document.getElementById('sessSurah')?.value || '').trim();
    const curToSurah = (document.getElementById('sessToSurah')?.value || '').trim() || curSurah;
    const curFromVerse = parseInt(document.getElementById('sessFromVerse')?.value) || 0;
    const curToVerse = parseInt(document.getElementById('sessToVerse')?.value) || 0;
    if (curAttVal === 'present' && curSurah && curToSurah && curFromVerse > 0 && curToVerse > 0) {
      const curDate = document.getElementById('sessDate')?.value || new Date().toISOString().split('T')[0];
      const curSheikh = (document.getElementById('headerSheikhSelect')?.value || document.getElementById('sessSheikhSelect')?.value);
      const curTiming = (typeof finalizeSessionTimer === 'function') ? finalizeSessionTimer() : null;
      appState.pendingMizanSessionToSave = {
        studentId: studentId,
        payload: {
          student_id: studentId,
          start_time: curTiming ? curTiming.start_time : null,
          end_time: curTiming ? curTiming.end_time : null,
          duration_minutes: curTiming ? curTiming.duration_minutes : null,
          duration_display: curTiming ? curTiming.duration_display : null,
          session_date: curDate,
          attendance_status: 'present',
          absence_reason: null,
          surah: curSurah,
          to_surah: curToSurah,
          from_verse: curFromVerse,
          to_verse: curToVerse,
          page_number: document.getElementById('sessPageNumber')?.value ? parseInt(document.getElementById('sessPageNumber').value) : null,
          juz_number: document.getElementById('sessJuzNumber')?.value ? parseInt(document.getElementById('sessJuzNumber').value) : null,
          hizb_number: document.getElementById('sessHizbNumber')?.value ? parseInt(document.getElementById('sessHizbNumber').value) : null,
          rub_number: document.getElementById('sessRubNumber')?.value ? parseInt(document.getElementById('sessRubNumber').value) : null,
          rub_in_hizb: document.getElementById('sessRubNumber')?.value ? parseInt(document.getElementById('sessRubNumber').value) : null,
          rub_overall: document.getElementById('sessRubOverallNumber')?.value ? parseInt(document.getElementById('sessRubOverallNumber').value) : null,
          ayah_text: appState.currentAyahData ? appState.currentAyahData.ayah_text : null,
          tajweed_errors_text: document.getElementById('tajweedErrorsArea')?.value || null,
          grade: document.getElementById('sessGrade')?.value || null,
          sheikh_id: curSheikh ? parseInt(curSheikh) : null,
          appointment_id: appState.activeAppointmentId || null,
          track_id: window.currentSessionCircleId || null,
          lesson_type: document.getElementById('sessLessonTypeSelect')?.value || null,
          reading_mode: document.querySelector('input[name="sessionReadingMode"]:checked')?.value || 'القراءة غيباً من الحفظ',
          qari: document.getElementById('sessQariSelect')?.value || null,
          rawi: document.getElementById('sessRawiSelect')?.value || null,
          tareeq: document.getElementById('sessTareeqSelect')?.value || null,
          passage_status: document.querySelector('input[name="sessionPassageStatus"]:checked')?.value || null,
          revisit_notes: document.getElementById('sessRevisitNotes')?.value?.trim() || null
        }
      };
    } else {
      appState.pendingMizanSessionToSave = null;
    }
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
  if (typeof window.requireActiveSessionStudent === 'function' && !window.requireActiveSessionStudent('توثيق الإجازة')) {
    return;
  }
  const sessStudentSelect = document.getElementById('sessStudentSelect');
  const studentId = sessStudentSelect && sessStudentSelect.value ? parseInt(sessStudentSelect.value) : null;
  if (!studentId) return;
  if (typeof openKhatmIjazahModal === 'function') {
    openKhatmIjazahModal(null, studentId);
  }
}

window.handleMainKhatmIjazahClick = handleMainKhatmIjazahClick;

function handleMainKhatmNoIjazahClick() {
  if (typeof window.requireActiveSessionStudent === 'function' && !window.requireActiveSessionStudent('توثيق الختمة')) {
    return;
  }
  const sessStudentSelect = document.getElementById('sessStudentSelect');
  const studentId = sessStudentSelect && sessStudentSelect.value ? parseInt(sessStudentSelect.value) : null;
  if (!studentId) return;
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
          ✕ حذف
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
  const newText = await tibyanPrompt('تعديل نص التقدير:', grade.grade_text, { title: 'تعديل التقدير', tone: 'edit', confirmText: 'حفظ التعديل' });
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
  if (!(await tibyanConfirm(`هل أنت متأكد من حذف التقدير: "${grade.grade_text}"؟`, { title: 'حذف تقدير', tone: 'danger', confirmText: 'حذف' }))) {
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
  if (!(await tibyanConfirm('هل أنت متأكد من استعادة خيارات التقدير الافتراضية؟ سيتم إعادة تعيين القائمة إلى الجمل النموذجية الخمس.', { title: 'استعادة التقديرات الافتراضية', tone: 'warning', confirmText: 'استعادة' }))) {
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
        tibyanAlert('تم نسخ البريد الإلكتروني: ' + email, { title: 'تم النسخ', tone: 'info' });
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
      tibyanAlert('تم نسخ البريد الإلكتروني: ' + text, { title: 'تم النسخ', tone: 'info' });
    }
  } catch (err) {
    tibyanPrompt('عنوان البريد الإلكتروني (انسخه من هنا):', text, { title: 'البريد الإلكتروني', tone: 'info', readOnly: true, confirmText: 'إغلاق' });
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

let _navSettingsOpenedScrollY = 0;

function positionNavSettingsMenu() {
  const menu = document.getElementById('navSettingsMenu');
  const btn = document.getElementById('btnNavSettings');
  if (!menu || !btn) return;
  if (menu.classList.contains('hidden') || menu.style.display === 'none') return;

  // نقل القائمة إلى body لمرة واحدة لفصلها تماماً عن stacking context وoverflow شريط التبويبات
  if (menu.parentElement !== document.body) {
    document.body.appendChild(menu);
  }

  const vv = window.visualViewport;
  const vpW = vv ? vv.width : window.innerWidth;
  const vpH = vv ? vv.height : window.innerHeight;
  const vpTop = vv ? vv.offsetTop : 0;
  const vpLeft = vv ? vv.offsetLeft : 0;
  const btnRect = btn.getBoundingClientRect();

  const margin = 10;
  const menuW = Math.min(355, Math.max(260, vpW - margin * 2));
  menu.style.position = 'fixed';
  menu.style.width = menuW + 'px';
  menu.style.minWidth = '0px';
  menu.style.maxWidth = (vpW - margin * 2) + 'px';

  // حساب المحاذاة الأفقية الآمنة داخل حدود الشاشة تماماً (RTL و LTR)
  const isRtl = document.documentElement.dir !== 'ltr';
  let leftPx = isRtl ? btnRect.left : (btnRect.right - menuW);
  if (leftPx < vpLeft + margin) leftPx = vpLeft + margin;
  if (leftPx + menuW > vpLeft + vpW - margin) leftPx = Math.max(vpLeft + margin, vpLeft + vpW - menuW - margin);
  menu.style.left = Math.round(leftPx) + 'px';
  menu.style.right = 'auto';

  // حساب الارتفاع المتاح فعلياً أسفل وأعلى زر الإعدادات لمنع قصّ أسفل القائمة في الهواتف
  const spaceBelow = Math.floor((vpTop + vpH) - btnRect.bottom - margin - 6);
  const spaceAbove = Math.floor(btnRect.top - vpTop - margin - 6);

  if (spaceBelow >= 210 || spaceBelow >= spaceAbove) {
    const topPx = Math.max(vpTop + margin, Math.round(btnRect.bottom + 6));
    const maxH = Math.max(150, Math.min(600, Math.floor((vpTop + vpH) - topPx - margin)));
    menu.style.top = topPx + 'px';
    menu.style.bottom = 'auto';
    menu.style.maxHeight = maxH + 'px';
  } else if (spaceAbove >= 210) {
    const bottomPx = Math.max(margin, Math.round(window.innerHeight - btnRect.top + 6));
    const maxH = Math.max(150, Math.min(600, spaceAbove));
    menu.style.top = 'auto';
    menu.style.bottom = bottomPx + 'px';
    menu.style.maxHeight = maxH + 'px';
  } else {
    menu.style.top = Math.round(vpTop + margin) + 'px';
    menu.style.bottom = 'auto';
    menu.style.maxHeight = Math.max(150, Math.floor(vpH - margin * 2)) + 'px';
  }
}

window.toggleNavSettingsMenu = function(event) {
  if (event) event.stopPropagation();
  const menu = document.getElementById('navSettingsMenu');
  const btn = document.getElementById('btnNavSettings');
  if (!menu) return;
  const isHidden = menu.classList.contains('hidden') || menu.style.display === 'none';
  if (isHidden) {
    if (menu.parentElement !== document.body) {
      document.body.appendChild(menu);
    }
    menu.classList.remove('hidden');
    menu.style.display = 'block';
    menu.scrollTop = 0;
    _navSettingsOpenedScrollY = window.scrollY || window.pageYOffset || 0;
    if (btn) btn.classList.add('open');
    positionNavSettingsMenu();
  } else {
    window.closeNavSettingsMenu();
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
  const menu = document.getElementById('navSettingsMenu');
  if (!menu || menu.classList.contains('hidden') || menu.style.display === 'none') return;
  const inWrap = wrap && wrap.contains(e.target);
  const inMenu = menu.contains(e.target);
  if (!inWrap && !inMenu) {
    window.closeNavSettingsMenu();
  }
});

window.addEventListener('resize', positionNavSettingsMenu);
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', positionNavSettingsMenu);
}
window.addEventListener('scroll', function() {
  const menu = document.getElementById('navSettingsMenu');
  if (!menu || menu.classList.contains('hidden') || menu.style.display === 'none') return;
  const curY = window.scrollY || window.pageYOffset || 0;
  if (Math.abs(curY - _navSettingsOpenedScrollY) > 14) {
    window.closeNavSettingsMenu();
  } else {
    positionNavSettingsMenu();
  }
}, { passive: true });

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

    // فحص اختياري لتحديث موسوعة التفسير وعلوم الآية عند الفحص اليدوي فقط
    if (isManual && data.status !== 'offline') {
      try {
        const pkRes = await fetch('/api/albahes/pack/check-update');
        if (pkRes.ok) {
          const pk = await pkRes.json();
          if (pk.installed && pk.update_available && typeof window.tibyanConfirm === 'function') {
            const ok = await window.tibyanConfirm(
              `يتوفر إصدار أحدث لموسوعة التفسير وعلوم الآية (v${pk.remote_version} — الحجم المضغوط: ${pk.remote_size_mb} MB). ستبقى نسختك الحالية تعمل حتى يكتمل التحميل والتحقق بأمان. هل تود تحديثها الآن؟`,
              { title: 'تحديث موسوعة التفسير وعلوم الآية', confirmText: 'تحديث الموسوعة الآن', tone: 'primary' }
            );
            if (ok) {
              if (typeof window.openLiveAlbahesModal === 'function') {
                const modal = document.getElementById('albahesExplorerModal');
                if (modal) modal.style.display = 'flex';
              }
              if (typeof window.startAlbahesPackDownload === 'function') {
                await window.startAlbahesPackDownload();
              }
            }
          }
        }
      } catch (_) {}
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
  const ok = await tibyanConfirm(`تأكيد نهائي لاستعادة قاعدة البيانات:\n\nسيتم استرجاع سجلات المقرأة إلى تاريخ: (${selectedRestoreBackup.datetimeStr}).\nأي جلسات أو بيانات سُجلت بعد هذا التاريخ لن تظهر في النسخة المستعادة.\n\n(ملاحظة أمان: سيقوم النظام بحفظ نسخة احتياطية من حالتك الحالية فوراً قبل الاسترجاع).\n\nهل تريد المتابعة وتأكيد الاسترجاع الآن؟`, { title: 'استرجاع قاعدة البيانات', tone: 'warning', confirmText: 'تأكيد الاسترجاع' });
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
    await tibyanAlert(`تعذر استرجاع قاعدة البيانات: ${err.message}`, { title: 'تعذر الاسترجاع', tone: 'danger' });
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
// منظومة قفل تمرير الخلفية وعزل عجلة الماوس واللمس لجميع النوافذ (Windows + Tablet + Phone)
// Universal Scroll Lock & Chaining Guard (EGM Hardened)
// ==========================================================================
function initUniversalScrollIsolation() {
  if (window._universalScrollIsolationInitialized) return;
  window._universalScrollIsolationInitialized = true;

  const MODAL_SELECTOR = [
    '.modal-overlay',
    '.modal',
    '.mushaf-modal-overlay',
    '.tibyan-select-modal-overlay',
    '.session-validation-modal',
    '.albahes-modal',
    '.swal2-container',
    '#tibyanUnifiedDialogOverlay'
  ].join(', ');

  const trackedModals = new Set();
  let isLocked = false;
  let savedPaddingInlineEnd = '';
  let syncRafId = 0;

  function normalizeTargetElement(t) {
    if (!t) return null;
    return t.nodeType === 1 ? t : (t.parentElement || null);
  }

  function isElementVisibleModal(el) {
    if (!el || !el.isConnected) return false;
    if (el.id === 'navSettingsMenu' || el.classList.contains('tibyan-tour-popover')) return false;
    if (el.hidden || el.classList.contains('hidden')) return false;
    const st = window.getComputedStyle(el);
    if (!st || st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') return false;
    return true;
  }

  function getVisibleModals() {
    const visible = [];
    trackedModals.forEach((el) => {
      if (!el.isConnected) {
        trackedModals.delete(el);
        return;
      }
      if (isElementVisibleModal(el)) {
        visible.push(el);
        el.classList.add('tibyan-modal-visible');
      } else {
        el.classList.remove('tibyan-modal-visible');
      }
    });
    return visible;
  }

  function syncModalScrollLockNow() {
    syncRafId = 0;
    const visibleModals = getVisibleModals();
    const shouldLock = visibleModals.length > 0;

    if (shouldLock && !isLocked) {
      const scrollbarW = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
      savedPaddingInlineEnd = document.body.style.paddingInlineEnd || '';
      if (scrollbarW > 0) {
        const curPad = parseFloat(window.getComputedStyle(document.body).paddingInlineEnd) || 0;
        document.body.style.paddingInlineEnd = (curPad + scrollbarW) + 'px';
      }
      document.documentElement.classList.add('tibyan-modal-scroll-lock');
      document.body.classList.add('tibyan-modal-scroll-lock');
      isLocked = true;
    } else if (!shouldLock && isLocked) {
      document.documentElement.classList.remove('tibyan-modal-scroll-lock');
      document.body.classList.remove('tibyan-modal-scroll-lock');
      document.body.style.paddingInlineEnd = savedPaddingInlineEnd;
      isLocked = false;
    }
  }

  function scheduleSync() {
    if (syncRafId) return;
    syncRafId = window.requestAnimationFrame(syncModalScrollLockNow);
  }

  const attrObserver = new MutationObserver(scheduleSync);

  function registerModalElement(el) {
    if (!el || el.nodeType !== 1 || trackedModals.has(el)) return;
    if (!el.matches || !el.matches(MODAL_SELECTOR)) return;
    trackedModals.add(el);
    attrObserver.observe(el, {
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'aria-hidden']
    });
  }

  function scanAndRegisterModals() {
    document.querySelectorAll(MODAL_SELECTOR).forEach(registerModalElement);
    scheduleSync();
  }

  // مراقبة إضافة/حذف النوافذ الديناميكية على document.body فقط (بدون subtree لمنع إرهاق المعالج)
  const bodyChildObserver = new MutationObserver((mutations) => {
    let changed = false;
    for (let i = 0; i < mutations.length; i++) {
      const m = mutations[i];
      if (m.addedNodes && m.addedNodes.length) {
        m.addedNodes.forEach((node) => {
          if (node.nodeType === 1) {
            if (node.matches && node.matches(MODAL_SELECTOR)) {
              registerModalElement(node);
              changed = true;
            } else if (node.querySelectorAll) {
              node.querySelectorAll(MODAL_SELECTOR).forEach((sub) => {
                registerModalElement(sub);
                changed = true;
              });
            }
          }
        });
      }
      if (m.removedNodes && m.removedNodes.length) {
        changed = true;
      }
    }
    if (changed) scheduleSync();
  });

  if (document.body) {
    bodyChildObserver.observe(document.body, { childList: true });
    scanAndRegisterModals();
  }

  window.tibyanSyncModalScrollLock = scheduleSync;

  function findScrollableAncestor(startEl, boundaryEl, axis) {
    let node = startEl;
    while (node && node !== document.body && node !== document.documentElement) {
      const st = window.getComputedStyle(node);
      if (axis === 'y') {
        const oy = st.overflowY;
        const canY = (oy === 'auto' || oy === 'scroll' || oy === 'overlay' || node.tagName === 'TEXTAREA') && (node.scrollHeight > node.clientHeight + 1);
        if (canY) return node;
      } else {
        const ox = st.overflowX;
        const canX = (ox === 'auto' || ox === 'scroll' || ox === 'overlay') && (node.scrollWidth > node.clientWidth + 1);
        if (canX) return node;
      }
      if (node === boundaryEl) break;
      node = node.parentElement;
    }
    return null;
  }

  function isNavSettingsMenuOpen() {
    const m = document.getElementById('navSettingsMenu');
    return !!(m && !m.classList.contains('hidden') && m.style.display !== 'none');
  }

  // 1. عزل عجلة الماوس (Windows + Laptop + Desktop)
  window.addEventListener('wheel', function(e) {
    const targetEl = normalizeTargetElement(e.target);
    if (!targetEl) return;

    // أ) عزل التمرير داخل قائمة الإعدادات المنسدلة دون قفل الصفحة
    if (isNavSettingsMenuOpen()) {
      const navMenu = document.getElementById('navSettingsMenu');
      if (navMenu && navMenu.contains(targetEl)) {
        const scY = findScrollableAncestor(targetEl, navMenu, 'y');
        if (!scY) {
          e.preventDefault();
          return;
        }
        const atTop = scY.scrollTop <= 0;
        const atBottom = Math.ceil(scY.scrollTop + scY.clientHeight) >= (scY.scrollHeight - 1.5);
        if ((e.deltaY < 0 && atTop) || (e.deltaY > 0 && atBottom)) {
          e.preventDefault();
        }
        return;
      }
    }

    // ب) عزل كامل للخلفية عند فتح أي نافذة منبثقة
    const visibleModals = getVisibleModals();
    if (!visibleModals.length) return;

    const activeModal = targetEl.closest(MODAL_SELECTOR);
    if (!activeModal || !isElementVisibleModal(activeModal)) {
      e.preventDefault();
      return;
    }

    const useHorizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 0;
    if (useHorizontal) {
      const scX = findScrollableAncestor(targetEl, activeModal, 'x');
      if (!scX) {
        e.preventDefault();
      }
      return;
    }

    if (e.deltaY !== 0) {
      const scY = findScrollableAncestor(targetEl, activeModal, 'y');
      if (!scY) {
        // المؤشر فوق الخلفية المظللة أو رأس/تذييل النافذة -> منع تحرك الخلفية نهائياً
        e.preventDefault();
        return;
      }
      const atTop = scY.scrollTop <= 0;
      const atBottom = Math.ceil(scY.scrollTop + scY.clientHeight) >= (scY.scrollHeight - 1.5);
      if ((e.deltaY < 0 && atTop) || (e.deltaY > 0 && atBottom)) {
        e.preventDefault();
      }
    }
  }, { passive: false });

  // 2. عزل اللمس (Android Phone + Tablet + iPad + iPhone) مع حماية Pinch-Zoom وسحب المصحف
  let touchStartX = 0;
  let touchStartY = 0;

  window.addEventListener('touchstart', function(e) {
    if (!e.touches || e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  window.addEventListener('touchmove', function(e) {
    // حماية الزوم اللمسي بأصبعين (Pinch-Zoom) بالكامل
    if (!e.touches || e.touches.length > 1) return;

    const targetEl = normalizeTargetElement(e.target);
    if (!targetEl) return;

    const curX = e.touches[0].clientX;
    const curY = e.touches[0].clientY;
    const dx = curX - touchStartX;
    const dy = curY - touchStartY;
    const isHorizontal = Math.abs(dx) > Math.abs(dy);

    // أ) عزل اللمس داخل قائمة الإعدادات المنسدلة عند الحواف فقط
    if (isNavSettingsMenuOpen()) {
      const navMenu = document.getElementById('navSettingsMenu');
      if (navMenu && navMenu.contains(targetEl)) {
        const scY = findScrollableAncestor(targetEl, navMenu, 'y');
        if (!scY) {
          e.preventDefault();
          return;
        }
        const atTop = scY.scrollTop <= 0;
        const atBottom = Math.ceil(scY.scrollTop + scY.clientHeight) >= (scY.scrollHeight - 1.5);
        if ((dy > 0 && atTop) || (dy < 0 && atBottom)) {
          e.preventDefault();
        }
        return;
      }
    }

    // ب) عزل كامل للشاشة الخلفية أثناء فتح أي نافذة منبثقة
    const visibleModals = getVisibleModals();
    if (!visibleModals.length) return;

    const activeModal = targetEl.closest(MODAL_SELECTOR);
    if (!activeModal || !isElementVisibleModal(activeModal)) {
      e.preventDefault();
      return;
    }

    // حماية إيماءة تقليب صفحات المصحف الشريف بالسحب الأفقي
    if (isHorizontal) {
      if (activeModal.id === 'mushafFullViewerModal') {
        return;
      }
      const scX = findScrollableAncestor(targetEl, activeModal, 'x');
      if (!scX) {
        e.preventDefault();
      }
      return;
    }

    const scY = findScrollableAncestor(targetEl, activeModal, 'y');
    if (!scY) {
      e.preventDefault();
      return;
    }
    const atTop = scY.scrollTop <= 0;
    const atBottom = Math.ceil(scY.scrollTop + scY.clientHeight) >= (scY.scrollHeight - 1.5);
    if ((dy > 0 && atTop) || (dy < 0 && atBottom)) {
      e.preventDefault();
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
 * منظومة الثيمات الستة المريحة للعين (3 نهارية + 3 ليلية)
 * تعتمد السمة المزدوجة data-theme="light|dark" + data-palette="..."
 */
const TIBYAN_APP_PALETTES = {
  emerald:      { mode: 'light', label: 'الزمردي',  metaColor: '#064e3b', dot: 'linear-gradient(135deg, #f4f7f6 50%, #047857 50%)' },
  sepia:        { mode: 'light', label: 'الورقي',   metaColor: '#593517', dot: 'linear-gradient(135deg, #f5efe2 50%, #8b5a2b 50%)' },
  sage:         { mode: 'light', label: 'المريمي',  metaColor: '#243b2d', dot: 'linear-gradient(135deg, #eef2ec 50%, #3f624d 50%)' },
  navy:         { mode: 'dark',  label: 'الكحلي',   metaColor: '#0b1324', dot: 'linear-gradient(135deg, #0f172a 50%, #10b981 50%)' },
  charcoal:     { mode: 'dark',  label: 'الفحمي',   metaColor: '#1b1e21', dot: 'linear-gradient(135deg, #16181a 50%, #4fa883 50%)' },
  'warm-night': { mode: 'dark',  label: 'الدافئ',   metaColor: '#211a14', dot: 'linear-gradient(135deg, #1a1612 50%, #c68b45 50%)' },
};

function setAppThemePalette(paletteId, animate = true) {
  const pal = TIBYAN_APP_PALETTES[paletteId] ? paletteId : 'emerald';
  const cfg = TIBYAN_APP_PALETTES[pal];
  const html = document.documentElement;
  if (animate) html.classList.add('theme-transitioning');
  html.setAttribute('data-palette', pal);
  html.setAttribute('data-theme', cfg.mode);
  localStorage.setItem('tibyan-palette', pal);
  localStorage.setItem('tibyan-theme', cfg.mode);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', cfg.metaColor);
  const dot = document.getElementById('appThemeTriggerDot');
  if (dot) dot.style.background = cfg.dot;
  const lbl = document.getElementById('appThemeTriggerLabel');
  if (lbl) lbl.textContent = cfg.label;
  const triggerBtn = document.getElementById('themeToggleBtn');
  if (triggerBtn) triggerBtn.title = `المظهر الحالي: ${cfg.label} — انقر للتبديل للمظهر التالي`;
  document.querySelectorAll('#appThemePopover [data-palette-opt]').forEach((btn) => {
    const isAct = btn.getAttribute('data-palette-opt') === pal;
    btn.classList.toggle('active', isAct);
    btn.setAttribute('aria-checked', isAct ? 'true' : 'false');
  });
  document.querySelectorAll('#appThemeDotsGroup [data-palette-dot]').forEach((btn) => {
    const isAct = btn.getAttribute('data-palette-dot') === pal;
    btn.classList.toggle('active', isAct);
    btn.setAttribute('aria-checked', isAct ? 'true' : 'false');
  });
  closeAppThemePopover();
  if (animate) {
    setTimeout(() => html.classList.remove('theme-transitioning'), 280);
  }
}

function toggleAppThemePopover(ev) {
  if (ev) ev.stopPropagation();
  const pop = document.getElementById('appThemePopover');
  const btn = document.getElementById('themeToggleBtn');
  if (!pop) return;
  const willOpen = pop.classList.contains('hidden');
  pop.classList.toggle('hidden', !willOpen);
  if (btn) btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
}

function closeAppThemePopover() {
  const pop = document.getElementById('appThemePopover');
  const btn = document.getElementById('themeToggleBtn');
  if (pop) pop.classList.add('hidden');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function cycleAppThemePalette() {
  const order = ['emerald', 'sepia', 'sage', 'navy', 'charcoal', 'warm-night'];
  const cur = document.documentElement.getAttribute('data-palette') || 'emerald';
  const next = order[(order.indexOf(cur) + 1) % order.length];
  setAppThemePalette(next, true);
}

function toggleDarkMode() {
  cycleAppThemePalette();
}

window.setAppThemePalette = setAppThemePalette;
window.cycleAppThemePalette = cycleAppThemePalette;
window.toggleAppThemePopover = toggleAppThemePopover;
window.closeAppThemePopover = closeAppThemePopover;
window.toggleDarkMode = toggleDarkMode;
document.addEventListener('click', (ev) => {
  const wrap = document.getElementById('appThemePickerWrap');
  if (wrap && !wrap.contains(ev.target)) closeAppThemePopover();
});
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') closeAppThemePopover();
});
(function initTheme() {
  let savedPal = localStorage.getItem('tibyan-palette');
  if (!savedPal) {
    const legacy = localStorage.getItem('tibyan-theme');
    savedPal = (legacy === 'dark') ? 'navy' : 'emerald';
  }
  const applyNow = () => setAppThemePalette(savedPal, false);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyNow, { once: true });
  } else {
    applyNow();
  }
})();

// ---------------------------------------------------------
// إدارة التشفير الاختياري عالي الجودة (AES-256-GCM)
// ---------------------------------------------------------
window.refreshVaultEncryptionStatus = async function () {
  try {
    const res = await fetch('/api/system/encryption/status');
    if (!res.ok) return null;
    const st = await res.json();
    const pill = document.getElementById('settingsVaultStatusBadge');
    if (pill) {
      pill.textContent = st.enabled ? (st.locked ? 'مقفل 🔒' : 'مفعّل 🛡️') : 'اختياري';
    }
    const banner = document.getElementById('vaultStatusBanner');
    const enableForm = document.getElementById('vaultEnableForm');
    const manageForm = document.getElementById('vaultManageForm');
    const unlockBtn = document.getElementById('btnVaultUnlock');
    if (banner) {
      if (!st.enabled) {
        banner.textContent = '🔓 التشفير الاختياري غير مفعّل حالياً (البيانات تعمل بالوضع القياسي السريع).';
      } else if (st.locked) {
        banner.textContent = '🔒 الخزنة المشفّرة مفعّلة ومقفلة — أدخل كلمة المرور لفتح بيانات الطلاب.';
      } else {
        banner.textContent = '🛡️ التشفير الاختياري (AES-256-GCM) مفعّل ومفتوح لهذه الجلسة.';
      }
    }
    if (enableForm) enableForm.style.display = st.enabled ? 'none' : 'flex';
    if (manageForm) manageForm.style.display = st.enabled ? 'flex' : 'none';
    if (unlockBtn) unlockBtn.style.display = st.locked ? 'inline-flex' : 'none';
    return st;
  } catch (e) {
    return null;
  }
};

window.openVaultEncryptionModal = async function () {
  if (typeof closeNavSettingsMenu === 'function') closeNavSettingsMenu();
  const modal = document.getElementById('vaultEncryptionModal');
  if (!modal) return;
  const recBox = document.getElementById('vaultRecoveryBox');
  if (recBox) recBox.style.display = 'none';
  modal.style.display = 'flex';
  await window.refreshVaultEncryptionStatus();
};

window.closeVaultEncryptionModal = function () {
  const modal = document.getElementById('vaultEncryptionModal');
  if (modal) modal.style.display = 'none';
};

window.submitEnableVaultEncryption = async function () {
  const p1 = (document.getElementById('vaultPassphraseInput')?.value || '').trim();
  const p2 = (document.getElementById('vaultPassphraseConfirm')?.value || '').trim();
  if (p1.length < 6) {
    if (typeof showToast === 'function') showToast('كلمة المرور يجب أن لا تقل عن 6 أحرف', 'warning');
    return;
  }
  if (p1 !== p2) {
    if (typeof showToast === 'function') showToast('كلمتا المرور غير متطابقتين', 'warning');
    return;
  }
  const res = await fetch('/api/system/encryption/enable', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passphrase: p1 }),
  });
  const data = await res.json();
  if (!res.ok) {
    if (typeof showToast === 'function') showToast(data.detail || 'تعذر تفعيل التشفير', 'error');
    return;
  }
  const recBox = document.getElementById('vaultRecoveryBox');
  const recTxt = document.getElementById('vaultRecoveryKeyText');
  if (recBox && recTxt && data.recovery_key) {
    recTxt.textContent = data.recovery_key;
    recBox.style.display = 'block';
  }
  if (typeof showToast === 'function') showToast('تم تفعيل التشفير الاختياري بنجاح 🛡️', 'success');
  await window.refreshVaultEncryptionStatus();
};

window.submitUnlockVaultEncryption = async function () {
  const secret = (document.getElementById('vaultUnlockSecretInput')?.value || '').trim();
  if (!secret) return;
  const res = await fetch('/api/system/encryption/unlock', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passphrase: secret }),
  });
  const data = await res.json();
  if (!res.ok) {
    if (typeof showToast === 'function') showToast(data.detail || 'كلمة المرور غير صحيحة', 'error');
    return;
  }
  if (typeof showToast === 'function') showToast('تم فتح قفل البيانات بنجاح 🔓', 'success');
  window.closeVaultEncryptionModal();
  if (typeof loadStudents === 'function') loadStudents();
};

window.submitDisableVaultEncryption = async function () {
  const secret = (document.getElementById('vaultUnlockSecretInput')?.value || '').trim();
  if (!secret) {
    if (typeof showToast === 'function') showToast('أدخل كلمة المرور أو مفتاح الاسترداد لإلغاء التشفير', 'warning');
    return;
  }
  const res = await fetch('/api/system/encryption/disable', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passphrase: secret }),
  });
  const data = await res.json();
  if (!res.ok) {
    if (typeof showToast === 'function') showToast(data.detail || 'تعذر إلغاء التشفير', 'error');
    return;
  }
  if (typeof showToast === 'function') showToast('تم إيقاف التشفير الاختياري وإعادة البيانات بنجاح', 'success');
  await window.refreshVaultEncryptionStatus();
};
document.addEventListener('DOMContentLoaded', () => {
  if (typeof window.refreshVaultEncryptionStatus === 'function') {
    window.refreshVaultEncryptionStatus();
  }
  if (typeof window.loadSmartAlertsBadge === 'function') {
    window.loadSmartAlertsBadge();
  }
  if (typeof window.loadDetectedCloudFolders === 'function') {
    window.loadDetectedCloudFolders();
  }
});

// ---------------------------------------------------------
// المزامنة السحابية الاختيارية + التنبيهات الذكية + التنبؤ بالختمة + الصوت
// ---------------------------------------------------------
window.loadDetectedCloudFolders = async function () {
  try {
    const res = await fetch('/api/sync/cloud/detect-folders');
    if (!res.ok) return;
    const data = await res.json();
    const dl = document.getElementById('detectedCloudFoldersList');
    const inp = document.getElementById('cloudSyncFolderInput');
    if (dl && Array.isArray(data.folders)) {
      dl.innerHTML = data.folders.map(f => `<option value="${f.path}">${f.provider}</option>`).join('');
      if (inp && !inp.value && data.folders.length > 0) {
        inp.value = data.folders[0].path;
      }
    }
  } catch (e) {}
};

window.cloudSyncPush = async function () {
  const folder = (document.getElementById('cloudSyncFolderInput')?.value || '').trim();
  const passphrase = (document.getElementById('cloudSyncPassphraseInput')?.value || '').trim() || null;
  if (!folder) {
    if (typeof showToast === 'function') showToast('يرجى تحديد مسار مجلد السحابة أولاً', 'warning');
    return;
  }
  const res = await fetch('/api/sync/cloud/push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ folder_path: folder, passphrase }),
  });
  const data = await res.json();
  if (typeof showToast === 'function') {
    showToast(res.ok ? (data.message || 'تم الرفع إلى السحابة بنجاح') : (data.detail || 'تعذر الرفع إلى السحابة'), res.ok ? 'success' : 'error');
  }
};

window.cloudSyncPull = async function () {
  const folder = (document.getElementById('cloudSyncFolderInput')?.value || '').trim();
  const passphrase = (document.getElementById('cloudSyncPassphraseInput')?.value || '').trim() || null;
  if (!folder) {
    if (typeof showToast === 'function') showToast('يرجى تحديد مسار مجلد السحابة أولاً', 'warning');
    return;
  }
  const res = await fetch('/api/sync/cloud/pull', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ folder_path: folder, passphrase }),
  });
  const data = await res.json();
  if (typeof showToast === 'function') {
    showToast(res.ok ? 'تم سحب ودمج الحزمة السحابية بنجاح ☁️' : (data.detail || 'تعذر السحب من السحابة'), res.ok ? 'success' : 'error');
  }
};

window.loadSmartAlertsBadge = async function () {
  try {
    const res = await fetch('/api/system/smart-alerts');
    if (!res.ok) return null;
    const data = await res.json();
    window._latestSmartAlerts = data;
    const badge = document.getElementById('smartAlertsCountBadge');
    if (badge) {
      if (data.total_alerts > 0) {
        badge.textContent = String(data.total_alerts);
        badge.style.display = 'inline-block';
      } else {
        badge.style.display = 'none';
      }
    }
    return data;
  } catch (e) {
    return null;
  }
};

window.showSmartAlertsPopup = async function () {
  const data = (await window.loadSmartAlertsBadge()) || { upcoming_appointments: [], absent_alerts: [] };
  const appts = (data.upcoming_appointments || []).length;
  const abs = (data.absent_alerts || []).length;
  if (typeof showToast === 'function') {
    showToast(`🔔 التنبيهات الذكية: ${appts} موعد إقراء قادم | ${abs} حالة غياب تحتاج متابعة`, 'info');
  }
};

window.fetchKhatmahForecast = async function (studentId) {
  if (!studentId) return null;
  const res = await fetch(`/api/students/${studentId}/khatmah-forecast`);
  if (!res.ok) return null;
  return await res.json();
};

window.startAiNotesSpeechAssist = function (targetInputId) {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    if (typeof showToast === 'function') showToast('المتصفح الحالي لا يدعم الإملاء الصوتي المباشر', 'warning');
    return;
  }
  const rec = new SpeechRec();
  rec.lang = 'ar-SA';
  rec.interimResults = false;
  rec.onresult = (ev) => {
    const text = ev.results?.[0]?.[0]?.transcript || '';
    const el = document.getElementById(targetInputId);
    if (el && text) {
      el.value = el.value ? `${el.value} | ${text}` : text;
      if (typeof showToast === 'function') showToast('تم إدراج الملاحظة الصوتية بنجاح 🎙️', 'success');
    }
  };
  rec.start();
};

// ==========================================================================
// نظام تخصيص هوية وشعار المقرأة والتشكيل العربي الفصيح التلقائي
// ==========================================================================
const DEFAULT_TIBYAN_TITLE = 'مَقْرَأَةُ التِّبْيَانِ لِعُلُومِ القُرْآنِ';
const DEFAULT_TIBYAN_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6c3-1.5 7-1.5 10 1 3-2.5 7-2.5 10-1v9.5c-3-1.5-7-1.5-10 1-3-2.5-7-2.5-10-1z" fill="rgba(251, 191, 36, 0.22)"/><path d="M12 7v10.5"/><path d="M5 9.5c2-.8 4-.8 5 .2"/><path d="M5 12.5c2-.8 4-.8 5 .2"/><path d="M14 9.7c1-.8 3-.8 5-.2"/><path d="M14 12.7c1-.8 3-.8 5-.2"/><path d="M4 20l4-3 4 3"/><path d="M20 20l-4-3-4 3"/></svg>`;
let currentBrandingState = { title: '', icon_data_url: '' };
let pendingBrandingIconDataUrl = '';

window.applySavedCustomBrandingTitle = function () {
  const titleEl = document.getElementById('appBrandTitle');
  if (!titleEl) return;
  if (currentBrandingState.title) {
    titleEl.textContent = currentBrandingState.title;
  }
};

function applyBrandingToHeader(state) {
  currentBrandingState = {
    title: (state && state.title) ? String(state.title).trim() : '',
    icon_data_url: (state && state.icon_data_url) ? String(state.icon_data_url).trim() : '',
  };
  const titleEl = document.getElementById('appBrandTitle');
  const iconEl = document.getElementById('appBrandIcon');
  const badgeEl = document.getElementById('settingsBrandingBadge');
  const displayTitle = currentBrandingState.title || DEFAULT_TIBYAN_TITLE;
  if (titleEl) {
    titleEl.textContent = displayTitle;
  }
  document.title = displayTitle;
  if (iconEl) {
    iconEl.setAttribute('title', displayTitle);
    if (currentBrandingState.icon_data_url) {
      iconEl.innerHTML = `<img src="${currentBrandingState.icon_data_url}" alt="${displayTitle}" style="width:100%;height:100%;max-width:50px;max-height:50px;object-fit:contain;">`;
    } else {
      iconEl.innerHTML = DEFAULT_TIBYAN_SVG;
    }
  }
  if (badgeEl) {
    badgeEl.textContent = (currentBrandingState.title || currentBrandingState.icon_data_url) ? 'مخصص' : 'الافتراضي';
  }
  try {
    localStorage.setItem('tibyan_custom_branding', JSON.stringify(currentBrandingState));
  } catch (e) {}
}

window.loadAppBranding = async function () {
  try {
    const cached = localStorage.getItem('tibyan_custom_branding');
    if (cached) {
      applyBrandingToHeader(JSON.parse(cached));
    }
  } catch (e) {}
  try {
    const res = await fetch('/api/system/branding');
    if (res.ok) {
      const data = await res.json();
      applyBrandingToHeader(data);
    }
  } catch (e) {
    console.warn('Branding fetch warning:', e);
  }
};

function renderBrandingPreviewModalBox() {
  const titleInput = document.getElementById('brandingTitleInput');
  const prevTitle = document.getElementById('brandingPreviewTitleText');
  const prevIcon = document.getElementById('brandingPreviewIconBox');
  const txt = (titleInput && titleInput.value.trim()) ? titleInput.value.trim() : DEFAULT_TIBYAN_TITLE;
  if (prevTitle) prevTitle.textContent = txt;
  if (prevIcon) {
    if (pendingBrandingIconDataUrl) {
      prevIcon.innerHTML = `<img src="${pendingBrandingIconDataUrl}" alt="معاينة الشعار" style="width:100%;height:100%;max-width:50px;max-height:50px;object-fit:contain;">`;
    } else {
      prevIcon.innerHTML = DEFAULT_TIBYAN_SVG;
    }
  }
}

window.updateBrandingLivePreviewText = function () {
  renderBrandingPreviewModalBox();
};

window.openBrandingSettingsModal = function () {
  if (typeof closeNavSettingsMenu === 'function') closeNavSettingsMenu();
  const modal = document.getElementById('brandingSettingsModal');
  const titleInput = document.getElementById('brandingTitleInput');
  if (!modal) return;
  if (titleInput) titleInput.value = currentBrandingState.title || '';
  pendingBrandingIconDataUrl = currentBrandingState.icon_data_url || '';
  renderBrandingPreviewModalBox();
  modal.style.display = 'flex';
};

window.closeBrandingSettingsModal = function () {
  const modal = document.getElementById('brandingSettingsModal');
  if (modal) modal.style.display = 'none';
};

window.previewAutoTashkeel = async function () {
  const titleInput = document.getElementById('brandingTitleInput');
  if (!titleInput) return;
  const raw = titleInput.value.trim();
  if (!raw) {
    if (typeof showToast === 'function') showToast('يرجى كتابة اسم المقرأة أولاً ليتم تشكيله', 'warning');
    return;
  }
  try {
    const res = await fetch('/api/system/tashkeel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: raw }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.diacritized) {
        titleInput.value = data.diacritized;
        renderBrandingPreviewModalBox();
        if (typeof showToast === 'function') showToast('تم تشكيل الاسم تلقائياً طبقاً لقواعد الفصحى ✨', 'success');
      }
    }
  } catch (e) {
    if (typeof showToast === 'function') showToast('تعذر تشغيل التشكيل التلقائي', 'error');
  }
};

window.handleBrandingIconSelect = function (inputEl) {
  const file = inputEl && inputEl.files && inputEl.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (ev) {
    const result = ev.target && ev.target.result;
    if (!result) return;
    if (file.type === 'image/svg+xml') {
      pendingBrandingIconDataUrl = result;
      renderBrandingPreviewModalBox();
      return;
    }
    const img = new Image();
    img.onload = function () {
      const maxDim = 128;
      let w = img.width || maxDim;
      let h = img.height || maxDim;
      if (w > maxDim || h > maxDim) {
        const scale = Math.min(maxDim / w, maxDim / h);
        w = Math.max(1, Math.round(w * scale));
        h = Math.max(1, Math.round(h * scale));
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      pendingBrandingIconDataUrl = canvas.toDataURL('image/png');
      renderBrandingPreviewModalBox();
    };
    img.src = result;
  };
  reader.readAsDataURL(file);
};

window.clearCustomBrandingIconOnly = function () {
  pendingBrandingIconDataUrl = '';
  const fileInput = document.getElementById('brandingIconFileInput');
  if (fileInput) fileInput.value = '';
  renderBrandingPreviewModalBox();
};

window.saveAppBranding = async function () {
  const titleInput = document.getElementById('brandingTitleInput');
  const rawTitle = titleInput ? titleInput.value.trim() : '';
  try {
    const res = await fetch('/api/system/branding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: rawTitle,
        icon_data_url: pendingBrandingIconDataUrl,
        auto_tashkeel: Boolean(rawTitle),
        reset: false,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'فشل حفظ التخصيص');
    }
    const saved = await res.json();
    applyBrandingToHeader(saved);
    closeBrandingSettingsModal();
    if (typeof showToast === 'function') showToast('تم حفظ وتطبيق هوية وشعار المقرأة بنجاح ✅', 'success');
  } catch (e) {
    if (typeof showToast === 'function') showToast(e.message || 'حدث خطأ أثناء الحفظ', 'error');
  }
};

window.resetAppBranding = async function () {
  try {
    const res = await fetch('/api/system/branding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reset: true }),
    });
    const data = res.ok ? await res.json() : { title: '', icon_data_url: '' };
    applyBrandingToHeader(data);
    pendingBrandingIconDataUrl = '';
    const titleInput = document.getElementById('brandingTitleInput');
    if (titleInput) titleInput.value = '';
    renderBrandingPreviewModalBox();
    closeBrandingSettingsModal();
    if (typeof showToast === 'function') showToast('تمت استعادة الاسم والشعار الافتراضي (مقرأة التبيان) 🔄', 'success');
  } catch (e) {
    if (typeof showToast === 'function') showToast('تعذر استعادة الإعدادات الافتراضية', 'error');
  }
};
document.addEventListener('DOMContentLoaded', () => {
  if (typeof window.loadAppBranding === 'function') {
    window.loadAppBranding();
  }
  if (typeof window.initTouchCustomSelectModal === 'function') {
    window.initTouchCustomSelectModal();
  }
  try {
    const isTouch = window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    if (isTouch && screen.orientation && typeof screen.orientation.lock === 'function') {
      screen.orientation.lock('landscape').catch(() => {});
    }
  } catch (e) {}
});

// ==========================================================================
// نافذة الاختيار RTL المخصصة لقوائم <select> على الهواتف والأجهزة اللمسية
// ==========================================================================
let activeCustomSelectTarget = null;

window.closeCustomSelectModal = function () {
  const modal = document.getElementById('tibyanCustomSelectModal');
  if (modal) modal.style.display = 'none';
  activeCustomSelectTarget = null;
};

window.openCustomSelectModal = function (selectEl) {
  if (!selectEl || selectEl.disabled) return;
  const modal = document.getElementById('tibyanCustomSelectModal');
  const titleEl = document.getElementById('tibyanCustomSelectTitle');
  const listEl = document.getElementById('tibyanCustomSelectList');
  if (!modal || !titleEl || !listEl) return;
  activeCustomSelectTarget = selectEl;

  // استخلاص عنوان الحقل من أقرب label أو من الخيار الأول
  let heading = 'اختر من القائمة';
  const group = selectEl.closest('.form-group, .top-select-card, .filter-group');
  const lbl = group ? group.querySelector('label') : null;
  if (lbl && lbl.textContent.trim()) {
    heading = lbl.textContent.replace(/\*/g, '').trim();
  } else if (selectEl.getAttribute('aria-label')) {
    heading = selectEl.getAttribute('aria-label');
  }
  titleEl.textContent = heading;
  listEl.innerHTML = '';
  const currentVal = selectEl.value;
  const appendOptionBtn = (opt) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tibyan-select-option-btn' + (opt.value === currentVal ? ' is-selected' : '');
    btn.disabled = Boolean(opt.disabled);
    btn.setAttribute('dir', 'rtl');
    const radio = document.createElement('span');
    radio.className = 'tibyan-select-option-radio';
    radio.textContent = (opt.value === currentVal) ? '✓' : '';
    const txt = document.createElement('span');
    txt.className = 'tibyan-select-option-text';
    txt.setAttribute('dir', 'rtl');
    txt.textContent = opt.textContent.trim();
    btn.appendChild(radio);
    btn.appendChild(txt);
    btn.addEventListener('click', () => {
      if (opt.disabled) return;
      selectEl.value = opt.value;
      window.closeCustomSelectModal();
      selectEl.dispatchEvent(new Event('change', { bubbles: true }));
    });
    listEl.appendChild(btn);
  };
  Array.from(selectEl.children).forEach((child) => {
    if (child.tagName === 'OPTGROUP') {
      const grpLabel = document.createElement('div');
      grpLabel.className = 'tibyan-select-optgroup-label';
      grpLabel.setAttribute('dir', 'rtl');
      grpLabel.textContent = child.label || '';
      listEl.appendChild(grpLabel);
      Array.from(child.children).forEach((opt) => {
        if (opt.tagName === 'OPTION') appendOptionBtn(opt);
      });
    } else if (child.tagName === 'OPTION') {
      appendOptionBtn(child);
    }
  });
  modal.style.display = 'flex';
  const selectedBtn = listEl.querySelector('.tibyan-select-option-btn.is-selected');
  if (selectedBtn && typeof selectedBtn.scrollIntoView === 'function') {
    setTimeout(() => selectedBtn.scrollIntoView({ block: 'center' }), 30);
  }
};

window.initTouchCustomSelectModal = function () {
  if (window._touchCustomSelectInitialized) return;
  const isTouch = (window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches)
    || (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent || ''));
  if (!isTouch) return;
  window._touchCustomSelectInitialized = true;
  let touchStartY = 0;
  let touchStartX = 0;
  let lastTouchHandledAt = 0;
  document.addEventListener('touchstart', (e) => {
    const sel = e.target && e.target.closest ? e.target.closest('select') : null;
    if (!sel || sel.disabled) return;
    if (e.touches && e.touches[0]) {
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
    }
  }, { passive: true, capture: true });
  document.addEventListener('mousedown', (e) => {
    const sel = e.target && e.target.closest ? e.target.closest('select') : null;
    if (!sel || sel.disabled) return;
    e.preventDefault();
    e.stopPropagation();
  }, { capture: true });
  document.addEventListener('click', (e) => {
    const sel = e.target && e.target.closest ? e.target.closest('select') : null;
    if (!sel || sel.disabled) return;
    e.preventDefault();
    e.stopPropagation();
    sel.blur();
    if (Date.now() - lastTouchHandledAt < 450) return;
    window.openCustomSelectModal(sel);
  }, { capture: true });
  document.addEventListener('touchend', (e) => {
    const sel = e.target && e.target.closest ? e.target.closest('select') : null;
    if (!sel || sel.disabled) return;
    if (e.changedTouches && e.changedTouches[0]) {
      const dy = Math.abs(e.changedTouches[0].clientY - touchStartY);
      const dx = Math.abs(e.changedTouches[0].clientX - touchStartX);
      if (dy > 14 || dx > 14) return;
    }
    e.preventDefault();
    e.stopPropagation();
    sel.blur();
    lastTouchHandledAt = Date.now();
    window.openCustomSelectModal(sel);
  }, { passive: false, capture: true });
};
