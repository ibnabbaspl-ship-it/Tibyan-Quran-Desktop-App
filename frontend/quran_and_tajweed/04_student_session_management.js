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

