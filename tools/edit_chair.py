# -*- coding: utf-8 -*-
"""Правки пропорций: тоньше спинка и шины. Игрок добавляется отдельным слоем."""
import os

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets", "chair-top-user.jpg")
BLACK = (10, 10, 10)
SEAT = (77, 77, 77)
TIRE = (228, 228, 228)
TIRE_DK = (185, 185, 185)


def erase_tire(im, x0, y0, x1, y1):
    px = im.load()
    mask = Image.new("L", im.size, 0)
    m = mask.load()
    for y in range(y0, y1):
        for x in range(x0, x1):
            r, g, b, a = px[x, y]
            if r > 140 and abs(r - g) < 22 and abs(g - b) < 22:
                m[x, y] = 255
    mask = mask.filter(ImageFilter.MaxFilter(7))
    white = Image.new("RGBA", im.size, (255, 255, 255, 255))
    im.paste(white, (0, 0), mask)


def draw_tire(im, cx, cy, w, h):
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], radius=h / 2, fill=TIRE, outline=BLACK, width=8)
    d.rounded_rectangle([cx - w / 2 + 9, cy - h / 2 + 7, cx + w / 2 - 9, cy + h / 2 - 7],
                        radius=(h - 14) / 2, outline=TIRE_DK, width=4)
    x = cx - w / 2 + 22
    while x < cx + w / 2 - 20:
        d.line([x, cy - h / 2 + 9, x, cy + h / 2 - 9], fill=TIRE_DK, width=5)
        x += 22
    d.line([cx - w / 2 + 12, cy, cx + w / 2 - 12, cy], fill=TIRE_DK, width=4)


def thin_backrest(im, pad_w=104):
    """Перерисовывает подушку спинки тоньше, заливая освободившееся место цветом сиденья."""
    d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = 180, 434, 342, 788
    d.rounded_rectangle([x0-2, y0-4, x1, y1+4], radius=48, fill=SEAT)
    d.rounded_rectangle([x0 + 2, y0 + 4, x0 + pad_w, y1 - 4], radius=34, fill=(56, 56, 56), outline=BLACK, width=9)
    # мягкая тень по правой кромке подушки
    for i in range(12):
        c = 40 + i * 2
        d.line([(x0 + pad_w + 8 + i, y0 + 30), (x0 + pad_w + 8 + i, y1 - 30)], fill=(c, c, c))
    # внутреннее ребро
    d.arc([x0 + 10, y0 + 18, x0 + pad_w - 6, y1 - 18], 300, 60, fill=(28, 28, 28), width=5)


def main():
    im = Image.open(SRC).convert("RGBA")
    erase_tire(im, 196, 282, 512, 392)
    draw_tire(im, 352, 337, 296, 74)
    erase_tire(im, 196, 860, 512, 970)
    draw_tire(im, 352, 915, 296, 74)
    im.convert("RGB").save(os.path.join(ROOT, "assets", "chair-edited.png"))
    print("ok")


if __name__ == "__main__":
    main()
