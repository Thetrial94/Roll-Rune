/**
 * Свои картинки на карте: аватарка фишки и подложка всего поля.
 *
 * Всё хранится прямо в карте как data:URL, а карта лежит в localStorage, где
 * места немного. Поэтому картинки перед сохранением уменьшают: аватарку ещё и
 * обрезают по центру в квадрат — 96 пикселей на фишке хватает, а весит такое
 * изображение единицы килобайт. Подложке даём больше, но тоже с потолком.
 */

/** Сторона готовой аватарки фишки в пикселях. */
export const AVATAR_SIZE = 96;

/**
 * Сторона портрета персонажа. Он показывается на листе крупнее фишки, поэтому
 * и хранится крупнее — но всё ещё измеряется килобайтами, а не сотнями.
 */
export const PORTRAIT_SIZE = 192;

/** Больше этого в хранилище не кладём, иначе карта раздуется. */
export const AVATAR_MAX_BYTES = 60 * 1024;

/** Что вообще принимаем на вход. */
export const AVATAR_ACCEPT = "image/png,image/jpeg,image/webp,image/gif";

export function isSupportedImage(file: { type: string }): boolean {
  return AVATAR_ACCEPT.split(",").includes(file.type);
}

/** Размер data:URL в байтах — с поправкой на кодирование base64. */
export function dataUrlBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(",");
  if (comma < 0) return 0;
  const payload = dataUrl.length - comma - 1;
  const padding = dataUrl.endsWith("==") ? 2 : dataUrl.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((payload * 3) / 4) - padding);
}

/**
 * Квадрат по центру: из прямоугольной картинки берём середину, чтобы лицо не
 * уезжало за край круглой фишки.
 */
export function centerSquare(width: number, height: number) {
  const side = Math.min(width, height);
  return {
    sx: Math.floor((width - side) / 2),
    sy: Math.floor((height - side) / 2),
    side,
  };
}

/**
 * Читает файл, обрезает по центру и ужимает до AVATAR_SIZE. Возвращает
 * data:URL или бросает понятную ошибку — вызывающий показывает её мастеру.
 *
 * Работает только в браузере: нужны Image и canvas.
 */
export async function fileToAvatar(
  file: File,
  size: number = AVATAR_SIZE,
): Promise<string> {
  if (!isSupportedImage(file)) {
    throw new Error("Поддерживаются PNG, JPEG, WEBP и GIF");
  }

  const source = await readAsDataUrl(file);
  const image = await loadImage(source);

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Не удалось обработать картинку");

  const { sx, sy, side } = centerSquare(image.width, image.height);
  ctx.drawImage(image, sx, sy, side, side, 0, 0, size, size);

  // Пробуем webp, затем jpeg: качество снижаем, пока не уложимся в лимит.
  for (const type of ["image/webp", "image/jpeg"]) {
    for (const quality of [0.85, 0.7, 0.55]) {
      const url = canvas.toDataURL(type, quality);
      if (
        url.startsWith(`data:${type}`) &&
        dataUrlBytes(url) <= AVATAR_MAX_BYTES
      ) {
        return url;
      }
    }
  }

  throw new Error("Картинка слишком тяжёлая — попробуйте другую");
}

/** Наибольшая сторона подложки после уменьшения. */
export const BACKGROUND_MAX_SIDE = 1280;

/** Потолок для подложки: карты лежат в localStorage вместе со всем остальным. */
export const BACKGROUND_MAX_BYTES = 400 * 1024;

/**
 * Готовит подложку карты: пропорционально уменьшает картинку и ужимает её до
 * лимита. Обрезки нет — подложку подгоняют под сетку масштабом и сдвигом.
 */
export async function fileToBackground(file: File): Promise<string> {
  if (!isSupportedImage(file)) {
    throw new Error("Поддерживаются PNG, JPEG, WEBP и GIF");
  }

  const image = await loadImage(await readAsDataUrl(file));
  const ratio = Math.min(
    1,
    BACKGROUND_MAX_SIDE / Math.max(image.width, image.height),
  );
  const width = Math.max(1, Math.round(image.width * ratio));
  const height = Math.max(1, Math.round(image.height * ratio));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Не удалось обработать картинку");
  ctx.drawImage(image, 0, 0, width, height);

  for (const type of ["image/webp", "image/jpeg"]) {
    for (const quality of [0.82, 0.7, 0.55, 0.4]) {
      const url = canvas.toDataURL(type, quality);
      if (
        url.startsWith(`data:${type}`) &&
        dataUrlBytes(url) <= BACKGROUND_MAX_BYTES
      ) {
        return url;
      }
    }
  }

  throw new Error(
    "Картинка слишком тяжёлая — уменьшите её или возьмите другую",
  );
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Не удалось прочитать файл"));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Это не картинка"));
    image.src = src;
  });
}
