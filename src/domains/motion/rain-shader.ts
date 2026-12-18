export const rainVertex = /* glsl */ `
attribute vec4 motionData;
attribute vec3 glyph;
uniform float progress;
uniform float ratio;
varying vec3 ink;
void main() {
  float age = max(0.0, progress - motionData.y);
  float y = -0.07 + age * motionData.z + age * age * 1.25;
  float x = motionData.x + sin(age * 7.0 + motionData.w) * .005;
  gl_Position = vec4(x * 2.0 - 1.0, 1.0 - y * 2.0, 0.0, 1.0);
  gl_PointSize = glyph.y * ratio;
  float alpha = smoothstep(0.0, .07, age) * (1.0 - smoothstep(.82, 1.05, y));
  ink = vec3(glyph.x, glyph.z * alpha, glyph.z);
}`;

export const rainFragment = /* glsl */ `
uniform sampler2D atlas;
uniform float lightSource;
varying vec3 ink;
void main() {
  vec2 uv = gl_PointCoord;
  float fill = texture2D(atlas, vec2((uv.x + ink.x) * .5, 1.0 - uv.y)).a;
  float stroke = texture2D(atlas, vec2((uv.x + ink.x) * .5, 1.0 - uv.y + .025)).a;
  vec3 shade = mix(vec3(.91), vec3(.32), lightSource * (1.0 - ink.z));
  gl_FragColor = vec4(shade, max(fill, stroke * .25) * ink.y);
}`;
