import {
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
} from "three";

// Span, rise, leading edge and chord in metres. Closely spaced stations
// describe the continuous bend into the swept winglet.
const stations = [
  [0, 0, 0, 6.1],
  [5, 0.33, -2.3, 4.05],
  [10, 0.75, -4.6, 2.91],
  [14, 1.19, -6.44, 2],
  [16.6, 1.57, -7.64, 1.41],
  [16.95, 1.65, -7.82, 1.32],
  [17.22, 1.77, -7.99, 1.26],
  [17.43, 1.96, -8.18, 1.22],
  [17.62, 2.22, -8.35, 1.21],
  [18.98, 3.68, -9.02, 0.75],
  [19.05, 3.72, -9.06, 0.63],
];

const airfoil = () => {
  const geometry = new BufferGeometry();
  const positions = [];
  const uvs = [];
  const indices = [];
  const segments = 80;
  for (const [row, [x, y, z, chord]] of stations.entries()) {
    const next = stations[Math.min(row + 1, stations.length - 1)];
    const prev = stations[Math.max(row - 1, 0)];
    const angle = Math.atan2(next[1] - prev[1], next[0] - prev[0]);
    for (let i = 0; i <= segments; i++) {
      const a = (2 * Math.PI * i) / segments;
      const u = (1 - Math.cos(a)) / 2;
      // Rounded nose, cambered upper panel and a thin trailing edge.
      const height =
        chord *
        (0.019 * Math.sin(Math.PI * u) + Math.sin(a) * (0.079 - 0.058 * u));
      positions.push(
        x - height * Math.sin(angle),
        y + height * Math.cos(angle),
        z + chord * u,
      );
      uvs.push((x + Math.max(0, y - 1.6)) / 21.2, 1 - u);
      if (!row || !i) continue;
      const b = row * (segments + 1) + i;
      const p = b - segments - 1;
      indices.push(p - 1, p, b, p - 1, b, b - 1);
    }
  }
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
};

const panelSurface = (desktop: boolean) => {
  const canvas = document.createElement("canvas");
  const scale = desktop ? 1 : 0.5;
  canvas.width = 4096 * scale;
  canvas.height = 1024 * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Wing texture unavailable");
  ctx.scale(scale, scale);
  const bands = [0, 52, 147, 255, 501, 604, 763, 940, 1024];
  const tones = [230, 171, 172, 180, 146, 135, 137, 110];
  for (const [i, shade] of tones.entries()) {
    const y = bands[i];
    const h = bands[i + 1] - y;
    const width = [540, 540, 212, 212, 212, 385, 770, 770][i];
    for (let x = 0; x < canvas.width; x += width) {
      const tone = shade + 6 * Math.sin(0.35 * x + i);
      ctx.fillStyle = `rgb(${tone} ${tone} ${tone})`;
      ctx.fillRect(x, y, width, h);
      ctx.fillStyle = "#303030";
      ctx.fillRect(x, y, width, [1, 2, 6].includes(i) ? 6 : 2);
      ctx.fillRect(x, y, i > 4 ? 5 : 2, h);
      ctx.fillStyle = "#ffffff80";
      ctx.fillRect(x, y + h - 2, width, 2);
      ctx.fillRect(x + width - 2, y, 2, h);
      ctx.fillStyle = "#11111170";
      for (let j = 10; j < h; j += 12) ctx.fillRect(x + 7, y + j, 2, 3);
      for (let j = 8; j < width; j += 10) ctx.fillRect(x + j, y + h - 9, 2, 3);
      if (i === 5) {
        ctx.fillStyle = "#494949";
        ctx.fillRect(x + 16, y, 58, 10);
        ctx.fillRect(x + width - 74, y, 58, 10);
      }
    }
  }
  // Service panels and the walkway limit along the rear spar.
  ctx.strokeStyle = "#363636";
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 283, 2680, 196);
  ctx.lineWidth = 2;
  for (let x = 120; x < 3300; x += 212) {
    ctx.beginPath();
    ctx.roundRect(x, 523, 62, 40, 16);
    ctx.stroke();
  }
  // Unmarked graphite tip with a polished leading edge.
  ctx.fillStyle = "#252525";
  ctx.fillRect(3490, 34, 606, 990);
  ctx.fillStyle = "#505050";
  ctx.fillRect(3490, 938, 606, 86);
  return canvas;
};

// Flap track fairings taper to a narrow rounded tail behind the flaps.
const fairing = () => {
  const geometry = new BufferGeometry();
  const positions = [];
  const indices = [];
  const sections = [
    [0, 0.02],
    [0.2, 0.82],
    [0.37, 1],
    [0.65, 0.95],
    [0.98, 0.39],
    [1, 0.31],
    [1.001, 0],
  ];
  for (const [row, [z, radius]] of sections.entries()) {
    for (let i = 0; i < 32; i++) {
      const a = (Math.PI * i) / 16;
      positions.push(
        0.07 * radius * Math.cos(a),
        0.097 * radius * Math.sin(a) - 0.056,
        z,
      );
      if (!row) continue;
      const p = (row - 1) * 32 + i;
      const q = (row - 1) * 32 + ((i + 1) % 32);
      indices.push(p, q, q + 32, p, q + 32, p + 32);
    }
  }
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
};

export const createWing = (desktop: boolean) => {
  const wing = new Group();
  const map = new CanvasTexture(panelSurface(desktop));
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const skin = new MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.004,
    roughness: 0.27,
    metalness: 0.54,
    side: DoubleSide,
  });
  wing.add(new Mesh(airfoil(), skin));
  const housing = new MeshStandardMaterial({
    color: 0x444444,
    metalness: 0.17,
    roughness: 0.76,
  });
  const shape = fairing();
  for (const [x, y, z, chord] of stations.slice(1, 4)) {
    const pod = new Mesh(shape, housing);
    pod.position.set(x, y - 0.035 * chord, z + 0.49 * chord);
    pod.scale.setScalar(chord * 0.94);
    wing.add(pod);
  }
  return wing;
};
