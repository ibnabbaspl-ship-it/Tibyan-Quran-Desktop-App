/* --- دوال البحث الفوري وعرض الآيات القرآنية الشريفة --- */

function normalizeSurahName(text) {

  if (!text) return '';

  let str = String(text).trim();

  str = str.replace(/^\d+[\s\.\-]+/, '');

  str = str.replace(/^سورة\s+/, '');

  str = str.replace(/[إأآا]/g, 'ا');

  str = str.replace(/[ةه]$/, 'ة');

  str = str.replace(/[\u064B-\u065F\u0670]/g, '');

  return str.trim();

}

function getSurahIndex(surahName) {

  if (!surahName) return -1;

  const raw = String(surahName).trim();

  const surahs = appState.surahs || (appState.surahsInfo ? appState.surahsInfo.map(s => s.name) : []);

  if (!surahs || surahs.length === 0) return -1;

  // 1. Direct raw exact match first across all 114 surahs

  for (let i = 0; i < surahs.length; i++) {

    if (surahs[i] === raw) return i;

  }

  const normInput = normalizeSurahName(raw);

  const normList = surahs.map(s => normalizeSurahName(s));

  // 2. Exact normalized match across all 114 surahs

  for (let i = 0; i < normList.length; i++) {

    if (normList[i] === normInput) return i;

  }

  // 3. Fallback token match ONLY for length >= 3 (never single letter surahs like ص or ق)

  if (normInput.length >= 3) {

    for (let i = 0; i < normList.length; i++) {

      if (normList[i].length >= 3 && (normList[i] === normInput || normList[i].includes(normInput) || normInput.includes(normList[i]))) {

        return i;

      }

    }

  }

  return -1;

}

const QURAN_SURAHS_AYAS_COUNT = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109,
  123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60,
  34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45,
  60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44,
  28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20,
  15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3,
  5, 4, 5, 6
];

function getSurahAyasCount(surahName) {
  if (!surahName) return 0;
  const idx = getSurahIndex(surahName);
  if (idx !== -1) {
    if (appState.surahsInfo && appState.surahsInfo[idx] && appState.surahsInfo[idx].ayas_count) {
      return parseInt(appState.surahsInfo[idx].ayas_count);
    }
    if (idx >= 0 && idx < QURAN_SURAHS_AYAS_COUNT.length) {
      return QURAN_SURAHS_AYAS_COUNT[idx];
    }
  }
  return 0;
}

function filterToSurahOptions(fromSurah) {

  const toSurahSelect = document.getElementById('sessToSurah');

  if (!toSurahSelect) return;

  const fromIdx = getSurahIndex(fromSurah);

  Array.from(toSurahSelect.options).forEach(opt => {

    if (!opt.value) {

      opt.disabled = false;

      return;

    }

    const optIdx = getSurahIndex(opt.value);

    if (fromIdx !== -1 && optIdx < fromIdx) {

      opt.disabled = true;

      opt.style.color = '#a0aec0';

      opt.style.backgroundColor = '#f7fafc';

    } else {

      opt.disabled = false;

      opt.style.color = '';

      opt.style.backgroundColor = '';

    }

  });

  if (toSurahSelect.value) {

    const curToIdx = getSurahIndex(toSurahSelect.value);

    if (fromIdx !== -1 && curToIdx < fromIdx) {

      toSurahSelect.value = '';

      toSurahSelect.dataset.manualSelect = 'false';

      delete toSurahSelect.dataset.autoAdvanced;

    }

  }

}

async function onSurahChanged() {

  const surahSelect = document.getElementById('sessSurah');

  const toSurahSelect = document.getElementById('sessToSurah');

  if (toSurahSelect) {

    toSurahSelect.dataset.manualSelect = 'false';

    toSurahSelect.value = '';

    delete toSurahSelect.dataset.autoAdvanced;

  }

  const fromVerseInput = document.getElementById('sessFromVerse');

  const pageInput = document.getElementById('sessPageNumber');

  const toVerseInput = document.getElementById('sessToVerse');

  const surah = surahSelect ? surahSelect.value : '';

  filterToSurahOptions(surah);

  if (!surah) {

    hideLiveAyahViewer();

    return;

  }

  try {

    const res = await fetch(`/api/quran/lookup?surah=${encodeURIComponent(surah)}`);

    if (res.ok) {

      const data = await res.json();

      if (data.found) {

        if (!fromVerseInput.value) {

          fromVerseInput.value = 1;

        }

        const hasToAyah = toVerseInput && toVerseInput.value && parseInt(toVerseInput.value) > 0;

        if (!hasToAyah && data.start_page && !pageInput.value) {

          pageInput.value = data.start_page;

        }

        onAyahInput();

      }

    }

  } catch (err) {

    console.error('خطأ في استعلام السورة:', err);

  }

}

function onToSurahChanged() {

  const toSurahSelect = document.getElementById('sessToSurah');

  const fromSurah = document.getElementById('sessSurah')?.value;

  if (toSurahSelect) {

    if (toSurahSelect.value && toSurahSelect.value.trim() !== '') {

      toSurahSelect.dataset.manualSelect = 'true';

      delete toSurahSelect.dataset.autoAdvanced;

      if (fromSurah) {

        const fromIdx = getSurahIndex(fromSurah);

        const toIdx = getSurahIndex(toSurahSelect.value);

        if (fromIdx !== -1 && toIdx !== -1 && toIdx < fromIdx) {

          if (typeof showToast === 'function') {

            showToast(`⚠️ تنبيه: سورة النهاية (${toSurahSelect.value}) لا يمكن أن تسبق سورة البداية (${fromSurah}). القراءة تسير للأمام فقط.`, 'warning', 4500);

          }

          toSurahSelect.value = '';

          toSurahSelect.dataset.manualSelect = 'false';

        }

      }

    } else {

      toSurahSelect.dataset.manualSelect = 'false';

      delete toSurahSelect.dataset.autoAdvanced;

    }

  }

  onAyahInput();

}

function onToVerseInput() {

  onAyahInput();

}

let ayahLookupTimeout = null;

function onAyahInput() {

  clearTimeout(ayahLookupTimeout);

  ayahLookupTimeout = setTimeout(async () => {

    const fromSurah = document.getElementById('sessSurah')?.value;

    const fromAyahVal = document.getElementById('sessFromVerse')?.value;

    const toSurahSelect = document.getElementById('sessToSurah');

    const toAyahVal = document.getElementById('sessToVerse')?.value;

    if (!fromSurah || !fromAyahVal) {

      hideLiveAyahViewer();

      return;

    }

    const fromAyah = parseInt(fromAyahVal);

    const toAyah = (toAyahVal && parseInt(toAyahVal) > 0) ? parseInt(toAyahVal) : null;

    const fromSurahIdx = getSurahIndex(fromSurah);

    try {

      // 1. استعلام آية البداية والربع القرآني المرتبط بها

      let startData = null;

      const res = await fetch(`/api/quran/lookup?surah=${encodeURIComponent(fromSurah)}&ayah=${fromAyah}`);

      if (res.ok) {

        startData = await res.json();

        if (startData.found) {

          displayLiveAyah(startData);

        } else {

          hideLiveAyahViewer();

        }

      }

      if (!startData || !startData.found) return;

      // تحديث خيارات سورة النهاية لمنع اختيار سور سابقة

      filterToSurahOptions(fromSurah);

      // 2. تطبيق قانون التلاوة القرآنية أحادية الاتجاه (One-Way Forward Recitation Law):

      const isManual = toSurahSelect && toSurahSelect.dataset.manualSelect === 'true';

      if (toAyah !== null) {

        const fromSurahMax = getSurahAyasCount(fromSurah);

        const surahsList = appState.surahs || (appState.surahsInfo ? appState.surahsInfo.map(s => s.name) : []);

        if (!isManual && toSurahSelect) {

          // الحالة 1: آية النهاية تتجاوز إجمالي عدد آيات سورة البداية (مثل: بدأ الفاتحة 1 وانتهى عند 25)
          // هذا انتقال حتمي للسورة التالية لأن آية 25 مستحيلة الوجود في سورة من 7 آيات!
          if (fromSurahMax > 0 && toAyah > fromSurahMax) {

            if (fromSurahIdx !== -1 && fromSurahIdx + 1 < surahsList.length) {

              const nextSurahName = surahsList[fromSurahIdx + 1];

              const nextSurahMax = getSurahAyasCount(nextSurahName);

              if (toAyah <= nextSurahMax) {

                if (toSurahSelect.value !== nextSurahName) {

                  toSurahSelect.value = nextSurahName;

                  toSurahSelect.dataset.autoAdvanced = 'true';

                  if (typeof showToast === 'function') {

                    showToast(`استئناف التلاوة: تم توجيه سورة النهاية تلقائياً إلى سورة ${nextSurahName} (آية ${toAyah}) لتجاوز عدد آيات سورة ${fromSurah} (${fromSurahMax} آيات)`, 'info', 3500);

                  }

                }

              } else {

                // الآية تتجاوز السورة التالية أيضاً
                if (typeof showToast === 'function') {

                  showToast(`⚠️ تنبيه: الآية (${toAyah}) تتجاوز عدد آيات سورة ${fromSurah} (${fromSurahMax}) وسورة ${nextSurahName} (${nextSurahMax}). يرجى التحقق من الرقم أو اختيار سورة النهاية يدوياً.`, 'warning', 4500);

                }

              }

            }

          }

          // الحالة 2: إذا كانت آية النهاية أقل من آية البداية (مثل: بدأ من الممتحنة 6 واستأنف إلى 5):
          // يستحيل قرآنياً القراءة إلى الخلف؛ هذا استئناف حتمي للسورة التالية!
          else if (toAyah < fromAyah) {

            if (fromSurahIdx !== -1 && fromSurahIdx + 1 < surahsList.length) {

              const nextSurahName = surahsList[fromSurahIdx + 1];

              if (toSurahSelect.value !== nextSurahName) {

                toSurahSelect.value = nextSurahName;

                toSurahSelect.dataset.autoAdvanced = 'true';

                if (typeof showToast === 'function') {

                  showToast(`استئناف التلاوة: تم توجيه سورة النهاية تلقائياً إلى سورة ${nextSurahName} (آية ${toAyah}) التزاماً بمسار القراءة أحادي الاتجاه للأمام`, 'info', 3500);

                }

              }

            }

          }

          // الحالة 3: القراءة ضمن نطاق نفس سورة البداية، فإذا كان النظام قد تقدم تلقائياً نعيده لنفس السورة
          else if (toAyah >= fromAyah && (fromSurahMax === 0 || toAyah <= fromSurahMax)) {

            if (toSurahSelect.dataset.autoAdvanced === 'true') {

              toSurahSelect.value = '';

              delete toSurahSelect.dataset.autoAdvanced;

            }

          }

        } else if (isManual && toSurahSelect && toSurahSelect.value) {

          // في حال الاختيار اليدوي، نتحقق من عدم وجود قراءة عكسية

          const manualToIdx = getSurahIndex(toSurahSelect.value);

          if (manualToIdx !== -1 && manualToIdx < fromSurahIdx) {

            if (typeof showToast === 'function') {

              showToast(`⚠️ تنبيه: سورة النهاية (${toSurahSelect.value}) تسبق سورة البداية (${fromSurah}). القراءة تسير للأمام فقط.`, 'warning', 4500);

            }

            toSurahSelect.value = '';

            toSurahSelect.dataset.manualSelect = 'false';

          } else if (manualToIdx === fromSurahIdx && toAyah < fromAyah) {

            if (typeof showToast === 'function') {

              showToast(`⚠️ تنبيه: آية النهاية (${toAyah}) أقل من آية البداية (${fromAyah}) في نفس سورة ${fromSurah}.`, 'warning', 4500);

            }

          }

        }

      } else {

        // تفريغ آية النهاية

        if (toSurahSelect && toSurahSelect.dataset.autoAdvanced === 'true') {

          toSurahSelect.value = '';

          delete toSurahSelect.dataset.autoAdvanced;

        }

      }

      // 3. تحديد سورة النهاية الفعلية للاستعلام

      let activeToSurah = fromSurah;

      if (toSurahSelect && toSurahSelect.value && toSurahSelect.value.trim() !== '') {

        activeToSurah = toSurahSelect.value.trim();

      }

      // 4. استعلام آية النهاية وتحديث الصفحة والجزء والحزب والربع وبطاقة التقسيم

      if (toAyah !== null) {

        const endRes = await fetch(`/api/quran/lookup?surah=${encodeURIComponent(activeToSurah)}&ayah=${toAyah}`);

        if (endRes.ok) {

          const endData = await endRes.json();

          if (endData.found) {

            const pageInput = document.getElementById('sessPageNumber');

            if (pageInput && endData.page_number) {

              pageInput.value = endData.page_number;

            }

            updateQuranDivisionUI(endData);

            displayLiveAyah(endData);

            return;

          }

        }

      }

      // 5. في حال عدم وجود آية نهاية صالحة، الاعتماد على آية البداية

      const pageInput = document.getElementById('sessPageNumber');

      if (pageInput && startData.page_number) {

        pageInput.value = startData.page_number;

      }

      updateQuranDivisionUI(startData);

    } catch (err) {

      console.error('خطأ في جلب بيانات الآية والتقسيم:', err);

    }

  }, 120);

}

function updateQuranDivisionUI(div) {

  if (!div) return;

  const juzInput = document.getElementById('sessJuzNumber');

  const hizbInput = document.getElementById('sessHizbNumber');

  const rubInput = document.getElementById('sessRubNumber');

  const rubOverallInput = document.getElementById('sessRubOverallNumber');

  const card = document.getElementById('quranDivisionIndicatorBox');

  if (juzInput && div.juz_number) juzInput.value = div.juz_number;

  if (hizbInput && div.hizb_number) hizbInput.value = div.hizb_number;

  const rInHizb = div.rub_in_hizb || div.rub_number || 1;

  if (rubInput) rubInput.value = rInHizb;

  if (rubOverallInput && div.rub_overall) rubOverallInput.value = div.rub_overall;

  if (card && div.juz_number) {

    card.style.display = 'block';

    const divJuz = document.getElementById('divJuzPill');

    const divHizb = document.getElementById('divHizbPill');

    const divRub = document.getElementById('divRubPill');

    const divJuzRub = document.getElementById('divJuzRubPill');

    const divOverall = document.getElementById('divOverallPill');

    const divText = document.getElementById('divStartTextDisplay');

    const divLoc = document.getElementById('divStartLocDisplay');

    if (divJuz) divJuz.textContent = `الجزء ${div.juz_number}`;

    if (divHizb) divHizb.textContent = `الحزب ${div.hizb_number}`;

    if (divRub) divRub.textContent = div.rub_in_hizb_label ? `${div.rub_in_hizb_label}` : `الربع ${rInHizb} من الحزب`;

    if (divJuzRub) divJuzRub.textContent = div.rub_in_juz ? `الربع ${div.rub_in_juz} من الجزء` : '';

    if (divOverall) divOverall.textContent = div.rub_overall ? `الربع ${div.rub_overall} عام` : '';

    const divRuku = document.getElementById('divRukuPill');
    if (divRuku) {
      if (div.ruku_number) {
        divRuku.textContent = div.is_ruku_end
          ? `ع الركوع ${div.surah_ruku_number} • نهاية ركوع`
          : `ع الركوع ${div.surah_ruku_number} (${div.ruku_number} عام)`;
        divRuku.style.display = 'inline-flex';
      } else {
        divRuku.style.display = 'none';
      }
    }

    if (divText) divText.textContent = `۞ ${div.rub_start_text || div.start_text || '...'}`;

    if (divLoc) {

      const sRef = div.rub_surah_name || div.surah_name || '';

      const aRef = div.rub_start_ayah || div.start_ayah || '';

      const pRef = div.rub_start_page || div.start_page || '';

      divLoc.textContent = sRef ? `([سورة ${sRef}: ${aRef}] - ص ${pRef})` : '';

    }

  }

}

async function onPageChanged() {

  const pageInput = document.getElementById('sessPageNumber');

  const page = parseInt(pageInput.value);

  if (!page || page < 1 || page > 604) {

    return;

  }

  try {

    const res = await fetch(`/api/quran/lookup?page=${page}`);

    if (res.ok) {

      const data = await res.json();

      if (data.found && data.first_ayah) {

        const first = data.first_ayah;

        const surahSelect = document.getElementById('sessSurah');

        const fromVerseInput = document.getElementById('sessFromVerse');

        if (surahSelect) surahSelect.value = first.surah_name;

        if (fromVerseInput) fromVerseInput.value = first.ayah_number;

        const toVerseInput = document.getElementById('sessToVerse');

        if (toVerseInput) toVerseInput.value = '';

        const rubOverallInput = document.getElementById('sessRubOverallNumber');

        if (rubOverallInput && first.rub_overall) rubOverallInput.value = first.rub_overall;

        displayLiveAyah(first);

        updateQuranDivisionUI(first);

      }

    }

  } catch (err) {

    console.error('خطأ في استعلام الصفحة:', err);

  }

}

let pageInputTimeout = null;

function onPageInput() {

  clearTimeout(pageInputTimeout);

  pageInputTimeout = setTimeout(() => {

    const pageVal = parseInt(document.getElementById('sessPageNumber')?.value);

    if (pageVal && pageVal >= 1 && pageVal <= 604) {

      onPageChanged();

    }

  }, 250);

}

async function onJuzInput() {

  const juzVal = parseInt(document.getElementById('sessJuzNumber')?.value);

  if (juzVal && juzVal >= 1 && juzVal <= 30) {

    try {

      const res = await fetch('/api/quran/divisions/juzs');

      if (res.ok) {

        const juzs = await res.json();

        const juzData = juzs.find(j => j.juz_number === juzVal);

        if (juzData) {

          const pageInput = document.getElementById('sessPageNumber');

          const hizbInput = document.getElementById('sessHizbNumber');

          const rubInput = document.getElementById('sessRubNumber');

          const surahSelect = document.getElementById('sessSurah');

          const fromVerseInput = document.getElementById('sessFromVerse');

          if (pageInput) pageInput.value = juzData.start_page;

          if (hizbInput) hizbInput.value = (juzVal - 1) * 2 + 1;

          if (rubInput) rubInput.value = 1;

          if (surahSelect) surahSelect.value = juzData.start_surah_name;

          if (fromVerseInput) fromVerseInput.value = juzData.start_ayah;

          const toVerseInput = document.getElementById('sessToVerse');

          if (toVerseInput) toVerseInput.value = '';

          const rubOverallInput = document.getElementById('sessRubOverallNumber');

          if (rubOverallInput) rubOverallInput.value = (juzVal - 1) * 8 + 1;

          onAyahInput();

        }

      }

    } catch (e) {

      console.error(e);

    }

  }

}

function onJuzChanged() {

  onJuzInput();

}

async function onHizbInput() {

  const hizbVal = parseInt(document.getElementById('sessHizbNumber')?.value);

  if (hizbVal && hizbVal >= 1 && hizbVal <= 60) {

    try {

      const res = await fetch('/api/quran/divisions/ahzab');

      if (res.ok) {

        const ahzab = await res.json();

        const hizbData = ahzab.find(h => h.hizb_number === hizbVal);

        if (hizbData) {

          const pageInput = document.getElementById('sessPageNumber');

          const juzInput = document.getElementById('sessJuzNumber');

          const rubInput = document.getElementById('sessRubNumber');

          const surahSelect = document.getElementById('sessSurah');

          const fromVerseInput = document.getElementById('sessFromVerse');

          if (pageInput) pageInput.value = hizbData.start_page;

          if (juzInput) juzInput.value = hizbData.juz_number;

          if (rubInput) rubInput.value = 1;

          if (surahSelect) surahSelect.value = hizbData.start_surah_name;

          if (fromVerseInput) fromVerseInput.value = hizbData.start_ayah;

          const toVerseInput = document.getElementById('sessToVerse');

          if (toVerseInput) toVerseInput.value = '';

          const rubOverallInput = document.getElementById('sessRubOverallNumber');

          if (rubOverallInput) rubOverallInput.value = (hizbVal - 1) * 4 + 1;

          onAyahInput();

        }

      }

    } catch (e) {

      console.error(e);

    }

  }

}

function onHizbChanged() {

  onHizbInput();

}

async function onRubInput() {

  const rubVal = parseInt(document.getElementById('sessRubNumber')?.value);

  const hizbVal = parseInt(document.getElementById('sessHizbNumber')?.value) || 1;

  if (rubVal && rubVal >= 1 && rubVal <= 4) {

    try {

      const res = await fetch(`/api/quran/divisions/arbaa?hizb=${hizbVal}`);

      if (res.ok) {

        const arbaa = await res.json();

        const rubData = arbaa.find(r => r.rub_in_hizb === rubVal);

        if (rubData) {

          const pageInput = document.getElementById('sessPageNumber');

          const surahSelect = document.getElementById('sessSurah');

          const fromVerseInput = document.getElementById('sessFromVerse');

          if (pageInput) pageInput.value = rubData.start_page;

          if (surahSelect) surahSelect.value = rubData.surah_name;

          if (fromVerseInput) fromVerseInput.value = rubData.start_ayah;

          const toVerseInput = document.getElementById('sessToVerse');

          if (toVerseInput) toVerseInput.value = '';

          const rubOverallInput = document.getElementById('sessRubOverallNumber');

          if (rubOverallInput && rubData.rub_overall) rubOverallInput.value = rubData.rub_overall;

          onAyahInput();

        }

      }

    } catch (e) {

      console.error(e);

    }

  }

}

function onRubChanged() {

  onRubInput();

}

let rubOverallInputTimeout = null;

function onRubOverallInput() {

  clearTimeout(rubOverallInputTimeout);

  rubOverallInputTimeout = setTimeout(() => {

    onRubOverallChanged();

  }, 250);

}

async function onRubOverallChanged() {

  const rubOverallVal = parseInt(document.getElementById('sessRubOverallNumber')?.value);

  if (rubOverallVal && rubOverallVal >= 1 && rubOverallVal <= 240) {

    try {

      const res = await fetch(`/api/quran/divisions/arbaa?rub_overall=${rubOverallVal}`);

      if (res.ok) {

        const arbaa = await res.json();

        const rubData = (arbaa && arbaa.length > 0) ? arbaa[0] : null;

        if (rubData) {

          const pageInput = document.getElementById('sessPageNumber');

          const juzInput = document.getElementById('sessJuzNumber');

          const hizbInput = document.getElementById('sessHizbNumber');

          const rubInput = document.getElementById('sessRubNumber');

          const surahSelect = document.getElementById('sessSurah');

          const fromVerseInput = document.getElementById('sessFromVerse');

          const toVerseInput = document.getElementById('sessToVerse');

          if (pageInput) pageInput.value = rubData.start_page;

          if (juzInput) juzInput.value = rubData.juz_number;

          if (hizbInput) hizbInput.value = rubData.hizb_number;

          if (rubInput) rubInput.value = rubData.rub_in_hizb || 1;

          if (surahSelect) surahSelect.value = rubData.surah_name;

          if (fromVerseInput) fromVerseInput.value = rubData.start_ayah;

          if (toVerseInput) toVerseInput.value = '';

          onAyahInput();

        }

      }

    } catch (e) {

      console.error('خطأ في استعلام الربع التسلسلي:', e);

    }

  }

}

function displayLiveAyah(data) {

  appState.currentAyahData = data;

  const viewer = document.getElementById('liveAyahViewer');

  const surahNameEl = document.getElementById('liveAyahSurahName');

  const ayahNumEl = document.getElementById('liveAyahNumber');

  const ayahPageEl = document.getElementById('liveAyahPage');

  const ayahTextEl = document.getElementById('liveAyahText');

  const pageInput = document.getElementById('sessPageNumber');

  if (viewer) {
    viewer.style.display = 'block';
    if (typeof initLiveAyahViewerCollapse === 'function') {
      initLiveAyahViewerCollapse();
    }
  }

  if (surahNameEl) surahNameEl.textContent = `سورة ${data.surah_name}`;

  if (ayahNumEl) ayahNumEl.textContent = data.ayah_number;

  if (ayahPageEl) ayahPageEl.textContent = data.page_number;

  if (ayahTextEl) ayahTextEl.textContent = `﴿ ${data.ayah_text} ﴾`;

  // آية النهاية (إلى آية) هي المرجع الدائم لرقم الصفحة والتقسيم القرآني عند وجودها

  const toAyahVal = document.getElementById('sessToVerse')?.value;

  if (!toAyahVal || parseInt(toAyahVal) <= 0) {

    if (pageInput && data.page_number) {

      pageInput.value = data.page_number;

    }

    updateQuranDivisionUI(data);

  }

}

/* =========================================================

   استعراض آخر جلسة سابقة للطالب المختار ومتابعة التسميع

   ========================================================= */

async function onSessionStudentChanged(forceSwitch = false) {

  const studentSelect = document.getElementById('sessStudentSelect');

  const targetStudentId = studentSelect ? (studentSelect.value ? parseInt(studentSelect.value) : null) : null;

  // إذا كان هناك طالب سابق ولديه بيانات غير محفوظة، نتحقق وننبه قبل التبديل

  if (!forceSwitch && appState.activeSessionStudentId && appState.activeSessionStudentId !== targetStudentId) {

    if (typeof hasUnsavedSessionChanges === 'function' && hasUnsavedSessionChanges()) {

      // إرجاع القائمة مؤقتاً للطالب الحالي حتى يتخذ المستخدم قراره

      if (studentSelect) {

        studentSelect.value = appState.activeSessionStudentId;

      }

      openUnsavedWarningModal({

        type: 'change_student',

        targetStudentId: targetStudentId

      });

      return;

    }

  }

  appState.activeSessionStudentId = targetStudentId;
  appState.sessionRecitationActive = false;
  if (typeof hideLiveAyahViewer === 'function') hideLiveAyahViewer();
  if (typeof closeAlbahesModal === 'function') closeAlbahesModal();

  const studentId = targetStudentId;

  if (targetStudentId) {

    const studentObj = (appState.students || []).find(s => s.id === targetStudentId);

    if (studentObj && studentObj.assigned_sheikh_id) {

      const sessSheikhEl = document.getElementById('sessSheikhSelect');

      const curVal = sessSheikhEl ? parseInt(sessSheikhEl.value) : null;

      const targetShId = parseInt(studentObj.assigned_sheikh_id);

      if (curVal !== targetShId) {

        if (sessSheikhEl) sessSheikhEl.value = String(targetShId);

        appState.activeSheikhId = targetShId;

        localStorage.setItem('preferredSheikhId', String(targetShId));

        sessionStorage.setItem('activeSheikhId', String(targetShId));

        if (typeof updateSessSheikhUI === 'function') updateSessSheikhUI(targetShId);

        if (typeof syncSessionStudentsWithActiveSheikh === 'function') {

          syncSessionStudentsWithActiveSheikh(targetShId, targetStudentId);

        }

      }

    }

  }

  // تحديث شارة الرقم الشخصي الأكاديمي في المساحة الفارغة ببطاقة الطالب
  const topNumBadge = document.getElementById('topStudentNumberBadge');
  if (topNumBadge) {
    if (studentId) {
      const studentObj = (appState.students || []).find(s => s.id === studentId);
      if (studentObj && studentObj.student_number) {
        topNumBadge.textContent = studentObj.student_number;
        topNumBadge.style.display = 'inline-flex';
      } else {
        topNumBadge.style.display = 'none';
        topNumBadge.textContent = '';
      }
    } else {
      topNumBadge.style.display = 'none';
      topNumBadge.textContent = '';
    }
  }

  const nameEl = document.getElementById('lastSessStudentName');

  const badgeEl = document.getElementById('lastSessDateBadge');

  const continueBtn = document.getElementById('btnContinueLastSess');

  const enrollNameEl = document.getElementById('enrollmentStudentName');

  const enrollDateEl = document.getElementById('enrollmentDateDisplay');

  const enrollPillEl = document.getElementById('enrollmentStatusPill');

  const resetBoxes = (msg = '-') => {

    const sEl = document.getElementById('lastSessSurah');

    const fEl = document.getElementById('lastSessFromVerse');

    const tEl = document.getElementById('lastSessToVerse');

    const pEl = document.getElementById('lastSessPage');

    const jEl = document.getElementById('lastSessJuz');

    const hEl = document.getElementById('lastSessHizb');

    const rEl = document.getElementById('lastSessRub');

    if (sEl) sEl.textContent = msg;

    if (fEl) fEl.textContent = msg;

    if (tEl) tEl.textContent = msg;

    if (pEl) pEl.textContent = msg;

    if (jEl) jEl.textContent = msg;

    if (hEl) hEl.textContent = msg;

    if (rEl) rEl.textContent = msg;

    if (continueBtn) continueBtn.style.display = 'none';

    appState.lastRecitationData = null;

  };

  const getFormattedEnrollmentDate = (rawDate) => {

    if (!rawDate || rawDate === 'غير مسجل') {

      return '--';

    }

    if (rawDate.includes('-')) {

      const parts = rawDate.split('-');

      if (parts.length === 3) {

        if (parts[0].length === 4) {

          // Already YYYY-MM-DD

          return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;

        } else if (parts[2].length === 4) {

          // DD-MM-YYYY -> YYYY-MM-DD

          return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;

        }

      }

    }

    return rawDate;

  };

  if (!studentId) {

    if (nameEl) nameEl.textContent = 'يرجى اختيار طالب';

    if (badgeEl) badgeEl.textContent = '--';

    if (enrollNameEl) enrollNameEl.textContent = 'يرجى اختيار طالب';

    if (enrollDateEl) enrollDateEl.textContent = '--';

    if (enrollPillEl) enrollPillEl.innerHTML = `<span>⭐ اختر طالباً لعرض بيانات انتسابه</span>`;

    applySessionFormGenderConcordance(null);

    resetBoxes('-');

    const gradeSelectNoStu = document.getElementById('sessGrade');
    if (gradeSelectNoStu) setSelectValueSafely(gradeSelectNoStu, '');

    const recModalEl = document.getElementById('recitationSystemConfirmModal');

    if (recModalEl) {

      recModalEl.style.display = 'none';

      recModalEl.classList.remove('active');

    }

    appState.activeKhatmahPath = null;

    appState.pendingRecitationChange = null;

    return;

  }

  const student = (appState.students || []).find(s => s.id == studentId);

  if (typeof applySessionFormGenderConcordance === 'function') {

    applySessionFormGenderConcordance(student);

  }

  const studentName = student ? (student.name + (student.nickname ? ` (${student.nickname})` : '')) : `طالب #${studentId}`;

  if (nameEl) nameEl.textContent = studentName;

  // إغلاق أي نافذة تأكيد سابقة لمسار الختمة فور اختيار الطالب

  const recModalEl = document.getElementById('recitationSystemConfirmModal');

  if (recModalEl) {

    recModalEl.style.display = 'none';

    recModalEl.classList.remove('active');

  }

  appState.pendingRecitationChange = null;

  // تحديث مستطيل تاريخ الانتساب المنفرد فورياً

  if (student) {

    const enrollDate = student.enrollment_date || (student.created_at ? student.created_at.substring(0, 10) : 'غير مسجل');

    if (enrollNameEl) {

      enrollNameEl.textContent = student.name;

    }

    if (enrollDateEl) {

      enrollDateEl.textContent = getFormattedEnrollmentDate(enrollDate);

    }

    if (enrollPillEl) {

      let durationText = 'عضو منتسب بالمقرأة';

      if (enrollDate && enrollDate.includes('-')) {

        const parts = enrollDate.split('-');

        if (parts.length === 3) {

          const enrollD = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));

          const nowD = new Date();

          const diffDays = Math.floor((nowD - enrollD) / (1000 * 60 * 60 * 24));

          if (diffDays >= 365) {

            const years = Math.floor(diffDays / 365);

            durationText = `منتسب منذ ${years} ${years > 1 ? 'سنوات' : 'سنة'}`;

          } else if (diffDays >= 30) {

            const months = Math.floor(diffDays / 30);

            durationText = `منتسب منذ ${months} ${months > 1 ? 'أشهر' : 'شهر'}`;

          } else if (diffDays >= 0) {

            durationText = diffDays === 0 ? 'انتسب اليوم للمقرأة' : `منتسب منذ ${diffDays} يوم`;

          }

        }

      }

      enrollPillEl.innerHTML = `<span>⭐ ${durationText}</span>`;

    }

    // 0. صمام أمان الحضور: احترام اختيار المعلم لحالة الحضور (مُعتَذِر أو غائب) وعدم تصفيرها قسراً

    const currentAttRadio = document.querySelector('input[name="attendanceStatus"]:checked');

    const currentAttVal = currentAttRadio ? currentAttRadio.value : 'present';

    const isCurrentlyPresent = (currentAttVal === 'present');

    const isCurrentlyExcused = (currentAttVal === 'excused');

    const isCurrentlyAbsent = (currentAttVal === 'absent');

    const absenceBoxStu = document.getElementById('absenceReasonBox');

    if (absenceBoxStu) absenceBoxStu.style.display = isCurrentlyExcused ? 'block' : 'none';

    const recitationBoxStu = document.getElementById('recitationDetailsBox');

    if (recitationBoxStu) recitationBoxStu.style.display = isCurrentlyPresent ? 'block' : 'none';

    const gradeBoxStu = document.getElementById('sessGradeContainer');

    if (gradeBoxStu) gradeBoxStu.style.display = isCurrentlyPresent ? 'block' : 'none';

    const masterySecStu = document.getElementById('masteryTrackingSection');

    if (masterySecStu) masterySecStu.style.display = isCurrentlyPresent ? 'block' : 'none';

    // تحديث نص زر الحفظ فورياً ليتطابق مع نية المعلم

    const submitBtnSpanStu = document.querySelector('#sessionForm button[type="submit"] span');

    if (submitBtnSpanStu) {

      const isFem = (typeof GenderGrammar !== 'undefined') ? GenderGrammar.isFemaleStudent(student) : false;

      if (isCurrentlyExcused) submitBtnSpanStu.textContent = isFem ? 'حفظ عذر الطالبة وتوثيق السجل' : 'حفظ عذر الطالب وتوثيق السجل';

      else if (isCurrentlyAbsent) submitBtnSpanStu.textContent = isFem ? 'تسجيل غياب الطالبة في السجل' : 'تسجيل غياب الطالب في السجل';

      else submitBtnSpanStu.textContent = 'حفظ الجلسة وتوثيقها';

    }

    // 1. استرجاع وتثبيت الشيخ المقرئ المشرف المرافق للطالب

    if (student.assigned_sheikh_id) {

      const sessSheikh = document.getElementById('sessSheikhSelect');

      if (sessSheikh) sessSheikh.value = student.assigned_sheikh_id;

      const headerSheikh = document.getElementById('headerSheikhSelect');

      if (headerSheikh) headerSheikh.value = student.assigned_sheikh_id;

      appState.activeSheikhId = student.assigned_sheikh_id;

    }

    // 2. استرجاع وتثبيت طريقة القراءة المعتمدة لختمة الطالب (نظراً من المصحف أو غيباً من الحفظ)

    const rNadhar = document.getElementById('sessReadingModeNadhar');

    const rGhayb = document.getElementById('sessReadingModeGhayb');

    const stuReadingMode = (student.reading_mode || '').trim();

    if (stuReadingMode.includes('غيب')) {

      appState.confirmedReadingMode = 'القراءة غيباً من الحفظ';

      if (rGhayb) rGhayb.checked = true;

      if (rNadhar) rNadhar.checked = false;

    } else {

      appState.confirmedReadingMode = 'القراءة نظراً من المصحف';

      if (rNadhar) rNadhar.checked = true;

      if (rGhayb) rGhayb.checked = false;

    }

    // 3. استرجاع وتثبيت نظام التلاوة والإقراء المرافق لختمة الطالب

    appState.isSettingRecitationProgrammatically = true;

    try {

      const sys = (typeof detectStudentRecitationSystem === 'function')

        ? detectStudentRecitationSystem(student)

        : { mode: 'riwayah', qari: 'عاصم الكوفي', rawi: 'حفص (عن عاصم)', tareeq: 'من طريق الشاطبية', targetForMode: '' };

      const targetQ = sys.targetForMode;

      const detectedQari = sys.qari || 'عاصم الكوفي';

      const detectedRawi = sys.rawi;

      if (sys.mode === 'jam') {

        if (typeof onQiraatTypeChanged === 'function') onQiraatTypeChanged('jam');

        if (typeof applyStudentJamQiraat === 'function') {

          applyStudentJamQiraat(student, targetQ, sys.tareeq);

        }

      } else if (sys.mode === 'qiraah') {

        appState.previousSingleQari = detectedQari;

        if (typeof onQiraatTypeChanged === 'function') onQiraatTypeChanged('qiraah');

        const qSelect = document.getElementById('sessQariSelect');

        if (qSelect) qSelect.value = detectedQari;

        // مزامنة مربعات الاختيار في الخلفية

        document.querySelectorAll('.qari-checkbox').forEach(cb => {

          const isThisQari = (cb.value === detectedQari);

          cb.checked = isThisQari;

          const label = cb.closest('.qari-check-label');

          if (label) {

            if (isThisQari) label.classList.add('active');

            else label.classList.remove('active');

          }

        });

        if (typeof populateRuwatForQari === 'function') {

          populateRuwatForQari(detectedQari, detectedRawi);

        }

        if (typeof populateTareeqForQari === 'function') {

          populateTareeqForQari(detectedQari, sys.tareeq);

        }

        if (sys.tareeq) {

          const tSel = document.getElementById('sessTareeqSelect');

          if (tSel) tSel.value = sys.tareeq;

        }

        if (typeof updateSessionPathBadge === 'function') {

          updateSessionPathBadge();

        }

      } else {

        // نظام الرواية المفردة

        appState.previousSingleQari = detectedQari;

        if (typeof onQiraatTypeChanged === 'function') onQiraatTypeChanged('riwayah');

        const qSelect = document.getElementById('sessQariSelect');

        if (qSelect) qSelect.value = detectedQari;

        // مزامنة مربعات الاختيار في الخلفية

        document.querySelectorAll('.qari-checkbox').forEach(cb => {

          const isThisQari = (cb.value === detectedQari);

          cb.checked = isThisQari;

          const label = cb.closest('.qari-check-label');

          if (label) {

            if (isThisQari) label.classList.add('active');

            else label.classList.remove('active');

          }

        });

        // تعبئة واختيار الراوي بطريقة ذكية تمنع تصفير القائمة المنسدلة

        if (typeof populateRuwatForQari === 'function') {

          populateRuwatForQari(detectedQari, detectedRawi);

        }

        if (typeof populateTareeqForQari === 'function') {

          populateTareeqForQari(detectedQari, sys.tareeq);

          if (sys.tareeq) {

            const tSel = document.getElementById('sessTareeqSelect');

            if (tSel) tSel.value = sys.tareeq;

          }

        }

        if (typeof updateSessionPathBadge === 'function') {

          updateSessionPathBadge();

        }

      }

      // تسجيل وتثبيت حزمة الختمة المرافقة للطالب فور اكتمال التجهيز مباشرة داخل البلوك البرمجي

      appState.activeKhatmahPath = {

        ...getCurrentlySelectedRecitationSystem(),

        studentId: studentId,

        sheikhId: student.assigned_sheikh_id,

        readingMode: appState.confirmedReadingMode

      };

    } finally {

      appState.isSettingRecitationProgrammatically = false;

    }

    // 3. إعادة تعيين حالة إتقان الموضع للجلسة الجديدة
    document.querySelectorAll('input[name="sessionPassageStatus"]').forEach(r => {
      r.checked = false;
      r.dataset.wasChecked = 'false';
    });

    const revBox = document.getElementById('sessRevisitNotesBox');

    if (revBox) revBox.style.display = 'none';

    const revInput = document.getElementById('sessRevisitNotes');

    if (revInput) revInput.value = '';

  }

  try {

    const res = await fetch(`/api/students/${studentId}/last-session`);

    if (res.ok) {

      const data = await res.json();
      appState.currentStudentSessionInfo = data;

      const gradeSelectEl = document.getElementById('sessGrade');
      if (gradeSelectEl) {
        const gradeVal = (data && !data.is_new_khatmah && data.current_khatmah_grade) ? data.current_khatmah_grade : '';
        setSelectValueSafely(gradeSelectEl, gradeVal, { allowDynamic: true });
      }

      if (data.has_previous_session && data.last_recitation && !data.is_new_khatmah) {

        const last = data.last_recitation;

        appState.lastRecitationData = last;

        if (badgeEl) {

          let formattedDate = last.session_date || '--';
          let dayName = '';

          if (last.session_date && last.session_date.includes('-')) {

            const parts = last.session_date.split('-');

            if (parts.length === 3 && parts[0].length === 4) {

              formattedDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
              const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
              if (!isNaN(d.getTime())) {
                const days = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
                dayName = days[d.getDay()];
              }

            }

          }

          badgeEl.textContent = dayName ? `${dayName} | ${formattedDate}` : `بتاريخ: ${formattedDate}`;

          const gradeStr = last.grade ? ` | التقدير: ${last.grade}` : '';

          const surahPart = (last.to_surah && last.to_surah !== last.surah)

            ? ` | من ${last.surah} إلى ${last.to_surah}`

            : (last.surah ? ` | سورة ${last.surah}` : '');

          badgeEl.title = `تاريخ الجلسة: ${dayName ? `${dayName} ` : ''}${formattedDate}${surahPart}${gradeStr}`;

        }

        if (continueBtn && (last.surah || last.to_surah)) continueBtn.style.display = 'inline-flex';

        if (last.to_surah && last.to_surah !== last.surah) {

          document.getElementById('lastSessSurah').textContent = `من ${last.surah} إلى ${last.to_surah}`;

          document.getElementById('lastSessSurah').title = `بدأ التسميع بسورة ${last.surah} آية ${last.from_verse || ''} وانتقل إلى سورة ${last.to_surah} آية ${last.to_verse || ''}`;

          document.getElementById('lastSessFromVerse').textContent = last.from_verse ? `آية ${last.from_verse}` : '-';

          document.getElementById('lastSessToVerse').textContent = last.to_verse ? `آية ${last.to_verse}` : '-';

        } else {

          document.getElementById('lastSessSurah').textContent = last.surah || '-';

          document.getElementById('lastSessFromVerse').textContent = last.from_verse ? `آية ${last.from_verse}` : '-';

          document.getElementById('lastSessToVerse').textContent = last.to_verse ? `آية ${last.to_verse}` : (last.from_verse ? `آية ${last.from_verse}` : '-');

        }

        document.getElementById('lastSessPage').textContent = last.page_number ? `ص ${last.page_number}` : '-';

        

        let juzVal = last.juz_number;

        let hizbVal = last.hizb_number;

        let rubVal = last.rub_in_hizb || last.rub_number;

        let rubOverall = last.rub_overall;

        let rubLabel = last.rub_in_hizb_label;

        if ((!juzVal || !hizbVal || !rubVal) && last.page_number) {

          const calc = calculateJuzAndRub(last.page_number);

          juzVal = juzVal || calc.juz;

          rubVal = rubVal || calc.rub;

        }

        document.getElementById('lastSessJuz').textContent = juzVal ? `جزء ${juzVal}` : '-';

        document.getElementById('lastSessHizb').textContent = hizbVal ? `حزب ${hizbVal}` : '-';

        // عرض دقيق وواضح للربع يجمع بين ربع الحزب ورقم الربع العام 1-240

        if (rubOverall) {

          const rText = rubVal ? `ربع ${rubVal}` : '';

          document.getElementById('lastSessRub').textContent = `${rText} (الربع ${rubOverall} عاماً)`;

          document.getElementById('lastSessRub').title = `${rubLabel || rText} من الحزب ${hizbVal || ''} - وهو الربع ${rubOverall} من إجمالي أرباع القرآن الكريم الـ 240`;

        } else if (rubVal) {

          document.getElementById('lastSessRub').textContent = `ربع ${rubVal}`;

        } else {

          document.getElementById('lastSessRub').textContent = '-';

        }

      } else {

        appState.lastRecitationData = null;

        const gradeSelectEl = document.getElementById('sessGrade');
        if (gradeSelectEl) setSelectValueSafely(gradeSelectEl, '');

        const studentObj = (appState.students || []).find(s => s.id === studentId);

        const kNum = studentObj ? (studentObj.current_khatmah_number || 1) : 1;

        if (badgeEl) badgeEl.textContent = (kNum > 1) ? `بداية الختمة (الختمة #${kNum}) - سورة الفاتحة` : (GenderGrammar.isFemaleStudent(studentObj) ? 'طالبة جديدة - بداية الختمة الأولى من سورة الفاتحة' : 'طالب جديد - بداية الختمة الأولى من سورة الفاتحة');

        resetBoxes('-');
        if (continueBtn) continueBtn.style.display = 'none';

        // التحقق مما إذا كان هناك موضع بداية مخصص محدد في الذاكرة (من نافذة الميزان)
        const pending = appState.pendingKhatmahStart;
        const targetSurah = (pending && pending.studentId === studentId && pending.surah) ? pending.surah : 'الفاتحة';
        const targetFrom = (pending && pending.studentId === studentId && pending.fromVerse) ? pending.fromVerse : 1;
        const targetTo = (pending && pending.studentId === studentId && pending.toVerse) ? pending.toVerse : '';

        // إعادة التعيين التلقائي لسورة الفاتحة الآية 1 (أو الموضع المحدد)
        const surahSelect = document.getElementById('sessSurah');
        const fromVerseInput = document.getElementById('sessFromVerse');
        const toVerseInput = document.getElementById('sessToVerse');

        if (surahSelect) {
          surahSelect.value = targetSurah;
          if (typeof filterToSurahOptions === 'function') {
            try { filterToSurahOptions(targetSurah); } catch (e) {}
          }
        }

        if (fromVerseInput) fromVerseInput.value = targetFrom;
        if (toVerseInput) toVerseInput.value = targetTo;

        if (pending && pending.studentId === studentId) {
          appState.pendingKhatmahStart = null;
        }

      }

    } else {

      appState.currentStudentSessionInfo = null;
      resetBoxes('-');

    }

  } catch (err) {

    appState.currentStudentSessionInfo = null;
    console.error('خطأ في استعلام آخر جلسة للطالب:', err);

    resetBoxes('-');

  }

}

function formatArabicDayAndDate(dateStr) {
  if (!dateStr) return '';
  try {
    const days = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
      const dayName = days[d.getDay()];
      return `${dayName} ${parts[2]}/${parts[1]}/${parts[0]}م`;
    }
    return dateStr;
  } catch (e) {
    return dateStr;
  }
}

function openRevisitAlertModal(pendingRevisits, onProceed) {
  appState.pendingRevisitsList = pendingRevisits || [];
  appState.revisitModalProceedCallback = onProceed;

  const modal = document.getElementById('revisitAlertModal');
  if (!modal) {
    if (typeof onProceed === 'function') onProceed();
    return;
  }

  const studentId = appState.activeSessionStudentId || document.getElementById('sessStudentSelect')?.value;
  const currentStudent = (appState.students || []).find(s => s.id == studentId);
  const studentName = currentStudent ? (currentStudent.name + (currentStudent.nickname ? ` (${currentStudent.nickname})` : '')) : '--';
  const nameEl = document.getElementById('revisitStudentName');
  if (nameEl) nameEl.textContent = studentName;

  const countBadge = document.getElementById('revisitCountBadge');
  const count = appState.pendingRevisitsList.length;
  if (countBadge) {
    countBadge.textContent = count === 1 ? 'موضع واحد معلق' : `${count} مواضع معلقة`;
  }

  const container = document.getElementById('revisitItemsContainer');
  if (container) {
    container.innerHTML = appState.pendingRevisitsList.map((item, idx) => {
      const formattedDate = formatArabicDayAndDate(item.session_date);
      const verseRange = (item.from_verse && item.to_verse) ? `(${item.from_verse} - ${item.to_verse})` : (item.from_verse ? `آية ${item.from_verse}` : '');
      const locationText = `سورة ${escapeHtml(item.surah || '')} ${verseRange} ${item.page_number ? `[ص ${item.page_number}]` : ''}`;
      const sheikhInfo = item.sheikh_name ? `🎙️ المقرئ: ${escapeHtml(item.sheikh_title ? item.sheikh_title + ' ' : '')}${escapeHtml(item.sheikh_name)}` : '';

      return `
        <div class="revisit-item-card" id="revisitCard_${item.id}">
          <div class="revisit-item-topbar">
            <span class="revisit-item-date-badge">📅 ${formattedDate}</span>
            <span class="revisit-item-surah-badge">📖 ${locationText}</span>
            ${sheikhInfo ? `<span style="font-size: 0.78rem; color: #64748b; font-weight: 600;">${sheikhInfo}</span>` : ''}
          </div>

          ${item.revisit_notes ? `
            <div class="revisit-item-note-box">
              ⚠️ <strong>موضع الإعادة والتثبيت المطلوب:</strong> ${escapeHtml(item.revisit_notes)}
            </div>
          ` : ''}

          ${item.tajweed_errors_text ? `
            <div class="revisit-item-errors-box">
              🎯 <strong>الأخطاء والتوجيه التجويدي:</strong> ${escapeHtml(item.tajweed_errors_text)}
            </div>
          ` : ''}

          <div style="font-size: 0.8rem; font-weight: 700; color: #475569; margin-top: 0.15rem;">
            القرار في هذا الموضع اليوم:
          </div>

          <div class="revisit-actions-grid" id="revisitActions_${item.id}">
            <button type="button" class="btn-revisit-action btn-revisit-passed" onclick="setRevisitItemDecision(${item.id}, 'passed', event)">
              <span style="font-size: 1.15rem;">✅</span>
              <span>أُجيز واجتاز</span>
            </button>
            <button type="button" class="btn-revisit-action btn-revisit-corrected" onclick="setRevisitItemDecision(${item.id}, 'corrected', event)">
              <span style="font-size: 1.15rem;">🔄</span>
              <span>صُححت وأُقر بالمرور</span>
            </button>
            <button type="button" class="btn-revisit-action btn-revisit-pending" onclick="setRevisitItemDecision(${item.id}, 'needs_revisit', event)">
              <span style="font-size: 1.15rem;">⚠️</span>
              <span>ما زال يحتاج إعادة</span>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  modal.classList.add('active');
}

async function setRevisitItemDecision(sessionId, decision, event) {
  const card = document.getElementById(`revisitCard_${sessionId}`);
  const actionsContainer = document.getElementById(`revisitActions_${sessionId}`);

  if (actionsContainer) {
    actionsContainer.querySelectorAll('.btn-revisit-action').forEach(b => b.classList.remove('is-selected'));
  }
  if (event && event.currentTarget) {
    event.currentTarget.classList.add('is-selected');
  }

  try {
    const res = await fetch('/api/sessions/resolve-revisit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: sessionId,
        resolved_status: decision
      })
    });
    if (res.ok) {
      if (decision === 'passed' || decision === 'corrected') {
        if (card) {
          card.classList.add('is-resolved');
        }
        const badgeText = decision === 'passed' ? 'أُجيز واجتاز بنجاح' : 'صُححت الأخطاء وأُقر بالمرور';
        showToast(`تم اعتماد الموضع: (${badgeText})`, 'success');

        const rBtn = document.querySelector(`input[name="sessionPassageStatus"][value="${decision}"]`);
        if (rBtn) rBtn.checked = true;
      } else {
        if (card) card.classList.remove('is-resolved');
        showToast('تم تثبيت استمرار حاجة الموضع للإعادة في الجلسات القادمة', 'info');
        const rBtn = document.querySelector(`input[name="sessionPassageStatus"][value="needs_revisit"]`);
        if (rBtn) rBtn.checked = true;
      }
    }
  } catch (err) {
    console.error('Error resolving revisit:', err);
  }

  if (appState.pendingRevisitsList && appState.pendingRevisitsList.length === 1) {
    setTimeout(() => {
      proceedAfterRevisitModal();
    }, 450);
  }
}

function closeRevisitAlertModal() {
  const modal = document.getElementById('revisitAlertModal');
  if (modal) modal.classList.remove('active');
  if (typeof appState.revisitModalProceedCallback === 'function') {
    const cb = appState.revisitModalProceedCallback;
    appState.revisitModalProceedCallback = null;
    cb();
  }
}

function proceedAfterRevisitModal() {
  closeRevisitAlertModal();
}

window.formatArabicDayAndDate = formatArabicDayAndDate;
window.openRevisitAlertModal = openRevisitAlertModal;
window.setRevisitItemDecision = setRevisitItemDecision;
window.closeRevisitAlertModal = closeRevisitAlertModal;
window.proceedAfterRevisitModal = proceedAfterRevisitModal;

let sessionExpansionStage = 0; // 0: عادي, 1: تكبير عرضي, 2: صعود كلاهما للأعلى

function applySessionExpansionStage(stage) {
  sessionExpansionStage = stage;
  const grid = document.querySelector('.session-grid');
  const btn = document.getElementById('btnToggleSessionFullwidth');

  if (grid) {
    // مرحلة 1 فقط: النموذج يأخذ العرض الكامل 100% ويختفي العمود الجانبي
    if (stage === 1) {
      grid.classList.add('fullwidth-mode');
    } else {
      grid.classList.remove('fullwidth-mode');
    }
  }

  // مرحلة 2 فقط: إخفاء المساحة العلوية (نظام الإقراء وطريقة القراءة والمسار) وصعود كلاهما للأعلى
  if (stage === 2) {
    document.body.classList.add('ultra-focus-mode');
  } else {
    document.body.classList.remove('ultra-focus-mode');
  }

  if (btn) {
    btn.classList.remove('is-active', 'is-stage-1', 'is-stage-2');
    const icon0 = btn.querySelector('.icon-stage-0');
    const icon1 = btn.querySelector('.icon-stage-1');
    const icon2 = btn.querySelector('.icon-stage-2');

    if (icon0) icon0.style.display = (stage === 0) ? 'inline-flex' : 'none';
    if (icon1) icon1.style.display = (stage === 1) ? 'inline-flex' : 'none';
    if (icon2) icon2.style.display = (stage === 2) ? 'inline-flex' : 'none';

    if (stage === 0) {
      btn.title = 'تكبير عرضي: إخفاء العمود الجانبي وتوسيع النموذج (النقرة 1)';
    } else if (stage === 1) {
      btn.classList.add('is-stage-1');
      btn.title = 'صعود كلاهما للأعلى مع إخفاء المساحة العلوية (النقرة 2)';
    } else if (stage === 2) {
      btn.classList.add('is-stage-2');
      btn.title = 'استعادة الوضع الطبيعي الافتراضي لكافة العناصر (النقرة 3)';
    }
  }

  try {
    localStorage.setItem('tibyan_session_expansion_stage', String(stage));
  } catch (e) {}
}

function toggleSessionFullwidth() {
  const nextStage = (sessionExpansionStage + 1) % 3;
  applySessionExpansionStage(nextStage);
}

function initSessionFullwidthPreference() {
  try {
    const saved = localStorage.getItem('tibyan_session_expansion_stage');
    if (saved !== null) {
      const parsed = parseInt(saved, 10);
      if (!isNaN(parsed) && parsed >= 0 && parsed <= 2) {
        applySessionExpansionStage(parsed);
        return;
      }
    }
    const legacy = localStorage.getItem('tibyan_session_fullwidth');
    if (legacy === 'true') {
      applySessionExpansionStage(1);
    }
  } catch (e) {}
}

window.toggleSessionFullwidth = toggleSessionFullwidth;
window.applySessionExpansionStage = applySessionExpansionStage;
window.initSessionFullwidthPreference = initSessionFullwidthPreference;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSessionFullwidthPreference);
} else {
  initSessionFullwidthPreference();
}

async function continueFromLastSession(skipRevisitModal = false) {
  // فحص ما إذا كان هناك مواضع معلقة لم تُجز بعد
  if (!skipRevisitModal) {
    const studentInfo = appState.currentStudentSessionInfo;
    let pendingList = (studentInfo && studentInfo.pending_revisits && studentInfo.pending_revisits.length > 0)
      ? studentInfo.pending_revisits
      : null;

    if (!pendingList && appState.lastRecitationData && (appState.lastRecitationData.passage_status === 'needs_revisit' || appState.lastRecitationData.revisit_notes)) {
      pendingList = [appState.lastRecitationData];
    }

    if (pendingList && pendingList.length > 0) {
      openRevisitAlertModal(pendingList, () => {
        continueFromLastSession(true);
      });
      return;
    }
  }

  appState.sessionRecitationActive = true;

  // تثبيت خيار "حاضر" تلقائياً عند المتابعة

  const rPresentCont = document.querySelector('input[name="attendanceStatus"][value="present"]');

  if (rPresentCont) rPresentCont.checked = true;

  const absenceBoxCont = document.getElementById('absenceReasonBox');

  if (absenceBoxCont) absenceBoxCont.style.display = 'none';

  const recitationBoxCont = document.getElementById('recitationDetailsBox');

  if (recitationBoxCont) recitationBoxCont.style.display = 'block';

  if (!appState.lastRecitationData || !appState.lastRecitationData.surah) {

    showToast('لا توجد بيانات جلسة سابقة للمتابعة', 'info');

    return;

  }

  const last = appState.lastRecitationData;

  const surahSelect = document.getElementById('sessSurah');

  const toSurahSelect = document.getElementById('sessToSurah');

  const fromVerseInput = document.getElementById('sessFromVerse');

  const toVerseInput = document.getElementById('sessToVerse');

  const pageInput = document.getElementById('sessPageNumber');

  const hizbInput = document.getElementById('sessHizbNumber');

  const juzInput = document.getElementById('sessJuzNumber');

  const rubInput = document.getElementById('sessRubNumber');

  // حساب آية بداية التسميع اليوم تلقائياً بدلالة السورة التي انتهت عندها الجلسة السابقة

  let targetSurah = last.to_surah || last.surah;

  let startAyah = 1;

  if (last.to_verse) {

    startAyah = parseInt(last.to_verse) + 1;

  } else if (last.from_verse) {

    startAyah = parseInt(last.from_verse) + 1;

  }

  // إذا وصل الطالب لنهاية السورة، ننتقل للسورة التالية تلقائياً

  if (appState.surahsInfo && appState.surahsInfo.length > 0 && targetSurah) {

    const curIdx = appState.surahsInfo.findIndex(s => s.name === targetSurah || s.name.includes(targetSurah));

    if (curIdx !== -1) {

      const curSurah = appState.surahsInfo[curIdx];

      if (startAyah > curSurah.ayas_count) {

        if (curIdx + 1 < appState.surahsInfo.length) {

          const nextSurah = appState.surahsInfo[curIdx + 1];

          targetSurah = nextSurah.name;

          startAyah = 1;

        }

      }

    }

  }

  if (targetSurah && surahSelect) {

    surahSelect.value = targetSurah;

  }

  if (toSurahSelect) {

    toSurahSelect.value = ''; // نفس السورة

    toSurahSelect.dataset.manualSelect = 'false';

    delete toSurahSelect.dataset.autoAdvanced;

  }

  if (typeof filterToSurahOptions === 'function' && targetSurah) {

    filterToSurahOptions(targetSurah);

  }

  if (fromVerseInput) fromVerseInput.value = startAyah;

  if (toVerseInput) toVerseInput.value = ''; // يترك فارغاً ليدخله المعلم عند إنهاء الطالب قراءته

  // استعلام فوري ومباشر لنص الآية والتقسيم القرآني الدقيق (الجزء والحزب والربع والصفحة)

  try {

    const res = await fetch(`/api/quran/lookup?surah=${encodeURIComponent(targetSurah)}&ayah=${startAyah}`);

    if (res.ok) {

      const data = await res.json();

      if (data.found) {

        if (pageInput && data.page_number) pageInput.value = data.page_number;

        if (juzInput && data.juz_number) juzInput.value = data.juz_number;

        if (hizbInput && data.hizb_number) hizbInput.value = data.hizb_number;

        if (rubInput) rubInput.value = data.rub_in_hizb || data.rub_number || 1;

        const rubOverallInput = document.getElementById('sessRubOverallNumber');

        if (rubOverallInput && data.rub_overall) rubOverallInput.value = data.rub_overall;

        displayLiveAyah(data);

        updateQuranDivisionUI(data);

        const rubLabel = data.rub_in_hizb_label || `الربع ${data.rub_in_hizb || 1}`;

        startSessionTimer(appState.activeSessionStudentId || (last && last.student_id));

        showToast(`تم ضبط بداية التسميع من سورة ${targetSurah} آية ${startAyah} (ص ${data.page_number} - ${rubLabel} - الربع ${data.rub_overall} عاماً)`, 'success');

        return;

      }

    }

  } catch (err) {

    console.error('خطأ في استعلام بيانات المتابعة:', err);

  }

  onAyahInput();

  startSessionTimer(appState.activeSessionStudentId || (last && last.student_id));

  showToast(`تم ضبط بداية التسميع تلقائياً من ${targetSurah || ''} آية ${startAyah}`, 'success');

}

function hideLiveAyahViewer() {

  appState.currentAyahData = null;
  appState.sessionRecitationActive = false;

  const viewer = document.getElementById('liveAyahViewer');

  if (viewer) viewer.style.display = 'none';

  const divBox = document.getElementById('quranDivisionIndicatorBox');

  if (divBox) divBox.style.display = 'none';

}

async function stepAyah(delta) {

  const fromVerseInput = document.getElementById('sessFromVerse');
  const toVerseInput = document.getElementById('sessToVerse');
  const surahSelect = document.getElementById('sessSurah');
  const toSurahSelect = document.getElementById('sessToSurah');

  if (!fromVerseInput || !surahSelect) return;

  const fromSurah = surahSelect.value;
  if (!fromSurah) {
    if (typeof showToast === 'function') {
      showToast('يرجى اختيار سورة البداية أولاً', 'warning');
    }
    return;
  }

  const fromAyah = parseInt(fromVerseInput.value) || 1;
  if (!fromVerseInput.value) {
    fromVerseInput.value = fromAyah;
  }

  let curToSurah = (toSurahSelect && toSurahSelect.value && toSurahSelect.value.trim() !== '')
    ? toSurahSelect.value.trim()
    : fromSurah;

  let currentEndAyah = parseInt(toVerseInput ? toVerseInput.value : '');
  if (isNaN(currentEndAyah) || currentEndAyah <= 0) {
    currentEndAyah = fromAyah;
  }

  let nextAyah = currentEndAyah + delta;

  const surahsList = appState.surahsInfo || [];
  const curSurahIdx = surahsList.findIndex(s => s.name === curToSurah || s.name.includes(curToSurah));
  const curSurahInfo = curSurahIdx !== -1 ? surahsList[curSurahIdx] : null;
  const maxAyas = curSurahInfo ? (curSurahInfo.ayas_count || 286) : 286;

  // 1. التقدم للأمام
  if (delta > 0) {
    if ((!toVerseInput || !toVerseInput.value || parseInt(toVerseInput.value) <= 0) && currentEndAyah === fromAyah) {
      nextAyah = fromAyah + 1;
    }

    if (nextAyah > maxAyas) {
      if (curSurahIdx !== -1 && curSurahIdx + 1 < surahsList.length) {
        const nextSurah = surahsList[curSurahIdx + 1];
        if (toSurahSelect) {
          toSurahSelect.value = nextSurah.name;
          toSurahSelect.dataset.autoAdvanced = 'true';
        }
        curToSurah = nextSurah.name;
        nextAyah = 1;
        if (typeof showToast === 'function') {
          showToast(`الانتقال التلقائي إلى سورة ${nextSurah.name} (آية 1)`, 'info', 3000);
        }
      } else {
        if (typeof showToast === 'function') {
          showToast('تم الوصول إلى ختام المصحف الشريف (سورة الناس)', 'info');
        }
        return;
      }
    }
  }
  // 2. التراجع للخلف
  else if (delta < 0) {
    if (curToSurah === fromSurah) {
      if (currentEndAyah <= fromAyah) {
        if (typeof showToast === 'function') {
          showToast(`وصلت إلى بداية موضع التسميع (آية ${fromAyah})`, 'info', 2000);
        }
        const res = await fetch(`/api/quran/lookup?surah=${encodeURIComponent(fromSurah)}&ayah=${fromAyah}`);
        if (res.ok) {
          const data = await res.json();
          if (data.found) displayLiveAyah(data);
        }
        return;
      }
      nextAyah = Math.max(fromAyah, currentEndAyah + delta);
    } else {
      if (nextAyah < 1) {
        if (curSurahIdx > 0) {
          const prevSurah = surahsList[curSurahIdx - 1];
          if (toSurahSelect) {
            toSurahSelect.value = (prevSurah.name === fromSurah) ? '' : prevSurah.name;
          }
          curToSurah = prevSurah.name;
          nextAyah = prevSurah.ayas_count || 1;
        } else {
          nextAyah = 1;
        }
      }
    }
  }

  if (toVerseInput) {
    toVerseInput.value = nextAyah;
  }

  try {
    const res = await fetch(`/api/quran/lookup?surah=${encodeURIComponent(curToSurah)}&ayah=${nextAyah}`);
    if (res.ok) {
      const data = await res.json();
      if (data.found) {
        displayLiveAyah(data);
        const pageInput = document.getElementById('sessPageNumber');
        if (pageInput && data.page_number) {
          pageInput.value = data.page_number;
        }
        updateQuranDivisionUI(data);
      }
    }
  } catch (err) {
    console.error('خطأ في استعلام الآية التالية/السابقة:', err);
  }

  if (typeof markSessionFormChanged === 'function') {
    markSessionFormChanged();
  }
}

function insertAyahIntoNotes() {

  if (!appState.currentAyahData) return;

  const textarea = document.getElementById('tajweedErrorsArea');

  if (!textarea) return;

  const ayahSnippet = `الآية (${appState.currentAyahData.surah_name}: ${appState.currentAyahData.ayah_number}) «${appState.currentAyahData.ayah_text}»`;

  let currentVal = textarea.value.trim();

  if (currentVal.length === 0) {

    textarea.value = ayahSnippet;

  } else {

    textarea.value = currentVal + ' | ' + ayahSnippet;

  }

  showToast('تم إدراج نص الآية في صندوق الملاحظات', 'success');

}

function formatVerseDisplay(surah, fromVerse, toVerse, toSurah = null) {

  if (!surah) return '';

  const f = (fromVerse !== undefined && fromVerse !== null && fromVerse !== '') ? parseInt(fromVerse) : null;

  const t = (toVerse !== undefined && toVerse !== null && toVerse !== '') ? parseInt(toVerse) : null;

  if (toSurah && toSurah !== surah) {

    const fStr = f ? ` (آية ${f})` : '';

    const tStr = t ? ` (آية ${t})` : '';

    return `من سورة ${surah}${fStr} إلى سورة ${toSurah}${tStr}`;

  }

  if (f && t && f !== t) {

    return `سورة ${surah} (الآيات ${f} - ${t})`;

  }

  if (f) {

    return `سورة ${surah} (آية ${f})`;

  }

  if (t) {

    return `سورة ${surah} (آية ${t})`;

  }

  return `سورة ${surah}`;

}

/* =========================================================

   نظام معاينة الآيات والنافذة المنبثقة التفاعلية (Ayah Hover Popover)

   ========================================================= */

function escapeHtml(str) {

  if (str === null || str === undefined) return '';

  return String(str)

    .replace(/&/g, '&amp;')

    .replace(/</g, '&lt;')

    .replace(/>/g, '&gt;')

    .replace(/"/g, '&quot;')

    .replace(/'/g, '&#39;');

}

/**
 * دالة مخصصة لأحكام التجويد: تفك الالتفاف الطرفي للأسطر (كل 70-75 حرفاً داخل الجمل)
 * وتحافظ بدقة على الفواصل الصريحة المقصودة للفقرات والأبيات الشعرية، لتوزيع النص على كامل مساحة البطاقة
 */
function formatQuranicTajweedText(rawText) {
  if (rawText === null || rawText === undefined) return '';
  let s = String(rawText);
  s = s.replace(/&nbsp;/gi, ' ');
  // حماية الفواصل الصريحة المقصودة (وسوم br أو فقرات p/div)
  s = s.replace(/<\s*br\s*[\/]?>/gi, '__INTENTIONAL_BR__');
  s = s.replace(/<\/?(?:p|div)[^>]*>/gi, '__INTENTIONAL_BR__');
  // إزالة أي وسوم HTML متبقية
  s = s.replace(/<[^>]+>/g, '');
  // توحيد الأسطر
  s = s.replace(/\r\n|\r/g, '\n');
  // الفواصل المزدوجة المتتالية هي فواصل فقرات مقصودة
  s = s.replace(/\n\s*\n+/g, '__INTENTIONAL_BR__');
  // فواصل الأسطر المفردة هي التفافات طرفية عشوائية في منتصف الجمل تحول إلى مسافة واحدة
  s = s.replace(/\n/g, ' ');
  s = s.replace(/[ \t]+/g, ' ');
  const safe = escapeHtml(s.trim());
  return safe.replace(/(?:__INTENTIONAL_BR__\s*)+/g, '<br><br>').trim();
}

/**
 * دالة معمارية لمعالجة وتعقيم نصوص التفاسير وأحكام التجويد والإعراب
 * تحول وسوم <br> و فواصل الأسطر إلى أسطر حقيقية منسقة وتزيل أي شوائب بصرياً
 */
function formatQuranicRichText(rawText) {
  if (rawText === null || rawText === undefined) return '';
  let s = String(rawText);
  // استبدال المسافات الصلبة
  s = s.replace(/&nbsp;/gi, ' ');
  // استبدال وسوم فواصل الأسطر والفقرات برمز مؤقت
  s = s.replace(/<br\s*[\/]?>/gi, '__QURAN_BR__');
  s = s.replace(/<\/?(p|div)[^>]*>/gi, '__QURAN_BR__');
  // إزالة أي وسوم HTML أخرى متبقية
  s = s.replace(/<[^>]+>/g, '');
  // توحيد فواصل الأسطر
  s = s.replace(/\r\n|\r/g, '\n');
  // الأسطر المزدوجة تعتبر فقرات مقصودة
  s = s.replace(/\n\s*\n+/g, '__QURAN_P__');
  // تعقيم الرموز الخاصة
  const safe = escapeHtml(s);
  // تحويل الفواصل المؤقتة والأسطر الحقيقية إلى <br>
  return safe
    .replace(/__QURAN_BR__/g, '<br><br>')
    .replace(/__QURAN_P__/g, '<br><br>')
    .replace(/\n/g, '<br>')
    .replace(/(<br>\s*){3,}/g, '<br><br>');
}

function renderAyahHoverSnippet(ayahText, verseRef = '') {

  if (!ayahText) return '';

  const clean = String(ayahText).trim();

  const maxLen = 42;

  const isTruncated = clean.length > maxLen;

  const snippet = isTruncated ? (clean.substring(0, maxLen).trim() + '...') : clean;

  const escapedFull = escapeHtml(clean);

  const escapedRef = escapeHtml(verseRef || 'نص الآية الكريمة');

  return `

    <div class="ayah-hover-pill" 

         data-full-ayah="${escapedFull}" 

         data-verse-ref="${escapedRef}" 

         tabindex="0"

         role="button"

         title="ضع مؤشر الفأرة لعرض نص الآية كاملاً (أو انقر للتثبيت والنسخ)">

      <span class="ayah-pill-icon">📖</span>

      <span class="ayah-pill-text">﴿ ${snippet} ﴾</span>

      ${isTruncated ? '<span class="ayah-pill-hint">👁️ عرض كامل</span>' : ''}

    </div>

  `;

}

let currentAyahTrigger = null;

let ayahPopoverHideTimeout = null;

let isAyahPopoverPinned = false;

function initAyahPopoverSystem() {

  let popover = document.getElementById('ayahGlobalFloatingPopover');

  if (!popover) {

    popover = document.createElement('div');

    popover.id = 'ayahGlobalFloatingPopover';

    popover.className = 'ayah-floating-popover';

    popover.innerHTML = `

      <div class="ayah-popover-header">

        <div class="ayah-popover-title">

          <span class="ayah-popover-icon">📖</span>

          <span id="ayahPopoverRefTitle" class="ayah-popover-ref">نص الآية الكريمة</span>

        </div>

        <div class="ayah-popover-actions">

          <button type="button" class="ayah-popover-copy-btn" id="ayahPopoverCopyBtn" title="نسخ نص الآية">

            <span id="ayahPopoverCopyIcon">📋</span> <span id="ayahPopoverCopyText">نسخ</span>

          </button>

          <button type="button" class="ayah-popover-close-btn" id="ayahPopoverCloseBtn" title="إغلاق">✕</button>

        </div>

      </div>

      <div class="ayah-popover-body">

        <div id="ayahPopoverFullText" class="ayah-popover-quran-text"></div>

      </div>

      <div class="ayah-popover-footer">

        <span class="ayah-popover-hint">💡 ضع الماوس على الآية للمعاينة • انقر للتثبيت أو النسخ</span>

        <span id="ayahPopoverCharCount" class="ayah-popover-char-count"></span>

      </div>

    `;

    document.body.appendChild(popover);

    // البقاء مفتوحة عند انتقال مؤشر الفأرة داخل النافذة المنبثقة

    popover.addEventListener('mouseenter', () => {

      if (ayahPopoverHideTimeout) {

        clearTimeout(ayahPopoverHideTimeout);

        ayahPopoverHideTimeout = null;

      }

    });

    // جدولة الإغلاق عند خروج مؤشر الفأرة من النافذة المنبثقة

    popover.addEventListener('mouseleave', () => {

      scheduleHideAyahPopover();

    });

    // زر الإغلاق

    document.getElementById('ayahPopoverCloseBtn')?.addEventListener('click', (e) => {

      e.stopPropagation();

      hideAyahPopover(true);

    });

    // زر النسخ

    document.getElementById('ayahPopoverCopyBtn')?.addEventListener('click', async (e) => {

      e.stopPropagation();

      const textEl = document.getElementById('ayahPopoverFullText');

      if (textEl) {

        const textToCopy = textEl.innerText.replace(/^﴿\s*|\s*﴾$/g, '').trim();

        try {

          await navigator.clipboard.writeText(textToCopy);

          const copyText = document.getElementById('ayahPopoverCopyText');

          const copyIcon = document.getElementById('ayahPopoverCopyIcon');

          if (copyText) copyText.textContent = 'تم النسخ!';

          if (copyIcon) copyIcon.textContent = '✅';

          setTimeout(() => {

            if (copyText) copyText.textContent = 'نسخ';

            if (copyIcon) copyIcon.textContent = '📋';

          }, 1800);

          showToast('تم نسخ نص الآية الكريمة إلى الحافظة بنجاح', 'success');

        } catch (err) {

          console.warn('تعذر النسخ تلقائياً:', err);

        }

      }

    });

  }

  // تفويض حدث مرور الفأرة فوق أي عنصر يحتوي على الآية

  document.addEventListener('mouseover', (e) => {

    const trigger = e.target.closest('.ayah-hover-pill, [data-full-ayah]');

    if (trigger) {

      if (ayahPopoverHideTimeout) {

        clearTimeout(ayahPopoverHideTimeout);

        ayahPopoverHideTimeout = null;

      }

      if (currentAyahTrigger !== trigger) {

        currentAyahTrigger = trigger;

        showAyahPopover(trigger, false);

      }

    }

  });

  // تفويض حدث خروج الفأرة

  document.addEventListener('mouseout', (e) => {

    const trigger = e.target.closest('.ayah-hover-pill, [data-full-ayah]');

    if (trigger) {

      if (e.relatedTarget && trigger.contains(e.relatedTarget)) {

        return;

      }

      scheduleHideAyahPopover();

    }

  });

  // تفويض حدث النقر لتثبيت / إلغاء تثبيت النافذة

  document.addEventListener('click', (e) => {

    const trigger = e.target.closest('.ayah-hover-pill, [data-full-ayah]');

    if (trigger) {

      e.preventDefault();

      e.stopPropagation();

      if (ayahPopoverHideTimeout) {

        clearTimeout(ayahPopoverHideTimeout);

        ayahPopoverHideTimeout = null;

      }

      currentAyahTrigger = trigger;

      showAyahPopover(trigger, true); // تثبيت النافذة

      return;

    }

    const pop = document.getElementById('ayahGlobalFloatingPopover');

    if (pop && !pop.contains(e.target)) {

      hideAyahPopover(true);

    }

  });

  // دعم لوحة المفاتيح: مفتاح Escape للإغلاق، ومفتاح المسافة/الإدخال للفتح

  document.addEventListener('keydown', (e) => {

    if (e.key === 'Escape') {

      hideAyahPopover(true);

    } else if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.ayah-hover-pill')) {

      const trigger = e.target.closest('.ayah-hover-pill');

      e.preventDefault();

      currentAyahTrigger = trigger;

      showAyahPopover(trigger, true);

    }

  });

  // إغلاق النافذة غير المثبتة عند التمرير

  window.addEventListener('scroll', () => {

    const pop = document.getElementById('ayahGlobalFloatingPopover');

    if (pop && pop.classList.contains('visible') && !isAyahPopoverPinned) {

      hideAyahPopover(true);

    }

  }, { passive: true, capture: true });

}

function showAyahPopover(triggerEl, pin = false) {

  const popover = document.getElementById('ayahGlobalFloatingPopover');

  if (!popover || !triggerEl) return;

  const fullAyah = triggerEl.getAttribute('data-full-ayah');

  if (!fullAyah) return;

  const verseRef = triggerEl.getAttribute('data-verse-ref') || 'نص الآية الكريمة';

  

  const titleEl = document.getElementById('ayahPopoverRefTitle');

  if (titleEl) titleEl.textContent = verseRef;

  const textEl = document.getElementById('ayahPopoverFullText');

  if (textEl) textEl.textContent = `﴿ ${fullAyah} ﴾`;

  const charCountEl = document.getElementById('ayahPopoverCharCount');

  if (charCountEl) {

    charCountEl.textContent = `${fullAyah.length} حرفاً`;

  }

  if (pin) isAyahPopoverPinned = true;

  // إظهار العنصر لحساب أبعاده

  popover.style.display = 'block';

  popover.classList.remove('visible');

  const rect = triggerEl.getBoundingClientRect();

  const popWidth = Math.min(520, window.innerWidth - 32);

  popover.style.width = `${popWidth}px`;

  const popRect = popover.getBoundingClientRect();

  const popHeight = popRect.height;

  // الحساب الرأسي: الأفضلية للظهور أسفل العنصر

  let top = rect.bottom + 8;

  if (top + popHeight > window.innerHeight - 12) {

    if (rect.top - popHeight - 8 > 10) {

      top = rect.top - popHeight - 8;

    } else {

      top = Math.max(10, window.innerHeight - popHeight - 12);

    }

  }

  // الحساب الأفقي (مع مراعاة الاتجاه RTL):

  let left = rect.right - popWidth;

  if (left < 16) left = 16;

  if (left + popWidth > window.innerWidth - 16) {

    left = window.innerWidth - popWidth - 16;

  }

  popover.style.top = `${Math.round(top)}px`;

  popover.style.left = `${Math.round(left)}px`;

  requestAnimationFrame(() => {

    popover.classList.add('visible');

  });

}

function scheduleHideAyahPopover() {

  if (isAyahPopoverPinned) return;

  if (ayahPopoverHideTimeout) clearTimeout(ayahPopoverHideTimeout);

  ayahPopoverHideTimeout = setTimeout(() => {

    hideAyahPopover(false);

  }, 220);

}

function hideAyahPopover(force = false) {

  if (!force && isAyahPopoverPinned) return;

  if (ayahPopoverHideTimeout) {

    clearTimeout(ayahPopoverHideTimeout);

    ayahPopoverHideTimeout = null;

  }

  isAyahPopoverPinned = false;

  currentAyahTrigger = null;

  const popover = document.getElementById('ayahGlobalFloatingPopover');

  if (popover) {

    popover.classList.remove('visible');

    setTimeout(() => {

      if (!popover.classList.contains('visible')) {

        popover.style.display = 'none';

      }

    }, 180);

  }

}

function formatAbsentDays(days) {

  const d = parseInt(days, 10);

  if (isNaN(d) || d <= 0) return 'اليوم الأول';

  if (d === 1) return 'يوم واحد';

  if (d === 2) return 'يومان';

  if (d >= 3 && d <= 10) return `${d} أيام`;

  return `${d} يوماً`;

}

/* =========================================================

   مزامنة ارتفاع العمود الجانبي وقائمة آخر الجلسات مع استمارة الجلسة الرئيسية

   بحيث يمتدان ويقصران معاً ويبقيان على نفس المستوى بدقة تامة

   ========================================================= */

function syncSidebarHeight() {

  if (window.innerWidth <= 1024) {

    const sidebar = document.querySelector('.session-sidebar-col');

    if (sidebar) sidebar.style.height = '';

    return;

  }

  const formCard = document.querySelector('.card-session-form');

  const sidebar = document.querySelector('.session-sidebar-col');

  if (!formCard || !sidebar) return;

  const formHeight = formCard.offsetHeight;

  if (formHeight > 50) {

    sidebar.style.height = `${formHeight}px`;

  }

}

let sessionSidebarObserver = null;

function initSidebarHeightSync() {

  const formCard = document.querySelector('.card-session-form');

  if (formCard && window.ResizeObserver) {

    if (sessionSidebarObserver) {

      sessionSidebarObserver.disconnect();

    }

    sessionSidebarObserver = new ResizeObserver(() => {

      syncSidebarHeight();

    });

    sessionSidebarObserver.observe(formCard);

  }

  window.addEventListener('resize', syncSidebarHeight);

  syncSidebarHeight();

}

/* =========================================================

   منظومة عرض وفلترة آخر الجلسات المسجلة في المقرأة

   ========================================================= */

window.recentSessionsCache = [];

window.currentRecentFilter = 'all'; // الخيار الافتراضي هو: الكل

function setRecentSessionsFilter(filterType) {

  window.currentRecentFilter = filterType || 'all';

  updateRecentFilterPillsUI();

  renderRecentSessionsList();

}
