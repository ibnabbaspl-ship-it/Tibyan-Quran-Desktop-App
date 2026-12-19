/* ==========================================================================
   ديوان الأرشيف والسجل التاريخي للمركز القرآني (Institutional Scholarly Registry)
   - طي قيد المقرئين مع معالج فرز الطلاب (أرشفة / نقل لمقرئ آخر / حماية المشتركين)
   - البحث المؤسسي الفوري + الملف التاريخي الكامل للقراءة والطباعة
   - الحصانة الأرشيفية التلقائية للإجازات والسجلات العلمية
   ========================================================================== */

(function () {
  const archiveState = {
    category: 'all',
    search: '',
    lastData: null,
    searchTimer: null,
    triageImpact: null,
  };

  function esc(str) {
    if (typeof window.escapeHtml === 'function') return window.escapeHtml(str);
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateShort(dt) {
    if (!dt) return '-';
    return String(dt).split('T')[0].split(' ')[0];
  }

  async function refreshArchiveCountsBadges() {
    try {
      const res = await fetch('/api/archive/overview');
      if (!res.ok) return;
      const data = await res.json();
      const c = data.counts || {};
      const stuBadge = document.getElementById('btnDeletedStudentsCount');
      if (stuBadge) {
        const n = c.archived_students || 0;
        stuBadge.textContent = n;
        stuBadge.style.display = n > 0 ? 'inline-flex' : 'none';
      }
      const shBadge = document.getElementById('btnDeletedSheikhsCount');
      if (shBadge) {
        const n = c.archived_sheikhs || 0;
        shBadge.textContent = n;
        shBadge.style.display = n > 0 ? 'inline-flex' : 'none';
      }
    } catch (_) {}
  }

  function openInstitutionalArchiveScreen(category = 'all') {
    archiveState.category = category || 'all';
    if (typeof window.switchScreen === 'function') {
      window.switchScreen('screen-deleted-students');
    }
    document.querySelectorAll('.archive-filter-chip').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.cat === archiveState.category);
    });
    loadInstitutionalArchive();
  }

  function setArchiveCategory(cat) {
    archiveState.category = cat || 'all';
    document.querySelectorAll('.archive-filter-chip').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.cat === archiveState.category);
    });
    loadInstitutionalArchive();
  }

  function onArchiveSearchInput(val) {
    archiveState.search = (val || '').trim();
    clearTimeout(archiveState.searchTimer);
    archiveState.searchTimer = setTimeout(() => loadInstitutionalArchive(), 180);
  }

  async function loadInstitutionalArchive() {
    const shBody = document.getElementById('archiveSheikhsTableBody');
    const stuBody = document.getElementById('deletedStudentsTableBody');
    const shWrap = document.getElementById('archiveSheikhsSection');
    const stuWrap = document.getElementById('archiveStudentsSection');

    if (shBody) shBody.innerHTML = '<tr><td colspan="7" class="text-center">جاري تحميل سجلات المقرئين...</td></tr>';
    if (stuBody) stuBody.innerHTML = '<tr><td colspan="9" class="text-center">جاري تحميل سجلات الطلاب والخريجين...</td></tr>';

    try {
      const q = encodeURIComponent(archiveState.search || '');
      const cat = encodeURIComponent(archiveState.category || 'all');
      const res = await fetch(`/api/archive/overview?search=${q}&category=${cat}`);
      if (!res.ok) throw new Error('تعذر جلب بيانات ديوان الأرشيف');
      const data = await res.json();
      archiveState.lastData = data;

      const c = data.counts || {};
      const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
      setTxt('archiveStatSheikhs', c.archived_sheikhs || 0);
      setTxt('archiveStatStudents', c.archived_students || 0);
      setTxt('archiveStatIjazahs', c.total_center_ijazahs || 0);
      setTxt('archiveStatDrafts', c.drafts_count || 0);

      const stuBadge = document.getElementById('btnDeletedStudentsCount');
      if (stuBadge) {
        stuBadge.textContent = c.archived_students || 0;
        stuBadge.style.display = (c.archived_students || 0) > 0 ? 'inline-flex' : 'none';
      }
      const shBadge = document.getElementById('btnDeletedSheikhsCount');
      if (shBadge) {
        shBadge.textContent = c.archived_sheikhs || 0;
        shBadge.style.display = (c.archived_sheikhs || 0) > 0 ? 'inline-flex' : 'none';
      }

      const sheikhs = data.sheikhs || [];
      const students = data.students || [];

      if (shWrap) {
        shWrap.style.display = (archiveState.category === 'students') ? 'none' : 'block';
      }
      if (stuWrap) {
        stuWrap.style.display = (archiveState.category === 'sheikhs') ? 'none' : 'block';
      }

      if (shBody) {
        if (sheikhs.length === 0) {
          shBody.innerHTML = '<tr><td colspan="7" class="text-center" style="padding: 1.4rem; color: var(--text-muted);">لا توجد سجلات مقرئين مطوي قيدهم مطابقة لهذا التصفية.</td></tr>';
        } else {
          shBody.innerHTML = sheikhs.map((sh, i) => {
            const safeName = esc(sh.name || '').replace(/'/g, "\\'");
            const immuneBadge = sh.has_archival_immunity
              ? '<span class="archive-immunity-pill" title="محفوظ بحصانة أرشيفية دائمة لامتلاكه جلسات أو إجازات موثقة">🛡️ سجل محصّن</span>'
              : '<span class="archive-draft-pill">مسودة فارغة</span>';
            return `
              <tr>
                <td>${i + 1}</td>
                <td>
                  <div style="font-weight: 800; color: var(--text-primary);">${esc(sh.name)}</div>
                  <div style="font-size: 0.78rem; color: var(--text-muted);">${esc(sh.title_kunya || '')} ${immuneBadge}</div>
                  ${sh.deletion_reason ? `<div style="font-size: 0.76rem; color: var(--text-secondary); margin-top: 2px;">السبب: ${esc(sh.deletion_reason)}</div>` : ''}
                </td>
                <td dir="ltr" style="text-align: center;">${esc(formatDateShort(sh.deleted_at))}</td>
                <td><span class="badge badge-neutral">${sh.archived_students_count || 0} طالب</span></td>
                <td><span class="badge badge-neutral">${sh.asanid_count || 0} سند</span></td>
                <td>
                  <span class="badge badge-present">${sh.total_sessions || 0} جلسة</span>
                  <span class="badge badge-grade">${sh.total_ijazahs || 0} إجازة</span>
                </td>
                <td>
                  <div style="display: flex; gap: 0.35rem; justify-content: center; flex-wrap: wrap;">
                    <button type="button" class="btn btn-outline btn-sm" onclick="openArchiveSheikhDossier(${sh.id})" title="استعراض الأسانيد والطلاب والإجازات التاريخية">📜 الملف والأسانيد</button>
                    <button type="button" class="btn btn-primary btn-sm" onclick="restoreArchivedSheikhAction(${sh.id}, '${safeName}', ${sh.archived_students_count || 0})" title="إعادة المقرئ للعمل النشط">↩️ استعادة</button>
                    ${!sh.has_archival_immunity ? `<button type="button" class="btn btn-outline btn-sm archive-purge-btn" onclick="permanentDeleteSheikhAction(${sh.id}, '${safeName}')" title="إزالة هذه المسودة الفارغة نهائياً">✕ إزالة المسودة</button>` : ''}
                  </div>
                </td>
              </tr>
            `;
          }).join('');
        }
      }

      if (stuBody) {
        if (students.length === 0) {
          stuBody.innerHTML = '<tr><td colspan="9" class="text-center" style="padding: 1.6rem; color: var(--text-muted);">لا توجد سجلات طلاب مطابقة في ديوان الأرشيف.</td></tr>';
        } else {
          stuBody.innerHTML = students.map((s, i) => {
            const safeName = esc(s.name || '').replace(/'/g, "\\'");
            const statusPill = s.is_graduated
              ? '<span class="archive-grad-pill">🎓 مُجاز</span>'
              : (s.is_effectively_archived ? '<span class="archive-stopped-pill">مطوي القيد</span>' : '<span class="badge badge-present">نشط</span>');
            const shNote = s.sheikh_name
              ? `${esc(s.sheikh_name)}${s.sheikh_is_deleted ? ' <small style="opacity:0.75;">(مؤرشف)</small>' : ''}`
              : '-';
            return `
              <tr>
                <td>${i + 1}</td>
                <td dir="ltr" style="text-align: center; font-weight: 700;">${esc(s.student_number || '-')}</td>
                <td>
                  <div style="font-weight: 800; color: var(--text-primary);">${esc(s.name)}</div>
                  <div style="font-size: 0.76rem; color: var(--text-muted); margin-top: 2px;">${statusPill}${s.has_archival_immunity ? ' <span class="archive-immunity-pill">🛡️ محصّن</span>' : ''}</div>
                  ${s.deletion_reason ? `<div style="font-size: 0.74rem; color: var(--text-secondary); margin-top: 2px;">${esc(s.deletion_reason)}</div>` : ''}
                </td>
                <td>${shNote}</td>
                <td dir="ltr" style="text-align: center;">${esc(formatDateShort(s.deleted_at || s.last_session_date))}</td>
                <td><span class="badge badge-present">${s.total_sessions || 0} جلسة</span></td>
                <td><span class="badge badge-grade">${s.ijazahs_count || 0} إجازة</span></td>
                <td><span class="badge badge-neutral">${s.khatmahs_count || 0} ختمة</span></td>
                <td>
                  <div style="display: flex; gap: 0.35rem; justify-content: center; flex-wrap: wrap;">
                    <button type="button" class="btn btn-outline btn-sm" onclick="openArchiveStudentDossier(${s.id})" title="استعراض كامل التاريخ القرائي وطباعة شهادة الإجازة">📖 الملف والإجازات</button>
                    ${s.is_effectively_archived ? `<button type="button" class="btn btn-primary btn-sm" onclick="openRestoreArchiveStudentPrompt(${s.id}, '${safeName}', ${s.sheikh_is_deleted ? 'true' : 'false'})" title="إعادة قيد الطالب للعمل النشط">↩️ إعادة قيد</button>` : ''}
                    ${(!s.has_archival_immunity && s.is_effectively_archived) ? `<button type="button" class="btn btn-outline btn-sm archive-purge-btn" onclick="permanentDeleteEmptyStudentAction(${s.id}, '${safeName}')" title="إزالة هذه المسودة الفارغة نهائياً">✕ إزالة</button>` : ''}
                  </div>
                </td>
              </tr>
            `;
          }).join('');
        }
      }
    } catch (err) {
      console.error('Institutional Archive Error:', err);
      if (stuBody) stuBody.innerHTML = '<tr><td colspan="9" class="text-center text-danger">تعذر تحميل بيانات ديوان الأرشيف.</td></tr>';
    }
  }

  async function openSheikhArchiveTriageModal(sheikhId) {
    const modal = document.getElementById('sheikhArchiveTriageModal');
    const body = document.getElementById('sheikhArchiveTriageBody');
    const confirmBtn = document.getElementById('btnConfirmSheikhArchiveTriage');
    if (!modal || !body) return;

    modal.style.display = 'flex';
    body.innerHTML = '<div style="text-align:center; padding: 1.5rem; color: var(--text-muted);">جاري فحص ارتباطات المقرئ وأسانيده وطلابه...</div>';
    if (confirmBtn) confirmBtn.disabled = true;

    try {
      const res = await fetch(`/api/sheikhs/${sheikhId}/impact`);
      if (!res.ok) throw new Error('تعذر جلب تقرير الأثر');
      const imp = await res.json();
      archiveState.triageImpact = imp;

      const sh = imp.sheikh || {};
      const titleEl = document.getElementById('sheikhArchiveTriageTitle');
      if (titleEl) titleEl.textContent = `طي قيد المقرئ وحفظ منظومته في ديوان الأرشيف`;

      if (!imp.can_archive) {
        body.innerHTML = `
          <div class="archive-warning-banner">
            <strong>تنبيه مؤسسي:</strong> ${esc(imp.cannot_archive_reason || 'لا يمكن طي قيد المقرئ الوحيد النشط في المركز.')}
          </div>
        `;
        if (confirmBtn) confirmBtn.disabled = true;
        return;
      }

      const otherSheikhsOpts = (imp.other_active_sheikhs || []).map(s =>
        `<option value="${s.id}">${esc(s.name)}${s.title_kunya ? ` (${esc(s.title_kunya)})` : ''}</option>`
      ).join('');

      const sharedHtml = imp.shared_students_count > 0 ? `
        <div class="archive-info-banner" style="margin-top: 0.75rem;">
          <strong>🛡️ حماية تلقائية للطلاب المشتركين (${imp.shared_students_count}):</strong>
          سيستمر الطلاب المرتبطون بمقرئين آخرين نشطين (${imp.shared_students.map(x => esc(x.name)).join('، ')}) في القراءة مع مقرئيهم النشطين تلقائياً دون أي انقطاع، مع حفظ سجلهم التاريخي مع هذا المقرئ.
        </div>
      ` : '';

      const triageChoiceHtml = imp.exclusive_students_count > 0 ? `
        <div class="archive-triage-box">
          <div style="font-weight: 800; margin-bottom: 0.5rem;">مصير الطلاب النشطين المسندين لهذا المقرئ (${imp.exclusive_students_count} طلاب):</div>
          <label class="archive-radio-row">
            <input type="radio" name="sheikhArchiveStudentAction" value="archive_with_sheikh" checked onchange="toggleSheikhArchiveTransferSelect()">
            <span><strong>طي قيدهم مع منظومة المقرئ في ديوان الأرشيف</strong> (تتوقف مواعيدهم والغياب التلقائي، وتبقى كامل جلساتهم وإجازاتهم قابلة للبحث والطباعة ويمكن استعادتهم جميعاً أو فرادى في أي وقت).</span>
          </label>
          <label class="archive-radio-row">
            <input type="radio" name="sheikhArchiveStudentAction" value="transfer" onchange="toggleSheikhArchiveTransferSelect()">
            <span><strong>نقلهم لإكمال القراءة عند مقرئ نشط آخر في المركز</strong> (مع بقاء كامل جلساتهم وإجازاتهم السابقة منسوبة تاريخياً للشيخ ${esc(sh.name)} وسنده الأصلي).</span>
          </label>
          <div id="sheikhArchiveTransferTargetWrap" style="display: none; margin-top: 0.55rem; padding-inline-start: 1.5rem;">
            <label for="sheikhArchiveTargetSelect" style="font-size: 0.85rem; font-weight: 700; display: block; margin-bottom: 0.3rem;">اختر المقرئ المستقبِل:</label>
            <select id="sheikhArchiveTargetSelect" class="form-input">${otherSheikhsOpts}</select>
          </div>
        </div>
      ` : '';

      body.innerHTML = `
        <div style="font-size: 0.96rem; margin-bottom: 0.85rem;">
          أنت على وشك طي قيد فضيلة المقرئ: <strong style="color: var(--primary-color);">${esc(sh.name)}</strong>
        </div>

        <div class="archive-impact-grid">
          <div class="archive-impact-tile"><span>الأسانيد</span><strong>${imp.asanid_count || 0}</strong></div>
          <div class="archive-impact-tile"><span>طلاب خالصون</span><strong>${imp.exclusive_students_count || 0}</strong></div>
          <div class="archive-impact-tile"><span>طلاب مشتركون</span><strong>${imp.shared_students_count || 0}</strong></div>
          <div class="archive-impact-tile"><span>الجلسات الموثقة</span><strong>${imp.sessions_count || 0}</strong></div>
          <div class="archive-impact-tile"><span>الإجازات الممنوحة</span><strong>${imp.ijazahs_count || 0}</strong></div>
        </div>

        <div class="archive-safe-banner">
          <strong>🛡️ إجراء آمن ومؤسسي (Zero Data Loss):</strong>
          لن يُحذف أي سند أو جلسة أو إجازة؛ بل يُحفظ كامل السجل العلمي في <strong>ديوان الأرشيف المؤسسي للمركز</strong> ليبقى قابلاً للبحث واستخراج شهادات الإجازة بسندها الأصلي في أي وقت.
        </div>

        ${sharedHtml}
        ${triageChoiceHtml}

        <div style="margin-top: 0.85rem;">
          <label for="sheikhArchiveReasonInput" style="font-size: 0.85rem; font-weight: 700; display: block; margin-bottom: 0.3rem;">سبب طي القيد (اختياري):</label>
          <input type="text" id="sheikhArchiveReasonInput" class="form-input" placeholder="مثال: انتقال لمركز آخر، إجازة طويلة، انتهاء الدورة...">
        </div>
      `;
      if (confirmBtn) confirmBtn.disabled = false;
    } catch (err) {
      body.innerHTML = `<div class="archive-warning-banner">تعذر تحميل بيانات المقرئ: ${esc(err.message)}</div>`;
    }
  }

  function toggleSheikhArchiveTransferSelect() {
    const val = document.querySelector('input[name="sheikhArchiveStudentAction"]:checked')?.value;
    const wrap = document.getElementById('sheikhArchiveTransferTargetWrap');
    if (wrap) wrap.style.display = (val === 'transfer') ? 'block' : 'none';
  }

  function closeSheikhArchiveTriageModal() {
    const modal = document.getElementById('sheikhArchiveTriageModal');
    if (modal) modal.style.display = 'none';
    archiveState.triageImpact = null;
  }

  async function confirmSheikhArchiveTriage() {
    const imp = archiveState.triageImpact;
    if (!imp || !imp.sheikh) return;
    const sheikhId = imp.sheikh.id;
    const action = document.querySelector('input[name="sheikhArchiveStudentAction"]:checked')?.value || 'archive_with_sheikh';
    const targetSh = action === 'transfer' ? parseInt(document.getElementById('sheikhArchiveTargetSelect')?.value || '0', 10) : null;
    const reason = (document.getElementById('sheikhArchiveReasonInput')?.value || '').trim();

    const btn = document.getElementById('btnConfirmSheikhArchiveTriage');
    if (btn) btn.disabled = true;

    try {
      const res = await fetch(`/api/sheikhs/${sheikhId}/archive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason,
          student_action: action,
          target_sheikh_id: targetSh || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (typeof window.showToast === 'function') window.showToast(data.detail || 'تعذر طي قيد المقرئ', 'error');
        if (btn) btn.disabled = false;
        return;
      }

      closeSheikhArchiveTriageModal();

      // إذا كان المقرئ المؤرشف هو المفعّل حالياً في الواجهة، ننتقل تلقائياً للمقرئ البديل النشط
      const curActive = localStorage.getItem('preferredSheikhId') || String(window.appState?.activeSheikhId || '');
      if (String(sheikhId) === String(curActive)) {
        if (data.fallback_active_sheikh_id) {
          localStorage.setItem('preferredSheikhId', String(data.fallback_active_sheikh_id));
        } else {
          localStorage.removeItem('preferredSheikhId');
        }
      }

      if (typeof window.showToast === 'function') window.showToast(data.message || 'تم طي قيد المقرئ في ديوان الأرشيف بنجاح', 'success', 4500);
      if (typeof window.loadSheikhs === 'function') await window.loadSheikhs();
      if (typeof window.loadStudents === 'function') await window.loadStudents();
      if (typeof window.loadGlobalStats === 'function') await window.loadGlobalStats();
      await refreshArchiveCountsBadges();
    } catch (err) {
      if (typeof window.showToast === 'function') window.showToast('خطأ في الاتصال بالخادم', 'error');
      if (btn) btn.disabled = false;
    }
  }

  async function restoreArchivedSheikhAction(sheikhId, name, archivedStuCount) {
    const restoreStus = archivedStuCount > 0
      ? await tibyanConfirm(`هل تريد استعادة المقرئ (${name}) إلى العمل النشط مع طلابه المطوي قيدهم معه؟\n\n(تأكيد = استعادة المقرئ وطلابه معاً)`, { title: 'استعادة مقرئ من الأرشيف', tone: 'confirm', confirmText: 'استعادة مع الطلاب', cancelText: 'استعادة المقرئ فقط' })
      : await tibyanConfirm(`هل تريد استعادة المقرئ (${name}) إلى العمل النشط؟`, { title: 'استعادة مقرئ من الأرشيف', tone: 'confirm', confirmText: 'استعادة' });
    if (!restoreStus && archivedStuCount === 0) return;

    try {
      const res = await fetch(`/api/sheikhs/${sheikhId}/restore`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restore_students: !!restoreStus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (typeof window.showToast === 'function') window.showToast(data.detail || 'تعذرت الاستعادة', 'error');
        return;
      }
      if (typeof window.showToast === 'function') window.showToast(data.message || 'تمت استعادة المقرئ بنجاح', 'success');
      if (typeof window.loadSheikhs === 'function') await window.loadSheikhs();
      if (typeof window.loadStudents === 'function') await window.loadStudents();
      if (typeof window.loadGlobalStats === 'function') await window.loadGlobalStats();
      await loadInstitutionalArchive();
    } catch (_) {
      if (typeof window.showToast === 'function') window.showToast('خطأ في الاتصال', 'error');
    }
  }

  async function permanentDeleteSheikhAction(sheikhId, name) {
    if (!(await tibyanConfirm(`تأكيد إزالة المسودة الفارغة للمقرئ (${name}) نهائياً من قاعدة البيانات؟\n\n(لا يمكن التراجع عن إزالة المسودة الفارغة.)`, { title: 'إزالة مسودة فارغة', tone: 'danger', confirmText: 'إزالة نهائياً' }))) return;
    try {
      const res = await fetch(`/api/sheikhs/${sheikhId}/permanent`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (typeof window.showToast === 'function') window.showToast(data.detail || 'تعذرت الإزالة النهائية', 'warning', 5000);
        return;
      }
      if (typeof window.showToast === 'function') window.showToast(data.message || 'تمت إزالة المسودة الفارغة', 'success');
      await loadInstitutionalArchive();
    } catch (_) {
      if (typeof window.showToast === 'function') window.showToast('خطأ في الاتصال', 'error');
    }
  }

  async function permanentDeleteEmptyStudentAction(studentId, name) {
    if (!(await tibyanConfirm(`تأكيد إزالة المسودة الفارغة للطالب (${name}) نهائياً من قاعدة البيانات؟`, { title: 'إزالة مسودة فارغة', tone: 'danger', confirmText: 'إزالة نهائياً' }))) return;
    try {
      const res = await fetch(`/api/students/${studentId}/permanent`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (typeof window.showToast === 'function') window.showToast(data.detail || 'هذا السجل محصّن أرشيفياً ولا يُحذف نهائياً', 'warning', 5000);
        return;
      }
      if (typeof window.showToast === 'function') window.showToast(data.message || 'تمت إزالة المسودة', 'success');
      await loadInstitutionalArchive();
    } catch (_) {
      if (typeof window.showToast === 'function') window.showToast('خطأ في الاتصال', 'error');
    }
  }

  async function openRestoreArchiveStudentPrompt(studentId, name, sheikhIsDeleted) {
    const activeSheikhs = (archiveState.lastData && archiveState.lastData.active_sheikhs) || [];
    let targetSheikhId = null;

    if (sheikhIsDeleted) {
      if (!activeSheikhs.length) {
        if (typeof window.showToast === 'function') window.showToast('لا يوجد مقرئ نشط حالياً لإلحاق الطالب به.', 'warning');
        return;
      }
      const listTxt = activeSheikhs.map((s, idx) => `${idx + 1}. ${s.name}`).join('\n');
      const pick = await tibyanPrompt(`المقرئ السابق للطالب (${name}) مطوي القيد في الأرشيف.\nأدخل رقم المقرئ النشط الذي سيلتحق به الطالب:\n\n${listTxt}`, '1', { title: 'اختيار المقرئ النشط للطالب', tone: 'archive', confirmText: 'إعادة القيد' });
      if (!pick) return;
      const idx = parseInt(pick, 10) - 1;
      if (isNaN(idx) || !activeSheikhs[idx]) {
        if (typeof window.showToast === 'function') window.showToast('اختيار غير صالح', 'warning');
        return;
      }
      targetSheikhId = activeSheikhs[idx].id;
    } else {
      if (!(await tibyanConfirm(`هل تريد إعادة قيد الطالب (${name}) إلى قائمة الطلاب النشطين؟`, { title: 'إعادة قيد الطالب', tone: 'confirm', confirmText: 'إعادة القيد' }))) return;
    }

    try {
      const res = await fetch(`/api/archive/students/${studentId}/restore`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target_sheikh_id: targetSheikhId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (typeof window.showToast === 'function') window.showToast(data.detail || 'تعذرت إعادة القيد', 'warning');
        return;
      }
      if (typeof window.showToast === 'function') window.showToast(data.message || 'تمت إعادة قيد الطالب بنجاح', 'success');
      if (typeof window.loadStudents === 'function') await window.loadStudents();
      if (typeof window.loadGlobalStats === 'function') await window.loadGlobalStats();
      await loadInstitutionalArchive();
    } catch (_) {
      if (typeof window.showToast === 'function') window.showToast('خطأ في الاتصال', 'error');
    }
  }

  async function openArchiveStudentDossier(studentId) {
    const modal = document.getElementById('archiveHistoricalDossierModal');
    const titleEl = document.getElementById('archiveDossierModalTitle');
    const body = document.getElementById('archiveDossierModalBody');
    if (!modal || !body) return;

    modal.style.display = 'flex';
    if (titleEl) titleEl.textContent = 'الملف الأكاديمي التاريخي (ديوان المركز)';
    body.innerHTML = '<div style="text-align:center; padding: 2rem; color: var(--text-muted);">جاري استخراج السجل التاريخي الكامل والشهادات...</div>';

    try {
      const res = await fetch(`/api/archive/students/${studentId}/dossier`);
      if (!res.ok) throw new Error('تعذر جلب الملف التاريخي');
      const d = await res.json();
      const s = d.student || {};
      const st = d.stats || {};
      const ijazahs = d.ijazahs || [];
      const sessions = d.sessions || [];
      const transfers = d.teacher_history || [];

      if (titleEl) titleEl.textContent = `السجل التاريخي للطالب: ${s.name || ''}`;

      const ijazahsHtml = ijazahs.length > 0 ? ijazahs.map(ij => `
        <div class="archive-ijazah-card">
          <div>
            <div style="font-weight: 800; color: var(--text-primary);">🎓 ${esc(ij.ijazah_type || 'إجازة قرآنية بالسند المتصل')}</div>
            <div style="font-size: 0.82rem; color: var(--text-secondary); margin-top: 0.2rem;">
              المقرئ المُجيز: <strong>${esc(ij.sheikh_name || '-')}</strong> • التاريخ: <span dir="ltr">${esc(ij.date_obtained || '-')}</span>
              ${ij.certificate_number ? ` • رقم الشهادة: <strong dir="ltr">${esc(ij.certificate_number)}</strong>` : ''}
            </div>
            ${ij.qari || ij.rawi ? `<div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.15rem;">القراءة/الرواية: ${esc([ij.qari, ij.rawi, ij.tareeq].filter(Boolean).join(' • '))}</div>` : ''}
          </div>
          <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
            <button type="button" class="btn btn-primary btn-sm" onclick="openRoyalIjazahStudio(${ij.id})" title="فتح شهادة الإجازة بسندها الأصلي للطباعة أو إصدار بدل فاقد">📜 عرض وطباعة الشهادة</button>
            ${ij.sheikh_id ? `<button type="button" class="btn btn-outline btn-sm" onclick="viewSheikhSanadChain(${ij.sheikh_id})" title="عرض سلسلة سند المقرئ المُجيز">🔗 سند الشيخ</button>` : ''}
          </div>
        </div>
      `).join('') : '<div style="padding: 0.8rem; color: var(--text-muted); font-size: 0.88rem;">لا توجد إجازات مسجلة لهذا الطالب.</div>';

      const sessionsHtml = sessions.length > 0 ? `
        <div class="archive-sessions-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>التاريخ</th>
                <th>المقرئ</th>
                <th>الحالة</th>
                <th>موضع القراءة</th>
                <th>التقدير</th>
              </tr>
            </thead>
            <tbody>
              ${sessions.map((ss, idx) => {
                const rangeTxt = ss.surah
                  ? `${esc(ss.surah)} (${ss.from_verse || 1})${ss.to_surah && ss.to_surah !== ss.surah ? ` ← ${esc(ss.to_surah)} (${ss.to_verse || ''})` : (ss.to_verse ? ` - ${ss.to_verse}` : '')}`
                  : (ss.absence_reason || '-');
                return `
                  <tr>
                    <td>${idx + 1}</td>
                    <td dir="ltr">${esc(ss.session_date || '-')}</td>
                    <td>${esc(ss.sheikh_name || '-')}</td>
                    <td>${ss.attendance_status === 'present' ? '<span class="badge badge-present">حاضر</span>' : '<span class="badge badge-absent">غائب</span>'}</td>
                    <td>${rangeTxt}</td>
                    <td>${esc(ss.grade || '-')}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      ` : '<div style="padding: 0.8rem; color: var(--text-muted); font-size: 0.88rem;">لا توجد جلسات مسجلة لهذا الطالب.</div>';

      const transfersHtml = transfers.length > 0 ? `
        <div class="archive-section-heading">🔄 سجل التنقلات بين المقرئين</div>
        <div style="display: flex; flex-direction: column; gap: 0.35rem; margin-bottom: 1rem;">
          ${transfers.map(tr => `
            <div style="font-size: 0.83rem; padding: 0.45rem 0.75rem; border-radius: 8px; background: var(--bg-base); border: 1px solid var(--border-default);">
              <span dir="ltr">${esc(formatDateShort(tr.effective_date))}</span> — من <strong>${esc(tr.from_sheikh_name || '-')}</strong> إلى <strong>${esc(tr.to_sheikh_name || '-')}</strong>
              ${tr.notes ? `<span style="color: var(--text-muted);"> (${esc(tr.notes)})</span>` : ''}
            </div>
          `).join('')}
        </div>
      ` : '';

      body.innerHTML = `
        <div class="archive-dossier-meta">
          <div><strong>الرقم الأكاديمي:</strong> <span dir="ltr">${esc(s.student_number || '-')}</span></div>
          <div><strong>المقرئ:</strong> ${esc(s.sheikh_name || '-')}${s.sheikh_is_deleted ? ' <span class="archive-stopped-pill">مؤرشف</span>' : ''}</div>
          <div><strong>الهاتف:</strong> <span dir="ltr">${esc(s.phone || '-')}</span></div>
          <div><strong>تاريخ الانتساب:</strong> <span dir="ltr">${esc(s.enrollment_date || '-')}</span></div>
        </div>

        <div class="archive-impact-grid" style="margin-bottom: 1rem;">
          <div class="archive-impact-tile"><span>إجمالي الجلسات</span><strong>${st.total_sessions || 0}</strong></div>
          <div class="archive-impact-tile"><span>جلسات الحضور</span><strong>${st.present_sessions || 0}</strong></div>
          <div class="archive-impact-tile"><span>الإجازات الرسمية</span><strong>${st.ijazahs_count || 0}</strong></div>
          <div class="archive-impact-tile"><span>الختمات</span><strong>${st.khatmahs_count || 0}</strong></div>
        </div>

        <div class="archive-section-heading">📜 الإجازات والشهادات الرسمية (استخراج وطباعة بدل فاقد بسندها الأصلي)</div>
        <div style="margin-bottom: 1rem;">${ijazahsHtml}</div>

        ${transfersHtml}

        <div class="archive-section-heading">📖 السجل الزمني الكامل لجلسات القراءة (${sessions.length} جلسة)</div>
        ${sessionsHtml}
      `;
    } catch (err) {
      body.innerHTML = `<div class="archive-warning-banner">تعذر تحميل السجل التاريخي: ${esc(err.message)}</div>`;
    }
  }

  async function openArchiveSheikhDossier(sheikhId) {
    const modal = document.getElementById('archiveHistoricalDossierModal');
    const titleEl = document.getElementById('archiveDossierModalTitle');
    const body = document.getElementById('archiveDossierModalBody');
    if (!modal || !body) return;

    modal.style.display = 'flex';
    if (titleEl) titleEl.textContent = 'السجل التاريخي للمقرئ وأسانيده';
    body.innerHTML = '<div style="text-align:center; padding: 2rem; color: var(--text-muted);">جاري استخراج منظومة المقرئ التاريخية...</div>';

    try {
      const res = await fetch(`/api/archive/sheikhs/${sheikhId}/dossier`);
      if (!res.ok) throw new Error('تعذر جلب سجل المقرئ');
      const d = await res.json();
      const sh = d.sheikh || {};
      const asanid = d.asanid || [];
      const ijazahs = d.ijazahs || [];
      const students = d.students || [];

      if (titleEl) titleEl.textContent = `السجل التاريخي للمقرئ: ${sh.name || ''}`;

      body.innerHTML = `
        <div class="archive-dossier-meta">
          <div><strong>الكنية/اللقب:</strong> ${esc(sh.title_kunya || '-')}</div>
          <div><strong>البلد:</strong> ${esc(sh.country || '-')}</div>
          <div><strong>تاريخ طي القيد:</strong> <span dir="ltr">${esc(formatDateShort(sh.deleted_at))}</span></div>
          <div><button type="button" class="btn btn-primary btn-sm" onclick="viewSheikhSanadChain(${sh.id})">📜 عرض وطباعة وثيقة السند المتصل</button></div>
        </div>

        <div class="archive-section-heading">🔗 الأسانيد المحفوظة (${asanid.length})</div>
        <div style="margin-bottom: 1rem;">
          ${asanid.length ? asanid.map(a => `<div class="archive-ijazah-card"><div><strong>${esc(a.title || 'سند متصل')}</strong><div style="font-size:0.8rem;color:var(--text-muted);">${esc([a.qari, a.rawi, a.tareeq].filter(Boolean).join(' • '))}</div></div></div>`).join('') : '<div style="color:var(--text-muted);font-size:0.86rem;">لا توجد أسانيد تفصيلية مضافة.</div>'}
        </div>

        <div class="archive-section-heading">🎓 الإجازات التي منحها المقرئ (${ijazahs.length})</div>
        <div style="margin-bottom: 1rem;">
          ${ijazahs.length ? ijazahs.map(ij => `
            <div class="archive-ijazah-card">
              <div>
                <strong>${esc(ij.student_name || '')}</strong> — ${esc(ij.ijazah_type || 'إجازة')}
                <div style="font-size:0.8rem;color:var(--text-muted);">التاريخ: <span dir="ltr">${esc(ij.date_obtained || '-')}</span></div>
              </div>
              <button type="button" class="btn btn-primary btn-sm" onclick="openRoyalIjazahStudio(${ij.id})">📜 عرض وطباعة الشهادة</button>
            </div>
          `).join('') : '<div style="color:var(--text-muted);font-size:0.86rem;">لم تُسجّل إجازات ممنوحة من هذا المقرئ.</div>'}
        </div>

        <div class="archive-section-heading">👥 الطلاب الذين قرؤوا على المقرئ (${students.length})</div>
        <div class="archive-sessions-table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>#</th><th>الطالب</th><th>الرقم</th><th>الجلسات معه</th><th>الإجازات</th><th>إجراء</th></tr>
            </thead>
            <tbody>
              ${students.length ? students.map((st, idx) => `
                <tr>
                  <td>${idx + 1}</td>
                  <td><strong>${esc(st.name)}</strong> ${st.is_deleted ? '<span class="archive-stopped-pill">مؤرشف</span>' : '<span class="badge badge-present">نشط</span>'}</td>
                  <td dir="ltr">${esc(st.student_number || '-')}</td>
                  <td>${st.sessions_with_sheikh || 0}</td>
                  <td>${st.ijazahs_with_sheikh || 0}</td>
                  <td><button type="button" class="btn btn-outline btn-sm" onclick="openArchiveStudentDossier(${st.id})">📖 فتح الملف التاريخي</button></td>
                </tr>
              `).join('') : '<tr><td colspan="6" class="text-center">لا يوجد طلاب مرتبطون.</td></tr>'}
            </tbody>
          </table>
        </div>
      `;
    } catch (err) {
      body.innerHTML = `<div class="archive-warning-banner">تعذر تحميل سجل المقرئ: ${esc(err.message)}</div>`;
    }
  }

  function closeArchiveHistoricalDossierModal() {
    const modal = document.getElementById('archiveHistoricalDossierModal');
    if (modal) modal.style.display = 'none';
  }

  // تصدير الدوال عالمياً + ربطها مع أزرار الواجهة القائمة
  window.openInstitutionalArchiveScreen = openInstitutionalArchiveScreen;
  window.setArchiveCategory = setArchiveCategory;
  window.onArchiveSearchInput = onArchiveSearchInput;
  window.loadInstitutionalArchive = loadInstitutionalArchive;
  window.refreshArchiveCountsBadges = refreshArchiveCountsBadges;
  window.openSheikhArchiveTriageModal = openSheikhArchiveTriageModal;
  window.toggleSheikhArchiveTransferSelect = toggleSheikhArchiveTransferSelect;
  window.closeSheikhArchiveTriageModal = closeSheikhArchiveTriageModal;
  window.confirmSheikhArchiveTriage = confirmSheikhArchiveTriage;
  window.restoreArchivedSheikhAction = restoreArchivedSheikhAction;
  window.permanentDeleteSheikhAction = permanentDeleteSheikhAction;
  window.permanentDeleteEmptyStudentAction = permanentDeleteEmptyStudentAction;
  window.openRestoreArchiveStudentPrompt = openRestoreArchiveStudentPrompt;
  window.openArchiveStudentDossier = openArchiveStudentDossier;
  window.openArchiveSheikhDossier = openArchiveSheikhDossier;
  window.closeArchiveHistoricalDossierModal = closeArchiveHistoricalDossierModal;

  // ربط توافقي للأزرار القديمة حتى تفتح ديوان الأرشيف الموحد مباشرة
  window.switchToDeletedStudentsScreen = () => openInstitutionalArchiveScreen('students');
  window.loadDeletedStudents = () => loadInstitutionalArchive();

  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(refreshArchiveCountsBadges, 800);
  });
})();
