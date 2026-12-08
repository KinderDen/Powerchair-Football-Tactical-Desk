# -*- coding: utf-8 -*-
"""Превью иконок: лист размеров + макет площадки."""
import math
import os

from PIL import Image, ImageDraw, ImageFont

from make_icons import ACCENTS, render

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = r"C:\Windows\Fonts\segoeuib.ttf"
FONT_R = r"C:\Windows\Fonts\segoeui.ttf"


def font(sz, regular=False):
    return ImageFont.truetype(FONT_R if regular else FONT, sz)


def sheet():
    W, H = 1320, 980
    img = Image.new("RGBA", (W, H), "#0E1219")
    d = ImageDraw.Draw(img)
    d.text((60, 44), "Скорпионы · иконки для тактической доски", font=font(38), fill="#F2F5FA")
    d.text((62, 98), "Плоская векторная иконка, вид сверху. Прямой передний бампер — главный признак ПОДА-футбола",
           font=font(19, True), fill="#8B96AA")

    xs = [520, 600, 700, 820, 990]
    for x, lb in zip(xs, ["24 px", "32 px", "48 px", "64 px", "96 px"]):
        d.text((x, 152), lb, font=font(14, True), fill="#5C6A80")
    d.text((60, 160), "Цвет и размер", font=font(16), fill="#5C6A80")

    y = 190
    for key, cfg in ACCENTS.items():
        d.text((62, y + 28), cfg["name"], font=font(24), fill="#DCE3EE")
        for x, sz in zip(xs, [24, 32, 48, 64, 96]):
            ic = render(cfg["accent"], cfg["num"], "7", px=sz, guards=True)
            img.alpha_composite(ic, (x - sz // 2 + 12, y + 48 - sz // 2))
        y += 118

    d.text((60, y + 14), "ПОВОРОТ — коляска смотрит в сторону ворот соперника", font=font(15, True), fill="#5C6A80")
    yy = y + 46
    for i, deg in enumerate([0, 45, 90, 135, 180, 270]):
        ic = render(ACCENTS["red"]["accent"], "#FFFFFF", "9", px=84, guards=True)
        ic = ic.rotate(-deg, expand=True, resample=Image.BICUBIC)
        img.alpha_composite(ic, (70 + i * 118, yy + (84 - ic.height) // 2))
        d.text((70 + i * 118 + 42, yy + 96), f"{deg}°", font=font(14, True), fill="#5C6A80")
    d.text((800, yy + 4), "Цвет, номер и имя — настраиваются.\nПередний бампер всегда ярче корпуса,\nпоэтому «лицо» коляски читается\nна любом повороте.\n\nИконка — вектор (SVG): остаётся\nрезкой на любом экране.",
           font=font(17, True), fill="#8B96AA", spacing=7)

    img.convert("RGB").save(os.path.join(ROOT, "assets", "icon-sheet.png"))
    print("sheet ok")


def arrow(d, p1, p2, color, w=4, dash=15, gap=10, head=20):
    x1, y1 = p1
    x2, y2 = p2
    L = math.hypot(x2 - x1, y2 - y1)
    if L < 30:
        return
    ux, uy = (x2 - x1) / L, (y2 - y1) / L
    t = 0
    stop = L - head
    while t < stop:
        a = (x1 + ux * t, y1 + uy * t)
        e = min(t + dash, stop)
        d.line([a, (x1 + ux * e, y1 + uy * e)], fill=color, width=w)
        t += dash + gap
    tip = (x1 + ux * L, y1 + uy * L)
    base = (x1 + ux * stop, y1 + uy * stop)
    nx, ny = -uy, ux
    d.polygon([tip, (base[0] + nx * 10, base[1] + ny * 10), (base[0] - nx * 10, base[1] - ny * 10)], fill=color)


def field_mock():
    W, H = 1280, 800
    img = Image.new("RGBA", (W, H), "#0E1219")
    d = ImageDraw.Draw(img)
    d.text((48, 30), "Как это выглядит на площадке", font=font(30), fill="#F2F5FA")
    d.text((50, 74), "4 на 4 · розыгрыш от ворот · пас, рывок и удар", font=font(17, True), fill="#8B96AA")

    fx, fy, fw = 90, 132, 1100
    fh = int(fw * 20 / 30)
    for i in range(12):
        shade = "#2F7D4C" if i % 2 == 0 else "#2C7648"
        d.rectangle([fx + fw * i / 12, fy, fx + fw * (i + 1) / 12, fy + fh], fill=shade)
    d.rectangle([fx, fy, fx + fw, fy + fh], outline="#EAF2EA", width=4)
    d.line([fx, fy + fh / 2, fx + fw, fy + fh / 2], fill="#EAF2EA", width=3)
    cx, cy = fx + fw / 2, fy + fh / 2
    r = fh * 0.09
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline="#EAF2EA", width=3)
    d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill="#EAF2EA")

    arc_r = fh * 0.30
    for side in (0, 1):
        gx = fx if side == 0 else fx + fw
        d.arc([gx - arc_r, cy - arc_r, gx + arc_r, cy + arc_r], -78, 78, fill="#EAF2EA", width=3)
        gw = fh * 0.16
        if side == 0:
            d.rectangle([fx - 12, cy - gw / 2, fx + 6, cy + gw / 2], fill="#EAF2EA")
        else:
            d.rectangle([fx + fw - 6, cy - gw / 2, fx + fw + 12, cy + gw / 2], fill="#EAF2EA")

    def put(px, py, key, number, deg=0, sz=72, label=None):
        ic = render(ACCENTS[key]["accent"], ACCENTS[key]["num"], str(number), px=sz, guards=True)
        ic = ic.rotate(-deg, expand=True, resample=Image.BICUBIC)
        img.alpha_composite(ic, (int(px - ic.width / 2), int(py - ic.height / 2)))
        if label:
            d.text((px, py + 46), label, font=font(15, True), fill="#F2F5FA", anchor="mm")

    # Скорпионы (жёлтые) атакуют вправо
    put(fx + 110, cy, "yellow", 1, 90)
    put(fx + 340, cy - 150, "yellow", 7, 70)
    put(fx + 560, cy - 70, "yellow", 9, 85)
    put(fx + 430, cy + 210, "yellow", 10, 100, label="Максим")
    # соперник (синий) обороняется
    put(fx + fw - 110, cy, "blue", 1, -90)
    put(fx + fw - 330, cy - 150, "blue", 5, -70)
    put(fx + fw - 330, cy + 170, "blue", 8, -110)
    put(fx + fw - 470, cy - 20, "blue", 3, -85)

    # мяч перед девяткой
    bx, by = fx + 620, cy - 105
    d.ellipse([bx - 11, by - 11, bx + 11, by + 11], fill="#FFFFFF", outline="#12161F", width=2)
    d.arc([bx - 6, by - 6, bx + 6, by + 6], 200, 340, fill="#12161F", width=2)

    arrow(d, (fx + 250, cy - 18), (fx + 390, cy - 125), "#FFE066")
    arrow(d, (fx + 470, cy - 128), (bx - 62, by + 22), "#FFE066")
    arrow(d, (bx + 26, by - 8), (fx + fw - 80, cy - 32), "#FF7A59")

    d.text((92, fy + fh + 20), "жёлтые — Скорпионы, синие — соперник. Жёлтые стрелки — пас, оранжевая — удар; всё это проигрывается по шагам.",
           font=font(16, True), fill="#7E8BA0")

    img.convert("RGB").save(os.path.join(ROOT, "assets", "field-mock.png"))
    print("field ok")


if __name__ == "__main__":
    sheet()
    field_mock()
