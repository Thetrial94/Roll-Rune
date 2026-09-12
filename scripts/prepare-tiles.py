#!/usr/bin/env python3
"""
Подготовка нарисованных тайлов к вставке в приложение.

Картинки приходят как есть: по мегабайту, тысяча на тысячу, у предметов вместо
прозрачности белый фон. Приложение офлайновое, и всё это едет внутрь сборки,
поэтому здесь картинки уменьшаются, переводятся в WebP и у предметов вырезается
фон. Заодно чуть сводятся края у покровных текстур, чтобы соседние клетки не
показывали шов.

Запуск:  python3 scripts/prepare-tiles.py <папка с исходниками> <куда положить>
"""

import json
import os
import sys

import numpy as np
from PIL import Image

# Сторона клетки на экране — 48 точек. 192 даёт четырёхкратный запас: хватает
# и для приближения, и для выгрузки PNG в двойном разрешении.
TILE_SIZE = 192
PROP_SIZE = 224

# Что не берём: у этих картинок по краям своя трава или под деревом нарисована
# земля — на карте это даёт полосы и заплаты.
SKIP = {"road/1", "road/2", "tree/3"}

# Пересадка: картинка нарисована не тем, чем названа. Потрескавшаяся сухая
# земля из «пола» в подземелье выглядит светящейся плиткой, а вот дорогой
# работает отлично — у дороги как раз не хватало варианта.
RENAME = {"floor/3": ("road", "1")}

# Папки, из которых получаются предметы поверх клеток, а не покрытия.
PROP_FOLDERS = {"tree", "bush", "props"}

# Берём как нарисовано: ни сведения краёв, ни подтяжки палитры.
#
# Оба приёма рассчитаны на покрытие без крупного рисунка — траву, песок, воду.
# У моста и лестницы рисунок крупный и направленный, и сведение краёв (подмешать
# свою же копию, сдвинутую на половину) ломает его: 12 сентября лестница после
# обработки развалилась на четверти со ступенями вразнобой.
#
# Лаве вредит другое — подтяжка палитры. Она сдвигает средний цвет к цвету из
# кода (#c04a1e), и тёмная остывшая корка уходит в ровный оранжевый: от лавы
# остаётся рыжая грязь без трещин.
AS_DRAWN = {"bridge", "stairs", "lava"}


def seam_fix(image: Image.Image, strength: float = 1.0) -> Image.Image:
    """
    Сведение краёв: картинка смешивается со своей же копией, сдвинутой на
    половину. У сдвинутой копии края сходятся по построению — они были
    соседними столбцами внутри исходной, — поэтому и у результата сойдутся.
    В середине остаётся исходный рисунок, ближе к краям проступает сдвинутый.
    """
    a = np.asarray(image.convert("RGB")).astype(np.float32)
    h, w, _ = a.shape
    rolled = np.roll(np.roll(a, h // 2, axis=0), w // 2, axis=1)

    mx = 1 - np.abs(np.linspace(-1, 1, w, dtype=np.float32))
    my = 1 - np.abs(np.linspace(-1, 1, h, dtype=np.float32))
    mask = (my[:, None] * mx[None, :])[:, :, None]
    mask = np.clip(mask * (1 + (1 - strength) * 3), 0, 1)

    out = a * mask + rolled * (1 - mask)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def seam_score(image: Image.Image) -> float:
    """Во сколько раз край «чужероднее» соседних столбцов внутри картинки."""
    a = np.asarray(image.convert("RGB")).astype(int)
    lr = abs(a[:, 0] - a[:, -1]).mean()
    tb = abs(a[0, :] - a[-1, :]).mean()
    inner = max(1.0, (abs(a[:, 1] - a[:, 2]).mean() + abs(a[1, :] - a[2, :]).mean()) / 2)
    return max(lr, tb) / inner


# Цвета местности из lib/map-store.ts: к ним подтягиваются картинки, иначе
# бирюзовая вода и оранжевый песок живут на карте своей жизнью.
PALETTE = {
    "floor": "#d8cbb6",
    "grass": "#8fae6a",
    "sand": "#e3d3a3",
    "snow": "#e8eef2",
    "water": "#6f9fc4",
    "deep": "#3f6f95",
    "swamp": "#6f7a4a",
    "rubble": "#9c8f7d",
    "wall": "#4a4038",
    "road": "#a3907a",
    "ice": "#cfe6f2",
    "lava": "#c04a1e",
}

# Насколько сильно тянем: половина — заметно сводит палитру, но оставляет
# картинке её собственный характер.
MATCH = 0.72

# Насыщенность гасим только там, где генератор ушёл в курорт: бирюзовая вода
# и льдисто-синий лёд рядом с приглушённой травой выглядят чужими.
DESATURATE = {"water": 0.45, "deep": 0.35, "ice": 0.3, "sand": 0.15}


def match_palette(image: Image.Image, target_hex: str) -> Image.Image:
    """
    Сдвиг средних цветов картинки к цвету местности, с сохранением рисунка.
    Двигается только общий уровень по каждому каналу, отклонения от среднего
    остаются как были — поэтому трава не выцветает в заливку.
    """
    target = np.array(
        [int(target_hex[i : i + 2], 16) for i in (1, 3, 5)], dtype=np.float32
    )
    a = np.asarray(image.convert("RGB")).astype(np.float32)
    mean = a.reshape(-1, 3).mean(axis=0)
    shift = (target - mean) * MATCH
    return Image.fromarray(np.clip(a + shift, 0, 255).astype(np.uint8))


def already_cut(image: Image.Image) -> bool:
    """Есть ли у картинки готовая прозрачность, которую незачем вырезать заново."""
    if "A" not in image.getbands():
        return False
    alpha = np.asarray(image.convert("RGBA"))[:, :, 3]
    return bool((alpha < 20).mean() > 0.15)


def keep_alpha(image: Image.Image) -> Image.Image:
    """
    Картинка и так с прозрачным фоном: оставляем её альфу как есть.

    Вырезать заново нельзя, и не только впустую. `cut_background` начинает с
    `convert("RGB")`, а он кладёт прозрачное на чёрное: у картинки, нарисованной
    без фона, светлого фона не находится вовсе, альфа остаётся сплошной — и
    12 сентября сухое дерево легло в набор чёрным квадратом.

    Тень с картинки снимаем: она нарисована запечённой в полупрозрачные точки, а
    свою тень приложение рисует само, одинаковую для всех предметов. Две тени с
    разных сторон под одним деревом — хуже, чем ни одной.
    """
    rgba = np.asarray(image.convert("RGBA")).astype(np.int16)
    alpha = rgba[:, :, 3].astype(np.float32)
    value = rgba[:, :, :3].max(axis=2)
    # Тень — полупрозрачное и тёмное. Крона полупрозрачна только по кромке, и
    # там она светлее: порог по яркости их и разводит.
    shadow = (alpha < 235) & (alpha > 20) & (value < 90)
    alpha[shadow] = 0
    out = image.convert("RGBA")
    out.putalpha(Image.fromarray(alpha.astype(np.uint8)))
    box = out.getbbox()
    return out.crop(box) if box else out


def cut_background(image: Image.Image) -> Image.Image:
    """
    Вырезание светлого фона у предметов.

    Фон заливкой от углов: всё, что связано с краем картинки и достаточно
    светлое, становится прозрачным. Нарисованная тень уходит вместе с фоном —
    и хорошо: свою тень приложение рисует само, одинаковую для всех предметов,
    иначе на карте они светились бы с разных сторон.
    """
    if already_cut(image):
        return keep_alpha(image)

    rgb = np.asarray(image.convert("RGB")).astype(int)
    h, w, _ = rgb.shape
    # Фоном считаем светлое и бесцветное: белое полотно и серая тень под
    # предметом. Тень уходит намеренно — свою приложение рисует само,
    # одинаковую для всех, иначе предметы светились бы с разных сторон.
    bright = rgb.min(axis=2) > 125
    grey = (rgb.max(axis=2) - rgb.min(axis=2)) < 45
    light = bright & grey

    # Обход в ширину от краёв: помечаем светлые области, связанные с границей.
    seen = np.zeros((h, w), dtype=bool)
    stack = []
    for x in range(w):
        for y in (0, h - 1):
            if light[y, x]:
                stack.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if light[y, x]:
                stack.append((y, x))

    while stack:
        y, x = stack.pop()
        if seen[y, x] or not light[y, x]:
            continue
        seen[y, x] = True
        if y > 0: stack.append((y - 1, x))
        if y < h - 1: stack.append((y + 1, x))
        if x > 0: stack.append((y, x - 1))
        if x < w - 1: stack.append((y, x + 1))

    alpha = np.where(seen, 0, 255).astype(np.float32)

    # Остатки фона, не связанные с краем: светло-серое пятно нарисованной тени
    # рядом с предметом. Гасим по признаку «светлое и бесцветное», плавно,
    # чтобы не съесть серые ветки сухого куста — они тёмные.
    value = rgb.min(axis=2)
    saturation = rgb.max(axis=2) - rgb.min(axis=2)
    haze = np.clip((value - 105) / 70, 0, 1) * np.clip((55 - saturation) / 35, 0, 1)
    alpha = (alpha * (1 - haze)).astype(np.uint8)

    # Смягчаем кромку, иначе по контуру остаётся белая обводка.
    mask = Image.fromarray(alpha).filter(
        __import__("PIL.ImageFilter", fromlist=["ImageFilter"]).GaussianBlur(1.2)
    )
    out = image.convert("RGBA")
    out.putalpha(mask)

    # Обрезаем пустые поля, чтобы предмет занимал кадр целиком.
    box = out.getbbox()
    return out.crop(box) if box else out


def main() -> None:
    src, dst = sys.argv[1], sys.argv[2]
    os.makedirs(dst, exist_ok=True)
    manifest: dict[str, list[str]] = {}
    total = 0

    for folder in sorted(os.listdir(src)):
        path = os.path.join(src, folder)
        if not os.path.isdir(path):
            continue
        names = sorted(f for f in os.listdir(path) if f.lower().endswith((".webp", ".png", ".jpg")))
        for name in names:
            key = f"{folder}/{os.path.splitext(name)[0]}"
            if key in SKIP:
                print(f"пропуск {key}")
                continue

            image = Image.open(os.path.join(path, name))
            out_folder, out_name = RENAME.get(key, (folder, os.path.splitext(name)[0]))
            prop = out_folder in PROP_FOLDERS

            if prop:
                out = cut_background(image)
                side = max(out.size)
                square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
                square.paste(out, ((side - out.size[0]) // 2, (side - out.size[1]) // 2))
                out = square.resize((PROP_SIZE, PROP_SIZE), Image.LANCZOS)
            else:
                as_drawn = out_folder in AS_DRAWN
                out = image.convert("RGB")
                if not as_drawn:
                    score = seam_score(image)
                    if score > 2.5:
                        out = seam_fix(out)
                        print(f"{key}: край сведён (было в {score:.1f} раза заметнее)")
                fade = DESATURATE.get(out_folder)
                if fade:
                    out = Image.blend(out, out.convert("L").convert("RGB"), fade)
                target = None if as_drawn else PALETTE.get(out_folder)
                if target:
                    out = match_palette(out, target)
                if as_drawn:
                    print(f"{key}: взято как нарисовано")
                out = out.resize((TILE_SIZE, TILE_SIZE), Image.LANCZOS)

            target_dir = os.path.join(dst, out_folder)
            os.makedirs(target_dir, exist_ok=True)
            target = os.path.join(target_dir, out_name + ".webp")
            out.save(target, "WEBP", quality=82, method=6)
            manifest.setdefault(out_folder, []).append(os.path.basename(target))
            total += os.path.getsize(target)

    # Опись — по тому, что лежит в папке, а не по обработанному за прогон.
    # Иначе довоз четырёх картинок стирал бы из описи все прежние: приложение
    # читает её как полный список, и карта осталась бы с четырьмя видами клеток.
    listing: dict[str, list[str]] = {}
    for folder in sorted(os.listdir(dst)):
        path = os.path.join(dst, folder)
        if not os.path.isdir(path):
            continue
        files = sorted(f for f in os.listdir(path) if f.lower().endswith(".webp"))
        if files:
            listing[folder] = files

    with open(os.path.join(dst, "tiles.json"), "w", encoding="utf-8") as f:
        json.dump(listing, f, ensure_ascii=False, indent=2, sort_keys=True)

    added = sum(len(v) for v in manifest.values())
    have = sum(len(v) for v in listing.values())
    print(f"готово: обработано {added} ({total / 1024:.0f} КБ), всего в наборе {have}")


if __name__ == "__main__":
    main()
