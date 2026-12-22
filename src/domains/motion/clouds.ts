import { Data3DTexture, LinearFilter, RedFormat, RepeatWrapping } from "three";
import { ease } from "./timeline";

// Bake periodic value noise once. Trilinear filtering then gives a continuous
// density field without hashing eight lattice points per ray sample.
const size = 64;
export const noiseVolume = () => {
  const volume = new Uint8Array(size ** 3);
  let seed = 781;
  for (let cells = 8, weight = 133; cells <= size; cells *= 2, weight *= 0.54) {
    const grid = Uint8Array.from({ length: cells ** 3 }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed >>> 24;
    });
    const step = size / cells;
    const sample = (x: number, y: number, z: number) =>
      grid[(x % cells) + cells * ((y % cells) + cells * (z % cells))];
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    for (let z = 0; z < size; z++) {
      const k = Math.floor(z / step);
      const fz = ease((z % step) / step);
      for (let y = 0; y < size; y++) {
        const j = Math.floor(y / step);
        const fy = ease((y % step) / step);
        const column = (i: number) =>
          lerp(
            lerp(sample(i, j, k), sample(i, j + 1, k), fy),
            lerp(sample(i, j, k + 1), sample(i, j + 1, k + 1), fy),
            fz,
          );
        for (let i = 0; i < cells; i++) {
          const a = column(i);
          const b = column(i + 1);
          for (let dx = 0; dx < step; dx++) {
            const index = size * (size * z + y) + i * step + dx;
            volume[index] += Math.round(
              (lerp(a, b, ease(dx / step)) * weight) / 255,
            );
          }
        }
      }
    }
  }
  return volume;
};

export const cloudTexture = (data: Uint8Array) => {
  const texture = new Data3DTexture(data, size, size, size);
  texture.format = RedFormat;
  texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
};

export const screenVertex = /* glsl */ `
varying vec2 screen;
void main() {
  screen = uv;
  gl_Position = vec4(position.xy, 0., 1.);
}`;

export const cloudsFragment = /* glsl */ `
uniform highp sampler3D volume;
uniform float aspect;
uniform float time;
uniform float progress;
uniform float clearing;
uniform float bank;
uniform float pitch;
varying vec2 screen;

float noise3(vec3 p) { return texture(volume, p).r - .5; }
float turbulence(vec3 p) {
  return noise3(p) + .32 * noise3(p.zxy * 4.1) + .1 * noise3(p.yzx * 15.3);
}

float density(vec3 p) {
  vec3 q = p * vec3(.067, .085, .067);
  float billow = noise3(q);
  float erosion = noise3(q.zxy * 3.9);
  return .37 - p.y * .48 + 2.14 * billow + .84 * erosion
      + .33 * noise3(q.yzx * 15.7) + .11 * noise3(q * 41.1);
}

// Integrate extinction and sunlight front to back. Geometric spacing
// keeps the closest cloud banks detailed all the way to the horizon.
float atmosphere(vec3 eye, vec3 ray, float jitter) {
  float sky = .255 + .66 * exp(-max(ray.y,0.) * 6.9) - .17 * ray.x;
  vec3 cirrus = vec3(ray.x + time * .09, ray.y * 3., time * .024);
  sky += .25 * turbulence(cirrus * .42);
  if (ray.y >= 0.) return sky;
  float transmittance = 1.;
  float light = 0.;
  float d = max(1., (eye.y - 2.5) / -ray.y);
  float stepRatio = pow(2.85, 1. / float(STEPS));
  d *= mix(1., stepRatio, jitter);
  vec3 sun = normalize(vec3(-.78, .41, -.59));
  for(int i=0; i<STEPS; i++) {
    if (transmittance < .01 || d > 100.) break;
    vec3 p = eye + ray * d;
    float depth = density(p);
    float stride = (stepRatio - 1.) * d;
    if (depth > 0.) {
      float shadow = max(0., density(p + sun * .19)) + .69 * max(0., density(p + sun * .62));
      float diffuse = exp(-shadow * 6.4);
      float scatter = .115 + .135 * p.y + .78 * diffuse;
      scatter = mix(scatter, sky, 1. - exp(-.029 * d));
      float opacity = 1. - exp(-depth * stride * 9.6);
      light += transmittance * opacity * scatter;
      transmittance *= 1. - opacity;
    }
    d += stride;
  }
  return light + sky * transmittance;
}

void main() {
  vec2 uv = (screen - .5) * vec2(aspect, 1.);
  uv.y += uv.x * bank;
  vec3 ray = normalize(vec3(uv * .73 - vec2(0., pitch), -1.));
  vec3 eye = vec3(time * 6., 4.32 - .45 * progress, -time * 3.);
  vec3 hash = fract(gl_FragCoord.xyx * .1031);
  hash += dot(hash, hash.yzx + 33.33);
  float jitter = fract((hash.x + hash.y) * hash.z);
  vec3 drift = vec3(uv + vec2(2.2, -.21) * time, .15 * time);
  float nearCloud = turbulence(drift * .42);
  float mist = turbulence((drift + vec3(-time, .18, .89)) * .29);
  float eddies = clamp(.85 * nearCloud + .58 * mist, -.27, .27);
  float front = screen.x * .29 + screen.y * .06 + eddies;
  // front is bounded by [-.27, .62]. Even the last wisp reaches full
  // opacity at COVER_FROM and stays opaque until the cloud exit starts.
  float entering = smoothstep(-.42, .44, 1.78 * progress / COVER_FROM - .72 - front);
  float leaving = smoothstep(-.42, .44, 1.76 * (1. - clearing) - 1.05 + front);
  float cover = entering * leaving;
  float sky = cover > 0. ? atmosphere(eye, ray, jitter) : 0.;
  // Wisps cross in front of the wing, with thicker vapour at both edges.
  float vapor = smoothstep(.063, .46, nearCloud + .48 * mist + .36 * (1.-cover));
  float silver = .82 + .28 * mist - .17 * nearCloud;
  gl_FragColor = vec4(sky, silver, vapor, cover);
}`;

export const compositeFragment = /* glsl */ `
uniform sampler2D clouds;
uniform sampler2D wing;
uniform vec2 shutter;
uniform float time;
varying vec2 screen;
void main(){
  // Reconstruct the jittered volume over neighbouring rays.
  vec2 px = .78 / vec2(textureSize(clouds, 0));
  vec4 air = .25 * (texture2D(clouds, screen + px) + texture2D(clouds, screen - px)
      + texture2D(clouds, screen + vec2(px.x, -px.y))
      + texture2D(clouds, screen + vec2(-px.x, px.y)));
  vec4 metal = vec4(0.);
  for(int i=0; i<TAPS; i++){
    float offset = (float(i) + .5) / float(TAPS) - .5;
    metal += texture2D(wing,screen + shutter * offset);
  }
  metal /= float(TAPS);
  float surface = sqrt(max(0.,metal.r * metal.a));
  float light = air.r * (1.-metal.a) + surface;
  light = mix(light,air.g,air.b * .94);
  float grain = fract(52.982 * fract(dot(gl_FragCoord.xy + fract(time * 7.), vec2(.06711,.005837))));
  light += (grain-.5) * .036;
  float alpha = mix(air.a, 1., metal.a * smoothstep(.01, .57, air.a));
  gl_FragColor = vec4(vec3(clamp(light,0.,1.) * alpha),alpha);
}`;
