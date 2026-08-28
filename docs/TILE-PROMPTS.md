# Промпты для генерации тайлов карты

Каждый промпт готов к вставке целиком — соединять ничего не нужно. Генерируйте
по одному, сохраняйте в папку с указанным именем.

**Отрицательный промпт один на всё** (если сервис его спрашивает):

```
border, frame, framed picture, stone border, rock frame, rocky edges around the image, vignette, scene, diorama, island, isolated patch on a background, grid lines, text, watermark, signature, perspective, horizon, isometric view, characters, creatures, tokens, drop shadow outside the frame, glossy plastic look, photograph, 3d render
```

**Что важно.** Тайлы земли кладутся встык, поэтому нужна бесшовность: если в
сервисе есть переключатель «seamless» или «tiling», включите его — это надёжнее
слов в промпте. Размер 256×256. Свет везде сверху слева.

**Рамок быть не должно.** Если генератор обвёл картинку камнями, бордюром или
затемнением по краю — такой тайл не годится: рамка повторится в каждой клетке
и карта покроется решёткой из камней. Рисунок обязан доходить до самого края и
выглядеть так, будто продолжается за ним. В промптах ниже это уже прописано
несколькими способами; если рамка всё равно вылезает, добавьте в начало слова
`a flat texture swatch of` и уберите из промпта названия предметов вроде
`lake` или `pit`, которые генератор понимает как «нарисуй сцену».

---

## Тайлы местности

### `grass` — трава

Файл `grass/1.png`:

```
lush meadow grass seen from directly above, varied green blades and tufts, a few tiny white and yellow wildflowers, patches of drier yellow-green, thin bare soil showing through in places, dominant colour a soft mid green like #8fae6a, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```

Файл `grass/2.png`:

```
meadow grass seen from directly above, denser and darker than average, clumps of tall grass, scattered clover leaves, small stones half buried, dominant colour a soft mid green like #8fae6a, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```

Файл `grass/3.png`:

```
short trampled grass seen from directly above, worn thin in patches with dry earth showing, sparse blades, a few dandelion leaves, dominant colour a soft mid green like #8fae6a, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `floor` — каменный пол

Файл `floor/1.png`:

```
worn dungeon flagstone floor seen from directly above, irregular rectangular stone slabs with mortar seams, chipped corners, faint hairline cracks, pale warm grey-beige stone like #d8cbb6, fine dust settled in the seams, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```

Файл `floor/2.png`:

```
old flagstone floor seen from directly above, larger square slabs in a regular pattern, a few slabs darker than the rest, worn smooth in the middle, pale warm grey-beige stone like #d8cbb6, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```

Файл `floor/3.png`:

```
cracked stone floor seen from directly above, broken slabs with a spreading crack, gravel and grit in the gaps, pale warm grey-beige stone like #d8cbb6, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `sand` — песок

Файл `sand/1.png`:

```
fine desert sand seen from directly above, gentle wind ripples running across the frame, a scatter of small pebbles, subtle darker and lighter drifts, warm pale sand colour like #e3d3a3, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```

Файл `sand/2.png`:

```
coarse beach sand seen from directly above, damp darker patches, shell fragments and small stones, faint ripple lines, warm pale sand colour like #e3d3a3, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `snow` — снег

Файл `snow/1.png`:

```
fresh snow cover seen from directly above, soft drifts and wind-carved ridges, faint cool blue shadows in the hollows, sparkling crust, a few tiny twigs poking through, almost white like #e8eef2, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```

Файл `snow/2.png`:

```
trodden snow seen from directly above, uneven compacted surface, shallow footprint depressions, grey-brown grit mixed in, faint blue shadows, almost white like #e8eef2, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `ice` — лёд

Файл `ice/1.png`:

```
a continuous sheet of frozen ice seen from directly above, pale blue-white surface like #cfe6f2, a network of fine white cracks, trapped air bubbles, alternating glossy and frosted patches, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```

Файл `ice/2.png`:

```
rough refrozen ice seen from directly above, overlapping plates with white fracture lines, frost feathers at the edges, pale blue-white like #cfe6f2, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `water` — мелкая вода

Файл `water/1.png`:

```
shallow clear water seen from directly above, sandy bottom visible through it, gentle ripples and soft light caustics, gravel and a few stones under the surface, blue-green tint like #6f9fc4, small white foam flecks, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```

Файл `water/2.png`:

```
shallow stream water seen from directly above, current lines running across the frame, pebbles under the surface, glints of reflected light, blue-green tint like #6f9fc4, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `deep` — глубокая вода

Файл `deep/1.png`:

```
an expanse of deep dark water seen from directly above, no bottom and no shore visible, slow broad ripples, cold blue depth like #3f6f95, faint sky reflections on the surface, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```

Файл `deep/2.png`:

```
an expanse of deep still water seen from directly above, almost black, subtle swirling currents, cold blue like #3f6f95, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `swamp` — болото

Файл `swamp/1.png`:

```
an expanse of murky swamp water seen from directly above, brown-green stagnant water mixed with mud, floating duckweed patches, rotting leaves and twigs, a few reed stems poking out, olive tone like #6f7a4a, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```

Файл `swamp/2.png`:

```
boggy mire seen from directly above, wet mud with shallow puddles, moss hummocks, sunken branches, olive tone like #6f7a4a, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `forest` — лес

Файл `forest/1.png`:

```
dense forest canopy seen from directly above, overlapping rounded treetops in several shades of green, dark gaps between the crowns, soft shadows under the branches, dominant green like #5d7f4a, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```

Файл `forest/2.png`:

```
mixed forest canopy seen from directly above, broadleaf crowns and a few darker conifer tops, glimpses of the forest floor between them, dominant green like #5d7f4a, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `bush` — кусты

Файл `bush/1.png`:

```
low shrubs and undergrowth seen from directly above, rounded leafy bushes over grassy ground, some bare twigs, dappled light and shade, fresh green like #6f9152, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```

Файл `bush/2.png`:

```
thorny thicket seen from directly above, tangled low branches and small leaves over dry grass, fresh green like #6f9152, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `tree` — отдельное дерево

Файл `tree/1.png`:

```
a single broadleaf tree seen from directly above, one round dense crown centred in the frame, the trunk barely visible under the leaves, soft shadow falling to the lower right and staying inside the frame, grass around the base, deep green like #4d6b3c, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, the subject fills the entire frame edge to edge with its surroundings running off all four sides, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```

Файл `tree/2.png`:

```
a single old oak seen from directly above, broad irregular crown centred in the frame, thick branches visible through gaps in the foliage, soft shadow to the lower right inside the frame, grass around the base, deep green like #4d6b3c, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, the subject fills the entire frame edge to edge with its surroundings running off all four sides, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `rubble` — обломки

Файл `rubble/1.png`:

```
broken stone rubble seen from directly above, angular fragments of grey stone in many sizes, gravel and dust between them, lit from the upper left so each fragment has a small shadow, warm grey like #9c8f7d, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```

Файл `rubble/2.png`:

```
collapsed masonry seen from directly above, shattered blocks and brick pieces, powdery dust, a few splinters of wood, warm grey like #9c8f7d, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `wall` — стена

Файл `wall/1.png`:

```
the top surface of a thick stone wall seen from directly above, tightly fitted rectangular blocks of dark grey-brown stone like #4a4038 with mortar joints, worn rounded edges, only the top of the masonry visible, no floor around it, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```

Файл `wall/2.png`:

```
the top surface of an old castle wall seen from directly above, irregular stone blocks of different sizes, moss in the joints, dark grey-brown stone like #4a4038, only the top of the masonry visible, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `door` — закрытая дверь

Файл `door/1.png`:

```
seen from directly above, a closed wooden door filling a stone doorway, five vertical planks of warm brown wood like #8a5a2b, two horizontal iron bands, a round iron handle, grey stone jambs along the top and bottom edges of the frame, stone floor visible at the very edges, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, the subject fills the entire frame edge to edge with its surroundings running off all four sides, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `doorOpen` — открытая дверь

Файл `doorOpen/1.png`:

```
seen from directly above, an open wooden door swung aside against one jamb, the empty stone doorway showing the floor through it, warm brown wooden leaf like #d3a05e, grey stone jambs along the top and bottom edges of the frame, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, the subject fills the entire frame edge to edge with its surroundings running off all four sides, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `window` — окно

Файл `window/1.png`:

```
seen from directly above, a narrow window opening in a thick stone wall, pale blue glass like #9fc6d8 in a dark frame with a central mullion, dark grey masonry on both sides of the opening, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, the subject fills the entire frame edge to edge with its surroundings running off all four sides, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `road` — дорога

Файл `road/1.png`:

```
a packed dirt road running straight from one edge to the opposite edge seen from directly above, compacted earth with gravel, faint wheel ruts along it, grass creeping in along both sides, warm brown-grey like #a3907a, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```

Файл `road/2.png`:

```
a crossroads of packed dirt roads seen from directly above, four arms reaching the four edges of the frame, worn bare centre, gravel and wheel ruts, tufts of grass in the corners, warm brown-grey like #a3907a, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```

Файл `road/3.png`:

```
a cobbled road running straight from one edge to the opposite edge seen from directly above, rounded set stones, sand in the gaps, grass along the verges, warm brown-grey like #a3907a, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `bridge` — мост

Файл `bridge/1.png`:

```
seen from directly above, a wooden plank bridge crossing water, planks running across the span, a sturdy rail along each long side, dark water visible beyond both ends of the deck, warm timber like #9a7448, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, the subject fills the entire frame edge to edge with its surroundings running off all four sides, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `stairs` — лестница

Файл `stairs/1.png`:

```
seen from directly above, a straight stone staircase, evenly spaced steps running across the frame from one side to the other, a crisp shadow line at the edge of every step, worn pale stone like #c0b4a2, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, the subject fills the entire frame edge to edge with its surroundings running off all four sides, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `lava` — лава

Файл `lava/1.png`:

```
molten lava seen from directly above, dark cooled crust plates broken apart by bright glowing orange cracks like #c04a1e, intense yellow-white heat deep in the fissures, faint smoke haze, crust covering most of the surface, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```

Файл `lava/2.png`:

```
a lava flow seen from directly above, black basalt crust with a branching network of glowing cracks, a few bright molten pools, faint heat shimmer, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, a flat seamless repeating material swatch that fills the entire frame edge to edge and continues past all four edges, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


### `pit` — яма

Файл `pit/1.png`:

```
seen from directly above, a dark pit in a stone floor, ragged circular opening, complete blackness inside with no bottom visible, crumbling stone rim lit on the upper left, loose stones and grit scattered around the edge, dark tone like #2f2a26, top-down orthographic view, hand-painted fantasy tabletop RPG battle map tile, the subject fills the entire frame edge to edge with its surroundings running off all four sides, soft diffuse light from the upper left, muted earthy palette, subtle grain, detailed but readable when small, square 256x256, no frame, no border, no rocks or objects along the edges, no grid lines, no text, no perspective, not a scene, not an island
```


---

## Предметы поверх клеток

Здесь нужен **прозрачный фон** (PNG с альфа-каналом) и бесшовность не нужна.
Все файлы кладите в папку `props`.

### `props/barrel-1.png` — бочка

```
a wooden barrel with iron hoops, seen from directly above so the round lid fills most of the frame, top-down orthographic view, single object centred in frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256, no ground texture, no grid, no borders, no text
```

### `props/crate-1.png` — ящик

```
a wooden crate with a planked lid and iron corner brackets, seen from directly above, top-down orthographic view, single object centred in frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256, no ground texture, no grid, no borders, no text
```

### `props/table-1.png` — стол

```
a rough wooden table, seen from directly above, visible planks and joints, a couple of scratches, top-down orthographic view, single object centred in frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256, no ground texture, no grid, no borders, no text
```

### `props/chair-1.png` — стул

```
a simple wooden chair, seen from directly above, seat and backrest visible, top-down orthographic view, single object centred in frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256, no ground texture, no grid, no borders, no text
```

### `props/chest-1.png` — сундук

```
a closed treasure chest with iron bands and a lock plate, seen from directly above, top-down orthographic view, single object centred in frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256, no ground texture, no grid, no borders, no text
```

### `props/column-1.png` — колонна

```
a round stone column, seen from directly above, carved ring at the base, worn cracked top, top-down orthographic view, single object centred in frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256, no ground texture, no grid, no borders, no text
```

### `props/campfire-1.png` — костёр

```
a small campfire, seen from directly above, burning logs arranged in a cone, glowing embers, a ring of stones around it, warm light spilling onto the stones, top-down orthographic view, single object centred in frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256, no ground texture, no grid, no borders, no text
```

### `props/altar-1.png` — алтарь

```
a stone altar slab, seen from directly above, carved edges, faint glowing runes on the surface, wax drips, top-down orthographic view, single object centred in frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256, no ground texture, no grid, no borders, no text
```

### `props/statue-1.png` — статуя

```
a weathered stone statue on a round base, seen from directly above, moss in the crevices, top-down orthographic view, single object centred in frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256, no ground texture, no grid, no borders, no text
```

### `props/bookshelf-1.png` — книжный шкаф

```
a wooden bookshelf, seen from directly above, rows of book spines in muted reds and browns, top-down orthographic view, single object centred in frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256, no ground texture, no grid, no borders, no text
```

### `props/bed-1.png` — кровать

```
a simple bed with a woollen blanket and a pillow, seen from directly above, wooden frame, top-down orthographic view, single object centred in frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256, no ground texture, no grid, no borders, no text
```

### `props/well-1.png` — колодец

```
a round stone well, seen from directly above, dark water inside the shaft, a wooden frame and a bucket on the rim, top-down orthographic view, single object centred in frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256, no ground texture, no grid, no borders, no text
```

### `props/tombstone-1.png` — надгробие

```
a weathered stone grave marker, seen from directly above, patch of disturbed dirt around it, dry grass, top-down orthographic view, single object centred in frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256, no ground texture, no grid, no borders, no text
```

### `props/bones-1.png` — кости

```
scattered animal bones and a skull, seen from directly above, dry and pale, top-down orthographic view, single object centred in frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256, no ground texture, no grid, no borders, no text
```

### `props/cart-1.png` — телега

```
a wooden two-wheeled cart with a low bed, seen from directly above, spoked wheels, top-down orthographic view, single object centred in frame, hand-painted fantasy RPG prop, transparent background, soft shadow beneath the object falling to the lower right and staying inside the frame, muted earthy palette, light from the upper left, square 256x256, no ground texture, no grid, no borders, no text
```

---

## Что прислать

Одну папку `tiles` с вложенными папками по именам выше, внутри — файлы
номерами. Заархивируйте её целиком и пришлите мне: сожму, приведу к одному
размеру, при необходимости подгоню оттенки друг к другу и подключу.

Ориентир по объёму — до пятидесяти картинок: приложение офлайновое, они едут
внутрь сборки. Ничего не обязательно: для типов без картинок останется рисунок
кодом. Начать выгоднее с `grass`, `floor`, `water`, `wall`, `forest` — они
занимают на карте больше всего места.
