# Промпты: 74 лица, которых не хватает по полу

Это **всё**, что осталось дорисовать в наборе лиц. Файл самодостаточный: ничего
искать и ни о чём спрашивать не нужно.

## Откуда взялось число

Играбельных сочетаний «народ + класс» — 156: тринадцать народов (девять рас плюс
четыре наследия) на двенадцать классов. У каждого сочетания два пола, то есть
312 случаев.

- У **82** сочетаний оба пола уже закрыты — там ничего не нужно.
- У **74** нарисовано лицо только одного пола. Для второго подбор берёт, что есть,
  и показывает женщине мужское лицо или наоборот.

Каждый промпт ниже закрывает ровно один такой случай: одна картинка — одно
сочетание. Семьдесят четыре — это не оценка сверху, а точное число.

Проверено в обратную сторону: случаев, где лицо нужного пола в наборе **есть**, а
подбор его не находит, — ноль. И ни одно из этих сочетаний не подменяется общим
лицом народа. То есть все семьдесят четыре — настоящая нехватка картинки.

## Что изменилось с прошлого раза

Прошлое задание просило 56 лиц. Разница не в том, что набор ухудшился:

- **Плюс 23.** Я считал по неверному списку: забыл класс **Изобретатель** целиком
  и не считал играбельными **лешего** и **кошку-человека**, хотя они играбельны.
- **Минус 5.** Мужские лица полуэльфа — волшебника, жреца, чародея, чемпиона и
  барда — больше не нужны: подходящие картинки в наборе были, просто пол у них не
  был проставлен. Разметка 12 сентября это починила без рисования.

Пятьдесят один промпт ниже — те же, что и в прошлом задании; если по ним уже
что-то нарисовано, оно в дело пойдёт.

## Правила

**Имя файла — ключ из заголовка плюс расширение:** `folk-elf-fighter-m.png`.
Суффикс `-m` и `-f` — не украшение: подбор ищет именно их и берёт первыми.
Сопоставлять руками ничего не нужно.

**Фон — только `transparent background`.** Не белый и не тёмный: в наборе 623
портрета, и почти все без фона.

**Размер 512×512**, лицо и плечи по центру, к зрителю.

## Что делать с готовыми

```bash
cd site
python3 scripts/prepare-tokens.py <папка с генерациями>
```

Скрипт сам кадрирует, ужмёт до 256×256 и сохранит прозрачность. Занятый ключ он
не затирает: прежняя картинка переезжает в следующий свободный вариант.

---

## Человек — 1

### `folk-human-inventor-m` — Человек, изобретатель (мужское)  · новый промпт

```
a rangy human man of forty, sunburnt freckled skin, a broken nose set crooked, in oil-stained overalls with brass goggles on the brow and a clockwork gauntlet raised, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

## Эльф — 6

### `folk-elf-barbarian-m` — Эльф, варвар (мужское)

```
a gaunt elf man of thirty, dark skin scarred by old pox, long pointed ears, high sharp cheekbones and large slanted eyes, a heavy jaw and uneven teeth, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-druid-m` — Эльф, друид (мужское)

```
a heavy-set elf man of seventy, sunburnt freckled skin, long pointed ears, high sharp cheekbones and large slanted eyes, a heavy jaw and uneven teeth, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-fighter-m` — Эльф, воин (мужское)

```
a scrawny elf man of fifty, weather-worn skin, long pointed ears, high sharp cheekbones and large slanted eyes, sunken eyes over dark hollows, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-monk-m` — Эльф, монах (мужское)

```
a stooped elf man of forty-five, ruddy wind-chapped skin, long pointed ears, high sharp cheekbones and large slanted eyes, a heavy jaw and uneven teeth, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-ranger-m` — Эльф, следопыт (мужское)

```
a squat and thick-limbed elf man of forty-five, sunburnt freckled skin, long pointed ears, high sharp cheekbones and large slanted eyes, a missing eye under a plain leather patch, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-rogue-m` — Эльф, плут (мужское)

```
a heavy-set elf man of fifty, ruddy wind-chapped skin, long pointed ears, high sharp cheekbones and large slanted eyes, a heavy jaw and uneven teeth, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

## Дварф — 6

### `folk-dwarf-bard-m` — Дварф, бард (мужское)

```
a broad and stocky dwarf man of seventy, sunburnt freckled skin, a wide flat nose and heavy brow, long braided hair and no beard, a missing eye under a plain leather patch, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-champion-m` — Дварф, чемпион (мужское)

```
a scrawny dwarf man of seventy, ruddy wind-chapped skin, a wide flat nose and heavy brow, a thick braided beard, sunken eyes over dark hollows, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-cleric-m` — Дварф, жрец (мужское)

```
a stooped dwarf man of twenty-five, dark skin scarred by old pox, a wide flat nose and heavy brow, a thick braided beard, a heavy jaw and uneven teeth, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-inventor-m` — Дварф, изобретатель (мужское)  · новый промпт

```
a barrel-chested dwarf man of fifty-five, ruddy wind-chapped skin, a wide flat nose and heavy brow, a short bristled beard, a missing eye under a plain leather patch, in oil-stained overalls with brass goggles on the brow and a clockwork gauntlet raised, with a fixed unblinking look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-sorcerer-m` — Дварф, чародей (мужское)

```
a wiry dwarf man of thirty-five, dark skin scarred by old pox, a wide flat nose and heavy brow, a thick braided beard, a missing eye under a plain leather patch, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-wizard-m` — Дварф, волшебник (мужское)

```
a thickset dwarf man of sixty, sunburnt freckled skin, a wide flat nose and heavy brow, a short bristled beard, a missing eye under a plain leather patch, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

## Полурослик — 6

### `folk-halfling-bard-f` — Полурослик, бард (женское)

```
a wiry halfling woman of forty-five, pallid skin with visible veins, a small round face under curly hair, a missing eye under a plain leather patch, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-champion-f` — Полурослик, чемпион (женское)

```
a broad and stocky halfling woman of thirty, sunburnt freckled skin, a small round face under curly hair, a blotched birthmark across one cheek, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-cleric-f` — Полурослик, жрец (женское)  · новый промпт

```
a soft and running to fat halfling woman of forty-five, sunburnt freckled skin, a small round face under curly hair, a blotched birthmark across one cheek, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-inventor-f` — Полурослик, изобретатель (женское)  · новый промпт

```
a scrawny halfling woman of thirty, sallow skin drawn tight over blunt cheekbones, a small round face under curly hair, a chewed ragged ear and a torn nostril, in oil-stained overalls with brass goggles on the brow and a clockwork gauntlet raised, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-sorcerer-f` — Полурослик, чародей (женское)

```
a gaunt halfling woman of forty-five, sunburnt freckled skin, a small round face under curly hair, a broken nose set crooked, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-wizard-f` — Полурослик, волшебник (женское)  · новый промпт

```
a wiry halfling woman of sixty, weather-worn skin, a small round face under curly hair, deep crow's feet, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

## Гном — 6

### `folk-gnome-bard-f` — Гном, бард (женское)

```
a soft and running to fat gnome woman of forty-five, ruddy wind-chapped skin, oversized ears and unnaturally bright hair, a blotched birthmark across one cheek, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-champion-f` — Гном, чемпион (женское)

```
a broad and stocky gnome woman past sixty, weather-worn skin, oversized ears and unnaturally bright hair, a blotched birthmark across one cheek, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-cleric-f` — Гном, жрец (женское)

```
a squat and thick-limbed gnome woman of fifty-five, dark skin scarred by old pox, oversized ears and unnaturally bright hair, a heavy jaw and uneven teeth, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-inventor-f` — Гном, изобретатель (женское)  · новый промпт

```
a squat and thick-limbed gnome woman of forty, ruddy wind-chapped skin, oversized ears and unnaturally bright hair, a jaw healed crooked after a break, in oil-stained overalls with brass goggles on the brow and a clockwork gauntlet raised, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-sorcerer-f` — Гном, чародей (женское)

```
a gaunt gnome woman of twenty-five, ruddy wind-chapped skin, oversized ears and unnaturally bright hair, a missing eye under a plain leather patch, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-wizard-f` — Гном, волшебник (женское)

```
a soft and running to fat gnome woman of seventy, sallow skin drawn tight over blunt cheekbones, oversized ears and unnaturally bright hair, a puckered scar across one brow, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

## Гоблин — 6

### `folk-goblin-bard-f` — Гоблин, бард (женское)

```
a scrawny goblin woman of forty-five, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, cropped uneven hair over a shaved scalp, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-champion-f` — Гоблин, чемпион (женское)

```
a heavy-set goblin woman of sixty, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, a broken nose set crooked, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-cleric-f` — Гоблин, жрец (женское)

```
a soft and running to fat goblin woman of forty-five, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, a blotched birthmark across one cheek, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-inventor-f` — Гоблин, изобретатель (женское)  · новый промпт

```
a scrawny goblin woman of thirty-five, dark green skin, huge ears and a wide flat-nosed mouth of small teeth, a chewed ragged ear and a torn nostril, in oil-stained overalls with brass goggles on the brow and a clockwork gauntlet raised, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-sorcerer-f` — Гоблин, чародей (женское)

```
a rangy goblin woman of sixty, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, a puckered scar across one brow, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-wizard-f` — Гоблин, волшебник (женское)

```
a wiry goblin woman of forty, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, a heavy jaw and uneven teeth, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

## Кобольд — 6

### `folk-kobold-bard-m` — Кобольд, бард (мужское)

```
a broad and stocky kobold man of thirty, small reptilian scales, a short snout and blunt horns, cropped uneven hair over a shaved scalp, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-champion-m` — Кобольд, чемпион (мужское)

```
a thickset kobold man of seventy, small reptilian scales, a short snout and blunt horns, cropped uneven hair over a shaved scalp, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-cleric-m` — Кобольд, жрец (мужское)

```
a rangy kobold man of thirty, small reptilian scales, a short snout and blunt horns, a missing eye under a plain leather patch, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-inventor-m` — Кобольд, изобретатель (мужское)  · новый промпт

```
a wiry kobold man of twenty-five, brick-red skin, a short snout and blunt horns, a notched ear and old burn marks, in oil-stained overalls with brass goggles on the brow and a clockwork gauntlet raised, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-sorcerer-m` — Кобольд, чародей (мужское)

```
a heavy-set kobold man of sixty, small reptilian scales, a short snout and blunt horns, sunken eyes over dark hollows, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-wizard-m` — Кобольд, волшебник (мужское)

```
a scrawny kobold man of fifty, small reptilian scales, a short snout and blunt horns, cropped uneven hair over a shaved scalp, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

## Леший — 7

### `folk-leshy-barbarian-f` — Леший, варвар (женское)  · новый промпт

```
a thickset leshy woman of forty, a broad fungal cap over a knotted wooden face, pale gills beneath, a heavy jaw and uneven teeth, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-druid-f` — Леший, друид (женское)  · новый промпт

```
a stooped leshy woman past seventy, a head of woven vines and dry leaves, moss growing along the jaw, deep crow's feet, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-fighter-f` — Леший, воин (женское)  · новый промпт

```
a broad and stocky leshy woman of fifty, a head of woven vines and dry leaves, moss growing along the jaw, a jaw healed crooked after a break, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-inventor-f` — Леший, изобретатель (женское)  · новый промпт

```
a squat and thick-limbed leshy woman of fifty-five, a head of woven vines and dry leaves, moss growing along the jaw, a broken nose set crooked, in oil-stained overalls with brass goggles on the brow and a clockwork gauntlet raised, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-monk-f` — Леший, монах (женское)  · новый промпт

```
a wiry leshy woman of thirty-five, a carved gourd for a head with glowing slits for eyes and bark-rough skin, a jaw healed crooked after a break, in a plain wrapped tunic with bound forearms, no armour at all, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-ranger-f` — Леший, следопыт (женское)  · новый промпт

```
a lean and sinewy leshy woman of forty-five, a carved gourd for a head with glowing slits for eyes and bark-rough skin, a missing eye under a plain leather patch, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-rogue-f` — Леший, плут (женское)  · новый промпт

```
a scrawny leshy woman of thirty, a broad fungal cap over a knotted wooden face, pale gills beneath, a chewed ragged ear and a torn nostril, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

## Кошка-человек — 6

### `folk-catfolk-barbarian-m` — Кошка-человек, варвар (мужское)  · новый промпт

```
a barrel-chested catfolk man of forty-five, a furred muzzle, slit-pupil eyes and tufted notched ears, a heavy jaw and uneven teeth, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-druid-m` — Кошка-человек, друид (мужское)  · новый промпт

```
a stooped catfolk man past sixty, a furred muzzle, slit-pupil eyes and tufted notched ears, deep crow's feet, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-fighter-m` — Кошка-человек, воин (мужское)  · новый промпт

```
a heavy-set catfolk man of forty, patchy spotted fur, a torn ear and broken whiskers, a jaw healed crooked after a break, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-monk-m` — Кошка-человек, монах (мужское)  · новый промпт

```
a rangy catfolk man of thirty, patchy spotted fur, a torn ear and broken whiskers, a blotched birthmark across one cheek, in a plain wrapped tunic with bound forearms, no armour at all, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-ranger-m` — Кошка-человек, следопыт (мужское)  · новый промпт

```
a lean and sinewy catfolk man of thirty-five, a furred muzzle, slit-pupil eyes and tufted notched ears, a missing eye under a plain leather patch, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-rogue-m` — Кошка-человек, плут (мужское)  · новый промпт

```
a wiry catfolk man of twenty-five, patchy spotted fur, a torn ear and broken whiskers, a chewed ragged ear and a torn nostril, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

## Полуэльф — 6

### `folk-half-elf-barbarian-f` — Полуэльф, варвар (женское)

```
a heavy-set half-elf woman of seventy, ruddy wind-chapped skin, faintly pointed ears and finer bones than a human, a chewed ragged ear and deep crow's feet, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-druid-f` — Полуэльф, друид (женское)

```
a squat and thick-limbed half-elf woman of thirty, sallow skin drawn tight over blunt cheekbones, faintly pointed ears and finer bones than a human, a puckered scar across one brow, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-fighter-f` — Полуэльф, воин (женское)

```
a broad and stocky half-elf woman of seventy, ruddy wind-chapped skin, faintly pointed ears and finer bones than a human, cropped uneven hair over a shaved scalp, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-monk-f` — Полуэльф, монах (женское)

```
a heavy-set half-elf woman of thirty-five, dark skin scarred by old pox, faintly pointed ears and finer bones than a human, a broken nose set crooked, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-ranger-f` — Полуэльф, следопыт (женское)

```
a heavy-set half-elf woman of fifty, weather-worn skin, faintly pointed ears and finer bones than a human, cropped uneven hair over a shaved scalp, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-rogue-f` — Полуэльф, плут (женское)

```
a squat and thick-limbed half-elf woman of sixty, sunburnt freckled skin, faintly pointed ears and finer bones than a human, a heavy jaw and uneven teeth, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

## Полуорк — 6

### `folk-half-orc-bard-m` — Полуорк, бард (мужское)

```
a heavy-set half-orc man of sixty, ruddy wind-chapped skin, grey-green skin and a heavy jaw with small lower tusks, sunken eyes over dark hollows, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-champion-m` — Полуорк, чемпион (мужское)

```
a thickset half-orc man of forty, sallow skin drawn tight over blunt cheekbones, grey-green skin and a heavy jaw with small lower tusks, a blotched birthmark across one cheek, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-cleric-m` — Полуорк, жрец (мужское)

```
a scrawny half-orc man past sixty, weather-worn skin, grey-green skin and a heavy jaw with small lower tusks, sunken eyes over dark hollows, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-inventor-m` — Полуорк, изобретатель (мужское)  · новый промпт

```
a thickset half-orc man of forty-eight, grey-green skin and a heavy jaw with small lower tusks, a broken nose set crooked, in oil-stained overalls with brass goggles on the brow and a clockwork gauntlet raised, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-sorcerer-m` — Полуорк, чародей (мужское)

```
a squat and thick-limbed half-orc man of thirty-five, sunburnt freckled skin, grey-green skin and a heavy jaw with small lower tusks, a broken nose set crooked, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-wizard-m` — Полуорк, волшебник (мужское)

```
a wiry half-orc man of thirty, weather-worn skin, grey-green skin and a heavy jaw with small lower tusks, cropped uneven hair over a shaved scalp, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

## Аасимар — 6

### `folk-aasimar-bard-f` — Аасимар, бард (женское)

```
a soft and running to fat aasimar woman of seventy, sunburnt freckled skin, faintly luminous skin and metallic-gold irises, a puckered scar across one brow, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-champion-f` — Аасимар, чемпион (женское)

```
a scrawny aasimar woman past sixty, ruddy wind-chapped skin, faintly luminous skin and metallic-gold irises, a heavy jaw and uneven teeth, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-cleric-f` — Аасимар, жрец (женское)

```
a gaunt aasimar woman of twenty-five, dark skin scarred by old pox, faintly luminous skin and metallic-gold irises, a chewed ragged ear and deep crow's feet, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-inventor-f` — Аасимар, изобретатель (женское)  · новый промпт

```
a lean and sinewy aasimar woman of thirty, faintly luminous skin and metallic-gold irises, a blotched birthmark across one cheek, in oil-stained overalls with brass goggles on the brow and a clockwork gauntlet raised, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-sorcerer-f` — Аасимар, чародей (женское)

```
a soft and running to fat aasimar woman of seventy, sallow skin drawn tight over blunt cheekbones, faintly luminous skin and metallic-gold irises, a missing eye under a plain leather patch, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-wizard-f` — Аасимар, волшебник (женское)

```
a wiry aasimar woman of seventy, ruddy wind-chapped skin, faintly luminous skin and metallic-gold irises, cropped uneven hair over a shaved scalp, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

## Тифлинг — 6

### `folk-tiefling-barbarian-f` — Тифлинг, варвар (женское)

```
a heavy-set tiefling woman of thirty, sunburnt freckled skin, ash-red skin, curling horns and solid dark eyes, a broken nose set crooked, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-druid-f` — Тифлинг, друид (женское)

```
a scrawny tiefling woman of fifty, sallow skin drawn tight over blunt cheekbones, ash-red skin, curling horns and solid dark eyes, a missing eye under a plain leather patch, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-fighter-f` — Тифлинг, воин (женское)

```
a stooped tiefling woman past sixty, weather-worn skin, ash-red skin, curling horns and solid dark eyes, a puckered scar across one brow, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-monk-f` — Тифлинг, монах (женское)

```
a thickset tiefling woman of forty, dark skin scarred by old pox, ash-red skin, curling horns and solid dark eyes, a chewed ragged ear and deep crow's feet, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-ranger-f` — Тифлинг, следопыт (женское)

```
a gaunt tiefling woman of sixty, dark skin scarred by old pox, ash-red skin, curling horns and solid dark eyes, cropped uneven hair over a shaved scalp, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-rogue-f` — Тифлинг, плут (женское)

```
a broad and stocky tiefling woman of thirty, pallid skin with visible veins, ash-red skin, curling horns and solid dark eyes, a puckered scar across one brow, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```
