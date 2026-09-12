# Промпты для генерации тайлов карты

Каждый промпт готов к вставке целиком — соединять ничего не нужно.

## Главное правило

**В положительном промпте нет ни одного «не» и ни одного слова о том, чего мы
не хотим.** Генератор не понимает отрицаний: от «без рамки» он рисует рамку,
от «не остров» — остров. Всё нежелательное идёт только в отдельное поле
отрицательного промпта, если сервис его спрашивает:

```
border, frame, vignette, rocks around the edge, stone rim, grid, text, watermark, signature, perspective, horizon, isometric, characters, creatures, photo, 3d render
```

Если поля для отрицаний нет — просто не вставляйте его никуда.

## Что важно

Тайлы земли кладутся встык, поэтому нужна бесшовность: если в сервисе есть
переключатель «seamless» или «tiling», включите его — это надёжнее любых слов.
Свет везде сверху слева. Размер 256×256 или больше, лишнее уберу сам.

**Проверить тайл можно за десять секунд.** Посмотрите на верхний и нижний край:
продолжает ли один другой? Если сверху вода, а снизу галька — это берег, то
есть сцена, и в каждой клетке карты появится полоса пляжа. То же с левым и
правым краем. Годный тайл выглядит однообразно: он и должен быть однообразным,
разнообразие даёт карта, а не отдельная клетка.

**Стиль держим рисованный.** Если генератор выдал фотографию, перестройте
промпт так, чтобы он начинался с материала, а не с предмета:
`hand-painted illustration of a seamless top-down <что-то> texture for a fantasy
tabletop game map, uniform ... covering the entire square, painterly brushwork,
flat even lighting, tileable`. Слова вроде `stream`, `lake`, `shore`, `bottom`,
`pebbles` из промпта лучше убрать совсем: по ним генератор вспоминает
фотографии берега и рисует сцену. Промпты на воду, глубокую воду, болото и лёд
ниже уже переписаны именно так — они годятся как образец для остальных.

Если в сервисе есть выбор стиля (фото / иллюстрация / арт), поставьте
иллюстрацию: это надёжнее слов в промпте.

**Про масштаб и про то, что плиткой не делается.** Клетка на карте — полтора
метра, крона взрослого дерева — три-восемь. То есть дерево размером с клетку,
и повторяющаяся плитка из деревьев обречена сложиться в сад с ровными рядами:
как ни проси, узор будет узором. Поэтому лес, кусты и отдельные деревья мы
делаем не плиткой, а отдельными кронами с прозрачным фоном — приложение
раскидывает их само, со случайным местом, поворотом и размером. Смотрите
раздел про деревья ниже.

Это же правило работает и в обратную сторону: всё, что мельче ладони — трава,
песок, гравий, кладка, — плиткой делается прекрасно, потому что глаз не
запоминает отдельную травинку и не замечает повтора.

**Плитка или предмет — как решать.** Материал, которым можно залить любую
площадь, — плитка: трава, пол, песок, снег, лёд, вода, болото, обломки, дорога,
стена. Стена именно плитка, а не предмет: соседние клетки должны срастаться
в сплошную кладку, а предметом пришлось бы рисовать отдельно углы, тройники
и торцы — шестнадцать картинок вместо одной.

Штука, у которой есть размер и сторона, — предмет: дверь, окно, яма, дерево,
куст, бочка. Их приложение ставит и поворачивает само.

Мост и лестница остались плиткой, хотя направление у них тоже есть: их кладут
дорожкой в несколько клеток, и настил должен продолжаться. Поворот сделает
приложение — рисуйте их поперёк, слева направо.

**Растения по краям и ядовитая зелень.** Слова вроде `reed stems`, `duckweed`,
`hummocks` генератор понимает как «высокие растения» и расставляет их по краям
кадра — получается та же рамка, только зелёная. Лечится положением: `lying flat
on the surface`, то есть лежащие плашмя, а не торчащие. А кислотный цвет
сбивается словами `desaturated muted colours`: без них любая «фэнтезийная
игровая графика» уходит в ядовитую зелень.

**Ещё раз про то, что не рисуется плиткой.** Перекрёсток, поворот, обочина —
это не материал, а форма. Форму складывает приложение из покрашенных клеток,
поэтому в тайле дороги не должно быть ни рукавов, ни травы по краям. То же
и с мостом, и с лестницей: рисуйте настил и ступени, а не мост целиком.

**Если сервис зеркалит.** Некоторые режимы «tileable» делают бесшовность
отражением: картинка складывается бабочкой, и на ней видны оси симметрии. Такой
вариант не берите — на карте симметрия бросается в глаза сильнее любого шва.
Отличить просто: если левая половина зеркальна правой, это оно.

**Откуда у воды берётся берег.** Из слов `shallow`, `clear`, `bottom`,
`caustics`: раз дно видно, генератор его рисует, а дно у воды бывает песчаное,
и вслед за песком приходит пляж. Лечится не запретами, а заменой предмета:
просим не «прозрачную мелкую воду», а `opaque water surface` — поверхность,
сквозь которую ничего не видно. Дна нет, песка нет, берегу взяться неоткуда.
Мелкую воду от глубокой на карте различает цвет и рисунок волн, а не видимое
дно, так что мы ничего не теряем.

Рисунок должен доходить до края и выглядеть так, будто продолжается за ним.
Если генератор всё же обвёл картинку камнями — присылайте как есть, не
выбрасывайте: я умею вырезать середину и сшить края так, чтобы тайл повторялся
без швов. Но лучше перегенерировать: сшитый тайл заметнее повторяется.

---

## Тайлы местности

### `grass` — трава

Файл `grass/1.png`:

```
lush meadow grass seen from directly above, varied green blades and tufts, tiny white and yellow wildflowers, patches of drier yellow-green, thin bare soil showing through here and there, dominant colour a soft mid green like #8fae6a, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```

Файл `grass/2.png`:

```
dense meadow grass seen from directly above, clumps of tall grass, scattered clover leaves, small stones half buried in the turf, dominant colour a soft mid green like #8fae6a, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```

Файл `grass/3.png`:

```
short trampled grass seen from directly above, worn thin in patches with dry earth showing, sparse blades, a few dandelion leaves, dominant colour a soft mid green like #8fae6a, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```

### `floor` — каменный пол

Файл `floor/1.png`:

```
worn dungeon flagstone floor seen from directly above, irregular rectangular slabs with mortar seams, chipped corners, faint hairline cracks, fine dust settled in the seams, pale warm grey-beige stone like #d8cbb6, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```

Файл `floor/2.png`:

```
old flagstone floor seen from directly above, large square slabs in a regular pattern, some slabs darker than others, worn smooth by footsteps, pale warm grey-beige stone like #d8cbb6, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```

Файл `floor/3.png`:

```
cracked stone floor seen from directly above, broken slabs with a spreading crack, gravel and grit in the gaps, pale warm grey-beige stone like #d8cbb6, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```

### `sand` — песок

Файл `sand/1.png`:

```
fine desert sand seen from directly above, gentle wind ripples, a scatter of small pebbles, subtle darker and lighter drifts, warm pale sand colour like #e3d3a3, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```

Файл `sand/2.png`:

```
coarse beach sand seen from directly above, damp darker patches, shell fragments and small stones, faint ripple lines, warm pale sand colour like #e3d3a3, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```

### `snow` — снег

Файл `snow/1.png`:

```
fresh snow seen from directly above, soft drifts and wind-carved ridges, faint cool blue shadows in the hollows, sparkling crust, a few tiny twigs poking through, almost white like #e8eef2, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```

Файл `snow/2.png`:

```
trodden snow seen from directly above, uneven compacted surface, shallow footprint depressions, grey-brown grit mixed in, faint blue shadows, almost white like #e8eef2, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```

### `ice` — лёд

Файл `ice/1.png`:

```
hand-painted illustration of a seamless top-down ice texture for a fantasy tabletop game map, uniform pale blue ice covering the entire square, a network of fine white cracks and trapped air bubbles spread evenly over the whole square, painterly brushwork, flat even lighting, tileable, square 256x256
```

Файл `ice/2.png`:

```
hand-painted illustration of a seamless top-down ice texture for a fantasy tabletop game map, uniform pale blue-white ice covering the entire square, overlapping plates with white fracture lines and frost feathers spread evenly over the whole square, painterly brushwork, flat even lighting, tileable, square 256x256
```

### `water` — мелкая вода

Файл `water/1.png`:

```
hand-painted illustration of a seamless top-down water surface texture for a fantasy tabletop game map, opaque teal water surface filling the entire square, small wind ripples and gentle waves spread evenly over the whole square, soft highlights on the crests, painterly brushwork, flat even lighting, tileable, square 256x256
```

Файл `water/2.png`:

```
hand-painted illustration of a seamless top-down water surface texture for a fantasy tabletop game map, opaque blue-green water surface filling the entire square, fine wave lines and pale foam flecks spread evenly over the whole square, painterly brushwork, flat even lighting, tileable, square 256x256
```

### `deep` — глубокая вода

Файл `deep/1.png`:

```
hand-painted illustration of a seamless top-down deep water surface texture for a fantasy tabletop game map, opaque dark blue water surface filling the entire square, slow broad ripples spread evenly over the whole square, painterly brushwork, flat even lighting, tileable, square 256x256
```

Файл `deep/2.png`:

```
hand-painted illustration of a seamless top-down deep water surface texture for a fantasy tabletop game map, opaque near-black blue water surface filling the entire square, subtle swirling currents spread evenly over the whole square, painterly brushwork, flat even lighting, tileable, square 256x256
```

### `swamp` — болото

Файл `swamp/1.png`:

```
hand-painted illustration of a seamless top-down mud texture, dull olive-brown wet mud filling the entire square, a thin film of dull green algae, scattered dead leaves and short broken reeds lying flat on the surface, a few small dark puddles, all of it spread evenly over the whole square, desaturated muted colours, painterly brushwork, flat even lighting, tileable, square 256x256
```

Файл `swamp/2.png`:

```
hand-painted illustration of a seamless top-down mud texture, dull grey-brown wet mud filling the entire square, low flat moss patches, sunken branches lying flat and shallow puddles spread evenly over the whole square, desaturated muted colours, painterly brushwork, flat even lighting, tileable, square 256x256
```




### `rubble` — обломки

Файл `rubble/1.png`:

```
broken stone rubble seen from directly above, angular fragments of grey stone in many sizes, gravel and dust between them, each fragment casting a small shadow, warm grey like #9c8f7d, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```

Файл `rubble/2.png`:

```
collapsed masonry seen from directly above, shattered blocks and brick pieces, powdery dust, splinters of wood, warm grey like #9c8f7d, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```

### `wall` — стена

Клетку стены мы смотрим сверху, поэтому нужен **верх кладки**: несколько
огромных блоков во всю ширину квадрата. Мелкие камни в много рядов читаются
как мостовая, а не как стена — их лучше сохранить в `road` третьим вариантом.
Высоту стене придаёт не сама плитка, а приложение: оно светлит открытый верхний
край, темнит нижний и кладёт тень на соседний пол. Поэтому от картинки нужен
только камень, всё остальное дорисуется.

Файл `wall/1.png`:

```
the flat top of a massive stone wall seen from directly above, three or four courses of huge rectangular blocks across the whole square, each block as wide as a hand span, deep dark joints between them, worn rounded edges, dark grey-brown stone like #4a4038 filling the whole image, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```

Файл `wall/2.png`:

```
the flat top of a massive castle wall seen from directly above, three or four courses of huge irregular stone blocks across the whole square, moss and grit in the deep joints, dark grey-brown stone like #4a4038 filling the whole image, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```




### `road` — дорога

Дорогу рисуем **как материал, а не как дорогу**: утоптанная земля, покрывающая
квадрат целиком, без направления и без обочин. Форму — прямую, поворот,
перекрёсток, обочину с травой — приложение складывает само из того, какие
клетки вы покрасили. Стоит нарисовать в тайле рукава или траву по краям, и
каждая клетка получит свой перекрёсток с газоном.

Файл `road/1.png`:

```
packed bare earth seen from directly above, trodden dry soil with fine gravel and scattered small stones pressed into it, faint scuff marks, warm brown-grey like #a3907a, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```

Файл `road/2.png`:

```
dry dusty ground seen from directly above, compacted pale earth with patches of loose sand and tiny pebbles, a few dry twigs, warm brown-grey like #a3907a, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```

Файл `road/3.png`:

```
cobbled pavement seen from directly above, rounded set stones of similar size fitted tightly together, sand and grit in the gaps, worn smooth tops, warm brown-grey like #a3907a, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```

### `bridge` — мост

Нужен **кусок настила**, а не мост целиком: ни воды, ни берегов, ни уходящей
вдаль перспективы. Мост на карте выкладывается из нескольких таких клеток
подряд, и вода под ним берётся из соседних клеток, а не из картинки.

Файл `bridge/1.png`:

```
a wooden bridge deck seen from directly above, thick planks running from the top edge to the bottom edge of the image, a heavy timber rail along the top edge and another along the bottom edge, the deck filling the entire image from side to side, iron nail heads and worn grain, warm timber like #9a7448, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```

### `stairs` — лестница

Тоже кусок, а не лестница целиком: ровные ступени во всю ширину, без площадок,
перил и стен по краям.

Файл `stairs/1.png`:

```
stone steps seen from directly above, four or five even steps running from the left edge to the right edge of the image, a crisp shadow line at the edge of every step, worn pale stone like #c0b4a2 filling the entire image, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```

### `lava` — лава

Файл `lava/1.png`:

```
molten lava seen from directly above, dark cooled crust plates broken apart by bright glowing orange cracks like #c04a1e, intense yellow-white heat deep in the fissures, faint smoke haze, crust covering most of the surface, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```

Файл `lava/2.png`:

```
a lava flow seen from directly above, black basalt crust with a branching network of glowing cracks, a few bright molten pools, faint heat shimmer, seamless tileable texture, a repeating material sample that continues on all sides, even coverage from edge to edge, top-down orthographic map texture, hand-painted illustration with visible brushwork, fantasy tabletop RPG map art, soft even light from the upper left, muted earthy palette, subtle grain, readable at small size, square 256x256
```


### `props` — двери, окно и яма

Дверь, окно и яма — предметы, а не материал: у них есть размер, положение
в клетке и сторона, в которую они повёрнуты. Плиткой они не годятся, потому что
половина дверей на карте стоит поперёк другой половины, а поворачивать картинку
умеет код. Поэтому рисуем их на прозрачном фоне, а стену и пол под ними
приложение подставит само.

Рисуйте всё повёрнутым **поперёк, слева направо** — остальные повороты сделает
приложение. Косяки и кладку вокруг рисовать не нужно, только сам предмет.

Файл `props/door-1.png`:

```
hand-painted illustration of a closed wooden door seen from directly above, five vertical planks of warm brown wood, two horizontal iron bands, a round iron handle near one end, the leaf lying across the frame from left to right, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, painterly brushwork, hand-painted illustration, flat even lighting, square 256x256
```

Файл `props/doorOpen-1.png`:

```
hand-painted illustration of an open wooden door seen from directly above, the wooden leaf swung aside and standing along one edge of the frame, warm brown planks with an iron band, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, painterly brushwork, hand-painted illustration, flat even lighting, square 256x256
```

Файл `props/window-1.png`:

```
hand-painted illustration of a window seen from directly above, pale blue glass in a dark wooden frame with a central mullion, the frame lying across the image from left to right, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, painterly brushwork, hand-painted illustration, flat even lighting, square 256x256
```

Файл `props/pit-1.png`:

```
hand-painted illustration of a hole in the ground seen from directly above, a ragged round opening with deep blackness inside, crumbling broken stone rim around the edge of the opening, loose stones and grit scattered on the rim, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, painterly brushwork, hand-painted illustration, flat even lighting, square 256x256
```

### Куда файлы кладутся в приложении

Имена в промптах ниже — для художника: одна папка `props`, файлы с понятными
именами. В приложении раскладка другая, и перекладывает их не скрипт, а руки
перед запуском `scripts/prepare-tiles.py`:

| Прислано | Ложится в набор | Кто это читает |
|---|---|---|
| `props/tree-N.png` | `tree/N.webp` | россыпь деревьев поверх травы |
| `props/bush-N.png` | `bush/N.webp` | россыпь кустов |
| `bridge/1.png`, `lava/N.png`, `stairs/1.png` | так же | покрытие клетки |
| `props/door-*`, `props/barrel-*` и прочая утварь | пока никуда | предметы приложение рисует кодом |

Скрипт читает имя папки как тип местности, поэтому `props/tree-1.png`,
положенный как есть, ушёл бы в `tiles/props/` — а туда приложение не смотрит
вовсе, и дерево просто не появилось бы на карте.

### `props` — деревья и кусты вместо плитки леса

Лес, кусты и отдельное дерево плиткой не делаются: крона размером с клетку, и
повторяющийся квадрат неизбежно складывается в аллею с ровными рядами. Вместо
этого рисуем отдельные кроны с прозрачным фоном, а приложение раскидывает их
по клеткам само — со случайным положением, поворотом и размером, поэтому двух
одинаковых мест на карте не будет.

Файл `props/tree-1.png`:

```
aerial view looking straight down onto the crown of a single broadleaf tree, drone shot from directly overhead, the round mass of foliage filling most of the frame, clumps of leaves in several shades of green, glimpses of branches between the clumps, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, painterly brushwork, hand-painted illustration, flat even lighting, square 256x256
```

Файл `props/tree-2.png`:

```
aerial view looking straight down onto the crown of a single old oak, drone shot from directly overhead, a broad irregular mass of foliage filling most of the frame, thick branches visible between the leaf clumps, deep olive and dark green tones, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, painterly brushwork, hand-painted illustration, flat even lighting, square 256x256
```

Файл `props/tree-3.png`:

```
aerial view looking straight down onto a single spruce, drone shot from directly overhead, a dark blue-green conifer crown with layered branches radiating from the pointed tip at the centre, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, painterly brushwork, hand-painted illustration, flat even lighting, square 256x256
```

Файл `props/tree-4.png`:

```
aerial view looking straight down onto a single bare dead tree, drone shot from directly overhead, grey twisted branches radiating from the central trunk, bare wood, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, painterly brushwork, hand-painted illustration, flat even lighting, square 256x256
```

Файл `props/bush-1.png`:

```
aerial view looking straight down onto a single low round bush, drone shot from directly overhead, a dense round mass of small fresh green leaves, a few bare twigs at the edge, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, painterly brushwork, hand-painted illustration, flat even lighting, square 256x256
```

Файл `props/bush-2.png`:

```
aerial view looking straight down onto a single thorny shrub, drone shot from directly overhead, tangled thin branches with sparse dark green leaves, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, painterly brushwork, hand-painted illustration, flat even lighting, square 256x256
```

---

## Предметы поверх клеток

Здесь нужен **прозрачный фон** (PNG или WebP с альфа-каналом), бесшовность не
нужна. Все файлы кладите в папку `props`.

### `props/barrel-1.png` — бочка

```
a wooden barrel with iron hoops seen from directly above, the round lid filling most of the frame, top-down orthographic view, a single object centred in the frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256
```

### `props/crate-1.png` — ящик

```
a wooden crate with a planked lid and iron corner brackets seen from directly above, top-down orthographic view, a single object centred in the frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256
```

### `props/table-1.png` — стол

```
a rough wooden table seen from directly above, visible planks and joints, a few scratches, top-down orthographic view, a single object centred in the frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256
```

### `props/chair-1.png` — стул

```
a simple wooden chair seen from directly above, seat and backrest visible, top-down orthographic view, a single object centred in the frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256
```

### `props/chest-1.png` — сундук

```
a closed treasure chest with iron bands and a lock plate seen from directly above, top-down orthographic view, a single object centred in the frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256
```

### `props/column-1.png` — колонна

```
a round stone column seen from directly above, carved ring at the base, worn cracked top, top-down orthographic view, a single object centred in the frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256
```

### `props/campfire-1.png` — костёр

```
a small campfire seen from directly above, burning logs arranged in a cone, glowing embers, a ring of stones around it, warm light spilling onto the stones, top-down orthographic view, a single object centred in the frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256
```

### `props/altar-1.png` — алтарь

```
a stone altar slab seen from directly above, carved edges, faint glowing runes on the surface, wax drips, top-down orthographic view, a single object centred in the frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256
```

### `props/statue-1.png` — статуя

```
a weathered stone statue on a round base seen from directly above, moss in the crevices, top-down orthographic view, a single object centred in the frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256
```

### `props/bookshelf-1.png` — книжный шкаф

```
a wooden bookshelf seen from directly above, rows of book spines in muted reds and browns, top-down orthographic view, a single object centred in the frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256
```

### `props/bed-1.png` — кровать

```
a simple bed with a woollen blanket and a pillow seen from directly above, wooden frame, top-down orthographic view, a single object centred in the frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256
```

### `props/well-1.png` — колодец

```
a round stone well seen from directly above, dark water in the shaft, a wooden frame and a bucket on the rim, top-down orthographic view, a single object centred in the frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256
```

### `props/tombstone-1.png` — надгробие

```
a weathered stone grave marker seen from directly above, disturbed dirt and dry grass around it, top-down orthographic view, a single object centred in the frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256
```

### `props/bones-1.png` — кости

```
scattered animal bones and a skull seen from directly above, dry and pale, top-down orthographic view, a single object centred in the frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256
```

### `props/cart-1.png` — телега

```
a wooden two-wheeled cart with a low bed seen from directly above, spoked wheels, top-down orthographic view, a single object centred in the frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256
```

---

## Что прислать

Папку `tiles` целиком, архивом. Внутри — папки по именам выше, в них файлы
номерами. Сожму, приведу к одному размеру, при необходимости подгоню оттенки
друг к другу и подключу.

Ориентир — до пятидесяти картинок: приложение офлайновое, они едут внутрь
сборки. Ничего не обязательно: для типов без картинок останется рисунок кодом.
Начать выгоднее с `grass`, `floor`, `water`, `wall`, `forest`.
