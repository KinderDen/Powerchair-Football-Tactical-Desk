# -*- coding: utf-8 -*-
"""Сравнение: коляска со спортсменом и без."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chair_svg import chair
from chair_preview import sized

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    a = chair("red", 7, rider=False, uid="a")
    b = chair("red", 7, rider=True, uid="b")
    c = chair("blue", 10, rider=True, uid="c")
    html = f'''<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>
 body{{margin:0;background:#0E141D;color:#E9EFF9;font:15px "Segoe UI",sans-serif}}
 .row{{display:flex;gap:20px;padding:24px}}
 .card{{background:#151D29;border:1px solid #24324A;border-radius:18px;width:420px;height:640px;
        display:flex;align-items:center;justify-content:center}}
 .t{{text-align:center;color:#8FA0B8;font-size:13px;margin-top:10px}}
</style></head><body><div class="row">
<div><div class="card">{sized(a, 590)}</div><div class="t">без спортсмена</div></div>
<div><div class="card">{sized(b, 590)}</div><div class="t">со спортсменом</div></div>
<div><div class="card">{sized(c, 590)}</div><div class="t">со спортсменом, синий</div></div>
</div></body></html>'''
    out = os.path.join(ROOT, "assets", "rider-compare.html")
    open(out, "w", encoding="utf-8").write(html)
    print("ok")


if __name__ == "__main__":
    main()
