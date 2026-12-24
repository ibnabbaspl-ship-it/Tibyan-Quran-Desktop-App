# -*- coding: utf-8 -*-
"""
موجه القرآن الكريم والتقسيمات وأحكام التجويد وموسوعة الباحث (Quran & Albahes Router)
"""

import os
import tempfile
from typing import Optional, Union
from fastapi import APIRouter, HTTPException, Query, Request

import database as db
from repositories.albahes_pack_manager import (
    check_albahes_pack_update,
    get_albahes_pack_status,
    install_albahes_from_local_file,
    pause_albahes_download,
    start_albahes_download,
)
from tajweed_rules_data import QURAN_SURAHS

router = APIRouter()

@router.get("/api/qiraat/reference")
def get_qiraat_reference():
    """القائمة المرجعية للقراء العشرة ورواتهم العشرين وطرقهم المعتمدة"""
    return db.get_qiraat_reference()

@router.get("/api/tajweed/rules")
def get_tajweed_rules():
    """الحصول على جميع أحكام التجويد مصنفة في أبوابها العشرة للقائمة المنسدلة الذكية"""
    return db.get_tajweed_rules_grouped()

@router.get("/api/quran/surahs")
def get_surahs():
    """قائمة السور القرآنية للمساعدة في إدخال بيانات التسميع"""
    return QURAN_SURAHS

@router.get("/api/quran/lookup")
def quran_lookup(
    surah: Optional[str] = None,
    ayah: Optional[int] = None,
    page: Optional[int] = None,
):
    """البحث الفوري عن نص الآية ورقم الصفحة بدلالة السورة والآية أو رقم الصفحة"""
    if surah and ayah:
        result = db.lookup_quran_ayah(surah, ayah)
        if result:
            return {"found": True, **result}
        return {"found": False, "message": "لم يتم العثور على الآية المحددة في هذه السورة"}

    if page:
        ayahs = db.get_quran_page_ayahs(page)
        if ayahs:
            return {"found": True, "page_number": page, "ayahs": ayahs, "first_ayah": ayahs[0]}
        return {"found": False, "message": "رقم الصفحة خارج نطاق المصحف الشريف"}

    if surah:
        stats = db.get_surah_stats(surah)
        if stats:
            return {"found": True, **stats}
        return {"found": False, "message": "السورة غير موجودة"}

@router.get("/api/quran/irab")
def quran_irab_lookup(surah: Union[str, int], ayah: int):
    """استرجاع الإعراب المفصل، إعراب الجمل، توجيه القراءات، وجذور الكلمات للآية الكريمة"""
    try:
        result = db.get_ayah_irab_and_tawjeeh(surah, ayah)
        if result and result.get("found"):
            return result
        return {"found": False, "message": "لم يتم العثور على بيانات إعراب لهذه الآية أو تعذر الوصول لقاعدة البيانات"}
    except Exception as e:
        return {"found": False, "error": str(e)}

@router.get("/api/quran/division")
def quran_division_lookup(
    surah: Optional[str] = None,
    ayah: Optional[int] = None,
    page: Optional[int] = None,
):
    """استخراج التقسيم القرآني الدقيق (الجزء، الحزب، الربع في الحزب 1-4، الربع في الجزء 1-8، الربع العام، وبداية الربع)"""
    div = db.get_quran_division(surah=surah, ayah=ayah, page=page)
    if div:
        return {"found": True, **div}
    return {"found": False, "message": "لم يتم العثور على تقسيم قرآني مطابق"}

@router.get("/api/quran/divisions/surahs")
def list_quran_surahs():
    """قائمة سور القرآن الكريم الـ 114 كاملة مع بياناتها الرسمية"""
    return db.get_all_quran_surahs()

@router.get("/api/quran/divisions/juzs")
def list_quran_juzs():
    """قائمة أجزاء القرآن الكريم الـ 30 مع بداياتها ونهاياتها"""
    return db.get_all_quran_juz()

@router.get("/api/quran/divisions/ahzab")
def list_quran_ahzab():
    """قائمة أحزاب القرآن الكريم الـ 60 مع بداياتها ونهاياتها"""
    return db.get_all_quran_ahzab()

@router.get("/api/quran/divisions/arbaa")
def list_quran_arbaa(juz: Optional[int] = None, hizb: Optional[int] = None, rub_overall: Optional[int] = None):
    """قائمة أرباع القرآن الكريم الـ 240 مع بداياتها وتفاصيلها"""
    return db.get_all_quran_arbaa(juz_number=juz, hizb_number=hizb, rub_overall=rub_overall)

@router.get("/api/albahes/status")
def api_albahes_status():
    """حالة حزمة موسوعة الباحث القرآني (مثبتة / غير مثبتة / قيد التحميل المستأنف)"""
    return get_albahes_pack_status()

@router.get("/api/albahes/pack/check-update")
def api_albahes_check_update():
    """فحص اختياري لتوفر إصدار أحدث من موسوعة الباحث القرآني على GitHub"""
    return check_albahes_pack_update()

@router.post("/api/albahes/pack/download/start")
def api_albahes_download_start():
    """بدء أو استئناف تحميل موسوعة الباحث القرآني من GitHub Releases (HTTP Range)"""
    return start_albahes_download()

@router.post("/api/albahes/pack/download/pause")
def api_albahes_download_pause():
    """إيقاف التحميل مؤقتاً مع الاحتفاظ بالجزء المحمّل للاستئناف لاحقاً"""
    return pause_albahes_download()

@router.post("/api/albahes/pack/install-local")
async def api_albahes_install_local(request: Request):
    """تثبيت موسوعة الباحث القرآني بدون إنترنت عبر بث الملف المحلي (.db / .db.gz / .db.xz)"""
    fd, tmp_path = tempfile.mkstemp(prefix="tibyan_albahes_local_", suffix=".pkg")
    os.close(fd)
    try:
        total = 0
        with open(tmp_path, "wb") as fout:
            async for chunk in request.stream():
                if chunk:
                    fout.write(chunk)
                    total += len(chunk)
        if total < 1024 * 100:
            raise ValueError("الملف المحدد صغير جداً ولا يصلح كحزمة موسوعة الباحث.")
        return install_albahes_from_local_file(tmp_path)
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass

@router.get("/api/albahes/verse")
def get_albahes_verse(surah: str = Query(...), ayah: int = Query(1)):
    """جلب تفاصيل الآية الموسوعية: الكلمات، الجذور، الصرف، الإعراب، التفاسير الستة، الركوع، ومتشابهات العبارات"""
    try:
        res = db.get_albahes_verse_data(surah, ayah)
        if isinstance(res, dict) and not res.get("found"):
            st = get_albahes_pack_status()
            if not st.get("installed"):
                res["missing_db"] = True
                res["pack_status"] = st
        elif isinstance(res, dict) and res.get("found"):
            try:
                from routers.mushaf import get_ayah_ruku_and_phrases
                s_num = int((res.get("ayah") or {}).get("surah_id") or 0)
                a_num = int((res.get("ayah") or {}).get("ayah_number") or ayah)
                if s_num > 0 and a_num > 0:
                    extra = get_ayah_ruku_and_phrases(s_num, a_num)
                    res["ruku"] = extra.get("ruku")
                    res["phrase_mutashabihat"] = extra.get("phrase_mutashabihat", [])
            except Exception:
                pass
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/api/albahes/search")
def search_albahes_verses(q: str = Query(...), limit: int = Query(30)):
    """بحث نصي فوري في نصوص القرآن وتفاسيره"""
    try:
        st = get_albahes_pack_status()
        if not st.get("installed"):
            return {"query": q, "count": 0, "results": [], "missing_db": True, "pack_status": st}
        results = db.search_albahes(q, limit)
        return {"query": q, "count": len(results), "results": results, "missing_db": False}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
