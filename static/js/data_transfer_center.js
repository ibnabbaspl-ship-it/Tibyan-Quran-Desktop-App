// -*- coding: utf-8 -*-
/**
 * نافذة التصدير والاستيراد المصغّرة الهادئة (Option 1 + Native OS Save As / Open Dialogs)
 * التصدير: نافذة حفظ النظام الأصلية (Save As) لاختيار المسار والصيغة (.xlsx / .db / .json / .csv)
 * الاستيراد: نافذة فتح النظام الأصلية (Open) -> معاينة جافة آمنة -> دمج ذكي بـ 3 سياسات + نسخة أمان تلقائية
 */

(function () {
  'use strict';

  const dtcState = {
    exportScope: 'active',
    selectedFile: null,
    selectedFileBase64: null,
    sessionToken: null,
    previewData: null,
    currentMapping: {},
    sheikhsList: [],
    sheikhsReadyPromise: null,
    isBusy: false,
  };

  function _esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function _todayIso() {
    const d = new Date();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  function _getActiveSheikhId() {
    const raw =
      (window.appState && window.appState.activeSheikhId) ||
      (document.getElementById('sessSheikhSelect') && document.getElementById('sessSheikhSelect').value) ||
      (document.getElementById('headerSheikhSelect') && document.getElementById('headerSheikhSelect').value) ||
      sessionStorage.getItem('activeSheikhId') ||
      localStorage.getItem('preferredSheikhId') ||
      null;
    const n = Number(raw);
    return Number.isInteger(n) && n > 0 ? n : null;
  }

  function _refreshActiveSheikhGate() {
    const banner = document.getElementById('dtcActiveSheikhGateBanner');
    const btn = document.getElementById('dtcBtnOpenImport');
    const activeId = _getActiveSheikhId();
    const shObj = (dtcState.sheikhsList || []).find((s) => Number(s.id) === Number(activeId));

    if (!activeId) {
      if (banner) {
        banner.className = 'dtc-sheikh-gate-banner dtc-sheikh-gate-warn';
        banner.innerHTML = '<span>⚠️</span><span><strong>يجب تفعيل المقرئ أولاً قبل الاستيراد:</strong> اختر وفعّل المقرئ من الشاشة الرئيسية لضمان نزول جميع الطلاب والختمات والجلسات تحت حسابه مباشرة.</span>';
      }
      if (btn) btn.disabled = true;
    } else {
      const shName = shObj ? shObj.name : (document.getElementById('activeSheikhNameDisplay')?.textContent?.trim() || `مقرئ #${activeId}`);
      if (banner) {
        banner.className = 'dtc-sheikh-gate-banner dtc-sheikh-gate-ok';
        banner.innerHTML = `<span>✅</span><span>المقرئ المفعّل المستهدف للاستيراد: <strong>${_esc(shName)}</strong></span>`;
      }
      if (btn) btn.disabled = false;
    }
  }

  function _getAuthHeaders(isJson) {
    const headers = {};
    if (isJson) headers['Content-Type'] = 'application/json';
    const shId = _getActiveSheikhId();
    if (shId) headers['X-Active-Sheikh-Id'] = String(shId);
    if (window.activeSheikhToken) headers['X-Sheikh-Token'] = window.activeSheikhToken;
    return headers;
  }

  function _buildExportUrl(kind) {
    const scope = dtcState.exportScope || 'active';
    const shId = _getActiveSheikhId();
    const qs = new URLSearchParams();
    qs.set('scope', scope);
    if (scope === 'active' && shId) qs.set('active_sheikh_id', String(shId));

    if (kind === 'template') return '/api/export/template/excel';
    if (kind === 'excel') return `/api/export/excel?${qs.toString()}`;
    if (kind === 'sqlite') return '/api/export/backup';
    if (kind === 'json') return `/api/export/json?${qs.toString()}`;
    if (kind === 'csv') return `/api/export/csv?${qs.toString()}`;
    return '';
  }

  function _setView(viewName) {
    const dlg = document.getElementById('dtcDialogBox');
    const vHub = document.getElementById('dtcMainHubView');
    const vPrev = document.getElementById('dtcImportPreviewView');
    const vRes = document.getElementById('dtcImportResultView');
    const btnCommit = document.getElementById('dtcBtnCommitImport');

    if (vHub) vHub.style.display = viewName === 'hub' ? 'block' : 'none';
    if (vPrev) vPrev.style.display = viewName === 'preview' ? 'block' : 'none';
    if (vRes) vRes.style.display = viewName === 'result' ? 'block' : 'none';
    if (btnCommit) btnCommit.style.display = viewName === 'preview' ? 'inline-flex' : 'none';
    if (dlg) {
      dlg.classList.toggle('dtc-dialog-compact', viewName === 'hub');
      dlg.classList.toggle('dtc-dialog-wide', viewName !== 'hub');
    }
  }

  async function _populateSheikhSelect() {
    const sel = document.getElementById('dtcTargetSheikhSelect');
    if (!sel) return;
    sel.innerHTML = '<option value="">جاري قراءة المقرئين...</option>';
    try {
      const res = await fetch('/api/sheikhs');
      const list = await res.json();
      dtcState.sheikhsList = Array.isArray(list) ? list : [];
      const activeId = _getActiveSheikhId();
      if (!dtcState.sheikhsList.length) {
        sel.innerHTML = '<option value="">-- لا يوجد مقرئ مفعّل --</option>';
        _refreshActiveSheikhGate();
        return;
      }
      const opts = ['<option value="">-- يرجى تفعيل المقرئ أولاً --</option>'].concat(
        dtcState.sheikhsList.map((sh) => {
          const selected = activeId && Number(sh.id) === Number(activeId) ? ' selected' : '';
          return `<option value="${sh.id}"${selected}>${_esc(sh.name)}</option>`;
        })
      );
      sel.innerHTML = opts.join('');
    } catch (e) {
      sel.innerHTML = '<option value="">تعذر قراءة قائمة المقرئين</option>';
    }
    _refreshActiveSheikhGate();
  }

  // ================= فتح وإغلاق النافذة =================
  window.openDataTransferCenterModal = function () {
    if (typeof window.closeNavSettingsMenu === 'function') {
      window.closeNavSettingsMenu();
    }
    const modal = document.getElementById('dataTransferCenterModal');
    if (!modal) return;
    modal.style.display = 'flex';
    const fb = document.getElementById('dtcFallbackExportBar');
    if (fb) fb.style.display = 'none';
    _setView('hub');
    _refreshActiveSheikhGate();
    dtcState.sheikhsReadyPromise = _populateSheikhSelect();
  };

  window.closeDataTransferCenterModal = function () {
    const modal = document.getElementById('dataTransferCenterModal');
    if (modal) modal.style.display = 'none';
  };

  window.dtcBackToMainHub = function () {
    dtcState.selectedFile = null;
    dtcState.selectedFileBase64 = null;
    dtcState.sessionToken = null;
    dtcState.previewData = null;
    dtcState.currentMapping = {};
    const inp = document.getElementById('dtcImportFileInput');
    if (inp) inp.value = '';
    _setView('hub');
  };

  window.dtcSetExportScope = function (scope) {
    dtcState.exportScope = scope === 'all' ? 'all' : 'active';
    const btnA = document.getElementById('dtcScopeBtnActive');
    const btnAll = document.getElementById('dtcScopeBtnAll');
    if (btnA) btnA.classList.toggle('active', dtcState.exportScope === 'active');
    if (btnAll) btnAll.classList.toggle('active', dtcState.exportScope === 'all');
  };

  // ================= القسم العلوي: التصدير عبر نافذة ويندوز الأصلية (Save As) =================
  window.dtcExportSaveAs = async function () {
    if (dtcState.isBusy) return;

    // إذا كان المتصفح/البيئة لا تدعم showSaveFilePicker (مثل أندرويد)، نظهر شريط الصيغ البديل بهدوء
    if (typeof window.showSaveFilePicker !== 'function') {
      const fb = document.getElementById('dtcFallbackExportBar');
      if (fb) fb.style.display = fb.style.display === 'none' ? 'flex' : 'none';
      return;
    }

    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: `مقرأة_التبيان_${_todayIso()}.xlsx`,
        types: [
          {
            description: 'Excel Workbook — تصدير شامل (8 أوراق) (*.xlsx)',
            accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] },
          },
          {
            description: 'SQLite Database — قاعدة بيانات كاملة (*.db)',
            accept: { 'application/x-sqlite3': ['.db'] },
          },
          {
            description: 'JSON Data — ملف هرمي كامل (*.json)',
            accept: { 'application/json': ['.json'] },
          },
          {
            description: 'CSV UTF-8 — جدول متوافق (*.csv)',
            accept: { 'text/csv': ['.csv'] },
          },
        ],
      });

      const fname = String(handle.name || '').toLowerCase();
      let kind = 'excel';
      if (fname.endsWith('.db')) kind = 'sqlite';
      else if (fname.endsWith('.json')) kind = 'json';
      else if (fname.endsWith('.csv')) kind = 'csv';

      const btn = document.getElementById('dtcBtnExportSaveAs');
      dtcState.isBusy = true;
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span>⏳</span><span>جارٍ تجهيز وحفظ الملف...</span>';
      }

      const url = _buildExportUrl(kind);
      const resp = await fetch(url, { headers: _getAuthHeaders(false) });
      if (!resp.ok) throw new Error('تعذر توليد ملف التصدير من الخادم.');
      const blob = await resp.blob();

      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();

      if (typeof window.showToast === 'function') {
        window.showToast(`تم تصدير وحفظ الملف بنجاح: ${handle.name}`, 'success');
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return; // ألغى المستخدم نافذة الحفظ
      if (typeof window.tibyanAlert === 'function') {
        window.tibyanAlert(err.message || 'تعذر حفظ ملف التصدير.', { title: 'تعذر التصدير', tone: 'danger' });
      }
    } finally {
      dtcState.isBusy = false;
      const btn = document.getElementById('dtcBtnExportSaveAs');
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<span>💾</span><span>تصدير البيانات (حفظ باسم...)</span>';
      }
    }
  };

  window.dtcSaveSmartTemplate = async function () {
    if (dtcState.isBusy) return;
    if (typeof window.showSaveFilePicker !== 'function') {
      window.dtcDirectExport('template');
      return;
    }

    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: 'قالب_إكسل_التبيان_الذكي.xlsx',
        types: [
          {
            description: 'قالب إكسل التبيان الذكي (*.xlsx)',
            accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] },
          },
        ],
      });

      dtcState.isBusy = true;
      const resp = await fetch('/api/export/template/excel', { headers: _getAuthHeaders(false) });
      if (!resp.ok) throw new Error('تعذر تجهيز قالب إكسل الذكي.');
      const blob = await resp.blob();

      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();

      if (typeof window.showToast === 'function') {
        window.showToast(`تم حفظ القالب الذكي بنجاح: ${handle.name}`, 'success');
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      if (typeof window.tibyanAlert === 'function') {
        window.tibyanAlert(err.message || 'تعذر حفظ القالب الذكي.', { title: 'تنبيه', tone: 'danger' });
      }
    } finally {
      dtcState.isBusy = false;
    }
  };

  window.dtcDirectExport = function (kind) {
    const url = _buildExportUrl(kind);
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = '';
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (typeof window.showToast === 'function') {
      window.showToast('تم بدء حفظ الملف بنجاح', 'success');
    }
  };

  // ================= القسم السفلي: الاستيراد عبر نافذة ويندوز الأصلية (Open) =================
  window.dtcOpenImportFile = async function () {
    if (dtcState.isBusy) return;
    if (dtcState.sheikhsReadyPromise) {
      try { await dtcState.sheikhsReadyPromise; } catch (_) {}
    }
    if (!_getActiveSheikhId()) {
      if (typeof window.tibyanAlert === 'function') {
        window.tibyanAlert('يجب تفعيل المقرئ من الشاشة الرئيسية أولاً قبل بدء الاستيراد لضمان نزول المعلومات تحت المقرئ الصحيح.', { title: 'تفعيل المقرئ إلزامي', tone: 'warning' });
      }
      return;
    }

    if (typeof window.showOpenFilePicker === 'function') {
      try {
        const [handle] = await window.showOpenFilePicker({
          multiple: false,
          types: [
            {
              description: 'جميع ملفات التبيان المدعومة (*.xlsx;*.xlsm;*.csv;*.json;*.db)',
              accept: {
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
                'application/vnd.ms-excel.sheet.macroEnabled.12': ['.xlsm'],
                'text/csv': ['.csv'],
                'application/json': ['.json'],
                'application/x-sqlite3': ['.db'],
              },
            },
            {
              description: 'Excel Workbook (*.xlsx;*.xlsm)',
              accept: {
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
                'application/vnd.ms-excel.sheet.macroEnabled.12': ['.xlsm'],
              },
            },
            {
              description: 'SQLite Database (*.db)',
              accept: { 'application/x-sqlite3': ['.db'] },
            },
            {
              description: 'JSON Data (*.json)',
              accept: { 'application/json': ['.json'] },
            },
            {
              description: 'CSV File (*.csv)',
              accept: { 'text/csv': ['.csv'] },
            },
          ],
        });
        if (!handle) return;
        const file = await handle.getFile();
        await _handlePickedImportFile(file);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        // في حال عدم توفر showOpenFilePicker نرجع للمنتقي القياسي
      }
    }

    const inp = document.getElementById('dtcImportFileInput');
    if (inp) {
      inp.value = '';
      inp.click();
    }
  };

  window.dtcOnFallbackFilePicked = async function (inputEl) {
    const file = inputEl && inputEl.files && inputEl.files[0];
    if (file) {
      await _handlePickedImportFile(file);
    }
  };

  function _readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        const b64 = res.includes(',') ? res.split(',', 2)[1] : res;
        resolve(b64);
      };
      reader.onerror = () => reject(new Error('تعذر قراءة الملف من الجهاز.'));
      reader.readAsDataURL(file);
    });
  }

  async function _handlePickedImportFile(file) {
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!['xlsx', 'xlsm', 'csv', 'json', 'db'].includes(ext)) {
      if (typeof window.tibyanAlert === 'function') {
        window.tibyanAlert('صيغة الملف غير مدعومة. الصيغ المدعومة هي: Excel (.xlsx / .xlsm)، CSV (.csv)، JSON (.json)، SQLite (.db).', { title: 'تنبيه صيغة الملف', tone: 'warning' });
      }
      return;
    }
    if (file.size > 35 * 1024 * 1024) {
      if (typeof window.tibyanAlert === 'function') {
        window.tibyanAlert('حجم الملف يتجاوز الحد الأقصى المسموح به (35 ميجابايت).', { title: 'الملف كبير جداً', tone: 'warning' });
      }
      return;
    }

    dtcState.selectedFile = file;
    dtcState.selectedFileBase64 = null;

    const sqWrap = document.getElementById('dtcSqliteModeWrap');
    if (sqWrap) sqWrap.style.display = ext === 'db' ? 'flex' : 'none';

    await _runPreview(null);
  }

  async function _runPreview(sheetNameOverride) {
    if (!dtcState.selectedFile || dtcState.isBusy) return;
    const btn = document.getElementById('dtcBtnOpenImport');
    dtcState.isBusy = true;
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span>⏳</span><span>جارٍ فحص الملف وتحليل البيانات...</span>';
    }

    try {
      if (dtcState.sheikhsReadyPromise) {
        try { await dtcState.sheikhsReadyPromise; } catch (_) {}
      }
      if (!dtcState.selectedFileBase64) {
        dtcState.selectedFileBase64 = await _readFileAsBase64(dtcState.selectedFile);
      }
      const sheikhSel = document.getElementById('dtcTargetSheikhSelect');
      const targetSheikhId = (sheikhSel && sheikhSel.value ? Number(sheikhSel.value) : null) || _getActiveSheikhId();

      const resp = await fetch('/api/import/preview', {
        method: 'POST',
        headers: _getAuthHeaders(true),
        body: JSON.stringify({
          filename: dtcState.selectedFile.name,
          content_base64: dtcState.selectedFileBase64,
          target_sheikh_id: targetSheikhId,
          sheet_name: sheetNameOverride || null,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.detail || 'تعذر تحليل الملف.');

      dtcState.sessionToken = data.session_token;
      dtcState.previewData = data;
      dtcState.currentMapping = Object.assign({}, data.mapping || {});
      _renderPreviewView(data, false);
      _setView('preview');
    } catch (err) {
      if (typeof window.tibyanAlert === 'function') {
        window.tibyanAlert(err.message || 'تعذر تحليل الملف.', { title: 'تعذر المعاينة', tone: 'danger' });
      }
    } finally {
      dtcState.isBusy = false;
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<span>📂</span><span>استيراد بيانات من ملف...</span>';
      }
    }
  }

  window.dtcOnSheetChanged = function (sheetName) {
    if (sheetName) _runPreview(sheetName);
  };

  window.dtcOnTargetSheikhChanged = async function () {
    if (!dtcState.sessionToken || dtcState.isBusy) return;
    if (dtcState.previewData && (dtcState.previewData.format === 'xlsx' || dtcState.previewData.format === 'csv')) {
      await window.dtcOnMappingChanged(null, null);
    }
  };

  window.dtcOnMappingChanged = async function (colIdx, newField) {
    if (!dtcState.sessionToken || dtcState.isBusy) return;
    if (colIdx !== null && colIdx !== undefined) {
      dtcState.currentMapping[String(colIdx)] = newField;
    }
    dtcState.isBusy = true;
    try {
      const sheikhSel = document.getElementById('dtcTargetSheikhSelect');
      const targetSheikhId = sheikhSel && sheikhSel.value ? Number(sheikhSel.value) : _getActiveSheikhId();
      const resp = await fetch('/api/import/remap', {
        method: 'POST',
        headers: _getAuthHeaders(true),
        body: JSON.stringify({
          session_token: dtcState.sessionToken,
          mapping: dtcState.currentMapping,
          target_sheikh_id: targetSheikhId,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.detail || 'تعذر تحديث المطابقة.');
      dtcState.previewData = data;
      dtcState.currentMapping = Object.assign({}, data.mapping || {});
      _renderPreviewView(data, true);
    } catch (err) {
      if (typeof window.tibyanAlert === 'function') {
        window.tibyanAlert(err.message, { title: 'خطأ في المطابقة', tone: 'warning' });
      }
    } finally {
      dtcState.isBusy = false;
    }
  };

  function _buildResolutionSelectHtml(resKey, matchedId, candidates, existingStudents, suggestedAction) {
    const candIds = new Set();
    const opts = [];
    const defaultVal = suggestedAction === 'skip' ? 'skip' : (matchedId ? String(matchedId) : 'new');

    opts.push(`<option value="new"${defaultVal === 'new' ? ' selected' : ''}>➕ إنشاء كطالب جديد</option>`);
    opts.push(`<option value="skip"${defaultVal === 'skip' ? ' selected' : ''}>⏭️ تجاهل هذا الطالب (عدم استيراده)</option>`);

    if (Array.isArray(candidates) && candidates.length) {
      candidates.forEach((c) => {
        candIds.add(Number(c.id));
        const nick = c.nickname ? ` (${c.nickname})` : '';
        const pct = Math.round((c.score || 0) * 100);
        const sel = String(c.id) === defaultVal ? ' selected' : '';
        const archTag = c.is_archived ? ' [مطوي القيد في الأرشيف]' : '';
        const prefix = c.is_archived ? '🔄 إعادة قيد وربط بـ:' : '⭐ ربط بـ:';
        opts.push(`<option value="${c.id}"${sel}>${prefix} ${_esc(c.name)}${_esc(nick)}${archTag} — ${_esc(c.reason)} (${pct}%)</option>`);
      });
    }

    if (Array.isArray(existingStudents) && existingStudents.length) {
      existingStudents.forEach((ex) => {
        if (candIds.has(Number(ex.id))) return;
        const nick = ex.nickname ? ` (${ex.nickname})` : '';
        const sel = String(ex.id) === defaultVal ? ' selected' : '';
        const archTag = ex.is_archived ? ' [مطوي القيد في الأرشيف]' : '';
        const prefix = ex.is_archived ? '🔄 إعادة قيد وربط بـ:' : '🔗 ربط بـ:';
        opts.push(`<option value="${ex.id}"${sel}>${prefix} ${_esc(ex.name)}${_esc(nick)}${archTag}</option>`);
      });
    }

    return `<select class="form-input dtc-res-select" data-res-key="${_esc(resKey)}">${opts.join('')}</select>`;
  }

  function _syncSqliteModeVisibility() {
    const data = dtcState.previewData;
    const secBar = document.getElementById('dtcSelectiveImportBar');
    const sqSel = document.getElementById('dtcSqliteModeSelect');
    const stuListWrap = document.getElementById('dtcSqliteStudentsMatchWrap');
    const isFull = data && data.format === 'sqlite' && sqSel && sqSel.value === 'full_restore';
    if (secBar && data && data.format === 'sqlite') {
      secBar.style.display = isFull ? 'none' : 'flex';
    }
    if (stuListWrap) {
      stuListWrap.style.display = isFull ? 'none' : 'block';
    }
  }

  window.dtcOnSqliteModeChanged = function () {
    _syncSqliteModeVisibility();
  };

  window.dtcToggleAllSqliteStudents = function (checked) {
    document.querySelectorAll('.dtc-sqlite-stu-chk').forEach((el) => {
      el.checked = !!checked;
    });
    const cntEl = document.getElementById('dtcSqliteSelectedCount');
    if (cntEl) {
      cntEl.textContent = String(document.querySelectorAll('.dtc-sqlite-stu-chk:checked').length);
    }
  };

  function _renderPreviewView(data, keepMappingOpen) {
    const secBar = document.getElementById('dtcSelectiveImportBar');
    const secSessImpWrap = document.getElementById('dtcSecSessionsImpWrap');
    const secSessRtWrap = document.getElementById('dtcSecSessionsRoutineWrap');
    const secSessImpChk = document.getElementById('dtcSecSessionsImportant');
    const secSessRtChk = document.getElementById('dtcSecSessionsRoutine');
    const secAppWrap = document.getElementById('dtcSecAppointmentsWrap');
    const sqSel = document.getElementById('dtcSqliteModeSelect');
    const isFullSqlite = data.format === 'sqlite' && sqSel && sqSel.value === 'full_restore';
    const hasSessions = (data.format === 'logbook' || data.format === 'json' || data.format === 'sqlite');
    if (secBar) secBar.style.display = isFullSqlite ? 'none' : 'flex';
    if (secSessImpWrap) secSessImpWrap.style.display = hasSessions ? 'inline-flex' : 'none';
    if (secSessRtWrap) secSessRtWrap.style.display = hasSessions ? 'inline-flex' : 'none';
    if (secAppWrap) secAppWrap.style.display = (data.format === 'sqlite') ? 'inline-flex' : 'none';
    // الضبط الافتراضي الذكي: جلسات الملاحظات والمعالم محدّدة، والجلسات العادية غير محدّدة افتراضياً
    if (!keepMappingOpen) {
      if (secSessImpChk) secSessImpChk.checked = true;
      if (secSessRtChk) secSessRtChk.checked = false;
    }
    const _setCnt = (id, val) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = (typeof val === 'number' && !Number.isNaN(val)) ? `(${val})` : '';
    };
    if (data.format === 'sqlite' || data.format === 'json') {
      const sm = data.summary || {};
      _setCnt('dtcCntProfile', sm.students || 0);
      _setCnt('dtcCntKhatmahs', sm.student_khatmahs ?? sm.khatmahs ?? 0);
      _setCnt('dtcCntIjazahs', sm.ijazahs || 0);
      _setCnt('dtcCntSessImp', sm.sessions_important ?? sm.sessions ?? 0);
      _setCnt('dtcCntSessRoutine', sm.sessions_routine ?? 0);
      _setCnt('dtcCntAppointments', sm.reading_appointments || 0);
    } else if (data.format === 'logbook') {
      const lc = data.counts || {};
      _setCnt('dtcCntProfile', lc.total || 0);
      _setCnt('dtcCntKhatmahs', (lc.events_high || 0) + (lc.events_review || 0));
      _setCnt('dtcCntIjazahs', null);
      _setCnt('dtcCntSessImp', lc.sessions_important ?? 0);
      _setCnt('dtcCntSessRoutine', lc.sessions_routine ?? 0);
    } else {
      const tc = data.counts || {};
      _setCnt('dtcCntProfile', tc.total || 0);
      _setCnt('dtcCntKhatmahs', null);
      _setCnt('dtcCntIjazahs', null);
      _setCnt('dtcCntSessImp', null);
      _setCnt('dtcCntSessRoutine', null);
    }
    const fnameEl = document.getElementById('dtcPreviewFilename');
    const fmtBadge = document.getElementById('dtcPreviewFormatBadge');
    const tplBadge = document.getElementById('dtcPreviewTemplateBadge');
    const sheetWrap = document.getElementById('dtcSheetSelectorWrap');
    const sheetSel = document.getElementById('dtcSheetSelect');
    const statsBar = document.getElementById('dtcPreviewStatsBar');
    const mapDetails = document.getElementById('dtcColumnMappingDetails');
    const mapGrid = document.getElementById('dtcColumnMappingGrid');
    const contentArea = document.getElementById('dtcPreviewContentArea');

    if (fnameEl) fnameEl.textContent = data.filename || '—';
    if (fmtBadge) {
      const isLb = data.format === 'logbook';
      fmtBadge.textContent = isLb ? (data.archetype_label || 'دفتر إقراء متعدد الأوراق') : String(data.format || '').toUpperCase();
      fmtBadge.className = `dtc-format-badge badge-${(data.format === 'xlsx' || isLb) ? 'excel' : data.format}`;
    }
    if (tplBadge) tplBadge.style.display = data.is_tibyan_template ? 'inline-flex' : 'none';

    if (sheetWrap && sheetSel) {
      if (data.format === 'xlsx' && Array.isArray(data.sheets) && data.sheets.length > 1) {
        sheetWrap.style.display = 'flex';
        sheetSel.innerHTML = data.sheets
          .map((s) => `<option value="${_esc(s)}"${s === data.active_sheet ? ' selected' : ''}>${_esc(s)}</option>`)
          .join('');
      } else {
        sheetWrap.style.display = 'none';
      }
    }

    const c = data.counts || {};
    if (statsBar) {
      if (data.format === 'logbook') {
        statsBar.innerHTML = `
          <div class="dtc-stat-pill pill-total"><span>الطلاب</span><strong>${c.total || 0}</strong></div>
          <div class="dtc-stat-pill pill-ready"><span>📝 الجلسات</span><strong>${c.sessions || 0}</strong></div>
          <div class="dtc-stat-pill pill-ready"><span>🟢 أحداث عالية الثقة</span><strong>${c.events_high || 0}</strong></div>
          <div class="dtc-stat-pill pill-dup"><span>🟡 مراجعة</span><strong>${c.events_review || 0}</strong></div>
          <div class="dtc-stat-pill pill-err"><span>🔴 محجوبة بنفي</span><strong>${c.events_blocked || 0}</strong></div>
        `;
      } else {
        statsBar.innerHTML = `
          <div class="dtc-stat-pill pill-total"><span>الإجمالي</span><strong>${c.total || 0}</strong></div>
          <div class="dtc-stat-pill pill-ready"><span>🟢 جديد وجاهز</span><strong>${c.ready || 0}</strong></div>
          <div class="dtc-stat-pill pill-dup"><span>🟡 موجود مسبقاً / تنبيه</span><strong>${(c.duplicate || 0) + (c.warning || 0)}</strong></div>
          <div class="dtc-stat-pill pill-err"><span>🔴 أخطاء (ستُتخطى)</span><strong>${c.error || 0}</strong></div>
        `;
      }
    }

    if (mapDetails && mapGrid) {
      if ((data.format === 'xlsx' || data.format === 'csv') && Array.isArray(data.headers)) {
        mapDetails.style.display = 'block';
        if (!keepMappingOpen) mapDetails.open = !data.is_tibyan_template;
        const fields = data.canonical_fields || {};
        const mapping = data.mapping || {};
        mapGrid.innerHTML = data.headers
          .map((hdr, idx) => {
            const cur = mapping[String(idx)] || '';
            const opts = Object.entries(fields)
              .map(([k, lbl]) => `<option value="${_esc(k)}"${k === cur ? ' selected' : ''}>${_esc(lbl)}</option>`)
              .join('');
            return `
              <div class="dtc-map-item">
                <label class="dtc-map-col-name" title="${_esc(hdr)}">${_esc(hdr || `عمود ${idx + 1}`)}</label>
                <select class="form-input dtc-map-select" onchange="dtcOnMappingChanged(${idx}, this.value)">
                  <option value="">— تجاهل هذا العمود —</option>
                  ${opts}
                </select>
              </div>
            `;
          })
          .join('');
      } else {
        mapDetails.style.display = 'none';
      }
    }

    if (!contentArea) return;
    const existingList = data.existing_students || [];
    if (data.format === 'logbook') {
      const students = data.students || [];
      const skipped = data.skipped_sheets || [];
      const skippedHtml = skipped.length
        ? `<div class="dtc-skipped-bar"><strong>أوراق تُخطّيت تلقائياً (${skipped.length}):</strong> ${skipped.map((s) => `<span class="dtc-skipped-chip">${_esc(s.sheet)} — ${_esc(s.reason)}</span>`).join(' ')}</div>`
        : '';

      const cardsHtml = students.map((st, idx) => {
        const evs = st.events || [];
        const highCnt = evs.filter((e) => e.confidence === 'high').length;
        const revCnt = evs.filter((e) => e.confidence === 'review').length;
        const blkCnt = evs.filter((e) => e.confidence === 'blocked').length;
        const multiTag = st.is_multi_sheet_same_name ? '<span class="dtc-qiraat-chip" style="background:rgba(234,179,8,0.18);color:#92400e;">أكثر من ورقة لنفس الاسم</span>' : '';
        const candHint = st.is_archived_match
          ? '<span class="dtc-qiraat-chip" style="background:rgba(239,68,68,0.14);color:#991b1b;">🗂️ موجود في الأرشيف (مطوي القيد — مستبعد تلقائياً)</span>'
          : ((!st.matched_student_id && st.suggested_candidates && st.suggested_candidates.length)
            ? '<span class="dtc-qiraat-chip" style="background:rgba(234,179,8,0.2);color:#854d0e;">⭐ تشابه محتمل مع طالب موجود</span>'
            : '');
        const resSelectHtml = _buildResolutionSelectHtml(st.sheet_name, st.matched_student_id, st.suggested_candidates, existingList, st.suggested_action);

        const evRows = evs.map((ev) => {
          const badge = ev.confidence === 'high'
            ? '<span class="dtc-ev-badge ev-high">🟢 عالية</span>'
            : (ev.confidence === 'review'
              ? '<span class="dtc-ev-badge ev-review">🟡 مراجعة</span>'
              : '<span class="dtc-ev-badge ev-blocked">🔴 محجوب بنفي</span>');
          const chkDisabled = ev.confidence === 'blocked' ? ' disabled' : '';
          const chkAttr = (ev.selected && ev.confidence !== 'blocked') ? ' checked' : '';
          return `
            <label class="dtc-ev-row">
              <input type="checkbox" class="dtc-ev-checkbox" value="${_esc(ev.event_id)}"${chkAttr}${chkDisabled}>
              <div class="dtc-ev-body">
                <div class="dtc-ev-top">
                  <strong>${_esc(ev.label)}</strong>
                  ${badge}
                  <span class="dtc-ev-meta">${_esc(ev.date || 'بلا تاريخ')}${ev.riwayah ? ' • ' + _esc(ev.riwayah) : ''}</span>
                </div>
                <div class="dtc-ev-evidence">«${_esc(ev.evidence)}»</div>
              </div>
            </label>
          `;
        }).join('');

        return `
          <details class="dtc-lb-card"${idx < 3 || revCnt > 0 || blkCnt > 0 ? ' open' : ''}>
            <summary class="dtc-lb-summary">
              <div class="dtc-lb-title">
                <strong>${_esc(st.name)}</strong>
                <span class="dtc-sub-cell" dir="ltr">(${_esc(st.sheet_name)})</span>
                <span class="dtc-qiraat-chip">${_esc(st.riwayah_raw)}</span>
                ${multiTag}${candHint}
              </div>
              <div class="dtc-lb-counters">
                <span>⭐ ${st.important_sessions_count || 0} مهمّة</span>
                <span class="dtc-sub-cell">📝 ${st.routine_sessions_count || 0} عادية</span>
                ${highCnt ? `<span class="dtc-ev-mini ev-high">🟢 ${highCnt}</span>` : ''}
                ${revCnt ? `<span class="dtc-ev-mini ev-review">🟡 ${revCnt}</span>` : ''}
                ${blkCnt ? `<span class="dtc-ev-mini ev-blocked">🔴 ${blkCnt}</span>` : ''}
              </div>
            </summary>
            <div class="dtc-lb-events">
              <div class="dtc-lb-match-row">
                <label>🔗 المقابل في قاعدة بيانات المقرئ المفعّل:</label>
                ${resSelectHtml}
              </div>
              ${evRows || '<div class="dtc-sub-cell">لا توجد أحداث ختمات أو إجازات مستخرجة من عمود الملاحظات لهذه الورقة.</div>'}
            </div>
          </details>
        `;
      }).join('');

      contentArea.innerHTML = `
        ${skippedHtml}
        <div class="dtc-lb-list">${cardsHtml}</div>
      `;
    } else if (data.format === 'xlsx' || data.format === 'csv') {
      const rows = data.preview_rows || [];
      if (!rows.length) {
        contentArea.innerHTML = '<div class="dtc-empty-box">لم يتم العثور على صفوف صالحة للمعاينة. تأكد من مطابقة عمود «اسم الطالب».</div>';
        return;
      }
      const trHtml = rows
        .map((r) => {
          const n = r.normalized || {};
          const stClass = `row-status-${r.status}`;
          const stLabel =
            r.status === 'ready'
              ? '🟢 جديد'
              : r.status === 'duplicate'
              ? '🟡 موجود مسبقاً'
              : r.status === 'warning'
              ? '🟡 تنبيه'
              : '🔴 خطأ';
          const khText = n.has_khatmah
            ? `${_esc(n.khatmah_start_date || '—')} ← ${_esc(n.khatmah_end_date || 'جارية')}`
            : '—';
          const ijText = n.has_ijazah ? `📜 ${_esc(n.ijazah_date || 'نعم')}` : '—';
          const resSelectHtml = _buildResolutionSelectHtml(r.row_key || `row_${r.row_num}`, r.matched_student_id, r.suggested_candidates, existingList);

          return `
            <tr class="${stClass}">
              <td>${r.row_num}</td>
              <td><strong>${_esc(n.name || '—')}</strong>${n.phone ? `<div class="dtc-sub-cell" dir="ltr">${_esc(n.phone)}</div>` : ''}</td>
              <td style="min-width: 210px;">${resSelectHtml}</td>
              <td>
                <span class="dtc-qiraat-chip">${_esc(n.qiraat_type || 'رواية مفردة')}</span>
                <div class="dtc-sub-cell">${_esc(n.target_qiraat || '—')}</div>
              </td>
              <td>${khText}</td>
              <td>${ijText}</td>
              <td><span class="dtc-status-badge ${stClass}">${stLabel}</span></td>
            </tr>
          `;
        })
        .join('');

      contentArea.innerHTML = `
        <div class="dtc-table-wrap">
          <table class="dtc-preview-table">
            <thead>
              <tr>
                <th>الصف</th>
                <th>المستورد من الملف</th>
                <th>المقابل في القاعدة (ربط / جديد / تجاهل)</th>
                <th>التصنيف القرآني</th>
                <th>الختمة</th>
                <th>الإجازة</th>
                <th>الحالة</th>
              </tr>
            </thead>
            <tbody>${trHtml}</tbody>
          </table>
        </div>
        ${(c.total || 0) > rows.length ? `<div class="dtc-preview-footnote">يُعرض أول ${rows.length} صفاً من أصل ${c.total} صفاً للمعاينة السريعة.</div>` : ''}
      `;
    } else if (data.format === 'json' || data.format === 'sqlite') {
      const s = data.summary || {};
      const items = [
        { icon: '👥', label: 'الطلاب', val: s.students || 0 },
        { icon: '📖', label: 'الختمات', val: s.khatmahs || s.student_khatmahs || 0 },
        { icon: '📜', label: 'الإجازات', val: s.ijazahs || 0 },
        { icon: '📝', label: 'الجلسات', val: s.sessions || 0 },
        ...(data.format === 'sqlite' ? [{ icon: '📅', label: 'المواعيد', val: s.reading_appointments || 0 }] : []),
        { icon: '🕌', label: 'المقرئون', val: s.sheikhs || 0 },
      ];

      let sqliteStudentsHtml = '';
      if (data.format === 'sqlite' && Array.isArray(data.preview_students) && data.preview_students.length > 0) {
        const existingList = data.existing_students || [];
        const cardsHtml = data.preview_students.map((st) => {
          const topCand = (st.match_candidates && st.match_candidates[0]) || null;
          const isArch = !!st.is_archived_match;
          const matchBadge = isArch
            ? `<span style="background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; border-radius: 999px; padding: 0.1rem 0.5rem; font-size: 0.75rem; font-weight: 700;">🗂️ مطوي القيد في الأرشيف (مستبعد تلقائياً)</span>`
            : (topCand && topCand.score >= 0.72
              ? `<span style="background: #fef3c7; color: #92400e; border: 1px solid #fde68a; border-radius: 999px; padding: 0.1rem 0.5rem; font-size: 0.75rem; font-weight: 700;">⭐ ${topCand.score >= 0.95 ? 'تطابق بالاسم' : 'تشابه محتمل مع طالب موجود'}</span>`
              : '');
          const matchedId = (st.suggested_action && st.suggested_action !== 'new' && st.suggested_action !== 'skip') ? st.suggested_action : null;
          const resSelect = _buildResolutionSelectHtml(st.res_key, matchedId, st.match_candidates || [], existingList, st.suggested_action);
          const stuCheckedAttr = isArch ? '' : ' checked';
          const khList = Array.isArray(st.khatmahs) ? st.khatmahs : [];
          const ijList = Array.isArray(st.ijazahs) ? st.ijazahs : [];
          const hasSubItems = khList.length > 0 || ijList.length > 0;
          const khItemsHtml = khList.map((kh) => {
            const pathLbl = [kh.qiraat_type, kh.rawi || kh.qari].filter(Boolean).join(' • ') || `ختمة #${kh.khatmah_number || 1}`;
            const statusBadge = kh.with_ijazah
              ? '<span class="dtc-kh-badge badge-ijazah">🏅 أُجيز</span>'
              : (kh.completion_date
                ? '<span class="dtc-kh-badge badge-done">✅ مكتملة دون إجازة</span>'
                : '<span class="dtc-kh-badge badge-prog">⏳ جارية</span>');
            return `
              <label class="dtc-subitem-row">
                <input type="checkbox" class="dtc-sqlite-kh-chk" data-stu-id="${st.source_id}" value="${kh.id}" checked>
                <div class="dtc-subitem-body">
                  <strong>📖 ${_esc(pathLbl)}</strong> ${statusBadge}
                  <div class="dtc-subitem-meta">البداية: ${_esc(kh.start_date || '—')} &nbsp;•&nbsp; النهاية: ${_esc(kh.completion_date || 'لم تنتهِ بعد')}</div>
                </div>
              </label>
            `;
          }).join('');
          const ijItemsHtml = ijList.map((ij) => {
            const ijLbl = [ij.ijazah_type, ij.rawi || ij.qari].filter(Boolean).join(' • ') || 'إجازة بالسند المتصل';
            return `
              <label class="dtc-subitem-row">
                <input type="checkbox" class="dtc-sqlite-ij-chk" data-stu-id="${st.source_id}" value="${ij.id}" checked>
                <div class="dtc-subitem-body">
                  <strong>📜 ${_esc(ijLbl)}</strong>
                  <div class="dtc-subitem-meta">التاريخ: ${_esc(ij.date_obtained || '—')}${ij.certificate_number ? ` &nbsp;•&nbsp; رقم الشهادة: ${_esc(ij.certificate_number)}` : ''}</div>
                </div>
              </label>
            `;
          }).join('');
          const subDetailsHtml = hasSubItems ? `
            <details class="dtc-stu-subdetails">
              <summary class="dtc-stu-subsummary">▾ استعراض وانتقاء الختمات (${khList.length}) والإجازات (${ijList.length})</summary>
              <div class="dtc-stu-sublist">${khItemsHtml}${ijItemsHtml}</div>
            </details>
          ` : '';
          return `
            <div style="border: 1px solid var(--border-default, #e2e8f0); border-radius: 10px; padding: 0.75rem 0.95rem; background: var(--bg-card, #ffffff); margin-bottom: 0.65rem;">
              <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.5rem;">
                <label style="display: inline-flex; align-items: center; gap: 0.45rem; cursor: pointer; font-weight: 800; color: var(--text-primary, #0f172a); font-size: 0.92rem;">
                  <input type="checkbox" class="dtc-sqlite-stu-chk" value="${st.source_id}"${stuCheckedAttr} onchange="const c=document.getElementById('dtcSqliteSelectedCount'); if(c) c.textContent=String(document.querySelectorAll('.dtc-sqlite-stu-chk:checked').length);">
                  <span>${_esc(st.name)}${st.nickname ? ` (${_esc(st.nickname)})` : ''}</span>
                </label>
                <div style="display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; font-size: 0.78rem; color: #475569;">
                  ${matchBadge}
                  <span style="background: #ecfdf5; color: #065f46; padding: 0.12rem 0.45rem; border-radius: 6px;">📖 ${st.khatmahs_count || 0} ختمة</span>
                  <span style="background: #fffbeb; color: #92400e; padding: 0.12rem 0.45rem; border-radius: 6px;">📜 ${st.ijazahs_count || 0} إجازة</span>
                  <span style="background: #eff6ff; color: #1d4ed8; padding: 0.12rem 0.45rem; border-radius: 6px;" title="جلسات فيها ملاحظات أو بداية/نهاية ختمة">⭐ ${st.important_sessions_count || 0} مهمّة</span>
                  <span style="background: #f1f5f9; color: #64748b; padding: 0.12rem 0.45rem; border-radius: 6px;" title="جلسات يومية عادية (مستبعدة افتراضياً)">📝 ${st.routine_sessions_count || 0} عادية</span>
                </div>
              </div>
              <div style="display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap; background: #f8fafc; padding: 0.45rem 0.65rem; border-radius: 8px; border: 1px solid #e2e8f0;">
                <span style="font-size: 0.8rem; font-weight: 700; color: #334155; white-space: nowrap;">🔗 المقابل في قاعدة بيانات المقرئ المفعّل:</span>
                <div style="flex: 1; min-width: 220px;">${resSelect}</div>
              </div>
              ${subDetailsHtml}
            </div>
          `;
        }).join('');

        const initialCheckedCnt = data.preview_students.filter((st) => !st.is_archived_match).length;
        sqliteStudentsHtml = `
          <div id="dtcSqliteStudentsMatchWrap" style="margin-top: 1rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.6rem;">
              <strong style="font-size: 0.9rem; color: var(--text-primary, #0f172a);">👥 اختيار الطلاب ومقابلة الأسماء (<span id="dtcSqliteSelectedCount">${initialCheckedCnt}</span> / ${data.preview_students.length})</strong>
              <div style="display: flex; gap: 0.4rem;">
                <button type="button" class="btn btn-outline btn-sm" onclick="dtcToggleAllSqliteStudents(true)" style="font-size: 0.78rem; padding: 0.2rem 0.6rem;">☑️ تحديد الكل</button>
                <button type="button" class="btn btn-outline btn-sm" onclick="dtcToggleAllSqliteStudents(false)" style="font-size: 0.78rem; padding: 0.2rem 0.6rem;">⬜ إلغاء الكل</button>
              </div>
            </div>
            <div style="max-height: 360px; overflow-y: auto; padding-inline-end: 0.2rem;">
              ${cardsHtml}
            </div>
          </div>
        `;
      }

      contentArea.innerHTML = `
        <div class="dtc-summary-cards">
          ${items
            .map(
              (it) => `
            <div class="dtc-summary-card">
              <span class="dtc-summary-icon">${it.icon}</span>
              <strong class="dtc-summary-val">${it.val}</strong>
              <span class="dtc-summary-lbl">${it.label}</span>
            </div>
          `
            )
            .join('')}
        </div>
        <div class="dtc-safety-note" style="margin-top: 0.85rem;">
          <span>✅</span>
          <span>اجتاز الملف فحص السلامة البنيوية بنجاح (<code>PRAGMA quick_check</code> / JSON). سيأخذ النظام نسخة احتياطية إلزامية قبل الدمج ويحمي كافة البيانات الموجودة.</span>
        </div>
        ${sqliteStudentsHtml}
      `;
      _syncSqliteModeVisibility();
    }
  }

  window.dtcExecuteCommit = async function () {
    if (!dtcState.sessionToken || dtcState.isBusy) return;
    if (dtcState.sheikhsReadyPromise) {
      try { await dtcState.sheikhsReadyPromise; } catch (_) {}
    }

    const dupSel = document.getElementById('dtcDuplicatePolicySelect');
    const sqSel = document.getElementById('dtcSqliteModeSelect');
    const shSel = document.getElementById('dtcTargetSheikhSelect');
    const dupPolicy = dupSel ? dupSel.value : 'merge';
    const sqMode = sqSel ? sqSel.value : 'merge';
    const targetSheikhId = (shSel && shSel.value ? Number(shSel.value) : null) || _getActiveSheikhId();
    const isFullSqliteRestore = dtcState.previewData && dtcState.previewData.format === 'sqlite' && sqMode === 'full_restore';

    if (!isFullSqliteRestore && (!targetSheikhId || targetSheikhId <= 0)) {
      if (typeof window.tibyanAlert === 'function') {
        window.tibyanAlert('يجب تفعيل المقرئ وتحديده قبل اعتماد الاستيراد.', { title: 'تحديد المقرئ إلزامي', tone: 'warning' });
      }
      return;
    }

    if (isFullSqliteRestore) {
      if (typeof window.tibyanConfirm === 'function') {
        const ok = await window.tibyanConfirm(
          'سيتم استبدال قاعدة البيانات الحالية بالملف المرفوع بعد أخذ نسخة احتياطية آمنة تلقائياً. هل تريد المتابعة؟',
          { title: 'تأكيد الاستعادة الكاملة', confirmText: 'نعم، استعادة آمنة', tone: 'danger' }
        );
        if (!ok) return;
      }
    }

    const btn = document.getElementById('dtcBtnCommitImport');
    dtcState.isBusy = true;
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span>⏳</span><span>جارٍ أخذ نسخة الأمان واعتماد البيانات...</span>';
    }

    const secProfile = document.getElementById('dtcSecProfile');
    const secKhatmahs = document.getElementById('dtcSecKhatmahs');
    const secIjazahs = document.getElementById('dtcSecIjazahs');
    const secSessImp = document.getElementById('dtcSecSessionsImportant');
    const secSessRt = document.getElementById('dtcSecSessionsRoutine');
    const secAppointments = document.getElementById('dtcSecAppointments');
    const wantImp = secSessImp ? secSessImp.checked : true;
    const wantRt = secSessRt ? secSessRt.checked : false;
    const sessionMode = wantRt ? 'all' : (wantImp ? 'important_only' : 'none');
    const importSections = {
      profile: secProfile ? secProfile.checked : true,
      khatmahs: secKhatmahs ? secKhatmahs.checked : true,
      ijazahs: secIjazahs ? secIjazahs.checked : true,
      sessions: sessionMode !== 'none',
      appointments: secAppointments ? secAppointments.checked : true,
    };
    const isLogbook = dtcState.previewData && dtcState.previewData.format === 'logbook';
    const isSqliteMerge = dtcState.previewData && dtcState.previewData.format === 'sqlite' && sqMode === 'merge';
    const selectedStudentIds = isSqliteMerge
      ? Array.from(document.querySelectorAll('.dtc-sqlite-stu-chk:checked')).map((el) => Number(el.value)).filter((n) => !Number.isNaN(n))
      : null;
    const allKhBoxes = isSqliteMerge ? document.querySelectorAll('.dtc-sqlite-kh-chk') : [];
    const selectedKhatmahIds = (isSqliteMerge && allKhBoxes.length > 0)
      ? Array.from(document.querySelectorAll('.dtc-sqlite-kh-chk:checked')).map((el) => Number(el.value)).filter((n) => !Number.isNaN(n))
      : null;
    const allIjBoxes = isSqliteMerge ? document.querySelectorAll('.dtc-sqlite-ij-chk') : [];
    const selectedIjazahIds = (isSqliteMerge && allIjBoxes.length > 0)
      ? Array.from(document.querySelectorAll('.dtc-sqlite-ij-chk:checked')).map((el) => Number(el.value)).filter((n) => !Number.isNaN(n))
      : null;
    if (isSqliteMerge && selectedStudentIds && selectedStudentIds.length === 0) {
      dtcState.isBusy = false;
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<span>✅</span><span>اعتماد وتنفيذ الاستيراد (مع نسخة أمان تلقائية)</span>';
      }
      if (typeof window.tibyanAlert === 'function') {
        window.tibyanAlert('يرجى تحديد طالب واحد على الأقل للاستيراد.', { title: 'لم يتم تحديد أي طالب', tone: 'warning' });
      }
      return;
    }
    const selectedEventIds = isLogbook
      ? Array.from(document.querySelectorAll('.dtc-ev-checkbox:checked')).map((el) => el.value)
      : null;
    const studentResolution = {};
    document.querySelectorAll('.dtc-res-select[data-res-key]').forEach((el) => {
      const k = el.getAttribute('data-res-key');
      if (k) studentResolution[k] = el.value;
    });

    try {
      const resp = await fetch('/api/import/commit', {
        method: 'POST',
        headers: _getAuthHeaders(true),
        body: JSON.stringify({
          session_token: dtcState.sessionToken,
          duplicate_policy: dupPolicy,
          sqlite_mode: sqMode,
          target_sheikh_id: targetSheikhId,
          include_sessions: importSections.sessions,
          selected_event_ids: selectedEventIds,
          student_resolution: studentResolution,
          import_sections: importSections,
          selected_student_ids: selectedStudentIds,
          session_mode: sessionMode,
          selected_khatmah_ids: selectedKhatmahIds,
          selected_ijazah_ids: selectedIjazahIds,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.detail || 'فشل تنفيذ الاستيراد.');

      const st = data.stats || {};
      const bkEl = document.getElementById('dtcResultBackupNote');
      if (bkEl) {
        const shTxt = st.target_sheikh_name ? `👤 المقرئ: ${st.target_sheikh_name} (الطلاب الظاهرون حالياً: ${st.verified_visible_students || 0})` : '';
        const bkTxt = st.backup_filename ? `🛡️ نسخة الأمان: ${st.backup_filename}` : '';
        bkEl.textContent = [shTxt, bkTxt].filter(Boolean).join('  •  ');
      }
      const grid = document.getElementById('dtcResultStatsGrid');
      if (grid) {
        grid.innerHTML = `
          <div class="dtc-summary-card"><span class="dtc-summary-icon">👤</span><strong class="dtc-summary-val">${st.students_created || 0}</strong><span class="dtc-summary-lbl">طلاب جدد</span></div>
          <div class="dtc-summary-card"><span class="dtc-summary-icon">🔄</span><strong class="dtc-summary-val">${st.students_updated || 0}</strong><span class="dtc-summary-lbl">طلاب محدّثون</span></div>
          <div class="dtc-summary-card"><span class="dtc-summary-icon">📖</span><strong class="dtc-summary-val">${st.khatmahs_created || 0}</strong><span class="dtc-summary-lbl">ختمات مضافة</span></div>
          <div class="dtc-summary-card"><span class="dtc-summary-icon">📜</span><strong class="dtc-summary-val">${st.ijazahs_created || 0}</strong><span class="dtc-summary-lbl">إجازات مضافة</span></div>
          <div class="dtc-summary-card"><span class="dtc-summary-icon">📝</span><strong class="dtc-summary-val">${st.sessions_created || 0}</strong><span class="dtc-summary-lbl">جلسات مضافة</span></div>
          <div class="dtc-summary-card"><span class="dtc-summary-icon">🛡️</span><strong class="dtc-summary-val">${st.protected_newer || 0}</strong><span class="dtc-summary-lbl">سجلات أحدث محمية</span></div>
          <div class="dtc-summary-card"><span class="dtc-summary-icon">⏭️</span><strong class="dtc-summary-val">${(st.students_skipped || 0) + (st.khatmahs_skipped || 0) + (st.ijazahs_skipped || 0) + (st.sessions_skipped || 0)}</strong><span class="dtc-summary-lbl">مكررات متخطاة</span></div>
        `;
      }

      _setView('result');
      dtcState.sessionToken = null;

      try {
        if (typeof window.loadSheikhs === 'function') await window.loadSheikhs();
        if (typeof window.loadStudents === 'function') await window.loadStudents();
        if (typeof window.loadGlobalStats === 'function') await window.loadGlobalStats();
        if (typeof window.loadIjazahs === 'function') await window.loadIjazahs();
      } catch (_) {}

      if (typeof window.showToast === 'function') {
        window.showToast('تم استيراد البيانات وحفظها بنجاح!', 'success');
      }
    } catch (err) {
      if (typeof window.tibyanAlert === 'function') {
        window.tibyanAlert(err.message || 'حدث خطأ أثناء الاستيراد.', { title: 'تعذر إتمام الاستيراد', tone: 'danger' });
      }
    } finally {
      dtcState.isBusy = false;
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<span>✅</span><span>اعتماد وتنفيذ الاستيراد (مع نسخة أمان تلقائية)</span>';
      }
    }
  };
})();
