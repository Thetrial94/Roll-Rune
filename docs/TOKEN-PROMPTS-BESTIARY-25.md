# Промпты: двадцать пять существ пополнения

Пополнения 1.71.0 и 1.72.0 добавили в бестиарий двадцать пять записей, и
своего лица нет ни у одной. Пока фишка берёт близкий портрет по таблице замен
в `lib/token-art.ts` — скелет-страж показывается костяным рыцарем, медвесыч
медведем, титанозавр стегозавром. Замена проверяется второй: как только в
наборе появится файл с ключом самого существа, он победит автоматически, и
менять в коде ничего не придётся.

## Имена файлов

Ключ из заголовка плюс расширение: `skeleton-guard.png`, `owlbear.png`. Ключи
здесь совпадают с ключами записей бестиария — это не приставочные `foe-` и
`beast-`, а сами идентификаторы существ, поэтому фишка, поставленная из боя,
найдёт портрет сама.

Готовые картинки не кладутся в набор руками. Сложить их в отдельную папку и
прогнать через скрипт — он кадрирует голову, ужимает до 256 точек, сохраняет
`.webp` в `site/public/tokens/` и сам переписывает `lib/token-art-list.ts`:

```bash
cd site && python3 scripts/prepare-tokens.py ~/новые-фишки
```

## Правила

Существа рисуются иначе, чем люди: у них нет «портрета по грудь». Нужна голова
и плечи целиком в кадре, взгляд в сторону зрителя, никакого пейзажа за спиной.
Читаемость в мелком размере важнее детализации: на карте фишка размером в сорок
восемь точек, и если морда занимает четверть кадра, на фишке не видно ничего.

Размер генерации — как у последних партий: чем крупнее, тем лучше, 1254×1254
подходит. Стилизацию в минимум, `--style raw`.

Отрицательный промпт:

```
full body, wide shot, landscape background, frame, circle border, ring, badge,
text, watermark, signature, cute, chibi, glossy highlights, concept art,
artstation, cinematic lighting, photograph, 3d render
```

Существа сгруппированы по родству: их удобнее генерировать пачкой, потому что
внутри группы держится один палитрой и одна манера. Нежить не должна выйти
пятью разными стилями.

---

## Нежить — 6

Общее для группы: кожа и кость мертвы, но глаза светятся — это единственный
источник цвета на всём портрете. Свет холодный, палитра серо-зелёная, ничего
глянцевого. Разница между шестью — в том, насколько далеко зашло разложение и
сколько осталось от человека.

### `skeleton-guard` — Скелет-страж

Уровень −1, безмозглая нежить с ятаганом. Голая кость, никакого мяса, шлем
трухлявый.

```
the skull and shoulders of an animated skeleton guard, bare yellowed bone with hairline cracks and green mould in the sutures, empty eye sockets lit by a dim cold red spark deep inside, jaw slightly open on worn teeth, a corroded iron cap sitting crooked on the cranium, rotted leather straps and a rusted mail collar hanging off clavicles, cobwebs between the ribs, no flesh anywhere, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `skeletal-champion` — Скелет-воитель

Уровень 2, тот же скелет, но при жизни был воином и помнит об этом: доспех
целый, поза прямая, в глазницах огонь ярче.

```
the skull and shoulders of a skeletal champion, bare bone darkened to old ivory, a dented steel helm with a torn plume still fixed to it, pauldrons of blackened plate over the shoulder bones, a tattered surcoat of faded crimson across the chest, eye sockets burning with a steady pale blue flame, jaw set and closed, the bearing of a soldier rather than a shambling corpse, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `zombie-shambler` — Зомби-ходок

Уровень −1, медленный и тупой. Мясо ещё есть, но оно уже поплыло; глаза
мутные, без огня — это единственная нежить в группе без свечения.

```
the head and shoulders of a shambling zombie, grey-green bloated flesh sloughing from the cheekbone to bare the jaw, milky clouded eyes with no light in them, lips pulled back from broken teeth, matted hair stuck to the scalp with grave dirt, the collar of a rotted homespun shirt half torn away from a discoloured shoulder, slack vacant expression, slow and mindless, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `ghoul-stalker` — Гуль-преследователь

Уровень 1, быстрый трупоед с параличом в когтях. Не гниёт как зомби — он
высох: кожа натянута, живот пустой, зубы длинные.

```
the head and shoulders of a ghoul, a lean corpse-eater with grey skin drawn tight over the skull, cheeks hollowed and lips shrivelled back from long yellow fangs, pointed ears, sunken eyes with a hungry yellow gleam, sparse dark hair in patches, sinewy neck with cords standing out, clawed fingertips raised at the edge of the frame, crouched and quick rather than shambling, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `wight` — Умертвие

Уровень 3, умный мертвец в кургане, бьёт кинжалом и когтем. Похоже на воина,
но лицо серое и высохшее, а глаза горят как угли.

```
the head and shoulders of a wight, a barrow-dwelling undead warrior with ash-grey desiccated skin stretched over sharp features, deep-set eyes burning a dull ember orange, thin colourless lips over even teeth, long grey hair braided at the temple in the old fashion, a torque of tarnished gold at the throat, corroded scale armour over the shoulders, intelligent and cold rather than feral, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `wraith` — Злой дух

Уровень 6, бестелесная нежить. Главное отличие от всех прочих: у него нет тела
— края портрета должны растворяться в дым, а не обрываться.

```
the head and shoulders of a wraith, an incorporeal undead spirit made of dark smoke, the shape of a gaunt hooded face suggested rather than drawn, cheekbones and brow visible where the shadow thickens, two points of cold white light where the eyes would be, the hood and shoulders dissolving into ragged streamers of vapour at the edges, nothing solid anywhere in the figure, no skin and no bone, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted cold grey palette, soft even light from the upper left, transparent background, square 512x512
```

---

## Гуманоиды — 3

Здесь наоборот: всё живое, тёплое, с грязью и потом. Это не чудовища, а бойцы,
и лицо должно быть лицом.

### `kobold-warrior` — Кобольд-боец

Уровень −1, маленький, чешуйчатый, родня драконам. Не ящерица: морда собачья,
взгляд смышлёный и трусоватый.

```
the head and shoulders of a kobold warrior, a small dog-snouted reptilian humanoid with fine rust-red scales, a short pair of backswept horns above large amber eyes with slit pupils, narrow jaw crowded with needle teeth, frilled ears laid back, a scavenged leather cap and a mail collar three sizes too big, wary cunning expression with a hint of cowardice, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `orc-brute` — Орк-громила

Уровень 0, простой боец с дубиной. Зелёно-серая кожа, клыки снизу, лицо
широкое и битое.

```
the head and shoulders of an orc brute, a heavy-browed humanoid with grey-green skin and a broad flat nose broken flat, lower tusks jutting past the upper lip, small dark eyes under a shelf of bone, a shaved scalp with a stiff black topknot and old raid scars across the temple, iron ring through one ear, a shoulder of studded hide over a thick neck, bad-tempered and unsubtle, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `ogre-warrior` — Огр-боец

Уровень 3, большой великан. Отличать от орка: голова непропорционально мелкая
к плечам, взгляд пустой, кожа розовато-жёлтая, а не зелёная.

```
the head and shoulders of an ogre warrior, a huge dull-witted giant with sallow pinkish hide gone leathery from sun, a small head set low on massive sloping shoulders, one eye drooping lower than the other under a heavy brow, wide slack mouth with uneven teeth, greasy hair hacked short, filthy sacking and a knotted rope harness across the chest, stupid and mean, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

---

## Звери — 5

Группа про то, что зверь не позирует. Взгляд животный, без мысли; пасть либо
закрыта, либо в работе, но не «улыбается».

### `wolf` — Волк

Уровень 1. Обычный лесной волк, никакой мистики. Отличать от собаки: морда
длиннее, глаза жёлтые и поставлены косее.

```
the head and shoulders of a wolf, a lean grey timber wolf with a long narrow muzzle and dense winter guard hair, pale yellow eyes set at a slant, ears pricked forward, black lip lifted just enough to show the canine, ruff of coarse fur standing at the shoulders, frost on the whiskers, wholly animal with no human intelligence in the face, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `hunting-spider` — Паук-охотник

Уровень 1. Паук размером с собаку. На фишке в сорок восемь точек паука
выдаёт силуэт глаз и хелицер — их и надо ставить в центр.

```
the front of a hunting spider the size of a dog, eight glossy black eyes in two rows above a pair of hairy chelicerae with dark curved fangs, dense brown and grey banded bristles across the cephalothorax, two forelegs raised into the frame with visible claw tips, no web and no cocoon, chitin matte rather than shiny, hand-painted fantasy RPG token portrait, head and forelimbs centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `owlbear` — Медвесыч

Уровень 4. Сова спереди, медведь сзади. В кадре только перед, поэтому клюв и
перьевой воротник обязаны читаться, иначе выйдет просто медведь.

```
the head and shoulders of an owlbear, a bear-bodied monster with the head of a great horned owl, a heavy hooked beak of horn-yellow, huge round orange eyes ringed by a facial disc of barred brown feathers, feathered ear tufts, the feathers of the neck giving way to shaggy brown bear fur at the shoulders, one clawed forepaw at the edge of the frame, hunched and territorial, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `manticore` — Мантикора

Уровень 6. Львиное тело, человеческое лицо, крылья и хвост с иглами, которыми
она стреляет. Лицо человеческое — но неправильное, и это должно быть неприятно.

```
the head and shoulders of a manticore, a lion-bodied beast with a broad almost-human face framed by a tawny mane, the features subtly wrong in their proportions, a wide mouth opened on three rows of needle teeth, cold pale eyes, leathery bat wing rising behind one shoulder, the spiked tail arching into the frame with several barbed quills half loosed, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `titanosaur` — Титанозавр

Уровень 16. Гигантский завропод. Он не хищник и не должен выглядеть злым:
опасность в размере, а не в морде. Масштаб задавать шкурой и складками.

```
the head and neck of a titanosaur, a colossal long-necked sauropod, a small blunt head on a neck as thick as a tower, grey-brown hide in deep leathery folds with bony scutes along the spine, tiny mild eye under a heavy lid, nostrils high on the skull, flocks of small birds settled on the neck for scale, herbivore and placid rather than predatory, hand-painted fantasy RPG token portrait, head and neck centred in the frame, turned towards the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

---

## Феи и растения — 2

Здесь палитра уходит от земляной к зелёной и лунной. Обе записи — про
красоту с изъяном.

### `dryad` — Дриада

Уровень 3, нимфа, привязанная к дереву, с первобытными заклинаниями. Не
эльфийка: кожа кора, волосы листва, но лицо мягкое.

```
the head and shoulders of a dryad, a tree nymph whose skin is smooth pale birch bark seamed with fine lenticels, hair of living leaves in late-summer green shading to bronze at the tips, small budding twigs growing from the temples like a coronet, deep green eyes with no whites, moss along the collarbone, a gentle unhurried face that is not quite human, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted green and earthy palette, soft even light from the upper left, transparent background, square 512x512
```

### `ankou` — Анку

Уровень 14, фея смерти с теневыми двойниками. Отличать от злого духа: анку
телесен, он в доспехе и с косой, но тело соткано из тьмы.

```
the head and shoulders of an ankou, a fey harbinger of death, a tall figure in blackened funerary plate armour, the visor of the helm open onto a face of solid shadow with two slits of cold silver light, a ragged mantle of raven feathers over the pauldrons, the shaft of a long scythe crossing behind the shoulder, faint doubled outlines of the same silhouette echoing at the edges of the figure, solid and armoured rather than ghostly, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted cold palette with silver accents, soft even light from the upper left, transparent background, square 512x512
```

---

## Конструкция — 1

### `animated-armor` — Живая броня

Уровень 2, безмозглая конструкция. Главное: внутри пусто. Забрало должно
показывать темноту, а не лицо.

```
the head and shoulders of a suit of animated armour, an empty helm and breastplate standing upright with nothing inside, the raised visor showing only darkness with two faint points of green witchlight, hammered steel gone grey with age and streaked with rust down the cheek plates, a dent across the brow, pauldrons and a mail collar with no neck between them, straps hanging loose, no face and no body anywhere, hand-painted fantasy RPG token portrait, helm and shoulders centred in the frame, facing the viewer, readable at small size, muted steel and earthy palette, soft even light from the upper left, transparent background, square 512x512
```

---

## Владыки — 8

Восемь существ уровня 12 и выше. Их видят раз за кампанию, и они должны
отличаться от рядовых не деталями, а весом: больше контраста, больше цвета,
взгляд разумный.

### `lich` — Лич

Уровень 12, нежить-заклинатель с пугающим присутствием. Не скелет-страж в
короне: тут важна воля в глазах и то, что он сам себя таким сделал.

```
the skull and shoulders of a lich, an undead archmage, parchment skin shrunken onto the skull and split at the cheek to show bone beneath, eye sockets holding two steady points of violet fire, a plain iron circlet set with one dull gem, robes of deep indigo and mouldered gold brocade over narrow shoulders, a phylactery on a chain at the throat, faint runes drifting in the air beside the temple, cold intelligence and absolute patience in the face, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted palette with violet accents, soft even light from the upper left, transparent background, square 512x512
```

### `sea-serpent` — Морской змей

Уровень 12, гигантский водный зверь, опрокидывает корабли. Не дракон: лап нет,
рогов нет, морда рыбья.

```
the head and neck of a sea serpent, a colossal marine reptile with a long wedge-shaped head, no limbs and no horns, glistening blue-green scales shading to a pale belly, a ridged dorsal crest of translucent membrane running back from the skull, round black eye with a gold rim, jaws parted on backward-curving teeth, barbels trailing from the lower jaw, seawater sheeting off the scales, hand-painted fantasy RPG token portrait, head and neck centred in the frame, turned towards the viewer, readable at small size, muted blue-green palette, soft even light from the upper left, transparent background, square 512x512
```

### `veiled-master` — Скрытый владыка

Уровень 14, водная аберрация с ошеломляющим свечением, клыками, когтями и
щупальцами. Главная примета — глаза, от которых нельзя отвести взгляд.

```
the head and shoulders of a veiled master, an aquatic aberration with a smooth amphibian skull and mottled violet-grey skin, four luminous eyes in a vertical row glowing a soft hypnotic blue, a lipless mouth ringed with small hooked fangs, a nest of short muscular tentacles growing from the jaw and shoulders, gill slits at the neck, wet skin with a faint iridescence, alien and unmistakably intelligent, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted violet and deep blue palette, soft even light from the upper left, transparent background, square 512x512
```

### `phoenix` — Феникс

Уровень 15, огненный зверь с пламенным оперением. Единственный портрет
партии, где свет идёт от самого существа, — про это и надо просить отдельно.

```
the head and shoulders of a phoenix, a great bird whose plumage burns, feathers of gold and orange shading into live flame at the tips, a crest of fire swept back from the skull, a curved beak of pale horn, a black eye with a ring of white heat around it, embers rising from the neck feathers, the light in the picture coming from the bird itself rather than from outside, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, warm gold and ember palette, transparent background, square 512x512
```

### `simurgh` — Симург

Уровень 18, добрый зверь с аурой спокойствия. Отличать от феникса: он не
горит, он благороден. Птица с чертами пса и павлина, взгляд мудрый.

```
the head and shoulders of a simurgh, a vast benevolent bird with the head of a noble hound and the plumage of a peacock, feathers of deep teal and copper with eyespots along the neck ruff, long silver-white whiskers trailing from the muzzle, calm dark eyes with an old and kindly intelligence, a crest of trailing plumes, a faint clean aura of pale light around the head, serene and dignified rather than fierce, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, teal and copper palette, soft even light from the upper left, transparent background, square 512x512
```

### `kraken` — Кракен

Уровень 18, гигантский водный зверь, меняющий погоду. Морда головоногого:
мантия, глаз размером с щит, клюв между щупалец.

```
the head and mantle of a kraken, a colossal cephalopod with a bullet-shaped mantle of deep red-purple hide scarred by old whale-hunts, one enormous golden eye with a horizontal black pupil dominating the frame, thick muscular arms wreathing in from below with rows of toothed suckers, the black horny beak just visible between them, wet skin flushing with shifting colour, storm-dark water behind the figure only as a suggestion, hand-painted fantasy RPG token portrait, head and mantle centred in the frame, turned towards the viewer, readable at small size, deep red and blue-black palette, soft even light from the upper left, transparent background, square 512x512
```

### `ancient-red-dragon` — Древний красный дракон

Уровень 19, самый сильный противник справочника. Отличать от виверны, которая
уже есть в наборе: рога, разум в глазах, тяжёлая надбровная дуга.

```
the head and shoulders of an ancient red dragon, a massive horned draconic skull with a long array of backswept horns and a frill of spines, deep crimson scales over the crown darkening to near-black at the jaw, plates chipped and scorched by centuries, a slit-pupilled eye of molten gold with unmistakable intelligence behind it, smoke curling from the nostrils and a red glow between the teeth of the closed jaw, a heavy shoulder of armoured scale filling the lower frame, ancient and arrogant, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, deep crimson and ember palette, soft even light from the upper left, transparent background, square 512x512
```

### `minotaur` — Минотавр

Уровень 4, чудовище-гуманоид. В группе владык он по уровню лишний, но по
облику — тот же случай: бычья голова на человеческих плечах, и важно, чтобы
не вышел просто бык.

```
the head and shoulders of a minotaur, a bull-headed humanoid with coarse black-brown hide over heavy human shoulders, a broad bovine skull with a wet dark muzzle and a brass ring through the septum, thick horns curving forward with one tip broken and capped in bronze, small deep-set eyes with a cruel human awareness in them, a mane of matted hair between the horns, breath steaming, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

---

## Порядок

Разумный первый заход — шесть нежити: их видно в игре чаще всего, они идут на
низких уровнях, и группа сама по себе цельная. Дальше гуманоиды и звери, а
восемь владык можно оставить напоследок: до них доживают не все кампании.

После генерации — `scripts/prepare-tokens.py` на папку с картинками, и всё:
ключи в список он впишет сам. Замены из `CREATURE_ART_ALIAS` удалять не нужно,
свой ключ проверяется первым и победит сам. Партию можно сдавать по группам —
скрипт можно гонять сколько угодно раз, он собирает список по содержимому папки
с портретами.
