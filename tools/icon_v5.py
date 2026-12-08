# -*- coding: utf-8 -*-
"""
Иконка коляски в стиле присланной картинки: плоская графика, толстые чёрные
контуры, серые заливки, цветные акценты. Параметры пропорций — в CONFIG.
Вид сверху, коляска смотрит вправо.
"""
import math

W = 1254
BLACK = "#0A0A0A"
DARK = "#2B2B2B"
GREY = "#3A3A3A"
SEAT = "#4D4D4D"
TIRE = "#E4E4E4"
TIRE_DK = "#B9B9B9"

CFG = {
    "back_w": 108,     # толщина спинки
    "wheel_t": 74,     # толщина шины
    "player_k": 1.16,  # масштаб игрока
    "player_dx": -34,  # сдвиг игрока к спинке
    "player_dy": 6,
}


def chip(x, y, w, h, r, fill, sw=8, stroke=BLACK):
    return (f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{r:.1f}" '
            f'fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>')


def icon(accent="#1E46A8", accent_hi=None, number=None, cfg=None):
    c = dict(CFG)
    if cfg:
        c.update(cfg)
    hi = accent_hi or accent
    n = str(number) if number else ""

    s = []
    # ---------- задняя рама и подголовник ----------
    s.append(f'<rect x="58" y="382" width="128" height="456" rx="26" fill="none" stroke="{BLACK}" stroke-width="30"/>')
    s.append(f'<rect x="58" y="382" width="128" height="456" rx="26" fill="none" stroke="{GREY}" stroke-width="16"/>')
    s.append(chip(40, 478, 74, 268, 34, DARK, 9))
    s.append(f'<rect x="44" y="486" width="66" height="252" rx="30" fill="none" stroke="#5A5A5A" stroke-width="3" opacity=".5"/>')

    # ---------- продольные трубы ----------
    s.append(f'<rect x="150" y="392" width="500" height="40" rx="20" fill="{GREY}" stroke="{BLACK}" stroke-width="8"/>')
    s.append(f'<rect x="150" y="812" width="500" height="40" rx="20" fill="{GREY}" stroke="{BLACK}" stroke-width="8"/>')

    # ---------- колёса ----------
    for cy in (337, 915):
        t = c["wheel_t"]
        s.append(chip(205, cy - t / 2, 296, t, t / 2, TIRE, 9))
        s.append(f'<rect x="{213}" y="{cy - t / 2 + 7}" width="{280}" height="{t - 14}" rx="{(t-14)/2}" '
                 f'fill="none" stroke="{TIRE_DK}" stroke-width="4" opacity=".8"/>')
        step = 22
        x = 228
        while x < 495:
            s.append(f'<line x1="{x}" y1="{cy - t / 2 + 8}" x2="{x}" y2="{cy + t / 2 - 8}" stroke="{TIRE_DK}" stroke-width="5" opacity=".9"/>')
            x += step
        s.append(f'<line x1="216" y1="{cy}" x2="490" y2="{cy}" stroke="{TIRE_DK}" stroke-width="4" opacity=".7"/>')

    # ---------- сиденье ----------
    sx, sy, sw_, sh = 186, 372, 458, 420
    s.append(chip(sx, sy, sw_, sh, 52, SEAT, 10))
    s.append(f'<rect x="{sx+13}" y="{sy+13}" width="{sw_-26}" height="{sh-26}" rx="42" fill="none" '
             f'stroke="{accent}" stroke-width="10"/>')
    # спинка
    bw = c["back_w"]
    s.append(chip(sx + 14, sy + 20, bw, sh - 40, 38, GREY, 9))
    s.append(f'<path d="M{sx+14+bw-10} {sy+40} Q{sx+14+bw+18} {sy+sh/2} {sx+14+bw-10} {sy+sh-40}" '
             f'fill="none" stroke="#5E5E5E" stroke-width="5" opacity=".55"/>')
    # подушка
    s.append(chip(sx + 14 + bw - 6, sy + 20, sw_ - 28 - bw + 6, sh - 40, 38, SEAT, 9))
    s.append(f'<line x1="{sx+14+bw+70}" y1="{sy+30}" x2="{sx+14+bw+70}" y2="{sy+sh-30}" stroke="#3A3A3A" stroke-width="4" opacity=".7"/>')

    # ---------- подлокотники ----------
    for ay in (352, 812):
        s.append(chip(330, ay, 396, 78, 38, GREY, 9))
        s.append(chip(650, ay + 6, 78, 66, 32, accent, 8))
    # опоры подлокотников
    for ay in (430, 812):
        s.append(chip(352, ay - 8, 46, 30, 12, DARK, 7))

    # ---------- джойстик ----------
    s.append(chip(486, 744, 152, 104, 40, DARK, 8))
    s.append(f'<circle cx="540" cy="796" r="34" fill="{GREY}" stroke="{BLACK}" stroke-width="8"/>')
    s.append(f'<circle cx="540" cy="796" r="16" fill="#1B1B1B"/>')

    # ---------- корзина ----------
    s.append(f'<rect x="640" y="346" width="566" height="498" rx="30" fill="none" stroke="{BLACK}" stroke-width="30"/>')
    s.append(f'<rect x="640" y="346" width="566" height="498" rx="30" fill="none" stroke="{GREY}" stroke-width="16"/>')
    s.append(f'<line x1="700" y1="352" x2="800" y2="436" stroke="{BLACK}" stroke-width="26"/>')
    s.append(f'<line x1="700" y1="352" x2="800" y2="436" stroke="{GREY}" stroke-width="13"/>')
    s.append(f'<line x1="700" y1="838" x2="800" y2="754" stroke="{BLACK}" stroke-width="26"/>')
    s.append(f'<line x1="700" y1="838" x2="800" y2="754" stroke="{GREY}" stroke-width="13"/>')
    s.append(f'<rect x="952" y="368" width="30" height="454" fill="{GREY}" stroke="{BLACK}" stroke-width="8"/>')
    for by in (492, 700):
        s.append(f'<rect x="952" y="{by}" width="242" height="30" fill="{GREY}" stroke="{BLACK}" stroke-width="8"/>')
    # касторы
    for cy in (505, 718):
        s.append(f'<circle cx="898" cy="{cy}" r="40" fill="none" stroke="{BLACK}" stroke-width="18"/>')
        s.append(f'<circle cx="898" cy="{cy}" r="40" fill="none" stroke="{TIRE}" stroke-width="8"/>')
        s.append(f'<circle cx="898" cy="{cy}" r="12" fill="{GREY}" stroke="{BLACK}" stroke-width="6"/>')
        s.append(f'<rect x="892" y="{cy-52}" width="12" height="26" fill="{GREY}" stroke="{BLACK}" stroke-width="5"/>')
    # диагональные тяги
    s.append(f'<line x1="640" y1="430" x2="900" y2="560" stroke="{BLACK}" stroke-width="24"/>')
    s.append(f'<line x1="640" y1="430" x2="900" y2="560" stroke="{GREY}" stroke-width="11"/>')
    s.append(f'<line x1="640" y1="760" x2="900" y2="640" stroke="{BLACK}" stroke-width="24"/>')
    s.append(f'<line x1="640" y1="760" x2="900" y2="640" stroke="{GREY}" stroke-width="11"/>')

    # ---------- игрок ----------
    k = c["player_k"]
    dx = c["player_dx"]
    dy = c["player_dy"]
    pcx, pcy = 500, 612
    s.append(f'<g transform="translate({dx} {dy}) translate({pcx} {pcy}) scale({k}) translate({-pcx} {-pcy})">')
    s.append(f'<g stroke="{BLACK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">')
    # бёдра
    s.append(f'<path d="M516 542 L700 566 L700 612 L516 630 Z" fill="{GREY}"/>')
    s.append(f'<path d="M516 648 L700 664 L700 710 L516 736 Z" fill="{GREY}"/>')
    s.append(f'<rect x="698" y="572" width="62" height="38" rx="17" fill="#1B1B1B"/>')
    s.append(f'<rect x="698" y="666" width="62" height="38" rx="17" fill="#1B1B1B"/>')
    # руки
    s.append(f'<path d="M398 526 Q520 470 616 408" fill="none" stroke="{BLACK}" stroke-width="44"/>')
    s.append(f'<path d="M398 526 Q520 470 616 408" fill="none" stroke="{accent}" stroke-width="30"/>')
    s.append(f'<path d="M398 714 Q500 770 576 792" fill="none" stroke="{BLACK}" stroke-width="44"/>')
    s.append(f'<path d="M398 714 Q500 770 576 792" fill="none" stroke="{accent}" stroke-width="30"/>')
    s.append(f'<circle cx="634" cy="400" r="23" fill="#C99A6B"/>')
    s.append(f'<circle cx="594" cy="798" r="23" fill="#C99A6B"/>')
    # корпус
    s.append(f'<path d="M392 480 C360 520 356 700 388 748 C420 774 496 776 530 748 '
             f'C546 706 546 528 528 492 C496 466 424 462 392 480 Z" fill="{accent}"/>')
    s.append(f'<path d="M462 486 C496 478 520 484 534 496" fill="none" stroke="#E4E9F1" stroke-width="8"/>')
    # голова
    s.append(f'<circle cx="512" cy="620" r="58" fill="#2C2C2C"/>')
    s.append('</g>')
    s.append(f'<circle cx="494" cy="600" r="19" fill="#FFFFFF" opacity=".10"/>')
    s.append('</g>')

    if n:
        s.append(f'<circle cx="300" cy="770" r="44" fill="#F2F4F7" stroke="#AEB6C0" stroke-width="8"/>')
        s.append(f'<text x="300" y="772" font-family="Segoe UI, Arial" font-size="52" font-weight="700" '
                 f'fill="#1D2127" text-anchor="middle" dominant-baseline="central">{n}</text>')

    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {W}" width="{W}" height="{W}">'
            + "".join(s) + "</svg>")


if __name__ == "__main__":
    import os
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    open(os.path.join(root, "assets", "icon-src.svg"), "w", encoding="utf-8").write(icon())
    print("ok")
