"""商品のトップ画像を、A4用紙1枚に4つ（2×2。1つが A4 の4分の1）並べた PDF にする。

  python3 -I top_image_sheets.py <トップ画像のフォルダ> <出力PDF>
    フォルダの中の <商品コード>.jpg / .png を、商品コード順に並べる。
    画像の下に商品コードを小さく入れ、4分割の境目に薄い点線（切り取り線）を引く。
    画像は縦横の比率を変えずに、枠の中に収める（引き伸ばしすぎない・つぶさない）。
"""
import sys
from pathlib import Path

from PIL import Image
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

PAGE_W, PAGE_H = A4                      # 210 × 297 mm
CELL_W, CELL_H = PAGE_W / 2, PAGE_H / 2  # 105 × 148.5 mm
BOX = 92 * mm                            # 画像を収める正方形の一辺
LABEL_GAP, LABEL_SIZE = 4 * mm, 9        # 画像と商品コードのすき間・文字の大きさ（pt）
IMAGE_EXT = ('.jpg', '.jpeg', '.png')


def collect(folder):
    files = sorted(p for p in Path(folder).iterdir() if p.suffix.lower() in IMAGE_EXT)
    codes = [p.stem for p in files]
    if len(set(codes)) != len(codes):
        raise ValueError('同じ商品コードの画像が2つあります')
    return [(p.stem, p) for p in files]


def fit(w, h, box):
    s = min(box / w, box / h)
    return w * s, h * s


def cut_lines(c):
    c.saveState()
    c.setStrokeGray(0.75)
    c.setLineWidth(0.4)
    c.setDash(3, 3)
    c.line(CELL_W, 0, CELL_W, PAGE_H)
    c.line(0, CELL_H, PAGE_W, CELL_H)
    c.restoreState()


def build(entries, out_pdf, title='トップ画像'):
    """entries: [(商品コード, 画像のパス)]。1ページに4つ、左上→右上→左下→右下の順。"""
    if not entries:
        raise ValueError('画像がありません')
    c = canvas.Canvas(str(out_pdf), pagesize=A4)
    c.setTitle(title)
    block_h = BOX + LABEL_GAP + LABEL_SIZE
    for i, (code, path) in enumerate(entries):
        pos = i % 4
        if i and pos == 0:
            c.showPage()
        if pos == 0:
            cut_lines(c)
        col, row = pos % 2, pos // 2
        x0, y0 = col * CELL_W, PAGE_H - (row + 1) * CELL_H        # 枠の左下
        with Image.open(path) as im:
            w, h = fit(im.width, im.height, BOX)
        top = y0 + (CELL_H + block_h) / 2                          # 画像＋文字のかたまりを枠の上下中央に
        x = x0 + (CELL_W - w) / 2
        y = top - BOX + (BOX - h) / 2
        c.drawImage(str(path), x, y, width=w, height=h)
        c.setFont('Helvetica', LABEL_SIZE)
        c.setFillGray(0.2)
        c.drawCentredString(x0 + CELL_W / 2, top - BOX - LABEL_GAP - LABEL_SIZE * 0.8, code)
    c.showPage()
    c.save()
    return (len(entries) + 3) // 4


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if len(argv) != 2:
        print(__doc__)
        return 2
    entries = collect(argv[0])
    pages = build(entries, argv[1])
    print(f'OK  {len(entries)}商品 / A4 {pages}枚 → {argv[1]}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
