#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Готовит портреты из листа карточек.

Карточки нарисованы иначе, чем остальные портреты: это овал в золотой рамке,
под ним подпись с номером и названием. Подпись в фишку не нужна, рамка тоже:
приложение рисует свой круг с цветным кольцом. Поэтому из карточки берётся
квадрат внутри овала — лицо и плечи, — а рамка и подпись остаются за кадром.

Имена файлов в листе служебные («73-orc»), в наборе они не годятся: ключ
портрета должен читаться кодом. Ниже соответствие номера и ключа. Часть лиц
уходит в народы (`folk-orc` — орк без ремесла, запасной вариант для любого
орка), часть — в роли (`npc-`), остальные — в противников (`foe-`), которых
нет в бестиарии, но которых мастер ставит на карту руками.

Запуск:  python3 scripts/prepare-token-cards.py <папка с карточками> [куда класть]
"""

import sys
from pathlib import Path

from PIL import Image

from token_index import write_index

SIZE = 256
QUALITY = 82

# Доля ширины карточки: сторона квадрата и отступ сверху. Овал занимает всю
# ширину карточки и начинается почти от края, поэтому квадрат берётся уже —
# так золотое кольцо остаётся снаружи, а лицо стоит в кадре ровно.
SIDE = 0.80
TOP = 0.075

KEYS = {
    "37-shadow": "foe-shadow",
    "38-corsair": "npc-pirate",
    "39-frost-queen": "npc-frost-queen",
    "40-open-hand": "npc-monk",
    "41-half-orc": "folk-half-orc",
    "42-goblin": "folk-goblin",
    "43-mercenary": "npc-mercenary",
    "44-dwarf": "folk-dwarf",
    "45-eladrin": "folk-elf",
    "46-human": "folk-human",
    "47-halfling": "folk-halfling",
    "48-gnome": "folk-gnome",
    "49-tiefling": "folk-tiefling",
    "50-aasimar": "folk-aasimar",
    "51-lizardfolk": "folk-lizardfolk",
    "52-dragonborn": "foe-dragonkin",
    "53-drow": "foe-dark-elf",
    "54-satyr": "foe-satyr",
    "55-dryad": "foe-dryad",
    "56-goliath": "foe-goliath",
    "57-medusa": "foe-medusa",
    "58-minotaur": "foe-minotaur",
    "59-cyclops": "foe-cyclops",
    "60-centaur": "foe-centaur",
    # 61 — гарпия: в наборе уже есть портрет из бестиария, второй не нужен.
    "62-naga": "foe-naga",
    "63-merfolk": "foe-merfolk",
    "64-sea-elf": "foe-sea-elf",
    "65-merman": "foe-sea-king",
    "66-illithid": "foe-mind-eater",
    "67-kobold": "folk-kobold",
    "68-bugbear": "foe-bugbear",
    "69-hobgoblin": "folk-hobgoblin",
    "70-yuan-ti": "foe-serpentfolk",
    "71-gnoll": "foe-kholo",
    "72-sahuagin": "foe-sea-devil",
    "73-orc": "folk-orc",
    "74-vampire": "foe-vampire",
    "75-werewolf": "foe-werewolf",
    "76-mummy": "foe-mummy",
    "77-wraith": "foe-wraith",
    "78-banshee": "foe-banshee",
    "79-revenant": "foe-revenant",
    "80-lich": "foe-lich",
    "81-ghost": "foe-ghost",
    "82-specter": "foe-specter",
    "83-dread-knight": "foe-dread-knight",
    "84-death-knight": "foe-bone-knight",
    "85-demogorgon": "foe-demon-lord",
    "86-shadow-demon": "foe-shadow-demon",
}


def face(card: Image.Image) -> Image.Image:
    width, height = card.size
    side = round(SIDE * width)
    left = (width - side) // 2
    top = round(TOP * width)
    top = min(top, height - side)
    return card.crop((left, top, left + side, top + side))


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 1

    source = Path(sys.argv[1])
    target = Path(sys.argv[2] if len(sys.argv) > 2 else "public/tokens")
    target.mkdir(parents=True, exist_ok=True)

    added = 0
    skipped = []
    for path in sorted(source.iterdir()):
        if path.suffix.lower() not in {".webp", ".png", ".jpg", ".jpeg"}:
            continue
        key = KEYS.get(path.stem)
        if not key:
            skipped.append(path.stem)
            continue
        card = Image.open(path).convert("RGB")
        out = face(card).resize((SIZE, SIZE), Image.LANCZOS)
        out.save(target / f"{key}.webp", "WEBP", quality=QUALITY, method=6)
        added += 1
        print(f"{path.stem:20} → {key}")

    keys = write_index(target)
    if skipped:
        print("\nПропущены (нет ключа): " + ", ".join(skipped))
    print(f"\nГотово: обработано {added}, всего в наборе {len(keys)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
