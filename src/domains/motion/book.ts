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
import type { Whisky } from "@/domains/journal/whisky-data";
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

// The two falloffs model the contact edge and the softer shadow cast by the
// raised board. Both reach zero before the edge of the mesh.
const makeShadow = () => {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { halfWidth: { value: pageWidth }, lift: { value: 0 } },
    vertexShader: `
      varying vec2 offset;
      void main() {
        offset = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 offset;
      uniform float halfWidth;
      uniform float lift;
      void main() {
        vec2 edge = abs(offset) - vec2(halfWidth, ${(pageHeight / 2).toFixed(3)});
        float distanceToBook = length(max(edge, 0.0));
        float contact = 1.0 - smoothstep(0.0, .075, distanceToBook);
        float diffuse = 1.0 - smoothstep(0.0, .23 + lift * .11, distanceToBook);
        float alpha = (.29 * contact + .32 * diffuse * diffuse) * (1.0 - .5 * lift);
        gl_FragColor = vec4(0.0, 0.0, 0.0, alpha);
      }
    `,
  });
  return new Mesh(
    new PlaneGeometry(2 * pageWidth + 1, pageHeight + 1),
    material,
  );
};

export type Book = Awaited<ReturnType<typeof createBook>>;

export const createBook = async (
  canvas: HTMLCanvasElement,
  stage: HTMLElement,
  signal: AbortSignal,
  whiskies: Whisky[],
) => {
  const photo = await preloadBook();
  signal.throwIfAborted();
  const renderer = makeRenderer(canvas);
  const textures = makeBookTextures(photo, whiskies);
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
  const back = new MeshBasicMaterial({
    map: textures.left[1] ?? textures.left[0],
    side: BackSide,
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
  let disposed = false;
  let travel = 0;
  let offscreen = 0;
  const render = () => {
    if (disposed) return;
    renderer.render(scene, camera);
  };

  // The canvas spans the whole scene. Only the resting book is fitted to
  // the reading area, leaving room for the tilted cover and its shadow.
  const fit = () => {
    const viewport = canvas.getBoundingClientRect();
    const area = stage.getBoundingClientRect();
    if (!area.width || !area.height || disposed) return;
    const scale = Math.min(area.width / 4.51, area.height / 2.6);
    const center = area.top - viewport.top + area.height / 2;
    camera.left = -viewport.width / (2 * scale);
    camera.right = -camera.left;
    camera.top = center / scale;
    camera.bottom = (center - viewport.height) / scale;
    camera.updateProjectionMatrix();
    renderer.setSize(viewport.width, viewport.height, false);
    offscreen = camera.right + pageWidth / 2 + 0.6;
    if (travel) root.position.x = travel * offscreen - pageWidth / 2;
    render();
  };
  const resize = new ResizeObserver(fit);

  const setCover = (opened: number) => {
    const bend = Math.sin(opened * Math.PI);
    cover.rotation.y = -Math.PI * opened;
    // As the board turns face-down its hinge settles beneath the left block.
    cover.position.z = paperTop + 0.063 - opened * 0.149 + bend * 0.035;
    root.rotation.x = -0.12 * (1 - opened);
    root.position.x = (-pageWidth / 2) * (1 - opened);
    const left = Math.min(0, pageWidth * Math.cos(cover.rotation.y));
    shadow.position.set((pageWidth + left) / 2 - 0.014, -0.038, -0.115);
    shadow.material.uniforms.halfWidth.value = (pageWidth - left) / 2 + 0.035;
    shadow.material.uniforms.lift.value = bend * 0.25;
  };

  const positionClosed = (offset: number) => {
    setCover(0);
    travel = offset;
    root.position.x += offset * offscreen;
    root.position.y = Math.abs(offset) * 0.045;
    root.rotation.z = -0.045 * Math.abs(offset);
    shadow.material.uniforms.lift.value = Math.abs(offset);
  };

  // Keep the first resize and the first paint on the same closed pose.
  root.visible = false;
  fit();
  positionClosed(-1);
  root.visible = true;
  resize.observe(canvas);
  resize.observe(stage);

  const show = (page: number) => {
    travel = 0;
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

  const drag = (target: number, progress: number, corner = 0.6) => {
    if (target < 0 || target >= whiskies.length || target === index) return;
    const next = target > index;
    const t = clamp(progress);
    // The stationary pages may change only while a visible sheet covers
    // them. Pointer capture and cancelled drags both produce zero progress.
    if (t <= 0.001) {
      show(index);
      return;
    }
    front.map = next ? textures.right[index] : textures.right[target];
    back.map = next ? textures.left[target] : textures.left[index];
    pageLeft.material.map = textures.left[next ? index : target];
    pageRight.material.map = textures.right[next ? target : index];
    leaf.visible = true;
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
      const bend = (next ? 1 : -1) * curl * (0.72 + (corner * -y) / pageHeight);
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
            finish ? from + (1 - from) * settled : from * (1 - settled),
            from ? 0.6 - 0.36 * settled : 0.24,
          );
        },
        abort,
      );
      show(finish ? target : index);
    },
    enter: async (abort: AbortSignal) => {
      await animate(
        motion.book.arrive,
        (p) => {
          positionClosed(ease(p) - 1);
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
    exit: async (abort: AbortSignal, overlap: boolean) => {
      show(index);
      await animate(
        motion.book.close,
        (p) => {
          setCover(1 - ease(p));
          render();
        },
        abort,
      );
      const departure = animate(
        motion.book.depart,
        (p) => {
          positionClosed(p * p);
          render();
        },
        abort,
      );
      if (overlap) void departure.catch(() => {});
      else await departure;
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
