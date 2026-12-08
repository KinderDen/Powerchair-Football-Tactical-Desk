# -*- coding: utf-8 -*-
"""Итоговый лист: реалистичная иконка, цвета, масштаб, поле."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chair_svg import chair
from chair_preview import field_svg, placed, sized

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RATIO = 216 / 352.0


def main():
    red = chair("red", 7)
    blue = chair("blue", 10)
    grey = chair("grey", 1)
    yellow = chair("yellow", 9)

    ppm = 40
    chair_h = 1.30 * ppm * (352 / 340.6)
    field, W, H = field_svg(ppm)
    players = [(red, 6, 10, 90), (red, 11, 5.5, 80), (red, 12, 15, 100), (red, 17, 10, 90),
               (blue, 24, 10, 270), (blue, 19, 6, 260), (blue, 19, 14, 280), (blue, 21, 10, 270)]
    for src, mx, my, deg in players:
        field += placed(src, mx * ppm, my * ppm, deg, chair_h)
    field += f'<circle cx="{20.5*ppm}" cy="{10.6*ppm}" r="{0.165*ppm}" fill="#F7F9FB" stroke="#111" stroke-width="1.4"/>'
    field += "</svg>"

    html = f'''<!doctype html><html lang="ru"><head><meta charset="utf-8">
<style>
 body{{margin:0;background:#0A0E15;color:#E9EFF9;font:15px/1.5 "Segoe UI",sans-serif}}
 .wrap{{padding:28px 34px 34px}}
 h1{{font-size:28px;margin:0 0 6px;letter-spacing:.01em}}
 .sub{{color:#8494AB;margin-bottom:26px;font-size:14px}}
 .row{{display:flex;gap:22px;align-items:flex-end;margin-bottom:26px}}
 .card{{background:#141B26;border:1px solid #23304A;border-radius:18px;display:flex;
        align-items:center;justify-content:center;position:relative}}
 .lbl{{font-size:12px;color:#7E8DA4;margin-top:9px}}
 .hero{{width:560px;height:780px;background:radial-gradient(circle at 50% 36%,#2C3648,#121821)}}
 .dim{{position:absolute;color:#5E6F88;font-size:12px;letter-spacing:.06em}}
 .chip{{display:inline-block;padding:4px 10px;border-radius:999px;background:#1A2434;border:1px solid #28374F;
        font-size:11.5px;color:#9FB0C6;margin-right:6px}}
 .field{{border-radius:14px;overflow:hidden;border:1px solid #23304A;line-height:0}}
 h2{{font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#5E6F88;margin:0 0 12px;font-weight:700}}
</style></head><body><div class="wrap">
<h1>Иконка игрока для тактической доски</h1>
<div class="sub">Caterwil Football 2.0, вид сверху · векторная иллюстрация · 1,30 × 0,75 м · задние колёса Ø0,355 м · передние Ø0,10 м</div>

<div class="row">
  <div>
    <div class="card hero">
      {sized(red, 700)}
      <div class="dim" style="left:16px;top:50%;transform:translateY(-50%) rotate(-90deg)">1,30 м</div>
      <div class="dim" style="bottom:14px;left:50%;transform:translateX(-50%)">0,75 м</div>
    </div>
    <div class="lbl">700 px — так иконка выглядит в зуме</div>
  </div>
  <div style="display:flex;flex-direction:column;gap:14px">
    <div style="display:flex;gap:14px">
      <div><div class="card" style="width:200px;height:300px">{sized(blue, 280)}</div><div class="lbl">синий</div></div>
      <div><div class="card" style="width:200px;height:300px">{sized(grey, 280)}</div><div class="lbl">серый</div></div>
    </div>
    <div>
      <h2>Размер на поле</h2>
      <div style="display:flex;gap:22px;align-items:flex-end;padding:10px 6px 0">
        <div style="text-align:center">{sized(red, 52)}<div class="lbl">52 px<br>1:1 к полю</div></div>
        <div style="text-align:center">{sized(yellow, 78)}<div class="lbl">78 px<br>×1,5</div></div>
        <div style="text-align:center">{sized(blue, 104)}<div class="lbl">104 px<br>×2</div></div>
      </div>
    </div>
  </div>
</div>

<div>
  <h2>Поле 30 × 20 м, коляски в реальном масштабе</h2>
  <div class="field" style="width:{W}px;height:{H}px">{field}</div>
  <div class="lbl">Восемь игроков 4 × 4 · мяч Ø0,33 м · разметка: центральный круг, дуги штрафной, ворота 6 м</div>
</div>
</div></body></html>'''
    out = os.path.join(ROOT, "assets", "chair-sheet.html")
    open(out, "w", encoding="utf-8").write(html)
    print("ok", out)


if __name__ == "__main__":
    main()
