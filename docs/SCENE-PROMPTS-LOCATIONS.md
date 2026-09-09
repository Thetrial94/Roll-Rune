# Промпты: двенадцать мест справочника

В справочнике мира двенадцать локаций, и ни у одной нет картинки: карточка
показывает цветную заглушку с буквой. Здесь промпты на все двенадцать.

**Место — это вид, а не лицо.** Портреты фишек квадратные, из них приложение
вырезает круг; карточка места — прямоугольник 3:2, и портрет в неё не годится.
Поэтому у видов свой набор (`public/scenes`), свой размер и свой скрипт.

## Имена файлов

Имя файла — адрес записи в справочнике плюс расширение: `port-city.png`,
`old-keep.png`. Ключ из заголовка каждого раздела ниже. Сопоставлять руками
ничего не нужно: приложение находит вид по адресу само.

## Что делать с готовыми картинками

```bash
cd site
python3 scripts/prepare-scenes.py <папка с генерациями>
```

Скрипт обрежет до 3:2 по центру, сожмёт до 1200×800 webp, положит в
`public/scenes` и перепишет `lib/scene-art-list.ts`. Файл с чужим именем он не
возьмёт и скажет об этом. Пока места нет в списке, карточка показывает прежнюю
заглушку — можно рисовать по одной.

## Правила для всех двенадцати

Отношение сторон **3:2, горизонтально** (1536×1024 или 1200×800). Не квадрат:
квадрат придётся резать, и композиция развалится.

**Людей в кадре нет.** Место должно читаться само, без сцены с героями: карточка
живёт годами, а отряд в ней устареет к третьей сессии. Где без следа человека
никак — трактир, порт, — берутся далёкие силуэты и приметы присутствия
(развешенное бельё, дым, брошенная лодка), а не лица.

**Ни одной буквы.** Вывески, надписи на камне, гербы с девизом генератор пишет
абракадаброй, и в карточке это сразу видно.

**Палитра приложения — хвоя и медь**: приглушённые тёмно-зелёные и охристые
тона, тёплый медный акцент (огонь, фонарь, закатный свет) на холодном фоне.
Ровный рассеянный свет, без киношных бликов и лучей.

**Читаемость важнее детализации.** В сетке карточка около четырёхсот точек
шириной: крупный силуэт и один смысловой центр работают, мелкая россыпь
деталей превращается в шум.

Отрицательный промпт для всех:

```
text, letters, signage, watermark, signature, people in the foreground, faces, portraits, modern buildings, cars, power lines, cute, chibi, glossy, lens flare, god rays, oversaturated, concept art sheet, artstation, 3d render, photograph
```

Общий хвост промпта (дописывается к каждому):

```
hand-painted fantasy RPG location illustration, painterly and slightly loose brushwork, wide landscape composition with one clear focal point, muted earthy palette of deep pine greens and cold greys with a single warm copper accent, soft overcast light, no people, no text, readable at small size, 3:2 landscape, 1536x1024
```

---

## Портовый город

Живёт приливом: утром приходят суда, к вечеру таверны полны теми, кто через
день уплывёт. Что должно читаться — не море вообще, а **работающие доки**:
теснота причалов, склады вплотную к воде, город, который повёрнут лицом к
пристани, а не к суше.

### `port-city` — Портовый город

```
a crowded medieval harbour town seen from the water at dusk, tall narrow warehouses of dark timber and pale stone crammed right to the quayside, three wooden cargo ships moored with furled sails and a forest of rigging, crates and coiled rope stacked along the wet stone pier, gulls over the masts, the town climbing the slope behind in tight tiled roofs with chimney smoke, a lantern burning warm copper at the end of the jetty against cold grey water, distant tiny silhouettes at work on the far quay, hand-painted fantasy RPG location illustration, painterly and slightly loose brushwork, wide landscape composition with one clear focal point, muted earthy palette of deep pine greens and cold greys with a single warm copper accent, soft overcast light, no text, readable at small size, 3:2 landscape, 1536x1024
```

---

## Пограничный городок

Дальше — только тракт и лес. Держится на тех, кто уходит и возвращается. Что
должно читаться — **край обжитого**: деревянный частокол, за ним сразу стена
леса, и никакого продолжения дороги.

### `frontier-town` — Пограничный городок

```
a small frontier settlement at the edge of an endless pine forest, a rough log palisade with a single open gate and a watch platform of lashed timber, two dozen shingle-roofed cabins and a longer hall inside the wall, woodsmoke rising straight in cold air, a rutted track leaving the gate and vanishing into dark trees within a hundred paces, split firewood stacked against every wall, drying pelts on a rack, one lit window glowing warm copper in the blue dusk, low forested hills closing the horizon, hand-painted fantasy RPG location illustration, painterly and slightly loose brushwork, wide landscape composition with one clear focal point, muted earthy palette of deep pine greens and cold greys with a single warm copper accent, soft overcast light, no people, no text, readable at small size, 3:2 landscape, 1536x1024
```

---

## Старая крепость

Строили против врага, которого давно нет. Что должно читаться — **не руина, а
работающая крепость, которую перестали чинить**: часть башен обвалилась, во
дворе трава, но стены держат, и потому в ней всегда кто-то сидит.

### `old-keep` — Старая крепость

```
an old stone keep on a rocky spur, square and heavy, one corner tower collapsed into a slope of rubble while the curtain wall still stands unbroken, grass and young birch growing in the courtyard and along the parapet, arrow slits dark, the iron-bound gate shut and recently repaired with fresh pale timber against weathered grey stone, ravens on the battlement, a thin trace of smoke from somewhere inside suggesting the place is occupied, cold moorland and low cloud behind, hand-painted fantasy RPG location illustration, painterly and slightly loose brushwork, wide landscape composition with one clear focal point, muted earthy palette of deep pine greens and cold greys with a single warm copper accent, soft overcast light, no people, no text, readable at small size, 3:2 landscape, 1536x1024
```

---

## Подземелье

Не строили целиком: кто-то копал, кто-то расширял, кто-то замуровал. Что должно
читаться — **кладка трёх эпох на одной глубине**: коридоры не сходятся, стыки
видны, и понятно, что это не один замысел.

### `deep-dungeon` — Подземелье

```
a deep underground passage where three ages of construction meet in one wall, rough hewn rock giving way to massive cyclopean blocks and then to neat later brickwork with a mismatched seam between them, the corridor bending out of true and branching into two openings at different heights, one side passage bricked shut long ago, damp stone and mineral streaks, a low vaulted ceiling, standing water on the floor reflecting a single guttering torch in a rusted iron bracket burning warm copper against blue-black dark, hand-painted fantasy RPG location illustration, painterly and slightly loose brushwork, wide landscape composition with one clear focal point, muted earthy palette of cold greys and deep shadow with a single warm copper accent, no people, no text, readable at small size, 3:2 landscape, 1536x1024
```

---

## Забытая усыпальница

Делали не для грабителей и не для потомков: делали, чтобы лежащий внутри остался
внутри. Что должно читаться — **дверь, запертая изнутри наружу**: засовы,
печати и то, что усыпальница удерживает, а не хранит.

### `forgotten-tomb` — Забытая усыпальница

```
the sealed inner door of an ancient tomb, a great circular slab of dark stone set into the rock and held shut by heavy bronze bars driven into the surrounding wall from the outside, wax seals broken and re-made in different centuries, carved bands of ornament spiralling towards the centre with the pattern deliberately interrupted, dust undisturbed on the threshold, a shallow channel cut around the doorway as if to contain something, low niches holding grave goods furred with grey dust, one thin shaft of cold daylight from a collapsed corner and a single warm copper gleam on the bronze, hand-painted fantasy RPG location illustration, painterly and slightly loose brushwork, wide landscape composition with one clear focal point, muted earthy palette of cold greys and deep shadow with a single warm copper accent, no people, no text, no legible inscriptions, readable at small size, 3:2 landscape, 1536x1024
```

---

## Башня чародея

Всегда на отшибе — так удобнее и хозяину, и соседям. Что должно читаться —
**геометрия, которая не сходится**: окон снаружи больше, чем этажей, лестница
длиннее, чем позволяет высота.

### `wizards-tower` — Башня чародея

```
a lone stone tower on a bare headland, tall and slightly too narrow for its height, its rows of windows spaced wrongly so the floors cannot line up with them, one band of windows sitting where no floor could be, a spiral outer stair that climbs past its own doorway, roof of dark slate with a copper weathervane gone green, thin cloud caught around the upper storeys as if the tower were higher than it looks, cold heath and a single bent tree below, one upper window lit warm copper while the rest are dark, hand-painted fantasy RPG location illustration, painterly and slightly loose brushwork, wide landscape composition with one clear focal point, muted earthy palette of deep pine greens and cold greys with a single warm copper accent, soft overcast light, no people, no text, readable at small size, 3:2 landscape, 1536x1024
```

---

## Храм в глуши

Ставят там, где случилось нечто, а не там, где живут люди. Что должно читаться
— **храм не по размеру места**: каменная постройка серьёзнее, чем нужно
дюжине братьев, и вокруг ничего.

### `temple-in-wilds` — Храм в глуши

```
a small stone temple standing alone in high wild country, older and far better built than anything around it, weathered columns and a mossy tiled roof, a walled yard with a well and a vegetable patch too small to feed many, a bell under a plain wooden frame, no road reaching it — only a footpath through heather, dark forested ridges and low cloud beyond, lichen on every north face, an open doorway with a warm copper glow of candlelight inside against the cold grey daylight, hand-painted fantasy RPG location illustration, painterly and slightly loose brushwork, wide landscape composition with one clear focal point, muted earthy palette of deep pine greens and cold greys with a single warm copper accent, soft overcast light, no people, no text, readable at small size, 3:2 landscape, 1536x1024
```

---

## Деревня на болоте

Живут те, кому больше негде. Дорог нет — есть гати, которые надо знать. Что
должно читаться — **тропа, с которой нельзя сойти**: настил из брёвен над
чёрной водой, дома на сваях, и никакой земли вокруг.

### `swamp-hamlet` — Деревня на болоте

```
a hamlet of stilt houses standing in black still water, a dozen huts of grey weathered plank and reed thatch raised on crooked piles, joined by a narrow causeway of half-sunken logs that is the only footing in sight, flat-bottomed boats tied to the piles, fishing nets and cut peat drying on frames, dead trees standing in the shallows draped with moss, mist lying on the water at knee height, reeds to the horizon with no solid ground anywhere, one hut window lit warm copper in the grey-green gloom, hand-painted fantasy RPG location illustration, painterly and slightly loose brushwork, wide landscape composition with one clear focal point, muted earthy palette of deep pine greens and cold greys with a single warm copper accent, soft overcast light, no people, no text, readable at small size, 3:2 landscape, 1536x1024
```

---

## Горный перевал

Открыт половину года. Кто держит перевал, тот держит торговлю двух долин. Что
должно читаться — **узкое место, которое легко перекрыть**: дорога вжата между
стенами, и обойти её негде.

### `mountain-pass` — Горный перевал

```
a narrow mountain pass where the road is squeezed between two sheer rock walls, a single track of frozen mud and scree climbing towards a saddle of snow, old avalanche debris spilled across one side and cleared by hand into a rough wall, a small stone toll shelter with a shingle roof jammed against the cliff, a rope-and-plank bridge over a gorge below, cairns marking the route where snow will bury it, grey peaks and heavy cloud closing in above, one warm copper lantern hung at the shelter against the blue-white cold, hand-painted fantasy RPG location illustration, painterly and slightly loose brushwork, wide landscape composition with one clear focal point, muted earthy palette of cold greys and blue-white snow with a single warm copper accent, soft overcast light, no people, no text, readable at small size, 3:2 landscape, 1536x1024
```

---

## Руины города

Город не разрушали — его оставили, и это заметно: посуда на столах, ставни на
петлях, ни следов пожара, ни могил. **Это главное в картинке.** Обычная руина
здесь будет ошибкой: нужен целый город, из которого просто ушли.

### `ruined-city` — Руины города

```
an abandoned stone city that was never destroyed, streets and buildings intact and recognisable, roofs whole, shutters still on their hinges and standing open, a market table with clay bowls and a toppled jug left where they were set down, no fire damage anywhere, no rubble in the roadway, no graves and no bones, saplings and grass pushing up between paving stones and ivy over the doorways as the only sign of the years, a dry fountain in the square, low grey overcast, one shutter swinging and a single warm copper glint of late sun on a high window, deeply quiet, hand-painted fantasy RPG location illustration, painterly and slightly loose brushwork, wide landscape composition with one clear focal point, muted earthy palette of deep pine greens and cold greys with a single warm copper accent, soft overcast light, no people, no text, readable at small size, 3:2 landscape, 1536x1024
```

---

## Подземное озеро

Свод теряется в темноте, вода чёрная и холодная. Что должно читаться —
**масштаб**: дальний берег не виден, свод не виден, и у воды есть тропа —
значит, кто-то ходит.

### `underground-lake` — Подземное озеро

```
a vast underground lake in a cavern whose roof is lost in darkness, black glassy water stretching past the reach of the light with no far shore visible, a narrow shelf of wet rock running along the wall as a path, worn smooth in places by long use, pale mineral columns rising out of the shallows, a low arch half-drowned where a passage continues under water, faint blue-green bioluminescence on the wet stone near the surface, the scale enormous and the silence implied, one small warm copper light on the path dwarfed by the dark, hand-painted fantasy RPG location illustration, painterly and slightly loose brushwork, wide landscape composition with one clear focal point, muted palette of black water, cold greys and faint blue-green glow with a single warm copper accent, no people, no text, readable at small size, 3:2 landscape, 1536x1024
```

---

## Трактир на распутье

Место, где отряд узнаёт новости и находит нанимателя. Что должно читаться —
**перекрёсток**: трактир стоит один, дороги расходятся от его крыльца, и вокруг
на весь горизонт больше ничего нет.

### `crossroads-inn` — Трактир на распутье

```
a lone timber-framed inn standing where two cart roads cross in open country, two storeys with a steep shingle roof and a stable block behind, a blank hanging sign with no lettering swinging on its bracket, the roads running off empty in four directions to the horizon with no other building in sight, a horse trough and a mounting block by the porch, a cart with one wheel off left in the yard, autumn fields and a distant treeline under low grey cloud, every downstairs window glowing warm copper in the blue evening, smoke from the chimney, hand-painted fantasy RPG location illustration, painterly and slightly loose brushwork, wide landscape composition with one clear focal point, muted earthy palette of deep pine greens and cold greys with a single warm copper accent, soft evening light, no people, no text, readable at small size, 3:2 landscape, 1536x1024
```
