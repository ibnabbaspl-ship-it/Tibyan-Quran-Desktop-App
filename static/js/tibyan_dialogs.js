/* ============================================================================
   منظومة حوارات تبيان الموحدة (Tibyan Unified Dialog System)
   بديل عربي هادئ ومتوسط الشاشة بالكامل لنوافذ المتصفح الافتراضية
   (window.confirm / window.alert / window.prompt)
   ============================================================================ */
(function () {
  'use strict';

  const ICONS = {
    archive: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5" rx="1.5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>`,
    confirm: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    warning: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    danger: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
    pin: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
    info: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
    edit: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`
  };

  let dialogQueue = Promise.resolve();

  function _openDialog(config) {
    const run = () => new Promise((resolve) => {
      const mode = config.mode || 'confirm'; // 'confirm' | 'alert' | 'prompt'
      const tone = config.tone || (mode === 'alert' ? 'info' : 'confirm'); // 'confirm' | 'archive' | 'warning' | 'danger' | 'pin' | 'info' | 'edit'
      const title = config.title || (
        mode === 'alert' ? 'تنبيه من المقرأة' :
        mode === 'prompt' ? 'إدخال بيانات' :
        tone === 'archive' ? 'تأكيد الأرشفة وطي القيد' :
        tone === 'danger' ? 'تأكيد الإجراء' :
        'تأكيد العملية'
      );
      const confirmText = config.confirmText || (mode === 'alert' ? 'حسناً' : 'تأكيد');
      const cancelText = config.cancelText || 'إلغاء';
      const iconSvg = ICONS[tone] || ICONS.confirm;

      // Remove any stale instance if present
      const existing = document.getElementById('tibyanUnifiedDialogOverlay');
      if (existing) existing.remove();

      const overlay = document.createElement('div');
      overlay.id = 'tibyanUnifiedDialogOverlay';
      overlay.className = `tibyan-dialog-overlay tibyan-dialog-tone-${tone}`;
      overlay.setAttribute('dir', 'rtl');
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');

      const card = document.createElement('div');
      card.className = 'tibyan-dialog-card';

      // Header
      const header = document.createElement('div');
      header.className = 'tibyan-dialog-header';

      const titleWrap = document.createElement('div');
      titleWrap.className = 'tibyan-dialog-title-wrap';

      const badge = document.createElement('span');
      badge.className = `tibyan-dialog-icon-badge tone-${tone}`;
      badge.innerHTML = iconSvg;

      const titleEl = document.createElement('h3');
      titleEl.className = 'tibyan-dialog-title';
      titleEl.textContent = title;

      titleWrap.appendChild(badge);
      titleWrap.appendChild(titleEl);

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'tibyan-dialog-close';
      closeBtn.setAttribute('aria-label', 'إغلاق');
      closeBtn.textContent = '✕';

      header.appendChild(titleWrap);
      header.appendChild(closeBtn);

      // Body
      const body = document.createElement('div');
      body.className = 'tibyan-dialog-body';

      const msgEl = document.createElement('div');
      msgEl.className = 'tibyan-dialog-message';
      msgEl.textContent = String(config.message || '');
      body.appendChild(msgEl);

      let inputEl = null;
      if (mode === 'prompt') {
        inputEl = document.createElement('input');
        inputEl.type = config.inputType || 'text';
        inputEl.className = 'tibyan-dialog-input';
        inputEl.value = config.defaultValue !== undefined && config.defaultValue !== null ? String(config.defaultValue) : '';
        if (config.placeholder) inputEl.placeholder = config.placeholder;
        if (config.readOnly) inputEl.readOnly = true;
        if (config.inputType === 'password') {
          inputEl.autocomplete = 'off';
          inputEl.style.letterSpacing = '0.18em';
        }
        body.appendChild(inputEl);
      }

      // Footer
      const footer = document.createElement('div');
      footer.className = 'tibyan-dialog-footer';

      const confirmBtn = document.createElement('button');
      confirmBtn.type = 'button';
      confirmBtn.className = `tibyan-dialog-btn tibyan-dialog-btn-primary tone-${tone}`;
      confirmBtn.textContent = confirmText;

      footer.appendChild(confirmBtn);

      let cancelBtn = null;
      if (mode !== 'alert') {
        cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'tibyan-dialog-btn tibyan-dialog-btn-secondary';
        cancelBtn.textContent = cancelText;
        footer.appendChild(cancelBtn);
      }

      card.appendChild(header);
      card.appendChild(body);
      card.appendChild(footer);
      overlay.appendChild(card);
      document.body.appendChild(overlay);

      let settled = false;
      const cleanup = (result) => {
        if (settled) return;
        settled = true;
        document.removeEventListener('keydown', onKeyDown, true);
        overlay.classList.add('closing');
        setTimeout(() => {
          if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
          resolve(result);
        }, 140);
      };

      const handleConfirm = () => {
        if (mode === 'prompt') cleanup(inputEl ? inputEl.value : '');
        else if (mode === 'alert') cleanup(undefined);
        else cleanup(true);
      };

      const handleCancel = () => {
        if (mode === 'prompt') cleanup(null);
        else if (mode === 'alert') cleanup(undefined);
        else cleanup(false);
      };

      const onKeyDown = (ev) => {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          ev.stopPropagation();
          handleCancel();
        } else if (ev.key === 'Enter') {
          if (document.activeElement === cancelBtn) return;
          ev.preventDefault();
          ev.stopPropagation();
          handleConfirm();
        }
      };

      confirmBtn.addEventListener('click', handleConfirm);
      if (cancelBtn) cancelBtn.addEventListener('click', handleCancel);
      closeBtn.addEventListener('click', handleCancel);
      overlay.addEventListener('click', (ev) => {
        if (ev.target === overlay) handleCancel();
      });
      document.addEventListener('keydown', onKeyDown, true);

      // Trigger entrance animation & focus
      requestAnimationFrame(() => {
        overlay.classList.add('open');
        if (inputEl) {
          inputEl.focus();
          if (config.selectAll !== false && inputEl.value) {
            try { inputEl.select(); } catch (_) {}
          }
        } else {
          confirmBtn.focus();
        }
      });
    });

    const next = dialogQueue.then(run, run);
    dialogQueue = next.then(() => {}, () => {});
    return next;
  }

  window.tibyanConfirm = function tibyanConfirm(message, options = {}) {
    return _openDialog({
      mode: 'confirm',
      message,
      title: options.title,
      tone: options.tone || 'confirm',
      confirmText: options.confirmText || 'تأكيد',
      cancelText: options.cancelText || 'إلغاء'
    });
  };

  window.tibyanAlert = function tibyanAlert(message, options = {}) {
    return _openDialog({
      mode: 'alert',
      message,
      title: options.title || 'تنبيه من المقرأة',
      tone: options.tone || 'info',
      confirmText: options.confirmText || 'حسناً'
    });
  };

  window.tibyanPrompt = function tibyanPrompt(message, defaultValue = '', options = {}) {
    return _openDialog({
      mode: 'prompt',
      message,
      defaultValue,
      title: options.title || 'إدخال البيانات',
      tone: options.tone || (options.inputType === 'password' ? 'pin' : 'edit'),
      inputType: options.inputType || 'text',
      placeholder: options.placeholder || '',
      readOnly: !!options.readOnly,
      selectAll: options.selectAll !== false,
      confirmText: options.confirmText || 'حفظ',
      cancelText: options.cancelText || 'إلغاء'
    });
  };
})();
