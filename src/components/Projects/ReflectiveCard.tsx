"use client";

import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { BadgeCheck, Fingerprint } from "lucide-react";

import "./ReflectiveCard.css";

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

const THEMES = {
  dark: {
    "--rc-base": "#1d1c22",
    "--rc-shadow":
      "0 22px 44px -20px rgba(0, 0, 0, 0.8), 0 6px 16px -8px rgba(0, 0, 0, 0.5)",
    "--rc-ink": "#f4f4f5",
    "--rc-muted": "rgba(244, 244, 245, 0.6)",
    "--rc-tile": "linear-gradient(180deg, #3a3644 0%, #27242f 100%)",
    "--rc-tile-edge": "rgba(255, 255, 255, 0.07)",
    "--rc-tile-highlight": "rgba(255, 255, 255, 0.12)",
    "--rc-tile-shadow": "0 4px 10px -4px rgba(0, 0, 0, 0.7)",
    "--rc-rim": "rgba(255, 255, 255, 0.07)",
    "--rc-rim-highlight": "rgba(255, 255, 255, 0.1)",
  },
  light: {
    "--rc-base": "#e7e7ea",
    "--rc-shadow":
      "0 22px 44px -22px rgba(24, 24, 27, 0.3), 0 6px 16px -10px rgba(24, 24, 27, 0.16)",
    "--rc-ink": "#18181b",
    "--rc-muted": "rgba(24, 24, 27, 0.6)",
    "--rc-tile": "linear-gradient(180deg, #ffffff 0%, #f6f6f8 100%)",
    "--rc-tile-edge": "rgba(24, 24, 27, 0.08)",
    "--rc-tile-highlight": "rgba(255, 255, 255, 1)",
    "--rc-tile-shadow": "0 4px 10px -5px rgba(24, 24, 27, 0.25)",
    "--rc-rim": "rgba(24, 24, 27, 0.08)",
    "--rc-rim-highlight": "rgba(255, 255, 255, 0.8)",
  },
} as const;

const VIEW_DISTANCE = 900;
const OVERSCAN = 1.2;
const INTRO_MS = 1400;

const VERTEX = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const CAPTURE = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uVideo;
uniform sampler2D uCam;
uniform vec4 uVideoMap;
uniform vec4 uCamMap;
uniform vec2 uWeights;
uniform vec2 uLod;
float level(sampler2D source) {
  vec3 mean = pow(textureLod(source, vec2(0.5), 14.0).rgb, vec3(2.2));
  return pow(dot(mean, vec3(0.2126, 0.7152, 0.0722)), 1.0 / 2.2);
}
void main() {
  vec3 color = vec3(0.0);
  float mean = 0.0;
  if (uWeights.x > 0.0) {
    color += textureLod(uVideo, vUv * uVideoMap.xy + uVideoMap.zw, uLod.x).rgb * uWeights.x;
    mean += level(uVideo) * uWeights.x;
  }
  if (uWeights.y > 0.0) {
    color += textureLod(uCam, vUv * uCamMap.xy + uCamMap.zw, uLod.y).rgb * uWeights.y;
    mean += level(uCam) * uWeights.y;
  }
  fragColor = vec4(color, mean);
}`;

const BLUR = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uTexture;
uniform vec2 uStep;
uniform float uSigma;
void main() {
  vec4 sum = texture(uTexture, vUv);
  if (uSigma < 0.35) {
    fragColor = sum;
    return;
  }
  float falloff = -0.5 / (uSigma * uSigma);
  int radius = int(min(ceil(uSigma * 2.8), 40.0));
  float total = 1.0;
  for (int i = 1; i <= 40; i++) {
    if (i > radius) break;
    float offset = float(i);
    float weight = exp(offset * offset * falloff);
    sum += (texture(uTexture, vUv + uStep * offset) + texture(uTexture, vUv - uStep * offset)) * weight;
    total += 2.0 * weight;
  }
  fragColor = sum / total;
}`;

const PLATE = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uEnv;
uniform vec2 uEnvSize;
uniform vec2 uSize;
uniform float uRadius;
uniform float uScale;
uniform mat3 uRotate;
uniform float uCapture;
uniform float uBlur;
uniform float uRough;
uniform float uMetal;
uniform vec3 uTint;
uniform float uGray;
uniform float uWarp;
uniform float uWarpScale;
uniform float uShine;
uniform float uBevel;
uniform float uGlare;
uniform vec2 uPointer;
uniform float uTheme;

const float VIEW = ${VIEW_DISTANCE.toFixed(1)};
const float OVERSCAN = ${OVERSCAN.toFixed(2)};
const float CONTENT = 46.0;

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash2(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy) * 2.0 - 1.0;
}

vec3 gradientNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  vec2 ga = hash2(i);
  vec2 gb = hash2(i + vec2(1.0, 0.0));
  vec2 gc = hash2(i + vec2(0.0, 1.0));
  vec2 gd = hash2(i + vec2(1.0, 1.0));
  float va = dot(ga, f);
  float vb = dot(gb, f - vec2(1.0, 0.0));
  float vc = dot(gc, f - vec2(0.0, 1.0));
  float vd = dot(gd, f - vec2(1.0, 1.0));
  float k = va - vb - vc + vd;
  float value = va + u.x * (vb - va) + u.y * (vc - va) + u.x * u.y * k;
  vec2 slope = ga + u.x * (gb - ga) + u.y * (gc - ga) + u.x * u.y * (ga - gb - gc + gd) + du * (u.yx * k + vec2(vb, vc) - va);
  return vec3(value, slope);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float erf(float x) {
  float x2 = x * x;
  return sign(x) * sqrt(1.0 - exp(-x2 * (1.2732395 + 0.147 * x2) / (1.0 + 0.147 * x2)));
}

float band(float x, float halfWidth, float sigma) {
  float s = 1.4142136 * max(sigma, 0.0001);
  return 0.5 * (erf((x + halfWidth) / s) - erf((x - halfWidth) / s));
}

float strip(vec2 q, vec2 center, vec2 dir, float halfWidth, vec2 sigma) {
  vec2 normal = vec2(-dir.y, dir.x);
  return band(dot(q - center, normal), halfWidth, length(sigma * normal));
}

const vec2 SWEEP = vec2(0.5, 0.86);
const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

float softbox(vec2 q, vec2 sigma) {
  float key = strip(q, vec2(-0.1, -0.16), normalize(SWEEP), 0.022, sigma + 0.018);
  float top = band(q.y + 0.6, 0.12, sigma.y + 0.05);
  float side = band(q.x - 0.46, 0.05, sigma.x + 0.05);
  return key + top * 0.8 + side * 0.35;
}

float room(vec2 q, vec2 sigma) {
  float fall = smoothstep(-0.55, 0.5, q.y);
  float flag = strip(q, vec2(0.24, -0.02), normalize(SWEEP), 0.09, sigma + 0.08);
  return mix(0.85, 0.12, fall) * (1.0 - 0.6 * flag);
}

vec4 sampleEnv(vec2 uv) {
  vec2 st = uv * uEnvSize - 0.5;
  vec2 i = floor(st);
  vec2 f = st - i;
  vec2 f2 = f * f;
  vec2 f3 = f2 * f;
  vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
  vec2 w2 = (1.0 + 3.0 * f + 3.0 * f2 - 3.0 * f3) / 6.0;
  vec2 w3 = f3 / 6.0;
  vec2 g0 = w0 + w1;
  vec2 g1 = w2 + w3;
  vec2 c0 = (i + 0.5 + w1 / g0 - 1.0) / uEnvSize;
  vec2 c1 = (i + 0.5 + w3 / g1 + 1.0) / uEnvSize;
  vec4 a = texture(uEnv, c0) * g0.x + texture(uEnv, vec2(c1.x, c0.y)) * g1.x;
  vec4 b = texture(uEnv, vec2(c0.x, c1.y)) * g0.x + texture(uEnv, c1) * g1.x;
  return a * g0.y + b * g1.y;
}

vec3 toLinear(vec3 c) {
  return pow(max(c, 0.0), vec3(2.2));
}

void main() {
  vec2 p = vec2(vUv.x - 0.5, 0.5 - vUv.y) * uSize;
  vec2 halfSize = uSize * 0.5;
  float r = min(uRadius, min(halfSize.x, halfSize.y));
  vec2 corner = abs(p) - halfSize + r;
  vec2 side = vec2(p.x >= 0.0 ? 1.0 : -1.0, p.y >= 0.0 ? 1.0 : -1.0);
  float d;
  vec2 outward;
  if (corner.x > 0.0 && corner.y > 0.0) {
    d = length(corner) - r;
    outward = normalize(corner) * side;
  } else if (corner.x > corner.y) {
    d = corner.x - r;
    outward = vec2(side.x, 0.0);
  } else {
    d = corner.y - r;
    outward = vec2(0.0, side.y);
  }
  float coverage = clamp(0.5 - d * uScale, 0.0, 1.0);

  float chamferWidth = min(uBevel, max(r, 1.0));
  float chamfer = chamferWidth > 0.01 ? 1.0 - smoothstep(0.0, chamferWidth, -d) : 0.0;
  vec2 slope = outward * chamfer;

  vec2 wp = p / (220.0 * uWarpScale);
  vec3 w1 = gradientNoise(wp);
  vec3 w2 = gradientNoise(wp * 2.07 + 13.7);
  vec2 ripple = (w1.yz + w2.yz * 0.5) * uWarp;
  slope += ripple * 0.008;

  float grain = valueNoise(vec2(p.x * 0.008, p.y * 0.55)) * 0.45 + valueNoise(vec2(p.x * 0.019 + 3.7, p.y * 0.23)) * 0.35 + valueNoise(vec2(p.x * 0.004 + 9.2, p.y * 0.09)) * 0.2;
  float brush = uRough * uRough;
  slope.y += (grain - 0.5) * brush * 0.004;

  vec3 normal = uRotate * normalize(vec3(slope, 1.0));
  vec3 position = uRotate * vec3(p, 0.0);
  vec3 view = normalize(position - vec3(0.0, 0.0, VIEW));
  vec3 bounce = reflect(view, normal);
  vec2 q = bounce.xy / max(bounce.z, 0.2);

  vec2 footprint = fwidth(q);
  vec2 sigma = sqrt(vec2(uBlur / VIEW) * vec2(uBlur / VIEW) + footprint * footprint * 0.5);
  sigma += vec2(0.004, 0.05) * uRough;

  vec2 shift = clamp((q - p / VIEW) * CONTENT + ripple * 10.0, -uSize, uSize);
  vec2 cp = (p + shift) / (uSize * OVERSCAN);
  vec4 reflected = uCapture > 0.0 ? sampleEnv(vec2(0.5 + cp.x, 0.5 - cp.y)) : vec4(0.0, 0.0, 0.0, 1.0);
  vec3 captured = toLinear(reflected.rgb) * (0.5 / max(pow(reflected.a, 2.2), 0.02));
  captured = mix(vec3(dot(captured, LUMA)), captured, 1.0 - uGray);
  captured = pow(max(captured * 1.2, 0.0), vec3(mix(2.0, 1.5, uTheme)));

  vec3 scene = mix(vec3(room(q, sigma)), captured, uCapture * (1.0 - chamfer) * mix(1.0, 0.6, uTheme));
  scene *= 1.0 + (grain - 0.5) * brush * 0.3;

  vec2 toPointer = (uPointer - p) / (120.0 + uBlur * 4.0);
  vec2 spread = toPointer * vec2(1.0, 1.0 / (1.0 + 2.5 * uRough));
  float reach = dot(spread, spread);
  float glint = max(1.0 + 3.0 * dot(slope, toPointer), 0.0);
  float glare = (exp(-reach * 1.6) + exp(-reach * 0.35) * 0.15) * glint * uGlare * (1.0 + 0.8 * (grain - 0.5) * brush);
  float highlight = (softbox(q, sigma) * uShine + glare) * mix(0.4, 1.0, uMetal);

  vec3 dark = vec3(0.005, 0.005, 0.006) + uTint * (scene * 0.05 * uMetal + highlight * 0.36);
  vec3 light = uTint * (vec3(0.83, 0.83, 0.85) * (1.0 - 0.45 * uMetal * (1.0 - clamp(scene, 0.0, 1.0))) + highlight * 0.35);
  vec3 color = mix(dark, light, uTheme);
  color = min(color, 0.7) + 0.3 * (1.0 - exp(-max(color - 0.7, 0.0) / 0.3));
  color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));

  color += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  color = clamp(color, 0.0, 1.0);
  fragColor = vec4(color * coverage, coverage);
}`;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const toPx = (value: number | string) =>
  typeof value === "number" ? `${value}px` : value;

const parseColor = (value: string): [number, number, number] => {
  const text = String(value || "").trim();
  const hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text);
  if (hex) {
    const full =
      hex[1].length === 3
        ? hex[1].replace(/./g, (digit) => digit + digit)
        : hex[1];
    return [
      parseInt(full.slice(0, 2), 16) / 255,
      parseInt(full.slice(2, 4), 16) / 255,
      parseInt(full.slice(4, 6), 16) / 255,
    ];
  }
  const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(text);
  if (rgb) {
    return [
      clamp(parseFloat(rgb[1]) / 255, 0, 1),
      clamp(parseFloat(rgb[2]) / 255, 0, 1),
      clamp(parseFloat(rgb[3]) / 255, 0, 1),
    ];
  }
  return [1, 1, 1];
};

type ProgramHandle = {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
};

type RenderTarget = {
  texture: WebGLTexture | null;
  framebuffer: WebGLFramebuffer | null;
  width: number;
  height: number;
};

export interface RenderParams {
  width: number;
  height: number;
  dpr: number;
  radius: number;
  rx: number;
  ry: number;
  pointerX: number;
  pointerY: number;
  tint: [number, number, number];
  metalness: number;
  roughness: number;
  blurStrength: number;
  shine: number;
  glare: number;
  grayscale: number;
  warp: number;
  warpScale: number;
  bevel: number;
  themeValue: number;
  videoEl: HTMLVideoElement | null;
}

const compile = (
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader | null => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
};

const link = (
  gl: WebGL2RenderingContext,
  fragmentSource: string,
): ProgramHandle | null => {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = vertex && fragment ? gl.createProgram() : null;
  if (!vertex || !fragment || !program) {
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.bindAttribLocation(program, 0, "aPosition");
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number;
  for (let index = 0; index < count; index++) {
    const info = gl.getActiveUniform(program, index);
    if (info) uniforms[info.name] = gl.getUniformLocation(program, info.name);
  }
  return { program, uniforms };
};

const coverMap = (
  width: number,
  height: number,
  aspect: number,
  mirror: boolean,
): [number, number, number, number] => {
  const ratio = width / Math.max(1, height);
  const sx = ratio > aspect ? aspect / ratio : 1;
  const sy = ratio > aspect ? 1 : ratio / aspect;
  const u = mirror ? -sx : sx;
  return [u, -sy, 0.5 - u * 0.5, 0.5 + sy * 0.5];
};

const lodFor = (
  width: number,
  height: number,
  envWidth: number,
  aspect: number,
): number => {
  const ratio = width / Math.max(1, height);
  const visible = width * (ratio > aspect ? aspect / ratio : 1);
  return Math.max(
    0,
    Math.log2(Math.max(1, visible / Math.max(1, envWidth))) - 0.5,
  );
};

const createRenderer = (canvas: HTMLCanvasElement) => {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "default",
  });
  if (!gl) return null;
  const captureProgram = link(gl, CAPTURE);
  const blurProgram = link(gl, BLUR);
  const plateProgram = link(gl, PLATE);
  if (!captureProgram || !blurProgram || !plateProgram) {
    for (const item of [captureProgram, blurProgram, plateProgram]) {
      if (item) gl.deleteProgram(item.program);
    }
    return null;
  }

  const createTexture = (mipmaps: boolean, wrap: number) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([0, 0, 0, 255]),
    );
    return texture;
  };

  const createTarget = (): RenderTarget => {
    const texture = createTexture(false, gl.MIRRORED_REPEAT);
    const framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0,
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { texture, framebuffer, width: 1, height: 1 };
  };

  const allocate = (target: RenderTarget, width: number, height: number) => {
    if (target.width === width && target.height === height) return;
    target.width = width;
    target.height = height;
    gl.bindTexture(gl.TEXTURE_2D, target.texture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      width,
      height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    );
  };

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.disable(gl.BLEND);
  gl.disable(gl.DEPTH_TEST);

  const videoTex = createTexture(true, gl.CLAMP_TO_EDGE);
  const camTex = createTexture(true, gl.CLAMP_TO_EDGE);
  const capture = createTarget();
  const blurX = createTarget();
  const blurY = createTarget();
  const rotation = new Float32Array(9);

  const pass = (target: RenderTarget | null, handle: ProgramHandle) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.framebuffer : null);
    gl.viewport(
      0,
      0,
      target ? target.width : canvas.width,
      target ? target.height : canvas.height,
    );
    gl.useProgram(handle.program);
  };

  const render = (p: RenderParams) => {
    const pw = Math.max(1, Math.round(p.width * p.dpr));
    const ph = Math.max(1, Math.round(p.height * p.dpr));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }

    const hasVideo =
      p.videoEl &&
      p.videoEl.readyState >= 2 &&
      p.videoEl.videoWidth > 0 &&
      p.videoEl.videoHeight > 0;

    let envTex: WebGLTexture | null = capture.texture;
    let envW = 1;
    let envH = 1;
    let captureWeight = 0;

    if (hasVideo && p.videoEl) {
      captureWeight = 1;
      envW = Math.max(64, Math.round((p.width * OVERSCAN) / 2));
      envH = Math.max(64, Math.round((p.height * OVERSCAN) / 2));
      allocate(capture, envW, envH);
      allocate(blurX, envW, envH);
      allocate(blurY, envW, envH);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, videoTex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        p.videoEl,
      );
      gl.generateMipmap(gl.TEXTURE_2D);

      const vAspect = p.videoEl.videoWidth / p.videoEl.videoHeight;
      const vMap = coverMap(p.width, p.height, vAspect, false);
      const vLod = lodFor(p.videoEl.videoWidth, p.videoEl.videoHeight, envW, vAspect);

      pass(capture, captureProgram);
      gl.uniform1i(captureProgram.uniforms.uVideo, 0);
      gl.uniform1i(captureProgram.uniforms.uCam, 1);
      gl.uniform4fv(captureProgram.uniforms.uVideoMap, vMap);
      gl.uniform4f(captureProgram.uniforms.uCamMap, 1, 1, 0, 0);
      gl.uniform2f(captureProgram.uniforms.uWeights, 1, 0);
      gl.uniform2f(captureProgram.uniforms.uLod, vLod, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      const sigma = p.blurStrength * 0.5;
      pass(blurX, blurProgram);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, capture.texture);
      gl.uniform1i(blurProgram.uniforms.uTexture, 0);
      gl.uniform2f(blurProgram.uniforms.uStep, 1 / envW, 0);
      gl.uniform1f(blurProgram.uniforms.uSigma, sigma);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      pass(blurY, blurProgram);
      gl.bindTexture(gl.TEXTURE_2D, blurX.texture);
      gl.uniform1i(blurProgram.uniforms.uTexture, 0);
      gl.uniform2f(blurProgram.uniforms.uStep, 0, 1 / envH);
      gl.uniform1f(blurProgram.uniforms.uSigma, sigma);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      envTex = blurY.texture;
    }

    // Build Ry(ry) * Rx(rx) rotation matrix (column-major)
    const cx = Math.cos(p.rx);
    const sx = Math.sin(p.rx);
    const cy = Math.cos(p.ry);
    const sy = Math.sin(p.ry);

    rotation[0] = cy;
    rotation[1] = 0;
    rotation[2] = -sy;
    rotation[3] = sy * sx;
    rotation[4] = cx;
    rotation[5] = cy * sx;
    rotation[6] = sy * cx;
    rotation[7] = -sx;
    rotation[8] = cy * cx;

    pass(null, plateProgram);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, envTex);
    const u = plateProgram.uniforms;
    gl.uniform1i(u.uEnv, 0);
    gl.uniform2f(u.uEnvSize, envW, envH);
    gl.uniform2f(u.uSize, p.width, p.height);
    gl.uniform1f(u.uRadius, p.radius);
    gl.uniform1f(u.uScale, p.dpr);
    gl.uniformMatrix3fv(u.uRotate, false, rotation);
    gl.uniform1f(u.uCapture, captureWeight);
    gl.uniform1f(u.uBlur, p.blurStrength);
    gl.uniform1f(u.uRough, p.roughness);
    gl.uniform1f(u.uMetal, p.metalness);
    gl.uniform3f(u.uTint, p.tint[0], p.tint[1], p.tint[2]);
    gl.uniform1f(u.uGray, p.grayscale);
    gl.uniform1f(u.uWarp, p.warp);
    gl.uniform1f(u.uWarpScale, p.warpScale);
    gl.uniform1f(u.uShine, p.shine);
    gl.uniform1f(u.uBevel, p.bevel);
    gl.uniform1f(u.uGlare, p.glare);
    gl.uniform2f(u.uPointer, p.pointerX, p.pointerY);
    gl.uniform1f(u.uTheme, p.themeValue);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const destroy = () => {
    gl.deleteProgram(captureProgram.program);
    gl.deleteProgram(blurProgram.program);
    gl.deleteProgram(plateProgram.program);
    gl.deleteTexture(videoTex);
    gl.deleteTexture(camTex);
    for (const target of [capture, blurX, blurY]) {
      if (target.texture) gl.deleteTexture(target.texture);
      if (target.framebuffer) gl.deleteFramebuffer(target.framebuffer);
    }
    if (buffer) gl.deleteBuffer(buffer);
    if (vao) gl.deleteVertexArray(vao);
  };

  return { render, destroy };
};

export interface ReflectiveCardProps {
  name?: string;
  role?: string;
  videoSrc?: string;
  tint?: string;
  baseColor?: string;
  borderColor?: string;
  metalness?: number;
  roughness?: number;
  blurStrength?: number;
  shine?: number;
  glare?: number;
  grayscale?: number;
  warp?: number;
  warpScale?: number;
  bevel?: number;
  tiltStrength?: number;
  radius?: number;
  width?: number | string;
  height?: number | string;
  enableTilt?: boolean;
  intro?: boolean;
  theme?: "dark" | "light";
  overlayMode?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

const ReflectiveCard = memo(function ReflectiveCard({
  name = "Alexander Doe",
  role = "Senior Developer",
  videoSrc,
  tint = "#ffffff",
  baseColor,
  borderColor,
  metalness = 1,
  roughness = 0.3,
  blurStrength = 6,
  shine = 1,
  glare = 0.5,
  grayscale = 1,
  warp = 0.6,
  warpScale = 1,
  bevel = 3,
  tiltStrength = 12,
  radius = 24,
  width = "100%",
  height = "100%",
  enableTilt = true,
  intro = true,
  theme = "dark",
  overlayMode,
  className = "",
  style,
  children,
}: ReflectiveCardProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const plateRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const isOverlay = overlayMode ?? Boolean(children);
  const showSurface = shine > 0 || glare > 0 || metalness > 0;

  const configRef = useRef({
    tint,
    metalness,
    roughness,
    blurStrength,
    shine,
    glare,
    grayscale,
    warp,
    warpScale,
    bevel,
    tiltStrength,
    radius,
    enableTilt,
    intro,
    theme,
  });

  configRef.current = {
    tint,
    metalness,
    roughness,
    blurStrength,
    shine,
    glare,
    grayscale,
    warp,
    warpScale,
    bevel,
    tiltStrength,
    radius,
    enableTilt,
    intro,
    theme,
  };

  const stateRef = useRef({
    targetRx: 0,
    targetRy: 0,
    rx: 0,
    ry: 0,
    targetPx: 0,
    targetPy: 0,
    px: 0,
    py: 0,
    hovered: false,
    visible: false,
    width: 320,
    height: 320,
    introStart: 0,
    wake: () => {},
  });

  useEffect(() => {
    if (!videoSrc) {
      videoRef.current = null;
      return;
    }
    const video = document.createElement("video");
    video.src = videoSrc;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.crossOrigin = "anonymous";
    video.play().catch(() => {});
    videoRef.current = video;
    return () => {
      video.pause();
      video.removeAttribute("src");
      video.load();
      videoRef.current = null;
    };
  }, [videoSrc]);

  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    const plate = plateRef.current;
    const canvas = canvasRef.current;
    if (!root || !plate) return;

    const renderer = showSurface && canvas ? createRenderer(canvas) : null;
    const reducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const s = stateRef.current;
    s.introStart =
      configRef.current.intro && !reducedMotion ? performance.now() : 0;

    let raf = 0;
    let lastTime = 0;

    const measure = () => {
      const rect = root.getBoundingClientRect();
      s.width = Math.max(40, rect.width || 320);
      s.height = Math.max(40, rect.height || 320);
    };

    measure();
    const resizeObserver = new ResizeObserver(() => {
      measure();
      wake();
    });
    resizeObserver.observe(root);

    const io = new IntersectionObserver(
      ([entry]) => {
        s.visible = entry?.isIntersecting ?? false;
        if (s.visible) {
          if (configRef.current.intro && !reducedMotion && s.introStart === 0) {
            s.introStart = performance.now();
          }
          wake();
        }
      },
      { threshold: 0.05 },
    );
    io.observe(root);

    const frame = (now: number) => {
      raf = 0;
      if (!s.visible) {
        lastTime = 0;
        return;
      }

      const cfg = configRef.current;
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60;
      lastTime = now;

      let introActive = false;
      let introRx = 0;
      let introRy = 0;
      let introPx = 0;
      let introPy = 0;

      if (s.introStart > 0 && !reducedMotion) {
        const elapsed = now - s.introStart;
        if (elapsed < INTRO_MS) {
          introActive = true;
          const t = elapsed / INTRO_MS;
          const ease = Math.sin(t * Math.PI);
          introRy = Math.sin(t * Math.PI * 2) * 5 * ease;
          introRx = Math.cos(t * Math.PI * 2) * 3 * ease;
          introPx = (t - 0.5) * s.width * 0.7;
          introPy = (0.5 - t) * s.height * 0.45;
        } else {
          s.introStart = 0;
        }
      }

      const targetRx =
        cfg.enableTilt && !reducedMotion
          ? (s.hovered ? s.targetRx : introRx)
          : 0;
      const targetRy =
        cfg.enableTilt && !reducedMotion
          ? (s.hovered ? s.targetRy : introRy)
          : 0;
      const targetPx = s.hovered ? s.targetPx : introPx;
      const targetPy = s.hovered ? s.targetPy : introPy;

      const lerp = 1 - Math.exp(-dt * 10);
      s.rx += (targetRx - s.rx) * lerp;
      s.ry += (targetRy - s.ry) * lerp;
      s.px += (targetPx - s.px) * lerp;
      s.py += (targetPy - s.py) * lerp;

      plate.style.transform =
        reducedMotion || !cfg.enableTilt
          ? "none"
          : `rotateX(${s.rx.toFixed(3)}deg) rotateY(${s.ry.toFixed(3)}deg)`;

      if (renderer) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        renderer.render({
          width: s.width,
          height: s.height,
          dpr,
          radius: cfg.radius,
          rx: (s.rx * Math.PI) / 180,
          ry: (s.ry * Math.PI) / 180,
          pointerX: s.px,
          pointerY: s.py,
          tint: parseColor(cfg.tint),
          metalness: cfg.metalness,
          roughness: cfg.roughness,
          blurStrength: cfg.blurStrength,
          shine: cfg.shine,
          glare: cfg.glare,
          grayscale: cfg.grayscale,
          warp: cfg.warp,
          warpScale: cfg.warpScale,
          bevel: cfg.bevel,
          themeValue: cfg.theme === "light" ? 1 : 0,
          videoEl: videoRef.current,
        });
      }

      const settled =
        !introActive &&
        !videoRef.current &&
        Math.abs(targetRx - s.rx) < 0.01 &&
        Math.abs(targetRy - s.ry) < 0.01 &&
        Math.abs(targetPx - s.px) < 0.25 &&
        Math.abs(targetPy - s.py) < 0.25;

      if (!settled) {
        raf = requestAnimationFrame(frame);
      } else {
        lastTime = 0;
      }
    };

    const wake = () => {
      if (!raf && s.visible) {
        raf = requestAnimationFrame(frame);
      }
    };

    s.wake = wake;
    wake();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      io.disconnect();
      renderer?.destroy();
    };
  }, [showSurface]);

  useEffect(() => {
    stateRef.current.wake();
  }, [
    tint,
    metalness,
    roughness,
    blurStrength,
    shine,
    glare,
    grayscale,
    warp,
    warpScale,
    bevel,
    tiltStrength,
    radius,
    enableTilt,
    theme,
  ]);

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    const root = rootRef.current;
    if (!root) return;
    const rect = root.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nx = clamp((event.clientX - rect.left) / rect.width, 0, 1) - 0.5;
    const ny = clamp((event.clientY - rect.top) / rect.height, 0, 1) - 0.5;
    const strength = configRef.current.tiltStrength;

    const s = stateRef.current;
    s.hovered = true;
    s.targetRx = -ny * strength;
    s.targetRy = nx * strength;
    s.targetPx = nx * rect.width;
    s.targetPy = -ny * rect.height;
    s.wake();
  };

  const handlePointerLeave = () => {
    const s = stateRef.current;
    s.hovered = false;
    s.targetRx = 0;
    s.targetRy = 0;
    s.targetPx = 0;
    s.targetPy = 0;
    s.wake();
  };

  const themeVars = THEMES[theme] ?? THEMES.dark;
  const rootStyle: CSSProperties = {
    ...(themeVars as unknown as CSSProperties),
    ...(baseColor ? ({ "--rc-base": baseColor } as CSSProperties) : {}),
    ...(borderColor ? ({ "--rc-rim": borderColor } as CSSProperties) : {}),
    "--rc-width": toPx(width),
    "--rc-height": toPx(height),
    "--rc-radius": toPx(radius),
    ...style,
  } as CSSProperties;

  return (
    <div
      ref={rootRef}
      className={`reflective-card ${isOverlay ? "reflective-card--overlay" : ""} ${className}`.trim()}
      style={rootStyle}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div ref={plateRef} className="reflective-card__plate">
        {showSurface && (
          <canvas
            ref={canvasRef}
            className="reflective-card__canvas"
            aria-hidden="true"
          />
        )}
        {children ? (
          <div className="reflective-card__content">{children}</div>
        ) : (
          <div className="reflective-card__hud">
            <div className="reflective-card__top">
              <span className="reflective-card__badge">
                <BadgeCheck size={14} strokeWidth={1.8} />
                Verified
              </span>
              <Fingerprint size={20} strokeWidth={1.6} />
            </div>
            <div>
              <h3 className="reflective-card__name">{name}</h3>
              <p className="reflective-card__role">{role}</p>
            </div>
          </div>
        )}
        <span className="reflective-card__rim" aria-hidden="true" />
      </div>
    </div>
  );
});

ReflectiveCard.displayName = "ReflectiveCard";

export default ReflectiveCard;
