// -*- coding: utf-8 -*-
/**
 * محرك التدويل وتعدد اللغات لمنظومة مقرأة التبيان (i18n Engine)
 * يدعم العربية (الافتراضية RTL) + الإنجليزية، الفرنسية، السويدية، الصومالية،
 * الإسبانية، الألمانية، التركية، الماليزية، الإندونيسية، والأردية (RTL).
 */
(function () {
  const SUPPORTED_LANGUAGES = [
    { code: 'ar', nativeName: 'العربية', label: 'الافتراضية', flag: '🇸🇦', dir: 'rtl' },
    { code: 'en', nativeName: 'English', label: 'الإنجليزية', flag: '🇬🇧', dir: 'ltr' },
    { code: 'fr', nativeName: 'Français', label: 'الفرنسية', flag: '🇫🇷', dir: 'ltr' },
    { code: 'sv', nativeName: 'Svenska', label: 'السويدية', flag: '🇸🇪', dir: 'ltr' },
    { code: 'so', nativeName: 'Soomaali', label: 'الصومالية', flag: '🇸🇴', dir: 'ltr' },
    { code: 'es', nativeName: 'Español', label: 'الإسبانية', flag: '🇪🇸', dir: 'ltr' },
    { code: 'de', nativeName: 'Deutsch', label: 'الألمانية', flag: '🇩🇪', dir: 'ltr' },
    { code: 'tr', nativeName: 'Türkçe', label: 'التركية', flag: '🇹🇷', dir: 'ltr' },
    { code: 'ms', nativeName: 'Bahasa Melayu', label: 'الماليزية', flag: '🇲🇾', dir: 'ltr' },
    { code: 'id', nativeName: 'Bahasa Indonesia', label: 'الإندونيسية', flag: '🇮🇩', dir: 'ltr' },
    { code: 'ur', nativeName: 'اردو', label: 'الأردية', flag: '🇵🇰', dir: 'rtl' },
  ];

  const i18nCache = {};
  let activeLang = localStorage.getItem('tibyan_lang') || 'ar';
  let pendingSelectedLang = activeLang;

  function getLangMeta(code) {
    return SUPPORTED_LANGUAGES.find(l => l.code === code) || SUPPORTED_LANGUAGES[0];
  }

  async function loadLanguagePack(code) {
    if (i18nCache[code]) return i18nCache[code];
    try {
      const res = await fetch(`/static/i18n/${code}.json`);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      i18nCache[code] = data;
      return data;
    } catch (e) {
      if (code !== 'ar') return loadLanguagePack('ar');
      return {};
    }
  }

  function applyTranslationsToDom(dict) {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key && dict[key]) {
        el.textContent = dict[key];
      }
    });
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
      const key = el.getAttribute('data-i18n-title');
      if (key && dict[key]) {
        el.setAttribute('title', dict[key]);
      }
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key && dict[key]) {
        el.setAttribute('placeholder', dict[key]);
      }
    });
  }

  window.t = function (key, fallback = '') {
    const dict = i18nCache[activeLang] || i18nCache['ar'] || {};
    return dict[key] || fallback || key;
  };

  window.getSupportedLanguages = function () {
    return SUPPORTED_LANGUAGES.slice();
  };

  window.getActiveLanguage = function () {
    return activeLang;
  };

  window.setAppLanguage = async function (langCode, persist = true) {
    const meta = getLangMeta(langCode);
    activeLang = meta.code;
    pendingSelectedLang = meta.code;

    document.documentElement.setAttribute('lang', meta.code);
    document.documentElement.setAttribute('dir', meta.dir);
    document.body.setAttribute('dir', meta.dir);

    const dict = await loadLanguagePack(meta.code);
    applyTranslationsToDom(dict);
    if (typeof window.applySavedCustomBrandingTitle === 'function') {
      window.applySavedCustomBrandingTitle();
    }

    const badgeEl = document.getElementById('settingsCurrentLangBadge');
    if (badgeEl) {
      badgeEl.textContent = `${meta.flag} ${meta.nativeName}`;
    }

    if (persist) {
      localStorage.setItem('tibyan_lang', meta.code);
      localStorage.setItem('tibyan_lang_confirmed', 'true');
    }

    window.dispatchEvent(new CustomEvent('tibyan:lang-changed', {
      detail: { lang: meta.code, dir: meta.dir },
    }));
  };

  function renderLanguageOptionsGrid() {
    const grid = document.getElementById('languagePickerGrid');
    if (!grid) return;
    grid.innerHTML = SUPPORTED_LANGUAGES.map(l => {
      const isSelected = l.code === pendingSelectedLang;
      return `
        <button type="button"
                class="lang-option-card ${isSelected ? 'selected' : ''}"
                data-lang-code="${l.code}"
                onclick="selectLanguageOption('${l.code}')">
          <span class="lang-flag">${l.flag}</span>
          <span class="lang-names">
            <strong class="lang-native">${l.nativeName}</strong>
            <small class="lang-sub">${l.label} • ${l.dir.toUpperCase()}</small>
          </span>
          <span class="lang-check">${isSelected ? '✓' : ''}</span>
        </button>
      `;
    }).join('');
  }

  window.selectLanguageOption = function (code) {
    pendingSelectedLang = getLangMeta(code).code;
    renderLanguageOptionsGrid();
    window.setAppLanguage(pendingSelectedLang, false);
  };

  window.openLanguagePickerModal = function (isFirstRun = false) {
    if (typeof closeNavSettingsMenu === 'function') closeNavSettingsMenu();
    const modal = document.getElementById('languagePickerModal');
    if (!modal) return;
    pendingSelectedLang = activeLang || 'ar';
    renderLanguageOptionsGrid();
    const cancelBtn = document.getElementById('btnCancelLanguagePicker');
    if (cancelBtn) {
      cancelBtn.style.display = isFirstRun ? 'none' : 'inline-flex';
    }
    modal.style.display = 'flex';
  };

  window.closeLanguagePickerModal = function () {
    const modal = document.getElementById('languagePickerModal');
    if (modal) modal.style.display = 'none';
  };

  window.confirmLanguageSelection = async function () {
    await window.setAppLanguage(pendingSelectedLang, true);
    window.closeLanguagePickerModal();
  };

  document.addEventListener('DOMContentLoaded', async function () {
    await window.setAppLanguage(activeLang, false);
    const hasConfirmed = localStorage.getItem('tibyan_lang_confirmed');
    if (!hasConfirmed) {
      setTimeout(() => {
        window.openLanguagePickerModal(true);
      }, 350);
    }
  });
})();
