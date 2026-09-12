/**
 * Список видов мест, лежащих в сборке. Файл создаётся скриптом
 * scripts/prepare-scenes.py — править руками не нужно.
 *
 * Ключ — имя файла без расширения; он совпадает с адресом записи
 * справочника («port-city», «old-keep»), поэтому карточка находит
 * свой вид сама.
 *
 * Пока список пуст, места показывают прежнюю цветную заглушку: пустая
 * карточка честнее чужой картинки.
 */

export const SCENE_ART_KEYS: string[] = [
  "crossroads-inn",
  "deep-dungeon",
  "forgotten-tomb",
  "frontier-town",
  "mountain-pass",
  "old-keep",
  "port-city",
  "ruined-city",
  "swamp-hamlet",
  "temple-in-wilds",
  "underground-lake",
  "wizards-tower",
];
