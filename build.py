# -*- coding: utf-8 -*-
"""Assemble les sources en un seul fichier index.html autonome."""
import os, re

BASE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(BASE, "src")

def read(name):
    with open(os.path.join(SRC, name), encoding="utf-8") as f:
        return f.read()

css = read("styles.css")
data = read("data.js")
js = "\n\n".join(read(n) for n in ["i18n.js", "core.js", "views.js", "exercises.js", "games.js", "main.js"])

html = f"""<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>HSK Voyage — Apprendre le chinois HSK 1-5</title>
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='22' fill='%23e63946'/><text x='50' y='56' font-size='36' font-weight='bold' text-anchor='middle' fill='white' font-family='serif'>NKH</text><text x='50' y='76' font-size='13' text-anchor='middle' fill='%23f8e6ae' font-family='serif'>旅</text></svg>">
<link rel="stylesheet" href="https://miaoda.feishu.cn/fonts/css2?family=Noto+Sans+SC:wght@400;500;700;800&family=Noto+Serif+SC:wght@600;900&display=swap">
<style>
{css}
</style>
</head>
<body>
<div id="app"></div>
<script>
{data}
</script>
<script>
{js}
</script>
</body>
</html>
"""
out = os.path.join(BASE, "index.html")
with open(out, "w", encoding="utf-8") as f:
    f.write(html)
print("index.html:", os.path.getsize(out), "octets")
