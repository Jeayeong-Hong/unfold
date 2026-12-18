import { Mesh, type Object3D, Texture, WebGLRenderer } from "three";
import { highQuality, motion } from "@/config/motion";

export const makeRenderer = (canvas: HTMLCanvasElement) => {
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: highQuality(),
    powerPreference: "high-performance",
  });
  if (!context || context.isContextLost())
    throw new Error("WebGL 2 unavailable");
  // A reused canvas can retain the previous texture's unpack flags. Three
  // initializes 3D placeholder textures before resetting its render state.
  context.pixelStorei(context.UNPACK_FLIP_Y_WEBGL, false);
  context.pixelStorei(context.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const renderer = new WebGLRenderer({ canvas, context, alpha: true });
  const limit = highQuality()
    ? motion.pixelRatio.desktop
    : motion.pixelRatio.mobile;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, limit));
  renderer.setClearColor(0, 0);
  return renderer;
};

export const disposeMeshes = (root: Object3D) => {
  const textures = new Set<Texture>();
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.geometry.dispose();
    for (const material of Array.isArray(object.material)
      ? object.material
      : [object.material]) {
      for (const value of Object.values(material))
        if (value instanceof Texture) textures.add(value);
      material.dispose();
    }
  });
  for (const texture of textures) {
    if (texture.image instanceof ImageBitmap) texture.image.close();
    texture.dispose();
  }
};
