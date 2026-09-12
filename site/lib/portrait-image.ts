/**
 * Портрет персонажа картинкой для PDF.
 *
 * jsPDF не умеет webp, а все портреты набора лежат именно в нём. Поэтому
 * картинку рисуем на холсте и отдаём JPEG data-URL: это единственный формат,
 * который и браузер соберёт сам, и PDF примет без затей.
 *
 * Прозрачный фон новой серии портретов в JPEG не переживёт, поэтому холст
 * сперва заливается светлым — иначе прозрачные места стали бы чёрными.
 */
export async function portraitDataUrl(
  url: string,
  side = 320,
): Promise<string | undefined> {
  if (!url || typeof document === "undefined") return undefined;
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("портрет не загрузился"));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = side;
    canvas.height = side;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    ctx.fillStyle = "#f7f2ea";
    ctx.fillRect(0, 0, side, side);
    // Портреты квадратные, но подстраховываемся: вписываем по меньшей стороне.
    const scale = Math.min(side / image.width, side / image.height);
    const w = image.width * scale;
    const h = image.height * scale;
    ctx.drawImage(image, (side - w) / 2, (side - h) / 2, w, h);
    return canvas.toDataURL("image/jpeg", 0.86);
  } catch {
    return undefined;
  }
}
