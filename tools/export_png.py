# -*- coding: utf-8 -*-
"""Экспорт PNG с прозрачным фоном (по одному файлу на цвет)."""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chair_svg import chair

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
H = 600
W = int(round(H * 240 / 340))


def main():
    for key in ("red", "blue", "grey", "yellow"):
        svg = chair(key, 7, uid=f"exp{key}")
        svg = re.sub(r'width="\d+" height="\d+"', f'width="{W}" height="{H}"', svg, count=1)
        html = f'''<!doctype html><html><head><meta charset="utf-8"><style>
html,body{{margin:0;padding:0;background:transparent;overflow:hidden}}
</style></head><body>{svg}</body></html>'''
        open(os.path.join(ROOT, "assets", f"export-{key}.html"), "w", encoding="utf-8").write(html)
    print("ok", W, H)


if __name__ == "__main__":
    main()
