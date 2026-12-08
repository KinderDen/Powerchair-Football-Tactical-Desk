# -*- coding: utf-8 -*-
"""
Генератор иконок "футбол на электроколясках" (вид сверху).
Один источник геометрии -> SVG (для веб-приложения) и PNG (для превью).
"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

BASE = 120
SS = 4  # суперсэмплинг для PNG

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

FRAME = "#3C4759"
DARK = "#171C28"
MID = "#8B96AA"
WHITE = "#FFFFFF"

ACCENTS = {
    "red":    {"name": "Красный",  "accent": "#E23A3A", "num": WHITE},
    "blue":   {"name": "Синий",    "accent": "#2D6CF6", "num": WHITE},
    "green":  {"name": "Зелёный",  "accent": "#1FA36B", "num": WHITE},
    "yellow": {"name": "Жёлтый",   "accent": "#F5B301", "num": "#171C28"},
    "white":  {"name": "Белый",    "accent": "#F2F5FA", "num": "#171C28"},
}


def geom(accent, num_color, number="7", guards=False, opts=None):
    """Список примитивов в системе 120x120. Перед = верх (y->0)."""
    o = {"bumper": (24, 16, 72, 12, 6), "chevron": True, "guards": guards, "caster_y": 30,
         "body": FRAME, "wheel": DARK, "disc": 14, "sx": 1.0, "num_size": None}
    if opts:
        o.update(opts)
    bx, by, bw, bh, br = o["bumper"]
    g = []
    # задний бампер
    g.append(("rrect", 34, 94, 52, 8, 4, o["wheel"], None, 0))
    # рама / корпус
    g.append(("rrect", 45, 30, 30, 66, 7, o["body"], None, 0))
    # задние ведущие колёса
    g.append(("rrect", 34, 54, 10, 41, 5, o["wheel"], None, 0))
    g.append(("rrect", 76, 54, 10, 41, 5, o["wheel"], None, 0))
    # светлые обода
    g.append(("rrect", 36.4, 62, 5.2, 25, 2.6, MID, None, 0))
    g.append(("rrect", 78.4, 62, 5.2, 25, 2.6, MID, None, 0))
    if o["guards"]:
        col = "#5E6C85" if o["guards"] == 1 else "#4C5972"
        g.append(("rrect", 32.6, 52.4, 12.8, 44.2, 6.4, "none", col, 1.4 if o["guards"] == 1 else 1.1))
        g.append(("rrect", 74.6, 52.4, 12.8, 44.2, 6.4, "none", col, 1.4 if o["guards"] == 1 else 1.1))
    # передние маленькие колёса (кастеры)
    cy = o["caster_y"]
    g.append(("circle", 48.5, cy, 5.1, o["wheel"], None, 0))
    g.append(("circle", 71.5, cy, 5.1, o["wheel"], None, 0))
    g.append(("circle", 48.5, cy, 1.8, MID, None, 0))
    g.append(("circle", 71.5, cy, 1.8, MID, None, 0))
    # прямой передний бампер
    g.append(("rrect", bx, by, bw, bh, br, accent, None, 0))
    # указатель направления
    if o["chevron"]:
        t = bh * 0.82
        g.append(("poly", [(60, by + 0.8), (60 + t * 0.5, by + bh - 0.9), (60 - t * 0.5, by + bh - 0.9)], WHITE))
    # спинка
    g.append(("rrect", 47, 64.5, 26, 6.5, 3.2, o["wheel"], None, 0))
    # сиденье = цвет команды
    ring = WHITE if accent != "#F2F5FA" else "#2A3342"
    dr = o["disc"]
    g.append(("circle", 60, 50, dr, accent, ring, 2.0))
    # номер
    size = o["num_size"] or (17 if dr >= 15 else 15.5) if len(str(number)) < 2 else 13.5
    g.append(("text", 60, 50.8, size, str(number), num_color))
    # сжатие по горизонтали (для проверки пропорций)
    sx = o["sx"]
    if sx != 1.0:
        out = []
        for p in g:
            if p[0] == "rrect":
                _, x, y, w, h, r, fill, stroke, sw = p
                out.append(("rrect", 60 + (x - 60) * sx, y, w * sx, h, r, fill, stroke, sw))
            elif p[0] == "circle":
                _, cx, cy, r, fill, stroke, sw = p
                out.append(("circle", 60 + (cx - 60) * sx, cy, r, fill, stroke, sw))
            elif p[0] == "poly":
                _, pts, fill = p
                out.append(("poly", [(60 + (x - 60) * sx, y) for x, y in pts], fill))
            else:
                out.append(p)
        g = out
    return g


def svg(accent, num_color, number="7", guards=False, opts=None):
    out = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {BASE} {BASE}" '
        f'width="{BASE}" height="{BASE}" role="img" aria-label="Игрок на электроколяске">'
    ]
    for p in geom(accent, num_color, number, guards, opts):
        kind = p[0]
        if kind == "rrect":
            _, x, y, w, h, r, fill, stroke, sw = p
            s = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"'
            if stroke:
                s += f' stroke="{stroke}" stroke-width="{sw}"'
            out.append(s + "/>")
        elif kind == "circle":
            _, cx, cy, r, fill, stroke, sw = p
            s = f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}"'
            if stroke:
                s += f' stroke="{stroke}" stroke-width="{sw}"'
            out.append(s + "/>")
        elif kind == "poly":
            _, pts, fill = p
            d = " ".join(f"{x},{y}" for x, y in pts)
            out.append(f'<polygon points="{d}" fill="{fill}"/>')
        elif kind == "text":
            _, x, y, size, txt, fill = p
            out.append(
                f'<text x="{x}" y="{y}" font-family="Segoe UI, Arial, sans-serif" '
                f'font-size="{size}" font-weight="700" fill="{fill}" '
                f'text-anchor="middle" dominant-baseline="central">{txt}</text>'
            )
    out.append("</svg>")
    return "".join(out)


def _font(size):
    return ImageFont.truetype(r"C:\Windows\Fonts\segoeuib.ttf", int(round(size * SS)))


def render(accent, num_color, number="7", px=None, guards=False, opts=None):
    S = BASE * SS
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for p in geom(accent, num_color, number, guards, opts):
        kind = p[0]
        if kind == "rrect":
            _, x, y, w, h, r, fill, stroke, sw = p
            d.rounded_rectangle(
                [x * SS, y * SS, (x + w) * SS, (y + h) * SS],
                radius=r * SS, fill=None if fill == "none" else fill,
                outline=stroke, width=int(sw * SS) if stroke else 0,
            )
        elif kind == "circle":
            _, cx, cy, r, fill, stroke, sw = p
            d.ellipse(
                [(cx - r) * SS, (cy - r) * SS, (cx + r) * SS, (cy + r) * SS],
                fill=fill, outline=stroke, width=int(sw * SS) if stroke else 0,
            )
        elif kind == "poly":
            _, pts, fill = p
            d.polygon([(x * SS, y * SS) for x, y in pts], fill=fill)
        elif kind == "text":
            _, x, y, size, txt, fill = p
            d.text((x * SS, y * SS), txt, font=_font(size), fill=fill, anchor="mm")
    img = img.resize((BASE * 2, BASE * 2), Image.LANCZOS)
    if px:
        img = img.resize((px, px), Image.LANCZOS)
    return img


def main():
    icons_dir = os.path.join(ROOT, "icons")
    os.makedirs(icons_dir, exist_ok=True)
    for key, cfg in ACCENTS.items():
        with open(os.path.join(icons_dir, f"pc-{key}.svg"), "w", encoding="utf-8") as f:
            f.write(svg(cfg["accent"], cfg["num"], guards=True))
        render(cfg["accent"], cfg["num"], guards=True).save(os.path.join(icons_dir, f"pc-{key}.png"))
    print("icons ok")


if __name__ == "__main__":
    main()
