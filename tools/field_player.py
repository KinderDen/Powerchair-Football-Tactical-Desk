# -*- coding: utf-8 -*-
"""Макет поля с иконкой коляски+игрока в реальном масштабе."""
import math
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PPM = 40  # пикселей на метр


def field(w_m=30, h_m=20):
    W, H = w_m * PPM, h_m * PPM
    img = Image.new("RGB", (W, H), "#2E7D4C")
    d = ImageDraw.Draw(img)
    for i in range(10):
        if i % 2 == 0:
            d.rectangle([i * W / 10, 0, (i + 1) * W / 10, H], fill="#2C7648")
    lw = 3
    d.rectangle([2, 2, W - 2, H - 2], outline="#E9F3EA", width=lw)
    d.line([W / 2, 2, W / 2, H - 2], fill="#E9F3EA", width=lw)
    cx, cy = W / 2, H / 2
    r = 3 * PPM
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline="#E9F3EA", width=lw)
    d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill="#E9F3EA")
    arc = 5.5 * PPM
    d.arc([-arc, cy - arc, arc, cy + arc], -78, 78, fill="#E9F3EA", width=lw)
    d.arc([W - arc, cy - arc, W + arc, cy + arc], 102, 258, fill="#E9F3EA", width=lw)
    gw = 3 * PPM
    d.rectangle([0, cy - gw, 10, cy + gw], fill="#E9F3EA")
    d.rectangle([W - 10, cy - gw, W, cy + gw], fill="#E9F3EA")
    return img


def main():
    chair = Image.open(os.path.join(ROOT, "assets", "chair-player-cut.png")).convert("RGBA")
    # длина коляски на картинке ~1178 px = 1.30 м
    target_len = 1.30 * PPM * 1.5
    k = target_len / chair.width
    ch = chair.resize((int(chair.width * k), int(chair.height * k)), Image.LANCZOS)

    img = field()
    ball = Image.new("RGBA", img.size, (0, 0, 0, 0))
    bd = ImageDraw.Draw(ball)

    def put(mx, my, deg):
        ic = ch.rotate(deg, expand=True, resample=Image.BICUBIC)
        img.paste(ic, (int(mx * PPM - ic.width / 2), int(my * PPM - ic.height / 2)), ic)

    # «Скорпионы» слева, лицом вправо (картинка уже смотрит вправо → 0°)
    put(6, 10, 0)
    put(11, 5.5, -10)
    put(12, 15, 10)
    put(17, 10, 0)
    # соперник справа, лицом влево → 180°
    put(24, 10, 180)
    put(19, 6, 170)
    put(19, 14, 190)
    put(21, 10, 180)

    bd.ellipse([20.5 * PPM - 7, 10.6 * PPM - 7, 20.5 * PPM + 7, 10.6 * PPM + 7], fill="#F7F9FB", outline="#111", width=1)
    img = Image.alpha_composite(img.convert("RGBA"), ball)
    out = Image.new("RGBA", (img.width, img.height + 60), "#0B0F16")
    out.paste(img, (0, 60))
    d = ImageDraw.Draw(out)
    from PIL import ImageFont
    f = ImageFont.truetype(r"C:\Windows\Fonts\segoeuib.ttf", 20)
    d.text((16, 18), "Поле 30 × 20 м · иконка 1,5× · мяч Ø0,33 м", font=f, fill="#C9D4E4")
    out.convert("RGB").save(os.path.join(ROOT, "assets", "field-player.png"))
    print("ok", img.size)


if __name__ == "__main__":
    main()
