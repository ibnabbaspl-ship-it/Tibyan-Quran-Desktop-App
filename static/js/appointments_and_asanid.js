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

      <button type="button" class="btn btn-outline btn-del-appt text-danger" onclick="deleteAppointment(${appt.id})" title="حذف الموعد">✕</button>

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

  if (!(await tibyanConfirm('هل أنت متأكد من رغبتك في حذف هذا الموعد؟', { title: 'حذف موعد', tone: 'danger', confirmText: 'حذف الموعد' }))) {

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

      // توثيق جلسة القراءة المرتبطة بإتمام الختمة تلقائياً إذا كانت معلقة من ميزان الإتقان
      if (appState.pendingMizanSessionToSave && appState.pendingMizanSessionToSave.studentId == studentId && appState.pendingMizanSessionToSave.payload) {
        const mizanSessionPayload = appState.pendingMizanSessionToSave.payload;
        appState.pendingMizanSessionToSave = null;
        try {
          const sessRes = await fetch('/api/sessions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(mizanSessionPayload)
          });
          if (sessRes.ok) {
            showToast(`📖 تم توثيق جلسة القراءة المرتبطة بإتمام الختمة لـ «${studentName}» تلقائياً`, 'success', 5000);
            if (typeof loadRecentSessions === 'function') await loadRecentSessions();
          } else if (sessRes.status !== 409) {
            const sessErr = await sessRes.json().catch(() => ({}));
            showToast(typeof sessErr.detail === 'string' ? sessErr.detail : 'تعذر تسجيل جلسة القراءة المرتبطة بالإجازة تلقائياً', 'warning', 6000);
          }
        } catch (sessEx) {
          console.error('خطأ في حفظ جلسة الختمة المرتبطة بالإجازة:', sessEx);
        }
      }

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

          <button type="button" class="btn btn-danger btn-sm" onclick="deleteSanadRecord(${a.id})" title="حذف السند">✕</button>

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

  if (!(await tibyanConfirm('هل أنت متأكد من رغبتك في حذف هذا السند القرآني نهائياً من سجل الشيخ؟', { title: 'حذف سند قرآني', tone: 'danger', confirmText: 'حذف السند' }))) return;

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

  if (!(await tibyanConfirm(`هل أنت متأكد من حذف الإطار «${frameName}» من المعرض؟`, { title: 'حذف إطار شهادة', tone: 'danger', confirmText: 'حذف الإطار' }))) return;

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
          const primary = (ijazahData.sanad_id ? asanid.find(a => String(a.id) === String(ijazahData.sanad_id)) : null)
            || asanid.find(a => a.is_primary == 1 || a.is_default == 1)
            || asanid[0];
          ijazahData.sanad_chain = primary.sanad_chain || ijazahData.sheikh_sanad;
          ijazahData.direct_shuyookh = primary.direct_shuyookh;
          if (!ijazahData.conditions && primary.wasiyyah) {
            ijazahData.conditions = primary.wasiyyah;
          }
        } else if (ijazahData.sheikh_sanad) {
          ijazahData.sanad_chain = ijazahData.sheikh_sanad;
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

  let sheikh = (appState.sheikhs || []).find(s => s.id === sheikhId);
  if (!sheikh) {
    try {
      const shRes = await fetch(`/api/sheikhs/${sheikhId}`);
      if (shRes.ok) sheikh = await shRes.json();
    } catch (_) {}
  }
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
      tibyanPrompt('الرقم الأكاديمي للطالب (يمكنك نسخه من الحقل أدناه):', studentNumber, { title: 'الرقم الأكاديمي للطالب', tone: 'info', readOnly: true, confirmText: 'إغلاق', cancelText: 'إلغاء' });
    });
  } else {
    tibyanPrompt('الرقم الأكاديمي للطالب (يمكنك نسخه من الحقل أدناه):', studentNumber, { title: 'الرقم الأكاديمي للطالب', tone: 'info', readOnly: true, confirmText: 'إغلاق', cancelText: 'إلغاء' });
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

  if (!(await tibyanConfirm('هل أنت متأكد من رغبتك في حذف توثيق هذه الختمة من سجل الطالب؟', { title: 'حذف توثيق ختمة', tone: 'danger', confirmText: 'حذف التوثيق' }))) return;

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

              ✕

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

  if (!(await tibyanConfirm(`هل أنت متأكد من حذف هذا العذر من القائمة:\n"${text}"؟`, { title: 'حذف عذر محفوظ', tone: 'danger', confirmText: 'حذف' }))) {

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

  if (!(await tibyanConfirm(confirmMsg, { title: 'تأكيد الاعتذار الجماعي', tone: 'warning', confirmText: 'تأكيد الاعتذار' }))) {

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

