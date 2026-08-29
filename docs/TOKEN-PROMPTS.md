# Промпты для картинок фишек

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

(«multiple characters» уберите для «Гоблинской банды» — там их трое намеренно.
Для людей и прочих народов список длиннее — см. «Почему выходят красавцы».)

## Что уже в программе

23 портрета готовы и лежат в сборке: четыре гоблина, пятеро боггардов, двое
багбиров, три великана, василиск, гарпия, четверо разбойников и двое стражников
(`site/public/tokens`). Существо, поставленное из боя, находит свой портрет
само — ключ набора совпадает с ключом бестиария. Людей и прочие роли мастер
выбирает в панели фишки: «Портрет из набора».

Новые картинки подключаются одной командой из корня сайта:

```
python3 scripts/prepare-tokens.py <папка с картинками> public/tokens
```

Скрипт кадрирует их под круг, ужимает до 256 точек и переписывает список,
по которому программа понимает, какие портреты у неё есть.

## Куда сохранять

Всё в одну папку `tokens`, имя файла — ключ из заголовка: `goblin-warrior.png`,
`npc-bandit.png`, `folk-elf.png`. Ключи менять нельзя, по ним приложение
находит картинку.

Ключи говорят, откуда фишка берётся:

- без приставки — существо из бестиария (`goblin-warrior`, `harpy`). Такую
  картинку приложение подставит само, как только мастер поставит фишку из боя;
- `npc-` — противник-человек: разбойник, стражник, культист. В бестиарии их
  нет, поэтому они выбираются из набора вручную;
- `folk-` — народ из справочника рас;
- `hero-` — класс, для фишек игроков.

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

# Люди и прочие народы

Часть противников — не звери и не нежить, а такие же люди, эльфы и полуорки:
разбойники на дороге, стража на воротах, культисты в подвале. В бестиарии их
нет и быть не должно — это роли, а не существа, поэтому промпты для них
собраны отдельно.

## Почему выходят красавцы

Генератор по умолчанию рисует молодых, симметричных и ухоженных: на таких
картинках его учили. Слово «некрасивый» делу не помогает — отрицания и оценки
он не разбирает, «не милашка» для него просто набор букв.

Помогает другое: назвать возраст числом и описать конкретные приметы. Не
«старый разбойник», а «разбойник пятидесяти лет, обвисшие щёки, сломанный
набок нос, нет переднего зуба». Тогда генератор рисует человека, а не образ.

Приметы, которые работают лучше всего: возраст числом (of fifty, past sixty),
сложение (heavy-set, gaunt, barrel-chested, scrawny), кожа (sunburnt, peeling,
pockmarked, leathery, blotchy), зубы (missing, chipped, protruding, toothless),
волосы (thinning, bald crown, greasy, hacked short), увечья (scar through the
eyebrow, milky blind eye, chewed ear, broken nose). В промптах ниже это уже
проставлено — каждый портрет описывает конкретного человека.

В отрицательный промпт для людей добавьте `beautiful, handsome, flawless skin,
smooth skin, model, modern clothing, photograph, 3d render` — там оценки как
раз к месту.

## Противники за столом

Роли, которые попадаются чаще всего. По умолчанию люди — если нужен
эльф-разбойник или дварф-стражник, скажите, напишу отдельно.

### `npc-bandit` — Разбойник

```
a heavy-set human bandit of fifty with jowls and a sunburnt peeling nose broken crooked, thin greasy grey-streaked hair, one front tooth missing, patched leather straining over a soft belly, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-bandit-woman` — Разбойница

```
a gaunt human woman of forty with hollow cheeks and a knotted scar splitting one eyebrow, hair hacked short and uneven, chipped teeth, studded leather too wide for her bony shoulders, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-bandit-chief` — Главарь шайки

```
a barrel-chested outlaw chief past sixty, bald and sunburnt with grey stubble, one eye milky and blind, a fur-trimmed cloak over mismatched looted armour, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-bandit-youth` — Молодой разбойник

```
a scrawny human boy of sixteen with jug ears, blotchy spotted skin and a thin neck, an oversized hood swallowing his head, frightened defiant stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-guard` — Городской стражник

```
a paunchy human guard of forty-five with a double chin bulging under the mail coif, sparse moustache, heavy-lidded bored eyes, a dented open helmet, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-guard-woman` — Стражница

```
a broad square-jawed woman of thirty-five with sunburnt cheeks and a white scar across the chin, head shaved at the sides, mail and a plain tabard, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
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

## Народы

По портрету на каждую расу из справочника, у ходовых — по два. Это не образцы
красоты, а обычные жители: с возрастом, весом и шрамами. Годится и для
встречного в таверне, и для противника — разбойник с лицом полуорка убеждает
сильнее безымянного кружка.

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

## Раса и класс — отдельным файлом

Сочетания «раса + класс» вынесены в docs/TOKEN-PROMPTS-CLASSES.md: их сто
тридцать два, и здесь они утопили бы всё остальное. Там же сказано, с чего
начать, если делать не всё сразу.

## Герои по классам

Для фишек игроков: каждый берёт ту, что ближе к его персонажу. Раса намеренно
не задана — по портрету читается ремесло, а не народ. Герои тоже разные: есть
толстый бард и старый волшебник, а не одиннадцать юных красавцев.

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

---

## Чего не нужно

Опасностям — копейной ловушке, ядовитому газу, руне призыва, паровым клапанам,
мороку и гневу — картинки не нужны: на карте они и так помечаются значком
и цветом, а портрета у ловушки не бывает.

## Порядок работы

Всего в файле 90 портретов: 37 существ, 24 противника-человека, 18 народов и
11 классов. Делать всё сразу незачем — набор пополняется, а приложение
показывает то, что есть, остальные фишки остаются кружком с буквой.

Если начинать, то с людей: за столом они попадаются чаще любого чудовища.
Разумный первый заход — разбойник, разбойница, главарь, молодой разбойник,
стражник, стражница, наёмник, лучник, культист, громила: десять разных лиц,
и шайка на дороге перестаёт быть десятью одинаковыми кружками. Потом народы, потом классы для фишек игроков,
и уже потом остальной бестиарий: гоблины (четыре вида), боггарды, багбиры,
крысолюд, питон, гарпия.
