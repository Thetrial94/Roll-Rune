#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Готовит шрифт для PDF.

Встроенные шрифты jsPDF знают только латиницу: кириллица в выгрузке
превращалась в мусор. Поэтому в PDF вкладывается свой шрифт — DejaVu Sans,
урезанный до латиницы, кириллицы и знаков препинания. Полный файл весит
741 КБ, урезанный — тридцать с небольшим, и такой не жалко положить в
офлайновую сборку.

Запуск (из папки site):
    python3 scripts/prepare-pdf-font.py [папка с DejaVu]
"""

import base64
import sys
from pathlib import Path

from fontTools import subset

# Латиница, кириллица, типографские кавычки и тире — всё, что встречается
# в листе персонажа и в комплекте мастера.
UNICODES = ",".join([
    "U+0020-007E", "U+00A0-00FF", "U+0400-045F", "U+0490-0491",
    "U+2010-2015", "U+2018-201F", "U+2020-2022", "U+2026", "U+2030",
    "U+2039-203A", "U+20AC", "U+2116", "U+2212",
])

FACES = [("DejaVuSans", "normal"), ("DejaVuSans-Bold", "bold")]


def main() -> int:
    source = Path(sys.argv[1] if len(sys.argv) > 1 else "/usr/share/fonts/truetype/dejavu")
    out = Path("lib/pdf-font-data.ts")
    tmp = Path("/tmp/pdf-font")
    tmp.mkdir(parents=True, exist_ok=True)

    chunks = []
    for name, style in FACES:
        src = source / f"{name}.ttf"
        if not src.exists():
            print(f"Не нашёлся {src}")
            return 1
        cut = tmp / f"{name}-sub.ttf"
        subset.main([
            str(src), f"--unicodes={UNICODES}", f"--output-file={cut}",
            "--layout-features=*", "--no-hinting", "--desubroutinize",
        ])
        data = base64.b64encode(cut.read_bytes()).decode("ascii")
        const = "REGULAR" if style == "normal" else "BOLD"
        chunks.append((const, name, data, cut.stat().st_size))
        print(f"{name}: {src.stat().st_size // 1024} КБ → {cut.stat().st_size // 1024} КБ")

    body = [
        "/**",
        " * Шрифт для PDF: DejaVu Sans, урезанный до латиницы и кириллицы.",
        " *",
        " * Файл создаётся скриптом scripts/prepare-pdf-font.py — руками не править.",
        " * Зачем он нужен: встроенные шрифты jsPDF кириллицы не знают, и выгрузка",
        " * листа персонажа получалась нечитаемой.",
        " */",
        "",
    ]
    for const, name, data, size in chunks:
        body.append(f"/** {name}.ttf, урезанный: {size // 1024} КБ. */")
        body.append(f'export const {const}_TTF_BASE64 =\n  "{data}";')
        body.append("")
    out.write_text("\n".join(body), encoding="utf-8")
    print(f"\nГотово: {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
