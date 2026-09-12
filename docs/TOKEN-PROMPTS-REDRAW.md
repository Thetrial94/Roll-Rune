# Промпты: двадцать пять портретов на перерисовку

Это всё, что осталось в наборе **непрозрачным**. Остальные пятьсот шестьдесят
семь портретов фона не имеют вовсе.

## Почему именно эти

11 сентября чёрный фон снят у четырёхсот сорока портретов заливкой от кромки. У
этих двадцати пяти фон светлый или живописный, и заливке там не за что
зацепиться: порог по яркости съел бы бледную кожу, волосы и светлую чешую. Им
нужен не вырез, а перерисовка.

Список не выписан руками: он сверяется проверкой
`site/lib/token-art-unique.test.ts` с тем, что и правда лежит в наборе
непрозрачным. Перерисовали один — он уходит и из набора непрозрачных, и отсюда.

## Фон — прозрачный, и только он

**`transparent background`.** Не белый и не тёмный.

Про это стоит сказать отдельно, потому что я сам однажды ошибся. В прежней
редакции этого файла я просил «тёмный атмосферный фон, заметно темнее героя»:
приложение кладёт портрет в круг фишки, и белый фон в круге читается наклейкой
со светлым ободком, а тёмный — полем монеты. Рассуждение было верным ровно до
того дня, когда набор стал прозрачным. С тех пор двадцать пять картинок с ночным
лесом были бы единственными непрозрачными квадратами среди пяти с половиной
сотен — та же беда, только в новой обёртке.

И задним числом такой фон не снять: вырез работает заливкой по **ровному
чёрному**, а у живописного фона есть рисунок и полутона, и зацепиться там не за
что.

## Имена файлов

Ключ из заголовка плюс расширение: `npc-bandit.png`. Ключи те же, что сейчас, —
старые портреты заменятся сами, сопоставлять ничего не нужно. Размер 512×512.

## Что делать с готовыми

```bash
cd site
python3 scripts/prepare-tokens.py <папка с генерациями>
```

Скрипт сам кадрирует, ужмёт до 256×256 и сохранит прозрачность. Прежняя картинка
не затирается: она переезжает в следующий свободный вариант (`basilisk-2`).

---

### `basilisk` — Василиск

```
a heavy eight-legged reptile with a spined crest and glowing pale eyes, scaly grey-green hide, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `big-boss-goblin` — Гоблин — большой босс

```
a fat goblin chieftain in a crooked iron crown and stolen plate, gold teeth, cruel grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `boggard-cultist` — Боггард-культист

```
a frog-folk cultist in a dark hood with a crude idol pendant, eyes half closed in prayer, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `boggard-dreadknot` — Боггард-дреднот

```
a huge armoured frog-folk brute with knotted rope armour and a spiked club, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `boggard-scout` — Боггард-разведчик

```
a green frog-folk scout with bulging eyes and wet mottled skin, reeds tied to the shoulder, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `boggard-swampseer` — Боггард — болотный провидец

```
an old frog-folk shaman with a horned bone mask, beads and swamp moss around the neck, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `boggard-warrior` — Боггард-воин

```
a heavy frog-folk warrior with a thick jaw and a bone club on the shoulder, swamp mud on the skin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `bugbear-prowler` — Багбир-скиталец

```
a hulking shaggy bugbear with a flat snout and yellow eyes, creeping forward, long blade in hand, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `bugbear-tormentor` — Багбир-мучитель

```
a scarred bugbear torturer with iron rings in the ears, holding barbed hooks, cruel expression, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-wizard-2` — Тифлинг, волшебник — второй вариант

Это прежний вариант того же сочетания: основным в сентябре стал новый портрет. Промпт взят у основного — рисуйте другое лицо в той же роли.

```
a lean and sinewy tiefling woman of twenty-five, one horn broken short, scaly patches at the temples and black eyes, a chewed ragged ear and deep crow's feet, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `folk-tiefling-wizard-3` — Тифлинг, волшебник — третий вариант

Это прежний вариант того же сочетания: основным в сентябре стал новый портрет. Промпт взят у основного — рисуйте другое лицо в той же роли.

```
a lean and sinewy tiefling woman of twenty-five, one horn broken short, scaly patches at the temples and black eyes, a chewed ragged ear and deep crow's feet, in a heavy high-collared robe with a starred trim, an open grimoire clutched to the chest, with a crooked mocking grin, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `frost-giant` — Ледяной великан

```
a pale blue-skinned giant with a frost-crusted beard and fur cloak, breath steaming, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `goblin-commando` — Гоблин-командо

```
a lean goblin scout in dark leathers with a short bow over the shoulder, war paint across the face, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `goblin-get-gang` — Гоблинская банда

```
three small goblins crowded together shoulder to shoulder, grinning, waving crude weapons, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `goblin-rabble` — Гоблинский сброд

```
a scrawny ragged goblin with wide frightened eyes, clutching a rusty knife, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `goblin-warrior` — Гоблин-воин

```
a snarling green goblin warrior with big ears and sharp teeth, wearing scraps of leather armour, gripping a crude curved blade, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `harpy` — Гарпия

```
a harpy with a pale woman's face, matted feathers and clawed wings raised, mouth open in song, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hill-giant` — Холмовой великан

```
a fat brutish giant with a sloping brow and rotten teeth, wearing hides, huge club on the shoulder, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-bandit-2` — Разбойник с тесаком

Промпт был написан под тёмный фон — здесь он переписан на прозрачный, герой не изменился.

```
the head and shoulders of a brutish human bandit with a shaved scalp and a broken nose, blood spattered across one cheek, small mean eyes and a jaw set in a snarl, a filthy linen shirt open at the throat under a leather jerkin, the broad blade of a cleaver held up beside his face, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, turned towards the viewer, transparent background, readable at small size, muted earthy palette, soft even light from the upper left, square 512x512
```

### `npc-bandit-chief` — Главарь шайки

```
a barrel-chested outlaw chief past sixty, bald and sunburnt with grey stubble, one eye milky and blind, a fur-trimmed cloak over mismatched looted armour, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-bandit-woman` — Разбойница

```
a gaunt human woman of forty with hollow cheeks and a knotted scar splitting one eyebrow, hair hacked short and uneven, chipped teeth, studded leather too wide for her bony shoulders, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-bandit` — Разбойник

```
a heavy-set human bandit of fifty with jowls and a sunburnt peeling nose broken crooked, thin greasy grey-streaked hair, one front tooth missing, patched leather straining over a soft belly, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-guard-woman` — Стражница

```
a broad square-jawed woman of thirty-five with sunburnt cheeks and a white scar across the chin, head shaved at the sides, mail and a plain tabard, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `npc-guard` — Городской стражник

```
a paunchy human guard of forty-five with a double chin bulging under the mail coif, sparse moustache, heavy-lidded bored eyes, a dented open helmet, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `stone-giant` — Каменный великан

```
a tall grey-skinned giant with a stony craggy face and calm eyes, simple leather straps, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```
