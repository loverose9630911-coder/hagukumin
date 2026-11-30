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


# ---------------------------------------------------------------- Excel 版
# Excel は1行の高さが 409pt（約144mm）までなので、1つの枠を「画像の行」と「商品コードの行」の2行で作る。
# 印刷の余白（各5mm）の内側に収まるよう、枠は 99mm × 140mm（A4 の4分の1 から余白の分だけ小さく）。
# ページの区切りは4行ごとに入れ、「用紙に合わせる」は使わない（使うと区切りが無視されるため）。
X_MARGIN_IN = 5 / 25.4                    # 余白 5mm（インチ）
X_CELL_W_MM, X_IMG_ROW_MM, X_LABEL_ROW_MM = 99, 124, 16
X_IMG_MM = 92
EMU_PER_MM = 36000


def mm_to_pt(v):
    return v / 25.4 * 72


def col_width_chars(width_mm):
    """列の幅（mm）→ Excel の列幅（標準フォントの数字の幅 7px・96dpi で換算）。"""
    px = width_mm / 25.4 * 96
    return round((px - 5) / 7, 2)


def build_xlsx(entries, out_xlsx, title='トップ画像'):
    from openpyxl import Workbook
    from openpyxl.drawing.image import Image as XLImage
    from openpyxl.drawing.spreadsheet_drawing import AnchorMarker, OneCellAnchor
    from openpyxl.drawing.xdr import XDRPositiveSize2D
    from openpyxl.styles import Alignment, Border, Font, Side
    from openpyxl.worksheet.pagebreak import Break, RowBreak

    if not entries:
        raise ValueError('画像がありません')
    wb = Workbook()
    ws = wb.active
    ws.title = title
    pages = (len(entries) + 3) // 4
    last_row = pages * 4
    for col in ('A', 'B'):
        ws.column_dimensions[col].width = col_width_chars(X_CELL_W_MM)
    for r in range(1, last_row + 1):
        ws.row_dimensions[r].height = round(mm_to_pt(X_IMG_ROW_MM if r % 2 else X_LABEL_ROW_MM), 2)

    cut = Side(style='dashed', color='BFBFBF')
    for r in range(1, last_row + 1):
        for c in (1, 2):
            right = cut if c == 1 else None
            bottom = cut if r % 4 == 2 else None          # 上下の枠の境目
            ws.cell(r, c).border = Border(right=right, bottom=bottom)

    off_x = (X_CELL_W_MM - X_IMG_MM) / 2 * EMU_PER_MM
    for i, (code, path) in enumerate(entries):
        page, pos = divmod(i, 4)
        col0, row0 = pos % 2, page * 4 + (pos // 2) * 2       # 0 始まりの列・行（画像の行）
        with Image.open(path) as im:
            w, h = fit(im.width, im.height, X_IMG_MM)
        img = XLImage(str(path))
        img.anchor = OneCellAnchor(
            _from=AnchorMarker(col=col0, colOff=int(off_x + (X_IMG_MM - w) / 2 * EMU_PER_MM),
                               row=row0, rowOff=int(((X_IMG_ROW_MM - X_IMG_MM) / 2 + (X_IMG_MM - h) / 2) * EMU_PER_MM)),
            ext=XDRPositiveSize2D(int(w * EMU_PER_MM), int(h * EMU_PER_MM)))
        ws.add_image(img)
        cell = ws.cell(row0 + 2, col0 + 1, code)               # 画像のすぐ下の行
        cell.font = Font(size=9, color='333333')
        cell.alignment = Alignment(horizontal='center', vertical='top')

    ws.print_area = f'A1:B{last_row}'
    for p in range(1, pages):
        ws.row_breaks.append(Break(id=p * 4))
    ws.page_setup.paperSize = ws.PAPERSIZE_A4
    ws.page_setup.orientation = 'portrait'
    ws.page_setup.scale = 100
    ws.sheet_properties.pageSetUpPr.fitToPage = False
    ws.print_options.horizontalCentered = True
    ws.print_options.verticalCentered = True
    m = ws.page_margins
    m.left = m.right = m.top = m.bottom = X_MARGIN_IN
    m.header = m.footer = 0
    ws.sheet_view.view = 'pageLayout'
    wb.save(out_xlsx)
    return pages


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if len(argv) != 2:
        print(__doc__)
        return 2
    entries = collect(argv[0])
    if argv[1].lower().endswith('.xlsx'):
        pages = build_xlsx(entries, argv[1])
    else:
        pages = build(entries, argv[1])
    print(f'OK  {len(entries)}商品 / A4 {pages}枚 → {argv[1]}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
