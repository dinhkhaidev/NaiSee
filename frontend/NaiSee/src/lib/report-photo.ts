export const MAX_REPORT_PHOTO_BYTES = 10 * 1024 * 1024;

export async function prepareReportPhoto(file: Blob) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Image conversion unavailable");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
    const jpeg = await (await fetch(dataUrl)).blob();
    if (jpeg.type !== "image/jpeg" || jpeg.size === 0) throw new Error("Invalid JPEG");
    return { dataUrl, jpeg };
  } finally {
    URL.revokeObjectURL(url);
  }
}
