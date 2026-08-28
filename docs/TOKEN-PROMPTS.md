# Промпты для картинок существ

Фишка на карте — это круг, внутри которого приложение показывает картинку.
Поэтому нужен **портрет по грудь**, а не вид сверху: на клетке в 48 точек
узнаётся именно морда, а не макушка.

## Общие правила

Прозрачный фон, существо по центру, смотрит на зрителя, светлые и тёмные пятна
не сливаются — картинка будет уменьшена до 96 точек. Никаких рамок и колец:
рамку рисует само приложение, разного цвета для игрока, союзника и противника.

Отрицательный промпт, если сервис его спрашивает:

```
frame, circle border, ring, badge, text, watermark, signature, full body, feet,
background scenery, landscape, multiple characters, weapon close-up
```

(«multiple characters» уберите для «Гоблинской банды» — там их трое намеренно.)

## Куда сохранять

Папка `tokens`, имя файла — ключ существа из списка ниже: `goblin-warrior.png`
и так далее. Ключи менять нельзя, по ним приложение находит картинку.

---

### `goblin-warrior` — Гоблин-воин

```
a snarling green goblin warrior with big ears and sharp teeth, wearing scraps of leather armour, gripping a crude curved blade, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `goblin-commando` — Гоблин-командо

```
a lean goblin scout in dark leathers with a short bow over the shoulder, war paint across the face, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `goblin-rabble` — Гоблинский сброд

```
a scrawny ragged goblin with wide frightened eyes, clutching a rusty knife, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `goblin-get-gang` — Гоблинская банда

```
three small goblins crowded together shoulder to shoulder, grinning, waving crude weapons, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `big-boss-goblin` — Гоблин — большой босс

```
a fat goblin chieftain in a crooked iron crown and stolen plate, gold teeth, cruel grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `boggard-scout` — Боггард-разведчик

```
a green frog-folk scout with bulging eyes and wet mottled skin, reeds tied to the shoulder, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `boggard-warrior` — Боггард-воин

```
a heavy frog-folk warrior with a thick jaw and a bone club on the shoulder, swamp mud on the skin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `boggard-swampseer` — Боггард — болотный провидец

```
an old frog-folk shaman with a horned bone mask, beads and swamp moss around the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `boggard-cultist` — Боггард-культист

```
a frog-folk cultist in a dark hood with a crude idol pendant, eyes half closed in prayer, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `boggard-dreadknot` — Боггард-дреднот

```
a huge armoured frog-folk brute with knotted rope armour and a spiked club, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `bugbear-prowler` — Багбир-скиталец

```
a hulking shaggy bugbear with a flat snout and yellow eyes, creeping forward, long blade in hand, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `bugbear-tormentor` — Багбир-мучитель

```
a scarred bugbear torturer with iron rings in the ears, holding barbed hooks, cruel expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `harpy` — Гарпия

```
a harpy with a pale woman's face, matted feathers and clawed wings raised, mouth open in song, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `basilisk` — Василиск

```
a heavy eight-legged reptile with a spined crest and glowing pale eyes, scaly grey-green hide, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hill-giant` — Холмовой великан

```
a fat brutish giant with a sloping brow and rotten teeth, wearing hides, huge club on the shoulder, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `stone-giant` — Каменный великан

```
a tall grey-skinned giant with a stony craggy face and calm eyes, simple leather straps, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `frost-giant` — Ледяной великан

```
a pale blue-skinned giant with a frost-crusted beard and fur cloak, breath steaming, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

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

---

## Чего не нужно

Опасностям — копейной ловушке, ядовитому газу, руне призыва, паровым клапанам,
мороку и гневу — картинки не нужны: на карте они и так помечаются значком
и цветом, а портрета у ловушки не бывает.

Всего в списке 37 существ. Если делать не всё, начните с тех, кто попадается
чаще: гоблины (четыре вида), боггарды, багбиры, крысолюд, питон, гарпия.
