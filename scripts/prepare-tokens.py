#!/usr/bin/env python3
"""Готовит портреты фишек для сборки.

Исходники — PNG под программным именем (`folk-elf-rogue.png`). Скрипт ужимает
их до того же размера, в котором лежит весь набор, складывает в
`site/public/tokens` и переписывает два списка, которые читает приложение:
`site/lib/token-art-list.ts` и `site/public/tokens/tokens.json`.

Новая картинка на занятый ключ не затирает старую молча: старая переезжает в
следующий свободный вариант (`folk-elf-rogue-2`), и в наборе остаются обе.
Варианты приложение само не подбирает — их выбирают руками в списке портретов,
— поэтому переезд ничего не ломает, а лицо, которое кому-то нравилось, никуда
не девается.

Запуск:
    python3 scripts/prepare-tokens.py <папка с PNG>
    python3 scripts/prepare-tokens.py --refresh      # только переписать списки
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
TOKENS = ROOT / "site" / "public" / "tokens"
LIST_TS = ROOT / "site" / "lib" / "token-art-list.ts"
MANIFEST = TOKENS / "tokens.json"

# Сторона портрета. Весь набор лежит в этом размере: на фишке он показывается
# кружком в несколько десятков точек, на листе — вдвое крупнее, и 256 хватает
# обоим с запасом.
SIZE = 256
# Качество webp. Ниже семидесяти видно кашу на бороде и мехе, выше восьмидесяти
# файл растёт вдвое без заметной разницы в кружке фишки.
QUALITY = 80


def variant_slot(key: str) -> str:
    """Первый свободный номер варианта для ключа: `-2`, `-3`, …"""
    n = 2
    while (TOKENS / f"{key}-{n}.webp").exists():
        n += 1
    return f"{key}-{n}"


def convert(src: Path, key: str) -> int:
    image = Image.open(src)
    # Прозрачность у портретов осмысленная: фишка на карте стоит без чёрного
    # квадрата, и на светлой теме это видно. Поэтому режим не трогаем.
    image = image.convert("RGBA").resize((SIZE, SIZE), Image.LANCZOS)
    out = TOKENS / f"{key}.webp"
    image.save(out, "WEBP", quality=QUALITY, method=6)
    return out.stat().st_size


def refresh_lists() -> int:
    keys = sorted(p.stem for p in TOKENS.glob("*.webp"))
    MANIFEST.write_text(
        json.dumps(keys, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    body = "\n".join(f'  "{k}",' for k in keys)
    LIST_TS.write_text(
        "/**\n"
        " * Список портретов, лежащих в сборке. Файл создаётся скриптом\n"
        " * scripts/prepare-tokens.py — править руками не нужно.\n"
        " *\n"
        " * Ключ — имя файла без расширения. У существ он совпадает с ключом\n"
        " * записи бестиария, поэтому фишка из боя находит свой портрет сама.\n"
        " * Ключ с номером на конце (`folk-elf-rogue-2`) — второе лицо для того\n"
        " * же сочетания: подбор его не берёт, но в списке портретов оно есть.\n"
        " */\n\n"
        "export const TOKEN_ART_KEYS: string[] = [\n" + body + "\n];\n",
        encoding="utf-8",
    )
    return len(keys)


def main() -> int:
    args = sys.argv[1:]
    if args and args[0] == "--refresh":
        print(f"списки переписаны: {refresh_lists()} портретов")
        return 0
    if not args:
        print(__doc__)
        return 1

    source = Path(args[0])
    files = sorted(source.glob("*.png"))
    if not files:
        print(f"в {source} нет ни одного PNG")
        return 1

    moved, added, total = [], [], 0
    for src in files:
        key = src.stem
        current = TOKENS / f"{key}.webp"
        if current.exists():
            slot = variant_slot(key)
            current.rename(TOKENS / f"{slot}.webp")
            moved.append((key, slot))
        else:
            added.append(key)
        total += convert(src, key)

    count = refresh_lists()
    print(f"обработано: {len(files)}, средний вес {total // len(files) // 1024} КБ")
    print(f"новых ключей: {len(added)}")
    print(f"старых переехало в варианты: {len(moved)}")
    for key, slot in moved:
        print(f"   {key} -> {slot}")
    print(f"всего портретов в наборе: {count}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
