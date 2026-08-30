#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Список готовых портретов.

Портреты приезжают партиями: сегодня народы, завтра существа. Список поэтому
собирается по содержимому папки, а не по последней партии, — иначе вторая
партия забыла бы первую. Пишется в двух видах: json рядом с картинками и
модуль для кода, по которому приложение решает, рисовать лицо или букву.
"""

import json
from pathlib import Path


def write_index(target: Path, listing: Path = Path("lib/token-art-list.ts")) -> list[str]:
    keys = sorted(p.stem for p in target.glob("*.webp"))

    (target / "tokens.json").write_text(
        json.dumps(keys, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    listing.write_text(
        "/**\n"
        " * Список портретов, лежащих в сборке. Файл создаётся скриптами\n"
        " * scripts/prepare-tokens.py и scripts/prepare-token-cards.py —\n"
        " * править руками не нужно.\n"
        " *\n"
        " * Ключ — имя файла без расширения. У существ он совпадает с ключом\n"
        " * записи бестиария, поэтому фишка из боя находит свой портрет сама.\n"
        " */\n\n"
        "export const TOKEN_ART_KEYS: string[] = [\n"
        + "".join(f'  "{k}",\n' for k in keys)
        + "];\n",
        encoding="utf-8",
    )
    return keys
