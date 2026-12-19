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

          <button class="btn btn-danger btn-sm" onclick="deleteIjazah(${ij.id})" title="حذف">✕</button>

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

  if (!(await tibyanConfirm('هل أنت متأكد من حذف هذا السجل للإجازة؟', { title: 'حذف سجل إجازة', tone: 'danger', confirmText: 'حذف السجل' }))) return;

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

    const surah = (document.getElementById('editSessionSurah')?.value || '').trim() || null;

    const toSurah = (document.getElementById('editSessionToSurah')?.value || '').trim() || null;

    const fromVerse = parseInt(document.getElementById('editSessionFromVerse')?.value) || null;

    const toVerse = parseInt(document.getElementById('editSessionToVerse')?.value) || null;

    if (isPresent && !surah) {
      showToast('⚠️ يرجى تحديد سورة بداية القراءة قبل حفظ التعديل', 'warning');
      return;
    }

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

      to_surah: attendanceStatus === 'present' ? toSurah : null,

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
        const hasLiveUnsaved = (typeof hasUnsavedSessionChanges === 'function' && hasUnsavedSessionChanges());
        const isLiveTimerRunning = (typeof sessionTimerState !== 'undefined' && sessionTimerState && sessionTimerState.isRunning);

        if (activeStudentSelect && String(activeStudentSelect.value) === String(studentId) && !hasLiveUnsaved && !isLiveTimerRunning) {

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

  if (!(await tibyanConfirm('هل أنت متأكد من رغبتك في حذف هذه الجلسة نهائياً من سجل المقرأة؟', { title: 'حذف جلسة قراءة', tone: 'danger', confirmText: 'حذف الجلسة' }))) {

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

          <div style="font-size: 1.5rem; margin-bottom: 0.5rem;">🎉 ديوان الأرشيف فارغة</div>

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

  if (!(await tibyanConfirm(`هل تريد استعادة الطالب "${studentName}" إلى قائمة الطلاب النشطين؟\n\nسيظهر مجدداً في اختيار الطلاب للجلسات اليومية وسجل المقرأة.`, { title: 'إعادة قيد الطالب', tone: 'confirm', confirmText: 'استعادة الطالب' }))) {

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

  const confirmed = await tibyanConfirm(`هل أنت متأكد من إزالة سجل الطالب "${studentName}" نهائياً من قاعدة البيانات؟\n\n(يُسمح بالإزالة النهائية فقط للسجلات التجريبية الفارغة التي لا تحتوي على جلسات أو إجازات موثقة.)`, { title: 'إزالة مسودة فارغة نهائياً', tone: 'danger', confirmText: 'إزالة نهائياً' });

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

  if (!(await tibyanConfirm(`هل أنت متأكد من طي قيد الطالب "${studentName}" ونقله إلى ديوان الأرشيف؟\n\n(لن يظهر في اختيار الطلاب للجلسات اليومية، وتبقى كافة جلساته وإجازاته محفوظة ويمكنك استعادته لاحقاً من ديوان الأرشيف)`, { title: 'طي قيد الطالب ونقله للأرشيف', tone: 'archive', confirmText: 'نقل للأرشيف' }))) {

    return;

  }

  try {

    const res = await fetch(`/api/students/${studentId}`, { method: 'DELETE' });

    if (res.ok) {

      showToast(`تم نقل الطالب "${studentName}" إلى ديوان الأرشيف بنجاح`, 'success');

      await loadStudents();

      await loadDeletedStudents();

      await loadGlobalStats();

      await loadStudentProfile(studentId);

    } else {

      const data = await res.json();

      showToast(data.detail || 'تعذر نقل الطالب إلى ديوان الأرشيف', 'error');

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

  const titleInput = await tibyanPrompt('أدخل اسماً أو عنواناً مختصراً لهذه الصيغة ليظهر في القائمة:', defaultTitle, { title: 'حفظ صيغة شروط الإجازة', tone: 'edit', confirmText: 'حفظ الصيغة' });
  if (titleInput === null) return;
  const title = titleInput.trim() || defaultTitle;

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

  const newContent = await tibyanPrompt('تعديل نص نوع الإجازة في القائمة المحفوظة:', tpl.content, { title: 'تعديل نوع الإجازة', tone: 'edit', confirmText: 'حفظ التعديل' });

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

  if (!(await tibyanConfirm(`هل أنت متأكد من حذف الخيار "${tpl ? (tpl.title || tpl.content) : ''}" نهائياً من القائمة المحفوظة؟`, { title: 'حذف خيار محفوظ', tone: 'danger', confirmText: 'حذف' }))) {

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

  const newContent = await tibyanPrompt('تعديل صيغة شروط الإجازة في القائمة المحفوظة:', tpl.content, { title: 'تعديل صيغة شروط الإجازة', tone: 'edit', confirmText: 'حفظ التعديل' });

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

  if (!(await tibyanConfirm(`هل أنت متأكد من حذف هذه الصيغة نهائياً من القائمة المحفوظة؟`, { title: 'حذف صيغة محفوظة', tone: 'danger', confirmText: 'حذف' }))) {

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

          <button class="btn btn-danger btn-sm" onclick="deleteTemplateFromModal(${t.id})" title="حذف">✕</button>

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

  if (!(await tibyanConfirm('هل أنت متأكد من حذف هذا القالب نهائياً من القائمة المحفوظة؟', { title: 'حذف قالب محفوظ', tone: 'danger', confirmText: 'حذف القالب' }))) return;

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

    editSheikhBtn.innerHTML = `<span>✏️ تعديل</span>`;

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

      tibyanAlert('يرجى اختيار مقرئ أولاً من القائمة لتعديل بياناته', { title: 'تنبيه', tone: 'info' });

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

      tibyanAlert('يرجى اختيار طالب أولاً من القائمة لتعديل بياناته', { title: 'تنبيه', tone: 'info' });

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
  if (numericSheikhId && !sessionStorage.getItem(`unlockedSheikh_${numericSheikhId}`)) {
    try {
      const shRes = await fetch(`/api/sheikhs/${numericSheikhId}`);
      if (shRes.ok) {
        const shData = await shRes.json();
        if (shData && shData.has_pin) {
          const enteredPin = await tibyanPrompt(`حساب المقرئ (${shData.name || ''}) محمي برمز سري.\nيرجى إدخال الرمز السري للمتابعة:`, '', { title: 'التحقق من الرمز السري', tone: 'pin', inputType: 'password', placeholder: 'أدخل الرمز السري...', confirmText: 'دخول' });
          if (enteredPin === null) {
            const prevStr = appState.activeSheikhId ? String(appState.activeSheikhId) : '';
            const sessSheikh = document.getElementById('sessSheikhSelect');
            const headerSheikh = document.getElementById('headerSheikhSelect');
            if (sessSheikh) sessSheikh.value = prevStr;
            if (headerSheikh) headerSheikh.value = prevStr;
            return;
          }
          const vRes = await fetch(`/api/sheikhs/${numericSheikhId}/verify-pin`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pin: enteredPin })
          });
          if (!vRes.ok) {
            if (typeof showToast === 'function') showToast('الرمز السري غير صحيح', 'error');
            const prevStr = appState.activeSheikhId ? String(appState.activeSheikhId) : '';
            const sessSheikh = document.getElementById('sessSheikhSelect');
            const headerSheikh = document.getElementById('headerSheikhSelect');
            if (sessSheikh) sessSheikh.value = prevStr;
            if (headerSheikh) headerSheikh.value = prevStr;
            return;
          }
          sessionStorage.setItem(`unlockedSheikh_${numericSheikhId}`, '1');
        }
      }
    } catch (e) {
      console.warn('PIN check skipped due to error:', e);
    }
  }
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
          <button type="button" class="btn btn-outline btn-sm" onclick="openSheikhPinDialog(${s.id}, ${s.has_pin ? 'true' : 'false'}, '${(s.name || '').replace(/'/g, "\\'")}')" title="إدارة الرمز السري الاختياري">${s.has_pin ? '🔐 محمي' : '🔓 رمز سري'}</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="openSheikhModal(${s.id})" title="تعديل بيانات الشيخ">✏️ تعديل</button>
          <button type="button" class="btn btn-outline btn-sm archive-action-btn" onclick="openSheikhArchiveTriageModal(${s.id})" title="طي قيد المقرئ وحفظ منظومته في ديوان الأرشيف">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;"><rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>
            <span>أرشفة</span>
          </button>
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

  if (!(await tibyanConfirm(`هل أنت متأكد من طي قيد الشيخ المقرئ "${name}" ونقله إلى ديوان الأرشيف؟\n\nلن تُحذف جلسات التسميع أو الإجازات المسجلة سابقاً، بل ستبقى محفوظة في السجلات.`, { title: 'طي قيد المقرئ', tone: 'archive', confirmText: 'نقل للأرشيف' }))) {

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

async function openSheikhPinDialog(sheikhId, hasPin, sheikhName) {
  try {
    let currentPin = null;
    if (hasPin) {
      currentPin = await tibyanPrompt(`أدخل الرمز السري الحالي للمقرئ (${sheikhName}):`, '', { title: 'الرمز السري الحالي', tone: 'pin', inputType: 'password', placeholder: 'الرمز السري الحالي...', confirmText: 'متابعة' });
      if (currentPin === null) return;
    }
    const newPin = await tibyanPrompt(
      hasPin
        ? `أدخل الرمز السري الجديد (4 خانات فأكثر) للمقرئ (${sheikhName})، أو اتركه فارغاً لإلغاء القفل:`
        : `أدخل الرمز السري الجديد (4 خانات فأكثر) لحماية حساب المقرئ (${sheikhName}):`,
      '',
      { title: hasPin ? 'تغيير أو إلغاء الرمز السري' : 'تعيين رمز سري للمقرئ', tone: 'pin', inputType: 'password', placeholder: '4 خانات فأكثر...', confirmText: 'حفظ الرمز' }
    );
    if (newPin === null) return;

    const res = await fetch(`/api/sheikhs/${sheikhId}/pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ new_pin: newPin, current_pin: currentPin })
    });
    const data = await res.json();
    if (!res.ok) {
      if (typeof showToast === 'function') showToast(data.detail || 'تعذر تحديث الرمز السري', 'error');
      return;
    }
    sessionStorage.removeItem(`unlockedSheikh_${sheikhId}`);
    if (typeof showToast === 'function') showToast(data.message || 'تم تحديث الرمز السري بنجاح', 'success');
    if (typeof loadSheikhs === 'function') loadSheikhs();
  } catch (e) {
    if (typeof showToast === 'function') showToast('حدث خطأ أثناء حفظ الرمز السري', 'error');
  }
}

window.openSheikhPinDialog = openSheikhPinDialog;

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

