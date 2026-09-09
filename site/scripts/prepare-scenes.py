#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Готовит виды мест для справочника.

Чем отличается от портретов фишек:

* Рамка. Карточка места — прямоугольник 3:2, а не круг. Картинка обрезается до
  этого отношения по центру: генераторы охотно отдают 3:2, но иногда приходит
  16:9 или квадрат, и подгонять руками каждую не хочется.

* Размер. 1200×800: карточка в сетке около 400 точек шириной, страница записи —
  до 900, и запас нужен на экраны с двойной плотностью. Больше держать незачем,
  набор поедет в телефонную сборку целиком.

* Имя файла — адрес записи справочника: `port-city.webp`, `old-keep.webp`.
  Сопоставлять ключи руками не нужно, приложение найдёт вид само.

Запуск:  python3 scripts/prepare-scenes.py <папка с исходниками> [куда класть]
"""

import json
import sys
from pathlib import Path

from PIL import Image

WIDTH = 1200
HEIGHT = 800
QUALITY = 84

# Адреса мест в справочнике. Файл с чужим именем в набор не берётся: иначе
# появится ключ, до которого ни одна карточка не дойдёт.
KNOWN = {
    "port-city",
    "frontier-town",
    "old-keep",
    "deep-dungeon",
    "forgotten-tomb",
    "wizards-tower",
    "temple-in-wilds",
    "swamp-hamlet",
    "mountain-pass",
    "ruined-city",
    "underground-lake",
    "crossroads-inn",
}


def crop_to_ratio(image: Image.Image) -> Image.Image:
    """Обрезает по центру до 3:2, ничего не растягивая."""
    w, h = image.size
    want = WIDTH / HEIGHT
    if w / h > want:
        box_w = round(h * want)
        left = (w - box_w) // 2
        return image.crop((left, 0, left + box_w, h))
    box_h = round(w / want)
    # Небо в пейзаже обычно лишнее, земля — нет: режем сверху охотнее.
    top = round((h - box_h) * 0.35)
    return image.crop((0, top, w, top + box_h))


def write_index(target: Path, listing: Path = Path("lib/scene-art-list.ts")) -> list[str]:
    keys = sorted(p.stem for p in target.glob("*.webp"))
    (target / "scenes.json").write_text(
        json.dumps(keys, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    listing.write_text(
        "/**\n"
        " * Список видов мест, лежащих в сборке. Файл создаётся скриптом\n"
        " * scripts/prepare-scenes.py — править руками не нужно.\n"
        " *\n"
        " * Ключ — имя файла без расширения; он совпадает с адресом записи\n"
        " * справочника («port-city», «old-keep»), поэтому карточка находит\n"
        " * свой вид сама.\n"
        " *\n"
        " * Пока список пуст, места показывают прежнюю цветную заглушку: пустая\n"
        " * карточка честнее чужой картинки.\n"
        " */\n\n"
        "export const SCENE_ART_KEYS: string[] = [\n"
        + "".join(f'  "{k}",\n' for k in keys)
        + "];\n",
        encoding="utf-8",
    )
    return keys


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 1

    source = Path(sys.argv[1])
    target = Path(sys.argv[2] if len(sys.argv) > 2 else "public/scenes")
    target.mkdir(parents=True, exist_ok=True)

    added = 0
    for path in sorted(source.iterdir()):
        if path.suffix.lower() not in {".webp", ".png", ".jpg", ".jpeg"}:
            continue
        key = path.stem
        if key not in KNOWN:
            print(f"пропуск: {path.name} — такого места в справочнике нет")
            continue
        image = Image.open(path).convert("RGB")
        out = crop_to_ratio(image).resize((WIDTH, HEIGHT), Image.LANCZOS)
        out.save(target / f"{key}.webp", "WEBP", quality=QUALITY, method=6)
        added += 1
        print(f"{key:20} {image.size} → {WIDTH}×{HEIGHT}")

    keys = write_index(target)
    missing = sorted(KNOWN - set(keys))
    print(f"\nГотово: обработано {added}, всего в наборе {len(keys)}")
    if missing:
        print("Ещё нет: " + ", ".join(missing))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
