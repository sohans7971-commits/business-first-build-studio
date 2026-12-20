// Shrinks an uploaded school logo in the browser so it can be kept with the school details.
const MAX_SIDE = 320;
export const MAX_LOGO_CHARS = 300_000;

export class LogoError extends Error {}

export function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new LogoError("ही फाईल चित्र म्हणून उघडता आली नाही."));
    };
    img.src = url;
  });
}

export async function fileToLogoData(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new LogoError("कृपया चित्र फाईल (PNG / JPG) निवडा.");
  const img = await loadImage(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight, 1));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new LogoError("लोगो तयार करता आला नाही.");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const png = canvas.toDataURL("image/png");
  if (png.length <= MAX_LOGO_CHARS) return png;
  // Large photos: flatten on white and keep as JPEG.
  ctx.globalCompositeOperation = "destination-over";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const jpeg = canvas.toDataURL("image/jpeg", 0.85);
  if (jpeg.length > MAX_LOGO_CHARS) throw new LogoError("लोगो फार मोठा आहे. लहान चित्र निवडा.");
  return jpeg;
}
