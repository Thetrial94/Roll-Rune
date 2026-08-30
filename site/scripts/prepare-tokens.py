#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Готовит портреты фишек: из сгенерированных картинок 1024×1024 делает набор,
который приложение кладёт в круг на карте.

Что делается и почему:

* Кадрирование. Фишка на карте — круг в 48 точек при обычном масштабе, в нём
  читается только голова. Часть картинок нарисована в полный рост (василиск,
  великаны, гарпия, банда гоблинов), и центр кадра у них приходится на живот.
  Для таких заданы свои рамки — по ним берётся голова и плечи. Остальные уже
  сняты по грудь, и кадр остаётся целым, только слегка подрезаются поля: круг
  всё равно съедает углы.

* Размер. 256 точек: на карте фишка рисуется от 48 до 120 точек, запас нужен
  для приближения и для выгрузки в PNG с двойным разрешением. Больше держать
  незачем — набор поедет в телефонную сборку целиком.

* Фон не вырезается. Он у картинок разный — где-то белый, где-то тёмный, где-то
  живописный, — и автоматическая вырезка съедала бы куски рисунка. Круг с
  цветным кольцом приложение рисует само, и фон внутри него выглядит как поле
  монеты.

Запуск:  python3 scripts/prepare-tokens.py <папка с исходниками> [куда класть]
"""

import json
import sys
from pathlib import Path

from PIL import Image

SIZE = 256
QUALITY = 82

# Рамка кадра: (центр по X, центр по Y, сторона) в долях от картинки.
# Заданы только для тех, кто нарисован в полный рост или сильно не по центру.
FRAMES = {
    "basilisk": (0.34, 0.26, 0.48),
    "boggard-dreadknot": (0.45, 0.23, 0.52),
    "bugbear-prowler": (0.70, 0.44, 0.52),
    "goblin-get-gang": (0.52, 0.42, 0.80),
    "harpy": (0.45, 0.26, 0.56),
    "hill-giant": (0.66, 0.20, 0.46),
    "stone-giant": (0.52, 0.22, 0.50),
}

# Всем остальным — почти весь кадр, чуть выше середины: лица сидят выше центра.
DEFAULT_FRAME = (0.5, 0.46, 0.96)


def crop(image: Image.Image, frame) -> Image.Image:
    cx, cy, side = frame
    w, h = image.size
    box = side * min(w, h)
    left = cx * w - box / 2
    top = cy * h - box / 2
    # Держим рамку внутри картинки: край кадра важнее точного центра.
    left = max(0, min(left, w - box))
    top = max(0, min(top, h - box))
    return image.crop((round(left), round(top), round(left + box), round(top + box)))


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 1

    source = Path(sys.argv[1])
    target = Path(sys.argv[2] if len(sys.argv) > 2 else "public/tokens")
    target.mkdir(parents=True, exist_ok=True)

    added = 0
    for path in sorted(source.iterdir()):
        if path.suffix.lower() not in {".webp", ".png", ".jpg", ".jpeg"}:
            continue
        key = path.stem
        image = Image.open(path).convert("RGB")
        out = crop(image, FRAMES.get(key, DEFAULT_FRAME)).resize((SIZE, SIZE), Image.LANCZOS)
        out.save(target / f"{key}.webp", "WEBP", quality=QUALITY, method=6)
        added += 1
        print(f"{key:24} {image.size} → {SIZE}×{SIZE}")

    # Список собираем по готовой папке, а не по этому запуску: портреты
    # приходят частями, и после второй партии список не должен забывать первую.
    keys = sorted(p.stem for p in target.glob("*.webp"))

    (target / "tokens.json").write_text(
        json.dumps(keys, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    # Список ключей нужен и коду: по нему решают, рисовать портрет или букву.
    listing = Path("lib/token-art-list.ts")
    listing.write_text(
        "/**\n"
        " * Список портретов, лежащих в сборке. Файл создаётся скриптом\n"
        " * scripts/prepare-tokens.py — править руками не нужно.\n"
        " *\n"
        " * Ключ — имя файла без расширения. У существ он совпадает с ключом\n"
        " * записи бестиария, поэтому фишка из боя находит свой портрет сама.\n"
        " */\n\n"
        "export const TOKEN_ART_KEYS: string[] = [\n"
        + "".join(f'  "{k}",\n' for k in keys)
        + "];\n",
        encoding="utf-8",
    )

    print(f"\nГотово: обработано {added}, всего в наборе {len(keys)}; список в {listing}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
