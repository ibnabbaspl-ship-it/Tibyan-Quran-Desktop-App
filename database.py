# -*- coding: utf-8 -*-
"""
وحدة إدارة قاعدة البيانات المجمعة (Facade) لنظام مقرأة التبيان
تعيد تصدير كافة المستودعات المجالية من repositories/ لضمان التوافقية الكاملة 100%
"""

# -*- coding: utf-8 -*-
import sqlite3
import threading
import os
import re
import json
import datetime
from typing import List, Dict, Any, Optional, Tuple, Union
from contextlib import contextmanager
from contextvars import ContextVar, Token
from tajweed_rules_data import TAJWEED_CATEGORIES
from absence_reasons_data import ABSENCE_CATEGORIES
from repositories.core import *
from repositories.quran_albahes_repo import *
from repositories.sheikhs_ijazahs_repo import *
from repositories.students_repo import *
from repositories.sessions_schedule_repo import *
from repositories.migrations import *
from repositories.sync_repo import *
from repositories.schema_reconciler import reconcile_schema

def init_db():
    """إنشاء الجداول الأولية وتوفيق البنية ذاتياً وتهيئة البيانات الأساسية"""
    conn = get_connection()
    # التوفيق البنيوي الذاتي الآمن (Additive-Only): يبني أي جدول أو عمود أو فهرس ناقص قبل أي استعلامات
    try:
        rec_res = reconcile_schema(conn, create_backup=True)
        if rec_res.get("changed"):
            print(f"[التوفيق البنيوي الذاتي] تم بناء {len(rec_res.get('actions', []))} عنصر ناقص بأمان 100%.")
    except Exception as _rec_err:
        print(f"[تحذير حرج] تعذر التوفيق البنيوي الذاتي: {_rec_err}")
        raise
    cursor = conn.cursor()

    # 1. جدول الطلاب (Students)
    cursor.execute("""

    CREATE TABLE IF NOT EXISTS students (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        name TEXT NOT NULL,

        nickname TEXT,

        student_number TEXT UNIQUE,

        gender TEXT DEFAULT 'ذكر',

        nationality TEXT,

        country TEXT,

        address TEXT,

        dob TEXT,

        enrollment_date TEXT,

        phone TEXT,

        notes TEXT,

        is_deleted INTEGER DEFAULT 0,

        deleted_at TIMESTAMP,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP

    );

    """)

    # إضافة الأعمدة الحديثة لجدول الطلاب إن لم تكن موجودة
    cursor.execute("PRAGMA table_info(students);")
    stu_columns = [col["name"] for col in cursor.fetchall()]
    if "student_number" not in stu_columns:
        cursor.execute("ALTER TABLE students ADD COLUMN student_number TEXT;")
    if "gender" not in stu_columns:
        cursor.execute("ALTER TABLE students ADD COLUMN gender TEXT DEFAULT 'ذكر';")
    cursor.execute("UPDATE students SET gender = 'ذكر' WHERE gender IS NULL OR gender = '';")
    if "is_deleted" not in stu_columns:
        cursor.execute("ALTER TABLE students ADD COLUMN is_deleted INTEGER DEFAULT 0;")
    cursor.execute("UPDATE students SET is_deleted = 0 WHERE is_deleted IS NULL;")
    if "deleted_at" not in stu_columns:
        cursor.execute("ALTER TABLE students ADD COLUMN deleted_at TIMESTAMP;")
    if "restored_at" not in stu_columns:
        cursor.execute("ALTER TABLE students ADD COLUMN restored_at TIMESTAMP;")
    if "deletion_reason" not in stu_columns:
        cursor.execute("ALTER TABLE students ADD COLUMN deletion_reason TEXT;")
    if "address" not in stu_columns:
        cursor.execute("ALTER TABLE students ADD COLUMN address TEXT;")
    if "enrollment_date" not in stu_columns:
        cursor.execute("ALTER TABLE students ADD COLUMN enrollment_date TEXT;")
    if "student_level" not in stu_columns:
        cursor.execute("ALTER TABLE students ADD COLUMN student_level TEXT DEFAULT 'متوسط (ضبط الرواية والأحكام)';")
    if "reading_mode" not in stu_columns:
        cursor.execute("ALTER TABLE students ADD COLUMN reading_mode TEXT DEFAULT 'القراءة غيباً من الحفظ';")
    if "target_qiraat" not in stu_columns:
        cursor.execute("ALTER TABLE students ADD COLUMN target_qiraat TEXT DEFAULT 'رواية حفص عن عاصم من طريق الشاطبية';")
    cursor.execute("UPDATE students SET student_level = 'متوسط (ضبط الرواية والأحكام)' WHERE student_level IS NULL OR student_level = '';")
    cursor.execute("UPDATE students SET reading_mode = 'القراءة غيباً من الحفظ' WHERE reading_mode IS NULL OR reading_mode = '';")
    cursor.execute("UPDATE students SET target_qiraat = 'رواية حفص عن عاصم من طريق الشاطبية' WHERE target_qiraat IS NULL OR target_qiraat = '';")

    # 1.ب. جدول المشايخ والمقرئين وسلسلة الأسانيد (Sheikhs / Muqris)
    cursor.execute("""

    CREATE TABLE IF NOT EXISTS sheikhs (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        name TEXT NOT NULL,

        title_kunya TEXT,

        qiraat_sanad TEXT,

        phone TEXT,

        email TEXT,

        country TEXT,

        notes TEXT,

        is_active INTEGER DEFAULT 1,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP

    );

    """)

    # إدراج مقرئ تجريبي واحد فقط عند أول تشغيل لقاعدة فارغة تماماً (بدون أي بيانات شخصية)
    demo_sheikh_id = None
    cursor.execute("SELECT COUNT(*) FROM sheikhs;")
    if cursor.fetchone()[0] == 0 and os.environ.get("TIBYAN_SKIP_DEMO_SEED") != "1":
        cursor.execute("""
        INSERT INTO sheikhs (name, title_kunya, qiraat_sanad, phone, email, country, notes, is_active)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1)
        """, (
            "أحمد بن خليل الشنقيطي",
            "فضيلة الشيخ المقرئ",
            "مجاز برواية حفص عن عاصم ورواية ورش عن نافع بالسند المتصل إلى رسول الله ﷺ",
            "+966500000002",
            "shinqiti@quran.org",
            "موريتانيا / المدينة المنورة",
            "مقرئ تجريبي افتراضي لتجربة البرنامج — يمكنك تعديله أو حذفه وإضافة بياناتك"
        ))
        demo_sheikh_id = cursor.lastrowid

    # فحص وإضافة عمود الشيخ المشرف المرافق لختمة الطالب إن لم يكن موجوداً
    cursor.execute("PRAGMA table_info(students);")
    stu_cols_now = [c["name"] for c in cursor.fetchall()]
    if "assigned_sheikh_id" not in stu_cols_now:
        cursor.execute("ALTER TABLE students ADD COLUMN assigned_sheikh_id INTEGER REFERENCES sheikhs(id);")
    cursor.execute("DROP INDEX IF EXISTS idx_students_student_number;")
    cursor.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_students_sheikh_number ON students (assigned_sheikh_id, student_number);")

    # ربط المشايخ المشرفين للطلاب السابقين تلقائياً بأكثر شيخ استمع لهم أو بالشيخ الأول المعتمد
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='sessions';")
    if cursor.fetchone():
        cursor.execute("""

        UPDATE students

        SET assigned_sheikh_id = (

            SELECT sheikh_id FROM sessions 

            WHERE student_id = students.id AND sheikh_id IS NOT NULL 

            GROUP BY sheikh_id 

            ORDER BY COUNT(*) DESC LIMIT 1

        )

        WHERE assigned_sheikh_id IS NULL;

        """)
    cursor.execute("""

    UPDATE students

    SET assigned_sheikh_id = (SELECT id FROM sheikhs WHERE is_active = 1 ORDER BY id ASC LIMIT 1)

    WHERE assigned_sheikh_id IS NULL;

    """)

    # تحديث وتعبئة تاريخ الانتساب للطلاب المسجلين سابقاً من تاريخ الإنشاء إن لم يكن مسجلاً
    cursor.execute("UPDATE students SET enrollment_date = SUBSTR(created_at, 1, 10) WHERE enrollment_date IS NULL OR enrollment_date = '';")
    conn.commit()

    # الفحص والترقيم الذاتي التلقائي الشامل لجميع الطلاب في قاعدة البيانات وفق الشروط المعتمدة وعزل المقارئ
    try:
        ensure_all_students_academic_numbers(conn=conn)
    except Exception as _e_init_seq:
        print(f"Warning during academic number initialization: {_e_init_seq}")

    # 2. جدول جلسات التسميع والحضور (Daily Sessions)
    cursor.execute("""

    CREATE TABLE IF NOT EXISTS sessions (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        student_id INTEGER NOT NULL,

        session_date TEXT NOT NULL,

        attendance_status TEXT NOT NULL CHECK(attendance_status IN ('present', 'absent')),

        absence_reason TEXT,

        surah TEXT,

        from_verse INTEGER,

        to_verse INTEGER,

        page_number INTEGER,

        ayah_text TEXT,

        tajweed_errors_text TEXT,

        grade TEXT,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE

    );

    """)

    # إضافة الأعمدة الحديثة لجدول الجلسات إن لم تكن موجودة
    cursor.execute("PRAGMA table_info(sessions);")
    columns = [col["name"] for col in cursor.fetchall()]
    if "ayah_text" not in columns:
        cursor.execute("ALTER TABLE sessions ADD COLUMN ayah_text TEXT;")
    if "juz_number" not in columns:
        cursor.execute("ALTER TABLE sessions ADD COLUMN juz_number INTEGER;")
    if "rub_number" not in columns:
        cursor.execute("ALTER TABLE sessions ADD COLUMN rub_number INTEGER;")
    if "hizb_number" not in columns:
        cursor.execute("ALTER TABLE sessions ADD COLUMN hizb_number INTEGER;")
    if "rub_in_hizb" not in columns:
        cursor.execute("ALTER TABLE sessions ADD COLUMN rub_in_hizb INTEGER;")
    if "rub_overall" not in columns:
        cursor.execute("ALTER TABLE sessions ADD COLUMN rub_overall INTEGER;")
    if "rub_start_text" not in columns:
        cursor.execute("ALTER TABLE sessions ADD COLUMN rub_start_text TEXT;")
    if "to_surah" not in columns:
        cursor.execute("ALTER TABLE sessions ADD COLUMN to_surah TEXT;")
    if "sheikh_id" not in columns:
        cursor.execute("ALTER TABLE sessions ADD COLUMN sheikh_id INTEGER REFERENCES sheikhs(id);")
    cursor.execute("UPDATE sessions SET sheikh_id = (SELECT id FROM sheikhs WHERE is_active = 1 ORDER BY id ASC LIMIT 1) WHERE sheikh_id IS NULL AND (SELECT COUNT(*) FROM sheikhs) > 0;")
    if "reading_mode" not in columns:
        cursor.execute("ALTER TABLE sessions ADD COLUMN reading_mode TEXT DEFAULT 'القراءة غيباً من الحفظ';")
    if "qari" not in columns:
        cursor.execute("ALTER TABLE sessions ADD COLUMN qari TEXT;")
    if "rawi" not in columns:
        cursor.execute("ALTER TABLE sessions ADD COLUMN rawi TEXT;")
    if "tareeq" not in columns:
        cursor.execute("ALTER TABLE sessions ADD COLUMN tareeq TEXT;")
    if "passage_status" not in columns:
        cursor.execute("ALTER TABLE sessions ADD COLUMN passage_status TEXT DEFAULT 'passed';")
    if "revisit_notes" not in columns:
        cursor.execute("ALTER TABLE sessions ADD COLUMN revisit_notes TEXT;")
    if "revisit_resolved_status" not in columns:
        cursor.execute("ALTER TABLE sessions ADD COLUMN revisit_resolved_status TEXT DEFAULT NULL;")
    if "revisit_resolved_date" not in columns:
        cursor.execute("ALTER TABLE sessions ADD COLUMN revisit_resolved_date TEXT DEFAULT NULL;")
    if "revisit_resolved_by_session_id" not in columns:
        cursor.execute("ALTER TABLE sessions ADD COLUMN revisit_resolved_by_session_id INTEGER DEFAULT NULL;")
    cursor.execute("UPDATE sessions SET reading_mode = 'القراءة غيباً من الحفظ' WHERE reading_mode IS NULL OR reading_mode = '';")
    cursor.execute("UPDATE sessions SET passage_status = 'passed' WHERE passage_status IS NULL OR passage_status = '';")
    conn.commit()

    # تحديث وتعبئة أرقام الأجزاء والأحزاب والأرباع للجلسات السابقة تلقائياً إن لم تكن محسوبة
    cursor.execute("""

    SELECT id, surah, from_verse, page_number 

    FROM sessions 

    WHERE (juz_number IS NULL OR hizb_number IS NULL OR rub_number IS NULL)

      AND (page_number IS NOT NULL OR from_verse IS NOT NULL)

      AND surah IS NOT NULL;

    """)
    rows_to_update = cursor.fetchall()
    if rows_to_update:
        updates = []
        for row in rows_to_update:
            div = get_quran_division(surah=row["surah"], ayah=row["from_verse"], page=row["page_number"])
            if div:
                updates.append((div["juz_number"], div["hizb_number"], div["rub_in_hizb"], div["rub_in_hizb"], div["rub_overall"], row["id"]))
        if updates:
            cursor.executemany("""

            UPDATE sessions

            SET juz_number = ?, hizb_number = ?, rub_number = ?, rub_in_hizb = ?, rub_overall = ?

            WHERE id = ?

            """, updates)
            conn.commit()

    # 3. جدول تفصيل أخطاء التجويد المرتبطة بالجلسة (Session Errors)
    cursor.execute("""

    CREATE TABLE IF NOT EXISTS session_errors (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        session_id INTEGER NOT NULL,

        student_id INTEGER NOT NULL,

        error_rule TEXT NOT NULL,

        category TEXT,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE,

        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE

    );

    """)

    # 4. جدول الإجازات القرآنية (Ijazah Registry)
    cursor.execute("""

    CREATE TABLE IF NOT EXISTS ijazahs (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        student_id INTEGER NOT NULL,

        date_obtained TEXT NOT NULL,

        ijazah_type TEXT NOT NULL,

        rawi_sanad TEXT,

        conditions TEXT,

        certificate_number TEXT,

        sheikh_id INTEGER,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,

        FOREIGN KEY (sheikh_id) REFERENCES sheikhs(id)

    );

    """)
    cursor.execute("PRAGMA table_info(ijazahs);")
    ij_cols = [col["name"] for col in cursor.fetchall()]
    if "sheikh_id" not in ij_cols:
        cursor.execute("ALTER TABLE ijazahs ADD COLUMN sheikh_id INTEGER REFERENCES sheikhs(id);")
    cursor.execute("UPDATE ijazahs SET sheikh_id = (SELECT id FROM sheikhs WHERE is_active = 1 ORDER BY id ASC LIMIT 1) WHERE sheikh_id IS NULL AND (SELECT COUNT(*) FROM sheikhs) > 0;")

    # إضافة الأعمدة الجديدة لجدول الإجازات لدعم استوديو الإجازة وتوثيق السند والأطر
    new_ij_cols = [
        ("sanad_id", "INTEGER"),
        ("reading_mode", "TEXT"),
        ("frame_id", "INTEGER"),
        ("qari", "TEXT"),
        ("rawi", "TEXT"),
        ("tareeq", "TEXT"),
        ("witnesses", "TEXT"),
        ("full_text", "TEXT")
    ]
    for c_name, c_type in new_ij_cols:
        if c_name not in ij_cols:
            try:
                cursor.execute(f"ALTER TABLE ijazahs ADD COLUMN {c_name} {c_type};")
            except Exception:
                pass

    # 4.ب. جدول قوالب ونماذج الإجازات القرآنية وصيغ الشروط (Ijazah Templates)
    cursor.execute("""

    CREATE TABLE IF NOT EXISTS ijazah_templates (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        template_type TEXT NOT NULL,

        title TEXT NOT NULL,

        content TEXT NOT NULL,

        is_default INTEGER DEFAULT 0,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP

    );

    """)
    cursor.execute("SELECT COUNT(*) FROM ijazah_templates")
    if cursor.fetchone()[0] == 0:
        for item in DEFAULT_IJAZAH_TYPE_TEMPLATES:
            cursor.execute("""

            INSERT INTO ijazah_templates (template_type, title, content, is_default)

            VALUES ('ijazah_type', ?, ?, 1)

            """, (item, item))
        for item in DEFAULT_IJAZAH_CONDITIONS_TEMPLATES:
            short_title = item[:50] + ("..." if len(item) > 50 else "")
            cursor.execute("""

            INSERT INTO ijazah_templates (template_type, title, content, is_default)

            VALUES ('conditions', ?, ?, 1)

            """, (short_title, item))

    # 4.ج. جدول أسانيد المشايخ والمقرئين وسلاسل الرواية المتصلة (Sheikh Asanid)
    cursor.execute("""

    CREATE TABLE IF NOT EXISTS sheikh_asanid (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        sheikh_id INTEGER NOT NULL,

        title TEXT NOT NULL,

        qari TEXT NOT NULL,

        rawi TEXT,

        tareeq TEXT,

        direct_shuyookh TEXT,

        sanad_text TEXT NOT NULL,

        wasiyyah_text TEXT,

        is_default INTEGER DEFAULT 0,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (sheikh_id) REFERENCES sheikhs(id) ON DELETE CASCADE

    );

    """)

    # 4.د. جدول الأطر والزخارف القرآنية الفاخرة للإجازات (Ijazah Frames)
    # إدراج طالب تجريبي وجلستَين سابقتَين للمقرئ التجريبي (فقط عند أول تشغيل لقاعدة فارغة)
    if demo_sheikh_id is not None:
        cursor.execute("SELECT COUNT(*) FROM students;")
        if cursor.fetchone()[0] == 0:
            import datetime as _dt
            today_d = _dt.date.today()
            d_enroll = (today_d - _dt.timedelta(days=7)).isoformat()
            d_sess1 = (today_d - _dt.timedelta(days=3)).isoformat()
            d_sess2 = (today_d - _dt.timedelta(days=1)).isoformat()
            cursor.execute("""
            INSERT INTO students (
                name, nickname, student_number, gender, nationality, country,
                enrollment_date, student_level, reading_mode, target_qiraat,
                assigned_sheikh_id, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                "عبدالله بن محمد (طالب تجريبي)",
                "أبو عمر",
                f"{today_d.year}-AM-001-K0-J0",
                "طالب",
                "سعودي",
                "المملكة العربية السعودية",
                d_enroll,
                "متوسط (ضبط الرواية والأحكام)",
                "القراءة غيباً من الحفظ",
                "رواية حفص عن عاصم من طريق الشاطبية",
                demo_sheikh_id,
                "طالب تجريبي لتوضيح استئناف التلاوة من آخر موضع توقف — يمكنك حذفه في أي وقت",
            ))
            demo_student_id = cursor.lastrowid
            cursor.execute("SELECT COUNT(*) FROM sessions;")
            if cursor.fetchone()[0] == 0:
                cursor.execute("""
                INSERT INTO sessions (
                    student_id, sheikh_id, session_date, attendance_status,
                    surah, from_verse, to_verse, page_number, juz_number, hizb_number, rub_number,
                    reading_mode, qari, rawi, tareeq, grade, passage_status, khatmah_number,
                    tajweed_errors_text
                ) VALUES (?, ?, ?, 'present', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'passed', 1, ?)
                """, (
                    demo_student_id, demo_sheikh_id, d_sess1,
                    "الفاتحة", 1, 7, 1, 1, 1, 1,
                    "القراءة غيباً من الحفظ", "عاصم الكوفي", "حفص (عن عاصم)", "من طريق الشاطبية",
                    "ممتاز (إتقان تام مع الضبط)", "تلاوة متقنة لبداية الختمة التجريبية",
                ))
                cursor.execute("""
                INSERT INTO sessions (
                    student_id, sheikh_id, session_date, attendance_status,
                    surah, from_verse, to_verse, page_number, juz_number, hizb_number, rub_number,
                    reading_mode, qari, rawi, tareeq, grade, passage_status, khatmah_number,
                    tajweed_errors_text
                ) VALUES (?, ?, ?, 'present', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'passed', 1, ?)
                """, (
                    demo_student_id, demo_sheikh_id, d_sess2,
                    "البقرة", 1, 5, 2, 1, 1, 1,
                    "القراءة غيباً من الحفظ", "عاصم الكوفي", "حفص (عن عاصم)", "من طريق الشاطبية",
                    "ممتاز (إتقان تام مع الضبط)", "توقّف عند الآية 5 من سورة البقرة",
                ))

    cursor.execute("""

    CREATE TABLE IF NOT EXISTS ijazah_frames (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        name TEXT NOT NULL,

        frame_type TEXT NOT NULL DEFAULT 'css',

        preview_color TEXT DEFAULT '#c59b27',

        border_style TEXT,

        frame_image TEXT,

        is_system INTEGER DEFAULT 1,

        is_default INTEGER DEFAULT 0,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP

    );

    """)

    # إدراج الأطر الافتراضية إذا كان الجدول فارغاً
    cursor.execute("SELECT COUNT(*) FROM ijazah_frames")
    if cursor.fetchone()[0] == 0:
        try:
            from sheikh_sanad_seed import DEFAULT_FRAMES
            for fr in DEFAULT_FRAMES:
                cursor.execute("""

                INSERT INTO ijazah_frames (name, frame_type, preview_color, border_style, is_system, is_default)

                VALUES (?, ?, ?, ?, ?, ?)

                """, (fr["name"], fr["frame_type"], fr["preview_color"], fr["border_style"], fr["is_system"], fr["is_default"]))
        except Exception as e:
            print("Error seeding default frames:", e)

    # إدراج السند المعتمد الافتراضي للمشايخ إذا كان جدول الأسانيد فارغاً
    cursor.execute("SELECT COUNT(*) FROM sheikh_asanid")
    if cursor.fetchone()[0] == 0:
        try:
            from sheikh_sanad_seed import DEFAULT_ASIM_DIRECT_SHUYOOKH, DEFAULT_ASIM_SANAD_CHAIN, DEFAULT_ASIM_WASIYYAH
            cursor.execute("SELECT id FROM sheikhs ORDER BY id ASC")
            all_sh_ids = [r[0] for r in cursor.fetchall()]
            for sh_id in all_sh_ids:
                cursor.execute("""

                INSERT INTO sheikh_asanid (sheikh_id, title, qari, rawi, tareeq, direct_shuyookh, sanad_text, wasiyyah_text, is_default)

                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)

                """, (
                    sh_id,
                    "إسناد قراءة الإمام عاصم الكوفي بروايتيه شعبة وحفص من طريق الشاطبية",
                    "عاصم الكوفي",
                    "براوييه شعبة وحفص",
                    "من طريق الشاطبية",
                    DEFAULT_ASIM_DIRECT_SHUYOOKH,
                    DEFAULT_ASIM_SANAD_CHAIN,
                    DEFAULT_ASIM_WASIYYAH
                ))
        except Exception as e:
            print("Error seeding default asanid:", e)

    # 5. جدول أحكام التجويد المرجعية (Tajweed Rules)
    cursor.execute("""

    CREATE TABLE IF NOT EXISTS tajweed_rules (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        category_id TEXT,

        category_name TEXT NOT NULL,

        rule_name TEXT NOT NULL,

        details TEXT,

        example TEXT

    );

    """)

    # التأكد من إدراج كافة الأحكام التجويدية وقواعد مخارج الحروف وأصول القراءات والفرش
    for cat in TAJWEED_CATEGORIES:
        cat_id = cat["id"]
        cat_name = cat["name"]
        for r in cat["rules"]:
            cursor.execute("SELECT id FROM tajweed_rules WHERE rule_name = ?", (r["name"],))
            if not cursor.fetchone():
                cursor.execute("""

                INSERT INTO tajweed_rules (category_id, category_name, rule_name, details, example)

                VALUES (?, ?, ?, ?, ?)

                """, (cat_id, cat_name, r["name"], r["details"], r["example"]))

    # 5.1 جدول مستطيلات الأحكام التجويدية السريعة القابلة للإضافة والتعديل والحذف (Quick Tajweed Chips)
    cursor.execute("""

    CREATE TABLE IF NOT EXISTS quick_tajweed_chips (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        display_name TEXT NOT NULL,

        rule_text TEXT NOT NULL,

        sort_order INTEGER DEFAULT 0

    );

    """)
    cursor.execute("SELECT COUNT(*) FROM quick_tajweed_chips;")
    if cursor.fetchone()[0] == 0:
        for idx, chip in enumerate(DEFAULT_QUICK_CHIPS):
            cursor.execute("""

            INSERT INTO quick_tajweed_chips (display_name, rule_text, sort_order)

            VALUES (?, ?, ?);

            """, (chip["name"], chip["text"], idx + 1))

    # 6. جدول أسباب الغياب المصاغة والمرتبة (Absence Reasons)
    cursor.execute("""

    CREATE TABLE IF NOT EXISTS absence_reasons (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        category TEXT NOT NULL,

        reason_text TEXT NOT NULL,

        description TEXT,

        is_common BOOLEAN DEFAULT 0

    );

    """)
    cursor.execute("SELECT COUNT(*) FROM absence_reasons")
    if cursor.fetchone()[0] == 0:
        for cat in ABSENCE_CATEGORIES:
            cat_name = cat["category"]
            for r in cat["reasons"]:
                cursor.execute("""

                INSERT INTO absence_reasons (category, reason_text, description, is_common)

                VALUES (?, ?, ?, ?)

                """, (cat_name, r["text"], r.get("description", ""), 1 if r.get("common") else 0))

    # التأكد من وجود سبب "غياب بدون عذر" كسبب معياري افتراضي
    cursor.execute("SELECT id FROM absence_reasons WHERE reason_text = 'غياب بدون عذر'")
    if not cursor.fetchone():
        cursor.execute("""

        INSERT INTO absence_reasons (category, reason_text, description, is_common)

        VALUES ('غياب غير مبرر أو انقطاع', 'غياب بدون عذر', 'غائب في يوم التسميع المعتمد بدون عذر مسجل', 1)

        """)

    # 7-8. الجداول المرجعية (quran_mushaf و quran_rub) أصبحت في القاعدة المرجعية المنفصلة quran_reference.db
    # لا نعيد إنشاءها داخل quran_tajweed.db عند توفر القاعدة المرجعية المنفصلة
    if not os.path.exists(get_resolved_reference_db_path()):
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS quran_mushaf (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            surah_number INTEGER,
            surah_name TEXT NOT NULL,
            ayah_number INTEGER NOT NULL,
            page_number INTEGER NOT NULL,
            ayah_text TEXT NOT NULL
        );
        """)
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_mushaf_lookup ON quran_mushaf (surah_name, ayah_number);")
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='quran_rub';")
        if not cursor.fetchone():
            try:
                from populate_quran_divisions import setup_quran_divisions
                setup_quran_divisions()
            except Exception as e:
                print(f"Warning during setup_quran_divisions: {e}")

    # 9. جدول المسارات القرائية للطالب (Student Reading Paths)
    cursor.execute("""

    CREATE TABLE IF NOT EXISTS student_reading_paths (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        student_id INTEGER NOT NULL,

        qari TEXT NOT NULL,

        rawi TEXT NOT NULL,

        tareeq TEXT,

        path_display TEXT NOT NULL,

        is_primary INTEGER DEFAULT 0,

        notes TEXT,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE

    );

    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_student_reading_paths_stu ON student_reading_paths(student_id);")

    # 10. جدول مواعيد وجدول جلسات القراءة والإقراء (Reading Appointments)
    cursor.execute("""

    CREATE TABLE IF NOT EXISTS reading_appointments (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        student_id INTEGER NOT NULL,

        sheikh_id INTEGER,

        appointment_date TEXT NOT NULL,

        start_time TEXT NOT NULL,

        end_time TEXT,

        qari TEXT,

        rawi TEXT NOT NULL,

        tareeq TEXT,

        path_display TEXT,

        status TEXT NOT NULL DEFAULT 'scheduled',

        session_id INTEGER,

        notes TEXT,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,

        FOREIGN KEY (sheikh_id) REFERENCES sheikhs(id) ON DELETE SET NULL,

        FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE SET NULL

    );

    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_reading_appointments_date ON reading_appointments(appointment_date);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_reading_appointments_stu ON reading_appointments(student_id);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_reading_appointments_status ON reading_appointments(status);")

    # 11. جدول الختمات والمراحل القرآنية للطلاب (Student Khatmahs History)
    cursor.execute("""

    CREATE TABLE IF NOT EXISTS student_khatmahs (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        student_id INTEGER NOT NULL,

        khatmah_number INTEGER DEFAULT 1,

        sheikh_id INTEGER,

        completion_date TEXT NOT NULL,

        status TEXT NOT NULL DEFAULT 'completed_no_ijazah',

        status_text TEXT NOT NULL,

        qari TEXT,

        rawi TEXT,

        tareeq TEXT,

        reading_mode TEXT,

        recommendations TEXT,

        notes TEXT,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,

        FOREIGN KEY (sheikh_id) REFERENCES sheikhs(id) ON DELETE SET NULL

    );

    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_student_khatmahs_stu ON student_khatmahs(student_id);")

    # 16. جدول جمل تقديرات الأداء العام المخصصة (Performance Grades)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS performance_grades (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        grade_text TEXT NOT NULL UNIQUE,
        display_order INTEGER DEFAULT 0,
        is_default BOOLEAN DEFAULT 0
    );
    """)
    cursor.execute("SELECT COUNT(*) FROM performance_grades")
    if cursor.fetchone()[0] == 0:
        default_grades = [
            "ممتاز (إتقان تام مع الضبط)",
            "جيد جداً (أخطاء يسيرة في المد أو الغنة)",
            "جيد (يحتاج لمزيد تثبيت)",
            "مقبول",
            "يحتاج إعادة ومراجعة"
        ]
        for idx, g in enumerate(default_grades):
            cursor.execute("""
            INSERT INTO performance_grades (grade_text, display_order, is_default)
            VALUES (?, ?, 1)
            """, (g, idx + 1))

    # ترقية تلقائية لحقول الختمات وفترات التلاوة نظراً وغيباً
    stu_cols = [c[1] for c in cursor.execute("PRAGMA table_info(students)").fetchall()]
    if "current_khatmah_number" not in stu_cols:
        cursor.execute("ALTER TABLE students ADD COLUMN current_khatmah_number INTEGER DEFAULT 1;")
    if "email" not in stu_cols:
        cursor.execute("ALTER TABLE students ADD COLUMN email TEXT;")
    if "extra_contacts" not in stu_cols:
        cursor.execute("ALTER TABLE students ADD COLUMN extra_contacts TEXT;")
    if "standing_excuse_type" not in stu_cols:
        cursor.execute("ALTER TABLE students ADD COLUMN standing_excuse_type TEXT DEFAULT NULL;")
    if "standing_excuse_reason" not in stu_cols:
        cursor.execute("ALTER TABLE students ADD COLUMN standing_excuse_reason TEXT DEFAULT NULL;")
    if "standing_excuse_date" not in stu_cols:
        cursor.execute("ALTER TABLE students ADD COLUMN standing_excuse_date TEXT DEFAULT NULL;")
    cursor.execute("UPDATE students SET current_khatmah_number = 1 WHERE current_khatmah_number IS NULL OR current_khatmah_number < 1;")
    sess_cols = [c[1] for c in cursor.execute("PRAGMA table_info(sessions)").fetchall()]
    if "khatmah_number" not in sess_cols:
        cursor.execute("ALTER TABLE sessions ADD COLUMN khatmah_number INTEGER DEFAULT 1;")
    if "khatmah_id" not in sess_cols:
        cursor.execute("ALTER TABLE sessions ADD COLUMN khatmah_id INTEGER;")
    if "start_time" not in sess_cols:
        cursor.execute("ALTER TABLE sessions ADD COLUMN start_time TEXT;")
    if "end_time" not in sess_cols:
        cursor.execute("ALTER TABLE sessions ADD COLUMN end_time TEXT;")
    if "duration_minutes" not in sess_cols:
        cursor.execute("ALTER TABLE sessions ADD COLUMN duration_minutes INTEGER;")
    if "duration_display" not in sess_cols:
        cursor.execute("ALTER TABLE sessions ADD COLUMN duration_display TEXT;")
    cursor.execute("UPDATE sessions SET khatmah_number = 1 WHERE khatmah_number IS NULL OR khatmah_number < 1;")
    kh_cols = [c[1] for c in cursor.execute("PRAGMA table_info(student_khatmahs)").fetchall()]
    if "reading_mode_summary_json" not in kh_cols:
        cursor.execute("ALTER TABLE student_khatmahs ADD COLUMN reading_mode_summary_json TEXT;")
    if "qiraat_type" not in kh_cols:
        cursor.execute("ALTER TABLE student_khatmahs ADD COLUMN qiraat_type TEXT;")
    if "start_date" not in kh_cols:
        cursor.execute("ALTER TABLE student_khatmahs ADD COLUMN start_date TEXT;")
    if "ghaiban_until_surah" not in kh_cols:
        cursor.execute("ALTER TABLE student_khatmahs ADD COLUMN ghaiban_until_surah TEXT;")
    if "ghaiban_until_ayah" not in kh_cols:
        cursor.execute("ALTER TABLE student_khatmahs ADD COLUMN ghaiban_until_ayah INTEGER;")

    # فهارس تسريع الأداء الفائق لقاعدة البيانات (High Performance Database Indexes - بدون فهارس مكررة البادئة)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_sessions_student_att ON sessions(student_id, attendance_status);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_sessions_date_id ON sessions(session_date DESC, id DESC);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_sessions_student_date ON sessions(student_id, session_date DESC);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_sessions_revisit_resolved ON sessions(student_id, passage_status, revisit_resolved_status);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_ijazahs_student ON ijazahs(student_id);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_session_errors_student ON session_errors(student_id);")

    # تهيئة أولية لمسارات الطلاب القرائية بناءً على الملاحظات والأسماء إن كان الجدول فارغاً
    cursor.execute("SELECT COUNT(*) FROM student_reading_paths;")
    if cursor.fetchone()[0] == 0:
        cursor.execute("SELECT id, name, notes FROM students WHERE is_deleted = 0;")
        all_students = cursor.fetchall()
        for stu in all_students:
            s_id = stu["id"]
            s_name = stu["name"] or ""
            s_notes = stu["notes"] or ""
            combined = f"{s_name} {s_notes}"
            if "الأصبهاني" in combined:
                q = "نافع المدني"
                r = "ورش"
                t = "طريق الأصبهاني"
                p = "رواية ورش عن نافع من طريق الأصبهاني"
            elif "توسط البدل" in combined or "الأزرق" in combined or "الازرق" in combined:
                q = "نافع المدني"
                r = "ورش"
                t = "طريق الأزرق"
                p = "رواية ورش عن نافع من طريق الأزرق بتوسط البدل"
            elif "قالون" in combined:
                q = "نافع المدني"
                r = "قالون"
                t = "طريق الشاطبية"
                p = "رواية قالون عن نافع بأوجهه الأربعة"
            elif "عاصم" in combined and "شعبة" in combined:
                q = "عاصم الكوفي"
                r = "شعبة"
                t = "طريق الشاطبية"
                p = "رواية شعبة عن عاصم من طريق الشاطبية"
            elif "عاصم" in combined or "حفص" in combined:
                q = "عاصم الكوفي"
                r = "حفص"
                t = "طريق الشاطبية"
                p = "رواية حفص عن عاصم من طريق الشاطبية"
            else:
                q = "عاصم الكوفي"
                r = "حفص"
                t = "طريق الشاطبية"
                p = "رواية حفص عن عاصم من طريق الشاطبية"
            cursor.execute("""

            INSERT INTO student_reading_paths (student_id, qari, rawi, tareeq, path_display, is_primary)

            VALUES (?, ?, ?, ?, ?, 1)

            """, (s_id, q, r, t, p))

    # تهيئة نموذجية لمواعيد اليوم إن كان جدول المواعيد فارغاً
    cursor.execute("SELECT COUNT(*) FROM reading_appointments;")
    if cursor.fetchone()[0] == 0:
        import datetime
        today_iso = datetime.date.today().isoformat()
        cursor.execute("SELECT id, name FROM sheikhs WHERE is_active = 1 LIMIT 1;")
        sh_row = cursor.fetchone()
        sh_id = sh_row["id"] if sh_row else None
        cursor.execute("""

        SELECT s.id, s.name, p.qari, p.rawi, p.tareeq, p.path_display

        FROM students s

        LEFT JOIN student_reading_paths p ON s.id = p.student_id AND p.is_primary = 1

        WHERE s.is_deleted = 0

        LIMIT 4;

        """)
        sample_stus = cursor.fetchall()
        sample_times = [
            ("16:30", "17:00", "scheduled"),
            ("17:15", "17:45", "scheduled"),
            ("18:00", "18:30", "scheduled"),
            ("19:00", "19:30", "scheduled")
        ]
        for idx, s_row in enumerate(sample_stus):
            st_time, end_time, status = sample_times[idx % len(sample_times)]
            cursor.execute("""

            INSERT INTO reading_appointments (

                student_id, sheikh_id, appointment_date, start_time, end_time,

                qari, rawi, tareeq, path_display, status, notes

            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

            """, (
                s_row["id"],
                sh_id,
                today_iso,
                st_time,
                end_time,
                s_row["qari"] or "عاصم الكوفي",
                s_row["rawi"] or "حفص",
                s_row["tareeq"] or "طريق الشاطبية",
                s_row["path_display"] or "رواية حفص عن عاصم من طريق الشاطبية",
                status,
                "جلسة إقراء مجدولة"
            ))
    conn.commit()
    run_migrations(conn)
    conn.close()
