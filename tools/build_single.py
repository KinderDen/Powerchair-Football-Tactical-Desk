# -*- coding: utf-8 -*-
"""Собирает один автономный HTML-файл (CSS и JS внутрь)."""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

html = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
css = open(os.path.join(ROOT, "app.css"), encoding="utf-8").read()
js = open(os.path.join(ROOT, "app.js"), encoding="utf-8").read()
tpl = open(os.path.join(ROOT, "simpletpl.js"), encoding="utf-8").read()

html = html.replace('<link rel="stylesheet" href="app.css">', "<style>\n" + css + "\n</style>")
html = html.replace('<script src="simpletpl.js"></script>', "<script>\n" + tpl + "\n</script>")
html = html.replace('<script src="app.js"></script>', "<script>\n" + js + "\n</script>")

out_dir = os.path.join(ROOT, "dist")
os.makedirs(out_dir, exist_ok=True)
out = os.path.join(out_dir, "taktika.html")
open(out, "w", encoding="utf-8").write(html)
print("ok", len(html))
