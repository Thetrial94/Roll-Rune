# Промпты фишек: раса и класс

Каждое сочетание расы и класса из справочника — 132 портрета. Годятся с обеих
сторон стола: эльф-плут может быть и персонажем игрока, и тем, кто вырезал
караван на прошлой неделе.

Правила те же, что в основном файле (docs/TOKEN-PROMPTS.md): портрет по грудь,
взгляд на зрителя, читаемость в мелком размере. И то же лекарство от красоты —
возраст числом, сложение, приметы лица. Люди здесь разные намеренно: где-то
пожилая грузная жрица, где-то тощий юнец с кинжалом, — иначе вышло бы сто
тридцать два одинаковых героя.

Выражение подобрано под ремесло: воин и варвар рычат, плут и волшебник смотрят
холодно. Плут, орущий с открытым ртом, выглядел бы нелепо.

В отрицательный промпт добавьте: `beautiful, handsome, chiseled jaw, symmetrical
face, heroic, airbrushed, glossy highlights, concept art, artstation, cinematic
lighting`. Если сервис умеет стилизацию (в Midjourney это `--s`), ставьте её в
минимум и добавляйте `--style raw`: именно она выравнивает лица в красивые.

## Имена файлов

Складывать в ту же папку `tokens`, имя файла — ключ из заголовка:
`folk-elf-rogue.png`, `folk-half-orc-barbarian.png`. Программа сама подставит
название вида «Эльф, плут» в выбор портрета — отдельно ничего прописывать не
нужно.

## С чего начать

Ста тридцати двух генераций за раз никто не выдержит. Разумный первый заход —
четыре класса, которые чаще всего оказываются по ту сторону стола: воин, плут,
жрец, волшебник. Это сорок восемь портретов, и ими закрывается почти любая
стычка с разумным противником. Следопыт, варвар и чародей — вторым заходом,
остальное по мере надобности.

---


## Люди

### `folk-human-fighter` — Человек, воин

```
a heavy-set human man of fifty, weather-worn skin and a heavy brow, a broken nose set crooked, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-wizard` — Человек, волшебник

```
a stooped human woman of sixty-five, sunburnt freckled skin and a wide flat nose, a chewed ragged ear and deep crow's feet, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-rogue` — Человек, плут

```
a thickset human man of fifty-five, sallow skin drawn tight over blunt cheekbones, a broken nose set crooked, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-cleric` — Человек, жрец

```
a broad and stocky human woman of forty, weather-worn skin and a heavy brow, a chewed ragged ear and deep crow's feet, in embroidered vestments with a heavy holy symbol hanging on a chain, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-ranger` — Человек, следопыт

```
a wiry human man of thirty-five, sunburnt freckled skin and a wide flat nose, a broken nose set crooked, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-champion` — Человек, чемпион

```
a scrawny human woman of thirty, sallow skin drawn tight over blunt cheekbones, a chewed ragged ear and deep crow's feet, in polished plate with a winged crest and the edge of a shield at the shoulder, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-barbarian` — Человек, варвар

```
a soft and running to fat human man past sixty, weather-worn skin and a heavy brow, a broken nose set crooked, with war paint smeared across the face and a wolf pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-bard` — Человек, бард

```
a gaunt human woman of forty-eight, sunburnt freckled skin and a wide flat nose, a chewed ragged ear and deep crow's feet, in a battered feathered hat and an embroidered coat, the neck of a lute rising past the shoulder, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-monk` — Человек, монах

```
a barrel-chested human man of forty-five, sallow skin drawn tight over blunt cheekbones, a broken nose set crooked, in a sleeveless robe with wrapped forearms and a knotted rope belt, one fist raised in a ready stance, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-sorcerer` — Человек, чародей

```
a lean and sinewy human woman of twenty-five, weather-worn skin and a heavy brow, a chewed ragged ear and deep crow's feet, in a loose flowing collar, faint glowing veins at the temple and sparks drifting from unkempt hair, with a fixed unblinking look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-druid` — Человек, друид

```
a heavy-set human man of fifty, sunburnt freckled skin and a wide flat nose, a broken nose set crooked, in bark-brown robes with antlers and moss woven into matted hair, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Эльфы

### `folk-elf-fighter` — Эльф, воин

```
a stooped elf woman of sixty-five, long swept-back pointed ears and sharp angular features, a chewed ragged ear and deep crow's feet, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-wizard` — Эльф, волшебник

```
a thickset elf man of fifty-five, notched pointed ears and a narrow beak of a nose, a broken nose set crooked, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, narrowing the eyes in cold contempt, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-rogue` — Эльф, плут

```
a broad and stocky elf woman of forty, pointed ears and papery skin over knife-edge cheekbones, a chewed ragged ear and deep crow's feet, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a fixed unblinking look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-cleric` — Эльф, жрец

```
a wiry elf man of thirty-five, long swept-back pointed ears and sharp angular features, a broken nose set crooked, in embroidered vestments with a heavy holy symbol hanging on a chain, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-ranger` — Эльф, следопыт

```
a scrawny elf woman of thirty, notched pointed ears and a narrow beak of a nose, a chewed ragged ear and deep crow's feet, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-champion` — Эльф, чемпион

```
a soft and running to fat elf man past sixty, pointed ears and papery skin over knife-edge cheekbones, a broken nose set crooked, in polished plate with a winged crest and the edge of a shield at the shoulder, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-barbarian` — Эльф, варвар

```
a gaunt elf woman of forty-eight, long swept-back pointed ears and sharp angular features, a chewed ragged ear and deep crow's feet, with war paint smeared across the face and a wolf pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-bard` — Эльф, бард

```
a barrel-chested elf man of forty-five, notched pointed ears and a narrow beak of a nose, a broken nose set crooked, in a battered feathered hat and an embroidered coat, the neck of a lute rising past the shoulder, with a fixed unblinking look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-monk` — Эльф, монах

```
a lean and sinewy elf woman of twenty-five, pointed ears and papery skin over knife-edge cheekbones, a chewed ragged ear and deep crow's feet, in a sleeveless robe with wrapped forearms and a knotted rope belt, one fist raised in a ready stance, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-sorcerer` — Эльф, чародей

```
a heavy-set elf man of fifty, long swept-back pointed ears and sharp angular features, a broken nose set crooked, in a loose flowing collar, faint glowing veins at the temple and sparks drifting from unkempt hair, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-druid` — Эльф, друид

```
a stooped elf woman of sixty-five, notched pointed ears and a narrow beak of a nose, a chewed ragged ear and deep crow's feet, in bark-brown robes with antlers and moss woven into matted hair, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Дварфы

### `folk-dwarf-fighter` — Дварф, воин

```
a thickset dwarf man of fifty-five, a broad flattened nose and a thick braided beard clasped in iron rings, a broken nose set crooked, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-wizard` — Дварф, волшебник

```
a broad and stocky dwarf woman of forty, a bulbous nose webbed with broken veins and a bristling beard, a chewed ragged ear and deep crow's feet, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-rogue` — Дварф, плут

```
a wiry dwarf man of thirty-five, heavy brows, a jutting beard and a bald sunburnt crown, a broken nose set crooked, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-cleric` — Дварф, жрец

```
a scrawny dwarf woman of thirty, a broad flattened nose and a thick braided beard clasped in iron rings, a chewed ragged ear and deep crow's feet, in embroidered vestments with a heavy holy symbol hanging on a chain, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-ranger` — Дварф, следопыт

```
a soft and running to fat dwarf man past sixty, a bulbous nose webbed with broken veins and a bristling beard, a broken nose set crooked, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-champion` — Дварф, чемпион

```
a gaunt dwarf woman of forty-eight, heavy brows, a jutting beard and a bald sunburnt crown, a chewed ragged ear and deep crow's feet, in polished plate with a winged crest and the edge of a shield at the shoulder, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-barbarian` — Дварф, варвар

```
a barrel-chested dwarf man of forty-five, a broad flattened nose and a thick braided beard clasped in iron rings, a broken nose set crooked, with war paint smeared across the face and a wolf pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-bard` — Дварф, бард

```
a lean and sinewy dwarf woman of twenty-five, a bulbous nose webbed with broken veins and a bristling beard, a chewed ragged ear and deep crow's feet, in a battered feathered hat and an embroidered coat, the neck of a lute rising past the shoulder, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-monk` — Дварф, монах

```
a heavy-set dwarf man of fifty, heavy brows, a jutting beard and a bald sunburnt crown, a broken nose set crooked, in a sleeveless robe with wrapped forearms and a knotted rope belt, one fist raised in a ready stance, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-sorcerer` — Дварф, чародей

```
a stooped dwarf woman of sixty-five, a broad flattened nose and a thick braided beard clasped in iron rings, a chewed ragged ear and deep crow's feet, in a loose flowing collar, faint glowing veins at the temple and sparks drifting from unkempt hair, narrowing the eyes in cold contempt, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-druid` — Дварф, друид

```
a thickset dwarf man of fifty-five, a bulbous nose webbed with broken veins and a bristling beard, a broken nose set crooked, in bark-brown robes with antlers and moss woven into matted hair, with a fixed unblinking look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Полурослики

### `folk-halfling-fighter` — Полурослик, воин

```
a broad and stocky halfling woman of forty, round cheeks, oversized brown eyes and unruly curls, a chewed ragged ear and deep crow's feet, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-wizard` — Полурослик, волшебник

```
a wiry halfling man of thirty-five, a button nose, jug ears and thinning grey curls, a broken nose set crooked, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-rogue` — Полурослик, плут

```
a scrawny halfling woman of thirty, chubby cheeks, a gap between the front teeth and sunburnt ears, a chewed ragged ear and deep crow's feet, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, narrowing the eyes in cold contempt, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-cleric` — Полурослик, жрец

```
a soft and running to fat halfling man past sixty, round cheeks, oversized brown eyes and unruly curls, a broken nose set crooked, in embroidered vestments with a heavy holy symbol hanging on a chain, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-ranger` — Полурослик, следопыт

```
a gaunt halfling woman of forty-eight, a button nose, jug ears and thinning grey curls, a chewed ragged ear and deep crow's feet, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-champion` — Полурослик, чемпион

```
a barrel-chested halfling man of forty-five, chubby cheeks, a gap between the front teeth and sunburnt ears, a broken nose set crooked, in polished plate with a winged crest and the edge of a shield at the shoulder, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-barbarian` — Полурослик, варвар

```
a lean and sinewy halfling woman of twenty-five, round cheeks, oversized brown eyes and unruly curls, a chewed ragged ear and deep crow's feet, with war paint smeared across the face and a wolf pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-bard` — Полурослик, бард

```
a heavy-set halfling man of fifty, a button nose, jug ears and thinning grey curls, a broken nose set crooked, in a battered feathered hat and an embroidered coat, the neck of a lute rising past the shoulder, narrowing the eyes in cold contempt, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-monk` — Полурослик, монах

```
a stooped halfling woman of sixty-five, chubby cheeks, a gap between the front teeth and sunburnt ears, a chewed ragged ear and deep crow's feet, in a sleeveless robe with wrapped forearms and a knotted rope belt, one fist raised in a ready stance, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-sorcerer` — Полурослик, чародей

```
a thickset halfling man of fifty-five, round cheeks, oversized brown eyes and unruly curls, a broken nose set crooked, in a loose flowing collar, faint glowing veins at the temple and sparks drifting from unkempt hair, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-druid` — Полурослик, друид

```
a broad and stocky halfling woman of forty, a button nose, jug ears and thinning grey curls, a chewed ragged ear and deep crow's feet, in bark-brown robes with antlers and moss woven into matted hair, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Полуорки

### `folk-half-orc-fighter` — Полуорк, воин

```
a wiry half-orc man of thirty-five, green-grey skin, a heavy jaw and small crooked lower tusks, a broken nose set crooked, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-wizard` — Полуорк, волшебник

```
a scrawny half-orc woman of thirty, olive skin, a broken tusk and a slab of a jaw, a chewed ragged ear and deep crow's feet, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a fixed unblinking look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-rogue` — Полуорк, плут

```
a soft and running to fat half-orc man past sixty, grey-green skin, a jutting underbite and thick corded neck, a broken nose set crooked, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-cleric` — Полуорк, жрец

```
a gaunt half-orc woman of forty-eight, green-grey skin, a heavy jaw and small crooked lower tusks, a chewed ragged ear and deep crow's feet, in embroidered vestments with a heavy holy symbol hanging on a chain, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-ranger` — Полуорк, следопыт

```
a barrel-chested half-orc man of forty-five, olive skin, a broken tusk and a slab of a jaw, a broken nose set crooked, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-champion` — Полуорк, чемпион

```
a lean and sinewy half-orc woman of twenty-five, grey-green skin, a jutting underbite and thick corded neck, a chewed ragged ear and deep crow's feet, in polished plate with a winged crest and the edge of a shield at the shoulder, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-barbarian` — Полуорк, варвар

```
a heavy-set half-orc man of fifty, green-grey skin, a heavy jaw and small crooked lower tusks, a broken nose set crooked, with war paint smeared across the face and a wolf pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-bard` — Полуорк, бард

```
a stooped half-orc woman of sixty-five, olive skin, a broken tusk and a slab of a jaw, a chewed ragged ear and deep crow's feet, in a battered feathered hat and an embroidered coat, the neck of a lute rising past the shoulder, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-monk` — Полуорк, монах

```
a thickset half-orc man of fifty-five, grey-green skin, a jutting underbite and thick corded neck, a broken nose set crooked, in a sleeveless robe with wrapped forearms and a knotted rope belt, one fist raised in a ready stance, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-sorcerer` — Полуорк, чародей

```
a broad and stocky half-orc woman of forty, green-grey skin, a heavy jaw and small crooked lower tusks, a chewed ragged ear and deep crow's feet, in a loose flowing collar, faint glowing veins at the temple and sparks drifting from unkempt hair, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-druid` — Полуорк, друид

```
a wiry half-orc man of thirty-five, olive skin, a broken tusk and a slab of a jaw, a broken nose set crooked, in bark-brown robes with antlers and moss woven into matted hair, narrowing the eyes in cold contempt, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Гномы

### `folk-gnome-fighter` — Гном, воин

```
a scrawny gnome woman of thirty, a huge bulbous nose, oversized ears and wild faded blue hair, a chewed ragged ear and deep crow's feet, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-wizard` — Гном, волшебник

```
a soft and running to fat gnome man past sixty, a long nose, deep wrinkles and wispy pink hair standing on end, a broken nose set crooked, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-rogue` — Гном, плут

```
a gaunt gnome woman of forty-eight, an enormous nose, bushy brows and a shock of green hair, a chewed ragged ear and deep crow's feet, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-cleric` — Гном, жрец

```
a barrel-chested gnome man of forty-five, a huge bulbous nose, oversized ears and wild faded blue hair, a broken nose set crooked, in embroidered vestments with a heavy holy symbol hanging on a chain, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-ranger` — Гном, следопыт

```
a lean and sinewy gnome woman of twenty-five, a long nose, deep wrinkles and wispy pink hair standing on end, a chewed ragged ear and deep crow's feet, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-champion` — Гном, чемпион

```
a heavy-set gnome man of fifty, an enormous nose, bushy brows and a shock of green hair, a broken nose set crooked, in polished plate with a winged crest and the edge of a shield at the shoulder, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-barbarian` — Гном, варвар

```
a stooped gnome woman of sixty-five, a huge bulbous nose, oversized ears and wild faded blue hair, a chewed ragged ear and deep crow's feet, with war paint smeared across the face and a wolf pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-bard` — Гном, бард

```
a thickset gnome man of fifty-five, a long nose, deep wrinkles and wispy pink hair standing on end, a broken nose set crooked, in a battered feathered hat and an embroidered coat, the neck of a lute rising past the shoulder, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-monk` — Гном, монах

```
a broad and stocky gnome woman of forty, an enormous nose, bushy brows and a shock of green hair, a chewed ragged ear and deep crow's feet, in a sleeveless robe with wrapped forearms and a knotted rope belt, one fist raised in a ready stance, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-sorcerer` — Гном, чародей

```
a wiry gnome man of thirty-five, a huge bulbous nose, oversized ears and wild faded blue hair, a broken nose set crooked, in a loose flowing collar, faint glowing veins at the temple and sparks drifting from unkempt hair, with a fixed unblinking look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-druid` — Гном, друид

```
a scrawny gnome woman of thirty, a long nose, deep wrinkles and wispy pink hair standing on end, a chewed ragged ear and deep crow's feet, in bark-brown robes with antlers and moss woven into matted hair, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Полуэльфы

### `folk-half-elf-fighter` — Полуэльф, воин

```
a soft and running to fat half-elf man past sixty, faintly pointed uneven ears and blunt human features, a broken nose set crooked, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-wizard` — Полуэльф, волшебник

```
a gaunt half-elf woman of forty-eight, slightly pointed ears, a crooked nose and human-heavy jaw, a chewed ragged ear and deep crow's feet, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, narrowing the eyes in cold contempt, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-rogue` — Полуэльф, плут

```
a barrel-chested half-elf man of forty-five, faintly pointed ears and a plain broad face, a broken nose set crooked, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a fixed unblinking look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-cleric` — Полуэльф, жрец

```
a lean and sinewy half-elf woman of twenty-five, faintly pointed uneven ears and blunt human features, a chewed ragged ear and deep crow's feet, in embroidered vestments with a heavy holy symbol hanging on a chain, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-ranger` — Полуэльф, следопыт

```
a heavy-set half-elf man of fifty, slightly pointed ears, a crooked nose and human-heavy jaw, a broken nose set crooked, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-champion` — Полуэльф, чемпион

```
a stooped half-elf woman of sixty-five, faintly pointed ears and a plain broad face, a chewed ragged ear and deep crow's feet, in polished plate with a winged crest and the edge of a shield at the shoulder, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-barbarian` — Полуэльф, варвар

```
a thickset half-elf man of fifty-five, faintly pointed uneven ears and blunt human features, a broken nose set crooked, with war paint smeared across the face and a wolf pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-bard` — Полуэльф, бард

```
a broad and stocky half-elf woman of forty, slightly pointed ears, a crooked nose and human-heavy jaw, a chewed ragged ear and deep crow's feet, in a battered feathered hat and an embroidered coat, the neck of a lute rising past the shoulder, with a fixed unblinking look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-monk` — Полуэльф, монах

```
a wiry half-elf man of thirty-five, faintly pointed ears and a plain broad face, a broken nose set crooked, in a sleeveless robe with wrapped forearms and a knotted rope belt, one fist raised in a ready stance, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-sorcerer` — Полуэльф, чародей

```
a scrawny half-elf woman of thirty, faintly pointed uneven ears and blunt human features, a chewed ragged ear and deep crow's feet, in a loose flowing collar, faint glowing veins at the temple and sparks drifting from unkempt hair, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-druid` — Полуэльф, друид

```
a soft and running to fat half-elf man past sixty, slightly pointed ears, a crooked nose and human-heavy jaw, a broken nose set crooked, in bark-brown robes with antlers and moss woven into matted hair, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Аазимары

### `folk-aasimar-fighter` — Аазимар, воин

```
a gaunt aasimar woman of forty-eight, luminous golden eyes and a faint halo of warm light behind the head, a chewed ragged ear and deep crow's feet, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-wizard` — Аазимар, волшебник

```
a barrel-chested aasimar man of forty-five, pale metallic skin, golden eyes and a thin ring of light at the temple, a broken nose set crooked, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-rogue` — Аазимар, плут

```
a lean and sinewy aasimar woman of twenty-five, solid gold eyes without pupils and a faint glow along the jaw, a chewed ragged ear and deep crow's feet, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-cleric` — Аазимар, жрец

```
a heavy-set aasimar man of fifty, luminous golden eyes and a faint halo of warm light behind the head, a broken nose set crooked, in embroidered vestments with a heavy holy symbol hanging on a chain, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-ranger` — Аазимар, следопыт

```
a stooped aasimar woman of sixty-five, pale metallic skin, golden eyes and a thin ring of light at the temple, a chewed ragged ear and deep crow's feet, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-champion` — Аазимар, чемпион

```
a thickset aasimar man of fifty-five, solid gold eyes without pupils and a faint glow along the jaw, a broken nose set crooked, in polished plate with a winged crest and the edge of a shield at the shoulder, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-barbarian` — Аазимар, варвар

```
a broad and stocky aasimar woman of forty, luminous golden eyes and a faint halo of warm light behind the head, a chewed ragged ear and deep crow's feet, with war paint smeared across the face and a wolf pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-bard` — Аазимар, бард

```
a wiry aasimar man of thirty-five, pale metallic skin, golden eyes and a thin ring of light at the temple, a broken nose set crooked, in a battered feathered hat and an embroidered coat, the neck of a lute rising past the shoulder, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-monk` — Аазимар, монах

```
a scrawny aasimar woman of thirty, solid gold eyes without pupils and a faint glow along the jaw, a chewed ragged ear and deep crow's feet, in a sleeveless robe with wrapped forearms and a knotted rope belt, one fist raised in a ready stance, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-sorcerer` — Аазимар, чародей

```
a soft and running to fat aasimar man past sixty, luminous golden eyes and a faint halo of warm light behind the head, a broken nose set crooked, in a loose flowing collar, faint glowing veins at the temple and sparks drifting from unkempt hair, narrowing the eyes in cold contempt, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-druid` — Аазимар, друид

```
a gaunt aasimar woman of forty-eight, pale metallic skin, golden eyes and a thin ring of light at the temple, a chewed ragged ear and deep crow's feet, in bark-brown robes with antlers and moss woven into matted hair, with a fixed unblinking look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Тифлинги

### `folk-tiefling-fighter` — Тифлинг, воин

```
a barrel-chested tiefling man of forty-five, curved dark horns, dull red skin and solid amber eyes, a broken nose set crooked, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-wizard` — Тифлинг, волшебник

```
a lean and sinewy tiefling woman of twenty-five, one horn broken short, scaly patches at the temples and black eyes, a chewed ragged ear and deep crow's feet, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-rogue` — Тифлинг, плут

```
a heavy-set tiefling man of fifty, swept-back ridged horns, ashen red skin and a forked scar on the cheek, a broken nose set crooked, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, narrowing the eyes in cold contempt, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-cleric` — Тифлинг, жрец

```
a stooped tiefling woman of sixty-five, curved dark horns, dull red skin and solid amber eyes, a chewed ragged ear and deep crow's feet, in embroidered vestments with a heavy holy symbol hanging on a chain, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-ranger` — Тифлинг, следопыт

```
a thickset tiefling man of fifty-five, one horn broken short, scaly patches at the temples and black eyes, a broken nose set crooked, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-champion` — Тифлинг, чемпион

```
a broad and stocky tiefling woman of forty, swept-back ridged horns, ashen red skin and a forked scar on the cheek, a chewed ragged ear and deep crow's feet, in polished plate with a winged crest and the edge of a shield at the shoulder, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-barbarian` — Тифлинг, варвар

```
a wiry tiefling man of thirty-five, curved dark horns, dull red skin and solid amber eyes, a broken nose set crooked, with war paint smeared across the face and a wolf pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-bard` — Тифлинг, бард

```
a scrawny tiefling woman of thirty, one horn broken short, scaly patches at the temples and black eyes, a chewed ragged ear and deep crow's feet, in a battered feathered hat and an embroidered coat, the neck of a lute rising past the shoulder, narrowing the eyes in cold contempt, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-monk` — Тифлинг, монах

```
a soft and running to fat tiefling man past sixty, swept-back ridged horns, ashen red skin and a forked scar on the cheek, a broken nose set crooked, in a sleeveless robe with wrapped forearms and a knotted rope belt, one fist raised in a ready stance, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-sorcerer` — Тифлинг, чародей

```
a gaunt tiefling woman of forty-eight, curved dark horns, dull red skin and solid amber eyes, a chewed ragged ear and deep crow's feet, in a loose flowing collar, faint glowing veins at the temple and sparks drifting from unkempt hair, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-druid` — Тифлинг, друид

```
a barrel-chested tiefling man of forty-five, one horn broken short, scaly patches at the temples and black eyes, a broken nose set crooked, in bark-brown robes with antlers and moss woven into matted hair, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Кошки-люди

### `folk-catfolk-fighter` — Кошка-человек, воин

```
a lean and sinewy catfolk woman of twenty-five, a furred muzzle, slit-pupil eyes and tufted notched ears, a chewed ragged ear and a torn nostril, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-wizard` — Кошка-человек, волшебник

```
a heavy-set catfolk man of fifty, patchy spotted fur, a torn ear and broken whiskers, a jaw healed crooked after a break, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a fixed unblinking look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-rogue` — Кошка-человек, плут

```
a stooped catfolk woman of sixty-five, striped fur, amber slit eyes and a scarred muzzle, a chewed ragged ear and a torn nostril, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-cleric` — Кошка-человек, жрец

```
a thickset catfolk man of fifty-five, a furred muzzle, slit-pupil eyes and tufted notched ears, a jaw healed crooked after a break, in embroidered vestments with a heavy holy symbol hanging on a chain, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-ranger` — Кошка-человек, следопыт

```
a broad and stocky catfolk woman of forty, patchy spotted fur, a torn ear and broken whiskers, a chewed ragged ear and a torn nostril, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-champion` — Кошка-человек, чемпион

```
a wiry catfolk man of thirty-five, striped fur, amber slit eyes and a scarred muzzle, a jaw healed crooked after a break, in polished plate with a winged crest and the edge of a shield at the shoulder, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-barbarian` — Кошка-человек, варвар

```
a scrawny catfolk woman of thirty, a furred muzzle, slit-pupil eyes and tufted notched ears, a chewed ragged ear and a torn nostril, with war paint smeared across the face and a wolf pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-bard` — Кошка-человек, бард

```
a soft and running to fat catfolk man past sixty, patchy spotted fur, a torn ear and broken whiskers, a jaw healed crooked after a break, in a battered feathered hat and an embroidered coat, the neck of a lute rising past the shoulder, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-monk` — Кошка-человек, монах

```
a gaunt catfolk woman of forty-eight, striped fur, amber slit eyes and a scarred muzzle, a chewed ragged ear and a torn nostril, in a sleeveless robe with wrapped forearms and a knotted rope belt, one fist raised in a ready stance, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-sorcerer` — Кошка-человек, чародей

```
a barrel-chested catfolk man of forty-five, a furred muzzle, slit-pupil eyes and tufted notched ears, a jaw healed crooked after a break, in a loose flowing collar, faint glowing veins at the temple and sparks drifting from unkempt hair, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-druid` — Кошка-человек, друид

```
a lean and sinewy catfolk woman of twenty-five, patchy spotted fur, a torn ear and broken whiskers, a chewed ragged ear and a torn nostril, in bark-brown robes with antlers and moss woven into matted hair, narrowing the eyes in cold contempt, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Кобольды

### `folk-kobold-fighter` — Кобольд, воин

```
a heavy-set kobold man of fifty, small dull red scales, a short snout and a crest of bent quills, a jaw healed crooked after a break, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-wizard` — Кобольд, волшебник

```
a stooped kobold woman of sixty-five, chipped green scales, a cracked crest and yellow slit eyes, a chewed ragged ear and a torn nostril, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-rogue` — Кобольд, плут

```
a thickset kobold man of fifty-five, dusty brown scales, a blunt snout and one broken horn, a jaw healed crooked after a break, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-cleric` — Кобольд, жрец

```
a broad and stocky kobold woman of forty, small dull red scales, a short snout and a crest of bent quills, a chewed ragged ear and a torn nostril, in embroidered vestments with a heavy holy symbol hanging on a chain, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-ranger` — Кобольд, следопыт

```
a wiry kobold man of thirty-five, chipped green scales, a cracked crest and yellow slit eyes, a jaw healed crooked after a break, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-champion` — Кобольд, чемпион

```
a scrawny kobold woman of thirty, dusty brown scales, a blunt snout and one broken horn, a chewed ragged ear and a torn nostril, in polished plate with a winged crest and the edge of a shield at the shoulder, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-barbarian` — Кобольд, варвар

```
a soft and running to fat kobold man past sixty, small dull red scales, a short snout and a crest of bent quills, a jaw healed crooked after a break, with war paint smeared across the face and a wolf pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-bard` — Кобольд, бард

```
a gaunt kobold woman of forty-eight, chipped green scales, a cracked crest and yellow slit eyes, a chewed ragged ear and a torn nostril, in a battered feathered hat and an embroidered coat, the neck of a lute rising past the shoulder, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-monk` — Кобольд, монах

```
a barrel-chested kobold man of forty-five, dusty brown scales, a blunt snout and one broken horn, a jaw healed crooked after a break, in a sleeveless robe with wrapped forearms and a knotted rope belt, one fist raised in a ready stance, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-sorcerer` — Кобольд, чародей

```
a lean and sinewy kobold woman of twenty-five, small dull red scales, a short snout and a crest of bent quills, a chewed ragged ear and a torn nostril, in a loose flowing collar, faint glowing veins at the temple and sparks drifting from unkempt hair, with a fixed unblinking look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-druid` — Кобольд, друид

```
a heavy-set kobold man of fifty, chipped green scales, a cracked crest and yellow slit eyes, a jaw healed crooked after a break, in bark-brown robes with antlers and moss woven into matted hair, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Гоблины (играбельная раса)

### `folk-goblin-fighter` — Гоблин, воин

```
a stooped goblin woman of sixty-five, huge ears, a wide toothy mouth and bulging mismatched eyes, a chewed ragged ear and a torn nostril, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-wizard` — Гоблин, волшебник

```
a thickset goblin man of fifty-five, one chewed ear, a warty scalp and a gap-toothed grin, a jaw healed crooked after a break, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, narrowing the eyes in cold contempt, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-rogue` — Гоблин, плут

```
a broad and stocky goblin woman of forty, enormous flapping ears, a snub nose and jaundiced eyes, a chewed ragged ear and a torn nostril, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a fixed unblinking look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-cleric` — Гоблин, жрец

```
a wiry goblin man of thirty-five, huge ears, a wide toothy mouth and bulging mismatched eyes, a jaw healed crooked after a break, in embroidered vestments with a heavy holy symbol hanging on a chain, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-ranger` — Гоблин, следопыт

```
a scrawny goblin woman of thirty, one chewed ear, a warty scalp and a gap-toothed grin, a chewed ragged ear and a torn nostril, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-champion` — Гоблин, чемпион

```
a soft and running to fat goblin man past sixty, enormous flapping ears, a snub nose and jaundiced eyes, a jaw healed crooked after a break, in polished plate with a winged crest and the edge of a shield at the shoulder, shouting with the mouth wide open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-barbarian` — Гоблин, варвар

```
a gaunt goblin woman of forty-eight, huge ears, a wide toothy mouth and bulging mismatched eyes, a chewed ragged ear and a torn nostril, with war paint smeared across the face and a wolf pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-bard` — Гоблин, бард

```
a barrel-chested goblin man of forty-five, one chewed ear, a warty scalp and a gap-toothed grin, a jaw healed crooked after a break, in a battered feathered hat and an embroidered coat, the neck of a lute rising past the shoulder, with a fixed unblinking look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-monk` — Гоблин, монах

```
a lean and sinewy goblin woman of twenty-five, enormous flapping ears, a snub nose and jaundiced eyes, a chewed ragged ear and a torn nostril, in a sleeveless robe with wrapped forearms and a knotted rope belt, one fist raised in a ready stance, with a cold flat stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-sorcerer` — Гоблин, чародей

```
a heavy-set goblin man of fifty, huge ears, a wide toothy mouth and bulging mismatched eyes, a jaw healed crooked after a break, in a loose flowing collar, faint glowing veins at the temple and sparks drifting from unkempt hair, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-druid` — Гоблин, друид

```
a stooped goblin woman of sixty-five, one chewed ear, a warty scalp and a gap-toothed grin, a chewed ragged ear and a torn nostril, in bark-brown robes with antlers and moss woven into matted hair, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```
