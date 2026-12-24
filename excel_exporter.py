# -*- coding: utf-8 -*-
"""
وحدة تصدير البيانات إلى جداول Excel (.xlsx) الاحترافية بتنسيق عربي كامل (RTL)
"""

import io
import openpyxl
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
import database as db

HEADER_FILL = PatternFill(start_color="064E3B", end_color="064E3B", fill_type="solid")  # زمردي غامق
HEADER_FONT = Font(name="Segoe UI", size=11, bold=True, color="FFFFFF")
CELL_FONT = Font(name="Segoe UI", size=10)
ALIGN_CENTER = Alignment(horizontal="center", vertical="center", wrap_text=True)
ALIGN_RIGHT = Alignment(horizontal="right", vertical="center", wrap_text=True)

THIN_BORDER = Border(
    left=Side(style='thin', color='CBD5E1'),
    right=Side(style='thin', color='CBD5E1'),
    top=Side(style='thin', color='CBD5E1'),
    bottom=Side(style='thin', color='CBD5E1')
)

def apply_sheet_styling(ws, title: str):
    """تطبيق النمط العربي اليميني وعرض الأعمدة التلقائي"""
    ws.sheet_properties.tabColor = "064E3B"
    ws.views.sheetView[0].rightToLeft = True

    # ضبط عروض الأعمدة
    for col in ws.columns:
        max_len = 0
        col_letter = get_column_letter(col[0].column)
        for cell in col:
            val_str = str(cell.value or '')
            max_len = max(max_len, len(val_str))
        ws.column_dimensions[col_letter].width = max(max_len + 4, 12)

def _fetch_students_for_export(scope: str = "active"):
    """قراءة صافية للطلاب للتصدير دون تعديل حالة الأرشفة ومع دعم نطاق المقرئ النشط أو كامل المقرأة"""
    import encryption_utils as enc
    from repositories.core import get_current_sheikh_id

    sh_id = get_current_sheikh_id() if scope == "active" else None
    conn = db.get_connection()
    try:
        if sh_id:
            rows = conn.execute(
                "SELECT * FROM students WHERE COALESCE(is_deleted, 0) = 0 AND assigned_sheikh_id = ? ORDER BY id ASC",
                (int(sh_id),),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM students WHERE COALESCE(is_deleted, 0) = 0 ORDER BY id ASC"
            ).fetchall()
    finally:
        conn.close()

    result = []
    for r in rows:
        d = dict(r)
        for f in ("name", "nickname", "phone", "address", "notes"):
            if d.get(f):
                d[f] = enc.decrypt_field_value(d[f])
        result.append(d)
    return result

def export_all_to_excel_bytes(scope: str = "active") -> io.BytesIO:
    """تصدير شامل لكامل قاعدة البيانات في ملف Excel يحتوي عدة أوراق عمل منسقة"""
    wb = Workbook()

    # 1. ورقة الطلاب
    ws_students = wb.active
    ws_students.title = "سجل الطلاب"
    students_headers = ["معرف النظام", "الرقم الشخصي", "الاسم الكامل", "اللقب/الكنية", "الجنس", "تاريخ الانتساب للمقرأة", "الجنسية", "بلد الإقامة", "عنوان الإقامة", "تاريخ الميلاد", "الهاتف", "ملاحظات", "تاريخ التسجيل"]
    ws_students.append(students_headers)

    students = _fetch_students_for_export(scope=scope)
    for s in students:
        ws_students.append([
            s["id"], s.get("student_number") or "-", s["name"], s["nickname"] or "-", s.get("gender") or "ذكر", s.get("enrollment_date") or "-", s.get("nationality") or "-",
            s.get("country") or "-", s.get("address") or "-", s.get("dob") or "-", s.get("phone") or "-", s.get("notes") or "-", s.get("created_at") or "-"
        ])

    style_table(ws_students, len(students_headers), len(students) + 1)
    apply_sheet_styling(ws_students, "سجل الطلاب")

    # 2. ورقة الجلسات والتسميع
    ws_sessions = wb.create_sheet(title="سجل الجلسات والتسميع")
    sessions_headers = ["معرف الجلسة", "اسم الطالب", "الشيخ المقرئ المستمع", "التاريخ", "الحالة", "عذر الغياب", "السورة", "من آية", "إلى آية", "رقم الصفحة", "رقم الجزء", "رقم الحزب", "رقم الربع", "بداية الربع", "نص الآية الكريمة", "أحكام التجويد والملاحظات", "التقدير", "وقت البداية", "وقت النهاية", "المدة المستغرقة"]
    ws_sessions.append(sessions_headers)

    sessions = db.get_sessions(limit=15000)
    for sess in sessions:
        status_ar = "حاضر" if sess["attendance_status"] == "present" else "غائب"
        surah_disp = sess["surah"] or "-"
        if sess.get("to_surah") and sess["to_surah"] != sess.get("surah"):
            surah_disp = f"من {sess['surah']} إلى {sess['to_surah']}"
        sh_disp = f"{sess.get('sheikh_title') + ' ' if sess.get('sheikh_title') else ''}{sess.get('sheikh_name') or '-'}"
        ws_sessions.append([
            sess["id"], sess["student_name"], sh_disp, sess["session_date"], status_ar,
            sess["absence_reason"] or "-", surah_disp, sess["from_verse"] or "-",
            sess["to_verse"] or "-", sess["page_number"] or "-", sess.get("juz_number") or "-",
            sess.get("hizb_number") or "-", sess.get("rub_in_hizb") or sess.get("rub_number") or "-",
            sess.get("rub_start_text") or "-", sess.get("ayah_text") or "-",
            sess["tajweed_errors_text"] or "-", sess["grade"] or "-", sess.get("start_time") or "-", sess.get("end_time") or "-", sess.get("duration_display") or "-"
        ])

    style_table(ws_sessions, len(sessions_headers), len(sessions) + 1)
    apply_sheet_styling(ws_sessions, "سجل الجلسات والتسميع")

    # 3. ورقة الحضور والغياب التفصيلية
    ws_attendance = wb.create_sheet(title="تقرير الحضور والغياب")
    att_headers = ["رقم الجلسة", "اسم الطالب", "الشيخ المقرئ", "تاريخ الحصة", "الحالة", "سبب الغياب (إن وجد)"]
    ws_attendance.append(att_headers)

    att_report = db.get_attendance_report()
    for rec in att_report["records"]:
        st = "حاضر" if rec["attendance_status"] == "present" else "غائب"
        sh_disp = f"{rec.get('sheikh_title') + ' ' if rec.get('sheikh_title') else ''}{rec.get('sheikh_name') or '-'}"
        ws_attendance.append([
            rec["id"], rec["student_name"], sh_disp, rec["session_date"], st, rec["absence_reason"] or "-"
        ])

    style_table(ws_attendance, len(att_headers), len(att_report["records"]) + 1)
    apply_sheet_styling(ws_attendance, "تقرير الحضور والغياب")

    # 4. ورقة سجل الإجازات
    ws_ijazahs = wb.create_sheet(title="سجل الإجازات القرآنية")
    ij_headers = ["رقم السجل", "اسم الطالب", "الشيخ المجيز", "الجنسية", "تاريخ المنح", "نوع الإجازة والرواية", "السند / الراوي", "شروط الإجازة", "رقم الشهادة"]
    ws_ijazahs.append(ij_headers)

    ijazahs = db.get_all_ijazahs()
    for ij in ijazahs:
        sh_disp = f"{ij.get('sheikh_title') + ' ' if ij.get('sheikh_title') else ''}{ij.get('sheikh_name') or '-'}"
        ws_ijazahs.append([
            ij["id"], ij["student_name"], sh_disp, ij["nationality"] or "-", ij["date_obtained"],
            ij["ijazah_type"], ij["rawi_sanad"] or "-", ij["conditions"] or "-", ij["certificate_number"] or "-"
        ])

    style_table(ws_ijazahs, len(ij_headers), len(ijazahs) + 1)
    apply_sheet_styling(ws_ijazahs, "سجل الإجازات القرآنية")

    # 5. ورقة سجل المشايخ والمقرئين
    ws_sheikhs = wb.create_sheet(title="سجل المشايخ والمقرئين")
    sheikhs_headers = ["معرف النظام", "اللقب / الكنية", "اسم الشيخ المقرئ", "القراءات والأسانيد", "الهاتف", "البريد الإلكتروني", "البلد", "حالة النشاط", "جلسات الاستماع", "عدد الطلاب", "الإجازات الممنوحة", "ملاحظات"]
    ws_sheikhs.append(sheikhs_headers)

    sheikhs = db.get_all_sheikhs()
    for sh in sheikhs:
        status_txt = "نشط" if sh.get("is_active") else "متوقف"
        ws_sheikhs.append([
            sh["id"], sh.get("title_kunya") or "-", sh["name"], sh.get("qiraat_sanad") or "-",
            sh.get("phone") or "-", sh.get("email") or "-", sh.get("country") or "-",
            status_txt, sh.get("total_sessions") or 0, sh.get("student_count") or 0,
            sh.get("total_ijazahs") or 0, sh.get("notes") or "-"
        ])

    style_table(ws_sheikhs, len(sheikhs_headers), len(sheikhs) + 1)
    apply_sheet_styling(ws_sheikhs, "سجل المشايخ والمقرئين")

    # 6. ورقة ملخص أخطاء التجويد
    ws_errors = wb.create_sheet(title="إحصاء أخطاء التجويد")
    err_headers = ["الحكم التجويدي", "الباب الرئيسي", "عدد مرات التسجيل والوقوع"]
    ws_errors.append(err_headers)

    conn = db.get_connection()
    cur = conn.cursor()
    cur.execute("""
    SELECT error_rule, category, COUNT(*) as cnt
    FROM session_errors
    GROUP BY error_rule
    ORDER BY cnt DESC
    """)
    err_rows = cur.fetchall()
    conn.close()

    for er in err_rows:
        ws_errors.append([er["error_rule"], er["category"], er["cnt"]])

    style_table(ws_errors, len(err_headers), len(err_rows) + 1)
    apply_sheet_styling(ws_errors, "إحصاء أخطاء التجويد")

    # 7. ورقة سجل الختمات ومسارات القراءة (تغطية كاملة للبداية والنهاية والرواية والقراءة والجمع)
    ws_khatmahs = wb.create_sheet(title="الختمات ومسارات القراءة")
    kh_headers = [
        "اسم الطالب", "الرقم الشخصي", "الشيخ المقرئ", "نظام القراءة",
        "الإمام / القارئ", "الراوي", "الطريق", "رقم الختمة",
        "تاريخ البداية", "تاريخ الانتهاء", "حالة الختمة", "أسلوب القراءة", "ملاحظات"
    ]
    ws_khatmahs.append(kh_headers)
    conn_kh = db.get_connection()
    try:
        kh_rows = conn_kh.execute("""
            SELECT k.*, s.name AS student_name, s.student_number, sh.name AS sheikh_name
            FROM student_khatmahs k
            LEFT JOIN students s ON s.id = k.student_id
            LEFT JOIN sheikhs sh ON sh.id = k.sheikh_id
            ORDER BY k.id DESC
        """).fetchall()
    finally:
        conn_kh.close()

    import encryption_utils as _enc
    for kr in kh_rows:
        sname = _enc.decrypt_field_value(kr["student_name"] or "")
        ws_khatmahs.append([
            sname,
            kr["student_number"] or "",
            kr["sheikh_name"] or "",
            kr["qiraat_type"] or "رواية مفردة",
            kr["qari"] or "",
            kr["rawi"] or "",
            kr["tareeq"] or "",
            kr["khatmah_number"] or 1,
            kr["start_date"] or "",
            kr["completion_date"] or "",
            kr["status_text"] or kr["status"] or "",
            kr["reading_mode"] or "",
            kr["notes"] or "",
        ])
    style_table(ws_khatmahs, len(kh_headers), len(kh_rows) + 1)
    apply_sheet_styling(ws_khatmahs, "الختمات ومسارات القراءة")

    # 8. ورقة دليل أرباع القرآن الكريم الـ 240
    ws_arbaa = wb.create_sheet(title="فهرس أرباع القرآن (240 ربعاً)")
    arbaa_headers = ["الربع العام", "الجزء", "الحزب", "الربع في الحزب", "مسمى الربع", "الربع في الجزء", "السورة", "بداية الآية", "الصفحة", "نص بداية الربع"]
    ws_arbaa.append(arbaa_headers)

    arbaa_list = db.get_all_quran_arbaa()
    for ar in arbaa_list:
        ws_arbaa.append([
            ar["rub_overall"], ar["juz_number"], ar["hizb_number"], ar["rub_in_hizb"],
            ar["rub_in_hizb_label"], ar["rub_in_juz"], ar["surah_name"], ar["start_ayah"],
            ar["start_page"], ar["start_text"]
        ])

    style_table(ws_arbaa, len(arbaa_headers), len(arbaa_list) + 1)
    apply_sheet_styling(ws_arbaa, "فهرس أرباع القرآن (240 ربعاً)")

    wb.properties.keywords = "tibyan_export_v1"
    output = io.BytesIO()
    wb.save(output)
    output.seek(0)
    return output

def generate_smart_import_template_bytes() -> io.BytesIO:
    """توليد قالب إكسل التبيان الذكي (.xlsx) بقوائم منسدلة مدمجة (Data Validation) للمبتدئين والمقرئين"""
    from openpyxl.worksheet.datavalidation import DataValidation

    wb = openpyxl.Workbook()
    wb.properties.title = "قالب استيراد بيانات مقرأة التبيان الذكي"
    wb.properties.creator = "مقرأة التبيان لعلوم القرآن"
    wb.properties.keywords = "tibyan_template_v1"

    # ورقة مرجعية مخفية للقوائم المنسدلة
    ws_lists = wb.create_sheet(title="_Lists")
    ws_lists.sheet_state = "hidden"
    qiraat_systems = ["رواية مفردة", "قراءة براوييها", "جمع بالقراءات"]
    riwayat_list = [
        "حفص عن عاصم", "شعبة عن عاصم", "ورش عن نافع", "قالون عن نافع",
        "البزي عن ابن كثير", "قنبل عن ابن كثير", "الدوري عن أبي عمرو", "السوسي عن أبي عمرو",
        "هشام عن ابن عامر", "ابن ذكوان عن ابن عامر", "خلف عن حمزة", "خلاد عن حمزة",
        "أبو الحارث عن الكسائي", "الدوري عن الكسائي", "ابن وردان عن أبي جعفر", "ابن جماز عن أبي جعفر",
        "رويس عن يعقوب", "روح عن يعقوب", "إسحاق عن خلف العاشر", "إدريس عن خلف العاشر",
        "قراءة نافع", "قراءة ابن كثير", "قراءة أبي عمرو", "قراءة ابن عامر", "قراءة عاصم",
        "قراءة حمزة", "قراءة الكسائي", "قراءة أبي جعفر", "قراءة يعقوب", "قراءة خلف العاشر",
        "جمع القراءات السبع (الشاطبية)", "جمع القراءات العشر الصغرى (الشاطبية والدرة)", "جمع القراءات العشر الكبرى (الطيبة)"
    ]
    reading_modes = ["القراءة نظراً من المصحف", "القراءة غيباً من الحفظ"]
    khatmah_statuses = ["قيد القراءة", "ختمة مكتملة بدون إجازة", "ختمة مكتملة مع إجازة"]
    genders = ["ذكر", "أنثى"]

    for i, v in enumerate(qiraat_systems, 1): ws_lists.cell(row=i, column=1, value=v)
    for i, v in enumerate(riwayat_list, 1): ws_lists.cell(row=i, column=2, value=v)
    for i, v in enumerate(reading_modes, 1): ws_lists.cell(row=i, column=3, value=v)
    for i, v in enumerate(khatmah_statuses, 1): ws_lists.cell(row=i, column=4, value=v)
    for i, v in enumerate(genders, 1): ws_lists.cell(row=i, column=5, value=v)

    # 1. الورقة الأولى (الأساسية): الطلاب ومسارات الختمات والإجازات
    ws1 = wb.active
    ws1.title = "الطلاب ومسارات الختمات"
    h1 = [
        "الاسم الكامل", "اللقب/الكنية", "الجنس", "الهاتف", "الجنسية", "بلد الإقامة",
        "نظام القراءة", "الرواية / القراءة / الجمع", "الطريق", "أسلوب القراءة",
        "رقم الختمة", "حالة الختمة", "تاريخ بداية الختمة", "تاريخ انتهاء الختمة",
        "تاريخ الإجازة", "رقم شهادة الإجازة", "ملاحظات"
    ]
    ws1.append(h1)
    # صف مثال توضيحي
    ws1.append([
        "مثال: عبد الله بن محمد السالم", "أبو محمد", "ذكر", "0500000000", "سعودي", "المملكة العربية السعودية",
        "رواية مفردة", "حفص عن عاصم", "من طريق الشاطبية", "القراءة غيباً من الحفظ",
        1, "ختمة مكتملة مع إجازة", "2024-01-10", "2025-02-20",
        "2025-02-25", "IJ-2025-001", "مثال توضيحي (يمكنك مسحه أو تعديله)"
    ])
    style_table(ws1, len(h1), 2)
    apply_sheet_styling(ws1, "الطلاب ومسارات الختمات")

    # ربط القوائم المنسدلة (Data Validation) للصفوف 2..500
    dv_gender = DataValidation(type="list", formula1="=_Lists!$E$1:$E$2", allow_blank=True)
    dv_sys = DataValidation(type="list", formula1="=_Lists!$A$1:$A$3", allow_blank=True)
    dv_riw = DataValidation(type="list", formula1=f"=_Lists!$B$1:$B${len(riwayat_list)}", allow_blank=True)
    dv_mode = DataValidation(type="list", formula1="=_Lists!$C$1:$C$2", allow_blank=True)
    dv_stat = DataValidation(type="list", formula1="=_Lists!$D$1:$D$3", allow_blank=True)
    for dv, col in [(dv_gender, "C"), (dv_sys, "G"), (dv_riw, "H"), (dv_mode, "J"), (dv_stat, "L")]:
        ws1.add_data_validation(dv)
        dv.add(f"{col}2:{col}500")

    # 2. الورقة الثانية: سجل الجلسات (اختياري)
    ws2 = wb.create_sheet(title="سجل الجلسات")
    h2 = ["اسم الطالب", "تاريخ الجلسة", "الحالة", "من سورة", "من آية", "إلى سورة", "إلى آية", "التقدير", "الملاحظات والأحكام"]
    ws2.append(h2)
    ws2.append(["مثال: عبد الله بن محمد السالم", "2025-01-15", "حاضر", "البقرة", 1, "البقرة", 25, "ممتاز (إتقان تام مع الضبط)", "قراءة متقنة"])
    style_table(ws2, len(h2), 2)
    apply_sheet_styling(ws2, "سجل الجلسات")

    # 3. الورقة الثالثة: سجل الإجازات (اختياري)
    ws3 = wb.create_sheet(title="سجل الإجازات")
    h3 = ["اسم الطالب", "نوع الإجازة والرواية", "السند / الراوي", "تاريخ المنح", "رقم الشهادة", "شروط الإجازة"]
    ws3.append(h3)
    ws3.append(["مثال: عبد الله بن محمد السالم", "إجازة برواية حفص عن عاصم من طريق الشاطبية", "عن عاصم الكوفي", "2025-02-25", "IJ-2025-001", "أُجيز بالإقراء مع التثبت ومراعاة أحكام التجويد"])
    style_table(ws3, len(h3), 2)
    apply_sheet_styling(ws3, "سجل الإجازات")

    output = io.BytesIO()
    wb.save(output)
    output.seek(0)
    return output

def export_all_to_json_dict(scope: str = "active") -> dict:
    """تصدير هرمي شامل (JSON) متوافق 100% مع إعادة الاستيراد في مقرأة التبيان"""
    import encryption_utils as _enc
    from repositories.core import get_current_sheikh_id, set_current_sheikh_id

    prev_sh = get_current_sheikh_id()
    try:
        students = _fetch_students_for_export(scope=scope)
        if scope == "all":
            set_current_sheikh_id(None)
        sheikhs = db.get_all_sheikhs()

        conn = db.get_connection()
        try:
            s_ids = [int(s["id"]) for s in students]
            khatmahs = []
            paths = []
            sessions = []
            ijazahs = []
            if s_ids:
                ph = ",".join(["?"] * len(s_ids))
                khatmahs = [dict(r) for r in conn.execute(f"SELECT * FROM student_khatmahs WHERE student_id IN ({ph}) ORDER BY id ASC", s_ids).fetchall()]
                paths = [dict(r) for r in conn.execute(f"SELECT * FROM student_reading_paths WHERE student_id IN ({ph}) ORDER BY id ASC", s_ids).fetchall()]
                sessions = [dict(r) for r in conn.execute(f"SELECT * FROM sessions WHERE student_id IN ({ph}) ORDER BY id ASC LIMIT 20000", s_ids).fetchall()]
                ijazahs = [dict(r) for r in conn.execute(f"SELECT * FROM ijazahs WHERE student_id IN ({ph}) ORDER BY id ASC", s_ids).fetchall()]
        finally:
            conn.close()

        return {
            "format": "tibyan_export_json_v1",
            "exported_at": __import__("datetime").datetime.now().isoformat(),
            "scope": scope,
            "counts": {
                "sheikhs": len(sheikhs),
                "students": len(students),
                "reading_paths": len(paths),
                "khatmahs": len(khatmahs),
                "sessions": len(sessions),
                "ijazahs": len(ijazahs),
            },
            "sheikhs": sheikhs,
            "students": students,
            "reading_paths": paths,
            "khatmahs": khatmahs,
            "sessions": sessions,
            "ijazahs": ijazahs,
        }
    finally:
        set_current_sheikh_id(prev_sh)

def export_students_to_csv_bytes(scope: str = "active") -> io.BytesIO:
    """تصدير مسطح UTF-8-BOM للطلاب ومسارات القراءة والختمات جاهز لـ Excel العربي"""
    import csv
    from repositories.core import get_current_sheikh_id, set_current_sheikh_id

    prev_sh = get_current_sheikh_id()
    try:
        students = _fetch_students_for_export(scope=scope)
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow([
            "الاسم الكامل", "اللقب/الكنية", "الرقم الشخصي", "الجنس", "الهاتف",
            "الجنسية", "بلد الإقامة", "تاريخ الانتساب", "أسلوب القراءة",
            "الرواية / القراءة / الجمع", "رقم الختمة", "ملاحظات"
        ])
        for st in students:
            writer.writerow([
                st.get("name") or "",
                st.get("nickname") or "",
                st.get("student_number") or "",
                st.get("gender") or "ذكر",
                st.get("phone") or "",
                st.get("nationality") or "",
                st.get("country") or "",
                st.get("enrollment_date") or "",
                st.get("reading_mode") or "",
                st.get("target_qiraat") or "",
                st.get("current_khatmah_number") or 1,
                st.get("notes") or "",
            ])
        raw = ("\ufeff" + buf.getvalue()).encode("utf-8")
        out = io.BytesIO(raw)
        out.seek(0)
        return out
    finally:
        set_current_sheikh_id(prev_sh)

def style_table(ws, col_count: int, row_count: int):
    """تطبيق التنسيق اللوني والحدود على الجدول"""
    # ترويسة الجدول
    for col_idx in range(1, col_count + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = ALIGN_CENTER
        cell.border = THIN_BORDER
        ws.row_dimensions[1].height = 28

    # خلايا البيانات
    for r_idx in range(2, row_count + 1):
        ws.row_dimensions[r_idx].height = 22
        # تلوين متناوب خفيف
        row_fill = PatternFill(start_color="F8FAFC", end_color="F8FAFC", fill_type="solid") if r_idx % 2 == 0 else PatternFill(fill_type=None)
        for col_idx in range(1, col_count + 1):
            cell = ws.cell(row=r_idx, column=col_idx)
            cell.font = CELL_FONT
            cell.border = THIN_BORDER
            cell.alignment = ALIGN_RIGHT if col_idx in [2, 10] else ALIGN_CENTER
            if row_fill.fill_type:
                cell.fill = row_fill
