// Crops an uploaded student photo to passport proportions (35 x 45 mm) in the browser.
import { LogoError, loadImage } from "./logo";

const WIDTH = 420;
const HEIGHT = 540;

export async function fileToPassportPhoto(file: File): Promise<{ blob: Blob; preview: string }> {
  if (!file.type.startsWith("image/")) throw new LogoError("कृपया चित्र फाईल (PNG / JPG) निवडा.");
  const img = await loadImage(file);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new LogoError("फोटो तयार करता आला नाही.");
  // Fill the frame, keeping the middle of the picture and a little more of the top (the face).
  const scale = Math.max(WIDTH / Math.max(img.naturalWidth, 1), HEIGHT / Math.max(img.naturalHeight, 1));
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.drawImage(img, (WIDTH - w) / 2, (HEIGHT - h) / 3, w, h);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new LogoError("फोटो तयार करता आला नाही.");
  return { blob, preview: canvas.toDataURL("image/jpeg", 0.85) };
}
