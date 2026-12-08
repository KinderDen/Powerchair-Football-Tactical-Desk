# -*- coding: utf-8 -*-
"""Схема заказчика → иконка."""
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKETCH = r"C:\Users\denredkin\.dsh\attachments\v1\objects\1f\1f9c2ba9228bdf0c327f6c54ab8fd98199f33d880a358a221d5eb4e503ef1176"
F = r"C:\Windows\Fonts\segoeuib.ttf"
FR = r"C:\Windows\Fonts\segoeui.ttf"


def font(sz, bold=True):
    return ImageFont.truetype(F if bold else FR, sz)


def main():
    W, H = 1120, 800
    img = Image.new("RGBA", (W, H), "#0B0F16")
    d = ImageDraw.Draw(img)
    d.text((38, 28), "Схема → иконка", font=font(30), fill="#F2F5FA")
    d.text((40, 72), "Пропорции и зоны — по вашему рисунку, детали — с фотографии",
           font=font(16, False), fill="#8494AB")

    sk = Image.open(SKETCH).convert("RGBA")
    sh = 600
    sw = int(sk.width * sh / sk.height)
    sk = sk.resize((sw, sh), Image.LANCZOS)
    left = Image.new("RGBA", (500, 640), "#F4F6F9")
    left.alpha_composite(sk, ((500 - sw) // 2, 20))
    img.alpha_composite(left, (40, 120))
    d.text((40, 120 + 640 + 12), "ваша схема", font=font(13, False), fill="#7E8DA4")

    ic = Image.open(os.path.join(ROOT, "assets", "chair-blue.png")).convert("RGBA")
    ih = 600
    iw = int(ic.width * ih / ic.height)
    ic = ic.resize((iw, ih), Image.LANCZOS)
    right = Image.new("RGBA", (500, 640), "#2E7D4C")
    dr = ImageDraw.Draw(right)
    for i in range(8):
        if i % 2 == 0:
            dr.rectangle([i * 63, 0, (i + 1) * 63, 640], fill="#2C7648")
    right.alpha_composite(ic, ((500 - iw) // 2, 20))
    img.alpha_composite(right, (580, 120))
    d.text((580, 120 + 640 + 12), "иконка", font=font(13, False), fill="#7E8DA4")

    d.text((528, 400), "→", font=font(54), fill="#3D4B63")

    img.convert("RGB").save(os.path.join(ROOT, "assets", "compare-sketch.png"))
    print("ok")


if __name__ == "__main__":
    main()
