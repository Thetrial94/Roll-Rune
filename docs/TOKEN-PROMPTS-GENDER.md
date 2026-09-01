# Промпты фишек: второй пол

Набор лиц смешанный, но у каждого сочетания «народ + ремесло» лицо одно, и пол
у него какой получился. Пол персонажа теперь выбирается при создании и влияет
на подбор лица, поэтому нужен второй проход: на каждое сочетание — лицо
противоположного пола к уже нарисованному.

Здесь ровно 306 промптов, по одному на недостающее лицо: 153 мужских и 153
женских. Какое именно нужно, определено не на глаз, а по промпту, которым
рисовали существующую картинку, — пол каждого старого лица записан в
`site/lib/token-art-gender.ts`.

## Имена файлов

Ключ из заголовка плюс расширение: `folk-elf-ranger-f.png`,
`folk-dwarf-fighter-m.png`. Суффикс `-f` — женское лицо, `-m` — мужское.
Складывать в ту же папку, что и раньше; приложение подхватит их само, отдельно
ничего прописывать не нужно.

## Правила те же

Портрет по грудь, взгляд на зрителя, читаемость в мелком размере. И то же
лекарство от красоты: возраст числом, сложение, приметы лица. Иначе выйдет
триста шесть одинаковых героев.

В отрицательный промпт: `beautiful, handsome, chiseled jaw, symmetrical face,
heroic, airbrushed, glossy highlights, concept art, artstation, cinematic
lighting`. Если сервис умеет стилизацию (в Midjourney это `--s`), ставьте её в
минимум и добавляйте `--style raw`.

## С чего начать

Триста шесть генераций за раз никто не выдержит. Разумный первый заход — те
народы, которыми играют чаще: человек, эльф, дварф, полурослик, гном. Это
восемьдесят пять лиц, и ими закрывается большинство персонажей. Остальное — по
мере надобности: пока лица нет, персонаж получает то, что есть сейчас, ровно
как до этой правки.


---


## Аасимар

### `folk-aasimar-alchemist-m` — Аасимар, алхимик (мужское)

```
a gaunt aasimar man of twenty-five, dark skin scarred by old pox, faintly luminous skin and metallic-gold irises, sunken eyes over dark hollows, in a stained leather apron with bandoliers of glass vials, goggles pushed up on the forehead, with a distracted absorbed look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-bard-f` — Аасимар, бард (женское)

```
a soft and running to fat aasimar woman of seventy, sunburnt freckled skin, faintly luminous skin and metallic-gold irises, a puckered scar across one brow, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-barbarian-m` — Аасимар, варвар (мужское)

```
a stooped aasimar man of fifty, sunburnt freckled skin, faintly luminous skin and metallic-gold irises, a chewed ragged ear and deep crow's feet, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-witch-m` — Аасимар, ведьма (мужское)

```
a thickset aasimar man of fifty, sunburnt freckled skin, faintly luminous skin and metallic-gold irises, a missing eye under a plain leather patch, in a patched shawl over a shapeless dress, a familiar's paw at the collar, with a sour knowing squint, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-fighter-m` — Аасимар, воин (мужское)

```
a thickset aasimar man of fifty-five, dark skin scarred by old pox, faintly luminous skin and metallic-gold irises, a heavy jaw and uneven teeth, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-wizard-f` — Аасимар, волшебник (женское)

```
a wiry aasimar woman of seventy, ruddy wind-chapped skin, faintly luminous skin and metallic-gold irises, cropped uneven hair over a shaved scalp, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-druid-m` — Аасимар, друид (мужское)

```
a heavy-set aasimar man of thirty, dark skin scarred by old pox, faintly luminous skin and metallic-gold irises, a missing eye under a plain leather patch, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-swashbuckler-f` — Аасимар, дуэлянт (женское)

```
a stooped aasimar woman of seventy, weather-worn skin, faintly luminous skin and metallic-gold irises, a chewed ragged ear and deep crow's feet, in a plumed hat and a slashed doublet, a rapier hilt at the shoulder, with a reckless open grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-cleric-f` — Аасимар, жрец (женское)

```
a gaunt aasimar woman of twenty-five, dark skin scarred by old pox, faintly luminous skin and metallic-gold irises, a chewed ragged ear and deep crow's feet, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-inventor-f` — Аасимар, изобретатель (женское)

```
a squat and thick-limbed aasimar woman of fifty-five, pallid skin with visible veins, faintly luminous skin and metallic-gold irises, a blotched birthmark across one cheek, in a canvas coat hung with tools, a brass-and-leather mechanical brace at the shoulder, squinting with one eye narrowed, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-monk-m` — Аасимар, монах (мужское)

```
a soft and running to fat aasimar man of forty-five, ruddy wind-chapped skin, faintly luminous skin and metallic-gold irises, a missing eye under a plain leather patch, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-oracle-m` — Аасимар, оракул (мужское)

```
a scrawny aasimar man of forty-five, weather-worn skin, faintly luminous skin and metallic-gold irises, sunken eyes over dark hollows, in layered mismatched robes, one eye clouded white, a faint glow at the temples, with a fixed, faintly unsettling stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-rogue-m` — Аасимар, плут (мужское)

```
a broad and stocky aasimar man of thirty, pallid skin with visible veins, faintly luminous skin and metallic-gold irises, cropped uneven hair over a shaved scalp, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-investigator-f` — Аасимар, следователь (женское)

```
a wiry aasimar woman of twenty-five, pallid skin with visible veins, faintly luminous skin and metallic-gold irises, a puckered scar across one brow, in a buttoned long coat with a high collar, a magnifying lens on a cord, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-ranger-m` — Аасимар, следопыт (мужское)

```
a soft and running to fat aasimar man of fifty-five, pallid skin with visible veins, faintly luminous skin and metallic-gold irises, sunken eyes over dark hollows, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-sorcerer-f` — Аасимар, чародей (женское)

```
a soft and running to fat aasimar woman of seventy, sallow skin drawn tight over blunt cheekbones, faintly luminous skin and metallic-gold irises, a missing eye under a plain leather patch, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar-champion-f` — Аасимар, чемпион (женское)

```
a scrawny aasimar woman past sixty, ruddy wind-chapped skin, faintly luminous skin and metallic-gold irises, a heavy jaw and uneven teeth, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Гном

### `folk-gnome-alchemist-m` — Гном, алхимик (мужское)

```
a soft and running to fat gnome man past sixty, ruddy wind-chapped skin, oversized ears and unnaturally bright hair, cropped uneven hair over a shaved scalp, in a stained leather apron with bandoliers of glass vials, goggles pushed up on the forehead, with a distracted absorbed look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-bard-f` — Гном, бард (женское)

```
a soft and running to fat gnome woman of forty-five, ruddy wind-chapped skin, oversized ears and unnaturally bright hair, a blotched birthmark across one cheek, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-barbarian-m` — Гном, варвар (мужское)

```
a gaunt gnome man of forty-five, dark skin scarred by old pox, oversized ears and unnaturally bright hair, a chewed ragged ear and deep crow's feet, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-witch-m` — Гном, ведьма (мужское)

```
a scrawny gnome man of forty-five, sunburnt freckled skin, oversized ears and unnaturally bright hair, cropped uneven hair over a shaved scalp, in a patched shawl over a shapeless dress, a familiar's paw at the collar, with a sour knowing squint, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-fighter-m` — Гном, воин (мужское)

```
a heavy-set gnome man past sixty, sunburnt freckled skin, oversized ears and unnaturally bright hair, a missing eye under a plain leather patch, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-wizard-f` — Гном, волшебник (женское)

```
a soft and running to fat gnome woman of seventy, sallow skin drawn tight over blunt cheekbones, oversized ears and unnaturally bright hair, a puckered scar across one brow, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-druid-m` — Гном, друид (мужское)

```
a soft and running to fat gnome man of fifty-five, sunburnt freckled skin, oversized ears and unnaturally bright hair, a puckered scar across one brow, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-swashbuckler-f` — Гном, дуэлянт (женское)

```
a gaunt gnome woman of fifty-five, dark skin scarred by old pox, oversized ears and unnaturally bright hair, sunken eyes over dark hollows, in a plumed hat and a slashed doublet, a rapier hilt at the shoulder, with a reckless open grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-cleric-f` — Гном, жрец (женское)

```
a squat and thick-limbed gnome woman of fifty-five, dark skin scarred by old pox, oversized ears and unnaturally bright hair, a heavy jaw and uneven teeth, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-inventor-f` — Гном, изобретатель (женское)

```
a heavy-set gnome woman of forty, dark skin scarred by old pox, oversized ears and unnaturally bright hair, a chewed ragged ear and deep crow's feet, in a canvas coat hung with tools, a brass-and-leather mechanical brace at the shoulder, squinting with one eye narrowed, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-monk-m` — Гном, монах (мужское)

```
a thickset gnome man of sixty, weather-worn skin, oversized ears and unnaturally bright hair, cropped uneven hair over a shaved scalp, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-oracle-m` — Гном, оракул (мужское)

```
a soft and running to fat gnome man of thirty, dark skin scarred by old pox, oversized ears and unnaturally bright hair, a chewed ragged ear and deep crow's feet, in layered mismatched robes, one eye clouded white, a faint glow at the temples, with a fixed, faintly unsettling stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-rogue-m` — Гном, плут (мужское)

```
a gaunt gnome man of seventy, pallid skin with visible veins, oversized ears and unnaturally bright hair, a missing eye under a plain leather patch, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-investigator-f` — Гном, следователь (женское)

```
a soft and running to fat gnome woman of fifty-five, sallow skin drawn tight over blunt cheekbones, oversized ears and unnaturally bright hair, a puckered scar across one brow, in a buttoned long coat with a high collar, a magnifying lens on a cord, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-ranger-m` — Гном, следопыт (мужское)

```
a gaunt gnome man of sixty, dark skin scarred by old pox, oversized ears and unnaturally bright hair, cropped uneven hair over a shaved scalp, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-sorcerer-f` — Гном, чародей (женское)

```
a gaunt gnome woman of twenty-five, ruddy wind-chapped skin, oversized ears and unnaturally bright hair, a missing eye under a plain leather patch, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome-champion-f` — Гном, чемпион (женское)

```
a broad and stocky gnome woman past sixty, weather-worn skin, oversized ears and unnaturally bright hair, a blotched birthmark across one cheek, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Гоблин

### `folk-goblin-alchemist-m` — Гоблин, алхимик (мужское)

```
a wiry goblin man of thirty-five, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, a broken nose set crooked, in a stained leather apron with bandoliers of glass vials, goggles pushed up on the forehead, with a distracted absorbed look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-bard-f` — Гоблин, бард (женское)

```
a scrawny goblin woman of forty-five, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, cropped uneven hair over a shaved scalp, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-barbarian-m` — Гоблин, варвар (мужское)

```
a gaunt goblin man of forty-five, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, sunken eyes over dark hollows, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-witch-m` — Гоблин, ведьма (мужское)

```
a scrawny goblin man of forty-five, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, a missing eye under a plain leather patch, in a patched shawl over a shapeless dress, a familiar's paw at the collar, with a sour knowing squint, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-fighter-m` — Гоблин, воин (мужское)

```
a broad and stocky goblin man of fifty, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, a blotched birthmark across one cheek, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-wizard-f` — Гоблин, волшебник (женское)

```
a wiry goblin woman of forty, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, a heavy jaw and uneven teeth, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-druid-m` — Гоблин, друид (мужское)

```
a broad and stocky goblin man of forty, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, a missing eye under a plain leather patch, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-swashbuckler-f` — Гоблин, дуэлянт (женское)

```
a scrawny goblin woman of fifty-five, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, a missing eye under a plain leather patch, in a plumed hat and a slashed doublet, a rapier hilt at the shoulder, with a reckless open grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-cleric-f` — Гоблин, жрец (женское)

```
a soft and running to fat goblin woman of forty-five, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, a blotched birthmark across one cheek, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-inventor-f` — Гоблин, изобретатель (женское)

```
a heavy-set goblin woman of sixty, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, a chewed ragged ear and deep crow's feet, in a canvas coat hung with tools, a brass-and-leather mechanical brace at the shoulder, squinting with one eye narrowed, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-monk-m` — Гоблин, монах (мужское)

```
a heavy-set goblin man of fifty, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, cropped uneven hair over a shaved scalp, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-oracle-m` — Гоблин, оракул (мужское)

```
a thickset goblin man of seventy, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, sunken eyes over dark hollows, in layered mismatched robes, one eye clouded white, a faint glow at the temples, with a fixed, faintly unsettling stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-rogue-m` — Гоблин, плут (мужское)

```
a scrawny goblin man past sixty, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, a puckered scar across one brow, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-investigator-f` — Гоблин, следователь (женское)

```
a heavy-set goblin woman of thirty, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, sunken eyes over dark hollows, in a buttoned long coat with a high collar, a magnifying lens on a cord, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-ranger-m` — Гоблин, следопыт (мужское)

```
a wiry goblin man of thirty, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, a blotched birthmark across one cheek, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-sorcerer-f` — Гоблин, чародей (женское)

```
a rangy goblin woman of sixty, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, a puckered scar across one brow, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-champion-f` — Гоблин, чемпион (женское)

```
a heavy-set goblin woman of sixty, green-grey skin, huge ears and a wide flat-nosed mouth of small teeth, a broken nose set crooked, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Дварф

### `folk-dwarf-alchemist-f` — Дварф, алхимик (женское)

```
a broad and stocky dwarf woman of thirty-five, pallid skin with visible veins, a wide flat nose and heavy brow, a thick braided beard, a heavy jaw and uneven teeth, in a stained leather apron with bandoliers of glass vials, goggles pushed up on the forehead, with a distracted absorbed look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-bard-m` — Дварф, бард (мужское)

```
a broad and stocky dwarf man of seventy, sunburnt freckled skin, a wide flat nose and heavy brow, long braided hair and no beard, a missing eye under a plain leather patch, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-barbarian-f` — Дварф, варвар (женское)

```
a scrawny dwarf woman of seventy, ruddy wind-chapped skin, a wide flat nose and heavy brow, a short bristled beard, sunken eyes over dark hollows, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-witch-f` — Дварф, ведьма (женское)

```
a thickset dwarf woman of fifty-five, sallow skin drawn tight over blunt cheekbones, a wide flat nose and heavy brow, a short bristled beard, a broken nose set crooked, in a patched shawl over a shapeless dress, a familiar's paw at the collar, with a sour knowing squint, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-fighter-f` — Дварф, воин (женское)

```
a wiry dwarf woman of forty-five, pallid skin with visible veins, a wide flat nose and heavy brow, a short bristled beard, a blotched birthmark across one cheek, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-wizard-m` — Дварф, волшебник (мужское)

```
a thickset dwarf man of sixty, sunburnt freckled skin, a wide flat nose and heavy brow, a short bristled beard, a missing eye under a plain leather patch, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-druid-f` — Дварф, друид (женское)

```
a thickset dwarf woman of forty, weather-worn skin, a wide flat nose and heavy brow, a short bristled beard, a chewed ragged ear and deep crow's feet, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-swashbuckler-m` — Дварф, дуэлянт (мужское)

```
a scrawny dwarf man of sixty, sallow skin drawn tight over blunt cheekbones, a wide flat nose and heavy brow, a thick braided beard, a chewed ragged ear and deep crow's feet, in a plumed hat and a slashed doublet, a rapier hilt at the shoulder, with a reckless open grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-cleric-m` — Дварф, жрец (мужское)

```
a stooped dwarf man of twenty-five, dark skin scarred by old pox, a wide flat nose and heavy brow, a thick braided beard, a heavy jaw and uneven teeth, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-inventor-m` — Дварф, изобретатель (мужское)

```
a soft and running to fat dwarf man of seventy, sallow skin drawn tight over blunt cheekbones, a wide flat nose and heavy brow, long braided hair and no beard, sunken eyes over dark hollows, in a canvas coat hung with tools, a brass-and-leather mechanical brace at the shoulder, squinting with one eye narrowed, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-monk-f` — Дварф, монах (женское)

```
a wiry dwarf woman of sixty, sunburnt freckled skin, a wide flat nose and heavy brow, a short bristled beard, a chewed ragged ear and deep crow's feet, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-oracle-f` — Дварф, оракул (женское)

```
a squat and thick-limbed dwarf woman past sixty, ruddy wind-chapped skin, a wide flat nose and heavy brow, a short bristled beard, a puckered scar across one brow, in layered mismatched robes, one eye clouded white, a faint glow at the temples, with a fixed, faintly unsettling stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-rogue-f` — Дварф, плут (женское)

```
a broad and stocky dwarf woman of forty, pallid skin with visible veins, a wide flat nose and heavy brow, a thick braided beard, a chewed ragged ear and deep crow's feet, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-investigator-m` — Дварф, следователь (мужское)

```
a gaunt dwarf man of seventy, pallid skin with visible veins, a wide flat nose and heavy brow, long braided hair and no beard, sunken eyes over dark hollows, in a buttoned long coat with a high collar, a magnifying lens on a cord, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-ranger-f` — Дварф, следопыт (женское)

```
a thickset dwarf woman of fifty-five, pallid skin with visible veins, a wide flat nose and heavy brow, long braided hair and no beard, a heavy jaw and uneven teeth, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-sorcerer-m` — Дварф, чародей (мужское)

```
a wiry dwarf man of thirty-five, dark skin scarred by old pox, a wide flat nose and heavy brow, a thick braided beard, a missing eye under a plain leather patch, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-champion-m` — Дварф, чемпион (мужское)

```
a scrawny dwarf man of seventy, ruddy wind-chapped skin, a wide flat nose and heavy brow, a thick braided beard, sunken eyes over dark hollows, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Кобольд

### `folk-kobold-alchemist-f` — Кобольд, алхимик (женское)

```
a soft and running to fat kobold woman of forty, small reptilian scales, a short snout and blunt horns, a chewed ragged ear and deep crow's feet, in a stained leather apron with bandoliers of glass vials, goggles pushed up on the forehead, with a distracted absorbed look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-bard-m` — Кобольд, бард (мужское)

```
a broad and stocky kobold man of thirty, small reptilian scales, a short snout and blunt horns, cropped uneven hair over a shaved scalp, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-barbarian-f` — Кобольд, варвар (женское)

```
a wiry kobold woman of fifty, small reptilian scales, a short snout and blunt horns, a broken nose set crooked, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-witch-f` — Кобольд, ведьма (женское)

```
a squat and thick-limbed kobold woman of seventy, small reptilian scales, a short snout and blunt horns, a missing eye under a plain leather patch, in a patched shawl over a shapeless dress, a familiar's paw at the collar, with a sour knowing squint, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-fighter-f` — Кобольд, воин (женское)

```
a squat and thick-limbed kobold woman past sixty, small reptilian scales, a short snout and blunt horns, a chewed ragged ear and deep crow's feet, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-wizard-m` — Кобольд, волшебник (мужское)

```
a scrawny kobold man of fifty, small reptilian scales, a short snout and blunt horns, cropped uneven hair over a shaved scalp, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-druid-f` — Кобольд, друид (женское)

```
a scrawny kobold woman of thirty-five, small reptilian scales, a short snout and blunt horns, cropped uneven hair over a shaved scalp, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-swashbuckler-m` — Кобольд, дуэлянт (мужское)

```
a wiry kobold man of seventy, small reptilian scales, a short snout and blunt horns, a chewed ragged ear and deep crow's feet, in a plumed hat and a slashed doublet, a rapier hilt at the shoulder, with a reckless open grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-cleric-m` — Кобольд, жрец (мужское)

```
a rangy kobold man of thirty, small reptilian scales, a short snout and blunt horns, a missing eye under a plain leather patch, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-inventor-m` — Кобольд, изобретатель (мужское)

```
a rangy kobold man of fifty, small reptilian scales, a short snout and blunt horns, a chewed ragged ear and deep crow's feet, in a canvas coat hung with tools, a brass-and-leather mechanical brace at the shoulder, squinting with one eye narrowed, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-monk-f` — Кобольд, монах (женское)

```
a gaunt kobold woman of forty, small reptilian scales, a short snout and blunt horns, a broken nose set crooked, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-oracle-f` — Кобольд, оракул (женское)

```
a heavy-set kobold woman of fifty, small reptilian scales, a short snout and blunt horns, cropped uneven hair over a shaved scalp, in layered mismatched robes, one eye clouded white, a faint glow at the temples, with a fixed, faintly unsettling stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-rogue-f` — Кобольд, плут (женское)

```
a wiry kobold woman of forty, small reptilian scales, a short snout and blunt horns, a missing eye under a plain leather patch, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-investigator-m` — Кобольд, следователь (мужское)

```
a rangy kobold man of twenty-five, small reptilian scales, a short snout and blunt horns, a chewed ragged ear and deep crow's feet, in a buttoned long coat with a high collar, a magnifying lens on a cord, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-ranger-f` — Кобольд, следопыт (женское)

```
a gaunt kobold woman of fifty-five, small reptilian scales, a short snout and blunt horns, a chewed ragged ear and deep crow's feet, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-sorcerer-m` — Кобольд, чародей (мужское)

```
a heavy-set kobold man of sixty, small reptilian scales, a short snout and blunt horns, sunken eyes over dark hollows, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold-champion-m` — Кобольд, чемпион (мужское)

```
a thickset kobold man of seventy, small reptilian scales, a short snout and blunt horns, cropped uneven hair over a shaved scalp, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Кошка-человек

### `folk-catfolk-alchemist-m` — Кошка-человек, алхимик (мужское)

```
a squat and thick-limbed catfolk man of seventy, a feline muzzle with slit pupils and tufted ears, short fur, cropped uneven hair over a shaved scalp, in a stained leather apron with bandoliers of glass vials, goggles pushed up on the forehead, with a distracted absorbed look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-bard-f` — Кошка-человек, бард (женское)

```
a gaunt catfolk woman of fifty, a feline muzzle with slit pupils and tufted ears, short fur, a blotched birthmark across one cheek, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-barbarian-m` — Кошка-человек, варвар (мужское)

```
a broad and stocky catfolk man of fifty, a feline muzzle with slit pupils and tufted ears, short fur, a heavy jaw and uneven teeth, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-witch-m` — Кошка-человек, ведьма (мужское)

```
a rangy catfolk man past sixty, a feline muzzle with slit pupils and tufted ears, short fur, cropped uneven hair over a shaved scalp, in a patched shawl over a shapeless dress, a familiar's paw at the collar, with a sour knowing squint, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-fighter-m` — Кошка-человек, воин (мужское)

```
a scrawny catfolk man of sixty, a feline muzzle with slit pupils and tufted ears, short fur, cropped uneven hair over a shaved scalp, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-wizard-f` — Кошка-человек, волшебник (женское)

```
a scrawny catfolk woman of forty, a feline muzzle with slit pupils and tufted ears, short fur, a heavy jaw and uneven teeth, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-druid-m` — Кошка-человек, друид (мужское)

```
a scrawny catfolk man of forty, a feline muzzle with slit pupils and tufted ears, short fur, a missing eye under a plain leather patch, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-swashbuckler-f` — Кошка-человек, дуэлянт (женское)

```
a gaunt catfolk woman of seventy, a feline muzzle with slit pupils and tufted ears, short fur, a broken nose set crooked, in a plumed hat and a slashed doublet, a rapier hilt at the shoulder, with a reckless open grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-cleric-f` — Кошка-человек, жрец (женское)

```
a thickset catfolk woman of fifty-five, a feline muzzle with slit pupils and tufted ears, short fur, a missing eye under a plain leather patch, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-inventor-f` — Кошка-человек, изобретатель (женское)

```
a wiry catfolk woman of fifty-five, a feline muzzle with slit pupils and tufted ears, short fur, cropped uneven hair over a shaved scalp, in a canvas coat hung with tools, a brass-and-leather mechanical brace at the shoulder, squinting with one eye narrowed, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-monk-m` — Кошка-человек, монах (мужское)

```
a soft and running to fat catfolk man of forty-five, a feline muzzle with slit pupils and tufted ears, short fur, a heavy jaw and uneven teeth, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-oracle-m` — Кошка-человек, оракул (мужское)

```
a stooped catfolk man of forty, a feline muzzle with slit pupils and tufted ears, short fur, a heavy jaw and uneven teeth, in layered mismatched robes, one eye clouded white, a faint glow at the temples, with a fixed, faintly unsettling stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-rogue-m` — Кошка-человек, плут (мужское)

```
a gaunt catfolk man of fifty-five, a feline muzzle with slit pupils and tufted ears, short fur, a chewed ragged ear and deep crow's feet, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-investigator-f` — Кошка-человек, следователь (женское)

```
a scrawny catfolk woman of thirty, a feline muzzle with slit pupils and tufted ears, short fur, sunken eyes over dark hollows, in a buttoned long coat with a high collar, a magnifying lens on a cord, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-ranger-m` — Кошка-человек, следопыт (мужское)

```
a gaunt catfolk man of thirty-five, a feline muzzle with slit pupils and tufted ears, short fur, a heavy jaw and uneven teeth, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-sorcerer-f` — Кошка-человек, чародей (женское)

```
a soft and running to fat catfolk woman of fifty-five, a feline muzzle with slit pupils and tufted ears, short fur, a chewed ragged ear and deep crow's feet, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk-champion-f` — Кошка-человек, чемпион (женское)

```
a rangy catfolk woman of forty, a feline muzzle with slit pupils and tufted ears, short fur, a broken nose set crooked, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Леший

### `folk-leshy-alchemist-m` — Леший, алхимик (мужское)

```
a gaunt leshy man of seventy, a head of leaves bark or fungus instead of flesh, glowing dot eyes, a missing eye under a plain leather patch, in a stained leather apron with bandoliers of glass vials, goggles pushed up on the forehead, with a distracted absorbed look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-bard-m` — Леший, бард (мужское)

```
a thickset leshy man of forty-five, a head of leaves bark or fungus instead of flesh, glowing dot eyes, a blotched birthmark across one cheek, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-barbarian-f` — Леший, варвар (женское)

```
a thickset leshy woman of fifty, a head of leaves bark or fungus instead of flesh, glowing dot eyes, a chewed ragged ear and deep crow's feet, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-witch-m` — Леший, ведьма (мужское)

```
a soft and running to fat leshy man of forty-five, a head of leaves bark or fungus instead of flesh, glowing dot eyes, sunken eyes over dark hollows, in a patched shawl over a shapeless dress, a familiar's paw at the collar, with a sour knowing squint, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-fighter-f` — Леший, воин (женское)

```
a heavy-set leshy woman of forty, a head of leaves bark or fungus instead of flesh, glowing dot eyes, sunken eyes over dark hollows, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-wizard-m` — Леший, волшебник (мужское)

```
a thickset leshy man of thirty-five, a head of leaves bark or fungus instead of flesh, glowing dot eyes, a broken nose set crooked, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-druid-f` — Леший, друид (женское)

```
a gaunt leshy woman of sixty, a head of leaves bark or fungus instead of flesh, glowing dot eyes, sunken eyes over dark hollows, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-swashbuckler-f` — Леший, дуэлянт (женское)

```
a heavy-set leshy woman past sixty, a head of leaves bark or fungus instead of flesh, glowing dot eyes, a chewed ragged ear and deep crow's feet, in a plumed hat and a slashed doublet, a rapier hilt at the shoulder, with a reckless open grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-cleric-m` — Леший, жрец (мужское)

```
a broad and stocky leshy man of seventy, a head of leaves bark or fungus instead of flesh, glowing dot eyes, cropped uneven hair over a shaved scalp, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-inventor-f` — Леший, изобретатель (женское)

```
a thickset leshy woman of forty, a head of leaves bark or fungus instead of flesh, glowing dot eyes, a broken nose set crooked, in a canvas coat hung with tools, a brass-and-leather mechanical brace at the shoulder, squinting with one eye narrowed, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-monk-f` — Леший, монах (женское)

```
a heavy-set leshy woman of fifty-five, a head of leaves bark or fungus instead of flesh, glowing dot eyes, a blotched birthmark across one cheek, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-oracle-m` — Леший, оракул (мужское)

```
a stooped leshy man of fifty, a head of leaves bark or fungus instead of flesh, glowing dot eyes, a blotched birthmark across one cheek, in layered mismatched robes, one eye clouded white, a faint glow at the temples, with a fixed, faintly unsettling stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-rogue-f` — Леший, плут (женское)

```
a gaunt leshy woman of fifty-five, a head of leaves bark or fungus instead of flesh, glowing dot eyes, a blotched birthmark across one cheek, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-investigator-f` — Леший, следователь (женское)

```
a thickset leshy woman of fifty, a head of leaves bark or fungus instead of flesh, glowing dot eyes, a puckered scar across one brow, in a buttoned long coat with a high collar, a magnifying lens on a cord, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-ranger-f` — Леший, следопыт (женское)

```
a heavy-set leshy woman of thirty, a head of leaves bark or fungus instead of flesh, glowing dot eyes, a heavy jaw and uneven teeth, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-sorcerer-m` — Леший, чародей (мужское)

```
a scrawny leshy man of thirty, a head of leaves bark or fungus instead of flesh, glowing dot eyes, a blotched birthmark across one cheek, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-leshy-champion-m` — Леший, чемпион (мужское)

```
a wiry leshy man of twenty-five, a head of leaves bark or fungus instead of flesh, glowing dot eyes, a heavy jaw and uneven teeth, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Орк

### `folk-orc-alchemist-f` — Орк, алхимик (женское)

```
a heavy-set orc woman of forty-five, weather-worn skin, grey-green skin, a heavy brow and prominent lower tusks, a blotched birthmark across one cheek, in a stained leather apron with bandoliers of glass vials, goggles pushed up on the forehead, with a distracted absorbed look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-orc-bard-f` — Орк, бард (женское)

```
a stooped orc woman of thirty, ruddy wind-chapped skin, grey-green skin, a heavy brow and prominent lower tusks, a chewed ragged ear and deep crow's feet, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-orc-barbarian-m` — Орк, варвар (мужское)

```
a squat and thick-limbed orc man past sixty, sallow skin drawn tight over blunt cheekbones, grey-green skin, a heavy brow and prominent lower tusks, a puckered scar across one brow, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-orc-witch-f` — Орк, ведьма (женское)

```
a stooped orc woman of seventy, sunburnt freckled skin, grey-green skin, a heavy brow and prominent lower tusks, a puckered scar across one brow, in a patched shawl over a shapeless dress, a familiar's paw at the collar, with a sour knowing squint, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-orc-fighter-m` — Орк, воин (мужское)

```
a soft and running to fat orc man of sixty, dark skin scarred by old pox, grey-green skin, a heavy brow and prominent lower tusks, sunken eyes over dark hollows, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-orc-wizard-f` — Орк, волшебник (женское)

```
a stooped orc woman of twenty-five, weather-worn skin, grey-green skin, a heavy brow and prominent lower tusks, a chewed ragged ear and deep crow's feet, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-orc-druid-m` — Орк, друид (мужское)

```
a soft and running to fat orc man of thirty-five, dark skin scarred by old pox, grey-green skin, a heavy brow and prominent lower tusks, a puckered scar across one brow, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-orc-swashbuckler-m` — Орк, дуэлянт (мужское)

```
a scrawny orc man of twenty-five, pallid skin with visible veins, grey-green skin, a heavy brow and prominent lower tusks, a heavy jaw and uneven teeth, in a plumed hat and a slashed doublet, a rapier hilt at the shoulder, with a reckless open grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-orc-cleric-f` — Орк, жрец (женское)

```
a squat and thick-limbed orc woman of fifty-five, pallid skin with visible veins, grey-green skin, a heavy brow and prominent lower tusks, a broken nose set crooked, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-orc-inventor-m` — Орк, изобретатель (мужское)

```
a squat and thick-limbed orc man of forty, weather-worn skin, grey-green skin, a heavy brow and prominent lower tusks, sunken eyes over dark hollows, in a canvas coat hung with tools, a brass-and-leather mechanical brace at the shoulder, squinting with one eye narrowed, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-orc-monk-m` — Орк, монах (мужское)

```
a stooped orc man of forty-five, dark skin scarred by old pox, grey-green skin, a heavy brow and prominent lower tusks, cropped uneven hair over a shaved scalp, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-orc-oracle-f` — Орк, оракул (женское)

```
a gaunt orc woman of forty, pallid skin with visible veins, grey-green skin, a heavy brow and prominent lower tusks, a chewed ragged ear and deep crow's feet, in layered mismatched robes, one eye clouded white, a faint glow at the temples, with a fixed, faintly unsettling stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-orc-rogue-m` — Орк, плут (мужское)

```
a scrawny orc man of twenty-five, ruddy wind-chapped skin, grey-green skin, a heavy brow and prominent lower tusks, a heavy jaw and uneven teeth, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-orc-investigator-m` — Орк, следователь (мужское)

```
a soft and running to fat orc man of thirty-five, ruddy wind-chapped skin, grey-green skin, a heavy brow and prominent lower tusks, a broken nose set crooked, in a buttoned long coat with a high collar, a magnifying lens on a cord, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-orc-ranger-m` — Орк, следопыт (мужское)

```
a soft and running to fat orc man of forty-five, dark skin scarred by old pox, grey-green skin, a heavy brow and prominent lower tusks, a puckered scar across one brow, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-orc-sorcerer-f` — Орк, чародей (женское)

```
a thickset orc woman of twenty-five, sunburnt freckled skin, grey-green skin, a heavy brow and prominent lower tusks, a puckered scar across one brow, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-orc-champion-f` — Орк, чемпион (женское)

```
a thickset orc woman of thirty-five, dark skin scarred by old pox, grey-green skin, a heavy brow and prominent lower tusks, a missing eye under a plain leather patch, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Полуорк

### `folk-half-orc-alchemist-f` — Полуорк, алхимик (женское)

```
a heavy-set half-orc woman of seventy, ruddy wind-chapped skin, grey-green skin and a heavy jaw with small lower tusks, a chewed ragged ear and deep crow's feet, in a stained leather apron with bandoliers of glass vials, goggles pushed up on the forehead, with a distracted absorbed look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-bard-m` — Полуорк, бард (мужское)

```
a heavy-set half-orc man of sixty, ruddy wind-chapped skin, grey-green skin and a heavy jaw with small lower tusks, sunken eyes over dark hollows, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-barbarian-f` — Полуорк, варвар (женское)

```
a thickset half-orc woman of sixty, dark skin scarred by old pox, grey-green skin and a heavy jaw with small lower tusks, a broken nose set crooked, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-witch-f` — Полуорк, ведьма (женское)

```
a stooped half-orc woman of twenty-five, ruddy wind-chapped skin, grey-green skin and a heavy jaw with small lower tusks, a broken nose set crooked, in a patched shawl over a shapeless dress, a familiar's paw at the collar, with a sour knowing squint, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-fighter-f` — Полуорк, воин (женское)

```
a rangy half-orc woman of thirty, sallow skin drawn tight over blunt cheekbones, grey-green skin and a heavy jaw with small lower tusks, cropped uneven hair over a shaved scalp, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-wizard-m` — Полуорк, волшебник (мужское)

```
a wiry half-orc man of thirty, weather-worn skin, grey-green skin and a heavy jaw with small lower tusks, cropped uneven hair over a shaved scalp, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-druid-f` — Полуорк, друид (женское)

```
a gaunt half-orc woman of sixty, ruddy wind-chapped skin, grey-green skin and a heavy jaw with small lower tusks, a broken nose set crooked, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-swashbuckler-m` — Полуорк, дуэлянт (мужское)

```
a scrawny half-orc man of thirty, sallow skin drawn tight over blunt cheekbones, grey-green skin and a heavy jaw with small lower tusks, cropped uneven hair over a shaved scalp, in a plumed hat and a slashed doublet, a rapier hilt at the shoulder, with a reckless open grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-cleric-m` — Полуорк, жрец (мужское)

```
a scrawny half-orc man past sixty, weather-worn skin, grey-green skin and a heavy jaw with small lower tusks, sunken eyes over dark hollows, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-inventor-m` — Полуорк, изобретатель (мужское)

```
a heavy-set half-orc man of thirty-five, dark skin scarred by old pox, grey-green skin and a heavy jaw with small lower tusks, a missing eye under a plain leather patch, in a canvas coat hung with tools, a brass-and-leather mechanical brace at the shoulder, squinting with one eye narrowed, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-monk-f` — Полуорк, монах (женское)

```
a wiry half-orc woman of forty, sallow skin drawn tight over blunt cheekbones, grey-green skin and a heavy jaw with small lower tusks, a blotched birthmark across one cheek, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-oracle-f` — Полуорк, оракул (женское)

```
a squat and thick-limbed half-orc woman of thirty, ruddy wind-chapped skin, grey-green skin and a heavy jaw with small lower tusks, sunken eyes over dark hollows, in layered mismatched robes, one eye clouded white, a faint glow at the temples, with a fixed, faintly unsettling stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-rogue-f` — Полуорк, плут (женское)

```
a stooped half-orc woman of thirty-five, sallow skin drawn tight over blunt cheekbones, grey-green skin and a heavy jaw with small lower tusks, a puckered scar across one brow, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-investigator-m` — Полуорк, следователь (мужское)

```
a rangy half-orc man of fifty, sallow skin drawn tight over blunt cheekbones, grey-green skin and a heavy jaw with small lower tusks, cropped uneven hair over a shaved scalp, in a buttoned long coat with a high collar, a magnifying lens on a cord, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-ranger-f` — Полуорк, следопыт (женское)

```
a thickset half-orc woman of forty-five, sallow skin drawn tight over blunt cheekbones, grey-green skin and a heavy jaw with small lower tusks, a heavy jaw and uneven teeth, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-sorcerer-m` — Полуорк, чародей (мужское)

```
a squat and thick-limbed half-orc man of thirty-five, sunburnt freckled skin, grey-green skin and a heavy jaw with small lower tusks, a broken nose set crooked, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-champion-m` — Полуорк, чемпион (мужское)

```
a thickset half-orc man of forty, sallow skin drawn tight over blunt cheekbones, grey-green skin and a heavy jaw with small lower tusks, a blotched birthmark across one cheek, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Полурослик

### `folk-halfling-alchemist-m` — Полурослик, алхимик (мужское)

```
a rangy halfling man of fifty-five, sunburnt freckled skin, a small round face under curly hair, a chewed ragged ear and deep crow's feet, in a stained leather apron with bandoliers of glass vials, goggles pushed up on the forehead, with a distracted absorbed look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-bard-f` — Полурослик, бард (женское)

```
a wiry halfling woman of forty-five, pallid skin with visible veins, a small round face under curly hair, a missing eye under a plain leather patch, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-barbarian-m` — Полурослик, варвар (мужское)

```
a soft and running to fat halfling man of thirty, dark skin scarred by old pox, a small round face under curly hair, a blotched birthmark across one cheek, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-witch-m` — Полурослик, ведьма (мужское)

```
a gaunt halfling man of fifty, sunburnt freckled skin, a small round face under curly hair, a missing eye under a plain leather patch, in a patched shawl over a shapeless dress, a familiar's paw at the collar, with a sour knowing squint, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-fighter-m` — Полурослик, воин (мужское)

```
a gaunt halfling man of forty, sallow skin drawn tight over blunt cheekbones, a small round face under curly hair, a chewed ragged ear and deep crow's feet, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-wizard-f` — Полурослик, волшебник (женское)

```
a scrawny halfling woman of forty-five, pallid skin with visible veins, a small round face under curly hair, a puckered scar across one brow, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-druid-m` — Полурослик, друид (мужское)

```
a thickset halfling man of twenty-five, weather-worn skin, a small round face under curly hair, a puckered scar across one brow, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-swashbuckler-f` — Полурослик, дуэлянт (женское)

```
a gaunt halfling woman of forty, dark skin scarred by old pox, a small round face under curly hair, cropped uneven hair over a shaved scalp, in a plumed hat and a slashed doublet, a rapier hilt at the shoulder, with a reckless open grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-cleric-f` — Полурослик, жрец (женское)

```
a gaunt halfling woman past sixty, sallow skin drawn tight over blunt cheekbones, a small round face under curly hair, a blotched birthmark across one cheek, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-inventor-f` — Полурослик, изобретатель (женское)

```
a thickset halfling woman of fifty-five, pallid skin with visible veins, a small round face under curly hair, a blotched birthmark across one cheek, in a canvas coat hung with tools, a brass-and-leather mechanical brace at the shoulder, squinting with one eye narrowed, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-monk-m` — Полурослик, монах (мужское)

```
a soft and running to fat halfling man of twenty-five, sallow skin drawn tight over blunt cheekbones, a small round face under curly hair, a broken nose set crooked, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-oracle-m` — Полурослик, оракул (мужское)

```
a soft and running to fat halfling man of forty, ruddy wind-chapped skin, a small round face under curly hair, a puckered scar across one brow, in layered mismatched robes, one eye clouded white, a faint glow at the temples, with a fixed, faintly unsettling stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-rogue-m` — Полурослик, плут (мужское)

```
a soft and running to fat halfling man of fifty, pallid skin with visible veins, a small round face under curly hair, a heavy jaw and uneven teeth, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-investigator-f` — Полурослик, следователь (женское)

```
a stooped halfling woman of thirty, dark skin scarred by old pox, a small round face under curly hair, a heavy jaw and uneven teeth, in a buttoned long coat with a high collar, a magnifying lens on a cord, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-ranger-m` — Полурослик, следопыт (мужское)

```
a rangy halfling man of seventy, sallow skin drawn tight over blunt cheekbones, a small round face under curly hair, a puckered scar across one brow, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-sorcerer-f` — Полурослик, чародей (женское)

```
a gaunt halfling woman of forty-five, sunburnt freckled skin, a small round face under curly hair, a broken nose set crooked, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-champion-f` — Полурослик, чемпион (женское)

```
a broad and stocky halfling woman of thirty, sunburnt freckled skin, a small round face under curly hair, a blotched birthmark across one cheek, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Полуэльф

### `folk-half-elf-alchemist-f` — Полуэльф, алхимик (женское)

```
a soft and running to fat half-elf woman of thirty, dark skin scarred by old pox, faintly pointed ears and finer bones than a human, a chewed ragged ear and deep crow's feet, in a stained leather apron with bandoliers of glass vials, goggles pushed up on the forehead, with a distracted absorbed look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-bard-m` — Полуэльф, бард (мужское)

```
a scrawny half-elf man of fifty-five, dark skin scarred by old pox, faintly pointed ears and finer bones than a human, a puckered scar across one brow, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-barbarian-f` — Полуэльф, варвар (женское)

```
a heavy-set half-elf woman of seventy, ruddy wind-chapped skin, faintly pointed ears and finer bones than a human, a chewed ragged ear and deep crow's feet, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-witch-f` — Полуэльф, ведьма (женское)

```
a squat and thick-limbed half-elf woman of seventy, ruddy wind-chapped skin, faintly pointed ears and finer bones than a human, a missing eye under a plain leather patch, in a patched shawl over a shapeless dress, a familiar's paw at the collar, with a sour knowing squint, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-fighter-f` — Полуэльф, воин (женское)

```
a broad and stocky half-elf woman of seventy, ruddy wind-chapped skin, faintly pointed ears and finer bones than a human, cropped uneven hair over a shaved scalp, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-wizard-m` — Полуэльф, волшебник (мужское)

```
a gaunt half-elf man past sixty, sallow skin drawn tight over blunt cheekbones, faintly pointed ears and finer bones than a human, a heavy jaw and uneven teeth, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-druid-f` — Полуэльф, друид (женское)

```
a squat and thick-limbed half-elf woman of thirty, sallow skin drawn tight over blunt cheekbones, faintly pointed ears and finer bones than a human, a puckered scar across one brow, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-swashbuckler-m` — Полуэльф, дуэлянт (мужское)

```
a stooped half-elf man of fifty-five, dark skin scarred by old pox, faintly pointed ears and finer bones than a human, a missing eye under a plain leather patch, in a plumed hat and a slashed doublet, a rapier hilt at the shoulder, with a reckless open grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-cleric-m` — Полуэльф, жрец (мужское)

```
a broad and stocky half-elf man of twenty-five, sallow skin drawn tight over blunt cheekbones, faintly pointed ears and finer bones than a human, a missing eye under a plain leather patch, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-inventor-m` — Полуэльф, изобретатель (мужское)

```
a squat and thick-limbed half-elf man of seventy, sunburnt freckled skin, faintly pointed ears and finer bones than a human, a chewed ragged ear and deep crow's feet, in a canvas coat hung with tools, a brass-and-leather mechanical brace at the shoulder, squinting with one eye narrowed, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-monk-f` — Полуэльф, монах (женское)

```
a heavy-set half-elf woman of thirty-five, dark skin scarred by old pox, faintly pointed ears and finer bones than a human, a broken nose set crooked, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-oracle-f` — Полуэльф, оракул (женское)

```
a broad and stocky half-elf woman of seventy, sunburnt freckled skin, faintly pointed ears and finer bones than a human, sunken eyes over dark hollows, in layered mismatched robes, one eye clouded white, a faint glow at the temples, with a fixed, faintly unsettling stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-rogue-f` — Полуэльф, плут (женское)

```
a squat and thick-limbed half-elf woman of sixty, sunburnt freckled skin, faintly pointed ears and finer bones than a human, a heavy jaw and uneven teeth, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-investigator-m` — Полуэльф, следователь (мужское)

```
a soft and running to fat half-elf man of fifty-five, ruddy wind-chapped skin, faintly pointed ears and finer bones than a human, sunken eyes over dark hollows, in a buttoned long coat with a high collar, a magnifying lens on a cord, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-ranger-f` — Полуэльф, следопыт (женское)

```
a heavy-set half-elf woman of fifty, weather-worn skin, faintly pointed ears and finer bones than a human, cropped uneven hair over a shaved scalp, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-sorcerer-m` — Полуэльф, чародей (мужское)

```
a heavy-set half-elf man of forty-five, sallow skin drawn tight over blunt cheekbones, faintly pointed ears and finer bones than a human, a chewed ragged ear and deep crow's feet, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf-champion-m` — Полуэльф, чемпион (мужское)

```
a broad and stocky half-elf man past sixty, sallow skin drawn tight over blunt cheekbones, faintly pointed ears and finer bones than a human, cropped uneven hair over a shaved scalp, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Ратфолк

### `folk-ratfolk-alchemist-m` — Ратфолк, алхимик (мужское)

```
a gaunt ratfolk man past sixty, a rodent muzzle with whiskers, round ears and dark bead eyes, sunken eyes over dark hollows, in a stained leather apron with bandoliers of glass vials, goggles pushed up on the forehead, with a distracted absorbed look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-ratfolk-bard-m` — Ратфолк, бард (мужское)

```
a thickset ratfolk man of seventy, a rodent muzzle with whiskers, round ears and dark bead eyes, a heavy jaw and uneven teeth, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-ratfolk-barbarian-f` — Ратфолк, варвар (женское)

```
a soft and running to fat ratfolk woman of thirty, a rodent muzzle with whiskers, round ears and dark bead eyes, a broken nose set crooked, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-ratfolk-witch-m` — Ратфолк, ведьма (мужское)

```
a rangy ratfolk man of seventy, a rodent muzzle with whiskers, round ears and dark bead eyes, sunken eyes over dark hollows, in a patched shawl over a shapeless dress, a familiar's paw at the collar, with a sour knowing squint, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-ratfolk-fighter-f` — Ратфолк, воин (женское)

```
a wiry ratfolk woman past sixty, a rodent muzzle with whiskers, round ears and dark bead eyes, a blotched birthmark across one cheek, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-ratfolk-wizard-m` — Ратфолк, волшебник (мужское)

```
a heavy-set ratfolk man of thirty, a rodent muzzle with whiskers, round ears and dark bead eyes, a puckered scar across one brow, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-ratfolk-druid-f` — Ратфолк, друид (женское)

```
a thickset ratfolk woman of twenty-five, a rodent muzzle with whiskers, round ears and dark bead eyes, sunken eyes over dark hollows, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-ratfolk-swashbuckler-f` — Ратфолк, дуэлянт (женское)

```
a heavy-set ratfolk woman of thirty, a rodent muzzle with whiskers, round ears and dark bead eyes, a puckered scar across one brow, in a plumed hat and a slashed doublet, a rapier hilt at the shoulder, with a reckless open grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-ratfolk-cleric-m` — Ратфолк, жрец (мужское)

```
a heavy-set ratfolk man of twenty-five, a rodent muzzle with whiskers, round ears and dark bead eyes, a puckered scar across one brow, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-ratfolk-inventor-f` — Ратфолк, изобретатель (женское)

```
a wiry ratfolk woman of seventy, a rodent muzzle with whiskers, round ears and dark bead eyes, a missing eye under a plain leather patch, in a canvas coat hung with tools, a brass-and-leather mechanical brace at the shoulder, squinting with one eye narrowed, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-ratfolk-monk-f` — Ратфолк, монах (женское)

```
a squat and thick-limbed ratfolk woman of fifty, a rodent muzzle with whiskers, round ears and dark bead eyes, cropped uneven hair over a shaved scalp, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-ratfolk-oracle-m` — Ратфолк, оракул (мужское)

```
a soft and running to fat ratfolk man of thirty-five, a rodent muzzle with whiskers, round ears and dark bead eyes, a blotched birthmark across one cheek, in layered mismatched robes, one eye clouded white, a faint glow at the temples, with a fixed, faintly unsettling stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-ratfolk-rogue-f` — Ратфолк, плут (женское)

```
a stooped ratfolk woman of fifty, a rodent muzzle with whiskers, round ears and dark bead eyes, cropped uneven hair over a shaved scalp, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-ratfolk-investigator-f` — Ратфолк, следователь (женское)

```
a rangy ratfolk woman of twenty-five, a rodent muzzle with whiskers, round ears and dark bead eyes, a puckered scar across one brow, in a buttoned long coat with a high collar, a magnifying lens on a cord, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-ratfolk-ranger-f` — Ратфолк, следопыт (женское)

```
a heavy-set ratfolk woman of thirty, a rodent muzzle with whiskers, round ears and dark bead eyes, a heavy jaw and uneven teeth, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-ratfolk-sorcerer-m` — Ратфолк, чародей (мужское)

```
a soft and running to fat ratfolk man of thirty-five, a rodent muzzle with whiskers, round ears and dark bead eyes, a chewed ragged ear and deep crow's feet, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-ratfolk-champion-m` — Ратфолк, чемпион (мужское)

```
a broad and stocky ratfolk man of fifty-five, a rodent muzzle with whiskers, round ears and dark bead eyes, a puckered scar across one brow, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Тифлинг

### `folk-tiefling-alchemist-f` — Тифлинг, алхимик (женское)

```
a gaunt tiefling woman of seventy, pallid skin with visible veins, ash-red skin, curling horns and solid dark eyes, a chewed ragged ear and deep crow's feet, in a stained leather apron with bandoliers of glass vials, goggles pushed up on the forehead, with a distracted absorbed look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-bard-m` — Тифлинг, бард (мужское)

```
a soft and running to fat tiefling man of thirty, sallow skin drawn tight over blunt cheekbones, ash-red skin, curling horns and solid dark eyes, cropped uneven hair over a shaved scalp, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-barbarian-f` — Тифлинг, варвар (женское)

```
a heavy-set tiefling woman of thirty, sunburnt freckled skin, ash-red skin, curling horns and solid dark eyes, a broken nose set crooked, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-witch-f` — Тифлинг, ведьма (женское)

```
a broad and stocky tiefling woman of seventy, pallid skin with visible veins, ash-red skin, curling horns and solid dark eyes, a broken nose set crooked, in a patched shawl over a shapeless dress, a familiar's paw at the collar, with a sour knowing squint, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-fighter-f` — Тифлинг, воин (женское)

```
a stooped tiefling woman past sixty, weather-worn skin, ash-red skin, curling horns and solid dark eyes, a puckered scar across one brow, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-wizard-m` — Тифлинг, волшебник (мужское)

```
a squat and thick-limbed tiefling man of thirty, sunburnt freckled skin, ash-red skin, curling horns and solid dark eyes, a blotched birthmark across one cheek, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-druid-f` — Тифлинг, друид (женское)

```
a scrawny tiefling woman of fifty, sallow skin drawn tight over blunt cheekbones, ash-red skin, curling horns and solid dark eyes, a missing eye under a plain leather patch, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-swashbuckler-m` — Тифлинг, дуэлянт (мужское)

```
a stooped tiefling man of thirty, ruddy wind-chapped skin, ash-red skin, curling horns and solid dark eyes, a broken nose set crooked, in a plumed hat and a slashed doublet, a rapier hilt at the shoulder, with a reckless open grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-cleric-m` — Тифлинг, жрец (мужское)

```
a broad and stocky tiefling man of fifty, pallid skin with visible veins, ash-red skin, curling horns and solid dark eyes, a chewed ragged ear and deep crow's feet, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-inventor-m` — Тифлинг, изобретатель (мужское)

```
a stooped tiefling man of fifty-five, weather-worn skin, ash-red skin, curling horns and solid dark eyes, cropped uneven hair over a shaved scalp, in a canvas coat hung with tools, a brass-and-leather mechanical brace at the shoulder, squinting with one eye narrowed, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-monk-f` — Тифлинг, монах (женское)

```
a thickset tiefling woman of forty, dark skin scarred by old pox, ash-red skin, curling horns and solid dark eyes, a chewed ragged ear and deep crow's feet, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-oracle-f` — Тифлинг, оракул (женское)

```
a stooped tiefling woman of fifty, sallow skin drawn tight over blunt cheekbones, ash-red skin, curling horns and solid dark eyes, sunken eyes over dark hollows, in layered mismatched robes, one eye clouded white, a faint glow at the temples, with a fixed, faintly unsettling stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-rogue-f` — Тифлинг, плут (женское)

```
a broad and stocky tiefling woman of thirty, pallid skin with visible veins, ash-red skin, curling horns and solid dark eyes, a puckered scar across one brow, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-investigator-m` — Тифлинг, следователь (мужское)

```
a wiry tiefling man of forty, weather-worn skin, ash-red skin, curling horns and solid dark eyes, a blotched birthmark across one cheek, in a buttoned long coat with a high collar, a magnifying lens on a cord, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-ranger-f` — Тифлинг, следопыт (женское)

```
a gaunt tiefling woman of sixty, dark skin scarred by old pox, ash-red skin, curling horns and solid dark eyes, cropped uneven hair over a shaved scalp, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-sorcerer-m` — Тифлинг, чародей (мужское)

```
a gaunt tiefling man of sixty, dark skin scarred by old pox, ash-red skin, curling horns and solid dark eyes, a chewed ragged ear and deep crow's feet, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-champion-m` — Тифлинг, чемпион (мужское)

```
a soft and running to fat tiefling man of thirty, dark skin scarred by old pox, ash-red skin, curling horns and solid dark eyes, a puckered scar across one brow, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Тэнгу

### `folk-tengu-alchemist-f` — Тэнгу, алхимик (женское)

```
a soft and running to fat tengu woman of sixty, a corvid head with a heavy black beak and glossy feathers, a broken nose set crooked, in a stained leather apron with bandoliers of glass vials, goggles pushed up on the forehead, with a distracted absorbed look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tengu-bard-f` — Тэнгу, бард (женское)

```
a soft and running to fat tengu woman of thirty-five, a corvid head with a heavy black beak and glossy feathers, a broken nose set crooked, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tengu-barbarian-m` — Тэнгу, варвар (мужское)

```
a broad and stocky tengu man of thirty-five, a corvid head with a heavy black beak and glossy feathers, a heavy jaw and uneven teeth, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tengu-witch-f` — Тэнгу, ведьма (женское)

```
a thickset tengu woman of forty, a corvid head with a heavy black beak and glossy feathers, cropped uneven hair over a shaved scalp, in a patched shawl over a shapeless dress, a familiar's paw at the collar, with a sour knowing squint, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tengu-fighter-m` — Тэнгу, воин (мужское)

```
a scrawny tengu man of fifty, a corvid head with a heavy black beak and glossy feathers, a chewed ragged ear and deep crow's feet, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tengu-wizard-f` — Тэнгу, волшебник (женское)

```
a thickset tengu woman of fifty-five, a corvid head with a heavy black beak and glossy feathers, a blotched birthmark across one cheek, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tengu-druid-m` — Тэнгу, друид (мужское)

```
a soft and running to fat tengu man past sixty, a corvid head with a heavy black beak and glossy feathers, cropped uneven hair over a shaved scalp, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tengu-swashbuckler-m` — Тэнгу, дуэлянт (мужское)

```
a squat and thick-limbed tengu man of fifty, a corvid head with a heavy black beak and glossy feathers, a puckered scar across one brow, in a plumed hat and a slashed doublet, a rapier hilt at the shoulder, with a reckless open grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tengu-cleric-f` — Тэнгу, жрец (женское)

```
a squat and thick-limbed tengu woman of forty, a corvid head with a heavy black beak and glossy feathers, a heavy jaw and uneven teeth, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tengu-inventor-m` — Тэнгу, изобретатель (мужское)

```
a broad and stocky tengu man of fifty-five, a corvid head with a heavy black beak and glossy feathers, a heavy jaw and uneven teeth, in a canvas coat hung with tools, a brass-and-leather mechanical brace at the shoulder, squinting with one eye narrowed, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tengu-monk-m` — Тэнгу, монах (мужское)

```
a broad and stocky tengu man of thirty-five, a corvid head with a heavy black beak and glossy feathers, a heavy jaw and uneven teeth, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tengu-oracle-f` — Тэнгу, оракул (женское)

```
a soft and running to fat tengu woman of twenty-five, a corvid head with a heavy black beak and glossy feathers, a heavy jaw and uneven teeth, in layered mismatched robes, one eye clouded white, a faint glow at the temples, with a fixed, faintly unsettling stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tengu-rogue-m` — Тэнгу, плут (мужское)

```
a wiry tengu man of thirty, a corvid head with a heavy black beak and glossy feathers, a puckered scar across one brow, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tengu-investigator-m` — Тэнгу, следователь (мужское)

```
a broad and stocky tengu man of fifty, a corvid head with a heavy black beak and glossy feathers, sunken eyes over dark hollows, in a buttoned long coat with a high collar, a magnifying lens on a cord, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tengu-ranger-m` — Тэнгу, следопыт (мужское)

```
a heavy-set tengu man of thirty, a corvid head with a heavy black beak and glossy feathers, sunken eyes over dark hollows, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tengu-sorcerer-f` — Тэнгу, чародей (женское)

```
a thickset tengu woman of fifty-five, a corvid head with a heavy black beak and glossy feathers, a blotched birthmark across one cheek, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tengu-champion-f` — Тэнгу, чемпион (женское)

```
a stooped tengu woman of fifty, a corvid head with a heavy black beak and glossy feathers, cropped uneven hair over a shaved scalp, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Хобгоблин

### `folk-hobgoblin-alchemist-f` — Хобгоблин, алхимик (женское)

```
a soft and running to fat hobgoblin woman of sixty, sunburnt freckled skin, orange-red skin, a flat broad nose and dark bristled hair, a broken nose set crooked, in a stained leather apron with bandoliers of glass vials, goggles pushed up on the forehead, with a distracted absorbed look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-hobgoblin-bard-f` — Хобгоблин, бард (женское)

```
a scrawny hobgoblin woman of twenty-five, pallid skin with visible veins, orange-red skin, a flat broad nose and dark bristled hair, sunken eyes over dark hollows, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-hobgoblin-barbarian-m` — Хобгоблин, варвар (мужское)

```
a gaunt hobgoblin man of fifty, pallid skin with visible veins, orange-red skin, a flat broad nose and dark bristled hair, cropped uneven hair over a shaved scalp, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-hobgoblin-witch-f` — Хобгоблин, ведьма (женское)

```
a thickset hobgoblin woman of fifty, pallid skin with visible veins, orange-red skin, a flat broad nose and dark bristled hair, a blotched birthmark across one cheek, in a patched shawl over a shapeless dress, a familiar's paw at the collar, with a sour knowing squint, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-hobgoblin-fighter-m` — Хобгоблин, воин (мужское)

```
a stooped hobgoblin man of fifty-five, sallow skin drawn tight over blunt cheekbones, orange-red skin, a flat broad nose and dark bristled hair, a missing eye under a plain leather patch, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-hobgoblin-wizard-f` — Хобгоблин, волшебник (женское)

```
a rangy hobgoblin woman of forty-five, weather-worn skin, orange-red skin, a flat broad nose and dark bristled hair, a chewed ragged ear and deep crow's feet, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-hobgoblin-druid-m` — Хобгоблин, друид (мужское)

```
a stooped hobgoblin man past sixty, ruddy wind-chapped skin, orange-red skin, a flat broad nose and dark bristled hair, a heavy jaw and uneven teeth, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-hobgoblin-swashbuckler-m` — Хобгоблин, дуэлянт (мужское)

```
a broad and stocky hobgoblin man of seventy, weather-worn skin, orange-red skin, a flat broad nose and dark bristled hair, a puckered scar across one brow, in a plumed hat and a slashed doublet, a rapier hilt at the shoulder, with a reckless open grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-hobgoblin-cleric-f` — Хобгоблин, жрец (женское)

```
a gaunt hobgoblin woman of sixty, weather-worn skin, orange-red skin, a flat broad nose and dark bristled hair, a puckered scar across one brow, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-hobgoblin-inventor-m` — Хобгоблин, изобретатель (мужское)

```
a rangy hobgoblin man of thirty-five, ruddy wind-chapped skin, orange-red skin, a flat broad nose and dark bristled hair, cropped uneven hair over a shaved scalp, in a canvas coat hung with tools, a brass-and-leather mechanical brace at the shoulder, squinting with one eye narrowed, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-hobgoblin-monk-m` — Хобгоблин, монах (мужское)

```
a soft and running to fat hobgoblin man of thirty, sunburnt freckled skin, orange-red skin, a flat broad nose and dark bristled hair, a puckered scar across one brow, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-hobgoblin-oracle-f` — Хобгоблин, оракул (женское)

```
a thickset hobgoblin woman of fifty-five, ruddy wind-chapped skin, orange-red skin, a flat broad nose and dark bristled hair, a puckered scar across one brow, in layered mismatched robes, one eye clouded white, a faint glow at the temples, with a fixed, faintly unsettling stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-hobgoblin-rogue-m` — Хобгоблин, плут (мужское)

```
a scrawny hobgoblin man of fifty-five, pallid skin with visible veins, orange-red skin, a flat broad nose and dark bristled hair, sunken eyes over dark hollows, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-hobgoblin-investigator-m` — Хобгоблин, следователь (мужское)

```
a thickset hobgoblin man of seventy, ruddy wind-chapped skin, orange-red skin, a flat broad nose and dark bristled hair, a heavy jaw and uneven teeth, in a buttoned long coat with a high collar, a magnifying lens on a cord, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-hobgoblin-ranger-m` — Хобгоблин, следопыт (мужское)

```
a heavy-set hobgoblin man of twenty-five, dark skin scarred by old pox, orange-red skin, a flat broad nose and dark bristled hair, a blotched birthmark across one cheek, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-hobgoblin-sorcerer-f` — Хобгоблин, чародей (женское)

```
a stooped hobgoblin woman of twenty-five, sunburnt freckled skin, orange-red skin, a flat broad nose and dark bristled hair, a puckered scar across one brow, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-hobgoblin-champion-f` — Хобгоблин, чемпион (женское)

```
a squat and thick-limbed hobgoblin woman of twenty-five, sunburnt freckled skin, orange-red skin, a flat broad nose and dark bristled hair, a broken nose set crooked, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Человек

### `folk-human-alchemist-f` — Человек, алхимик (женское)

```
a wiry human woman of seventy, sallow skin drawn tight over blunt cheekbones, plain unremarkable human features, a chewed ragged ear and deep crow's feet, in a stained leather apron with bandoliers of glass vials, goggles pushed up on the forehead, with a distracted absorbed look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-bard-m` — Человек, бард (мужское)

```
a squat and thick-limbed human man of seventy, sunburnt freckled skin, plain unremarkable human features, a broken nose set crooked, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-barbarian-f` — Человек, варвар (женское)

```
a gaunt human woman of forty, weather-worn skin, plain unremarkable human features, a heavy jaw and uneven teeth, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-witch-f` — Человек, ведьма (женское)

```
a heavy-set human woman of seventy, pallid skin with visible veins, plain unremarkable human features, a chewed ragged ear and deep crow's feet, in a patched shawl over a shapeless dress, a familiar's paw at the collar, with a sour knowing squint, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-fighter-f` — Человек, воин (женское)

```
a thickset human woman of thirty, weather-worn skin, plain unremarkable human features, sunken eyes over dark hollows, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-wizard-m` — Человек, волшебник (мужское)

```
a soft and running to fat human man past sixty, sallow skin drawn tight over blunt cheekbones, plain unremarkable human features, a missing eye under a plain leather patch, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-druid-f` — Человек, друид (женское)

```
a heavy-set human woman of thirty, ruddy wind-chapped skin, plain unremarkable human features, a chewed ragged ear and deep crow's feet, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-swashbuckler-m` — Человек, дуэлянт (мужское)

```
a broad and stocky human man of thirty-five, dark skin scarred by old pox, plain unremarkable human features, a missing eye under a plain leather patch, in a plumed hat and a slashed doublet, a rapier hilt at the shoulder, with a reckless open grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-cleric-m` — Человек, жрец (мужское)

```
a soft and running to fat human man past sixty, dark skin scarred by old pox, plain unremarkable human features, a broken nose set crooked, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-inventor-m` — Человек, изобретатель (мужское)

```
a broad and stocky human man of sixty, sunburnt freckled skin, plain unremarkable human features, a blotched birthmark across one cheek, in a canvas coat hung with tools, a brass-and-leather mechanical brace at the shoulder, squinting with one eye narrowed, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-monk-f` — Человек, монах (женское)

```
a soft and running to fat human woman of forty-five, dark skin scarred by old pox, plain unremarkable human features, sunken eyes over dark hollows, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-oracle-f` — Человек, оракул (женское)

```
a thickset human woman of seventy, sunburnt freckled skin, plain unremarkable human features, a chewed ragged ear and deep crow's feet, in layered mismatched robes, one eye clouded white, a faint glow at the temples, with a fixed, faintly unsettling stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-rogue-f` — Человек, плут (женское)

```
a wiry human woman of sixty, dark skin scarred by old pox, plain unremarkable human features, a blotched birthmark across one cheek, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-investigator-m` — Человек, следователь (мужское)

```
a gaunt human man of twenty-five, sunburnt freckled skin, plain unremarkable human features, a puckered scar across one brow, in a buttoned long coat with a high collar, a magnifying lens on a cord, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-ranger-f` — Человек, следопыт (женское)

```
a squat and thick-limbed human woman of forty, ruddy wind-chapped skin, plain unremarkable human features, a heavy jaw and uneven teeth, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-sorcerer-m` — Человек, чародей (мужское)

```
a heavy-set human man of fifty-five, sallow skin drawn tight over blunt cheekbones, plain unremarkable human features, a blotched birthmark across one cheek, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-champion-m` — Человек, чемпион (мужское)

```
a soft and running to fat human man of fifty, pallid skin with visible veins, plain unremarkable human features, a missing eye under a plain leather patch, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Эльф

### `folk-elf-alchemist-m` — Эльф, алхимик (мужское)

```
a soft and running to fat elf man past sixty, sallow skin drawn tight over blunt cheekbones, long pointed ears, high sharp cheekbones and large slanted eyes, a puckered scar across one brow, in a stained leather apron with bandoliers of glass vials, goggles pushed up on the forehead, with a distracted absorbed look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-bard-f` — Эльф, бард (женское)

```
a squat and thick-limbed elf woman of fifty-five, weather-worn skin, long pointed ears, high sharp cheekbones and large slanted eyes, a missing eye under a plain leather patch, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-barbarian-m` — Эльф, варвар (мужское)

```
a gaunt elf man of thirty, dark skin scarred by old pox, long pointed ears, high sharp cheekbones and large slanted eyes, a heavy jaw and uneven teeth, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-witch-m` — Эльф, ведьма (мужское)

```
a gaunt elf man of fifty, sallow skin drawn tight over blunt cheekbones, long pointed ears, high sharp cheekbones and large slanted eyes, sunken eyes over dark hollows, in a patched shawl over a shapeless dress, a familiar's paw at the collar, with a sour knowing squint, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-fighter-m` — Эльф, воин (мужское)

```
a scrawny elf man of fifty, weather-worn skin, long pointed ears, high sharp cheekbones and large slanted eyes, sunken eyes over dark hollows, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-wizard-f` — Эльф, волшебник (женское)

```
a wiry elf woman of fifty-five, sunburnt freckled skin, long pointed ears, high sharp cheekbones and large slanted eyes, a heavy jaw and uneven teeth, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-druid-m` — Эльф, друид (мужское)

```
a heavy-set elf man of seventy, sunburnt freckled skin, long pointed ears, high sharp cheekbones and large slanted eyes, a heavy jaw and uneven teeth, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-swashbuckler-f` — Эльф, дуэлянт (женское)

```
a gaunt elf woman of seventy, weather-worn skin, long pointed ears, high sharp cheekbones and large slanted eyes, a missing eye under a plain leather patch, in a plumed hat and a slashed doublet, a rapier hilt at the shoulder, with a reckless open grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-cleric-f` — Эльф, жрец (женское)

```
a stooped elf woman of thirty-five, dark skin scarred by old pox, long pointed ears, high sharp cheekbones and large slanted eyes, sunken eyes over dark hollows, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-inventor-f` — Эльф, изобретатель (женское)

```
a gaunt elf woman of twenty-five, sallow skin drawn tight over blunt cheekbones, long pointed ears, high sharp cheekbones and large slanted eyes, a heavy jaw and uneven teeth, in a canvas coat hung with tools, a brass-and-leather mechanical brace at the shoulder, squinting with one eye narrowed, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-monk-m` — Эльф, монах (мужское)

```
a stooped elf man of forty-five, ruddy wind-chapped skin, long pointed ears, high sharp cheekbones and large slanted eyes, a heavy jaw and uneven teeth, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-oracle-m` — Эльф, оракул (мужское)

```
a wiry elf man of thirty-five, weather-worn skin, long pointed ears, high sharp cheekbones and large slanted eyes, a missing eye under a plain leather patch, in layered mismatched robes, one eye clouded white, a faint glow at the temples, with a fixed, faintly unsettling stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-rogue-m` — Эльф, плут (мужское)

```
a heavy-set elf man of fifty, ruddy wind-chapped skin, long pointed ears, high sharp cheekbones and large slanted eyes, a heavy jaw and uneven teeth, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-investigator-f` — Эльф, следователь (женское)

```
a rangy elf woman of fifty, weather-worn skin, long pointed ears, high sharp cheekbones and large slanted eyes, a broken nose set crooked, in a buttoned long coat with a high collar, a magnifying lens on a cord, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-ranger-m` — Эльф, следопыт (мужское)

```
a squat and thick-limbed elf man of forty-five, sunburnt freckled skin, long pointed ears, high sharp cheekbones and large slanted eyes, a missing eye under a plain leather patch, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-sorcerer-f` — Эльф, чародей (женское)

```
a stooped elf woman of thirty-five, weather-worn skin, long pointed ears, high sharp cheekbones and large slanted eyes, cropped uneven hair over a shaved scalp, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-champion-f` — Эльф, чемпион (женское)

```
a stooped elf woman of sixty, dark skin scarred by old pox, long pointed ears, high sharp cheekbones and large slanted eyes, cropped uneven hair over a shaved scalp, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```


## Ящеролюд

### `folk-lizardfolk-alchemist-m` — Ящеролюд, алхимик (мужское)

```
a rangy lizardfolk man of fifty-five, green scaled hide, a long snout and a frilled crest, a missing eye under a plain leather patch, in a stained leather apron with bandoliers of glass vials, goggles pushed up on the forehead, with a distracted absorbed look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-lizardfolk-bard-m` — Ящеролюд, бард (мужское)

```
a soft and running to fat lizardfolk man of sixty, green scaled hide, a long snout and a frilled crest, cropped uneven hair over a shaved scalp, in a travel-worn coat with a bright sash, the neck of a lute rising past the shoulder, with a knowing half-smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-lizardfolk-barbarian-f` — Ящеролюд, варвар (женское)

```
a heavy-set lizardfolk woman of thirty-five, green scaled hide, a long snout and a frilled crest, a broken nose set crooked, with war paint smeared across the face and a fur pelt over bare scarred shoulders, a great axe blade at the shoulder, roaring, cords standing out on the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-lizardfolk-witch-m` — Ящеролюд, ведьма (мужское)

```
a heavy-set lizardfolk man of thirty-five, green scaled hide, a long snout and a frilled crest, cropped uneven hair over a shaved scalp, in a patched shawl over a shapeless dress, a familiar's paw at the collar, with a sour knowing squint, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-lizardfolk-fighter-f` — Ящеролюд, воин (женское)

```
a squat and thick-limbed lizardfolk woman of fifty, green scaled hide, a long snout and a frilled crest, sunken eyes over dark hollows, in a dented steel breastplate and pauldrons, a notched sword hilt rising past the shoulder, snarling with bared teeth, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-lizardfolk-wizard-m` — Ящеролюд, волшебник (мужское)

```
a wiry lizardfolk man of forty, green scaled hide, a long snout and a frilled crest, a broken nose set crooked, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a tired sullen look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-lizardfolk-druid-f` — Ящеролюд, друид (женское)

```
a heavy-set lizardfolk woman of fifty, green scaled hide, a long snout and a frilled crest, a puckered scar across one brow, in rough hide and woven grasses, antlers or a wreath of living branches in the hair, with a distant unreadable calm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-lizardfolk-swashbuckler-f` — Ящеролюд, дуэлянт (женское)

```
a gaunt lizardfolk woman of fifty-five, green scaled hide, a long snout and a frilled crest, a blotched birthmark across one cheek, in a plumed hat and a slashed doublet, a rapier hilt at the shoulder, with a reckless open grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-lizardfolk-cleric-m` — Ящеролюд, жрец (мужское)

```
a wiry lizardfolk man past sixty, green scaled hide, a long snout and a frilled crest, a heavy jaw and uneven teeth, in embroidered vestments with a heavy holy symbol hanging on a chain, with a severe humourless look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-lizardfolk-inventor-f` — Ящеролюд, изобретатель (женское)

```
a wiry lizardfolk woman of twenty-five, green scaled hide, a long snout and a frilled crest, a blotched birthmark across one cheek, in a canvas coat hung with tools, a brass-and-leather mechanical brace at the shoulder, squinting with one eye narrowed, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-lizardfolk-monk-f` — Ящеролюд, монах (женское)

```
a squat and thick-limbed lizardfolk woman of fifty-five, green scaled hide, a long snout and a frilled crest, a blotched birthmark across one cheek, in a plain wrapped tunic with bound forearms, no armour at all, with an even, entirely still expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-lizardfolk-oracle-m` — Ящеролюд, оракул (мужское)

```
a rangy lizardfolk man of sixty, green scaled hide, a long snout and a frilled crest, a blotched birthmark across one cheek, in layered mismatched robes, one eye clouded white, a faint glow at the temples, with a fixed, faintly unsettling stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-lizardfolk-rogue-f` — Ящеролюд, плут (женское)

```
a broad and stocky lizardfolk woman of forty, green scaled hide, a long snout and a frilled crest, a missing eye under a plain leather patch, in a dark hood with a half-mask pulled down to the chin, a dagger held point-up beside the cheek, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-lizardfolk-investigator-f` — Ящеролюд, следователь (женское)

```
a scrawny lizardfolk woman of fifty, green scaled hide, a long snout and a frilled crest, cropped uneven hair over a shaved scalp, in a buttoned long coat with a high collar, a magnifying lens on a cord, with a sharp appraising look, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-lizardfolk-ranger-f` — Ящеролюд, следопыт (женское)

```
a rangy lizardfolk woman of seventy, green scaled hide, a long snout and a frilled crest, a chewed ragged ear and deep crow's feet, in a hooded cloak with a fur collar, a bowstring across the chest and fletchings over the shoulder, with a wary sidelong watchfulness, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-lizardfolk-sorcerer-m` — Ящеролюд, чародей (мужское)

```
a gaunt lizardfolk man of thirty-five, green scaled hide, a long snout and a frilled crest, cropped uneven hair over a shaved scalp, in a loose embroidered coat, faint sparks creeping up the neck, with a defiant lifted chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-lizardfolk-champion-m` — Ящеролюд, чемпион (мужское)

```
a soft and running to fat lizardfolk man of thirty, green scaled hide, a long snout and a frilled crest, a blotched birthmark across one cheek, in polished plate with a winged crest and the edge of a shield at the shoulder, with a steady unblinking stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```
