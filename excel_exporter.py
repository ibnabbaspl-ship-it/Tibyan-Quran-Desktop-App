# -*- coding: utf-8 -*-
"""
وحدة تصدير البيانات إلى جداول Excel (.xlsx) الاحترافية بتنسيق عربي كامل (RTL)
"""

import io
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

def export_all_to_excel_bytes() -> io.BytesIO:
    """تصدير شامل لكامل قاعدة البيانات في ملف Excel يحتوي عدة أوراق عمل منسقة"""
    wb = Workbook()

    # 1. ورقة الطلاب
    ws_students = wb.active
    ws_students.title = "سجل الطلاب"
    students_headers = ["معرف النظام", "الرقم الشخصي", "الاسم الكامل", "اللقب/الكنية", "الجنس", "تاريخ الانتساب للمقرأة", "الجنسية", "بلد الإقامة", "عنوان الإقامة", "تاريخ الميلاد", "الهاتف", "ملاحظات", "تاريخ التسجيل"]
    ws_students.append(students_headers)

    students = db.get_all_students()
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

    # 7. ورقة دليل أرباع القرآن الكريم الـ 240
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

    output = io.BytesIO()
    wb.save(output)
    output.seek(0)
    return output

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
