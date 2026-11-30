'use client';

import { useEffect, useRef } from 'react';

const VERTEX_SHADER = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform float uTime;
uniform float uLightMode;
uniform float uOpacity;
uniform vec2 uPointer;

out vec4 fragColor;

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

vec2 hash21(float p) {
  vec3 p3 = fract(vec3(p) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash11(dot(i, vec2(127.1, 311.7)));
  float b = hash11(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7)));
  float c = hash11(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7)));
  float d = hash11(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7)));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// Efek riak air jernih dan lipatan kain linen lembut
float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.86, 0.50, -0.50, 0.86);
  for (int i = 0; i < 4; i++) {
    value += amp * noise(p);
    p = rot * p * 2.02 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return value;
}

// Menambahkan gelembung sabun transparan dengan kilau iridisensi aqua-mint-lavender
vec3 drawBubble(vec2 uv, vec2 center, float radius, float blurEdge, float phase, vec3 col, float isLight) {
  vec2 p = (uv - center) / radius;
  float dist = length(p);
  float outer = 1.0 + blurEdge;
  if (dist > outer) return col;

  float fillMask = 1.0 - smoothstep(0.82 - blurEdge * 0.4, outer, dist);
  float rimMask = smoothstep(0.58 - blurEdge * 0.5, 0.92, dist) * (1.0 - smoothstep(0.95, outer, dist));

  float angle = atan(p.y, p.x);
  float irid = 0.5 + 0.5 * sin(angle * 2.0 + phase + dist * 3.0);

  vec3 soapBlue = mix(vec3(0.216, 0.439, 0.933), vec3(0.137, 0.365, 0.875), irid);
  vec3 soapTint = mix(soapBlue, vec3(0.647, 0.953, 0.988), 0.38 * sin(angle * 3.0 - phase) + 0.38);

  // Kilau cahaya lengkung di sisi kiri-atas gelembung
  vec2 specPos = p - vec2(-0.36, 0.38);
  float specMain = exp(-dot(specPos, specPos) * 14.0) * fillMask;
  vec2 specSub = p - vec2(0.32, -0.35);
  float specRim = exp(-dot(specSub, specSub) * 18.0) * fillMask * 0.45;

  if (isLight > 0.5) {
    // Mode terang: gelembung biru palet logo (#3770EE, #2C62D8, #A5F3FC)
    vec3 blueCore = mix(vec3(0.216, 0.439, 0.933), vec3(0.647, 0.953, 0.988), irid * 0.55);
    vec3 blueRim = mix(vec3(0.137, 0.365, 0.875), vec3(0.173, 0.384, 0.847), irid);
    col = mix(col, blueCore, fillMask * 0.36);
    col = mix(col, blueRim, rimMask * 0.66);
    col = mix(col, vec3(1.0), clamp(specMain * 0.94 + specRim * 0.55, 0.0, 1.0));
  } else {
    // Mode gelap: gelembung kaca bercahaya lembut di atas air malam palet logo
    col = mix(col, col + soapTint * 0.16, fillMask * 0.62);
    col += soapTint * rimMask * 0.5;
    col += vec3(0.92, 0.98, 1.0) * (specMain * 0.6 + specRim * 0.35);
  }

  return col;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / min(uResolution.x, uResolution.y);
  vec2 screenUv = gl_FragCoord.xy / uResolution;
  vec2 pointerOffset = (uPointer - 0.5) * 0.14;
  float t = uTime * 0.16;

  // Gelombang kain bersih & kaustik air mengalir halus
  vec2 q = vec2(
    fbm(uv * 1.45 + vec2(t * 0.55, -t * 0.35) + pointerOffset),
    fbm(uv * 1.45 + vec2(-t * 0.45, t * 0.5) + vec2(5.2, 1.3))
  );
  float silk = fbm(uv * 1.85 + q * 1.35 + vec2(t * 0.25, t * 0.18));
  float caustic = pow(clamp(1.0 - abs(silk - 0.52) * 3.1, 0.0, 1.0), 2.4);
  float ripple = sin((uv.x * 2.2 + uv.y * 1.6) + silk * 4.5 - t * 2.2) * 0.5 + 0.5;

  vec3 col;
  if (uLightMode > 0.5) {
    // Light Mode: biru palet logo Kilora (#3770EE, #2C62D8, #A5F3FC)
    vec3 skyBase = mix(vec3(0.87, 0.93, 1.0), vec3(0.80, 0.89, 1.0), screenUv.y);
    vec3 logoRoyal = vec3(0.55, 0.74, 0.98);
    vec3 logoIce = vec3(0.647, 0.953, 0.988);
    vec3 iceMist = vec3(0.94, 0.98, 1.0);

    col = mix(skyBase, logoRoyal, smoothstep(0.28, 0.90, silk) * 0.46);
    col = mix(col, logoIce, smoothstep(0.38, 0.95, q.y) * 0.34);
    col = mix(col, iceMist, ripple * 0.28);
    col = mix(col, vec3(0.98, 1.0, 1.0), caustic * 0.50);
  } else {
    // Dark Mode: biru malam tenang (#0F172A) + kaustik biru logo (#235DDF, #3770EE) & #A5F3FC
    vec3 deepNavy = mix(vec3(0.024, 0.047, 0.105), vec3(0.039, 0.086, 0.184), screenUv.y);
    vec3 logoBlue = vec3(0.137, 0.365, 0.875);
    vec3 logoBright = vec3(0.216, 0.439, 0.933);
    vec3 logoIce = vec3(0.647, 0.953, 0.988);

    col = mix(deepNavy, logoBlue, smoothstep(0.32, 0.92, silk) * 0.45);
    col = mix(col, logoBright * 0.55, smoothstep(0.4, 0.95, q.y) * 0.34);
    col = mix(col, logoIce * 0.35, ripple * 0.20);
    col += mix(logoBright, logoIce, q.x) * caustic * 0.32;
  }

  // 18 gelembung sabun transparan melayang perlahan pada berbagai kedalaman
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  for (int i = 0; i < 18; i++) {
    float fi = float(i);
    vec2 seed = hash21(fi + 11.7);
    float depth = mix(0.25, 1.0, seed.y);
    float radius = mix(0.04, 0.145, seed.x * depth);
    float speed = mix(0.035, 0.085, depth);

    float xBase = (seed.x - 0.5) * max(aspect, 1.1) * 1.45;
    float sway = sin(uTime * (0.28 + seed.y * 0.25) + fi * 1.7) * 0.085;
    float yCycle = fract(seed.y + uTime * speed) * 2.5 - 1.25;
    vec2 center = vec2(xBase + sway, yCycle) + pointerOffset * (0.4 + depth * 0.6);

    float blurEdge = mix(0.35, 0.045, depth);
    col = drawBubble(uv, center, radius, blurEdge, fi * 1.3 + uTime * 0.3, col, uLightMode);
  }

  // Vignette tepi yang sangat halus agar fokus tetap di tengah layar
  float vig = smoothstep(1.55, 0.35, length(uv));
  if (uLightMode > 0.5) {
    col = mix(vec3(0.86, 0.94, 1.0), col, mix(0.86, 1.0, vig));
  } else {
    col *= mix(0.76, 1.0, vig);
  }

  fragColor = vec4(col, uOpacity);
}`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl, vsSource, fsSource) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

/**
 * Latar belakang WebGL2 bertema laundry bersih (riak air aqua, kabut kain linen, dan gelembung sabun kaca)
 * yang mendukung Dark Mode, Light Mode, jeda animasi, dan fallback CSS otomatis.
 */
export default function LaundryBackdrop({
  lightMode = false,
  paused = false,
  opacity = 1,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const wakeRef = useRef(null);
  const settingsRef = useRef({ lightMode, paused, opacity });

  useEffect(() => {
    settingsRef.current = { lightMode, paused, opacity };
    wakeRef.current?.();
  });

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const gl = canvas?.getContext('webgl2', {
      alpha: true,
      antialias: true,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    if (!container || !canvas || !gl) return undefined;

    const program = createProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER);
    if (!program) return undefined;

    const buffer = gl.createBuffer();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const locRes = gl.getUniformLocation(program, 'uResolution');
    const locTime = gl.getUniformLocation(program, 'uTime');
    const locLight = gl.getUniformLocation(program, 'uLightMode');
    const locOpacity = gl.getUniformLocation(program, 'uOpacity');
    const locPointer = gl.getUniformLocation(program, 'uPointer');

    const reduceMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    let rafId = 0;
    let simTime = 4.5;
    let lastTs = 0;
    let pointer = [0.5, 0.5];
    let targetPointer = [0.5, 0.5];

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };

    const renderFrame = (now) => {
      rafId = 0;
      const cfg = settingsRef.current;
      const dt = lastTs ? Math.min((now - lastTs) / 1000, 0.05) : 0;
      lastTs = now;

      if (!cfg.paused && !reduceMotion) {
        simTime += dt;
      }

      pointer[0] += (targetPointer[0] - pointer[0]) * 0.06;
      pointer[1] += (targetPointer[1] - pointer[1]) * 0.06;

      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform2f(locRes, canvas.width, canvas.height);
      gl.uniform1f(locTime, simTime);
      gl.uniform1f(locLight, cfg.lightMode ? 1.0 : 0.0);
      gl.uniform1f(locOpacity, Math.max(0, Math.min(1, cfg.opacity)));
      gl.uniform2f(locPointer, pointer[0], pointer[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (!cfg.paused && !reduceMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const scheduleFrame = () => {
      if (!rafId) {
        lastTs = 0;
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    wakeRef.current = scheduleFrame;

    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetPointer = [
        (e.clientX - rect.left) / rect.width,
        1.0 - (e.clientY - rect.top) / rect.height,
      ];
      if (settingsRef.current.paused || reduceMotion) {
        scheduleFrame();
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      resize();
      scheduleFrame();
    });
    resizeObserver.observe(container);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    resize();
    scheduleFrame();

    return () => {
      wakeRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        className="laundry-glass-canvas block h-full w-full"
      />
    </div>
  );
}
