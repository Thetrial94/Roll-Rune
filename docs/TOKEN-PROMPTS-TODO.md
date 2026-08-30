# Промпты: что осталось нарисовать

Здесь только то, чего ещё нет в наборе. Готовых портретов 23, в этом
файле — 200 оставшихся. Сделанное сюда не попало, повторять ничего не нужно.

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

Двести штук за раз никто не осилит, поэтому разделы идут по убыванию пользы:
сперва люди-противники, потом существа бестиария, потом народы и классы, и в
самом конце — сто тридцать два сочетания «раса + класс». Первых двух разделов
(тридцать девять картинок) хватает, чтобы почти любой бой перестал быть
кружками с буквами.

---

## Противники-люди — 19

Роли, которые за столом попадаются чаще любого чудовища. По умолчанию люди.

### `npc-bandit-youth` — Молодой разбойник

```
a scrawny human boy of sixteen with jug ears, blotchy spotted skin and a thin neck, an oversized hood swallowing his head, frightened defiant stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-guard-captain` — Капитан стражи

```
a lean grey-haired captain near sixty, deep lines around a hooked nose, a healed cut through the lip pulling his mouth crooked, steel pauldrons and a red sash, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-mercenary` — Наёмник

```
a thick-necked sellsword of forty-five with a cauliflower ear and a flattened nose, shaved head under stubble, scuffed brigandine, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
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

### `npc-pirate` — Пират

```
a toothless man of fifty-five with a deep-lined leathery face and a tattooed neck, straggly beard tied with a scrap of ribbon, striped bandana, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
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

## Существа бестиария — 20

Ключ совпадает с ключом записи бестиария, поэтому фишка, поставленная из боя,
подхватит портрет сама.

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

### `giant-frilled-lizard` — Гигантская плащеносная ящерица

```
a large lizard with a wide spread neck frill, orange and brown scales, mouth open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `stegosaurus` — Стегозавр

```
a stegosaurus head and back with double rows of plates and a spiked tail behind, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `chimera` — Химера

```
a chimera with a lion head, a goat head and a dragon head side by side, mane and horns, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `bida` — Бида

```
a serpentine horror with a human-like face and a long coiling body, cold hypnotic eyes, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `greater-hell-hound` — Высший адский гончий

```
a black hound with burning orange eyes and smoke curling from its jaws, embers in the fur, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `eshmok` — Эшмок (осиный демон)

```
a wasp demon with black chitin, folded translucent wings and a barbed stinger over the shoulder, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `adult-rime-dragon` — Взрослый инеевый дракон

```
a dragon head in profile-front with pale blue scales, icicle horns and frost on the snout, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `adult-magma-dragon` — Взрослый магмовый дракон

```
a dragon head with black basalt scales and glowing molten cracks, smoke from the nostrils, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `ancient-mocking-dragon` — Древний насмешливый дракон

```
an ancient dragon head with iridescent purple scales and a sly grinning expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `elemental-tsunami` — Стихийное цунами

```
a towering wave shaped into a roaring face of water, foam for teeth, spray around it, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `baomal` — Баомал

```
a monstrous armoured beast with a rocky shell, wide toothy maw and tiny eyes, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

## Народы — 18

По портрету на народ, у ходовых — по два. Обычные жители: с возрастом, весом
и шрамами, а не образцы красоты.

### `folk-human` — Люди

```
a plain broad-faced human woman of forty-five with weather-reddened cheeks, a gap between her front teeth and a grey-streaked braid, wool cloak, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-human-2` — Люди — второй вариант

```
a lanky human man of twenty-five with a long jaw, uneven stubble and a crooked healed nose, travel-worn leather, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf` — Эльфы

```
a very old elf with papery skin drawn tight over sharp cheekbones, thin white hair, one long ear notched by an old cut, faded silk collar, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf-2` — Эльфы — второй вариант

```
a young elf with a narrow beak of a nose, freckles across the cheekbones and hair shorn close on one side, plain leather jerkin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf` — Дварфы

```
a squat dwarf with a huge tangled beard, a bulbous nose covered in broken veins, bushy brows and a bald sunburnt crown, mail shirt, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf-2` — Дварфы — второй вариант

```
a stout dwarf woman of middle age with a thick braided beard, deep frown lines and a chipped tooth, a soot-smudged cheek, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling` — Полурослики

```
a plump elderly halfling with heavy jowls, wild grey curls and small round spectacles low on a button nose, patched waistcoat, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling-2` — Полурослики — второй вариант

```
a skinny young halfling with big ears, sunburnt peeling shoulders and a chipped front tooth, a scarf wound twice around the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc` — Полуорки

```
a heavy half-orc woman with green-grey skin, crooked lower tusks and a chewed ragged ear, black hair in a rough knot, leather shoulder guard, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc-2` — Полуорки — второй вариант

```
a lean older half-orc man with sunken cheeks, grey stubble over green-grey skin and a broken tusk, deep scars along the jaw, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome` — Гномы

```
a wizened gnome with an enormous nose, deep wrinkles and wispy faded blue hair standing on end, cracked goggles pushed onto the forehead, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf` — Полуэльфы

```
a lanky half-elf of thirty with faintly pointed uneven ears, acne-scarred cheeks and dark hair tied back badly, plain cloak, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar` — Аазимары

```
a middle-aged aasimar with a broad flat nose and heavy brows, luminous golden eyes and a faint halo of warm light, plain white and gold robes, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling` — Тифлинги

```
a tiefling with one horn broken short and scaly patches spreading across the temples, a heavy jaw and solid amber eyes, high collar, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-2` — Тифлинги — второй вариант

```
an old tiefling woman with cracked red skin, curled yellowed horns and thin white hair, a jagged scar where one horn was sawn off, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk` — Кошки-люди

```
an old catfolk with patchy spotted fur, a torn ear and one blind milky eye, whiskers broken short, beaded bone collar, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold` — Кобольды

```
a scrawny kobold with dull chipped red scales, a cracked crest quill and a bent snout, oversized leather hood, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-hero` — Гоблины (играбельная раса)

```
a wiry goblin with a warty scalp, one chewed ear and a wide gap-toothed grin, huge mismatched eyes, patchwork scarf, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

## Классы без расы — 11

Для фишек игроков: по портрету читается ремесло, а не народ.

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

### `hero-cleric` — Жрец

```
a stout middle-aged healer with a round kind face and a double chin, hair pinned under a plain veil, white and gold vestments, holy symbol raised, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hero-ranger` — Следопыт

```
a lean tracker of forty-five with wind-burnt skin, squint lines and a scar across one cheek, hooded green cloak with a fur collar, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hero-champion` — Чемпион

```
a heavy broad-shouldered knight in gleaming plate with a winged crest, a blunt jaw and a nose broken twice, close-cropped hair, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hero-barbarian` — Варвар

```
a massive warrior with war paint over a wide flat face, a wolf pelt on bare scarred shoulders, matted braids, roaring, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hero-bard` — Бард

```
a plump performer of thirty-five with a double chin and a pencil moustache, a feathered hat askew, the neck of a lute past the shoulder, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hero-monk` — Монах

```
a sinewy older martial artist with a shaved head, a knotted ear and burn scars along the wrapped forearms, simple sleeveless robe, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hero-sorcerer` — Чародей

```
a gangly young spellcaster with a long neck, uneven teeth and faintly glowing veins at the temple, sparks drifting from unkempt hair, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hero-druid` — Друид

```
a weathered nature priest of sixty with a broad sunburnt face and a wart on the cheek, antlers woven into matted grey hair, bark-brown robes, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

## Раса и класс — 132

Все сочетания из справочника. Годятся и для персонажей игроков, и для
противников: эльф-плут бывает по обе стороны стола.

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

---

## Уже готово (23)

Эти не нужны: `basilisk`, `big-boss-goblin`, `boggard-cultist`, `boggard-dreadknot`, `boggard-scout`, `boggard-swampseer`, `boggard-warrior`, `bugbear-prowler`, `bugbear-tormentor`, `frost-giant`, `goblin-commando`, `goblin-get-gang`, `goblin-rabble`, `goblin-warrior`, `harpy`, `hill-giant`, `npc-bandit`, `npc-bandit-2`, `npc-bandit-chief`, `npc-bandit-woman`, `npc-guard`, `npc-guard-woman`, `stone-giant`.
