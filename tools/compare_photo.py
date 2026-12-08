# -*- coding: utf-8 -*-
"""Сравнение: фото коляски и иконка сверху."""
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PHOTO = r"C:\Users\denredkin\.dsh\attachments\v1\objects\6d\6d3ff3ea2ce6ac44425414d554eb15a905ed02624bb7e92f4413b97e09fda3ea"
F = r"C:\Windows\Fonts\segoeuib.ttf"
FR = r"C:\Windows\Fonts\segoeui.ttf"


def font(sz, bold=True):
    return ImageFont.truetype(F if bold else FR, sz)


def main():
    W, H = 1280, 780
    img = Image.new("RGBA", (W, H), "#0B0F16")
    d = ImageDraw.Draw(img)
    d.text((40, 30), "Фото → вид сверху", font=font(30), fill="#F2F5FA")
    d.text((42, 74), "Caterwil Football 2.0: трубчатая корзина-бампер, светлые шины, "
                     "сиденье с окантовкой, защиты колёс", font=font(16, False), fill="#8494AB")

    # фото
    photo = Image.open(PHOTO).convert("RGBA")
    ph = 560
    pw = int(photo.width * ph / photo.height)
    photo = photo.resize((pw, ph), Image.LANCZOS)
    card = Image.new("RGBA", (620, 640), "#151D29")
    card.alpha_composite(photo, ((620 - pw) // 2, 40))
    img.alpha_composite(card, (40, 120))
    d.text((40, 770 - 24), "фото производителя", font=font(13, False), fill="#7E8DA4")

    # иконка на поле
    ic = Image.open(os.path.join(ROOT, "assets", "chair-blue.png")).convert("RGBA")
    ih = 560
    iw = int(ic.width * ih / ic.height)
    ic = ic.resize((iw, ih), Image.LANCZOS)
    field = Image.new("RGBA", (620, 640), "#2E7D4C")
    for i in range(10):
        if i % 2 == 0:
            ImageDraw.Draw(field).rectangle([i * 62, 0, (i + 1) * 62, 640], fill="#2C7648")
    field.alpha_composite(ic, ((620 - iw) // 2, 40))
    img.alpha_composite(field, (660, 120))
    d.text((660, 770 - 24), "иконка на поле", font=font(13, False), fill="#7E8DA4")

    d.text((305, 430), "→", font=font(64), fill="#3D4B63")

    img.convert("RGB").save(os.path.join(ROOT, "assets", "compare-photo.png"))
    print("ok")


if __name__ == "__main__":
    main()
