"""top_image_sheets.py のテスト。  実行:  python3 -m unittest discover -s yahoo-backup -p 'test_*.py'"""
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image
from pypdf import PdfReader

sys.path.insert(0, str(Path(__file__).resolve().parent))
import top_image_sheets as ts  # noqa: E402


class SheetTest(unittest.TestCase):
    def setUp(self):
        self.d = Path(tempfile.mkdtemp())
        self.imgs = self.d / 'imgs'
        self.imgs.mkdir()
        for n in (3, 1, 5, 2, 4):                      # わざとバラバラの順で作る
            Image.new('RGB', (700, 700), (n * 40, 80, 120)).save(self.imgs / f'bura0000{n}.jpg')
        Image.new('RGB', (400, 800), (10, 10, 10)).save(self.imgs / 'bura00006.png')   # 縦長
        (self.imgs / 'memo.txt').write_text('x')

    def test_four_per_a4_page_in_code_order(self):
        entries = ts.collect(self.imgs)
        self.assertEqual([c for c, _ in entries], [f'bura0000{n}' for n in range(1, 7)])
        pages = ts.build(entries, self.d / 'o.pdf')
        r = PdfReader(self.d / 'o.pdf')
        self.assertEqual((pages, len(r.pages)), (2, 2))
        for p in r.pages:
            self.assertAlmostEqual(float(p.mediabox.width), ts.A4[0], places=1)
            self.assertAlmostEqual(float(p.mediabox.height), ts.A4[1], places=1)
        text = [p.extract_text() for p in r.pages]
        self.assertEqual(text[0].split(), ['bura00001', 'bura00002', 'bura00003', 'bura00004'])
        self.assertEqual(text[1].split(), ['bura00005', 'bura00006'])

    def test_image_keeps_its_shape_inside_the_box(self):
        self.assertEqual(ts.fit(700, 700, 92), (92, 92))
        self.assertEqual(ts.fit(400, 800, 92), (46, 92))
        self.assertEqual(ts.fit(800, 400, 92), (92, 46))

    def test_each_image_block_stays_inside_its_quarter(self):
        block_h = ts.BOX + ts.LABEL_GAP + ts.LABEL_SIZE
        self.assertLess(ts.BOX, ts.CELL_W)
        self.assertLess(block_h, ts.CELL_H)

    def test_excel_has_four_per_a4_page_with_codes_and_page_breaks(self):
        import openpyxl
        entries = ts.collect(self.imgs)
        pages = ts.build_xlsx(entries, self.d / 'o.xlsx')
        wb = openpyxl.load_workbook(self.d / 'o.xlsx')
        ws = wb.active
        self.assertEqual(pages, 2)
        self.assertEqual(int(ws.page_setup.paperSize), 9)   # 9 = A4
        self.assertEqual(ws.page_setup.orientation, 'portrait')
        self.assertEqual([b.id for b in ws.row_breaks.brk], [4])
        self.assertEqual(ws.print_area, "'トップ画像'!$A$1:$B$8")
        # 商品コードは画像のすぐ下の行（2・4・6行目）に、左上→右上→左下→右下の順
        self.assertEqual([ws['A2'].value, ws['B2'].value, ws['A4'].value, ws['B4'].value, ws['A6'].value, ws['B6'].value],
                         ['bura00001', 'bura00002', 'bura00003', 'bura00004', 'bura00005', 'bura00006'])
        anchors = [(im.anchor._from.col, im.anchor._from.row) for im in ws._images]
        self.assertEqual(anchors, [(0, 0), (1, 0), (0, 2), (1, 2), (0, 4), (1, 4)])
        self.assertEqual(ws['A1'].border.right.style, 'dashed')
        self.assertEqual(ws['A2'].border.bottom.style, 'dashed')
        # 1ページ分（4行）の高さが、A4 から上下の余白を引いた高さに収まる
        page_h_mm = sum(ws.row_dimensions[r].height for r in range(1, 5)) / 72 * 25.4
        self.assertLess(page_h_mm, 297 - 10)
        self.assertLess(2 * ts.X_CELL_W_MM, 210 - 10)

    def test_no_images_is_refused(self):
        with self.assertRaises(ValueError):
            ts.build([], self.d / 'o.pdf')


if __name__ == '__main__':
    unittest.main()
