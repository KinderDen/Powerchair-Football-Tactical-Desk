# -*- coding: utf-8 -*-
"""Готовит иконки игрока (4 цвета) и JS с data-URI."""
import base64
import colorsys
import io
import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets", "chair-player2-cut.png")
H = 420

TARGET_HUE = {"blue": None, "yellow": 0.13, "red": 0.995, "green": 0.34, "grey": None}


def recolor(im, hue):
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 40:
                continue
            hh, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if s > 0.22 and (0.50 < hh < 0.75):
                nr, ng, nb = colorsys.hsv_to_rgb(hue, s, v)
                px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)
    return im


def main():
    im = Image.open(SRC).convert("RGBA")
    im = im.rotate(90, expand=True)          # коляска смотрит вверх
    k = H / im.height
    im = im.resize((int(im.width * k), H), Image.LANCZOS)
    print("icon", im.size)

    out = {}
    for name, hue in TARGET_HUE.items():
        if name == "grey":
            continue
        cur = im.copy()
        if hue is not None:
            cur = recolor(cur, hue)
        buf = io.BytesIO()
        cur.save(buf, format="PNG", optimize=True)
        b64 = base64.b64encode(buf.getvalue()).decode()
        out[name] = "data:image/png;base64," + b64
        print(name, len(b64) // 1024, "KB")

    js = "/* Сгенерировано tools/make_player_icons.py */\nwindow.PLAYER_ICONS = {\n"
    js += ",\n".join(f'  {k}: "{v}"' for k, v in out.items())
    js += "\n};\n"
    open(os.path.join(ROOT, "playericons.js"), "w", encoding="utf-8").write(js)
    cur = im.copy()
    cur.save(os.path.join(ROOT, "assets", "icon-player.png"))
    print("total js", len(js) // 1024, "KB")


if __name__ == "__main__":
    main()
