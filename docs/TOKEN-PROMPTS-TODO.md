# Промпты: что осталось нарисовать

Здесь только то, чего ещё нет в наборе. Готовых портретов 419, в этом
файле — 38 оставшихся. Сделанное сюда не попало, повторять ничего не нужно.

Правила прежние: портрет по грудь, взгляд на зрителя, читаемость в мелком
размере — фишка на карте это круг в 48 точек. Квадрат 512×512 на входе,
круг программа сделает сама.

Отрицательный промпт (для людей и народов — обязательно):

```
frame, circle border, ring, badge, text, watermark, signature, full body, feet,
background scenery, landscape, weapon close-up, beautiful, handsome,
chiseled jaw, symmetrical face, heroic, airbrushed, glossy highlights,
concept art, artstation, cinematic lighting, modern clothing, photograph,
3d render
```

Если сервис умеет стилизацию (в Midjourney это `--s`), ставьте её в минимум и
добавляйте `--style raw`. Именно она выравнивает лица в красивые.

## Куда складывать

Та же папка `tokens`, имя файла — ключ из заголовка: `npc-mercenary.png`,
`folk-elf-rogue.png`. Ключи не менять: по ним программа находит картинку.
Забирать буду оттуда же, архив собирать не нужно.

## Порядок

Сочетания «раса + класс» закрыты полностью: все 306 пар из восемнадцати
народов и семнадцати ремёсел лежат в наборе, поэтому любой персонаж и любой
противник-народ получает лицо сам. Осталось немногое, и разделы идут по
убыванию пользы: сперва роли-люди, потом существа бестиария, в конце —
запасные лица. Питомцы вынесены в отдельный файл `TOKEN-PROMPTS-PETS.md`.

---

## Противники-люди — 17

Роли, которые за столом попадаются чаще любого чудовища. По умолчанию люди.

### `npc-bandit-youth` — Молодой разбойник

```
a scrawny human boy of sixteen with jug ears, blotchy spotted skin and a thin neck, an oversized hood swallowing his head, frightened defiant stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-guard-captain` — Капитан стражи

```
a lean grey-haired captain near sixty, deep lines around a hooked nose, a healed cut through the lip pulling his mouth crooked, steel pauldrons and a red sash, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-mercenary-woman` — Наёмница

```
a wiry weather-beaten woman of fifty with leathery skin and deep crow's feet, a grey braid, the tip of one ear missing, worn leather harness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-archer` — Лучник

```
a rangy man of thirty with a pockmarked face, protruding teeth and a wispy patchy beard, green hood, bowstring crossing the chest, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-knight` — Рыцарь

```
a jowly knight of fifty in a steel gorget, ruddy drinker's nose with burst capillaries, thinning hair flattened by the helmet, embroidered surcoat, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-cultist` — Культист

```
a hollow-cheeked man of forty with shaved-off eyebrows and sores at the corner of the mouth, a symbol painted on the forehead, deep grey hood, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-cult-leader` — Глава культа

```
a stooped old woman of seventy in dark robes and an antlered headdress, sunken toothless mouth, clouded eyes, painted lines down the cheeks, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-priest` — Жрец

```
a fat sweating priest of sixty with several chins and a wispy comb-over, small close-set eyes, heavy embroidered robes and a holy symbol on a chain, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-mage` — Наёмный маг

```
a bony man of thirty-five with a receding hairline and ink-stained fingers, one eyelid drooping lower than the other, high-collared robe, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-thug` — Громила

```
a huge man of thirty with a shaved head, a heavy brow ridge over small eyes and a squashed flat face, cauliflower ears, a studded club on the shoulder, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-assassin` — Убийца

```
a small sinewy figure in a dark hood and cloth face wrap, only the eyes showing — one clouded white, a shiny burn scar spreading from the temple, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-scout` — Разведчик

```
a sun-cured woman of forty-five with squint lines, freckles and peeling skin across the nose, hair bleached and dry, leaf-patterned cloak, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-hunter` — Охотник

```
a stooped hunter of sixty in furs, broken veins across the cheeks, a grey moustache stained by smoke, a wolf-tooth necklace, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-noble` — Дворянин

```
a soft pale noble of forty-five with a weak receding chin and powdered blotchy skin, thinning oiled hair, velvet doublet and a jewelled chain, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-innkeeper` — Трактирщик

```
a huge round woman of fifty with a red flushed face and heavy forearms, greying hair escaping a bun, stained apron over a linen shirt, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-smith` — Кузнец

```
a barrel-shaped smith of forty with singed eyebrows, soot in the creases of the face and old burn scars on the forearms, leather apron, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-veteran` — Ветеран

```
a grizzled old soldier with a leather eyepatch and a jaw scar pulling the beard aside, grey stubble, a worn quilted gambeson, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

---

## Существа бестиария — 9

Записи, у которых на карте пока кружок с буквой.

### `fire-giant` — Огненный великан

```
a black-skinned giant with glowing ember cracks in the skin and a burning red beard, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `cloud-giant` — Облачный великан

```
a noble giant with silver-white hair and pale skin, wearing fine cloud-grey robes, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `phantasmal-minion` — Призрачный слуга

```
a translucent ghostly servant, faceless and pale blue, edges dissolving into mist, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `sewer-ooze` — Канализационная слизь

```
a bubbling brown-green blob of sludge with bits of bone and refuse suspended inside, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `python` — Питон

```
a thick coiled constrictor snake with patterned brown scales, head raised, tongue out, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `reefclaw` — Рифовый клешень

```
a wet crustacean horror with a lobster head, long claws and a fishy sinuous body, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hryngar-taskmaster` — Хрингар-надсмотрщик

```
a grim dark dwarf overseer with a braided black beard, iron goggles and a coiled whip, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `wererat` — Крысолюд

```
a hunched rat-headed humanoid with matted fur, red eyes and yellow incisors, ragged cloak, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `kholo-bonekeeper` — Холо — хранитель костей

```
a hyena-headed humanoid shaman with bone fetishes and a necklace of skulls, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

---

## Вторые лица народов — 9

У народов уже есть лицо на каждое ремесло; это запасные, чтобы два гоблина в одном бою не были близнецами.

### `folk-human-2` — Люди — второй вариант

```
a lanky human man of twenty-five with a long jaw, uneven stubble and a crooked healed nose, travel-worn leather, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-2` — Эльфы — второй вариант

```
a young elf with a narrow beak of a nose, freckles across the cheekbones and hair shorn close on one side, plain leather jerkin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-2` — Дварфы — второй вариант

```
a stout dwarf woman of middle age with a thick braided beard, deep frown lines and a chipped tooth, a soot-smudged cheek, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-2` — Полурослики — второй вариант

```
a skinny young halfling with big ears, sunburnt peeling shoulders and a chipped front tooth, a scarf wound twice around the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-2` — Полуорки — второй вариант

```
a lean older half-orc man with sunken cheeks, grey stubble over green-grey skin and a broken tusk, deep scars along the jaw, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf` — Полуэльфы

```
a lanky half-elf of thirty with faintly pointed uneven ears, acne-scarred cheeks and dark hair tied back badly, plain cloak, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-2` — Тифлинги — второй вариант

```
an old tiefling woman with cracked red skin, curled yellowed horns and thin white hair, a jagged scar where one horn was sawn off, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk` — Кошки-люди

```
an old catfolk with patchy spotted fur, a torn ear and one blind milky eye, whiskers broken short, beaded bone collar, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-hero` — Гоблины (играбельная раса)

```
a wiry goblin with a warty scalp, one chewed ear and a wide gap-toothed grin, huge mismatched eyes, patchwork scarf, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

---

## Классы без расы — 3

Общее лицо ремесла: подставляется, когда народ незнакомый.

### `hero-fighter` — Воин

```
a scarred warrior of forty in a dented steel breastplate, a healed gash across the bridge of the nose, cropped grey-flecked hair, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hero-wizard` — Волшебник

```
an elderly spellcaster with a beaked nose and heavy spectacles low on it, thin hair over a spotted scalp, deep blue robe with a starred collar, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hero-rogue` — Плут

```
a wiry thief of thirty with a sharp weasel face, a nicked eyebrow and a crooked smirk, dark hood, lockpicks tucked behind the ear, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

---

## Уже готово

В наборе 419 лиц: все 306 сочетаний «раса + класс», сорок девять
противников и ролей с листа карточек, существа бестиария и герои без народа.
Список ключей — в `site/public/tokens/tokens.json`.
