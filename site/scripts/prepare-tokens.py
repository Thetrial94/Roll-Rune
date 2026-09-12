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

* Чёрный фон снимается, светлый — нет. Ранняя серия нарисована на сплошном
  чёрном квадрате: в круге фишки его не видно, а в списках и на светлой теме
  видно, и рядом с новой прозрачной серией это разнобой. Снимается заливкой от
  кромки (`token_backdrop.py`), а не порогом по яркости: у пантеры и ворона сам
  зверь почти чёрный, и порог по всему кадру съел бы половину зверя.
  Светлый и живописный фон не трогаем — там заливка съела бы бледную кожу и
  волосы, и такому портрету нужна перерисовка, а не вырез.

* Прозрачность сохраняется, если она есть в исходнике. Классовая серия
  сентября нарисована без фона (`transparent background` прямо в промпте), и на
  карте это видно: фишка стоит без чёрного квадрата, а на светлой теме квадрат
  прежних портретов бросается в глаза. Раньше здесь стоял безусловный
  `convert("RGB")`, и прозрачность терялась молча.

* Занятый ключ не затирается. Новая картинка становится основной, прежняя
  переезжает в следующий свободный вариант (`folk-elf-rogue-2`). Подбор
  варианты берёт только по совпадению пола, а в списке выбора они есть всегда,
  — так что лицо, которое кому-то нравилось, никуда не девается.

Запуск:  python3 scripts/prepare-tokens.py <папка с исходниками> [куда класть]
"""

import sys
from pathlib import Path

from PIL import Image

from token_backdrop import drop_black_backdrop
from token_index import write_index

SIZE = 256
QUALITY = 82

# Рамка кадра: (центр по X, центр по Y, сторона) в долях от картинки.
# Заданы только для тех, кто нарисован в полный рост или сильно не по центру.
# Рамка описывает КАРТИНКУ, а не ключ, и список пуст не случайно.
#
# Здесь было семь записей — для тех, кого нарисовали в полный рост: обычное
# кадрирование брало им живот вместо лица. 12 сентября всех семерых перерисовали
# по грудь, и рамка из помощи превратилась во вред: багбир терял пол-лица,
# холмовой великан обрезался по ухо, василиску срезало макушку, а каменному
# великану оставляло одно лицо без плеч. Проверял не на глаз — прогонял
# кадрирование обеими рамками и смотрел.
#
# Если когда-нибудь снова придёт картинка в полный рост, запись сюда вернётся.
FRAMES: dict[str, tuple[float, float, float]] = {}

# Всем остальным — почти весь кадр, чуть выше середины: лица сидят выше центра.
DEFAULT_FRAME = (0.5, 0.46, 0.96)


def has_alpha(image: Image.Image) -> bool:
    return image.mode in ("RGBA", "LA") or "transparency" in image.info


def free_slot(target: Path, key: str) -> str:
    """Первый свободный номер варианта для ключа: `-2`, `-3`, …"""
    n = 2
    while (target / f"{key}-{n}.webp").exists():
        n += 1
    return f"{key}-{n}"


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
    moved: list[tuple[str, str]] = []
    for path in sorted(source.iterdir()):
        if path.suffix.lower() not in {".webp", ".png", ".jpg", ".jpeg"}:
            continue
        # В папке с генерациями обычно лежит ещё общий лист-превью. Он не
        # портрет, и в набор ему не надо: иначе появится ключ-призрак.
        if "preview" in path.stem.lower():
            print(f"пропуск: {path.name}")
            continue
        key = path.stem

        # Занятый ключ уступает место: прежняя картинка уезжает в вариант.
        current = target / f"{key}.webp"
        if current.exists():
            slot = free_slot(target, key)
            current.rename(target / f"{slot}.webp")
            moved.append((key, slot))

        source_image = Image.open(path)
        # Прозрачность сохраняем, если она в исходнике есть: без неё фишка
        # встаёт на карту чёрным квадратом.
        mode = "RGBA" if has_alpha(source_image) else "RGB"
        image = source_image.convert(mode)
        out = crop(image, FRAMES.get(key, DEFAULT_FRAME)).resize((SIZE, SIZE), Image.LANCZOS)
        # Снимаем чёрный фон уже после кадрирования: заливка идёт от кромки
        # готового кадра, а не исходника, иначе после обрезки по краю остаётся
        # чёрная полоса, которой не с чем соединиться.
        out, cut = drop_black_backdrop(out)
        out.save(target / f"{key}.webp", "WEBP", quality=QUALITY, method=6)
        added += 1
        note = f" фон снят {round(cut * 100)}%" if cut else ""
        print(f"{key:24} {source_image.size} → {SIZE}×{SIZE} {mode}{note}")

    keys = write_index(target)
    listing = Path("lib/token-art-list.ts")

    if moved:
        print(f"\nПрежние картинки переехали в варианты: {len(moved)}")
        for key, slot in moved:
            print(f"   {key} → {slot}")
    print(f"\nГотово: обработано {added}, всего в наборе {len(keys)}; список в {listing}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
