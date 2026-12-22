import { CanvasTexture, SRGBColorSpace } from "three";
import { editorial } from "@/config/journal";
import { ageAndStrength, type Whisky } from "@/domains/journal/whisky-data";

const width = 640;
const height = 724;
let image: Promise<HTMLImageElement> | undefined;

export const preloadBook = () => {
  image ??= new Promise<HTMLImageElement>((resolve, reject) => {
    const photo = new Image();
    photo.onload = () => resolve(photo);
    photo.onerror = () => reject(new Error("Tasting photograph unavailable"));
    photo.src = editorial.whisky;
  }).catch((error) => {
    image = undefined;
    throw error;
  });
  return image;
};

const surface = () => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas textures unavailable");
  return context;
};

const texture = (context: CanvasRenderingContext2D) => {
  const result = new CanvasTexture(context.canvas);
  result.colorSpace = SRGBColorSpace;
  result.anisotropy = 4;
  return result;
};

const label = (
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
) => {
  context.font = "12px Consolas, monospace";
  context.fillStyle = "#625f57";
  context.fillText(text, x, y);
};

const sheet = (right: boolean) => {
  const context = surface();
  context.fillStyle = "#f4f3ef";
  context.fillRect(0, 0, width, height);
  const gutter = context.createLinearGradient(0, 0, width, 0);
  gutter.addColorStop(0, right ? "#9f9b90" : "#d7d4cc");
  gutter.addColorStop(0.033, "#efede7");
  gutter.addColorStop(0.11, "#f4f3ef");
  gutter.addColorStop(0.89, "#f4f3ef");
  gutter.addColorStop(0.97, "#e7e4db");
  gutter.addColorStop(1, right ? "#dddacf" : "#aeaa9f");
  context.fillStyle = gutter;
  context.fillRect(0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height);
  let seed = 128739;
  for (let index = 0; index < pixels.data.length; index += 4) {
    seed = Math.imul(seed, 1664525) + 1013904223;
    const grain = ((seed >>> 16) & 255) / 255 - 0.5;
    for (let channel = 0; channel < 3; channel += 1)
      pixels.data[index + channel] += grain * 7;
  }
  context.putImageData(pixels, 0, 0);
  return context;
};

const writeParagraph = (
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
) => {
  context.font = 'italic 19px Georgia, "Malgun Gothic", serif';
  context.fillStyle = "#292720";
  let line = "";
  for (const word of text.split(" ")) {
    if (context.measureText(line + word).width > 350) {
      context.fillText(line.trimEnd(), x, y);
      y += 26;
      line = "";
    }
    line += `${word} `;
  }
  context.fillText(line.trimEnd(), x, y);
  return y + 34;
};

const leftPage = (item: Whisky, index: number) => {
  const context = sheet(false);
  context.textAlign = "center";
  context.fillStyle = "#191919";
  context.font = "18px Georgia";
  context.fillText(item.label, width / 2, 216);
  context.font = "50px Georgia";
  context.fillText(item.name, width / 2, 276);
  label(context, "TASTING NOTES", width / 2, 318);
  context.textAlign = "left";
  let y = 376;
  for (const [key, value] of [
    ["NOSE", item.nose],
    ["PALATE", item.palate],
    ["FINISH", item.finish],
    ["STYLE", item.style],
  ]) {
    label(context, key, 82, y);
    y = writeParagraph(context, value, 178, y);
  }
  label(
    context,
    ageAndStrength(item).toUpperCase() + (item.abv ? " ABV" : ""),
    82,
    y + 13,
  );
  label(context, String(index * 2 + 2).padStart(2, "0"), 51, 690);
  label(context, "TASTING JOURNAL", 486, 690);
  return texture(context);
};

const rightPage = (photo: HTMLImageElement, item: Whisky, index: number) => {
  const context = sheet(true);
  context.filter = [
    "none",
    "brightness(1.12) sepia(.12)",
    "contrast(1.16) grayscale(.35)",
  ][index % 3];
  const targetWidth = 512;
  const targetHeight = 612;
  const sourceHeight = (photo.width * targetHeight) / targetWidth;
  context.drawImage(
    photo,
    0,
    (photo.height - sourceHeight) / 2,
    photo.width,
    sourceHeight,
    64,
    44,
    targetWidth,
    targetHeight,
  );
  context.filter = "none";
  label(context, item.distillery.toUpperCase(), 65, 693);
  label(context, String(index * 2 + 3).padStart(2, "0"), 561, 693);
  return texture(context);
};

const cover = () => {
  const context = surface();
  context.fillStyle = "#212121";
  context.fillRect(0, 0, width, height);
  for (let y = 0; y < height; y += 3) {
    for (let x = 0; x < width; x += 3) {
      const grain = (Math.sin(x * 15 + y * 3) + 1) * 0.065;
      context.fillStyle = `rgba(255,255,255,${grain})`;
      context.fillRect(x, y, 1, 2);
    }
  }
  context.strokeStyle = "#71716f";
  context.strokeRect(19, 19, width - 38, height - 38);
  context.fillStyle = "#d9d7d0";
  context.textAlign = "center";
  context.font = "58px Georgia";
  context.fillText("Tasting Journal", width / 2, 357);
  context.font = "16px Consolas, monospace";
  context.fillText("THE WHISKY COLLECTION", width / 2, 406);
  context.fillRect(width / 2 - 28, 439, 56, 1);
  return texture(context);
};

export const makeBookTextures = (
  photo: HTMLImageElement,
  whiskies: Whisky[],
) => ({
  left: whiskies.map(leftPage),
  right: whiskies.map((item, index) => rightPage(photo, item, index)),
  cover: cover(),
});
