# -*- coding: utf-8 -*-
"""Сравнение вариантов иконки на зелёном фоне."""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make_icons import render

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = r"C:\Windows\Fonts\segoeuib.ttf"

BASE = {"bumper": (24, 16, 72, 12, 6), "chevron": True, "caster_y": 30}

VARIANTS = [
    ("A · текущая", dict(guards=0, opts={**BASE})),
    ("B · светлее корпус", dict(guards=0, opts={**BASE, "body": "#55647D"})),
    ("C · светлее + уже", dict(guards=0, opts={**BASE, "body": "#55647D", "sx": 0.84})),
    ("D · светлее, уже, крупный номер", dict(guards=0, opts={**BASE, "body": "#55647D", "sx": 0.84, "disc": 15.5})),
]


def rot(img, deg):
    return img.rotate(-deg, expand=True, resample=Image.BICUBIC)


def main():
    W, H = 1320, 560
    img = Image.new("RGBA", (W, H), "#2E7D4C")
    d = ImageDraw.Draw(img)
    for x in range(0, W, 110):
        d.rectangle([x, 0, x + 55, H], fill="#2C7648")
    d.rectangle([0, 0, W, 56], fill="#0E1219")
    d.text((22, 14), "Варианты иконки: контраст корпуса и пропорции", font=ImageFont.truetype(F, 24), fill="#F2F5FA")

    y = 90
    for name, kw in VARIANTS:
        d.text((22, y + 34), name, font=ImageFont.truetype(F, 15), fill="#EAF2EA")
        x = 330
        for size, deg in [(52, 90), (52, 0), (63, 90), (76, 0), (76, 90)]:
            ic = render("#F5B301", "#171C28", "7", px=size, **kw)
            ic = rot(ic, deg)
            img.alpha_composite(ic, (x, y + 42 - ic.height // 2))
            x += 108
        x += 24
        ic = render("#E23A3A", "#FFFFFF", "10", px=76, **kw)
        ic = rot(ic, 90)
        img.alpha_composite(ic, (x, y + 42 - ic.height // 2))
        y += 112

    img.convert("RGB").save(os.path.join(ROOT, "assets", "icon-variants.png"))
    print("ok")


if __name__ == "__main__":
    main()
