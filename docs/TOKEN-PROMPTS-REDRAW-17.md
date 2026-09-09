# Промпты: семнадцать портретов на перерисовку

Эти семнадцать нарисованы на белом. В квадрате они смотрятся студийным кадром,
а кружком на карте — наклейкой со светлым ободком: приложение кладёт портрет в
круг, и фон внутри круга становится полем монеты. У остальных четырёхсот
портретов фон тёмный или живописный, и эти семнадцать выбиваются из набора.

Разбор считал долю почти белых пикселей в кольце у края кадра. Порядок ниже —
от худшего:

| Ключ | Кто | Белого по краю |
| --- | --- | --- |
| `npc-bandit` | Разбойник | 52% |
| `harpy` | Гарпия | 48% |
| `boggard-scout` | Боггард-разведчик | 47% |
| `boggard-swampseer` | Боггард — болотный провидец | 46% |
| `hill-giant` | Холмовой великан | 41% |
| `boggard-warrior` | Боггард-воин | 41% |
| `goblin-commando` | Гоблин-командо | 41% |
| `boggard-dreadknot` | Боггард-дреднот | 35% |
| `bugbear-tormentor` | Багбир-мучитель | 34% |
| `goblin-warrior` | Гоблин-воин | 33% |
| `npc-bandit-2` | Разбойник с тесаком | 31% |
| `goblin-get-gang` | Гоблинская банда | 25% |
| `bugbear-prowler` | Багбир-скиталец | 24% |
| `goblin-rabble` | Гоблинский сброд | 18% |
| `big-boss-goblin` | Гоблин — большой босс | 14% |
| `npc-bandit-chief` | Главарь шайки | 11% |
| `basilisk` | Василиск | 10% |

## Имена файлов

Ключ из таблицы плюс расширение: `npc-bandit.png`. Ключи те же, что сейчас, —
старые портреты заменятся сами, сопоставлять ничего не нужно.

## Что делать с готовыми

```bash
cd site
python3 scripts/prepare-tokens.py <папка с генерациями>
```

Скрипт обрежет по голове и плечам, сожмёт до 256 точек и перепишет список.

## Правила для всех семнадцати

**Главное — фон.** Не белый, не светло-серый, не студийный градиент, не
«вырезано на прозрачном». Нужен тёмный или средне-тёмный фон, который читается
как продолжение картинки: дымка, глубина леса, камень пещеры, сумеречное небо.
Он должен быть **темнее фигуры** — тогда в круге фишка выглядит медальоном, а
не наклейкой.

**Голова и плечи целиком в кадре**, взгляд в сторону зрителя. Портрета по грудь
достаточно; в полный рост рисовать не надо — круг всё равно возьмёт только
голову, и лицо окажется размером в пуговицу.

**Читаемость важнее детализации**: на карте фишка размером в сорок восемь точек.
Крупный силуэт, ясный контур, один смысловой центр.

**Палитра набора** — приглушённая: тёмная зелень, охра, серый камень, тёплый
акцент огня или металла. Без неоновых цветов и без глянца.

Отрицательный промпт для всех семнадцати:

```
white background, plain background, studio backdrop, isolated on white, transparent background, cut out, sticker, drop shadow, vignette frame, full body, wide shot, cute, chibi, glossy highlights, concept art sheet, artstation, cinematic lens flare, text, watermark
```

Общий хвост промпта (дописывается к каждому):

```
hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, turned towards the viewer, dark atmospheric background clearly darker than the subject, readable at small size, muted earthy palette, soft even light from the upper left, square 1024x1024
```

---

## Разбойники

Трое из одной шайки — их стоит рисовать похожими по свету и фону, чтобы за
столом читалось, что это одни и те же люди.

### `npc-bandit` — Разбойник

```
the head and shoulders of a human highway robber in a deep hood of oiled brown wool, a lean weathered face with a short beard and a scar through one eyebrow, wary narrowed eyes, a studded leather gorget and a worn strap crossing the chest, the hilt of a sword rising past his shoulder, set against the dark tangled interior of a night forest with faint mist between the trunks, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, turned towards the viewer, dark atmospheric background clearly darker than the subject, readable at small size, muted earthy palette, soft even light from the upper left, square 1024x1024
```

### `npc-bandit-2` — Разбойник с тесаком

```
the head and shoulders of a brutish human bandit with a shaved scalp and a broken nose, blood spattered across one cheek, small mean eyes and a jaw set in a snarl, a filthy linen shirt open at the throat under a leather jerkin, the broad blade of a cleaver held up beside his face, set against dark woodland at dusk with smoke drifting behind him, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, turned towards the viewer, dark atmospheric background clearly darker than the subject, readable at small size, muted earthy palette, soft even light from the upper left, square 1024x1024
```

### `npc-bandit-chief` — Главарь шайки

```
the head and shoulders of a bandit chieftain, an older human with iron-grey hair tied back and a heavy jaw, cold appraising eyes and a long healed scar down the neck, a stolen officer's gorget worn over mismatched brigandine, a fur mantle across the shoulders, one gold earring, set against the dark interior of a forest camp with the low orange glow of a fire behind him, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, turned towards the viewer, dark atmospheric background clearly darker than the subject, readable at small size, muted earthy palette, soft even light from the upper left, square 1024x1024
```

---

## Боггарды

Жабьи гуманоиды с болот. Главное — не сделать их милыми лягушками: у боггарда
широкая пасть, тяжёлые надбровья и взгляд без выражения. Фон у всех четверых —
болотная зелень и туман, он же и решает задачу с белым.

### `boggard-scout` — Боггард-разведчик

```
the head and shoulders of a boggard, a toad-like humanoid with damp mottled green and ochre skin, a wide lipless mouth and heavy brow ridges over round unblinking amber eyes, a swollen throat sac, wet skin catching the light in patches, reeds and cord lashed across one shoulder, hunting spear shaft crossing behind, set against dense dark swamp foliage and low mist, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, turned towards the viewer, dark atmospheric background clearly darker than the subject, readable at small size, muted earthy palette, soft even light from the upper left, square 1024x1024
```

### `boggard-warrior` — Боггард-воин

```
the head and shoulders of a boggard warrior, a heavy-built toad humanoid with warty olive hide scarred across the shoulder, jaw set wide, small hard eyes under a bony brow, a crude iron collar and bone fetishes at the throat, the notched blade of a swamp-forged axe rising past the shoulder, set against black standing water and dark reeds under a heavy sky, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, turned towards the viewer, dark atmospheric background clearly darker than the subject, readable at small size, muted earthy palette, soft even light from the upper left, square 1024x1024
```

### `boggard-swampseer` — Боггард — болотный провидец

```
the head and shoulders of a boggard shaman, an old toad humanoid with pale grey-green hide gone dry and cracked at the jaw, one eye clouded white, a headdress of heron feathers and swamp bone, strings of shells and dried frogs across the chest, faint blue-green witchlight from below catching the underside of the jaw, set against deep dark swamp and hanging moss, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, turned towards the viewer, dark atmospheric background clearly darker than the subject, readable at small size, muted earthy palette with a cold green accent, square 1024x1024
```

### `boggard-dreadknot` — Боггард-дреднот

Это отряд, а не один боггард: в кадре трое-четверо плечом к плечу, передний
крупнее.

```
a tight knot of four boggard warriors shoulder to shoulder, the foremost large and filling most of the frame with the others crowding behind at different heights, warty green and brown hide, wide lipless mouths, spears and hooked blades bristling above the group, cords and bone charms, water running off their skin, set against black swamp water and dark reeds in fog, hand-painted fantasy RPG token portrait, the group centred and filling the frame, facing the viewer, dark atmospheric background clearly darker than the subjects, readable at small size, muted earthy palette, soft even light from the upper left, square 1024x1024
```

---

## Гоблины

Пятеро. Важно, чтобы они читались одной породой: большая голова, огромные уши,
острые зубы, тощая шея. Различать их надо снаряжением и выражением, а не
телосложением.

### `goblin-warrior` — Гоблин-воин

```
the head and shoulders of a goblin, an oversized head on a scrawny neck, huge pointed ears, sickly green skin stretched over a bony skull, a wide grin of small sharp teeth, bright yellow eyes too close together, a dented iron cap and a scavenged leather strap, the edge of a rusty blade at the shoulder, set against the dark stone of a cave mouth with firelight glinting from below, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, turned towards the viewer, dark atmospheric background clearly darker than the subject, readable at small size, muted earthy palette, square 1024x1024
```

### `goblin-commando` — Гоблин-командо

```
the head and shoulders of a goblin commando, huge ears laid back, green skin daubed with streaks of dark mud as camouflage, a strip of cloth tied across the brow, sharp teeth bared in concentration rather than glee, a bundle of arrows and a bowstring crossing the chest, twigs worked into the harness, set against dark undergrowth at night with faint moonlight, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, turned towards the viewer, dark atmospheric background clearly darker than the subject, readable at small size, muted earthy palette, square 1024x1024
```

### `big-boss-goblin` — Гоблин — большой босс

```
the head and shoulders of a goblin chieftain, fatter and broader than a common goblin with a bull neck and a heavy jaw, huge notched ears hung with stolen rings, deep green skin, a wide cruel grin of filed teeth, a battered helmet far too large sitting crooked, a cloak of mismatched pelts and a necklace of coins and teeth, set against the dark smoky interior of a goblin hall with low red firelight, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, turned towards the viewer, dark atmospheric background clearly darker than the subject, readable at small size, muted earthy palette, square 1024x1024
```

### `goblin-rabble` — Гоблинский сброд

Отряд. Много голов, мелкие, разной высоты — в мелком размере должна читаться
именно толпа, а не один гоблин.

```
a swarming rabble of goblins packed into the frame, six or seven scrawny green heads at different heights and angles, huge ears overlapping, mouths open in a shriek, mismatched scavenged helmets and rags, crude spears and torches jutting up between them, no single figure dominating, set against a dark cave interior with smoke and low firelight, hand-painted fantasy RPG token portrait, the crowd filling the frame, facing the viewer, dark atmospheric background clearly darker than the subjects, readable at small size as a mass rather than an individual, muted earthy palette, square 1024x1024
```

### `goblin-get-gang` — Гоблинская банда

Тоже отряд, но снаряжённый: не сброд с палками, а банда с оружием.

```
a gang of four goblins crowded shoulder to shoulder, the foremost leaning towards the viewer with a knowing grin, the others behind at different heights, green skin and huge ears, matched scavenged armour of boiled leather and iron plate, hooked blades and a shortbow raised above the group, a stolen banner scrap on a pole behind, set against a dark cave passage with warm firelight from one side, hand-painted fantasy RPG token portrait, the group centred and filling the frame, facing the viewer, dark atmospheric background clearly darker than the subjects, readable at small size, muted earthy palette, square 1024x1024
```

---

## Багбиры

Крупные лохматые родичи гоблинов. Не медведи и не орки: длинные конечности,
большие уши, вытянутая морда, взгляд хищника, который умеет ждать.

### `bugbear-prowler` — Багбир-скиталец

```
the head and shoulders of a bugbear, a tall shaggy goblinoid with coarse brown-grey fur over a long muzzle, large mobile ears turned forward, small dark eyes with a predator's stillness, a wide mouth part-open on yellow fangs, matted fur braided with cord and small bones, a strip of dark hide across the shoulder, set against deep forest shadow at night, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, turned towards the viewer, dark atmospheric background clearly darker than the subject, readable at small size, muted earthy palette, square 1024x1024
```

### `bugbear-tormentor` — Багбир-мучитель

```
the head and shoulders of a bugbear tormentor, rust-brown shaggy fur matted into cords, a long scarred muzzle with a torn lip exposing fangs on one side, one ear ragged, eyes narrowed with unpleasant patience, a crude iron mask strap across the brow, hooks and chains hung at the shoulder, set against the dark stone of an underground chamber with a single low red light, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, turned towards the viewer, dark atmospheric background clearly darker than the subject, readable at small size, muted earthy palette with a dull red accent, square 1024x1024
```

---

## Остальные

### `harpy` — Гарпия

Птица с человеческим лицом, а не женщина с крыльями: в кадре должно читаться,
что лицо — часть птицы.

```
the head and shoulders of a harpy, a hunched carrion bird whose face is disturbingly human, gaunt features set into a mask of grey feathers, hollow cheeks and a lipless mouth open mid-cry, black eyes without whites, ragged brown and grey plumage rising from the shoulders in place of hair, a folded wing behind with broken quills, bare scaly neck, set against a dark cliff face under heavy cloud, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, turned towards the viewer, dark atmospheric background clearly darker than the subject, readable at small size, muted earthy palette, square 1024x1024
```

### `hill-giant` — Холмовой великан

```
the head and shoulders of a hill giant, a huge coarse-featured humanoid with a sloping brow and small dull eyes, a heavy underbite, sun-reddened weathered skin over thick fat and muscle, greasy hair hung with twigs, a beard matted with grease, a hide cloak knotted at one shoulder and a crude iron ring through the ear, the club haft resting against the shoulder, set against a dark hillside under heavy overcast, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, turned towards the viewer, dark atmospheric background clearly darker than the subject, readable at small size, muted earthy palette, square 1024x1024
```

### `basilisk` — Василиск

```
the head and shoulders of a basilisk, a heavy eight-legged reptile with a blunt armoured skull and a fringe of dull spines down the neck, dusty brown and grey scales with cracked plating, a wide flat mouth of small teeth, and one enormous pale eye ringed with yellow that holds the viewer, the beginning of a second pair of forelimbs at the frame's edge, stone dust on the scales, set against the dark interior of a rocky den scattered with weathered stone figures barely visible in the gloom, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, turned towards the viewer, dark atmospheric background clearly darker than the subject, readable at small size, muted earthy palette, square 1024x1024
```
