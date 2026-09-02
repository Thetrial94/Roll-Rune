#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Лицо народа без ремесла: `folk-elf`, `folk-orc` и остальные тринадцать.

Такие ключи нужны в двух местах: карточка расы в справочнике мира и запасной
вариант подбора, когда ремесло персонажа набору незнакомо. Сперва они пришли с
общего листа карточек, где каждая картинка была всего 154 точки в ширину, —
на фишке в 48 точек это незаметно, а в справочнике картинка большая, и мыло
бросается в глаза.

Отдельно генерировать их незачем: у каждого народа уже есть семнадцать лиц в
полном размере. Здесь выбрано по одному на народ и скопировано под ключ без
ремесла. Выбирались спокойные лица, смотрящие на зрителя: в справочнике
картинка широкая, и крик, который в кружке фишки читался как боевой задор, на
карточке расы выглядит гримасой.

Запуск:  python3 scripts/race-faces.py [папка с портретами]
"""

import shutil
import sys
from pathlib import Path

from token_index import write_index

# Народ → ремесло, чьё лицо берём за общее.
SOURCE = {
    "aasimar": "wizard",
    "catfolk": "ranger",
    "dwarf": "wizard",
    "elf": "ranger",
    "gnome": "wizard",
    "goblin": "cleric",
    "half-orc": "cleric",
    "halfling": "wizard",
    "hobgoblin": "ranger",
    "human": "wizard",
    "kobold": "wizard",
    "leshy": "druid",
    "lizardfolk": "druid",
    "orc": "wizard",
    "tiefling": "ranger",
}


def main() -> int:
    target = Path(sys.argv[1] if len(sys.argv) > 1 else "public/tokens")

    missing = []
    for race, craft in sorted(SOURCE.items()):
        source = target / f"folk-{race}-{craft}.webp"
        if not source.exists():
            missing.append(source.name)
            continue
        shutil.copyfile(source, target / f"folk-{race}.webp")
        print(f"folk-{race:12} ← folk-{race}-{craft}")

    keys = write_index(target)
    if missing:
        print("\nНе нашлось: " + ", ".join(missing))
        return 1
    print(f"\nГотово: народов {len(SOURCE)}, всего в наборе {len(keys)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
