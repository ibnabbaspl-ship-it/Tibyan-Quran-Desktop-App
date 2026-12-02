# -*- coding: utf-8 -*-
"""
محرك التشكيل العربي الفصيح التلقائي (Offline Classical Arabic Auto-Diacritizer)
مصمم خصيصاً لأسماء المقارئ، الدور، المراكز، والمعاهد القرآنية والعلمية
يعمل محلياً 100% دون أي اعتماديات خارجية وفق قواعد النحو والصرف الفصيحة.
"""

import re
from typing import Dict, List

DIACRITICS_RE = re.compile(r"[\u064B-\u065F\u0670]")
ARABIC_WORD_RE = re.compile(r"^[\u0621-\u064A\u064B-\u065F\u0670]+$")

SUN_LETTERS = set("تثدذرزسشصضطظنل")
PREPOSITIONS = {"في", "على", "إلى", "من", "عن", "مع", "عند", "لدى", "بين", "نحو", "حول"}
NOMINATIVE_HEADS = {
    "مقرأة", "دار", "مركز", "معهد", "أكاديمية", "مؤسسة", "جمعية", "مدرسة",
    "حلقة", "حلقات", "مجمع", "روضة", "منارة", "منصة", "وقف", "وقفية",
    "رابطة", "هيئة", "مجلس", "كتاب", "كتاتيب", "جامع", "مسجد", "زاوية",
}

# معجم الألفاظ القرآنية والمؤسسية المضبوطة بالشكل الكامل (الصيغة الأساسية المجردة)
LEXICON: Dict[str, str] = {
    "مقرأة": "مَقْرَأَةُ",
    "التبيان": "التِّبْيَانِ",
    "تبيان": "تِبْيَانِ",
    "القرآن": "القُرْآنِ",
    "قرآن": "قُرْآنِ",
    "الكريم": "الكَرِيمِ",
    "كريم": "كَرِيمِ",
    "المجيد": "المَجِيدِ",
    "العظيم": "العَظِيمِ",
    "الحكيم": "الحَكِيمِ",
    "علوم": "عُلُومِ",
    "العلوم": "العُلُومِ",
    "تعليم": "تَعْلِيمِ",
    "التعليم": "التَّعْلِيمِ",
    "تحفيظ": "تَحْفِيظِ",
    "التحفيظ": "التَّحْفِيظِ",
    "تلاوة": "تِلَاوَةِ",
    "التلاوة": "التِّلَاوَةِ",
    "إقراء": "إِقْرَاءِ",
    "الإقراء": "الإِقْرَاءِ",
    "قراءات": "قِرَاءَاتِ",
    "القراءات": "القِرَاءَاتِ",
    "العشر": "العَشْرِ",
    "السبع": "السَّبْعِ",
    "تجويد": "تَجْوِيدِ",
    "التجويد": "التَّجْوِيدِ",
    "أحكام": "أَحْكَامِ",
    "الأحكام": "الأَحْكَامِ",
    "رتل": "رَتِّلْ",
    "ورتل": "وَرَتِّلِ",
    "ترتيل": "تَرْتِيلِ",
    "الترتيل": "التَّرْتِيلِ",
    "حفظ": "حِفْظِ",
    "الحفظ": "الحِفْظِ",
    "حفاظ": "حُفَّاظِ",
    "الحفاظ": "الحُفَّاظِ",
    "حافظ": "حَافِظِ",
    "الأسانيد": "الأَسَانِيدِ",
    "أسانيد": "أَسَانِيدِ",
    "السند": "السَّنَدِ",
    "سند": "سَنَدِ",
    "المتصل": "المُتَّصِلِ",
    "الإجازة": "الإِجَازَةِ",
    "الإجازات": "الإِجَازَاتِ",
    "النور": "النُّورِ",
    "نور": "نُورِ",
    "الهدى": "الهُدَى",
    "هدى": "هُدَى",
    "الفرقان": "الفُرْقَانِ",
    "فرقان": "فُرْقَانِ",
    "البيان": "البَيَانِ",
    "بيان": "بَيَانِ",
    "الضياء": "الضِّيَاءِ",
    "الإتقان": "الإِتْقَانِ",
    "إتقان": "إِتْقَانِ",
    "الإحسان": "الإِحْسَانِ",
    "إحسان": "إِحْسَانِ",
    "الرحمن": "الرَّحْمَنِ",
    "الرحيم": "الرَّحِيمِ",
    "السلام": "السَّلَامِ",
    "الإسلام": "الإِسْلَامِ",
    "الإيمان": "الإِيمَانِ",
    "التقوى": "التَّقْوَى",
    "الرشاد": "الرَّشَادِ",
    "الفلاح": "الفَلَاحِ",
    "النجاح": "النَّجَاحِ",
    "التوفيق": "التَّوْفِيقِ",
    "الفتح": "الفَتْحِ",
    "المبين": "المُبِينِ",
    "المنير": "المُنِيرِ",
    "الأزهر": "الأَزْهَرِ",
    "الأمين": "الأَمِينِ",
    "الصادق": "الصَّادِقِ",
    "دار": "دَارُ",
    "الدار": "الدَّارِ",
    "مركز": "مَرْكَزُ",
    "المركز": "المَرْكَزِ",
    "معهد": "مَعْهَدُ",
    "المعهد": "المَعْهَدِ",
    "أكاديمية": "أَكَادِيمِيَّةُ",
    "الأكاديمية": "الأَكَادِيمِيَّةِ",
    "جمعية": "جَمْعِيَّةُ",
    "الجمعية": "الجَمْعِيَّةِ",
    "مؤسسة": "مُؤَسَّسَةُ",
    "المؤسسة": "المُؤَسَّسَةِ",
    "مدرسة": "مَدْرَسَةُ",
    "المدرسة": "المَدْرَسَةِ",
    "حلقة": "حَلْقَةُ",
    "حلقات": "حَلَقَاتُ",
    "الحلقات": "الحَلَقَاتِ",
    "مجمع": "مَجْمَعُ",
    "روضة": "رَوْضَةُ",
    "منارة": "مَنَارَةُ",
    "منصة": "مِنَصَّةُ",
    "رابطة": "رَابِطَةُ",
    "وقف": "وَقْفُ",
    "وقفية": "وَقْفِيَّةُ",
    "مسجد": "مَسْجِدِ",
    "المسجد": "المَسْجِدِ",
    "جامع": "جَامِعِ",
    "الجامع": "الجَامِعِ",
    "الإلكترونية": "الإِلِكْتُرُونِيَّةُ",
    "العالمية": "العَالَمِيَّةُ",
    "الدولية": "الدَّوْلِيَّةُ",
    "المباركة": "المُبَارَكَةُ",
    "الخيرية": "الخَيْرِيَّةُ",
    "الشرعية": "الشَّرْعِيَّةُ",
    "الإسلامية": "الإِسْلَامِيَّةُ",
    "العربية": "العَرَبِيَّةُ",
    "الأولى": "الأُولَى",
    "الشاملة": "الشَّامِلَةُ",
    "المتخصصة": "المُتَخَصِّصَةُ",
    "المتقنة": "المُتْقِنَةُ",
    "الإمام": "الإِمَامِ",
    "إمام": "إِمَامِ",
    "الشيخ": "الشَّيْخِ",
    "شيخ": "شَيْخِ",
    "نافع": "نَافِعٍ",
    "حفص": "حَفْصٍ",
    "عاصم": "عَاصِمٍ",
    "ورش": "وَرْشٍ",
    "قالون": "قَالُونَ",
    "الكسائي": "الكِسَائِيِّ",
    "الشاطبي": "الشَّاطِبِيِّ",
    "الشاطبية": "الشَّاطِبِيَّةِ",
    "الجزري": "الجَزَرِيِّ",
    "الجزرية": "الجَزَرِيَّةِ",
    "الداني": "الدَّانِي",
    "ابن": "ابْنِ",
    "بن": "بْنِ",
    "أبي": "أَبِي",
    "عبد": "عَبْدِ",
    "الله": "اللَّهِ",
    "لله": "لِلَّهِ",
    "السنة": "السُّنَّةِ",
    "الحديث": "الحَدِيثِ",
    "الفقه": "الفِقْهِ",
    "العقيدة": "العَقِيدَةِ",
    "اللغة": "اللُّغَةِ",
    "الدراسات": "الدِّرَاسَاتِ",
    "التفسير": "التَّفْسِيرِ",
    "تفسير": "تَفْسِيرِ",
    "أصول": "أُصُولِ",
    "الأصول": "الأُصُولِ",
    "طلاب": "طُلَّابِ",
    "الطلاب": "الطُّلَّابِ",
    "طالبات": "طَالِبَاتِ",
    "الطالبات": "الطَّالِبَاتِ",
    "البنين": "البَنِينَ",
    "البنات": "البَنَاتِ",
    "الفتيات": "الفَتَيَاتِ",
    "الناشئة": "النَّاشِئَةِ",
    "الكبار": "الكِبَارِ",
    "الأطفال": "الأَطْفَالِ",
    "التدبر": "التَّدَبُّرِ",
    "تدبر": "تَدَبُّرِ",
    "العمل": "العَمَلِ",
    "الحلق": "الحِلَقِ",
    "مشاريع": "مَشَارِيعِ",
    "مشروع": "مَشْرُوعُ",
    "برنامج": "بَرْنَامَجُ",
    "نور": "نُورِ",
    "الكتاب": "الكِتَابِ",
    "الحكمة": "الحِكْمَةِ",
    "الألباب": "الأَلْبَابِ",
    "البصائر": "البَصَائِرِ",
    "المعالي": "المَعَالِي",
    "الهمم": "الهِمَمِ",
    "الرياض": "الرِّيَاضِ",
    "مكة": "مَكَّةَ",
    "المدينة": "المَدِينَةِ",
    "المنورة": "المُنَوَّرَةِ",
    "المكرمة": "المُكَرَّمَةِ",
    "في": "فِي",
    "على": "عَلَى",
    "إلى": "إِلَى",
    "من": "مِنْ",
    "عن": "عَنْ",
    "مع": "مَعَ",
    "بين": "بَيْنَ",
    "أهل": "أَهْلِ",
    "الأهل": "الأَهْلِ",
    "خاصته": "خَاصَّتِهِ",
    "خيركم": "خَيْرُكُمْ",
    "تعلم": "تَعَلَّمَ",
    "وعلمه": "وَعَلَّمَهُ",
}


def strip_diacritics(text: str) -> str:
    return DIACRITICS_RE.sub("", text or "")


def _has_diacritics(word: str) -> bool:
    return bool(DIACRITICS_RE.search(word))


def _apply_grammatical_ending(diacritized: str, force_genitive: bool, is_first_head: bool) -> str:
    if not diacritized:
        return diacritized
    plain = strip_diacritics(diacritized)
    if plain in PREPOSITIONS or plain in {"الله", "لله", "رتل", "ورتل"}:
        return diacritized
    # إذا انتهى بحرف علة أو ألف مقصورة فلا نضيف حركة
    if plain.endswith(("ا", "ى", "و", "ي")) and not plain.endswith("يّ"):
        return diacritized

    # إزالة الحركة الأخيرة الحالية فقط لضبط الإعراب
    trimmed = re.sub(r"[\u064B-\u0650\u0652]+$", "", diacritized)
    if force_genitive:
        return trimmed + "ِ"
    if is_first_head and plain in NOMINATIVE_HEADS:
        return trimmed + "ُ"
    return diacritized


def _rule_based_diacritize_word(word: str, force_genitive: bool) -> str:
    """تشكيل قياسي للألفاظ غير المدرجة في المعجم وفق قواعد الصرف والنحو."""
    plain = strip_diacritics(word)
    if not plain or not ARABIC_WORD_RE.match(plain):
        return word

    prefix = ""
    stem = plain

    # فحص السوابق الأحادية (و، ف، ب، ل، ك)
    if len(stem) > 3 and stem[0] in ("و", "ف", "ب", "ل", "ك"):
        p_ch = stem[0]
        rest = stem[1:]
        # معالجة لام الجر المتصلة بـ "ال" التعريف (مثل: للقرآن، للإقراء، للنور)
        if p_ch == "ل" and rest.startswith("ل") and len(rest) > 2:
            al_candidate = "ا" + rest
            if al_candidate in LEXICON:
                stemmed = LEXICON[al_candidate]
                stemmed = _apply_grammatical_ending(stemmed, True, False)
                if stemmed.startswith("ال"):
                    stemmed = "لِ" + stemmed[1:]
                return stemmed
            inner = rest[1:]
            if inner in LEXICON:
                stemmed = _apply_grammatical_ending(LEXICON[inner], True, False)
                if inner[0] in SUN_LETTERS:
                    return "لِل" + inner[0] + "ّ" + stemmed[1:]
                return "لِلْ" + stemmed
        if rest in LEXICON:
            p_vowel = "ِ" if p_ch in ("ب", "ل", "ك") else "َ"
            stemmed = LEXICON[rest]
            if p_ch in ("ب", "ل"):
                stemmed = _apply_grammatical_ending(stemmed, True, False)
            return f"{p_ch}{p_vowel}{stemmed}"
        if rest.startswith("ال") and len(rest) > 4:
            prefix = p_ch + ("ِ" if p_ch in ("ب", "ل") else "َ")
            stem = rest
            if p_ch in ("ب", "ل"):
                force_genitive = True
        elif p_ch == "ل" and len(rest) >= 3:
            # مثل: لتعليم، لتحفيظ، لإقراء
            if rest in LEXICON:
                return "لِ" + _apply_grammatical_ending(LEXICON[rest], True, False)
            prefix = "لِ"
            stem = rest
            force_genitive = True
        elif p_ch in ("و", "ف") and len(rest) >= 3:
            prefix = p_ch + "َ"
            stem = rest

    # معالجة "ال" التعريف (شمسية / قمرية)
    al_prefix = ""
    if stem.startswith("ال") and len(stem) > 3:
        inner = stem[2:]
        if inner in LEXICON:
            res = LEXICON[inner]
            if inner[0] in SUN_LETTERS:
                res = inner[0] + "ّ" + res[1:]
                al_prefix = "ال"
            else:
                al_prefix = "الْ"
            out = prefix + al_prefix + res
            return _apply_grammatical_ending(out, force_genitive, False)
        if inner[0] in SUN_LETTERS:
            al_prefix = "ال"
            stem = inner
            sun_shaddah = True
        else:
            al_prefix = "الْ"
            stem = inner
            sun_shaddah = False
    else:
        sun_shaddah = False

    if stem in LEXICON:
        out = prefix + al_prefix + LEXICON[stem]
        return _apply_grammatical_ending(out, force_genitive, False)

    # تشكيل صرفي متوازن للكلمات غير المعروفة
    chars = list(stem)
    out_parts: List[str] = []
    n = len(chars)
    for i, ch in enumerate(chars):
        is_last = (i == n - 1)
        prev_ch = chars[i - 1] if i > 0 else ""
        next_ch = chars[i + 1] if i < n - 1 else ""

        part = ch
        if i == 0 and sun_shaddah:
            part += "ّ"

        if is_last:
            if ch == "ة":
                part += "ِ" if force_genitive else "ُ"
            elif ch not in ("ا", "ى", "و", "ي"):
                part += "ِ" if force_genitive else "ِ"
        else:
            if ch in ("ا", "ى"):
                pass  # حرف مد
            elif ch == "و" and prev_ch not in ("", "و") and next_ch not in ("ا", "و", "ي"):
                pass  # مد بالواو غالباً
            elif ch == "ي" and i > 0 and next_ch not in ("ا", "و", "ي", "ة"):
                pass  # مد بالياء غالباً
            elif next_ch == "ا":
                part += "َ"
            elif next_ch == "و":
                part += "ُ"
            elif next_ch == "ي":
                part += "ِ"
            elif next_ch == "ة":
                part += "َ"
            elif i == 0 and ch == "م" and n >= 4:
                part += "َ"
            elif i == 0 and ch in ("إ", "ا"):
                part += "ِ" if ch == "إ" else "َ"
            elif i == 0 and ch == "أ":
                part += "َ"
            else:
                part += "َ"

        out_parts.append(part)

    return prefix + al_prefix + "".join(out_parts)


def auto_diacritize_arabic(text: str) -> str:
    """
    تشكيل النص العربي تلقائياً طبقاً لقواعد اللغة العربية الفصيحة.
    يحافظ على الكلمات غير العربية وعلامات الترقيم كما هي.
    """
    if not text or not text.strip():
        return ""

    tokens = re.findall(r"\s+|[^\s]+", text.strip())
    result_tokens: List[str] = []
    word_index = 0
    prev_plain = ""

    for tok in tokens:
        if tok.isspace():
            result_tokens.append(" ")
            continue

        # فصل علامات الترقيم المحيطة بالكلمة إن وجدت
        m = re.match(r"^([^\u0621-\u064A\u064B-\u065F\u0670]*)(.+?)([^\u0621-\u064A\u064B-\u065F\u0670]*)$", tok)
        if not m:
            result_tokens.append(tok)
            continue

        lead_punc, core, trail_punc = m.groups()
        plain = strip_diacritics(core)

        if not plain or not ARABIC_WORD_RE.match(plain):
            result_tokens.append(tok)
            continue

        is_first = (word_index == 0)
        force_genitive = (
            prev_plain in PREPOSITIONS
            or (word_index > 0 and not is_first and prev_plain in NOMINATIVE_HEADS)
            or (word_index > 0 and plain.startswith("ال"))
        )

        # إذا أدخل المستخدم كلمة مشكولة بالفعل بوضوح (أكثر من حركتين) نحافظ على تشكيله
        if len(DIACRITICS_RE.findall(core)) >= 2:
            diacritized = core
        elif plain in LEXICON:
            diacritized = _apply_grammatical_ending(LEXICON[plain], force_genitive, is_first)
        else:
            diacritized = _rule_based_diacritize_word(core, force_genitive)

        result_tokens.append(f"{lead_punc}{diacritized}{trail_punc}")
        prev_plain = plain
        word_index += 1

    return "".join(result_tokens).strip()
