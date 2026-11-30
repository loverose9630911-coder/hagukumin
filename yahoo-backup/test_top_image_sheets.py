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

    def test_no_images_is_refused(self):
        with self.assertRaises(ValueError):
            ts.build([], self.d / 'o.pdf')


if __name__ == '__main__':
    unittest.main()
