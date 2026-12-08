# -*- coding: utf-8 -*-
"""
Иконка Caterwil Football 2.0, вид сверху — по фотографиям производителя (360°).
Чёрная рама, синие акценты, светлые шины, трубчатая корзина спереди, высокое
сиденье с подголовником.

Габариты: ~1,30 × 0,75 м; колёса Ø0,355 м; касторы Ø0,10 м.
"""
S = 260.0
CX, CY = 120.0, 16.0

PALETTE = {
    "red":      {"a": "#C81E2C", "b": "#8E1220", "c": "#5E0A14", "hi": "#F0606C"},
    "blue":     {"a": "#2159C9", "b": "#163C94", "c": "#0C2560", "hi": "#6E9BF5"},
    "grey":     {"a": "#7A828E", "b": "#585F69", "c": "#3C424A", "hi": "#C2C9D2"},
    "yellow":   {"a": "#E8A600", "b": "#B47F00", "c": "#7E5900", "hi": "#FFD766"},
    "green":    {"a": "#178A56", "b": "#0F6A41", "c": "#09452A", "hi": "#4FD096"},
    "white":    {"a": "#DDE3EA", "b": "#B4BCC6", "c": "#868E98", "hi": "#FFFFFF"},
    "graphite": {"a": "#4A5464", "b": "#313947", "c": "#1E242D", "hi": "#8B96A8"},
}


def chair(accent="blue", number=None, rider=False, uid=None):
    p = PALETTE[accent]
    n = str(number) if number else ""

    def X(m):
        return CX + m * S

    def Y(m):
        return CY + m * S

    def L(m):
        return m * S

    def rect(x, y, w, h, r, fill="none", extra=""):
        return (f'<rect x="{X(x):.1f}" y="{Y(y):.1f}" width="{L(w):.1f}" height="{L(h):.1f}" '
                f'rx="{L(r):.1f}" fill="{fill}" {extra}/>')

    def circle(x, y, r, fill="none", extra=""):
        return f'<circle cx="{X(x):.1f}" cy="{Y(y):.1f}" r="{L(r):.1f}" fill="{fill}" {extra}/>'

    def line(x1, y1, x2, y2, stroke, w, extra=""):
        return (f'<line x1="{X(x1):.1f}" y1="{Y(y1):.1f}" x2="{X(x2):.1f}" y2="{Y(y2):.1f}" '
                f'stroke="{stroke}" stroke-width="{L(w):.1f}" {extra}/>')

    # ---------- колесо ----------
    def wheel(cx):
        w, h = L(0.092), L(0.355)
        g = f'<g transform="translate({X(cx):.1f} {Y(0.790):.1f})">'
        g += (f'<rect x="{-w/2-2:.1f}" y="{-h/2-2:.1f}" width="{w+4:.1f}" height="{h+4:.1f}" '
              f'rx="{(w+4)/2:.1f}" fill="#05080B" opacity=".45"/>')
        g += (f'<rect x="{-w/2:.1f}" y="{-h/2:.1f}" width="{w:.1f}" height="{h:.1f}" '
              f'rx="{w/2:.1f}" fill="url(#tireGrad)" stroke="#2A2F36" stroke-width="1.3"/>')
        ty = -h / 2 + 9
        while ty < h / 2 - 9:
            g += (f'<line x1="{-w/2+3:.1f}" y1="{ty:.1f}" x2="{w/2-3:.1f}" y2="{ty:.1f}" '
                  f'stroke="#7F868F" stroke-width="1.7" opacity=".6"/>')
            ty += 10
        g += (f'<rect x="{-w/2+4:.1f}" y="{-h/2+3:.1f}" width="{w-8:.1f}" height="{h-6:.1f}" '
              f'rx="{(w-8)/2:.1f}" fill="none" stroke="#8F97A1" stroke-width="1" opacity=".55"/>')
        g += (f'<line x1="{-w/2+2.6:.1f}" y1="{-h/2+10:.1f}" x2="{-w/2+2.6:.1f}" y2="{h/2-10:.1f}" '
              f'stroke="#FFFFFF" stroke-width="1.3" opacity=".5"/>')
        g += f'<circle cx="0" cy="0" r="{L(0.016):.1f}" fill="url(#hubGrad)" stroke="#5A626B" stroke-width="1"/>'
        g += "</g>"
        return g

    # ---------- точки-торцы труб по периметру корзины ----------
    bars = ""
    bx = -0.29
    while bx <= 0.291:
        bars += circle(bx, 0.030, 0.007, "#3D444D")
        bars += circle(bx, 0.566, 0.007, "#3D444D")
        bx += 0.058
    by = 0.090
    while by <= 0.501:
        bars += circle(-0.298, by, 0.007, "#3D444D")
        bars += circle(0.298, by, 0.007, "#3D444D")
        by += 0.058

    number_plate = ""
    if n:
        number_plate = (
            f'<circle cx="{X(0):.1f}" cy="{Y(0.930):.1f}" r="{L(0.043):.1f}" fill="#F2F4F7" stroke="#AEB6C0" stroke-width="1.3"/>'
            f'<text x="{X(0):.1f}" y="{Y(0.931):.1f}" font-family="Segoe UI, Arial" font-size="{L(0.050):.1f}" font-weight="700" '
            f'fill="#1D2127" text-anchor="middle" dominant-baseline="central">{n}</text>'
        )

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 340" width="240" height="340">
<defs>
  <linearGradient id="tireGrad" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#E2E6EA"/><stop offset=".22" stop-color="#C6CCD3"/>
    <stop offset=".55" stop-color="#AEB5BD"/><stop offset=".8" stop-color="#C2C8CF"/>
    <stop offset="1" stop-color="#DCE1E6"/>
  </linearGradient>
  <radialGradient id="hubGrad" cx=".34" cy=".28" r=".8">
    <stop offset="0" stop-color="#F2F5F8"/><stop offset=".5" stop-color="#C3CAD2"/><stop offset="1" stop-color="#8B939C"/>
  </radialGradient>
  <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="{p['hi']}"/><stop offset=".3" stop-color="{p['a']}"/>
    <stop offset="1" stop-color="{p['b']}"/>
  </linearGradient>
  <linearGradient id="seatGrad" x1=".2" y1="0" x2=".8" y2="1">
    <stop offset="0" stop-color="#2B3138"/><stop offset=".35" stop-color="#191D22"/><stop offset="1" stop-color="#0D1013"/>
  </linearGradient>
  <linearGradient id="tubeGrad" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#4E555E"/><stop offset=".35" stop-color="#22262B"/><stop offset="1" stop-color="#0B0D10"/>
  </linearGradient>
  <linearGradient id="metalGrad" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#9AA2AC"/><stop offset=".5" stop-color="#6E757E"/><stop offset="1" stop-color="#474D55"/>
  </linearGradient>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
  <filter id="seatShadow" x="-40%" y="-40%" width="180%" height="180%">
    <feDropShadow dx="0" dy="7" stdDeviation="7" flood-color="#000000" flood-opacity=".6"/>
  </filter>
  <filter id="partShadow" x="-40%" y="-40%" width="180%" height="180%">
    <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000000" flood-opacity=".5"/>
  </filter>
</defs>

<g opacity=".42" filter="url(#soft)" fill="#04120A">
  <ellipse cx="{X(0.02):.1f}" cy="{Y(0.60):.1f}" rx="{L(0.40):.1f}" ry="{L(0.60):.1f}"/>
</g>

<!-- корзина -->
<g filter="url(#partShadow)">
  {rect(-0.305, 0.020, 0.610, 0.546, 0.030, "none", 'stroke="url(#tubeGrad)" stroke-width="7.6"')}
</g>
{rect(-0.305, 0.020, 0.610, 0.546, 0.030, "none", 'stroke="#5B636D" stroke-width="1" opacity=".45"')}
{rect(-0.284, 0.036, 0.568, 0.514, 0.022, "none", 'stroke="#0A0C0F" stroke-width="2.4" opacity=".55"')}
{bars}

<!-- подножка и касторы -->
{rect(-0.150, 0.075, 0.300, 0.190, 0.014, "url(#metalGrad)", 'stroke="#333940" stroke-width="1"')}
{rect(-0.136, 0.088, 0.272, 0.164, 0.010, "none", 'stroke="#C3CAD2" stroke-width="1" opacity=".35"')}
{circle(-0.215, 0.330, 0.042, "#15181C", 'stroke="#07090B" stroke-width="1.3"')}
{circle(0.215, 0.330, 0.042, "#15181C", 'stroke="#07090B" stroke-width="1.3"')}
{circle(-0.215, 0.330, 0.015, "#C08A2E")}
{circle(0.215, 0.330, 0.015, "#C08A2E")}

<!-- задние колёса и защиты -->
{wheel(-0.330)}
{wheel(0.330)}
{rect(-0.404, 0.640, 0.026, 0.300, 0.012, "url(#accentGrad)", 'stroke="#0A0C10" stroke-width="1.1"')}
{rect(0.378, 0.640, 0.026, 0.300, 0.012, "url(#accentGrad)", 'stroke="#0A0C10" stroke-width="1.1"')}
{line(-0.398, 0.70, -0.384, 0.70, "#000000", 0.004, 'opacity=".45"')}
{line(-0.398, 0.79, -0.384, 0.79, "#000000", 0.004, 'opacity=".45"')}
{line(0.384, 0.70, 0.398, 0.70, "#000000", 0.004, 'opacity=".45"')}
{line(0.384, 0.79, 0.398, 0.79, "#000000", 0.004, 'opacity=".45"')}

<!-- сиденье -->
<g filter="url(#seatShadow)">
  {rect(-0.228, 0.360, 0.456, 0.500, 0.055, "#08090C")}
</g>
{rect(-0.228, 0.360, 0.456, 0.500, 0.055, "url(#seatGrad)", 'stroke="#08090C" stroke-width="2.4"')}
{rect(-0.210, 0.376, 0.420, 0.468, 0.044, "none", 'stroke="url(#accentGrad)" stroke-width="2.4" opacity=".9"')}
{rect(-0.196, 0.392, 0.392, 0.330, 0.034, "#15181C", 'stroke="#07090B" stroke-width="1.3"')}
{rect(-0.188, 0.400, 0.376, 0.120, 0.028, "#FFFFFF", 'opacity=".045"')}
<g stroke="#2E343B" stroke-width="1" opacity=".65">
  <line x1="{X(-0.184):.1f}" y1="{Y(0.560):.1f}" x2="{X(0.184):.1f}" y2="{Y(0.560):.1f}"/>
  <line x1="{X(-0.184):.1f}" y1="{Y(0.610):.1f}" x2="{X(0.184):.1f}" y2="{Y(0.610):.1f}"/>
  <line x1="{X(-0.184):.1f}" y1="{Y(0.660):.1f}" x2="{X(0.184):.1f}" y2="{Y(0.660):.1f}"/>
</g>

<!-- спинка и подголовник -->
{rect(-0.228, 0.860, 0.456, 0.115, 0.030, "url(#seatGrad)", 'stroke="#08090C" stroke-width="2"')}
{rect(-0.210, 0.870, 0.420, 0.095, 0.024, "none", 'stroke="url(#accentGrad)" stroke-width="2.2" opacity=".85"')}
{rect(-0.012, 0.972, 0.024, 0.046, 0.008, "url(#tubeGrad)")}
{rect(-0.078, 0.996, 0.156, 0.070, 0.026, "url(#seatGrad)", 'stroke="#08090C" stroke-width="1.6"')}
{number_plate}

<!-- подлокотники -->
<g filter="url(#partShadow)">
  {rect(-0.292, 0.420, 0.052, 0.360, 0.024, "#1B1F25", 'stroke="#07090B" stroke-width="1.5"')}
  {rect(0.240, 0.420, 0.052, 0.360, 0.024, "#1B1F25", 'stroke="#07090B" stroke-width="1.5"')}
</g>
{rect(-0.290, 0.430, 0.048, 0.026, 0.011, "url(#accentGrad)", 'opacity=".95"')}
{rect(0.242, 0.430, 0.048, 0.026, 0.011, "url(#accentGrad)", 'opacity=".95"')}

<!-- джойстик -->
{rect(0.258, 0.560, 0.050, 0.090, 0.016, "#1B1F25", 'stroke="#07090B" stroke-width="1.2"')}
{circle(0.283, 0.590, 0.017, "#2C323A", 'stroke="#07090B" stroke-width="1"')}

<!-- задняя балка -->
{rect(-0.205, 1.030, 0.410, 0.038, 0.015, "url(#tubeGrad)", 'stroke="#08090C" stroke-width="1.2"')}
{circle(-0.120, 1.100, 0.026, "#15181C", 'stroke="#07090B" stroke-width="1.2"')}
{circle(0.120, 1.100, 0.026, "#15181C", 'stroke="#07090B" stroke-width="1.2"')}
{circle(-0.120, 1.100, 0.009, "#C08A2E")}
{circle(0.120, 1.100, 0.009, "#C08A2E")}
</svg>'''
    u = uid or f"{accent}{number or ''}"
    for name in ("tireGrad", "hubGrad", "accentGrad", "seatGrad", "tubeGrad", "metalGrad",
                 "soft", "seatShadow", "partShadow"):
        svg = svg.replace(f'id="{name}"', f'id="{name}_{u}"').replace(f'url(#{name})', f'url(#{name}_{u})')
    return svg


def js_template():
    svg = chair("red", "__NUM__", uid="__UID__")
    for token, ph in (("#F0606C", "__HI__"), ("#C81E2C", "__A__"),
                      ("#8E1220", "__B__"), ("#5E0A14", "__C__")):
        svg = svg.replace(token, ph)
    svg = svg.replace('font-size="13.0"', 'font-size="__FS__"')
    return svg


if __name__ == "__main__":
    import os
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    for key in ("red", "blue", "grey", "yellow"):
        open(os.path.join(root, "assets", f"chair-{key}.svg"), "w", encoding="utf-8").write(chair(key, 7))
    tpl = js_template()
    open(os.path.join(root, "chairtemplate.js"), "w", encoding="utf-8").write(
        "/* Сгенерировано tools/chair_svg.py — не править вручную */\n"
        "window.CHAIR_TEMPLATE = `" + tpl + "`;\n"
    )
    print("ok", len(tpl))
