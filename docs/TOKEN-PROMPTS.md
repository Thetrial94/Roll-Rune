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

(«multiple characters» уберите для «Гоблинской банды» — там их трое намеренно.)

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
нет и быть не должно — это не отдельные существа, а роли, поэтому промпты для
них собраны отдельно.

Правила те же: портрет по грудь, прозрачный фон, взгляд на зрителя.
В отрицательный промпт для людей стоит добавить `modern clothing, photograph,
3d render` — иначе вместо разбойника нет-нет да и выйдет фотография человека
в куртке.

## Противники за столом

Роли, которые попадаются чаще всего. По умолчанию это люди — если нужен
эльф-разбойник или дварф-стражник, скажите, напишу отдельный промпт.

### `npc-bandit` — Разбойник

```
a rough human bandit in a worn hood and patched leather, stubble and a crooked nose, a notched shortsword held near the shoulder, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-bandit-woman` — Разбойница

```
a hard-eyed human woman in a raised hood and studded leather, dark braid over one shoulder, a knife held point-up beside her face, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-bandit-chief` — Главарь шайки

```
a broad-shouldered human outlaw chief in a fur-trimmed cloak over mismatched looted armour, a long scar across one cheek, a confident crooked grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-guard` — Городской стражник

```
a human city guard in a mail coif and a plain tabard, open-faced helmet, the butt of a spear rising past his shoulder, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-guard-captain` — Капитан стражи

```
an older human guard captain in polished steel pauldrons and a red sash, grey moustache, stern set jaw, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-mercenary` — Наёмник

```
a weathered human sellsword in scuffed brigandine and leather straps, short beard, a thin scar on the chin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-archer` — Лучник

```
a lean human archer in a green hood, bowstring crossing the chest, fletchings of arrows rising over the shoulder, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-knight` — Рыцарь

```
a human knight in a steel gorget and an open visored helmet, embroidered surcoat, calm disciplined gaze, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-cultist` — Культист

```
a human cultist in a deep grey hood, a painted symbol on the forehead, hollow fixed stare, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-cult-leader` — Глава культа

```
a human cult leader in dark robes and an antlered headdress, painted face, arms crossed at the chest, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-priest` — Жрец

```
a human priest in heavy embroidered robes, a large holy symbol on a chain, hands folded, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-mage` — Наёмный маг

```
a human mage in a high-collared robe, silver rings on raised fingers, a faint spark of light in the palm, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-thug` — Громила

```
a hulking human brute with a shaved head and a broken nose, a studded club resting on his shoulder, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-assassin` — Убийца

```
a human assassin in a dark hood and a cloth face wrap, only sharp narrowed eyes visible, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-scout` — Разведчик

```
a human scout in a leaf-patterned cloak with the hood down, wind-tangled hair, alert watchful eyes, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-pirate` — Пират

```
a human pirate in a striped bandana and an open weathered coat, a gold ring in the ear, sun-burnt face, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-hunter` — Охотник

```
a human hunter in furs with a wolf-tooth necklace, hair tied back, a bow stave rising behind the shoulder, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-noble` — Дворянин

```
a haughty human noble in a velvet doublet with a jewelled chain, neatly trimmed beard, chin lifted, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

## Народы

По одному портрету на каждую расу из справочника. Годится и для дружелюбного
встречного, и для противника — разбойник с лицом полуорка убеждает сильнее,
чем безымянный кружок.

### `folk-human` — Люди

```
a human adventurer in travel-worn leather and a wool cloak, open friendly face, hair tied back, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-elf` — Эльфы

```
an elf with long pointed ears and sharp fine features, silver hair over one shoulder, a circlet of thin leaves, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-dwarf` — Дварфы

```
a dwarf with a thick braided beard clasped in gold rings, heavy brows, mail shirt at the shoulders, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-halfling` — Полурослики

```
a halfling with round cheeks and curly hair, bright cheerful eyes, a patched travelling coat with brass buttons, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-orc` — Полуорки

```
a half-orc with green-grey skin, small lower tusks and a heavy jaw, black hair in a topknot, leather shoulder guard, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-gnome` — Гномы

```
a gnome with a large nose and wild bright blue hair, oversized goggles pushed up on the forehead, tinkerer's vest, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-half-elf` — Полуэльфы

```
a half-elf with faintly pointed ears and human features, dark wavy hair, a plain travelling cloak, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-aasimar` — Аазимары

```
an aasimar with luminous golden eyes and a faint halo of warm light behind the head, pale hair, white and gold robes, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling` — Тифлинги

```
a tiefling with curved dark horns, red skin and solid amber eyes, black hair swept back, high collar, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-catfolk` — Кошки-люди

```
a catfolk with a spotted furred face, slit-pupil eyes and tufted ears, a beaded collar of carved bone, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-kobold` — Кобольды

```
a small kobold with red scales, a short snout and bright yellow eyes, a crest of quills, oversized leather hood, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-goblin-hero` — Гоблины (играбельная раса)

```
a cheerful goblin adventurer with huge ears and a wide toothy smile, bright curious eyes, a patchwork scarf, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

## Герои по классам

Для фишек игроков: каждый берёт ту, что ближе к его персонажу. Раса намеренно
не задана — по портрету читается ремесло, а не народ.

### `hero-fighter` — Воин

```
an armoured warrior in a dented steel breastplate and pauldrons, short cropped hair, a sword hilt rising past the shoulder, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hero-wizard` — Волшебник

```
a scholarly spellcaster in a deep blue robe with a starred collar, spectacles low on the nose, an open book held to the chest, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hero-rogue` — Плут

```
a nimble thief in a dark hood and a half-mask lowered to the chin, a smirk, lockpicks tucked behind the ear, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hero-cleric` — Жрец

```
a devout healer in white and gold vestments, a radiant holy symbol raised in one hand, serene expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hero-ranger` — Следопыт

```
a wilderness tracker in a hooded green cloak with a fur collar, a hawk feather in the hair, bowstring across the chest, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hero-champion` — Чемпион

```
a holy knight in gleaming plate with a winged crest, a shield edge visible at the shoulder, resolute gaze, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hero-barbarian` — Варвар

```
a fierce warrior with war paint across the face and a wolf pelt over bare muscular shoulders, wild braided hair, shouting, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hero-bard` — Бард

```
a charming performer in a feathered hat and an embroidered coat, the neck of a lute rising past the shoulder, playful smile, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hero-monk` — Монах

```
a calm martial artist in a simple sleeveless robe with wrapped forearms, shaved head, one fist raised in a ready stance, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hero-sorcerer` — Чародей

```
a wild-eyed spellcaster with faintly glowing veins on the temple and sparks drifting from the hair, loose flowing collar, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hero-druid` — Друид

```
a weathered nature priest in bark-brown robes with antlers woven into the hair, moss and leaves at the collar, gentle eyes, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

---

## Чего не нужно

Опасностям — копейной ловушке, ядовитому газу, руне призыва, паровым клапанам,
мороку и гневу — картинки не нужны: на карте они и так помечаются значком
и цветом, а портрета у ловушки не бывает.

## Порядок работы

Всего в файле 78 портретов: 37 существ, 18 противников-людей, 12 народов и
11 классов. Делать всё сразу незачем — набор пополняется, а приложение
показывает то, что есть, остальные фишки остаются кружком с буквой.

Если начинать, то с людей: за столом они попадаются чаще любого чудовища.
Разумный первый заход — разбойник, разбойница, главарь, стражник, наёмник,
лучник, культист, громила. Потом народы, потом классы для фишек игроков,
и уже потом остальной бестиарий: гоблины (четыре вида), боггарды, багбиры,
крысолюд, питон, гарпия.
