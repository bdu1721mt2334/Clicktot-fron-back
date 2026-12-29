// Purpose: Clicktots Liquid Dye WebGL2 Button (adapted from demo.html with lazy WebGL2 pooling to prevent context exhaustion).
import { useUiScale } from "@/hooks/useUiScale";
import { forwardRef, useEffect, useRef, useState } from "react";
import "./LiquidDyeButton.css";

const rg = 2;
const V3 = 26e5;
const dg = 1e3;
const Lt = 1 / 120;
const mg = 0.6;
const fo = 0.8;
const vg = 0.4;
const yg = 1.3;
const hg = 0.298;
const gg = 0.9;
const Kr = 1.12;
const Z3 = 0.5;
const K3 = [0.45, 0.45, 0.48, 0.55, 0.67, 0.8, 0.9, 0.96, 1, 1.06, 1.12, 1.18, 1.24, 1.28, 1.3, 1.29, 1.25];
const J3 = [0.354, 0.795, 0.88, 0.92, 0.95, 1.04, 1.03, 1.008, 0.993, 0.97, 0.931, 0.86, 0.801, 0.7, 0.62, 0.575, 0.56];
const F3 = [0.594, 0.078, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const W3 = 0.17;
const k3 = -2.07;
const $3 = 0.68;
const Tg = 0.05;
const bg = 0.32;
const Jr = 50;
const I3 = 3.4;
const Eg = 0.3;
const Sg = 1.5;
const _g = 0.22;
const P3 = 0.035;
const tE = 0.12;
const lE = 0.025;
const eE = 0.3;
const nE = 3.2;
const oo = 0.12;
const Fr = 0.03;
const Wr = 1 / 240;
const aE = 2.8;
const uE = 6;
const cE = 0.045;
const iE = 0.1;
const xg = 0.3;
const Ag = 1;
const fE = 0.045;
const Rg = 0.05;
const oE = 0.03;
const pg = 70;
const Mg = 0.05;
const kr = 1 / 60;
const $r = 0.13;
const sE = 16;
const rE = 0.9;
const dE = 0.7;
const mE = 0.12;
const vE = 24;
const de = 6;
const yE = 0.025;
const hE = 0.1;
const gE = 9;
const TE = 0.15;
const bE = 0.004;
const EE = 2 * Math.PI * 2.4;
const SE = 0.14;
const zg = 9;
const _E = 70;
const Og = 0.22;
const xE = 0.14;
const AE = 0.25;
const pE = 0.6;
const ME = 0.3;

const DEFAULTS = {
  link: "",
  label: "Our Clients",
  textColor: "#03152B",
  buttonWidth: 200,
  buttonHeight: 46,
  radius: 120,
  fade: 3,
};

const FONT_DEFAULTS = {
  fontFamily: '"Inter Tight Variable", "Inter Tight", Inter, system-ui, sans-serif',
  fontWeight: 600,
};

const COLORS_DEFAULTS = {
  mode: "mono",
  dye: "#9EDFFF",
  dyes: ["#9EDFFF"],
  base: "#EAF5FF",
};

const PLACEMENT_DEFAULTS = { x: 0, y: 0, angle: 0, tilt: 0 };
const RESPONSE_DEFAULTS = { reach: 0, pour: 3.5, stir: 5, swirl: 5, ripple: 5, wobble: 5, dent: 5, letters: 5, press: 5 };
const ADVANCED_DEFAULTS = { depth: 64, gloss: 100, refraction: 100, gradientSpan: 1.6, detail: 100, waveSpeed: 2.2 };
const REFLECTION_DEFAULTS = { intensity: 100, distance: 18, blur: 15 };
const FALLBACK_STACK = '"Inter Tight Variable", "Inter Tight", "Inter", "Helvetica Neue", Helvetica, Arial, sans-serif';

const SIZE_PRESETS = {
  nav: { height: 38, minWidth: 170, fontSize: 12 },
  sm: { height: 36, minWidth: 132, fontSize: 11.5 },
  md: { height: 44, minWidth: 176, fontSize: 12.5 },
  lg: { height: 52, minWidth: 210, fontSize: 13.5 },
};

// Lightweight global pool to cap simultaneous WebGL2 contexts (prevents browser WebGL context loss)
const MAX_ACTIVE_GL = 5;
const activeGlPool = [];
function registerGlInstance(entry) {
  const idx = activeGlPool.indexOf(entry);
  if (idx !== -1) activeGlPool.splice(idx, 1);
  activeGlPool.push(entry);
  while (activeGlPool.length > MAX_ACTIVE_GL) {
    const oldest = activeGlPool.find((item) => !item.pinned && !item.hovered);
    if (!oldest) break;
    const pos = activeGlPool.indexOf(oldest);
    if (pos !== -1) activeGlPool.splice(pos, 1);
    oldest.release();
  }
}
function unregisterGlInstance(entry) {
  const idx = activeGlPool.indexOf(entry);
  if (idx !== -1) activeGlPool.splice(idx, 1);
}

function clamp(t, l, e) {
  return t < l ? l : t > e ? e : t;
}

function numOr(t, l) {
  const e = typeof t === "number" ? t : parseFloat(String(t));
  return Number.isFinite(e) ? e : l;
}

function rngSeed(t) {
  let l = t >>> 0;
  return () => {
    l = (l + 1831565813) >>> 0;
    let e = l;
    e = Math.imul(e ^ (e >>> 15), e | 1);
    e ^= e + Math.imul(e ^ (e >>> 7), e | 61);
    return ((e ^ (e >>> 14)) >>> 0) / 4294967296;
  };
}

function toLinear(t) {
  return t <= 0.04045 ? t / 12.92 : Math.pow((t + 0.055) / 1.055, 2.4);
}

function toSrgbScalar(t) {
  const c = Math.max(0, t);
  return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

function parseColor(el, color) {
  const prev = el.style.color;
  el.style.color = "";
  el.style.color = color;
  const computed = getComputedStyle(el).color;
  el.style.color = prev;
  const m = computed.match(/[\d.]+/g);
  return !m || m.length < 3 ? [0, 0, 0] : [+m[0] / 255, +m[1] / 255, +m[2] / 255];
}

function buildFontStack(font) {
  const raw = String({ ...FONT_DEFAULTS, ...font }.fontFamily || "").trim();
  if (!raw) return FALLBACK_STACK;
  return /[,"']/.test(raw) ? raw : `"${raw}", ${FALLBACK_STACK}`;
}

function buildFontCss(font, px) {
  const merged = { ...FONT_DEFAULTS, ...font };
  const weight = numOr(merged.fontWeight, 600);
  const style = merged.fontStyle === "italic" ? "italic" : "normal";
  return `${style} ${weight} ${px.toFixed(2)}px ${buildFontStack(font)}`;
}

function isExternalLink(t) {
  if (typeof window === "undefined") return /^https?:\/\//i.test(t);
  try {
    return new URL(t, window.location.href).origin !== window.location.origin;
  } catch {
    return false;
  }
}

function sdRoundedBox(x, y, halfW, r) {
  const ax = Math.abs(x) - halfW + r;
  const ay = Math.abs(y) - 0.5 + r;
  return Math.min(Math.max(ax, ay), 0) + Math.hypot(Math.max(ax, 0), Math.max(ay, 0)) - r;
}

let cachedNoise = null;
function getNoiseTexture() {
  if (cachedNoise) return cachedNoise;
  const rand = rngSeed(20261026);
  const data = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < data.length; i++) data[i] = Math.floor(rand() * 256);
  cachedNoise = data;
  return data;
}

function getRampData() {
  const out = new Float32Array(68);
  for (let i = 0; i < 17; i++) {
    out[i * 4] = K3[i];
    out[i * 4 + 1] = J3[i];
    out[i * 4 + 2] = F3[i];
    out[i * 4 + 3] = 1;
  }
  return out;
}

const VERT_SHADER = `#version 300 es
void main() {
    vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAG_SHADER = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec2 uCanvas;
uniform vec2 uOrigin;
uniform float uUpp;
uniform float uUcss;
uniform vec4 uLabelBox;
uniform vec2 uHalf;
uniform float uRad;
uniform vec4 uGrid;
uniform float uDeform;
uniform float uScale;
uniform vec4 uLook;
uniform vec4 uGround;
uniform vec3 uGlowCol;
uniform vec3 uBase;
uniform vec3 uOnText;
uniform vec3 uHand;
uniform float uWaterOn;
uniform vec4 uWaterGrid;
uniform vec2 uWaterLook;
uniform float uDyeOn;
uniform vec4 uDyeGrid;
uniform sampler2D uGridTex;
uniform sampler2D uGridGrad;
uniform sampler2D uRamp;
uniform sampler2D uNoise;
uniform sampler2D uLabel;
uniform sampler2D uWater;
uniform sampler2D uDye;
out vec4 outColor;

float sdRR(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

float sdBody(vec2 p, out vec2 n, out float depth) {
    vec2 q = abs(p) - uHalf + uRad;
    vec2 s = vec2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);
    if (q.x > 0.0 && q.y > 0.0) {
        n = normalize(q) * s;
        depth = uRad - length(q);
        return -depth;
    }
    float sharp = max(q.x, q.y) - uRad;
    float k = 0.3 * clamp(1.0 - 2.0 * uRad, 0.0, 1.0);
    if (k < 1e-4) {
        n = (q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0)) * s;
        depth = -sharp;
        return sharp;
    }
    float h = clamp(0.5 + 0.5 * (q.x - q.y) / k, 0.0, 1.0);
    n = normalize(vec2(h, 1.0 - h)) * s;
    depth = -(mix(q.y, q.x, h) + k * h * (1.0 - h) - uRad);
    return sharp;
}

vec4 cubicW(float v) {
    vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v;
    vec4 s = n * n * n;
    float x = s.x;
    float y = s.y - 4.0 * s.x;
    float z = s.z - 4.0 * s.y + 6.0 * s.x;
    return vec4(x, y, z, 6.0 - x - y - z) * (1.0 / 6.0);
}

vec4 bspline(sampler2D tex, vec2 q, vec4 grid) {
    vec2 size = vec2(textureSize(tex, 0));
    vec2 t = (q - grid.xy) / grid.zw * (size - 1.0);
    vec2 f = fract(t);
    t -= f;
    vec4 xc = cubicW(f.x);
    vec4 yc = cubicW(f.y);
    vec4 c = t.xxyy + vec2(-0.5, 1.5).xyxy + 0.5;
    vec4 s = vec4(xc.xz + xc.yw, yc.xz + yc.yw);
    vec4 o = (c + vec4(xc.yw, yc.yw) / s) / size.xxyy;
    vec4 s0 = texture(tex, o.xz);
    vec4 s1 = texture(tex, o.yz);
    vec4 s2 = texture(tex, o.xw);
    vec4 s3 = texture(tex, o.yw);
    float sx = s.x / (s.x + s.y);
    float sy = s.z / (s.z + s.w);
    return mix(mix(s3, s2, sx), mix(s1, s0, sx), sy);
}

vec2 waterShift(vec2 q) {
    if (uWaterOn < 0.5) return vec2(0.0);
    vec2 size = vec2(textureSize(uWater, 0));
    vec2 uv = ((q - uWaterGrid.xy) / uWaterGrid.zw * (size - 1.0) + 0.5) / size;
    return -${Rg.toFixed(3)} * texture(uWater, uv).yz;
}

float blurCover(float x) {
    return 1.0 / (1.0 + exp(1.5976 * x + 0.07056 * x * x * x));
}

float slope(float e, float W, float aa) {
    float s = clamp(max(e, 0.35 * aa) / W, 0.0, 1.0);
    float u = 1.0 - s;
    return uLook.x * u / sqrt(max(1.0 - u * u, 1e-4));
}

vec3 toSrgb(vec3 c) {
    c = max(c, 0.0);
    return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

vec3 lightWater(vec3 N, vec3 col) {
    vec2 n = N.xy;
    float r = length(n);
    if (r > 1.0) {
        n /= r;
        r = 1.0;
    }
    vec4 rp = texture(uRamp, vec2((n.y + 1.0) * 0.5 * (16.0 / 17.0) + 0.5 / 17.0, 0.5));
    float L = rp.x * (1.0 + 0.1 * n.x);
    float E = rp.y * (1.0 - ${W3.toFixed(2)} * n.x);
    vec3 tw = pow(col, vec3(0.2));
    vec3 tint = tw / max(max(tw.r, tw.g), max(tw.b, 1e-4));
    float da = atan(n.y, n.x + 1e-6) - ${k3.toFixed(3)};
    da = mod(da + 3.14159265, 6.2831853) - 3.14159265;
    float glint = uLook.y * 1.3 * exp(-(da / 0.32) * (da / 0.32)) * exp(-pow((r - ${$3.toFixed(2)}) / 0.07, 2.0));
    return E * pow(col, vec3(L)) + rp.z * tint + glint;
}

void main() {
    vec2 fc = vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y);
    vec2 p = uOrigin + fc * uUpp;
    float aa = uUpp;
    vec3 col = vec3(0.0);
    float alpha = 0.0;

    vec2 q = p / uScale;
    if (uDeform > 0.0) q = (p - bspline(uGridTex, q, uGrid).xy - waterShift(q)) / uScale;
    vec2 toEdge = min(p - uOrigin, uOrigin + uCanvas * uUpp - p);
    float win = smoothstep(0.0, 0.2, min(toEdge.x, toEdge.y));

    float gw = min(uGround.y * win * 0.51 * blurCover(sdRR(q - vec2(0.0, uGround.z), uHalf, uRad) / max(uGround.w, 0.01)), 1.0);
    col = uGlowCol * gw;
    alpha = gw;

    float far = 2.0 * aa + 0.01;
    if (sdRR(q, uHalf, uRad) - uDeform / uScale < far) {
        if (uDeform > 0.0) {
            for (int i = 0; i < 2; i++) q = (p - bspline(uGridTex, q, uGrid).xy - waterShift(q)) / uScale;
        }
        vec2 nS;
        float depth;
        float sdB = sdBody(q, nS, depth);
        if (sdB < far) {
            float cover = clamp(0.5 - sdB / aa, 0.0, 1.0);
            float e = max(depth, 0.0);
            float dz = slope(e, ${Z3.toFixed(2)}, aa);
            float inner = smoothstep(0.0, 0.08, e);
            vec2 g = vec2(0.0);
            if (uDeform > 0.0) g = bspline(uGridGrad, q, uGrid).xy * inner;

            vec2 wSlope = vec2(0.0);
            float caustic = 0.0;
            vec2 qSeen = q;
            if (uWaterOn > 0.5) {
                vec4 w = bspline(uWater, q, uWaterGrid);
                wSlope = w.yz * inner;
                g += ${Ag.toFixed(2)} * wSlope;
                caustic = clamp(-w.w * ${oE.toFixed(3)}, -0.22, 0.4) * inner;
                qSeen = q - uWaterLook.x * wSlope;
            }

            vec3 colLin = uBase;
            if (uDyeOn > 0.5) {
                vec4 dy = bspline(uDye, qSeen, uDyeGrid);
                float a = clamp(dy.a, 0.0, 1.0);
                vec3 dl = dy.rgb / max(dy.a, 1e-4);
                colLin = exp(mix(log(max(uBase, vec3(1e-3))), log(max(dl, vec3(1e-3))), a));
            }

            vec3 N = normalize(vec3(dz * nS - g, 1.0));
            vec3 c = toSrgb(lightWater(N, colLin));
            if (uHand.z > 0.0) {
                vec2 dh = q - uHand.xy;
                c += uGlowCol * (0.16 * uHand.z * exp(-dot(dh, dh) / 0.1));
            }
            float rim = exp(-e / (0.9 * uUcss)) * (0.62 - 0.38 * nS.x) * 0.45;
            c = mix(c, toSrgb(colLin + (1.0 - colLin) * 0.35), clamp(rim, 0.0, 1.0));

            vec2 luv = ((qSeen - uOrigin) / uUpp - uLabelBox.xy) / uLabelBox.zw;
            float lab = texture(uLabel, luv).a * smoothstep(0.0, 0.04, e);
            c = mix(c, uOnText, lab);

            if (uWaterOn > 0.5) {
                c *= 1.0 + caustic;
                vec3 Hs = normalize(vec3(-0.18, -0.24, 1.0));
                vec3 Nw = normalize(vec3(-${Ag.toFixed(2)} * wSlope, 1.0));
                float flat0 = pow(Hs.z, ${pg.toFixed(1)});
                float glint = max(pow(max(dot(Nw, Hs), 0.0), ${pg.toFixed(1)}) - flat0, 0.0) / (1.0 - flat0);
                c += vec3(uWaterLook.y * glint);
            }

            col = c * cover + col * (1.0 - cover);
            alpha = cover + alpha * (1.0 - cover);
        }
    }

    vec3 dither = (texelFetch(uNoise, ivec2(gl_FragCoord.xy) & 255, 0).rgb - 0.5) / 255.0;
    outColor = vec4(col + dither * min(alpha * 4.0, 1.0), alpha);
}`;

function createSloshGrid(halfW, rad) {
  const spanX = 2 * (halfW + bg);
  const spanY = 2 * (0.5 + bg);
  const nx = clamp(Math.round(spanX / Tg) + 1, 8, 200);
  const ny = clamp(Math.round(spanY / Tg) + 1, 8, 64);
  const count = nx * ny;
  const mask = new Float32Array(count);
  for (let y = 0; y < ny; y++) {
    for (let x = 0; x < nx; x++) {
      const v = clamp(1 - sdRoundedBox(-spanX / 2 + (spanX * x) / (nx - 1), -spanY / 2 + (spanY * y) / (ny - 1), halfW, rad) / 0.22, 0, 1);
      mask[y * nx + x] = v * v * (3 - 2 * v);
    }
  }
  return {
    nx,
    ny,
    ox: -spanX / 2,
    oy: -spanY / 2,
    spanX,
    spanY,
    d: new Float32Array(count * 3),
    v: new Float32Array(count * 3),
    gx: new Float32Array(nx * 2),
    gy: new Float32Array(ny * 2),
    tex: new Float32Array(count * 4),
    grad: new Float32Array(count * 2),
    mask,
    key: "",
  };
}

function clampGridEdges(grid) {
  const { nx, ny, d, v } = grid;
  const copy = (dst, src) => {
    for (let k = 0; k < 3; k++) {
      d[dst * 3 + k] = d[src * 3 + k];
      v[dst * 3 + k] = v[src * 3 + k];
    }
  };
  for (let x = 0; x < nx; x++) {
    copy(x, nx + x);
    copy((ny - 1) * nx + x, (ny - 2) * nx + x);
  }
  for (let y = 0; y < ny; y++) {
    copy(y * nx, y * nx + 1);
    copy(y * nx + nx - 1, y * nx + nx - 2);
  }
}

function createWaterGrid(halfW, rad) {
  const pad = 2 * Fr;
  const spanX = 2 * (halfW + pad);
  const spanY = 2 * (0.5 + pad);
  const nx = clamp(Math.round(spanX / Fr) + 1, 8, 400);
  const ny = clamp(Math.round(spanY / Fr) + 1, 8, 120);
  const count = nx * ny;
  const wet = new Uint8Array(count);
  for (let y = 0; y < ny; y++) {
    for (let x = 0; x < nx; x++) {
      const sd = sdRoundedBox(-spanX / 2 + (spanX * x) / (nx - 1), -spanY / 2 + (spanY * y) / (ny - 1), halfW, rad);
      wet[y * nx + x] = sd < 0 && x > 0 && y > 0 && x < nx - 1 && y < ny - 1 ? 1 : 0;
    }
  }
  return {
    nx,
    ny,
    ox: -spanX / 2,
    oy: -spanY / 2,
    spanX,
    spanY,
    pitch: spanX / (nx - 1),
    h: new Float32Array(count),
    v: new Float32Array(count),
    wet,
    tex: new Float32Array(count * 4),
    key: "",
  };
}

function disturbWater(grid, cx, cy, radius, strength) {
  const inv2 = 1 / (2 * radius * radius);
  const span = 3 * radius;
  const x0 = Math.max(1, Math.floor((cx - span - grid.ox) / grid.pitch));
  const x1 = Math.min(grid.nx - 2, Math.ceil((cx + span - grid.ox) / grid.pitch));
  const y0 = Math.max(1, Math.floor((cy - span - grid.oy) / grid.pitch));
  const y1 = Math.min(grid.ny - 2, Math.ceil((cy + span - grid.oy) / grid.pitch));
  for (let y = y0; y <= y1; y++) {
    const dy = grid.oy + y * grid.pitch - cy;
    for (let x = x0; x <= x1; x++) {
      const idx = y * grid.nx + x;
      if (!grid.wet[idx]) continue;
      const dx = grid.ox + x * grid.pitch - cx;
      grid.v[idx] -= strength * Math.exp(-(dx * dx + dy * dy) * inv2);
    }
  }
}

function createDyeGrid(halfW, rad, dpitch) {
  const make = (pitch) => {
    const nx = clamp(Math.ceil((2 * halfW) / pitch) + 3, 8, 400);
    const ny = clamp(Math.ceil(1 / pitch) + 3, 6, 160);
    const ox = -((nx - 1) * pitch) / 2;
    const oy = -((ny - 1) * pitch) / 2;
    const wet = new Uint8Array(nx * ny);
    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        wet[y * nx + x] = sdRoundedBox(ox + x * pitch, oy + y * pitch, halfW, rad) < -pitch * 0.25 && x > 0 && y > 0 && x < nx - 1 && y < ny - 1 ? 1 : 0;
      }
    }
    return { nx, ny, ox, oy, wet };
  };
  const v = make(Mg);
  const d = make(dpitch);
  const vc = v.nx * v.ny;
  const dc = d.nx * d.ny;
  return {
    nx: v.nx,
    ny: v.ny,
    ox: v.ox,
    oy: v.oy,
    pitch: Mg,
    u: new Float32Array(vc),
    v: new Float32Array(vc),
    u2: new Float32Array(vc),
    v2: new Float32Array(vc),
    p: new Float32Array(vc),
    div: new Float32Array(vc),
    curl: new Float32Array(vc),
    wet: v.wet,
    dnx: d.nx,
    dny: d.ny,
    dox: d.ox,
    doy: d.oy,
    dpitch: dpitch,
    dye: new Float32Array(dc * 4),
    dye2: new Float32Array(dc * 4),
    dwet: d.wet,
    key: "",
  };
}

function sampleField(arr, stride, ch, nx, ny, ox, oy, pitch, x, y) {
  const fx = clamp((x - ox) / pitch, 0, nx - 1.001);
  const fy = clamp((y - oy) / pitch, 0, ny - 1.001);
  const ix = fx | 0;
  const iy = fy | 0;
  const tx = fx - ix;
  const ty = fy - iy;
  const idx = (iy * nx + ix) * stride + ch;
  const row = nx * stride;
  return (1 - ty) * ((1 - tx) * arr[idx] + tx * arr[idx + stride]) + ty * ((1 - tx) * arr[idx + row] + tx * arr[idx + row + stride]);
}

function estimateWidth(text, fontSize) {
  const len = Math.max(4, String(text || "").length);
  return Math.round(len * (fontSize * 0.62) + 52);
}

export const LiquidDyeButton = forwardRef(function LiquidDyeButton(
  {
    link,
    href,
    className = "",
    label,
    children,
    font,
    textColor = DEFAULTS.textColor,
    size = "md",
    buttonWidth,
    buttonHeight,
    radius = DEFAULTS.radius,
    colors,
    placement,
    response,
    reflection,
    fade = DEFAULTS.fade,
    advanced,
    arrow = "↗",
    eagerWebGL = false,
    onClick,
    onMouseEnter,
    onFocus,
    type = "button",
    disabled = false,
    loading = false, // shows a spinner in a pressed-look button and blocks more clicks until it is false again
    style,
    "aria-label": ariaLabel,
    ...rest
  },
  forwardedRef
) {
  const preset = SIZE_PRESETS[size] || SIZE_PRESETS.md;
  const ui = useUiScale(); // big screens: the button grows with the rest of the design
  const textContent = typeof label === "string" ? label : typeof children === "string" ? children : "";
  const cleanText = String(textContent || "").trim() || DEFAULTS.label;
  const displayLabel = arrow ? `${cleanText}  ${typeof arrow === "string" ? arrow : "↗"}` : cleanText;
  const lines = [displayLabel];

  const baseFont = { fontSize: preset.fontSize, ...font };
  const mergedFont = ui === 1 ? baseFont : { ...baseFont, fontSize: numOr(baseFont.fontSize, preset.fontSize) * ui };
  const resolvedHeight = Math.round(Math.max(30, buttonHeight ?? preset.height) * ui);
  const resolvedWidth = Math.round(ui * Math.max(
    108,
    buttonWidth ?? Math.max(preset.minWidth, estimateWidth(displayLabel, numOr(baseFont.fontSize, preset.fontSize)))
  ));

  const m = { ...COLORS_DEFAULTS, ...colors };
  const s = { ...PLACEMENT_DEFAULTS, ...placement };
  const g = { ...RESPONSE_DEFAULTS, ...response };
  const E = { ...ADVANCED_DEFAULTS, ...advanced };
  const D = { ...REFLECTION_DEFAULTS, ...reflection };
  const L = (m.dyes || []).map((v) => String(v ?? "")).filter((v) => v.trim());

  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const targetRef = useRef(null);
  const wakeRef = useRef(() => {});
  const pulseClickRef = useRef(() => {});
  const setFocusRef = useRef(() => {});
  const [measured, setMeasured] = useState(null);

  const assignTargetRef = (el) => {
    targetRef.current = el;
    if (!forwardedRef) return;
    if (typeof forwardedRef === "function") forwardedRef(el);
    else forwardedRef.current = el;
  };

  const mn = measured ?? { w: resolvedWidth, h: resolvedHeight };
  const Wc = Math.min(mn.w / resolvedWidth, mn.h / resolvedHeight);
  const n1 = clamp(radius, 0, Math.min(resolvedWidth, resolvedHeight) / 2);
  const ve = resolvedHeight * Wc;
  const kc = resolvedWidth / resolvedHeight / 2;
  const mo = -kc - fo;
  const $c = -0.5 - vg;
  const qg = (2 * kc + 2 * fo) * ve;
  const Bg = (0.5 + yg - $c) * ve;

  const vo = {
    bwRef: resolvedWidth,
    bhRef: resolvedHeight,
    rRef: n1,
    lines,
    font: mergedFont,
    cl: m,
    dyes: L,
    textColor,
    pl: s,
    rs: g,
    adv: E,
    rf: D,
    fade,
  };
  const stateBagRef = useRef({ cfg: vo, key: "", w: mn.w, h: mn.h });
  const cfgKey = JSON.stringify(vo);
  stateBagRef.current.cfg = vo;
  stateBagRef.current.w = mn.w;
  stateBagRef.current.h = mn.h;

  useEffect(() => {
    if (stateBagRef.current.key !== cfgKey) {
      stateBagRef.current.key = cfgKey;
      wakeRef.current();
    }
  });

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;

    let disposed = false;
    let glInitialized = false;
    let gl = null;
    let poolEntry = null;

    const T = {
      hov: 0,
      hovTarget: 0,
      cx: 0,
      cy: 0,
      pvx: 0,
      pvy: 0,
      pres: 0,
      press: 0,
      pressV: 0,
      pressTarget: 0,
      acc: 0,
      fluidAcc: 0,
      hue: 0,
      shown: 1,
      shownDirty: true,
      colorKey: "",
      base: [0, 0, 0],
      stops: [],
      onText: [1, 1, 1],
      quality: 1,
      raiseLocked: false,
      lastRaiseAt: -1,
      lost: false,
      labelKey: "",
      labelDirty: true,
      dyeAmount: 0,
      dyeMean: [0, 0, 0],
    };
    const V = { has: false, had: false, x: 0, y: 0, dirty: false, down: false, focus: false, bx: 0, by: 0 };

    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r && r.width > 0 && r.height > 0) {
        setMeasured((prev) =>
          prev && Math.abs(prev.w - r.width) < 0.5 && Math.abs(prev.h - r.height) < 0.5 ? prev : { w: r.width, h: r.height }
        );
        T.shownDirty = true;
        wakeRef.current();
      }
    });
    ro.observe(wrap);

    let Na = null;
    let Wn = null;
    let kn = null;
    let s1 = false;
    let Ve = [];
    const mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    let Yl = !!mq?.matches;
    const onMqChange = () => {
      Yl = !!mq?.matches;
      wake();
    };
    mq?.addEventListener?.("change", onMqChange);

    const glOpts = {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    };

    let te = null;
    let $n = null;
    let vn = null;
    let go = null;
    let Gu = null;
    let To = null;
    let bo = null;
    let li = null;
    let Eo = null;
    let So = null;
    let In = null;
    const Da = [];
    let ei = 0;
    let qu = 0;
    let _o = "";
    let xo = "";
    let Ao = "";
    const Ze = {};
    const ni = {};
    let po = false;
    let Mo = null;
    let ui = false;
    const Ae = document.createElement("canvas");
    let zo = 0;
    let Oo = 0;
    let ai = new Float32Array(0);

    const releaseGl = () => {
      if (!glInitialized) return;
      glInitialized = false;
      cancelAnimationFrame(Ra);
      Ua = false;
      wrap.removeAttribute("data-fluid-ready");
      if (gl && !gl.isContextLost()) {
        for (const tex of [go, Gu, To, bo, li, Eo, So]) {
          if (tex) gl.deleteTexture(tex);
        }
        if (te) gl.deleteProgram(te);
        if ($n) gl.deleteShader($n);
        if (vn) gl.deleteShader(vn);
      }
      te = $n = vn = go = Gu = To = bo = li = Eo = So = In = Mo = null;
      po = false;
      ui = false;
      gl = null;
    };

    poolEntry = {
      pinned: eagerWebGL,
      hovered: false,
      release: releaseGl,
    };

    const initResources = () => {
      const d = gl;
      if (!d) return;
      po = false;
      ui = false;
      Mo = d.getExtension("KHR_parallel_shader_compile");
      $n = d.createShader(d.VERTEX_SHADER);
      vn = d.createShader(d.FRAGMENT_SHADER);
      te = d.createProgram();
      if (!$n || !vn || !te) return;
      d.shaderSource($n, VERT_SHADER);
      d.shaderSource(vn, FRAG_SHADER);
      d.compileShader($n);
      d.compileShader(vn);
      d.attachShader(te, $n);
      d.attachShader(te, vn);
      d.linkProgram(te);
      _o = "";
      xo = "";
      Ao = "";
      for (const k in ni) delete ni[k];
      const makeTex = (minF, wrapMode) => {
        const tex = d.createTexture();
        d.bindTexture(d.TEXTURE_2D, tex);
        d.texParameteri(d.TEXTURE_2D, d.TEXTURE_MIN_FILTER, minF);
        d.texParameteri(d.TEXTURE_2D, d.TEXTURE_MAG_FILTER, d.LINEAR);
        d.texParameteri(d.TEXTURE_2D, d.TEXTURE_WRAP_S, wrapMode);
        d.texParameteri(d.TEXTURE_2D, d.TEXTURE_WRAP_T, wrapMode);
        return tex;
      };
      go = makeTex(d.LINEAR, d.CLAMP_TO_EDGE);
      Gu = makeTex(d.LINEAR, d.CLAMP_TO_EDGE);
      To = makeTex(d.LINEAR, d.CLAMP_TO_EDGE);
      d.texImage2D(d.TEXTURE_2D, 0, d.RGBA16F, 17, 1, 0, d.RGBA, d.FLOAT, getRampData());
      bo = makeTex(d.NEAREST, d.REPEAT);
      d.pixelStorei(d.UNPACK_ALIGNMENT, 1);
      d.texImage2D(d.TEXTURE_2D, 0, d.RGBA8, 256, 256, 0, d.RGBA, d.UNSIGNED_BYTE, getNoiseTexture());
      li = makeTex(d.LINEAR, d.CLAMP_TO_EDGE);
      d.texImage2D(d.TEXTURE_2D, 0, d.RGBA8, 1, 1, 0, d.RGBA, d.UNSIGNED_BYTE, new Uint8Array(4));
      Eo = makeTex(d.LINEAR, d.CLAMP_TO_EDGE);
      So = makeTex(d.LINEAR, d.CLAMP_TO_EDGE);
      In = d.getExtension("EXT_disjoint_timer_query_webgl2");
      Da.length = 0;
      qu = 0;
      T.colorKey = "";
      T.labelKey = "";
      zo = 0;
      Oo = 0;
    };

    const ensureGl = () => {
      if (disposed || T.lost) return false;
      if (glInitialized && gl && !gl.isContextLost()) return true;
      gl = canvas.getContext("webgl2", glOpts);
      if (!gl) return false;
      glInitialized = true;
      registerGlInstance(poolEntry);
      initResources();
      return true;
    };

    const ensureProgram = () => {
      const d = gl;
      if (!d) return false;
      if (po) return true;
      if (!te || !$n || !vn) {
        ui = true;
        return false;
      }
      if (Mo && !d.getProgramParameter(te, Mo.COMPLETION_STATUS_KHR)) return false;
      if (!d.getProgramParameter(te, d.LINK_STATUS)) {
        ui = true;
        return false;
      }
      d.useProgram(te);
      const names = [
        "uCanvas", "uOrigin", "uUpp", "uUcss", "uLabelBox", "uHalf", "uRad", "uGrid",
        "uDeform", "uScale", "uLook", "uGround", "uGlowCol", "uBase", "uOnText", "uHand",
        "uWaterOn", "uWaterGrid", "uWaterLook", "uDyeOn", "uDyeGrid",
        "uGridTex", "uGridGrad", "uRamp", "uNoise", "uLabel", "uWater", "uDye",
      ];
      for (const name of names) Ze[name] = d.getUniformLocation(te, name);
      d.uniform1i(Ze.uGridTex, 0);
      d.uniform1i(Ze.uGridGrad, 1);
      d.uniform1i(Ze.uRamp, 2);
      d.uniform1i(Ze.uNoise, 3);
      d.uniform1i(Ze.uLabel, 4);
      d.uniform1i(Ze.uWater, 5);
      d.uniform1i(Ze.uDye, 6);
      d.disable(d.BLEND);
      po = true;
      return true;
    };

    const setU = (name, a, b, c, dVal) => {
      const d = gl;
      let cache = ni[name];
      if (!cache) cache = ni[name] = new Float64Array([NaN, NaN, NaN, NaN]);
      const argc = dVal !== undefined ? 4 : c !== undefined ? 3 : b !== undefined ? 2 : 1;
      if (cache[0] === a && (argc < 2 || cache[1] === b) && (argc < 3 || cache[2] === c) && (argc < 4 || cache[3] === dVal)) return;
      cache[0] = a;
      if (b !== undefined) cache[1] = b;
      if (c !== undefined) cache[2] = c;
      if (dVal !== undefined) cache[3] = dVal;
      const loc = Ze[name];
      if (argc === 1) d.uniform1f(loc, a);
      else if (argc === 2) d.uniform2f(loc, a, b);
      else if (argc === 3) d.uniform3f(loc, a, b, c);
      else d.uniform4f(loc, a, b, c, dVal);
    };

    let fontBump = 0;
    let lastFontKey = "";
    const onFontDone = () => {
      fontBump++;
      T.labelDirty = true;
      wake();
    };
    document.fonts?.addEventListener?.("loadingdone", onFontDone);

    let y1 = "";
    let Do = 0;
    let h1 = 1;
    let g1 = 0;
    let T1 = 0;

    const layoutLabel = (w, h, scale) => {
      const cfg = stateBagRef.current.cfg;
      const cw = Math.max(1, Math.min(2048, Math.round(w * scale)));
      const ch = Math.max(1, Math.min(1024, Math.round(h * scale)));
      const key = JSON.stringify([cfg.lines, cfg.font, cw, ch, fontBump]);
      if (key === T.labelKey) return;
      const fk = JSON.stringify(cfg.font ?? null);
      if (fk !== lastFontKey) {
        lastFontKey = fk;
        document.fonts?.load(buildFontCss(cfg.font, 40), "S").then(onFontDone, onFontDone);
      }
      T.labelKey = key;
      T.labelDirty = true;
      Ae.width = cw;
      Ae.height = ch;
      const ctx = Ae.getContext("2d");
      const prevLetters = Ve;
      Ve = [];
      if (!ctx || !cfg.lines.length) return;

      const fSizeRaw = numOr(cfg.font?.fontSize, 0);
      let px = (fSizeRaw > 0 ? fSizeRaw : cfg.bhRef * hg) * (h / cfg.bhRef) * scale;
      px = Math.min(px, (ch * 0.95) / (cfg.lines.length * Kr));
      ctx.font = buildFontCss(cfg.font, px);

      const lsRaw = cfg.font?.letterSpacing;
      const ls = typeof lsRaw === "string" && lsRaw.endsWith("em") ? parseFloat(lsRaw) : typeof lsRaw === "number" ? lsRaw / 16 : 0;
      const applyLs = () => {
        if ("letterSpacing" in ctx) ctx.letterSpacing = `${(numOr(ls, 0) * px).toFixed(2)}px`;
      };
      applyLs();

      let maxW = 0;
      for (const line of cfg.lines) maxW = Math.max(maxW, ctx.measureText(line).width);
      if (maxW > cw * gg) {
        px *= (cw * gg) / maxW;
        ctx.font = buildFontCss(cfg.font, px);
        applyLs();
      }

      const cap = ctx.measureText("H").actualBoundingBoxAscent || px * 0.72;
      const firstM = ctx.measureText(cfg.lines[0]);
      const lastM = ctx.measureText(cfg.lines[cfg.lines.length - 1]);
      const asc = firstM.actualBoundingBoxAscent || cap;
      const desc = lastM.actualBoundingBoxDescent || 0;
      let baseY = ch / 2 - (asc + (cfg.lines.length - 1) * px * Kr + desc) / 2 + asc;

      for (const line of cfg.lines) {
        const m = ctx.measureText(line);
        const lb = Number.isFinite(m.actualBoundingBoxLeft) ? m.actualBoundingBoxLeft : 0;
        const rb = Number.isFinite(m.actualBoundingBoxRight) ? m.actualBoundingBoxRight : m.width;
        const startX = cw / 2 - (rb - lb) / 2;
        let run = "";
        for (const chStr of Array.from(line)) {
          const x0 = startX + ctx.measureText(run).width;
          run += chStr;
          const wCh = startX + ctx.measureText(run).width - x0;
          if (chStr.trim()) {
            const old = prevLetters[Ve.length];
            Ve.push({
              ch: chStr,
              x: x0 / scale,
              w: wCh / scale,
              base: baseY / scale,
              cx: ((x0 + wCh / 2) / cw - 0.5) * 2 * (w / h / 2),
              cy: (baseY - cap / 2) / ch - 0.5,
              ox: old?.ox ?? 0,
              oy: old?.oy ?? 0,
              rot: old?.rot ?? 0,
              vx: old?.vx ?? 0,
              vy: old?.vy ?? 0,
              vr: old?.vr ?? 0,
            });
          }
        }
        baseY += px * Kr;
      }
      y1 = ctx.font;
      Do = cap / scale;
      h1 = scale;
    };

    const uploadLabel = (h) => {
      const d = gl;
      const ctx = Ae.getContext("2d");
      if (!ctx || !d) return;
      const cw = Ae.width;
      const ch = Ae.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      ctx.font = y1;
      ctx.fillStyle = "#fff";
      ctx.textBaseline = "alphabetic";
      const sScale = h1;
      const hScale = h * sScale;
      for (const letter of Ve) {
        const lx = (letter.x + letter.w / 2) * sScale + letter.ox * hScale;
        const ly = (letter.base - Do / 2) * sScale + letter.oy * hScale;
        ctx.setTransform(Math.cos(letter.rot), Math.sin(letter.rot), -Math.sin(letter.rot), Math.cos(letter.rot), lx, ly);
        ctx.fillText(letter.ch, -(letter.w * sScale) / 2, (Do * sScale) / 2);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      d.activeTexture(d.TEXTURE4);
      d.bindTexture(d.TEXTURE_2D, li);
      d.pixelStorei(d.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      if (zo !== cw || Oo !== ch) {
        zo = cw;
        Oo = ch;
        d.texImage2D(d.TEXTURE_2D, 0, d.RGBA8, d.RGBA, d.UNSIGNED_BYTE, Ae);
      } else {
        d.texSubImage2D(d.TEXTURE_2D, 0, 0, 0, d.RGBA, d.UNSIGNED_BYTE, Ae);
      }
      T.labelDirty = false;
    };

    let Ra = 0;
    let Ua = false;
    let Co = true;
    let Ho = !document.hidden;
    let ii = 0;
    let A1 = 0;
    let fi = 0;
    let p1 = false;
    const Go = new Float32Array(15);
    let Yu = 0;
    const qo = new Float32Array(9);
    let oi = 0;
    let si = 0;
    let ri = 0;
    let di = 0;
    let mi = 16.7;
    const kg = new Float32Array(16);

    function wake() {
      if (disposed || Ua || !Co || !Ho || T.lost) return;
      if (window.matchMedia?.("(max-width: 767px)").matches) return; // phones: no water, no WebGL work
      if (!glInitialized && !V.has && !V.focus && !eagerWebGL) return;
      if (!ensureGl()) return;
      registerGlInstance(poolEntry);
      Ua = true;
      ii = 0;
      Ra = requestAnimationFrame(tick);
    }
    wakeRef.current = wake;

    const onMove = (e) => {
      if (V.has && e.clientX === V.x && e.clientY === V.y) return;
      V.x = e.clientX;
      V.y = e.clientY;
      V.has = true;
      V.dirty = true;
      poolEntry.hovered = true;
      wake();
    };
    const onLeave = () => {
      V.has = false;
      V.down = false;
      poolEntry.hovered = false;
      wake();
    };
    const onDown = (e) => {
      onMove(e);
      V.down = true;
      wake();
    };
    const onUp = (e) => {
      V.down = false;
      if (e.pointerType === "touch") {
        V.has = false;
        poolEntry.hovered = false;
      }
      wake();
    };
    const onScroll = () => {
      if (V.has) {
        V.dirty = true;
        wake();
      }
    };

    wrap.addEventListener("pointerenter", onMove);
    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerdown", onDown);
    wrap.addEventListener("pointerup", onUp);
    wrap.addEventListener("pointercancel", onLeave);
    wrap.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });

    const onWrapClick = (e) => {
      const btn = targetRef.current;
      if (!btn || T.hovTarget === 0 || btn.contains(e.target)) return;
      btn.click();
    };
    wrap.addEventListener("click", onWrapClick);
    setFocusRef.current = (focused) => {
      V.focus = focused;
      poolEntry.hovered = focused;
      wake();
    };

    let x1 = 0;
    let Ro = 0;
    let Lu = 0;
    let Uo = 0;
    pulseClickRef.current = () => {
      x1 = performance.now() + 140;
      Uo = 1;
      wake();
    };

    const io = new IntersectionObserver((entries) => {
      Co = entries[0]?.isIntersecting ?? true;
      if (Co && (eagerWebGL || V.has || V.focus)) wake();
    });
    io.observe(wrap);

    const onVis = () => {
      Ho = !document.hidden;
      if (Ho && (eagerWebGL || V.has || V.focus)) wake();
    };
    document.addEventListener("visibilitychange", onVis);

    const onCtxLost = (e) => {
      e.preventDefault();
      T.lost = true;
      wrap.removeAttribute("data-fluid-ready");
      Ua = false;
      cancelAnimationFrame(Ra);
    };
    const onCtxRestored = () => {
      T.lost = false;
      ui = false;
      gl = canvas.getContext("webgl2", glOpts);
      if (gl) {
        glInitialized = true;
        initResources();
        wake();
      }
    };
    canvas.addEventListener("webglcontextlost", onCtxLost);
    canvas.addEventListener("webglcontextrestored", onCtxRestored);

    const median = (arr, n) => {
      const len = Math.min(n, arr.length);
      for (let i = 0; i < len; i++) kg[i] = arr[i];
      for (let i = 1; i < len; i++) {
        const val = kg[i];
        let j = i - 1;
        while (j >= 0 && kg[j] > val) {
          kg[j + 1] = kg[j];
          j--;
        }
        kg[j + 1] = val;
      }
      return kg[len >> 1];
    };

    const wobbleScale = () => (Yl ? 2.5 : Math.exp(-0.16 * (clamp(stateBagRef.current.cfg.rs.wobble, 0, 10) - 5)));

    const stepSlosh = (grid) => {
      const cfg = stateBagRef.current.cfg;
      const stir = Yl ? 0 : clamp(cfg.rs.stir, 0, 10) / 5;
      const dent = clamp(cfg.rs.dent, 0, 10) / 5;
      const press = clamp(cfg.rs.press, 0, 10) / 5;
      const ws = Math.max(0.3, cfg.adv.waveSpeed);
      const dx = grid.spanX / (grid.nx - 1);
      const dy = grid.spanY / (grid.ny - 1);
      const kx = (ws * ws) / (dx * dx);
      const ky = (ws * ws) / (dy * dy);
      const damp = I3 * wobbleScale();
      const invS = 1 / (2 * Eg * Eg);
      const invD = 1 / (2 * _g * _g);
      const { nx, ny, d, v, gx, gy } = grid;
      const pres = T.pres;
      const fx = Sg * stir * pres * clamp(T.pvx, -8, 8);
      const fy = Sg * stir * pres * clamp(T.pvy, -8, 8);
      const fz = P3 * dent * T.hov + tE * press * T.press;
      const active = pres > 1e-4 || fz > 1e-5;
      if (active) {
        for (let x = 0; x < nx; x++) {
          const ddx = grid.ox + (grid.spanX * x) / (nx - 1) - T.cx;
          gx[x * 2] = Math.exp(-ddx * ddx * invS);
          gx[x * 2 + 1] = Math.exp(-ddx * ddx * invD);
        }
        for (let y = 0; y < ny; y++) {
          const ddy = grid.oy + (grid.spanY * y) / (ny - 1) - T.cy;
          gy[y * 2] = Math.exp(-ddy * ddy * invS);
          gy[y * 2 + 1] = Math.exp(-ddy * ddy * invD);
        }
      }
      for (let y = 1; y < ny - 1; y++) {
        for (let x = 1; x < nx - 1; x++) {
          const idx = y * nx + x;
          const k = idx * 3;
          let ax = 0;
          let ay = 0;
          let az = 0;
          if (active) {
            const w = grid.mask[idx];
            const weight = gx[x * 2] * gy[y * 2] * w;
            ax = weight * fx;
            ay = weight * fy;
            az = -fz * gx[x * 2 + 1] * gy[y * 2 + 1] * w;
          }
          const l = k - 3;
          const r = k + 3;
          const u = k - nx * 3;
          const dn = k + nx * 3;
          let val = d[k];
          v[k] += (kx * (d[l] + d[r] - 2 * val) + ky * (d[u] + d[dn] - 2 * val) - Jr * val - damp * v[k] + ax) * Lt;
          val = d[k + 1];
          v[k + 1] += (kx * (d[l + 1] + d[r + 1] - 2 * val) + ky * (d[u + 1] + d[dn + 1] - 2 * val) - Jr * val - damp * v[k + 1] + ay) * Lt;
          val = d[k + 2];
          v[k + 2] += (eE * (kx * (d[l + 2] + d[r + 2] - 2 * val) + ky * (d[u + 2] + d[dn + 2] - 2 * val)) + Jr * 1.6 * (az - val) - damp * nE * v[k + 2]) * Lt;
        }
      }
      for (let i = 0; i < nx * ny * 3; i++) {
        let nv = d[i] + v[i] * Lt;
        if (nv > oo) {
          nv = oo;
          if (v[i] > 0) v[i] = 0;
        } else if (nv < -oo) {
          nv = -oo;
          if (v[i] < 0) v[i] = 0;
        }
        d[i] = nv;
      }
      clampGridEdges(grid);
    };

    const stepWater = (grid) => {
      const cfg = stateBagRef.current.cfg;
      const ws = Math.min(4.5, Math.max(0.3, cfg.adv.waveSpeed));
      const c2 = (ws * ws) / (grid.pitch * grid.pitch);
      const damp = aE * wobbleScale();
      const { nx, ny, h, v, wet } = grid;
      const rip = Yl ? 0 : clamp(cfg.rs.ripple, 0, 10) / 5;
      const spd = Math.min(Math.hypot(T.pvx, T.pvy), 8);
      if (rip > 0 && T.pres > 0.001 && spd > 0.05) {
        disturbWater(grid, T.cx, T.cy, cE, iE * rip * T.pres * spd * Wr * 60);
      }
      for (let y = 1; y < ny - 1; y++) {
        for (let x = 1; x < nx - 1; x++) {
          const i = y * nx + x;
          if (!wet[i]) continue;
          const hc = h[i];
          const lap = (wet[i - 1] ? h[i - 1] : hc) + (wet[i + 1] ? h[i + 1] : hc) + (wet[i - nx] ? h[i - nx] : hc) + (wet[i + nx] ? h[i + nx] : hc) - 4 * hc;
          v[i] += (c2 * lap - damp * v[i] - uE * hc) * Wr;
        }
      }
      for (let i = 0; i < nx * ny; i++) {
        if (wet[i]) h[i] += v[i] * Wr;
      }
    };

    const stepDye = (grid, dt) => {
      const cfg = stateBagRef.current.cfg;
      const { nx, ny, pitch, u, v, wet } = grid;
      const count = nx * ny;
      const stir = Yl ? 0 : clamp(cfg.rs.stir, 0, 10) / 5;
      const swirl = Yl ? 0 : clamp(cfg.rs.swirl, 0, 10) / 5;
      const pour = Yl ? 0 : clamp(cfg.rs.pour, 0, 10) / 5;
      const vx = clamp(T.pvx, -de, de);
      const vy = clamp(T.pvy, -de, de);
      const spd = Math.hypot(vx, vy);

      if (stir > 0 && T.pres > 0.001) {
        const inv = 1 / (2 * $r * $r);
        const str = sE * stir * T.pres;
        const span = 3 * $r;
        const x0 = Math.max(1, Math.floor((T.cx - span - grid.ox) / pitch));
        const x1 = Math.min(nx - 2, Math.ceil((T.cx + span - grid.ox) / pitch));
        const y0 = Math.max(1, Math.floor((T.cy - span - grid.oy) / pitch));
        const y1 = Math.min(ny - 2, Math.ceil((T.cy + span - grid.oy) / pitch));
        for (let y = y0; y <= y1; y++) {
          const dy = grid.oy + y * pitch - T.cy;
          for (let x = x0; x <= x1; x++) {
            const idx = y * nx + x;
            if (!wet[idx]) continue;
            const dx = grid.ox + x * pitch - T.cx;
            const k = 1 - Math.exp(-dt * str * Math.exp(-(dx * dx + dy * dy) * inv));
            u[idx] += (vx - u[idx]) * k;
            v[idx] += (vy - v[idx]) * k;
          }
        }
      }

      if (!Yl) {
        const { u2, v2 } = grid;
        for (let y = 0; y < ny; y++) {
          for (let x = 0; x < nx; x++) {
            const idx = y * nx + x;
            if (!wet[idx]) {
              u2[idx] = 0;
              v2[idx] = 0;
              continue;
            }
            const px = grid.ox + x * pitch - dt * u[idx];
            const py = grid.oy + y * pitch - dt * v[idx];
            u2[idx] = sampleField(u, 1, 0, nx, ny, grid.ox, grid.oy, pitch, px, py);
            v2[idx] = sampleField(v, 1, 0, nx, ny, grid.ox, grid.oy, pitch, px, py);
          }
        }
        u.set(u2);
        v.set(v2);

        if (swirl > 0) {
          const curl = grid.curl;
          for (let y = 1; y < ny - 1; y++) {
            for (let x = 1; x < nx - 1; x++) {
              const i = y * nx + x;
              curl[i] = wet[i] ? (v[i + 1] - v[i - 1] - u[i + nx] + u[i - nx]) / (2 * pitch) : 0;
            }
          }
          const k = rE * swirl * pitch;
          for (let y = 2; y < ny - 2; y++) {
            for (let x = 2; x < nx - 2; x++) {
              const i = y * nx + x;
              if (!wet[i]) continue;
              const mag = Math.abs(u[i]) + Math.abs(v[i]);
              if (mag < 0.05) continue;
              const gx = (Math.abs(curl[i + 1]) - Math.abs(curl[i - 1])) / (2 * pitch);
              const gy = (Math.abs(curl[i + nx]) - Math.abs(curl[i - nx])) / (2 * pitch);
              const len = Math.hypot(gx, gy) + 1e-5;
              const w = Math.min(1, mag / 0.3);
              u[i] += dt * k * w * (gy / len) * curl[i];
              v[i] -= dt * k * w * (gx / len) * curl[i];
            }
          }
        }
      }

      const damp = Math.exp(-dt * dE * wobbleScale());
      const drag = mE * dt;
      for (let i = 0; i < count; i++) {
        const nu = u[i] * damp;
        const nv = v[i] * damp;
        const mag = Math.hypot(nu, nv);
        const s = mag > drag ? (mag - drag) / mag : 0;
        u[i] = nu * s;
        v[i] = nv * s;
      }

      const { p, div } = grid;
      for (let y = 1; y < ny - 1; y++) {
        for (let x = 1; x < nx - 1; x++) {
          const i = y * nx + x;
          div[i] = wet[i] ? ((wet[i + 1] ? u[i + 1] : 0) - (wet[i - 1] ? u[i - 1] : 0) + (wet[i + nx] ? v[i + nx] : 0) - (wet[i - nx] ? v[i - nx] : 0)) / (2 * pitch) : 0;
        }
      }
      const p2 = pitch * pitch;
      for (let iter = 0; iter < vE; iter++) {
        for (let y = 1; y < ny - 1; y++) {
          for (let x = 1; x < nx - 1; x++) {
            const i = y * nx + x;
            if (!wet[i]) continue;
            const pc = p[i];
            p[i] = ((wet[i + 1] ? p[i + 1] : pc) + (wet[i - 1] ? p[i - 1] : pc) + (wet[i + nx] ? p[i + nx] : pc) + (wet[i - nx] ? p[i - nx] : pc) - div[i] * p2) * 0.25;
          }
        }
      }
      for (let y = 1; y < ny - 1; y++) {
        for (let x = 1; x < nx - 1; x++) {
          const i = y * nx + x;
          if (!wet[i]) continue;
          const pc = p[i];
          u[i] -= ((wet[i + 1] ? p[i + 1] : pc) - (wet[i - 1] ? p[i - 1] : pc)) / (2 * pitch);
          v[i] -= ((wet[i + nx] ? p[i + nx] : pc) - (wet[i - nx] ? p[i - nx] : pc)) / (2 * pitch);
          if (u[i] > de) u[i] = de;
          else if (u[i] < -de) u[i] = -de;
          if (v[i] > de) v[i] = de;
          else if (v[i] < -de) v[i] = -de;
        }
      }

      const { dnx, dny, dpitch, dye, dye2, dwet } = grid;
      let moving = false;
      for (let i = 0; i < count; i++) {
        if (Math.abs(u[i]) + Math.abs(v[i]) > 0.01) {
          moving = true;
          break;
        }
      }
      if (moving && !Yl) {
        for (let y = 0; y < dny; y++) {
          for (let x = 0; x < dnx; x++) {
            const idx = y * dnx + x;
            const d4 = idx * 4;
            if (!dwet[idx]) {
              dye2[d4] = dye2[d4 + 1] = dye2[d4 + 2] = dye2[d4 + 3] = 0;
              continue;
            }
            const gx = grid.dox + x * dpitch;
            const gy = grid.doy + y * dpitch;
            const px = gx - dt * sampleField(u, 1, 0, nx, ny, grid.ox, grid.oy, pitch, gx, gy);
            const py = gy - dt * sampleField(v, 1, 0, nx, ny, grid.ox, grid.oy, pitch, gx, gy);
            const fx = clamp((px - grid.dox) / dpitch, 0, dnx - 1.001);
            const fy = clamp((py - grid.doy) / dpitch, 0, dny - 1.001);
            const ix = fx | 0;
            const iy = fy | 0;
            const tx = fx - ix;
            const ty = fy - iy;
            const w00 = (1 - tx) * (1 - ty);
            const w10 = tx * (1 - ty);
            const w01 = (1 - tx) * ty;
            const w11 = tx * ty;
            const i00 = (iy * dnx + ix) * 4;
            const i10 = i00 + 4;
            const i01 = i00 + dnx * 4;
            const i11 = i01 + 4;
            dye2[d4] = w00 * dye[i00] + w10 * dye[i10] + w01 * dye[i01] + w11 * dye[i11];
            dye2[d4 + 1] = w00 * dye[i00 + 1] + w10 * dye[i10 + 1] + w01 * dye[i01 + 1] + w11 * dye[i11 + 1];
            dye2[d4 + 2] = w00 * dye[i00 + 2] + w10 * dye[i10 + 2] + w01 * dye[i01 + 2] + w11 * dye[i11 + 2];
            dye2[d4 + 3] = w00 * dye[i00 + 3] + w10 * dye[i10 + 3] + w01 * dye[i01 + 3] + w11 * dye[i11 + 3];
          }
        }
        const diff = Math.min(0.25, TE * dt * 4);
        for (let y = 1; y < dny - 1; y++) {
          for (let x = 1; x < dnx - 1; x++) {
            const idx = y * dnx + x;
            if (!dwet[idx]) continue;
            const d4 = idx * 4;
            for (let c = 0; c < 4; c++) {
              const cur = dye2[d4 + c];
              const avg = ((dwet[idx - 1] ? dye2[d4 - 4 + c] : cur) + (dwet[idx + 1] ? dye2[d4 + 4 + c] : cur) + (dwet[idx - dnx] ? dye2[d4 - dnx * 4 + c] : cur) + (dwet[idx + dnx] ? dye2[d4 + dnx * 4 + c] : cur)) * 0.25;
              dye[d4 + c] = cur + (avg - cur) * diff;
            }
          }
        }
      }

      const stops = T.stops;
      const enterBoost = V.has && T.hovTarget > 0 ? Lu * 0.56 : 0;
      Lu = Math.max(0, Lu - dt);
      if (pour > 0 && V.has && T.pres > 0.001 && (spd > 0.05 || enterBoost > 0) && stops.length) {
        const gSpan = Math.max(0.1, cfg.adv.gradientSpan);
        T.hue = (T.hue + (spd * dt) / gSpan) % (stops.length * 1e3);
        let r = stops[0][0];
        let gCol = stops[0][1];
        let bCol = stops[0][2];
        if (stops.length > 1) {
          const p = T.hue % stops.length;
          const i0 = Math.floor(p);
          const f = p - i0;
          const s = f * f * (3 - 2 * f);
          const c0 = stops[i0];
          const c1 = stops[(i0 + 1) % stops.length];
          r = c0[0] + (c1[0] - c0[0]) * s;
          gCol = c0[1] + (c1[1] - c0[1]) * s;
          bCol = c0[2] + (c1[2] - c0[2]) * s;
        }
        const amt = gE * pour * T.pres * Math.min(spd + enterBoost, 6) * dt;
        const rad = hE * (Math.max(10, cfg.adv.detail) / 100) ** -0.5;
        const inv = 1 / (2 * rad * rad);
        const span = 3 * rad;
        const x0 = Math.max(1, Math.floor((T.cx - span - grid.dox) / dpitch));
        const x1 = Math.min(dnx - 2, Math.ceil((T.cx + span - grid.dox) / dpitch));
        const y0 = Math.max(1, Math.floor((T.cy - span - grid.doy) / dpitch));
        const y1 = Math.min(dny - 2, Math.ceil((T.cy + span - grid.doy) / dpitch));
        for (let y = y0; y <= y1; y++) {
          const dy = grid.doy + y * dpitch - T.cy;
          for (let x = x0; x <= x1; x++) {
            const idx = y * dnx + x;
            if (!dwet[idx]) continue;
            const dx = grid.dox + x * dpitch - T.cx;
            const w = amt * Math.exp(-(dx * dx + dy * dy) * inv);
            if (w < 1e-5) continue;
            const d4 = idx * 4;
            dye[d4] += r * w;
            dye[d4 + 1] += gCol * w;
            dye[d4 + 2] += bCol * w;
            dye[d4 + 3] += w;
            if (dye[d4 + 3] > 1) {
              const invA = 1 / dye[d4 + 3];
              dye[d4] *= invA;
              dye[d4 + 1] *= invA;
              dye[d4 + 2] *= invA;
              dye[d4 + 3] = 1;
            }
          }
        }
      }

      if (!V.has || T.pres < 0.001) {
        const decay = Math.exp(-dt / Math.max(0.1, cfg.fade / 3));
        for (let i = 0; i < dye.length; i++) dye[i] *= decay;
      }
    };

    const sampleWaterAt = (grid, x, y, out) => {
      const fx = clamp((x - grid.ox) / grid.pitch, 1, grid.nx - 2.001);
      const fy = clamp((y - grid.oy) / grid.pitch, 1, grid.ny - 2.001);
      const ix = Math.floor(fx);
      const iy = Math.floor(fy);
      const tx = fx - ix;
      const ty = fy - iy;
      const i = iy * grid.nx + ix;
      const h = grid.h;
      const h00 = h[i];
      const h10 = h[i + 1];
      const h01 = h[i + grid.nx];
      const h11 = h[i + grid.nx + 1];
      out[0] = (1 - ty) * ((1 - tx) * h00 + tx * h10) + ty * ((1 - tx) * h01 + tx * h11);
      out[1] = ((1 - ty) * (h10 - h00) + ty * (h11 - h01)) / grid.pitch;
    };

    const tmpWater = [0, 0];
    const stepLetters = () => {
      const cfg = stateBagRef.current.cfg;
      const amt = Yl ? 0 : clamp(cfg.rs.letters, 0, 10) / 5;
      const damp = SE * wobbleScale();
      const inv = 1 / (2 * Og * Og);
      const vx = clamp(T.pvx, -12, 12);
      const vy = clamp(T.pvy, -12, 12);
      for (let i = 0; i < Ve.length; i++) {
        const l = Ve[i];
        const w = EE * (1 + xE * Math.sin(i * 2.399 + 0.7));
        let fx = 0;
        let fy = 0;
        let frot = 0;
        if (amt > 0) {
          const dx = T.cx - l.cx;
          const dy = T.cy - l.cy;
          const k = T.pres * Math.exp(-(dx * dx + dy * dy) * inv);
          fx += zg * k * vx;
          fy += zg * k * vy;
          frot += _E * k * (dx * vy - dy * vx);
          if (Wn && s1) {
            sampleWaterAt(Wn, l.cx, l.cy, tmpWater);
            fy -= w * w * pE * tmpWater[0];
            frot += w * w * ME * tmpWater[1];
          }
          fx *= amt;
          fy *= amt;
          frot *= amt;
        }
        l.vx += (-w * w * l.ox - 2 * damp * w * l.vx + fx * AE) * Lt;
        l.vy += (-w * w * l.oy - 2 * damp * w * l.vy + fy * AE) * Lt;
        l.vr += (-w * w * l.rot - 2 * damp * w * l.vr + frot * AE) * Lt;
        l.ox = clamp(l.ox + l.vx * Lt, -0.025, 0.025);
        l.oy = clamp(l.oy + l.vy * Lt, -0.12, 0.12);
        l.rot = clamp(l.rot + l.vr * Lt, -0.3, 0.3);
      }
    };

    const tmpUnwarp = [0, 0];
    const unwarp = (x, y) => {
      const grid = Na;
      let qx = x;
      let qy = y;
      if (grid) {
        const dx = grid.spanX / (grid.nx - 1);
        for (let i = 0; i < 3; i++) {
          qx = x - sampleField(grid.d, 3, 0, grid.nx, grid.ny, grid.ox, grid.oy, dx, qx, qy);
          qy = y - sampleField(grid.d, 3, 1, grid.nx, grid.ny, grid.ox, grid.oy, dx, qx, qy);
        }
      }
      tmpUnwarp[0] = qx;
      tmpUnwarp[1] = qy;
      return tmpUnwarp;
    };

    const tick = (now) => {
      Ra = 0;
      if (!Ua || disposed) return;
      if (di) {
        Go[Yu % Go.length] = now - di;
        Yu++;
      }
      di = now;
      A1++;
      const med = Yu >= 5 ? median(Go, Yu) : 16.7;
      const stepN = Math.max(1, Math.floor(16.7 / Math.max(med, 1) + 0.1)) * (p1 ? 2 : 1);
      mi = Math.min(Math.max(1, Math.floor(16.7 / Math.max(med, 1) + 0.1)) * Math.max(med, 1), 33.4);
      if (A1 % stepN !== 0) {
        Ra = requestAnimationFrame(tick);
        return;
      }
      const status = renderFrame(now);
      p1 = status === 2;
      if (status) {
        Ra = requestAnimationFrame(tick);
      } else {
        Ua = false;
        di = 0;
        Yu = 0;
      }
    };

    const renderFrame = (now) => {
      const d = gl;
      if (!d || d.isContextLost()) return 0;
      if (!ensureProgram()) return ui ? 0 : 1;

      const bag = stateBagRef.current;
      const cfg = bag.cfg;
      const wCss = bag.w;
      const hCss = bag.h;
      const scale = Math.min(wCss / cfg.bwRef, hCss / cfg.bhRef);
      const A = cfg.bhRef * scale;
      const U = cfg.bwRef * scale;
      const halfW = cfg.bwRef / cfg.bhRef / 2;
      const rad = cfg.rRef / cfg.bhRef;
      const ox = -halfW - fo;
      const oy = -0.5 - vg;
      const spanX = (2 * halfW + 2 * fo) * A;
      const spanY = (0.5 + yg - oy) * A;
      const dt = ii ? Math.min(0.1, (now - ii) / 1e3) : 1 / 60;
      ii = now;

      if (T.shownDirty || fi % 30 === 0) {
        T.shownDirty = false;
        const rect = wrap.getBoundingClientRect();
        T.shown = wCss > 0 ? rect.width / wCss : 1;
      }

      const pl = cfg.pl;
      const persp = dg * scale;
      if (V.has && V.dirty) {
        V.dirty = false;
        const rect = wrap.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const lx = ((V.x - rect.left) / rect.width) * wCss;
          const ly = ((V.y - rect.top) / rect.height) * hCss;
          const dx = lx - (wCss / 2 + (pl.x / 100) * wCss);
          const dy = ly - (hCss / 2 + (pl.y / 100) * hCss);
          const tiltRad = (clamp(pl.tilt, -89, 89) * Math.PI) / 180;
          const cosT = Math.cos(tiltRad);
          const sinT = Math.sin(tiltRad);
          const uy = dy / Math.max(0.001, cosT + (dy * sinT) / persp);
          const ux = dx * (1 - (uy * sinT) / persp);
          const ang = (pl.angle * Math.PI) / 180;
          const cosA = Math.cos(ang);
          const sinA = Math.sin(ang);
          V.bx = (ux * cosA + uy * sinA) / A;
          V.by = (-ux * sinA + uy * cosA) / A;
        }
      }

      const reach = clamp(cfg.rs.reach, 0, 10) * 0.03;
      let hovT = 0;
      if (V.has) {
        const pt = unwarp(V.bx, V.by);
        hovT = sdRoundedBox(pt[0], pt[1], halfW, rad) <= reach + (T.hovTarget > 0 ? 0.02 : 0) ? 1 : 0;
      } else if (V.focus) {
        hovT = 1;
      }
      if (hovT > 0 && T.hovTarget === 0 && V.has) Ro = 1;
      T.hovTarget = hovT;
      T.pressTarget = (V.down && V.has && hovT > 0) || now < x1 ? 1 : 0;

      const cur = hovT > 0 && V.has ? "pointer" : "";
      if (wrap.style.cursor !== cur) wrap.style.cursor = cur;

      const gridKey = `${halfW.toFixed(4)}|${rad.toFixed(4)}`;
      if (!Na || Na.key !== gridKey) {
        Na = createSloshGrid(halfW, rad);
        Na.key = gridKey;
      }
      if (!Wn || Wn.key !== gridKey) {
        Wn = createWaterGrid(halfW, rad);
        Wn.key = gridKey;
      }
      const dpitch = yE / Math.sqrt(clamp(cfg.adv.detail, 25, 200) / 100);
      const dyeKey = `${gridKey}|${dpitch.toFixed(4)}`;
      if (!kn || kn.key !== dyeKey) {
        kn = createDyeGrid(halfW, rad, dpitch);
        kn.key = dyeKey;
        ai = new Float32Array(kn.dnx * kn.dny * 4);
      }

      const cKey = `${cfg.cl.mode}|${cfg.cl.dye}|${cfg.dyes.join(",")}|${cfg.cl.base}|${cfg.textColor}`;
      if (cKey !== T.colorKey) {
        T.colorKey = cKey;
        T.base = parseColor(wrap, cfg.cl.base).map(toLinear);
        const stops = cfg.cl.mode === "gradient" && cfg.dyes.length ? cfg.dyes : [cfg.cl.dye];
        T.stops = stops.map((c) => parseColor(wrap, c).map(toLinear));
        T.onText = parseColor(wrap, cfg.textColor);
      }

      const rip = Yl ? 0 : clamp(cfg.rs.ripple, 0, 10) / 5;
      if (Ro > 0) {
        disturbWater(Wn, clamp(V.bx, -halfW, halfW), clamp(V.by, -0.5, 0.5), 0.08, xg * rip);
        Lu = Yl ? 0 : 0.65;
        Ro = 0;
      }
      if (Uo > 0) {
        disturbWater(Wn, clamp(T.cx, -halfW, halfW), clamp(T.cy, -0.5, 0.5), 0.07, xg * 1.6 * rip);
        Uo = 0;
      }

      T.acc = Math.min(T.acc + dt, 0.1);
      while (T.acc >= Lt) {
        T.acc -= Lt;
        if (V.has) {
          if (!V.had) {
            T.cx = V.bx;
            T.cy = V.by;
            T.pvx = 0;
            T.pvy = 0;
            V.had = true;
          }
          const kPos = 1 - Math.exp(-Lt / 0.012);
          const nx = T.cx + (V.bx - T.cx) * kPos;
          const ny = T.cy + (V.by - T.cy) * kPos;
          const kVel = 1 - Math.exp(-Lt / 0.03);
          T.pvx += ((nx - T.cx) / Lt - T.pvx) * kVel;
          T.pvy += ((ny - T.cy) / Lt - T.pvy) * kVel;
          T.cx = nx;
          T.cy = ny;
        } else {
          V.had = false;
          const kVel = 1 - Math.exp(-Lt / 0.03);
          T.pvx -= T.pvx * kVel;
          T.pvy -= T.pvy * kVel;
        }
        const sd = V.has ? sdRoundedBox(T.cx, T.cy, halfW, rad) : 1;
        const presT = V.has ? clamp(1 - (sd - reach) / 0.35, 0, 1) : 0;
        T.pres += (presT - T.pres) * (1 - Math.exp(-Lt / 0.04));
        T.hov += (T.hovTarget - T.hov) * (1 - Math.exp(-Lt / (T.hovTarget > T.hov ? 0.05 : 0.12)));

        const omega = 2 * Math.PI * (T.pressTarget > T.press ? 6 : 3.2);
        const zeta = Math.min(1, 0.5 * wobbleScale());
        T.pressV += (omega * omega * (T.pressTarget - T.press) - 2 * zeta * omega * T.pressV) * Lt;
        T.press += T.pressV * Lt;

        stepSlosh(Na);
        stepWater(Wn);
        stepWater(Wn);
        T.fluidAcc += Lt;
        if (T.fluidAcc >= kr - 1e-6) {
          T.fluidAcc -= kr;
          stepDye(kn, kr);
        }
        stepLetters();
      }

      const epsD = 0.25 / Math.max(A, 1);
      const epsV = 0.5 / Math.max(A, 1);
      let maxV = 0;
      let maxD = 0;
      let maxXY = 0;
      for (let i = 0; i < Na.d.length; i++) {
        const av = Math.abs(Na.v[i]);
        if (av > maxV) maxV = av;
        const ad = Math.abs(Na.d[i]);
        if (ad > maxD) maxD = ad;
        if (i % 3 !== 2 && ad > maxXY) maxXY = ad;
      }

      let letterVel = false;
      let letterOff = false;
      for (const l of Ve) {
        if (Math.abs(l.vx) + Math.abs(l.vy) > epsV || Math.abs(l.vr) > 0.01) letterVel = true;
        if (Math.abs(l.ox) + Math.abs(l.oy) > 1e-5 || Math.abs(l.rot) > 1e-4) letterOff = true;
      }

      let maxWh = 0;
      let maxWv = 0;
      for (let i = 0; i < Wn.h.length; i++) {
        const ah = Math.abs(Wn.h[i]);
        if (ah > maxWh) maxWh = ah;
        const av = Math.abs(Wn.v[i]);
        if (av > maxWv) maxWv = av;
      }
      const waterOn = maxWh > 0.0015 || maxWv > 0.05;
      if (!waterOn && (maxWh > 0 || maxWv > 0)) {
        Wn.h.fill(0);
        Wn.v.fill(0);
      }
      s1 = waterOn;

      let maxF = 0;
      for (let i = 0; i < kn.u.length; i++) {
        const af = Math.abs(kn.u[i]) + Math.abs(kn.v[i]);
        if (af > maxF) maxF = af;
      }
      const fluidOn = maxF > 0.3 / Math.max(A, 1);
      if (!fluidOn && maxF > 0) {
        kn.u.fill(0);
        kn.v.fill(0);
        kn.p.fill(0);
      }

      let maxDye = 0;
      let sumA = 0;
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      const dyeArr = kn.dye;
      for (let i = 0; i < dyeArr.length; i += 4) {
        const a = dyeArr[i + 3];
        if (a > maxDye) maxDye = a;
        sumA += a;
        sumR += dyeArr[i];
        sumG += dyeArr[i + 1];
        sumB += dyeArr[i + 2];
      }
      const dyeOn = maxDye > bE;
      if (!dyeOn && maxDye > 0) dyeArr.fill(0);

      let wetCount = 0;
      for (let i = 0; i < kn.dwet.length; i++) wetCount += kn.dwet[i];
      T.dyeAmount = dyeOn ? sumA / Math.max(1, wetCount) : 0;
      if (sumA > 1e-6) T.dyeMean = [sumR / sumA, sumG / sumA, sumB / sumA];

      const fading = dyeOn && (!V.has || T.pres < 0.001);
      const settled =
        Math.abs(T.hov - T.hovTarget) < 0.001 &&
        Math.abs(T.press - T.pressTarget) < 0.002 &&
        Math.abs(T.pressV) < 0.01 &&
        Math.abs(T.pvx) + Math.abs(T.pvy) < 0.01;
      let asleep = Lu === 0 && settled && maxV < epsV && !letterVel && !waterOn && !fluidOn && !fading;
      if (asleep && T.pres < 0.001 && T.hovTarget === 0 && T.pressTarget === 0) {
        if (maxD < epsD * 4) {
          Na.d.fill(0);
          Na.v.fill(0);
          maxD = 0;
          maxXY = 0;
          T.press = 0;
          T.pressV = 0;
          T.hov = 0;
          T.pres = 0;
          if (letterOff) {
            for (const l of Ve) l.ox = l.oy = l.rot = l.vx = l.vy = l.vr = 0;
            T.labelDirty = true;
          }
        } else {
          asleep = false;
        }
      }

      const hasDef = maxD > 1e-6;
      const fadeOnly = fading && settled && maxV < epsV && !letterVel && !waterOn && !fluidOn;
      const baseDpr = Math.min(rg, window.devicePixelRatio || 1);
      const zoomDpr = clamp(T.shown, 1, 2);
      let dpr = Math.min(rg, baseDpr * zoomDpr) * T.quality;
      const capDpr = Math.sqrt(V3 / Math.max(1, spanX * spanY));
      dpr = Math.max(1, Math.min(dpr, capDpr));
      const bw = Math.max(1, Math.round(spanX * dpr));
      dpr = bw / Math.max(1, spanX);
      const bh = Math.max(1, Math.round(spanY * dpr));

      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      d.viewport(0, 0, bw, bh);
      g1 = Math.round((-halfW - ox) * A * dpr);
      T1 = Math.round((-0.5 - oy) * A * dpr);
      layoutLabel(U, A, dpr);
      if (T.labelDirty || letterOff || letterVel) uploadLabel(A);

      const texArr = Na.tex;
      const gradArr = Na.grad;
      const sdx = Na.spanX / (Na.nx - 1);
      const sdy = Na.spanY / (Na.ny - 1);
      const sdArr = Na.d;
      if (hasDef || !asleep) {
        for (let y = 0; y < Na.ny; y++) {
          for (let x = 0; x < Na.nx; x++) {
            const idx = y * Na.nx + x;
            const xl = x > 0 ? idx - 1 : idx;
            const xr = x < Na.nx - 1 ? idx + 1 : idx;
            const yu = y > 0 ? idx - Na.nx : idx;
            const yd = y < Na.ny - 1 ? idx + Na.nx : idx;
            texArr[idx * 4] = sdArr[idx * 3];
            texArr[idx * 4 + 1] = sdArr[idx * 3 + 1];
            gradArr[idx * 2] = (sdArr[xr * 3 + 2] - sdArr[xl * 3 + 2]) / (sdx * (xr - xl || 1));
            gradArr[idx * 2 + 1] = (sdArr[yd * 3 + 2] - sdArr[yu * 3 + 2]) / (sdy * ((yd - yu) / Na.nx || 1));
          }
        }
      }

      d.activeTexture(d.TEXTURE0);
      d.bindTexture(d.TEXTURE_2D, go);
      const sKey = `${Na.nx}x${Na.ny}`;
      if (sKey !== _o) {
        _o = sKey;
        d.texImage2D(d.TEXTURE_2D, 0, d.RGBA16F, Na.nx, Na.ny, 0, d.RGBA, d.FLOAT, texArr);
        d.activeTexture(d.TEXTURE1);
        d.bindTexture(d.TEXTURE_2D, Gu);
        d.texImage2D(d.TEXTURE_2D, 0, d.RG16F, Na.nx, Na.ny, 0, d.RG, d.FLOAT, gradArr);
      } else if (hasDef || !asleep) {
        d.texSubImage2D(d.TEXTURE_2D, 0, 0, 0, Na.nx, Na.ny, d.RGBA, d.FLOAT, texArr);
        d.activeTexture(d.TEXTURE1);
        d.bindTexture(d.TEXTURE_2D, Gu);
        d.texSubImage2D(d.TEXTURE_2D, 0, 0, 0, Na.nx, Na.ny, d.RG, d.FLOAT, gradArr);
      }

      d.activeTexture(d.TEXTURE1);
      d.bindTexture(d.TEXTURE_2D, Gu);
      d.activeTexture(d.TEXTURE2);
      d.bindTexture(d.TEXTURE_2D, To);
      d.activeTexture(d.TEXTURE3);
      d.bindTexture(d.TEXTURE_2D, bo);
      d.activeTexture(d.TEXTURE4);
      d.bindTexture(d.TEXTURE_2D, li);

      let maxSlope = 0;
      d.activeTexture(d.TEXTURE5);
      d.bindTexture(d.TEXTURE_2D, Eo);
      if (waterOn) {
        const { nx, ny, h, wet, tex } = Wn;
        const inv2p = 1 / (2 * Wn.pitch);
        const invp2 = 1 / (Wn.pitch * Wn.pitch);
        for (let y = 0; y < ny; y++) {
          for (let x = 0; x < nx; x++) {
            const i = y * nx + x;
            const i4 = i * 4;
            if (!wet[i]) {
              tex[i4] = tex[i4 + 1] = tex[i4 + 2] = tex[i4 + 3] = 0;
              continue;
            }
            const hc = h[i];
            const hl = wet[i - 1] ? h[i - 1] : hc;
            const hr = wet[i + 1] ? h[i + 1] : hc;
            const hu = wet[i - nx] ? h[i - nx] : hc;
            const hd = wet[i + nx] ? h[i + nx] : hc;
            const sx = (hr - hl) * inv2p;
            const sy = (hd - hu) * inv2p;
            tex[i4] = hc;
            tex[i4 + 1] = sx;
            tex[i4 + 2] = sy;
            tex[i4 + 3] = (hl + hr + hu + hd - 4 * hc) * invp2;
            const mag = Math.abs(sx) + Math.abs(sy);
            if (mag > maxSlope) maxSlope = mag;
          }
        }
        const wKey = `${nx}x${ny}`;
        if (wKey !== xo) {
          xo = wKey;
          d.texImage2D(d.TEXTURE_2D, 0, d.RGBA16F, nx, ny, 0, d.RGBA, d.FLOAT, tex);
        } else {
          d.texSubImage2D(d.TEXTURE_2D, 0, 0, 0, nx, ny, d.RGBA, d.FLOAT, tex);
        }
      }

      d.activeTexture(d.TEXTURE6);
      d.bindTexture(d.TEXTURE_2D, So);
      if (dyeOn) {
        ai.set(kn.dye);
        const dKey = `${kn.dnx}x${kn.dny}`;
        if (dKey !== Ao) {
          Ao = dKey;
          d.texImage2D(d.TEXTURE_2D, 0, d.RGBA16F, kn.dnx, kn.dny, 0, d.RGBA, d.FLOAT, ai);
        } else {
          d.texSubImage2D(d.TEXTURE_2D, 0, 0, 0, kn.dnx, kn.dny, d.RGBA, d.FLOAT, ai);
        }
      }

      const adv = cfg.adv;
      const base = T.base;
      const mixA = clamp(T.dyeAmount * 1.4, 0, 1);
      const glow = base.map((c, idx) => Math.exp((1 - mixA) * Math.log(Math.max(c, 0.001)) + mixA * Math.log(Math.max(T.dyeMean[idx], 0.001)))).map((c) => Math.min(1, toSrgbScalar(c) * 1.07 + 0.02));
      const upp = 1 / (A * dpr);

      setU("uCanvas", bw, bh);
      setU("uOrigin", ox, oy);
      setU("uUpp", upp);
      setU("uLabelBox", g1, T1, Ae.width, Ae.height);
      setU("uUcss", 1 / A);
      setU("uHalf", halfW, 0.5);
      setU("uRad", rad);
      setU("uGrid", Na.ox, Na.oy, Na.spanX, Na.spanY);
      const deform = (hasDef ? maxXY * 1.42 : 0) + (waterOn ? maxSlope * Rg * 1.05 : 0);
      setU("uDeform", deform > 1e-6 ? Math.max(deform, 1e-5) : 0);
      setU("uScale", 1 - lE * Math.max(0, T.press) * (clamp(cfg.rs.press, 0, 10) / 5));
      setU("uLook", Math.max(5, adv.depth) / 100, Math.max(0, adv.gloss) / 100, 0, 0);
      setU("uGround", 0, clamp(cfg.rf.intensity, 0, 200) / 100, clamp(cfg.rf.distance, -20, 60) / 100, clamp(cfg.rf.blur, 5, 50) / 100);
      setU("uGlowCol", glow[0], glow[1], glow[2]);
      setU("uBase", base[0], base[1], base[2]);
      setU("uOnText", T.onText[0], T.onText[1], T.onText[2]);
      setU("uHand", T.cx, T.cy, Yl ? 0 : T.hov * (clamp(cfg.rs.dent, 0, 10) / 5));
      setU("uWaterOn", waterOn ? 1 : 0);
      setU("uWaterGrid", Wn.ox, Wn.oy, Wn.spanX, Wn.spanY);
      setU("uWaterLook", fE * (Math.max(0, adv.refraction) / 100), 1.3 * (Math.max(0, adv.gloss) / 100));
      setU("uDyeOn", dyeOn ? 1 : 0);
      setU("uDyeGrid", kn.dox, kn.doy, (kn.dnx - 1) * kn.dpitch, (kn.dny - 1) * kn.dpitch);

      let q = null;
      if (In && Da.length < 4) {
        q = d.createQuery();
        if (q) d.beginQuery(In.TIME_ELAPSED_EXT, q);
      }
      d.drawArrays(d.TRIANGLES, 0, 3);
      if (q && In) {
        d.endQuery(In.TIME_ELAPSED_EXT);
        Da.push(q);
      }
      while (In && Da.length) {
        const first = Da[0];
        if (!d.getQueryParameter(first, d.QUERY_RESULT_AVAILABLE)) break;
        if (!d.getParameter(In.GPU_DISJOINT_EXT)) {
          const ms = d.getQueryParameter(first, d.QUERY_RESULT) / 1e6;
          ei = qu ? ei * 0.85 + ms * 0.15 : ms;
          qu++;
        }
        d.deleteQuery(first);
        Da.shift();
      }

      if (!wrap.hasAttribute("data-fluid-ready")) wrap.setAttribute("data-fluid-ready", "");
      fi++;
      qo[oi % qo.length] = dt * 1e3;
      oi++;
      if (oi > 30 && !asleep) {
        const medMs = median(qo, oi);
        const capMs = Math.min(mi, 33.4);
        const slow = qu > 10 ? ei > 0.85 * capMs : medMs > Math.max(26, mi * 1.5);
        const fast = qu > 10 ? ei < 0.45 * capMs : medMs < Math.max(19, mi * 1.15);
        if (slow) {
          si++;
          ri = 0;
          if (si > 20 && T.quality > mg) {
            T.quality = Math.max(mg, T.quality * 0.85);
            si = 0;
            if (fi - T.lastRaiseAt < 120) T.raiseLocked = true;
          }
        } else if (fast) {
          ri++;
          si = 0;
          if (ri > 120 && T.quality < 1 && !T.raiseLocked) {
            T.quality = Math.min(1, T.quality / 0.85);
            T.lastRaiseAt = fi;
            ri = 0;
          }
        }
      }

      return asleep ? 0 : fadeOnly ? 2 : 1;
    };

    if (eagerWebGL) wake();

    return () => {
      disposed = true;
      cancelAnimationFrame(Ra);
      ro.disconnect();
      io.disconnect();
      mq?.removeEventListener?.("change", onMqChange);
      document.removeEventListener("visibilitychange", onVis);
      document.fonts?.removeEventListener?.("loadingdone", onFontDone);
      wrap.removeAttribute("data-fluid-ready");
      wrap.removeEventListener("pointerenter", onMove);
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerdown", onDown);
      wrap.removeEventListener("pointerup", onUp);
      wrap.removeEventListener("pointercancel", onLeave);
      wrap.removeEventListener("pointerleave", onLeave);
      wrap.removeEventListener("click", onWrapClick);
      window.removeEventListener("scroll", onScroll, { capture: true });
      canvas.removeEventListener("webglcontextlost", onCtxLost);
      canvas.removeEventListener("webglcontextrestored", onCtxRestored);
      setFocusRef.current = () => {};
      wakeRef.current = () => {};
      unregisterGlInstance(poolEntry);
      releaseGl();
    };
  }, [eagerWebGL]);

  const u1 = mn.w;
  const c1 = mn.h;
  const Lg = u1 / 2 + mo * ve;
  const Yg = c1 / 2 + $c * ve;
  const Xg = -mo * ve;
  const wg = -$c * ve;
  const stageTransform = `translate(${((s.x / 100) * u1).toFixed(2)}px, ${((s.y / 100) * c1).toFixed(2)}px) perspective(${(dg * Wc).toFixed(1)}px) rotateX(${clamp(s.tilt, -89, 89)}deg) rotate(${s.angle}deg)`;
  const pillStyle = {
    position: "absolute",
    left: (-kc - mo) * ve,
    top: (-0.5 - $c) * ve,
    width: 2 * kc * ve,
    height: ve,
    borderRadius: n1 * Wc,
  };

  const handleClick = (e) => {
    if (disabled || loading) {
      e.preventDefault();
      return;
    }
    pulseClickRef.current();
    onClick?.(e);
  };

  const rawHref = (href ?? link ?? "").trim();
  const ext = rawHref ? isExternalLink(rawHref) : false;

  const wrapStyle = {
    width: resolvedWidth,
    height: resolvedHeight,
    "--clicktots-height": `${ve}px`,
    "--clicktots-drain": `${Math.max(0.2, fade) * 0.8}s`,
    ...style,
  };

  // the light running round the border rests while the button is off screen (saves work on phones)
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-off", !e.isIntersecting), { rootMargin: "60px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const labelFontStyle = {
    font: buildFontCss(mergedFont, (numOr(mergedFont.fontSize, 0) || resolvedHeight * hg) * Wc),
  };

  const targetProps = {
    className: "clicktots-dye__target",
    ref: assignTargetRef,
    "aria-label": ariaLabel || cleanText,
    onClick: handleClick,
    onMouseEnter,
    onFocus: (e) => {
      setFocusRef.current(e.currentTarget.matches(":focus-visible"));
      onFocus?.(e);
    },
    onBlur: () => setFocusRef.current(false),
    style: pillStyle,
    ...rest,
  };

  return (
    <div ref={wrapRef} className={["clicktots-dye", className].filter(Boolean).join(" ")} style={wrapStyle}>
      <div
        className="clicktots-dye__stage"
        style={{
          left: Lg,
          top: Yg,
          width: qg,
          height: Bg,
          transform: stageTransform,
          transformOrigin: `${Xg.toFixed(2)}px ${wg.toFixed(2)}px`,
        }}
      >
        <span aria-hidden="true" className="clicktots-dye__glass" style={pillStyle}>
          <span style={labelFontStyle}>{displayLabel}</span>
        </span>
        <canvas aria-hidden="true" ref={canvasRef} className="clicktots-dye__water" />
        <span aria-hidden="true" className="clicktots-dye__laser" style={pillStyle} />
        {rawHref ? (
          <a {...targetProps} href={rawHref} target={ext ? "_blank" : undefined} rel={ext ? "noopener noreferrer" : undefined} />
        ) : (
          <button {...targetProps} type={type} disabled={disabled || loading} aria-busy={loading || undefined} />
        )}
        {loading && (
          <span aria-hidden="true" className="clicktots-dye__busy" style={pillStyle}>
            <i />
            <span style={labelFontStyle}>{displayLabel}</span>
          </span>
        )}
      </div>
    </div>
  );
});

export default LiquidDyeButton;
