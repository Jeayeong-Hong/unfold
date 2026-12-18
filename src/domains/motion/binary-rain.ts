import {
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  OrthographicCamera,
  Points,
  Scene,
  ShaderMaterial,
} from "three";
import { highQuality, motion } from "@/config/motion";
import { rainFragment, rainVertex } from "./rain-shader";
import { makeRenderer } from "./renderer";
import { animate, clamp } from "./timeline";

const glyphAtlas = () => {
  const atlas = document.createElement("canvas");
  atlas.width = 128;
  atlas.height = 64;
  const context = atlas.getContext("2d");
  if (!context) throw new Error("2D canvas unavailable");
  context.fillStyle = "white";
  context.font = "50px Consolas, monospace";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("0", 32, 34);
  context.fillText("1", 96, 34);
  return new CanvasTexture(atlas);
};

export const playBinaryRain = async ({
  canvas,
  mask,
  light,
  signal,
  reveal,
}: {
  canvas: HTMLCanvasElement;
  mask: SVGMaskElement;
  light: boolean;
  signal: AbortSignal;
  reveal: () => Promise<void>;
}) => {
  const renderer = makeRenderer(canvas);
  const geometry = new BufferGeometry();
  const atlas = glyphAtlas();
  const { columns, mobileColumns, glyphsPerColumn, duration } = motion.rain;
  const columnCount = highQuality() ? columns : mobileColumns;
  const density = highQuality() ? glyphsPerColumn : 10;
  const particles: number[] = [];
  const glyphs: number[] = [];
  const leaders: Array<{
    delay: number;
    speed: number;
    tiles: SVGRectElement[];
  }> = [];
  for (let col = 0; col < columnCount; col += 1) {
    const delay = Math.random() * 0.24;
    const speed = 0.65 + Math.random() * 0.85;
    const x = (col + 0.5) / columnCount;
    const tiles = Array.from({ length: 3 }, (_, tile) => {
      const rect = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "rect",
      );
      rect.setAttribute("x", String((col + tile / 3) / columnCount));
      rect.setAttribute("width", String(1 / (3 * columnCount) + 0.002));
      rect.setAttribute("y", "-.025");
      rect.setAttribute("rx", ".003");
      rect.setAttribute("fill", "url(#journal-rain-edge)");
      rect.setAttribute("height", "0");
      mask.append(rect);
      return rect;
    });
    leaders.push({ delay, speed, tiles });
    for (let i = 0; i < density; i += 1) {
      particles.push(
        x + (Math.random() - 0.5) * 0.021,
        delay + (i / density) * 0.48,
        speed * (0.56 + Math.random() * 0.85),
        Math.random() * 6,
      );
      glyphs.push(
        Math.random() < 0.5 ? 0 : 1,
        11 + Math.random() * 24,
        0.37 + Math.random() * 0.61,
      );
    }
  }
  const textureUniforms = {
    progress: { value: 0 },
    atlas: { value: atlas },
    ratio: { value: renderer.getPixelRatio() },
    lightSource: { value: light ? 1 : 0 },
  };
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute(new Float32Array(glyphs.length), 3),
  );
  geometry.setAttribute("motionData", new Float32BufferAttribute(particles, 4));
  geometry.setAttribute("glyph", new Float32BufferAttribute(glyphs, 3));
  const material = new ShaderMaterial({
    uniforms: textureUniforms,
    vertexShader: rainVertex,
    fragmentShader: rainFragment,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  const scene = new Scene();
  scene.add(points);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2);
  camera.position.z = 1;
  let route: Promise<void> | undefined;
  try {
    await animate(
      duration,
      (progress) => {
        if (
          Math.floor(canvas.clientWidth * renderer.getPixelRatio()) !==
            canvas.width ||
          Math.floor(canvas.clientHeight * renderer.getPixelRatio()) !==
            canvas.height
        ) {
          renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
        }
        textureUniforms.progress.value = progress * 1.22;
        renderer.render(scene, camera);
        leaders.forEach(({ tiles, delay, speed }, index) => {
          const age = Math.max(0, progress * 1.22 - delay - 0.05);
          const depth = age * speed + age * age * 1.25 - 0.07;
          tiles.forEach((tile, i) => {
            const noise =
              (0.037 * Math.sin(index * 6.123 + i * 4.6) +
                0.019 * Math.cos(progress * 12 + i)) *
              clamp(age * 5);
            const settled = clamp((progress - 0.71) / 0.17);
            tile.setAttribute(
              "height",
              String(Math.max(0, depth + noise + settled * 0.32)),
            );
          });
        });
        if (progress >= 0.88 && !route) {
          route = reveal();
          void route.catch(() => {});
        }
      },
      signal,
    );
    await route;
  } finally {
    mask.replaceChildren();
    material.dispose();
    geometry.dispose();
    atlas.dispose();
    renderer.dispose();
  }
};
