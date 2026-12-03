import os
import sqlite3
import json
from datetime import datetime, timedelta

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.environ.get("QURAN_DB_PATH", os.path.join(BASE_DIR, "data", "quran_tajweed.db"))

def purge_and_seed():
    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA foreign_keys = OFF;")
    cur = conn.cursor()

    # 1. قائمة الجداول المراد تفريغها بالكامل
    tables_to_clear = [
        "session_errors",
        "sessions",
        "ijazahs",
        "student_reading_paths",
        "student_circle_enrollments",
        "reading_appointments",
        "student_khatmahs",
        "students",
        "sheikh_session_tracks",
        "sheikh_asanid",
        "sheikh_workdays_config",
        "sheikhs"
    ]

    print("--- 1. تفريغ الجداول القديمة ---")
    for tbl in tables_to_clear:
        cur.execute(f"DELETE FROM {tbl}")
        print(f"تم تفريغ الجدول: {tbl}")

    # تصفير متسلسلات auto-increment للجداول المعنية إن وجدت في sqlite_sequence
    for tbl in tables_to_clear:
        cur.execute("DELETE FROM sqlite_sequence WHERE name = ?", (tbl,))

    print("\n--- 2. التحقق من التفريغ التام ---")
    for tbl in tables_to_clear:
        cnt = cur.execute(f"SELECT count(*) FROM {tbl}").fetchone()[0]
        assert cnt == 0, f"خطأ: الجدول {tbl} لم يُفرّغ! متبقي {cnt}"
        print(f"تأكيد: عدد سجلات {tbl} = {cnt}")

    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    today_str = datetime.now().strftime("%Y-%m-%d")

    print("\n--- 3. إضافة المقرئين الوهميين (2 مقرئين) ---")
    # المقرئ 1: الشيخ د. أحمد بن محمد الأزهري
    cur.execute("""
        INSERT INTO sheikhs (id, name, title_kunya, qiraat_sanad, phone, email, country, notes, is_active, created_at, gender)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        1,
        "الشيخ د. أحمد بن محمد الأزهري",
        "أبو عبد الله",
        "مُجاز بالقراءات العشر الصغرى والكبرى بالسند المتصل إلى رسول الله ﷺ",
        "+966501112233",
        "ahmed.azhari@tibyan.edu",
        "مصر",
        "مشرف مقرأة الإتقان ومقرئ بالقراءات العشر",
        1,
        now_str,
        "ذكر"
    ))

    # المقرئ 2: الشيخ عبد الرحمن بن يوسف الدمشقي
    cur.execute("""
        INSERT INTO sheikhs (id, name, title_kunya, qiraat_sanad, phone, email, country, notes, is_active, created_at, gender)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        2,
        "الشيخ عبد الرحمن بن يوسف الدمشقي",
        "أبو يحيى",
        "مُجاز في رواية ورش وحفص وقراءة ابن كثير وأبي عمرو البصري",
        "+966504445566",
        "abdulrahman.damashqi@tibyan.edu",
        "سوريا",
        "مقرئ مجاز ومتخصص في أصول ورش والقراءات السبع",
        1,
        now_str,
        "ذكر"
    ))

    # إسناد الشيخ 1 والشيخ 2
    cur.execute("""
        INSERT INTO sheikh_asanid (id, sheikh_id, title, qari, rawi, tareeq, direct_shuyookh, sanad_text, wasiyyah_text, is_default, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        1, 1, "إسناد قراءة عاصم الكوفي من طريق الشاطبية", "عاصم الكوفي", "حفص", "طريق الشاطبية",
        "تلقاها عن كبار مشايخ الإقراء في الأزهر الشريف", "متصل بالسند العالي إلى رسول الله ﷺ",
        "أوصيه بتقوى الله العظيم وملازمة تلاوة كتابه والعمل بما فيه", 1, now_str
    ))
    cur.execute("""
        INSERT INTO sheikh_asanid (id, sheikh_id, title, qari, rawi, tareeq, direct_shuyookh, sanad_text, wasiyyah_text, is_default, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        2, 2, "إسناد قراءة نافع المدني بروايتي قالون وورش", "نافع المدني", "ورش", "طريق الأزرق",
        "تلقاها عن أئمة الإقراء في دمشق الشام", "مسند بالسند الصحيح إلى سيد المرسلين ﷺ",
        "الوصية بتقوى الله وإخلاص النية وبذل العلم لأهله", 1, now_str
    ))

    # حلقات المقرئين (Tracks)
    # حلقة للشيخ 1
    cur.execute("""
        INSERT INTO sheikh_session_tracks (id, sheikh_id, track_name, track_category, work_days_json, off_days_json, require_weekly_activity, target_period, notes, is_active, created_at, updated_at, circle_type, lesson_curriculum, target_gender, display_order)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        1, 1, "حلقة الإتقان والإقراء بالسند", "إقراء وإجازة",
        json.dumps(["السبت", "الاثنين", "الأربعاء"], ensure_ascii=False),
        json.dumps(["الجمعة"], ensure_ascii=False),
        1, "صباحي", "حلقة مخصصة لختمات الإجازة والروايات", 1, now_str, now_str,
        "إقراء فردي", "مصحف كامل", "رجال", 1
    ))
    # حلقة للشيخ 2
    cur.execute("""
        INSERT INTO sheikh_session_tracks (id, sheikh_id, track_name, track_category, work_days_json, off_days_json, require_weekly_activity, target_period, notes, is_active, created_at, updated_at, circle_type, lesson_curriculum, target_gender, display_order)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        2, 2, "حلقة الإجازات والقراءات المتواترة", "إقراء وإجازة",
        json.dumps(["الأحد", "الثلاثاء", "الخميس"], ensure_ascii=False),
        json.dumps(["الجمعة"], ensure_ascii=False),
        1, "مسائي", "حلقة القراءات وجمع الروايات", 1, now_str, now_str,
        "إقراء وتصحيح", "القراءات المتواترة", "رجال", 2
    ))

    print("\n--- 4. إضافة الطلاب الستة (3 لكل مقرئ) بالحالات المطلوبة ---")
    """
    الطلاب عند الشيخ 1 (أحمد الأزهري):
    1. إبراهيم بن صالح المنصور:
       - النمط: رواية (حفص عن عاصم طريق الشاطبية).
       - الحالة: ختم وأُجيز بالسند المتصل (له سجل إجازة وختمة completed_with_ijazah).
    2. عمر بن فاروق التميمي:
       - النمط: قراءة (قراءة نافع المدني بروايتي قالون وورش).
       - الحالة: ختم الختمة 1 دون إجازة (completed_no_ijazah)، وأعاد الختمة وبدأ الختمة 2 وهي جارية الآن.
    3. حسان بن ثابت الأنصاري:
       - النمط: جمع (جمع القراءات الثلاث المتممة للعشر: أبو جعفر، يعقوب، خلف العاشر).
       - الحالة: غاب طويلاً فنقله البرنامج تلقائياً إلى قسم المحذوفات (is_deleted = 1 مع سبب وتاريخ الحذف).

    الطلاب عند الشيخ 2 (عبد الرحمن الدمشقي):
    4. حمزة بن عبد المطلب القرشي:
       - النمط: رواية (ورش عن نافع طريق الأزرق).
       - الحالة: منتظم لكنه تغيب في عدة جلسات مسجلة بأسباب الغياب (attendance_status = 'absent').
    5. مصعب بن عمير الهاشمي:
       - النمط: قراءة (قراءة عاصم الكوفي بروايتيه شعبة وحفص).
       - الحالة: لديه عذر مسبق معتمد في النظام (standing_excuse_type = 'until_next_session').
    6. سلمان بن عبد الله الفارسي:
       - النمط: جمع (جمع القراءات السبع من الشاطبية).
       - الحالة: أتم الختمة الأولى دون إجازة للتمكين، ثم أتم الختمة الثانية وأُجيز فيها رسمياً!
    """

    students_data = [
        # الطالب 1
        (1, "إبراهيم بن صالح المنصور", "أبو خليل", "سعودي", "السعودية", "1995-04-12", "+966551000001",
         "طالب متميز متقن أتم الختمة وأجيز بالسند المتصل", now_str, "2595-IB-002-K1-J1", "الرياض", "2025-01-01", "ذكر",
         0, None, "متقدم", "رواية", "رواية حفص عن عاصم من طريق الشاطبية", 1, None, None, 1, 1,
         "ibrahim.mansour@example.com", "", None, None, None),
        # الطالب 2
        (2, "عمر بن فاروق التميمي", "أبو حفص", "مصري", "مصر", "1998-07-20", "+201011112222",
         "أتم الختمة الأولى دون إجازة للتثبيت، ويعيد الختمة الثانية حالياً", now_str, "2598-AB-003-K1-J0", "القاهرة", "2025-02-15", "ذكر",
         0, None, "متوسط", "قراءة", "قراءة الإمام نافع المدني بروايتي قالون وورش", 1, None, None, 1, 2,
         "omar.farouq@example.com", "", None, None, None),
        # الطالب 3
        (3, "حسان بن ثابت الأنصاري", "أبو الوليد", "أردني", "الأردن", "1992-11-05", "+962791112233",
         "انقطع عن الحضور لمدة تزيد عن شهرين ونُقل تلقائياً لسلة المحذوفات", now_str, "2492-HB-001-K0-J0", "عمان", "2024-09-01", "ذكر",
         1, "2026-10-15 10:00:00", "منقطع", "جمع", "جمع القراءات الثلاث المتممة للعشر الصغرى", 1, None,
         "نُقل تلقائياً لقسم المحذوفات لتجاوز الغياب شهرين (75 يوماً) - آخر تلاوة: 2026-08-01", 1, 1,
         "hassan.thabit@example.com", "", None, None, None),
        # الطالب 4
        (4, "حمزة بن عبد المطلب القرشي", "أبو عمارة", "مغربي", "المغرب", "1996-03-10", "+212611223344",
         "طالب نشط وحريص، تغيب في بعض الجلسات وله سجل غياب رسمي", now_str, "2596-HB-002-K0-J0", "الرباط", "2025-05-10", "ذكر",
         0, None, "متقدم", "رواية", "رواية ورش عن نافع من طريق الأزرق", 2, None, None, 2, 1,
         "hamza.qurashi@example.com", "", None, None, None),
        # الطالب 5
        (5, "مصعب بن عمير الهاشمي", "أبو عبد الله", "جزائري", "الجزائر", "2000-09-18", "+213551234567",
         "طالب لديه عذر مسبق معتمد في النظام لسفره", now_str, "2500-MB-003-K1-J0", "الجزائر", "2025-06-01", "ذكر",
         0, None, "متقدم", "قراءة", "قراءة عاصم الكوفي بروايتيه شعبة وحفص", 2, None, None, 2, 1,
         "musaab.umair@example.com", "", "until_next_session", "سفر لأداء مناسك العمرة والتفرغ للعبادة", today_str),
        # الطالب 6
        (6, "سلمان بن عبد الله الفارسي", "أبو عبد الله", "سوداني", "السودان", "1994-01-25", "+249911223344",
         "ختم عدة مرات: أتم الختمة الأولى للتمكين، ثم أتم الختمة الثانية ونال بها الإجازة", now_str, "2494-SB-001-K3-J2", "الخرطوم", "2024-11-01", "ذكر",
         0, None, "خاتم ومجاز", "جمع", "جمع القراءات السبع من طريق الشاطبية", 2, None, None, 2, 2,
         "salman.farsi@example.com", "", None, None, None),
    ]

    for s in students_data:
        cur.execute("""
            INSERT INTO students (
                id, name, nickname, nationality, country, dob, phone,
                notes, created_at, student_number, address, enrollment_date, gender,
                is_deleted, deleted_at, student_level, reading_mode, target_qiraat,
                assigned_sheikh_id, restored_at, deletion_reason, assigned_track_id, current_khatmah_number,
                email, extra_contacts, standing_excuse_type, standing_excuse_reason, standing_excuse_date
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, s)

    print("تم إدراج الطلاب الستة بنجاح.")

    # مسارات القراءة لكل طالب في student_reading_paths
    paths_data = [
        (1, 1, "عاصم الكوفي", "حفص", "طريق الشاطبية", "رواية حفص عن عاصم من طريق الشاطبية", 1, "رواية منفردة بالسند"),
        (2, 2, "نافع المدني", "قالون وورش", "طريق الشاطبية", "قراءة الإمام نافع المدني بروايتي قالون وورش", 1, "قراءة تامة لراويي نافع"),
        (3, 3, "أبو جعفر ويعقوب وخلف", "جمع الثلاثة", "طريق الدرة المضية", "جمع القراءات الثلاث المتممة للعشر الصغرى", 1, "جمع بالقراءات"),
        (4, 4, "نافع المدني", "ورش", "طريق الأزرق", "رواية ورش عن نافع من طريق الأزرق بتوسط البدل", 1, "رواية منفردة"),
        (5, 5, "عاصم الكوفي", "شعبة وحفص", "طريق الشاطبية", "قراءة عاصم الكوفي بروايتيه شعبة وحفص", 1, "قراءة تامة لعاصم"),
        (6, 6, "القراء السبعة", "جمع السبعة", "طريق الشاطبية", "جمع القراءات السبع من طريق الشاطبية", 1, "جمع القراءات السبع"),
    ]
    for p in paths_data:
        cur.execute("""
            INSERT INTO student_reading_paths (id, student_id, qari, rawi, tareeq, path_display, is_primary, notes, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], now_str))

    # تسجيل الطلاب في الحلقات student_circle_enrollments
    for sid in range(1, 4):
        cur.execute("INSERT INTO student_circle_enrollments (student_id, track_id, enrollment_type, notes, created_at) VALUES (?, ?, ?, ?, ?)",
                    (sid, 1, "منتظم", "مسجل في حلقة الشيخ أحمد الأزهري", now_str))
    for sid in range(4, 7):
        cur.execute("INSERT INTO student_circle_enrollments (student_id, track_id, enrollment_type, notes, created_at) VALUES (?, ?, ?, ?, ?)",
                    (sid, 2, "منتظم", "مسجل في حلقة الشيخ عبد الرحمن الدمشقي", now_str))

    print("\n--- 5. إضافة الختمات (student_khatmahs) وتوثيق الإجازات وإعادة الختمة ---")
    khatmahs_data = [
        # الطالب 1: ختم وأجيز
        (1, 1, 1, 1, "2026-10-01", "completed_with_ijazah",
         "إتمام ختمة تلاوة وعرض مع منح إجازة بالسند المتصل برواية حفص عن عاصم من طريق الشاطبية",
         "عاصم الكوفي", "حفص", "طريق الشاطبية", "القراءة غيباً عن ظهر قلب",
         "يوصى بمواصلة الإقراء وتعليم كتاب الله", "ختمة مباركة متقنة نال بها السند والإجازة", now_str, None, "رواية", "2025-01-10"),
        # الطالب 2: ختم أولى دون إجازة، ويعيد الختمة الثانية
        (2, 2, 1, 1, "2026-08-15", "completed_no_ijazah",
         "إتمام ختمة تلاوة وعرض كاملة (دون منح إجازة) - توجيه لبدء ختمة جديدة لمزيد من التمكين والإتقان",
         "نافع المدني", "قالون وورش", "طريق الشاطبية", "القراءة نظراً من المصحف",
         "يوصى بضبط أوجه البدل وتقليل التردد في الأصول", "أعاد الختمة لمزيد من الضبط والإتقان", now_str, None, "قراءة", "2025-02-20"),
        # الطالب 6: ختم الختمة 1 دون إجازة، ثم ختم الختمة 2 ونال بها إجازة
        (3, 6, 1, 2, "2025-12-20", "completed_no_ijazah",
         "إتمام ختمة تلاوة وعرض أولى للجمع - توجيه لختمة ثانية للإجازة",
         "القراء السبعة", "السبعة", "طريق الشاطبية", "القراءة نظراً من المصحف",
         "مستوى ممتاز ويحتاج ختمة ثانية لاستحقاق الإجازة", "ختمة أولى في الجمع", now_str, None, "جمع", "2024-11-10"),
        (4, 6, 2, 2, "2026-11-01", "completed_with_ijazah",
         "إتمام ختمة الجمع الثانية مع منح إجازة بالسند المتصل في القراءات السبع من طريق الشاطبية",
         "القراء السبعة", "السبعة", "طريق الشاطبية", "القراءة غيباً ونظراً",
         "أجيز بالإقراء والتعليم للقراءات السبع بالسند المتصل", "ختمة ثانية متميزة استحق بها الإجازة", now_str, None, "جمع", "2026-01-05"),
    ]

    for k in khatmahs_data:
        cur.execute("""
            INSERT INTO student_khatmahs (
                id, student_id, khatmah_number, sheikh_id, completion_date, status, status_text,
                qari, rawi, tareeq, reading_mode, recommendations, notes, created_at,
                reading_mode_summary_json, qiraat_type, start_date
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, k)

    # جدول الإجازات ijazahs
    # 1. إجازة الطالب 1
    cur.execute("""
        INSERT INTO ijazahs (
            id, student_id, date_obtained, ijazah_type, rawi_sanad, conditions,
            certificate_number, created_at, sheikh_id, sanad_id, reading_mode, frame_id,
            qari, rawi, tareeq, witnesses, full_text
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        1, 1, "2026-10-01", "إجازة برواية حفص عن عاصم من طريق الشاطبية - ختماً كاملاً عن ظهر قلب",
        "بسند الشيخ أحمد الأزهري المتصل بالإمام عاصم الكوفي إلى النبي ﷺ",
        "تقوى الله وملازمة القرآن والتثبت في نقل الرواية", "IJZ-2026-001", now_str,
        1, 1, "القراءة غيباً عن ظهر قلب", 1, "عاصم الكوفي", "حفص", "طريق الشاطبية",
        "شهد بذلك جمع من أهل العلم والفضل", "نص الإجازة المباركة الممنوحة للطالب إبراهيم المنصور بعد ختم القرآن كاملاً."
    ))

    # 2. إجازة الطالب 6 (في ختمته الثانية)
    cur.execute("""
        INSERT INTO ijazahs (
            id, student_id, date_obtained, ijazah_type, rawi_sanad, conditions,
            certificate_number, created_at, sheikh_id, sanad_id, reading_mode, frame_id,
            qari, rawi, tareeq, witnesses, full_text
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        2, 6, "2026-11-01", "إجازة بالقراءات السبع من طريق الشاطبية - جمعاً كاملاً",
        "بسند الشيخ عبد الرحمن الدمشقي المتصل بأئمة القراءات السبعة إلى النبي ﷺ",
        "التقوى وبذل العلم والتواضع لطلبة القرآن", "IJZ-2026-002", now_str,
        2, 2, "القراءة غيباً ونظراً", 1, "القراء السبعة", "جمع السبعة", "طريق الشاطبية",
        "لجنة الإقراء المعتمدة", "نص إجازة الجمع في القراءات السبع للطالب سلمان الفارسي."
    ))

    print("\n--- 6. إضافة جلسات تسميع وجلسات غياب فعلية (sessions) ---")
    # جلسات الطالب 1 (حضور متقن)
    cur.execute("""
        INSERT INTO sessions (
            student_id, session_date, attendance_status, absence_reason,
            surah, from_verse, to_verse, page_number, tajweed_errors_text,
            grade, created_at, ayah_text, sheikh_id, reading_mode, qari, rawi, tareeq,
            passage_status, khatmah_number, khatmah_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        1, "2026-09-30", "present", None, "الناس", 1, 6, 604, "لا توجد أخطاء، تلاوة متقنة بالسند",
        "ممتاز مرتفع", now_str, "قل أعوذ برب الناس", 1, "القراءة غيباً عن ظهر قلب", "عاصم الكوفي", "حفص", "طريق الشاطبية",
        "passed", 1, 1
    ))

    # جلسات الطالب 2 (ختمة ثانية معادة جارية)
    cur.execute("""
        INSERT INTO sessions (
            student_id, session_date, attendance_status, absence_reason,
            surah, from_verse, to_verse, page_number, tajweed_errors_text,
            grade, created_at, ayah_text, sheikh_id, reading_mode, qari, rawi, tareeq,
            passage_status, khatmah_number, khatmah_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        2, "2026-11-10", "present", None, "البقرة", 1, 25, 2, "انتباه لأوجه قالون في ميم الجمع وتوسط ورش في البدل",
        "جيد جداً", now_str, "الم ذلك الكتاب لا ريب فيه", 1, "القراءة نظراً من المصحف", "نافع المدني", "قالون وورش", "طريق الشاطبية",
        "passed", 2, None
    ))

    # جلسات الطالب 3 (المنقطع المنقول للمحذوفات) - جلسة قديمة أثبتت غيابه الطويل
    cur.execute("""
        INSERT INTO sessions (
            student_id, session_date, attendance_status, absence_reason,
            surah, from_verse, to_verse, page_number, tajweed_errors_text,
            grade, created_at, ayah_text, sheikh_id, reading_mode, qari, rawi, tareeq,
            passage_status, khatmah_number, khatmah_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        3, "2026-08-01", "present", None, "آل عمران", 1, 20, 50, "جلسة قبل الانقطاع الطويل",
        "جيد", "2026-08-01 11:00:00", "الم الله لا إله إلا هو الحي القيوم", 1, "القراءة نظراً من المصحف", "أبو جعفر ويعقوب وخلف", "جمع الثلاثة", "طريق الدرة",
        "passed", 1, None
    ))

    # جلسات الطالب 4 (جلسات حضور وجلسات غياب مثبتة بأسبابها)
    # جلسة حضور
    cur.execute("""
        INSERT INTO sessions (
            student_id, session_date, attendance_status, absence_reason,
            surah, from_verse, to_verse, page_number, tajweed_errors_text,
            grade, created_at, ayah_text, sheikh_id, reading_mode, qari, rawi, tareeq,
            passage_status, khatmah_number, khatmah_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        4, "2026-11-05", "present", None, "النساء", 1, 15, 77, "تلاوة جيدة برواية ورش مع ترقيق الراءات",
        "جيد جداً", now_str, "يا أيها الناس اتقوا ربكم", 2, "القراءة نظراً من المصحف", "نافع المدني", "ورش", "طريق الأزرق",
        "passed", 1, None
    ))
    # جلسة غياب 1 بعذر
    cur.execute("""
        INSERT INTO sessions (
            student_id, session_date, attendance_status, absence_reason,
            surah, from_verse, to_verse, page_number, tajweed_errors_text,
            grade, created_at, ayah_text, sheikh_id, reading_mode, qari, rawi, tareeq,
            passage_status, khatmah_number, khatmah_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        4, "2026-11-08", "absent", "وعكة صحية طارئة",
        "-", 0, 0, 0, "",
        "", now_str, "", 2, "القراءة نظراً من المصحف", "نافع المدني", "ورش", "طريق الأزرق",
        "needs_revisit", 1, None
    ))
    # جلسة غياب 2 بدون عذر مسبق
    cur.execute("""
        INSERT INTO sessions (
            student_id, session_date, attendance_status, absence_reason,
            surah, from_verse, to_verse, page_number, tajweed_errors_text,
            grade, created_at, ayah_text, sheikh_id, reading_mode, qari, rawi, tareeq,
            passage_status, khatmah_number, khatmah_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        4, "2026-11-12", "absent", "غياب دون إشعار مسبق - ارتباط عمل",
        "-", 0, 0, 0, "",
        "", now_str, "", 2, "القراءة نظراً من المصحف", "نافع المدني", "ورش", "طريق الأزرق",
        "needs_revisit", 1, None
    ))

    # جلسات الطالب 5 (المعذور مسبقاً)
    cur.execute("""
        INSERT INTO sessions (
            student_id, session_date, attendance_status, absence_reason,
            surah, from_verse, to_verse, page_number, tajweed_errors_text,
            grade, created_at, ayah_text, sheikh_id, reading_mode, qari, rawi, tareeq,
            passage_status, khatmah_number, khatmah_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        5, "2026-11-02", "present", None, "المائدة", 1, 20, 106, "تلاوة متقنة لقراءة عاصم بروايتيه",
        "ممتاز", now_str, "يا أيها الذين آمنوا أوفوا بالعقود", 2, "القراءة نظراً من المصحف", "عاصم الكوفي", "شعبة وحفص", "طريق الشاطبية",
        "passed", 1, None
    ))

    # جلسات الطالب 6 (ختم مرتين)
    cur.execute("""
        INSERT INTO sessions (
            student_id, session_date, attendance_status, absence_reason,
            surah, from_verse, to_verse, page_number, tajweed_errors_text,
            grade, created_at, ayah_text, sheikh_id, reading_mode, qari, rawi, tareeq,
            passage_status, khatmah_number, khatmah_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        6, "2026-10-31", "present", None, "الناس", 1, 6, 604, "ختام الختمة الثانية للجمع بالقراءات السبع بنجاح باهر",
        "ممتاز مرتفع", now_str, "قل أعوذ برب الناس", 2, "القراءة غيباً ونظراً", "القراء السبعة", "جمع السبعة", "طريق الشاطبية",
        "passed", 2, 4
    ))

    conn.commit()
    conn.close()
    print("\n--- اكتملت عملية التفريغ والإدخال بنجاح تام! ---")

if __name__ == "__main__":
    purge_and_seed()
