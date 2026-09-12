# -*- coding: utf-8 -*-
"""
Снятие чёрного фона с портретов.

Ранняя серия портретов нарисована на сплошном чёрном квадрате. В круге фишки
это было незаметно, но на светлой теме и в списках квадрат видно, а новая серия
рисуется уже без фона — набор выглядит разнобоем.

Фон снимается заливкой от кромки, а не по порогу яркости по всей картинке.
Разница существенная: у пантеры и ворона сам зверь тоже почти чёрный, и порог
по всему кадру съел бы половину зверя. Заливка идёт только по тому чёрному,
которое соединено с краем.

Порог подобран по замеру: фон у этих картинок ровно (0,0,0), а у самой тёмной
шерсти яркость от 9 и выше — на гистограмме между ними обрыв. Берём 10.
"""

from collections import deque

from PIL import Image, ImageFilter

#: Ярче этого пиксель фоном не считается.
BLACK = 10
#: Какую долю кромки должен занимать чёрный, чтобы считать фон чёрным.
EDGE_SHARE = 0.8
#: Меньше этой доли кадра — не фон, а тень у края.
MIN_AREA = 0.08
#: Больше этой доли — картинка почти вся чёрная, и снимать нечего: что-то не так.
MAX_AREA = 0.85


def _is_black(px, i: int) -> bool:
    """
    Фон — чёрное И непрозрачное.

    Прозрачность проверяется не для красоты: у прозрачного PNG невидимые точки
    часто лежат чёрными (0,0,0,0). Без проверки заливка считала бы их фоном,
    «снимала» уже снятое и лишний раз размывала кромку рисунка.
    """
    return (
        px[i] <= BLACK
        and px[i + 1] <= BLACK
        and px[i + 2] <= BLACK
        and px[i + 3] > 200
    )


def looks_black_backed(image: Image.Image) -> bool:
    """Похоже ли, что картинка нарисована на сплошном чёрном квадрате."""
    rgb = image.convert("RGB")
    w, h = rgb.size
    px = rgb.load()
    edge = []
    for x in range(0, w, 2):
        edge.append(px[x, 0])
        edge.append(px[x, h - 1])
    for y in range(0, h, 2):
        edge.append(px[0, y])
        edge.append(px[w - 1, y])
    black = sum(1 for p in edge if max(p) <= BLACK)
    return black / len(edge) >= EDGE_SHARE


def drop_black_backdrop(image: Image.Image) -> tuple[Image.Image, float]:
    """
    Возвращает картинку с прозрачным фоном и долю снятой площади.

    Если снимать нечего (сняло бы меньше MIN_AREA кадра или, наоборот, больше
    MAX_AREA — то есть почти всю картинку), она возвращается как была: лучше
    оставить фон, чем прогрызть дыру в рисунке.
    """
    rgba = image.convert("RGBA")
    w, h = rgba.size
    data = bytearray(rgba.tobytes())
    stride = 4

    seen = bytearray(w * h)
    queue = deque()

    def push(x: int, y: int):
        n = y * w + x
        if seen[n]:
            return
        if not _is_black(data, n * stride):
            return
        seen[n] = 1
        queue.append(n)

    for x in range(w):
        push(x, 0)
        push(x, h - 1)
    for y in range(h):
        push(0, y)
        push(w - 1, y)

    filled = 0
    while queue:
        n = queue.popleft()
        filled += 1
        x, y = n % w, n // w
        if x > 0:
            push(x - 1, y)
        if x < w - 1:
            push(x + 1, y)
        if y > 0:
            push(x, y - 1)
        if y < h - 1:
            push(x, y + 1)

    share = filled / (w * h)
    if share < MIN_AREA or share > MAX_AREA:
        return image, 0.0

    for n in range(w * h):
        if seen[n]:
            data[n * stride + 3] = 0

    out = Image.frombytes("RGBA", (w, h), bytes(data))
    # Кромка заливки ступенчатая: смягчаем только альфу, цвет не трогаем.
    r, g, b, a = out.split()
    a = a.filter(ImageFilter.GaussianBlur(0.6))
    return Image.merge("RGBA", (r, g, b, a)), share
