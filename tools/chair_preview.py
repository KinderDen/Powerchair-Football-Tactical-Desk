# -*- coding: utf-8 -*-
"""Превью реалистичной иконки: размеры, поворот, поле в реальном масштабе."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chair_svg import chair

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RATIO = 216 / 352.0   # ширина / высота svg


def sized(svg, h, w=None):
    w = w or h * RATIO
    return svg.replace('width="216" height="352"', f'width="{w:.1f}" height="{h:.1f}"')


def placed(svg, cx, cy, deg, h):
    w = h * RATIO
    return (f'<g transform="translate({cx:.1f} {cy:.1f}) rotate({deg}) translate({-w/2:.1f} {-h/2:.1f})">'
            f'{sized(svg, h)}</g>')


def field_svg(px_per_m=40):
    W, H = 30 * px_per_m, 20 * px_per_m

    def x(m):
        return m * px_per_m

    def y(m):
        return m * px_per_m

    p = [f'<svg viewBox="0 0 {W} {H}" width="{W}" height="{H}" xmlns="http://www.w3.org/2000/svg">']
    p.append(f'<rect width="{W}" height="{H}" fill="#2E7D4C"/>')
    for i in range(10):
        if i % 2 == 0:
            p.append(f'<rect x="{i*W/10}" y="0" width="{W/10}" height="{H}" fill="#2C7648"/>')
    lw = max(2, 0.06 * px_per_m)
    p.append(f'<g stroke="#E9F3EA" stroke-width="{lw}" fill="none">')
    p.append(f'<rect x="0" y="0" width="{W}" height="{H}"/>')
    p.append(f'<line x1="{x(15)}" y1="0" x2="{x(15)}" y2="{H}"/>')
    p.append(f'<circle cx="{x(15)}" cy="{y(10)}" r="{3*px_per_m}"/>')
    p.append(f'<path d="M0,{y(4.5)} A{5.5*px_per_m},{5.5*px_per_m} 0 0 1 0,{y(15.5)}"/>')
    p.append(f'<path d="M{W},{y(4.5)} A{5.5*px_per_m},{5.5*px_per_m} 0 0 0 {W},{y(15.5)}"/>')
    p.append("</g>")
    gw = 6 * px_per_m
    p.append(f'<rect x="0" y="{y(10)-gw/2}" width="{0.22*px_per_m}" height="{gw}" fill="#E9F3EA"/>')
    p.append(f'<rect x="{W-0.22*px_per_m}" y="{y(10)-gw/2}" width="{0.22*px_per_m}" height="{gw}" fill="#E9F3EA"/>')
    return "".join(p), W, H


def main():
    red = chair("red", 7, rider=False)
    blue = chair("blue", 10, rider=True)
    grey = chair("grey", 1, rider=False)

    ppm = 40
    chair_h = 1.30 * ppm * (352 / 340.6)   # чтобы коляска была ровно 1,30 м
    field, W, H = field_svg(ppm)

    players = [(red, 6, 10, 90), (red, 11, 5.5, 80), (red, 12, 15, 100), (red, 17, 10, 90),
               (blue, 24, 10, 270), (blue, 19, 6, 260), (blue, 19, 14, 280), (blue, 21, 10, 270)]
    for src, mx, my, deg in players:
        field += placed(src, mx * ppm, my * ppm, deg, chair_h)
    field += f'<circle cx="{20.5*ppm}" cy="{10.6*ppm}" r="{0.165*ppm}" fill="#F7F9FB" stroke="#111" stroke-width="1.4"/>'
    field += "</svg>"

    html = f'''<!doctype html><html lang="ru"><head><meta charset="utf-8">
<style>
 body{{margin:0;background:#0B0F16;color:#E9EFF9;font:15px/1.5 "Segoe UI",sans-serif}}
 .wrap{{padding:24px 30px}}
 h1{{font-size:26px;margin:0 0 4px}}
 .sub{{color:#8494AB;margin-bottom:20px}}
 .row{{display:flex;gap:24px;align-items:flex-end;margin-bottom:24px}}
 .card{{background:#141B26;border:1px solid #23304A;border-radius:16px;padding:16px;display:flex;
        align-items:center;justify-content:center}}
 .lbl{{font-size:12px;color:#8494AB;text-align:center;margin-top:8px}}
 .big{{width:520px;height:760px;background:radial-gradient(circle at 50% 38%,#2B3547,#121821)}}
 .field{{border-radius:12px;overflow:hidden;border:1px solid #23304A;line-height:0}}
</style></head><body><div class="wrap">
<h1>Футбольная коляска — реалистичный вид сверху</h1>
<div class="sub">Caterwil Football 2.0 · 1,30 × 0,75 м · задние колёса Ø0,355 м · передние Ø0,10 м · мяч Ø0,33 м</div>

<div class="row">
  <div>
    <div class="card big">{sized(red, 690)}</div>
    <div class="lbl">690 px — детализация</div>
  </div>
  <div>
    <div class="card" style="height:400px;width:270px">{sized(blue, 360)}</div>
    <div class="lbl">360 px</div>
  </div>
  <div>
    <div class="card" style="height:400px;width:230px;flex-direction:column;gap:16px">
      {sized(grey, 150)}
      {sized(red, 84)}
      <div style="display:flex;gap:10px;align-items:center">
        {sized(blue, 52)}<span style="color:#8494AB;font-size:12px">52 px —<br>реальный<br>масштаб</span>
      </div>
    </div>
    <div class="lbl">150 / 84 / 52 px</div>
  </div>
</div>

<div class="card" style="padding:0;background:none;border:0;display:block">
  <div class="field" style="width:{W}px;height:{H}px">{field}</div>
  <div class="lbl" style="text-align:left">Поле 30 × 20 м · коляски 1,30 м в реальном масштабе (52 px) · мяч Ø0,33 м</div>
</div>
</div></body></html>'''
    out = os.path.join(ROOT, "assets", "chair-preview.html")
    open(out, "w", encoding="utf-8").write(html)
    print("ok", out)


if __name__ == "__main__":
    main()
