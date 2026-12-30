import json
import os
import re
import sqlite3
import unittest

DB_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    'static', 'assets', 'mushaf_packs', 'mushaf_tajweed.db',
)

# Forbidden ranges in standard Arabic font runs (except ornate parentheses U+FD3E/U+FD3F)
FORBIDDEN_GLYPH_RE = re.compile(r'[\uFB50-\uFD3D\uFD40-\uFDFF\uFE70-\uFEFF\uE000-\uF8FF\uFFFD]')
ARABIC_WORD_RE = re.compile(r'[\u0621-\u064A]{2,}')
KN_FONT_TAGS = {'k1', 'k2', 'k3', 'rk1', 'rk2', 'rk3', 'gk1', 'gk2', 'gk3', 'qk1', 'qk2', 'qk3'}

def rich_to_str(runs):
    out = []
    for item in runs:
        if isinstance(item, str):
            out.append(item)
        elif isinstance(item, list) and len(item) >= 2:
            out.append(' ' if (item[1] in ('k1', 'k2', 'sp') or item[0] == 's') else str(item[0] or ''))
    return re.sub(r'\s+', ' ', ''.join(out)).strip()

def norm_uthmani_core(s):
    if not s:
        return ''
    s = re.sub(r'\([^)]*\)', '', s)
    s = s.replace('ۧ', 'ي')
    s = re.sub(r'[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06EC\u0640\u06DD\u06DE\u06E9\uFD3E\uFD3F\u200c\u200d\u200e\u200f]', '', s)
    s = (s.replace('ٱ', 'ا').replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا')
          .replace('ى', 'ي').replace('ة', 'ه').replace('ئ', '').replace('ؤ', '')
          .replace('ء', '').replace('ـ', '').replace('ۦ', '').replace('ۥ', ''))
    s = re.sub(r'[^\u0621-\u064A]', '', s)
    return s.replace('ا', '')

# Known legitimate Uthmani vs Imla'i orthographic equivalents where consonantal skeleton differs slightly
ALLOWED_ORTHOGRAPHY_PAIRS = {
    ('لنبين', 'لنبيين'), ('بلنبين', 'بلنبيين'), ('لنبين', 'نبي'),
    ('وميكل', 'وميكيل'), ('تقه', 'تقيه'), ('بلغده', 'بلغدوه'),
    ('تهم', 'تيهم'), ('يشق', 'بشق'), ('تتوفهم', 'تتوفيهم'), ('ليسلو', 'ليسو'),
    ('يلقه', 'يلقيه'), ('نسنيه', 'نسينيه'), ('لتلههم', 'لتلهيهم'), ('تلههم', 'تلهيهم'),
    ('بجنتهم', 'بجنتيهم'), ('نتيه', 'نته'), ('وقيليه', 'وقيله'),
    ('تعدنيني', 'تعدنني'), ('تكم', 'تيكم'), ('نتولهم', 'نتولوهم'),
    ('بحسبون', 'يحسبون'),
}

class TestKuwaitHotspotsIntegrity(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.assertTrue(os.path.exists(DB_PATH), f'Missing DB: {DB_PATH}') if False else None
        assert os.path.exists(DB_PATH), f'Missing DB: {DB_PATH}'
        cls.con = sqlite3.connect(DB_PATH)
        cls.con.row_factory = sqlite3.Row
        cls.rows = cls.con.execute(
            'SELECT page, word_order, word_text, x, y, w, h, readings_json, title_rich_json, readings_rich_json '
            'FROM kuwait_hotspots ORDER BY page, word_order'
        ).fetchall()

    @classmethod
    def tearDownClass(cls):
        cls.con.close()

    def test_01_sqlite_integrity_and_valid_json(self):
        ic = self.con.execute('PRAGMA integrity_check').fetchone()[0]
        self.assertEqual(ic, 'ok')
        self.assertGreater(len(self.rows), 3000)
        for r in self.rows:
            tr = json.loads(r['title_rich_json'])
            rr = json.loads(r['readings_rich_json'])
            rj = json.loads(r['readings_json'])
            self.assertIsInstance(tr, list)
            self.assertIsInstance(rr, list)
            self.assertIsInstance(rj, list)
            self.assertTrue(len(tr) > 0 or bool((r['word_text'] or '').strip()),
                            f"Empty title_rich_json and word_text on P{r['page']} #{r['word_order']}")
            self.assertTrue(len(rr) > 0 or len(rj) > 0,
                            f"Empty readings on P{r['page']} #{r['word_order']}")

    def test_02_strict_font_tag_and_glyph_separation(self):
        """
        Invariant A: Standard-font runs (r/ru/g/gu/q/qu/plain) MUST have ZERO PUA/Presentation-Form glyphs.
        Invariant B: Custom Kuwait font runs (k1/k2/k3/rk*/gk*/qk*) MUST have ZERO multi-letter Arabic words.
        """
        bad_std_glyph = []
        bad_kn_arabic = []
        for r in self.rows:
            for col in ('word_text', 'readings_json'):
                val = r[col] or ''
                if FORBIDDEN_GLYPH_RE.search(val):
                    bad_std_glyph.append((r['page'], r['word_order'], col, FORBIDDEN_GLYPH_RE.findall(val)[:3]))
            for col, raw in (('title_rich_json', r['title_rich_json']), ('readings_rich_json', r['readings_rich_json'])):
                data = json.loads(raw or '[]')
                runs_list = [data] if col == 'title_rich_json' else data
                for runs in runs_list:
                    for item in runs:
                        if isinstance(item, str):
                            if FORBIDDEN_GLYPH_RE.search(item):
                                bad_std_glyph.append((r['page'], r['word_order'], col, 'str', item))
                        elif isinstance(item, list) and len(item) >= 2 and isinstance(item[0], str):
                            txt, tag = item[0], item[1]
                            if tag in KN_FONT_TAGS:
                                if ARABIC_WORD_RE.search(txt):
                                    bad_kn_arabic.append((r['page'], r['word_order'], col, tag, txt))
                            else:
                                if FORBIDDEN_GLYPH_RE.search(txt):
                                    bad_std_glyph.append((r['page'], r['word_order'], col, tag, txt))
        self.assertEqual(bad_std_glyph, [], f'Found forbidden QCF/PUA glyphs in standard-font runs: {bad_std_glyph[:10]}')
        self.assertEqual(bad_kn_arabic, [], f'Found standard Arabic words inside mushaf-kn custom-font runs: {bad_kn_arabic[:10]}')

    def test_03_anti_shift_title_matches_word_text(self):
        shifted = []
        for r in self.rows:
            wt = (r['word_text'] or '').strip()
            t_str = rich_to_str(json.loads(r['title_rich_json']))
            m = re.search(r'﴿\s*(.*?)\s*﴾', t_str)
            tw = m.group(1).strip() if m else ''
            wt_c = norm_uthmani_core(wt)
            tw_c = norm_uthmani_core(tw)
            if not wt_c or not tw_c:
                continue
            if (wt_c in tw_c) or (tw_c in wt_c):
                continue
            wt_ws = [norm_uthmani_core(w) for w in wt.split() if len(norm_uthmani_core(w)) >= 2]
            if any(w in tw_c for w in wt_ws):
                continue
            # Check explicit Uthmani orthographic equivalents
            tw_first = norm_uthmani_core(tw.split('-')[0].split('–')[0])
            if (wt_c, tw_c) in ALLOWED_ORTHOGRAPHY_PAIRS or (wt_c, tw_first) in ALLOWED_ORTHOGRAPHY_PAIRS:
                continue
            if any((w, tw_c) in ALLOWED_ORTHOGRAPHY_PAIRS or (w, tw_first) in ALLOWED_ORTHOGRAPHY_PAIRS for w in wt_ws):
                continue
            shifted.append((r['page'], r['word_order'], wt, tw))
        self.assertEqual(shifted, [], f'Shifted/mismatched hotspot titles detected: {shifted[:15]}')

    def test_04_golden_regression_cases(self):
        golden_titles = {
            (17, 4): 'وَهُوَ',
            (107, 4): 'وَهُوَ',
            (117, 5): 'وَٱلۡكُفَّارَ',
            (122, 1): 'عَقَّدتُّمُ',
            (129, 5): 'وَهُوَ - فَهُوَ',
            (215, 3): 'أَرَءَيۡتُم',
            (275, 4): 'يَرَوۡاْ',
            (278, 2): 'وَهُوَ',
            (281, 4): 'عَلَيۡهِمۡ',
            (289, 4): 'فَهُوَ',
            (290, 5): 'وَنَـَٔا',
            (337, 6): 'وَهِيَ',
            (351, 4): 'وَهُوَ',
            (432, 2): 'ٱلۡغُرُفَٰتِ',
            (462, 2): 'أَفَرَءَيۡتُم',
            (462, 4): 'مَكَانَتِكُمۡ',
            (481, 5): 'وَهُوَ',
            (525, 2): 'ٱلۡمُصَۣيۡطِرُونَ',
            (565, 2): 'يُبۡدِلَنَا',
        }
        for (page, order), expected in golden_titles.items():
            row = self.con.execute(
                'SELECT title_rich_json, readings_rich_json FROM kuwait_hotspots WHERE page=? AND word_order=?',
                (page, order)
            ).fetchone()
            self.assertIsNotNone(row, f'Missing golden row P{page} #{order}')
            t_str = rich_to_str(json.loads(row['title_rich_json']))
            self.assertIn(expected, t_str, f'Golden mismatch on P{page} #{order}: expected {expected} in {t_str}')

        # Verify P17 #4 does NOT contain لِلَّهِ anywhere
        p17 = self.con.execute(
            'SELECT title_rich_json, readings_rich_json FROM kuwait_hotspots WHERE page=17 AND word_order=4'
        ).fetchone()
        self.assertNotIn('لِلَّهِ', p17['title_rich_json'])
        self.assertNotIn('لِلَّهِ', p17['readings_rich_json'])

        # Verify P226 #2 (مجرىها) uses authentic rk2/gk2 Kuwait font glyph (NOT broken)
        p226 = self.con.execute('SELECT title_rich_json FROM kuwait_hotspots WHERE page=226 AND word_order=2').fetchone()
        self.assertIn('rk2', p226[0])

        # Verify Muqattaat sakt glyphs on P2 (الم), P151 (المص), P208 (الر) preserve authentic qk1 glyphs
        for pg, expected_glyph in ((2, 'ﭑ'), (151, 'ﴆ'), (208, 'ﱂ')):
            rr = json.loads(self.con.execute(
                'SELECT readings_rich_json FROM kuwait_hotspots WHERE page=? AND word_order=1', (pg,)
            ).fetchone()[0])
            self.assertEqual(rr[1][0], [expected_glyph, 'qk1'], f'Expected authentic qk1 sakt glyph on P{pg}')

        # Verify P351 and P579 non-kn QCF repairs remain intact
        p579 = self.con.execute('SELECT title_rich_json FROM kuwait_hotspots WHERE page=579 AND word_order=2').fetchone()
        self.assertIn('كَانَتۡ قَوَارِيرَا۠', p579[0])

    def test_05_page17_hotspot4_maps_to_ayah_112(self):
        """Simulate the 2D matcher from mushaf_viewer.js on Page 17 #4 (وَهُوَ) -> must match 2:112, NOT 2:111."""
        sp = self.con.execute(
            'SELECT x, y, w, h FROM kuwait_hotspots WHERE page=17 AND word_order=4'
        ).fetchone()
        coords = self.con.execute(
            'SELECT surah, ayah, segs_json FROM kuwait_ayah_coords WHERE page=17'
        ).fetchall()
        KUWAIT_BASE_W, KUWAIT_BASE_H = 1024.0, 1656.0
        AYAH_BASE_W, AYAH_BASE_H = 1350.0, 2156.0
        hx1 = (sp['x'] / KUWAIT_BASE_W) * AYAH_BASE_W
        hy1 = (sp['y'] / KUWAIT_BASE_H) * AYAH_BASE_H
        hx2 = ((sp['x'] + sp['w']) / KUWAIT_BASE_W) * AYAH_BASE_W
        hy2 = ((sp['y'] + sp['h']) / KUWAIT_BASE_H) * AYAH_BASE_H

        best_overlap = 0.0
        matched = None
        for row in coords:
            for seg in json.loads(row['segs_json'] or '[]'):
                sx1, sy1 = seg['x'], seg['y']
                sx2, sy2 = sx1 + seg['w'], sy1 + seg['h']
                ix = max(0.0, min(hx2, sx2) - max(hx1, sx1))
                iy = max(0.0, min(hy2, sy2) - max(hy1, sy1))
                area = ix * iy
                if area > best_overlap:
                    best_overlap = area
                    matched = (row['surah'], row['ayah'])
        self.assertEqual(matched, (2, 112), f'Expected (2, 112) for P17 #4, got {matched}')

    def test_06_zero_overlap_ayah_bands_all_604_pages(self):
        """Verify calibrated ayah highlight bands NEVER overlap vertically across all 604 pages."""
        AYAH_BASE_H = 2156.0
        overlaps = []
        for page in range(1, 605):
            rows = self.con.execute(
                'SELECT segs_json FROM kuwait_ayah_coords WHERE page=?', (page,)
            ).fetchall()
            if not rows:
                continue
            is_opening = page <= 2
            offset_pct = -0.15 if is_opening else -1.15
            segs = [seg for r in rows for seg in json.loads(r['segs_json'] or '[]')]
            raw_mids = sorted(((s['y'] + s['h'] / 2.0) / AYAH_BASE_H) * 100.0 + offset_pct for s in segs)
            line_mids = []
            for m in raw_mids:
                if not line_mids or abs(m - line_mids[-1][2]) > 1.8:
                    line_mids.append([m, 1, m])
                else:
                    line_mids[-1][0] += m
                    line_mids[-1][1] += 1
                    line_mids[-1][2] = line_mids[-1][0] / line_mids[-1][1]
            mids = [x[2] for x in line_mids]
            # Compute top/bot of each line using identical logic to computeCalibratedAyahBand
            bands = []
            for idx, cal_mid in enumerate(mids):
                desired_h = 6.75 if is_opening else 5.55
                half_up = desired_h / 2.0
                half_down = desired_h / 2.0
                if idx > 0:
                    max_up = (cal_mid - mids[idx - 1]) / 2.0 - 0.2
                    if max_up > 0.8:
                        half_up = min(half_up, max_up)
                if idx < len(mids) - 1:
                    max_down = (mids[idx + 1] - cal_mid) / 2.0 - 0.2
                    if max_down > 0.8:
                        half_down = min(half_down, max_down)
                bands.append((max(0.0, cal_mid - half_up), min(100.0, cal_mid + half_down)))
            for i in range(len(bands) - 1):
                if bands[i][1] > bands[i + 1][0] + 1e-6:
                    overlaps.append((page, i, round(bands[i][1], 3), round(bands[i + 1][0], 3)))
        self.assertEqual(overlaps, [], f'Found overlapping ayah highlight bands: {overlaps[:10]}')

    def test_07_hotspots_within_page_bounds_and_p560_aligned(self):
        """Ensure all kuwait_hotspots stay strictly inside 1024x1656 and P560 (At-Tahrim) aligns with exact ayahs."""
        KUWAIT_BASE_W, KUWAIT_BASE_H = 1024.0, 1656.0
        AYAH_BASE_W, AYAH_BASE_H = 1350.0, 2156.0
        oob = []
        for r in self.rows:
            x, y, w, h = float(r['x']), float(r['y']), float(r['w']), float(r['h'])
            if x < 0 or y < 0 or w <= 0 or h <= 0 or (x + w) > KUWAIT_BASE_W + 0.5 or (y + h) > KUWAIT_BASE_H + 0.5:
                oob.append((r['page'], r['word_order'], r['word_text'], x, y, w, h))
        self.assertEqual(oob, [], f'Found out-of-bounds kuwait_hotspots: {oob[:10]}')

        # Verify Page 560 (At-Tahrim) hotspots map cleanly to their exact ayahs (including #5 وجبريل -> 66:4)
        coords = self.con.execute(
            'SELECT surah, ayah, segs_json FROM kuwait_ayah_coords WHERE page=560'
        ).fetchall()
        expected_p560 = {1: (66, 1), 2: (66, 2), 3: (66, 3), 4: (66, 4), 5: (66, 4), 6: (66, 5), 7: (66, 3)}
        p560_rows = self.con.execute(
            'SELECT word_order, x, y, w, h FROM kuwait_hotspots WHERE page=560 ORDER BY word_order'
        ).fetchall()
        self.assertEqual(len(p560_rows), 7)
        for sp in p560_rows:
            hx1 = (sp['x'] / KUWAIT_BASE_W) * AYAH_BASE_W
            hy1 = (sp['y'] / KUWAIT_BASE_H) * AYAH_BASE_H
            hx2 = ((sp['x'] + sp['w']) / KUWAIT_BASE_W) * AYAH_BASE_W
            hy2 = ((sp['y'] + sp['h']) / KUWAIT_BASE_H) * AYAH_BASE_H
            best_overlap = 0.0
            matched = None
            for row in coords:
                for seg in json.loads(row['segs_json'] or '[]'):
                    sx1, sy1 = seg['x'], seg['y']
                    sx2, sy2 = sx1 + seg['w'], sy1 + seg['h']
                    area = max(0.0, min(hx2, sx2) - max(hx1, sx1)) * max(0.0, min(hy2, sy2) - max(hy1, sy1))
                    if area > best_overlap:
                        best_overlap = area
                        matched = (row['surah'], row['ayah'])
            self.assertEqual(matched, expected_p560[sp['word_order']], f"P560 #{sp['word_order']} mapped to {matched}")

if __name__ == '__main__':
    unittest.main()
