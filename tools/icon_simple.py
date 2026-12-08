# -*- coding: utf-8 -*-
"""Схематичная иконка коляски с игроком (по схеме заказчика). Вид сверху.
Линии толстые — иконка должна читаться на поле в 60–80 px.
"""
W, H = 300, 560
INK = "#1B1F24"
TIRE = "#2A2F36"
PLATE = "#22262C"

PALETTE = {
    "blue":   "#1F49AC",
    "yellow": "#E8A600",
    "red":    "#C81E2C",
    "green":  "#178A56",
}


def icon(accent="blue", body_marker=False):
    a = PALETTE.get(accent, PALETTE["blue"])
    s = []

    # корзина (перед)
    s.append(f'<rect x="32" y="18" width="236" height="128" rx="14" fill="none" stroke="{INK}" stroke-width="14"/>')
    s.append(f'<rect x="54" y="40" width="192" height="84" rx="8" fill="none" stroke="{INK}" stroke-width="7" opacity=".35"/>')

    # поясок: подножка и касторы
    s.append(f'<rect x="32" y="146" width="236" height="104" fill="none" stroke="{INK}" stroke-width="14"/>')
    s.append(f'<line x1="104" y1="146" x2="104" y2="250" stroke="{INK}" stroke-width="10"/>')
    s.append(f'<line x1="196" y1="146" x2="196" y2="250" stroke="{INK}" stroke-width="10"/>')
    s.append(f'<rect x="118" y="162" width="64" height="72" rx="8" fill="{PLATE}" stroke="{INK}" stroke-width="8"/>')

    # колёса
    s.append(f'<rect x="4" y="316" width="38" height="184" rx="19" fill="{TIRE}" stroke="{INK}" stroke-width="14"/>')
    s.append(f'<rect x="258" y="316" width="38" height="184" rx="19" fill="{TIRE}" stroke="{INK}" stroke-width="14"/>')

    # сиденье
    s.append(f'<rect x="44" y="250" width="212" height="250" rx="20" fill="none" stroke="{a}" stroke-width="16"/>')
    s.append(f'<line x1="44" y1="452" x2="256" y2="452" stroke="{a}" stroke-width="14"/>')
    s.append(f'<rect x="116" y="464" width="68" height="28" rx="9" fill="none" stroke="{a}" stroke-width="9"/>')

    # игрок: плечи + голова
    if body_marker:
        s.append('__BODY__')
    else:
        s.append(f'<rect x="80" y="350" width="140" height="108" rx="50" fill="{a}" stroke="{INK}" stroke-width="12"/>')
    s.append(f'<circle cx="150" cy="334" r="42" fill="{INK}"/>')

    # задняя рама
    s.append(f'<path d="M44 500 L84 542 L216 542 L256 500" fill="none" stroke="{INK}" stroke-width="14" stroke-linejoin="round"/>')
    s.append(f'<line x1="92" y1="542" x2="208" y2="542" stroke="{INK}" stroke-width="14" stroke-linecap="round"/>')

    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
            + "".join(s) + "</svg>")


if __name__ == "__main__":
    import os
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    for k in ("blue", "yellow", "red", "green"):
        open(os.path.join(root, "assets", f"simple-{k}.svg"), "w", encoding="utf-8").write(icon(k))
    print("ok")
