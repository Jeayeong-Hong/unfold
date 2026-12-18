import {
  CanvasTexture,
  DirectionalLight,
  EquirectangularReflectionMapping,
  Mesh,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  WebGLRenderTarget,
} from "three";
import { highQuality, motion } from "@/config/motion";
import {
  cloudsFragment,
  cloudTexture,
  compositeFragment,
  noiseVolume,
  screenVertex,
} from "./clouds";
import { disposeMeshes, makeRenderer } from "./renderer";
import { clamp, paint } from "./timeline";
import { createWing } from "./wing";

const skyReflection = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Sky unavailable");
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, "#484848");
  sky.addColorStop(0.39, "#999");
  sky.addColorStop(0.47, "#eee");
  sky.addColorStop(0.5, "#fff");
  sky.addColorStop(0.57, "#666");
  sky.addColorStop(1, "#333");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 256);
  return canvas;
};

const flightScene = (canvas: HTMLCanvasElement) => {
  const desktop = highQuality();
  const renderer = makeRenderer(canvas);
  const scene = new Scene();
  const wing = createWing(desktop);
  // Compile the PBR pass before the tip enters the frustum.
  wing.traverse((object) => {
    object.frustumCulled = false;
  });
  const sun = new DirectionalLight(0xffffff, 2.75);
  sun.position.set(-8, 4, -5);
  scene.add(wing, sun);
  const environment = new CanvasTexture(skyReflection());
  environment.colorSpace = SRGBColorSpace;
  environment.mapping = EquirectangularReflectionMapping;
  scene.environment = environment;
  const camera = new PerspectiveCamera(
    motion.aircraft.fieldOfView,
    1,
    0.08,
    90,
  );
  const metal = new WebGLRenderTarget(1, 1, { samples: desktop ? 4 : 0 });
  const air = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  const volume = cloudTexture(noiseVolume());
  const time = { value: 0 };
  const aspect = { value: 1 };
  const bank = { value: 0 };
  const pitch = { value: 0 };
  const progress = { value: 0 };
  const shutter = new Vector2();
  const clouds = new ShaderMaterial({
    uniforms: {
      volume: { value: volume },
      time,
      aspect,
      bank,
      pitch,
      progress,
    },
    defines: {
      STEPS: desktop ? 94 : 36,
      COVER_FROM: motion.aircraft.coverFrom,
      COVER_TO: motion.aircraft.coverTo,
    },
    vertexShader: screenVertex,
    fragmentShader: cloudsFragment,
  });
  const composite = new ShaderMaterial({
    uniforms: {
      clouds: { value: air.texture },
      wing: { value: metal.texture },
      shutter: { value: shutter },
      time,
    },
    defines: { TAPS: desktop ? 9 : 3 },
    vertexShader: screenVertex,
    fragmentShader: compositeFragment,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), clouds);
  const orthographic = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const pixelRatio = renderer.getPixelRatio();
  let previousWidth = 0;
  let previousHeight = 0;
  const resize = () => {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    if (width === previousWidth && height === previousHeight) return;
    previousWidth = width;
    previousHeight = height;
    const ratio = Math.min(
      pixelRatio,
      Math.sqrt((desktop ? 3200000 : 520000) / (width * height)),
    );
    renderer.setDrawingBufferSize(width, height, ratio);
    camera.aspect = aspect.value = width / height;
    camera.updateProjectionMatrix();
    metal.setSize(canvas.width, canvas.height);
    const scale = Math.min(
      1,
      Math.sqrt((desktop ? 1250000 : 180000) / (canvas.width * canvas.height)),
    );
    air.setSize(
      Math.ceil(canvas.width * scale),
      Math.ceil(canvas.height * scale),
    );
  };
  const draw = (t: number, elapsed: number) => {
    if (renderer.getContext().isContextLost())
      throw new Error("Flight context lost");
    resize();
    progress.value = t;
    time.value = elapsed;
    const vibration =
      0.002 * Math.sin(39 * elapsed) + 0.004 * Math.sin(14 * elapsed);
    bank.value = 0.038 * Math.sin(5 * t) + vibration;
    pitch.value = 0.066 + 0.025 * Math.sin(4 * t);
    camera.rotation.set(-pitch.value, 0, bank.value);
    const distance = 10.2 + 55 * (t - 0.64) ** 2;
    const offset = t - 0.45;
    const sweep = 7.1 + 9 * Math.max(0, 1 / aspect.value - 0.75);
    const tip = 0.58 + 1.16 * offset + sweep * offset ** 3;
    const yaw = 0.62 - offset * 0.52;
    wing.rotation.set(0.015 * Math.sin(t * 7), yaw, vibration);
    // Track the outer slat in projection. The root passes below the camera.
    wing.position.set(
      (tip - 0.5) * distance * 0.73 * aspect.value -
        16.6 * Math.cos(yaw) +
        7.64 * Math.sin(yaw),
      -2.59 + 0.39 * Math.sin(6 * t) + vibration * 4,
      -distance + 16.6 * Math.sin(yaw) + 7.64 * Math.cos(yaw),
    );
    shutter.set(
      (1.16 + 3 * sweep * offset ** 2) * 0.0015,
      0.0008 * Math.sin(t * 6),
    );

    renderer.setRenderTarget(metal);
    renderer.render(scene, camera);
    quad.material = clouds;
    renderer.setRenderTarget(air);
    renderer.render(quad, orthographic);
    quad.material = composite;
    renderer.setRenderTarget(null);
    renderer.render(quad, orthographic);
  };
  const dispose = () => {
    volume.dispose();
    environment.dispose();
    metal.dispose();
    air.dispose();
    quad.geometry.dispose();
    clouds.dispose();
    composite.dispose();
    disposeMeshes(wing);
    renderer.dispose();
    canvas.width = canvas.height = 1;
  };
  return { canvas, draw, dispose };
};

// On pointer or keyboard intent, render one transparent frame into the
// hidden 1px canvas. Expire the GPU resources if the visitor moves on.
let prepared: ReturnType<typeof flightScene> | undefined;
let expiry: number | undefined;
export const preloadAircraft = (canvas: HTMLCanvasElement) => {
  if (prepared || !highQuality()) return;
  const flight = flightScene(canvas);
  try {
    flight.draw(0, 0);
    prepared = flight;
    expiry = window.setTimeout(() => {
      flight.dispose();
      prepared = undefined;
    }, 10000);
  } catch {
    flight.dispose();
  }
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
  signal.throwIfAborted();
  window.clearTimeout(expiry);
  if (prepared?.canvas !== canvas) prepared?.dispose();
  const flight = prepared?.canvas === canvas ? prepared : flightScene(canvas);
  prepared = undefined;
  try {
    delete canvas.dataset.occlusion;
    flight.draw(0, 0);
    await paint();
    const { duration, coverFrom, coverTo } = motion.aircraft;
    const start = performance.now();
    let last = start;
    let t = 0;
    let ready = false;
    let failure: unknown;
    const commit = async () => {
      try {
        await reveal();
        ready = true;
      } catch (error) {
        failure = error;
      }
    };
    while (t < 1) {
      await paint();
      signal.throwIfAborted();
      if (failure) throw failure;
      const now = performance.now();
      const next = clamp(t + Math.min(64, now - last) / duration);
      last = now;
      // The bounded density field saturates across every ray in this interval.
      // Keep air moving while Next finishes the route and decodes the hero.
      const crossing = t < coverFrom && next >= coverFrom;
      t = ready ? next : Math.min(next, coverTo);
      flight.draw(t, (now - start) / duration);
      if (crossing) {
        canvas.dataset.occlusion = "full";
        void commit();
      }
    }
  } finally {
    flight.dispose();
  }
};
