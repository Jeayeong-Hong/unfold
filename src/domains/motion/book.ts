import {
  AmbientLight,
  BackSide,
  BoxGeometry,
  CanvasTexture,
  DirectionalLight,
  FrontSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
} from "three";
import { motion } from "@/config/motion";
import { whiskies } from "@/domains/journal/whisky-data";
import { makeBookTextures, preloadBook } from "./book-textures";
import { disposeMeshes, makeRenderer } from "./renderer";
import { animate, clamp, ease } from "./timeline";

export { preloadBook } from "./book-textures";

const pageWidth = 2.08;
const pageHeight = 2.36;
const stackDepth = 0.084;
const paperTop = 0.105;
const leafHeight = paperTop + 0.006;

const paperEdges = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Paper texture unavailable");
  context.fillStyle = "#d4cfc4";
  context.fillRect(0, 0, 256, 64);
  for (let row = 0; row < 64; row += 3) {
    context.fillStyle = row % 4 ? "#e8e3d8" : "#b6ada1";
    context.fillRect(0, row, 256, 1);
  }
  return new CanvasTexture(canvas);
};

const makeShadow = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Contact shadow unavailable");
  const gradient = context.createRadialGradient(128, 123, 21, 128, 123, 118);
  gradient.addColorStop(0, "#000d");
  gradient.addColorStop(0.65, "#0008");
  gradient.addColorStop(1, "#0000");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  const shadow = new Mesh(
    new PlaneGeometry(5.9, 3.95),
    new MeshBasicMaterial({
      map: new CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.position.set(0, -0.14, -0.115);
  return shadow;
};

export type Book = Awaited<ReturnType<typeof createBook>>;

export const createBook = async (
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
) => {
  const photo = await preloadBook();
  signal.throwIfAborted();
  const renderer = makeRenderer(canvas);
  const textures = makeBookTextures(photo);
  const scene = new Scene();
  const camera = new OrthographicCamera();
  camera.position.set(0, 0, 7);
  const root = new Group();
  scene.add(root, new AmbientLight(0xffffff, 0.9));
  const area = new DirectionalLight(0xfff9ee, 1.05);
  area.position.set(-4, 4, 6);
  scene.add(area);
  const shadow = makeShadow();
  root.add(shadow);

  const binding = new MeshStandardMaterial({
    color: 0x212121,
    roughness: 0.91,
  });
  const coverMaterial = new MeshBasicMaterial({ map: textures.cover });
  const hardCover = (front: boolean) => {
    const materials = [
      binding,
      binding,
      binding,
      binding,
      front ? coverMaterial : binding,
      binding,
    ];
    return new Mesh(
      new BoxGeometry(pageWidth + 0.088, pageHeight + 0.078, 0.062),
      materials,
    );
  };
  const backRight = hardCover(false);
  backRight.position.set(pageWidth / 2 + 0.009, 0, 0);
  const spine = new Mesh(
    new BoxGeometry(0.16, pageHeight + 0.082, 0.087),
    binding,
  );
  spine.position.z = -0.011;
  root.add(backRight, spine);
  const edge = new MeshStandardMaterial({ map: paperEdges(), roughness: 0.96 });
  const leftStack = new Mesh(
    new BoxGeometry(pageWidth - 0.045, pageHeight, stackDepth),
    edge,
  );
  const rightStack = new Mesh(
    new BoxGeometry(pageWidth - 0.045, pageHeight, stackDepth),
    edge,
  );
  leftStack.position.set(pageWidth / 2, 0, -0.037);
  rightStack.position.set(pageWidth / 2, 0, 0.06);
  const pageLeft = new Mesh(
    new PlaneGeometry(pageWidth, pageHeight),
    new MeshBasicMaterial({ map: textures.left[0] }),
  );
  const pageRight = new Mesh(
    new PlaneGeometry(pageWidth, pageHeight),
    new MeshBasicMaterial({ map: textures.right[0] }),
  );
  pageLeft.position.set(pageWidth / 2, 0, -0.086);
  pageLeft.rotation.y = Math.PI;
  pageRight.position.set(pageWidth / 2, 0, paperTop);
  const cover = new Group();
  const coverBoard = hardCover(true);
  coverBoard.position.set(pageWidth / 2, 0, 0.016);
  cover.add(coverBoard, leftStack, pageLeft);
  cover.position.z = paperTop + 0.057;
  root.add(rightStack, pageRight, cover);

  const geometry = new PlaneGeometry(
    pageWidth,
    pageHeight,
    motion.book.segments,
    18,
  );
  const backGeometry = geometry.clone();
  backGeometry.setAttribute("position", geometry.attributes.position);
  backGeometry.setAttribute("normal", geometry.attributes.normal);
  const backUv = backGeometry.attributes.uv;
  for (let vertex = 0; vertex < backUv.count; vertex += 1) {
    backUv.setX(vertex, 1 - backUv.getX(vertex));
  }
  const original = geometry.attributes.position.clone();
  const front = new MeshBasicMaterial({
    map: textures.right[0],
    side: FrontSide,
  });
  const back = new MeshStandardMaterial({
    map: textures.left[1],
    side: BackSide,
    roughness: 0.95,
  });
  const leaf = new Group();
  const frontSurface = new Mesh(geometry, front);
  const backSurface = new Mesh(backGeometry, back);
  frontSurface.frustumCulled = false;
  backSurface.frustumCulled = false;
  leaf.add(frontSurface, backSurface);
  leaf.visible = false;
  const movingShadow = new Mesh(
    new PlaneGeometry(pageWidth * 1.2, pageHeight * 1.015),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { strength: { value: 0 } },
      vertexShader:
        "varying vec2 surface; void main() { surface = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader:
        "varying vec2 surface; uniform float strength; void main() { vec2 p = abs(surface - .5); float a = (1.0 - smoothstep(.03, .5, p.x)) * (1.0 - smoothstep(.44, .5, p.y)); gl_FragColor = vec4(0.0, 0.0, 0.0, a * strength); }",
    }),
  );
  movingShadow.position.z = paperTop + 0.002;
  movingShadow.visible = false;
  root.add(movingShadow, leaf);

  let index = 0;
  let lastWidth = 0;
  let lastHeight = 0;
  let disposed = false;
  const render = () => {
    if (disposed) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    if (lastWidth !== w || lastHeight !== h) {
      lastWidth = w;
      lastHeight = h;
      const aspect = w / h;
      const visibleHeight = Math.max(2.53, 4.51 / aspect);
      camera.left = (-visibleHeight * aspect) / 2;
      camera.right = -camera.left;
      camera.top = visibleHeight / 2;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    renderer.render(scene, camera);
  };
  const resize = new ResizeObserver(render);
  resize.observe(canvas);

  const setCover = (opened: number) => {
    const bend = Math.sin(opened * Math.PI);
    cover.rotation.y = -Math.PI * opened;
    // As the board turns face-down its hinge settles beneath the left block.
    cover.position.z = paperTop + 0.063 - opened * 0.149 + bend * 0.035;
    root.rotation.x = -0.12 * (1 - opened);
    root.position.x = (-pageWidth / 2) * (1 - opened);
    shadow.scale.x = 0.59 + opened * 0.41;
  };

  const show = (page: number) => {
    index = page;
    pageLeft.material.map = textures.left[page];
    pageRight.material.map = textures.right[page];
    leaf.visible = false;
    movingShadow.visible = false;
    setCover(1);
    root.position.y = 0;
    root.rotation.z = 0;
    render();
  };

  const drag = (target: number, progress: number, corner = 0.24) => {
    if (target < 0 || target >= whiskies.length || target === index) return;
    const next = target > index;
    const t = clamp(progress);
    front.map = next ? textures.right[index] : textures.right[target];
    back.map = next ? textures.left[target] : textures.left[index];
    pageLeft.material.map = textures.left[next ? index : target];
    pageRight.material.map = textures.right[next ? target : index];
    leaf.visible = t > 0.001;
    const position = geometry.attributes.position;
    const curl = Math.sin(Math.PI * t) * 0.81;
    const cast = Math.cos(Math.PI * (next ? t : 1 - t));
    movingShadow.visible = leaf.visible;
    movingShadow.position.x = cast * pageWidth * 0.54;
    movingShadow.scale.x = 0.32 + Math.abs(cast) * 0.4;
    movingShadow.material.uniforms.strength.value = curl * 0.32;
    for (let i = 0; i < position.count; i += 1) {
      const u = (original.getX(i) + pageWidth / 2) / pageWidth;
      const y = original.getY(i);
      const bend = curl * (0.72 + (corner * -y) / pageHeight);
      const angle = -Math.PI * (next ? t : 1 - t);
      // Integrate a curved centreline instead of rotating a planar card.
      const sweep = angle + bend * u;
      const flat = Math.abs(bend) < 0.0001;
      const x = flat
        ? u * Math.cos(angle)
        : (Math.sin(sweep) - Math.sin(angle)) / bend;
      const z = flat
        ? -u * Math.sin(angle)
        : (Math.cos(sweep) - Math.cos(angle)) / bend;
      position.setXYZ(
        i,
        x * pageWidth,
        y + curl * u * u * corner * 0.15,
        leafHeight + z * pageWidth + curl * u * 0.16,
      );
    }
    position.needsUpdate = true;
    geometry.computeVertexNormals();
    render();
  };

  return {
    show,
    drag,
    turn: async (
      target: number,
      from: number,
      finish: boolean,
      abort: AbortSignal,
    ) => {
      await animate(
        motion.book.flip * (finish ? 1 - from * 0.62 : 0.45),
        (p) => {
          const settled = ease(p);
          drag(
            target,
            finish ? from + (1.001 - from) * settled : from * (1 - settled),
          );
        },
        abort,
      );
      show(finish ? target : index);
    },
    enter: async (abort: AbortSignal) => {
      setCover(0);
      await animate(
        motion.book.arrive,
        (p) => {
          setCover(0);
          root.position.x -= (1 - ease(p)) * 5.6;
          root.position.y = (1 - p) * 0.72;
          root.rotation.z = -0.12 * (1 - p);
          render();
        },
        abort,
      );
      await animate(
        motion.book.open,
        (p) => {
          setCover(ease(p));
          render();
        },
        abort,
      );
      show(index);
    },
    exit: async (abort: AbortSignal) => {
      leaf.visible = false;
      movingShadow.visible = false;
      await animate(
        motion.book.close,
        (p) => {
          setCover(1 - ease(p));
          render();
        },
        abort,
      );
      void animate(
        motion.book.depart,
        (p) => {
          setCover(0);
          root.position.x += p * p * 7.8;
          root.position.y = ease(p) * 0.65;
          root.rotation.z = -0.17 * p;
          render();
        },
        abort,
      ).catch(() => {});
    },
    dispose: () => {
      disposed = true;
      resize.disconnect();
      disposeMeshes(root);
      for (const texture of [
        ...textures.left,
        ...textures.right,
        textures.cover,
      ])
        texture.dispose();
      renderer.dispose();
    },
  };
};
