# -*- coding: utf-8 -*-
"""Генерирует simpletpl.js — шаблон SVG для приложения."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from icon_simple import icon

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

svg = icon("blue", body_marker=True).replace("#1F49AC", "__C__")
js = "/* Сгенерировано tools/gen_simpletpl.py */\nwindow.SIMPLE_TEMPLATE = `" + svg + "`;\n"
open(os.path.join(ROOT, "simpletpl.js"), "w", encoding="utf-8").write(js)
print("ok", len(js))
