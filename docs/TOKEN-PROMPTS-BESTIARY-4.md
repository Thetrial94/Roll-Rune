# Промпты: четыре недостающих существа справочника

В справочнике мира двенадцать записей бестиария, и у четырёх из них лица нет:
виверна, тролль, грифон и мимик. Их фишки на карте показываются кружком с
буквой, а карточка в справочнике — пустой заглушкой.

Огр в этом списке не значится намеренно: ему уже подставлено лицо холмового
великана (`bestiary/ogre` → `hill-giant`), и оно достаточно близко.

## Имена файлов

Ключ из заголовка плюс расширение: `foe-wyvern.png`. Складывать в ту же папку,
что и остальные; приложение подхватит их само.

## Правила

Существа рисуются иначе, чем люди: у них нет «портрета по грудь». Нужна голова
и плечи целиком в кадре, взгляд в сторону зрителя, никакого пейзажа за спиной.
Читаемость в мелком размере важнее детализации: на карте фишка размером в
сорок восемь точек.

В отрицательный промпт: `full body, wide shot, landscape background, cute,
chibi, glossy highlights, concept art, artstation, cinematic lighting`.

---

## Виверна

Двуногий дракон с крыльями вместо передних лап и ядовитым жалом на хвосте.
Отличать от дракона: морда проще, рогов нет, взгляд звериный, а не разумный.

### `foe-wyvern` — Виверна

```
the head and shoulders of a wyvern, a two-legged winged reptile with a blunt horned snout and no forelimbs, ridged brow over a slit yellow eye, dull olive and rust scales with cracked plating along the jaw, leathery wing membrane rising behind the shoulder, the barbed sting of the tail curling into the frame, mouth part-open on rows of small teeth, animal not intelligent in the eyes, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, turned towards the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

---

## Тролль

Долговязый, костлявый, с зелёно-серой кожей и вечно затягивающимися ранами.
Главная примета — регенерация: на нём должны быть свежие рубцы разной давности.

### `foe-troll` — Тролль

```
the head and shoulders of a troll, a gaunt long-limbed giant with rubbery green-grey hide, a heavy underslung jaw with crooked tusks and a flattened nose, small deep-set eyes under a bony brow, lank colourless hair hung with twigs, half-healed gashes across the cheek and collarbone at different stages of closing, one ear torn and regrowing, hunched and rangy, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

---

## Грифон

Орёл спереди, лев сзади. В кадре только передняя половина, поэтому важно, чтобы
читался именно клюв с перьями, а не просто орёл.

### `foe-griffon` — Грифон

```
the head and shoulders of a griffon, an eagle's head with a heavy hooked beak and a fierce amber eye, banded brown and cream feathers over the neck and breast, the tawny fur of a lion's shoulder beginning where the feathers end, a folded wing rising behind, feathers ragged from weather and old fights, beak part-open, hand-painted fantasy RPG token portrait, head and shoulders centred in the frame, turned towards the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```

---

## Мимик

Сложность в том, что мимик — это сундук, который только что перестал быть
сундуком. Нужен момент превращения: дерево ещё узнаётся, но уже раскрылось
пастью.

### `foe-mimic` — Мимик

```
a mimic caught mid-transformation, a battered wooden treasure chest whose lid has split into a gaping maw lined with uneven yellow teeth, a long ridged tongue lolling over the iron banding, warped planks bulging into flesh at the corners, two small mismatched eyes opening in the woodgrain above the lock, a pseudopod of wood and sinew reaching out of frame, glistening adhesive strands between the jaws, hand-painted fantasy RPG token portrait, the chest centred and filling the frame, facing the viewer, readable at small size, muted earthy palette, soft even light from the upper left, transparent background, square 512x512
```
