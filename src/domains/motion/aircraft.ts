import {
  AmbientLight,
  DirectionalLight,
  Group,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  WebGLRenderTarget,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { motion } from "@/config/motion";
import { disposeMeshes, makeRenderer } from "./renderer";
import { animate, clamp, ease } from "./timeline";

const aircraftUrl = "/models/b737.glb";
let source: Promise<ArrayBuffer> | undefined;

export const preloadAircraft = () => {
  source ??= fetch(aircraftUrl)
    .then((response) => {
      if (!response.ok) throw new Error("Aircraft model unavailable");
      return response.arrayBuffer();
    })
    .catch((error) => {
      source = undefined;
      throw error;
    });
  return source;
};

const coverage = (pixels: Uint8Array) => {
  for (let index = 3; index < pixels.length; index += 4) {
    if (pixels[index] < 250) return false;
  }
  return true;
};

export const playAircraft = async ({
  canvas,
  signal,
  reveal,
}: {
  canvas: HTMLCanvasElement;
  signal: AbortSignal;
  reveal: () => Promise<void>;
}) => {
  const buffer = await preloadAircraft();
  signal.throwIfAborted();
  const { scene: model } = await new GLTFLoader().parseAsync(
    buffer,
    "/models/",
  );
  const plane = new Group();
  plane.add(model);
  const scene = new Scene();
  scene.add(plane, new AmbientLight(0xffffff, 0.62));
  const sun = new DirectionalLight(0xffffff, 2.25);
  sun.position.set(-4, 12, 12);
  scene.add(sun);

  const camera = new PerspectiveCamera(
    motion.aircraft.fieldOfView,
    1,
    0.12,
    160,
  );
  const renderer = makeRenderer(canvas);
  const pmrem = new PMREMGenerator(renderer);
  const studio = new RoomEnvironment();
  const environment = pmrem.fromScene(studio, 0.09);
  studio.dispose();
  scene.environment = environment.texture;
  const sample = new WebGLRenderTarget(16, 10);
  const pixels = new Uint8Array(16 * 10 * 4);
  let commit: Promise<void> | undefined;
  const startReveal = () => {
    commit ??= reveal();
    void commit.catch(() => {});
    return commit;
  };

  const render = (t: number) => {
    const ratio = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    if (camera.aspect !== ratio) {
      camera.aspect = ratio;
      camera.updateProjectionMatrix();
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    }
    const distance =
      2.72 + 37 * Math.min(1, (Math.abs(t - 0.52) * 2.08) ** 1.68);
    const x = (t - 0.52) * ((t < 0.52 ? 69 : 88) + ratio * 15);
    plane.position.set(x, -0.12 + 0.82 * Math.sin((t - 0.53) * 3.6), -distance);
    plane.rotation.set(
      0.13 * Math.sin(t * Math.PI * 2),
      (t - 0.51) * -0.34,
      -0.028 * Math.cos(t * Math.PI),
    );
    renderer.render(scene, camera);
  };

  try {
    delete canvas.dataset.occlusion;
    render(0);
    await animate(
      motion.aircraft.duration * 0.53,
      (frame) => {
        const t = frame * 0.52;
        render(t);
        if (t < motion.aircraft.coverFrom || commit) return;
        renderer.setRenderTarget(sample);
        renderer.render(scene, camera);
        renderer.readRenderTargetPixels(sample, 0, 0, 16, 10, pixels);
        renderer.setRenderTarget(null);
        if (coverage(pixels)) {
          canvas.dataset.occlusion = "full";
          void startReveal();
        }
      },
      signal,
    );
    await (commit ?? startReveal());
    await animate(
      motion.aircraft.duration * 0.47,
      (frame) => {
        render(0.52 + clamp(ease(frame) * 0.72 + frame * 0.28) * 0.48);
      },
      signal,
    );
  } finally {
    sample.dispose();
    environment.dispose();
    pmrem.dispose();
    disposeMeshes(model);
    renderer.dispose();
  }
};
