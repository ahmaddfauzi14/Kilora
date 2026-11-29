import * as THREE from 'three';

/**
 * Pakaian prosedural: siluet 2D -> kain dua lapis (depan & belakang) yang menggembung,
 * berkerut, bertekstur (jahitan, kerah, kancing, saku) dan lentur lewat vertex shader.
 * Semua detail dilukis pada tekstur sehingga ikut menekuk bersama kain.
 */

function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ siluet */

// Perintah: ['M', x, y] | ['L', x, y] | ['Q', cx, cy, x, y]
const OUTLINES = {
  tshirt: [
    ['M', -0.4, -0.64], ['Q', 0, -0.7, 0.4, -0.64], ['Q', 0.35, -0.2, 0.39, 0.17],
    ['L', 0.64, 0.02], ['Q', 0.74, 0.12, 0.79, 0.24], ['Q', 0.62, 0.47, 0.4, 0.57],
    ['L', 0.18, 0.64], ['Q', 0, 0.5, -0.18, 0.64], ['L', -0.4, 0.57],
    ['Q', -0.62, 0.47, -0.79, 0.24], ['Q', -0.74, 0.12, -0.64, 0.02],
    ['L', -0.39, 0.17], ['Q', -0.35, -0.2, -0.4, -0.64],
  ],
  shirt: [
    ['M', -0.4, -0.66], ['Q', -0.2, -0.76, 0, -0.7], ['Q', 0.2, -0.76, 0.4, -0.66],
    ['Q', 0.35, -0.2, 0.39, 0.2], ['L', 0.62, -0.5], ['L', 0.8, -0.45],
    ['Q', 0.7, 0.2, 0.52, 0.5], ['L', 0.18, 0.66], ['L', 0, 0.56], ['L', -0.18, 0.66],
    ['L', -0.52, 0.5], ['Q', -0.7, 0.2, -0.8, -0.45], ['L', -0.62, -0.5],
    ['L', -0.39, 0.2], ['Q', -0.35, -0.2, -0.4, -0.66],
  ],
  hoodie: [
    ['M', -0.42, -0.66], ['L', 0.42, -0.66], ['Q', 0.46, -0.2, 0.41, 0.16],
    ['L', 0.66, -0.5], ['L', 0.86, -0.43], ['Q', 0.76, 0.18, 0.54, 0.46],
    ['L', 0.24, 0.57], ['Q', 0.34, 0.86, 0, 0.88], ['Q', -0.34, 0.86, -0.24, 0.57],
    ['L', -0.54, 0.46], ['Q', -0.76, 0.18, -0.86, -0.43], ['L', -0.66, -0.5],
    ['L', -0.41, 0.16], ['Q', -0.46, -0.2, -0.42, -0.66],
  ],
  jeans: [
    ['M', -0.34, 0.72], ['Q', 0, 0.68, 0.34, 0.72], ['Q', 0.44, 0.4, 0.4, 0.1],
    ['L', 0.38, -0.76], ['L', 0.1, -0.76], ['L', 0.02, 0.2], ['Q', 0, 0.26, -0.02, 0.2],
    ['L', -0.1, -0.76], ['L', -0.38, -0.76], ['L', -0.4, 0.1], ['Q', -0.44, 0.4, -0.34, 0.72],
  ],
  dress: [
    ['M', -0.52, -0.74], ['Q', -0.26, -0.86, 0, -0.76], ['Q', 0.26, -0.86, 0.52, -0.74],
    ['Q', 0.32, -0.3, 0.23, 0.14], ['Q', 0.34, 0.34, 0.31, 0.46], ['L', 0.46, 0.4],
    ['L', 0.5, 0.58], ['L', 0.22, 0.7], ['L', 0.14, 0.7], ['Q', 0, 0.42, -0.14, 0.7],
    ['L', -0.22, 0.7], ['L', -0.5, 0.58], ['L', -0.46, 0.4], ['L', -0.31, 0.46],
    ['Q', -0.34, 0.34, -0.23, 0.14], ['Q', -0.32, -0.3, -0.52, -0.74],
  ],
  towel: [
    ['M', -0.46, -0.66], ['Q', -0.2, -0.72, 0, -0.66], ['Q', 0.24, -0.6, 0.46, -0.68],
    ['Q', 0.42, 0, 0.47, 0.66], ['Q', 0.2, 0.72, 0, 0.66], ['Q', -0.22, 0.6, -0.46, 0.68],
    ['Q', -0.42, 0, -0.46, -0.66],
  ],
  sock: [
    ['M', -0.22, 0.62], ['L', 0.14, 0.62], ['L', 0.14, -0.04], ['Q', 0.16, -0.18, 0.32, -0.26],
    ['Q', 0.56, -0.38, 0.45, -0.56], ['Q', 0.32, -0.7, 0.08, -0.56],
    ['Q', -0.26, -0.36, -0.23, -0.04], ['L', -0.22, 0.62],
  ],
};

function outlinePoints(variant) {
  const shape = new THREE.Shape();
  for (const [cmd, ...a] of OUTLINES[variant]) {
    if (cmd === 'M') shape.moveTo(a[0], a[1]);
    else if (cmd === 'L') shape.lineTo(a[0], a[1]);
    else shape.quadraticCurveTo(a[0], a[1], a[2], a[3]);
  }
  return shape.getPoints(8);
}

function pointInPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

function nearestOnPolygon(x, y, poly) {
  let best = Infinity;
  let bx = x;
  let by = y;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j];
    const b = poly[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / len2)) : 0;
    const px = a.x + dx * t;
    const py = a.y + dy * t;
    const d = Math.hypot(x - px, y - py);
    if (d < best) {
      best = d;
      bx = px;
      by = py;
    }
  }
  return { x: bx, y: by, dist: best };
}

/* ---------------------------------------------------------------- geometri */

function makeFolds(rand) {
  const folds = [];
  for (let i = 0; i < 11; i++) {
    const angle = (rand() - 0.5) * 1.9 + (i % 3 === 0 ? Math.PI / 2 : 0);
    folds.push({
      cx: (rand() - 0.5) * 1.0,
      cy: (rand() - 0.5) * 1.2,
      nx: Math.cos(angle),
      ny: Math.sin(angle),
      width: 0.025 + rand() * 0.045,
      length: 0.14 + rand() * 0.26,
      height: (rand() - 0.4) * 0.07,
    });
  }
  return folds;
}

function foldHeight(x, y, folds) {
  let z = Math.sin(x * 3.1 + y * 0.8) * 0.04 + Math.cos(y * 2.7) * 0.03;
  for (const f of folds) {
    const dx = x - f.cx;
    const dy = y - f.cy;
    const across = dx * f.nx + dy * f.ny;
    const along = -dx * f.ny + dy * f.nx;
    z += f.height * Math.exp(-((across / f.width) ** 2) - (along / f.length) ** 2);
  }
  return z;
}

function buildClothGeometry(poly, folds, thickness) {
  const xs = poly.map((p) => p.x);
  const ys = poly.map((p) => p.y);
  const box = {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  };
  box.w = box.maxX - box.minX;
  box.h = box.maxY - box.minY;

  const STEP = 0.027;
  const nx = Math.ceil(box.w / STEP);
  const ny = Math.ceil(box.h / STEP);
  const sx = box.w / nx;
  const sy = box.h / ny;

  const indexOf = new Map();
  const verts = [];
  const vertex = (i, j) => {
    const key = j * (nx + 1) + i;
    let id = indexOf.get(key);
    if (id !== undefined) return id;
    let x = box.minX + i * sx;
    let y = box.minY + j * sy;
    const near = nearestOnPolygon(x, y, poly);
    let dist = near.dist;
    // Titik luar ditarik ke tepi siluet supaya garis pinggir mulus, bukan bergerigi
    if (!pointInPolygon(x, y, poly)) {
      x = near.x;
      y = near.y;
      dist = 0;
    }
    id = verts.length;
    verts.push({ x, y, dist });
    indexOf.set(key, id);
    return id;
  };

  const tris = [];
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      if (!pointInPolygon(box.minX + (i + 0.5) * sx, box.minY + (j + 0.5) * sy, poly)) continue;
      const a = vertex(i, j);
      const b = vertex(i + 1, j);
      const c = vertex(i + 1, j + 1);
      const d = vertex(i, j + 1);
      tris.push(a, b, c, a, c, d);
    }
  }

  const makeSide = (sign) => {
    const pos = new Float32Array(verts.length * 3);
    const uv = new Float32Array(verts.length * 2);
    verts.forEach((v, i) => {
      const puff = thickness * Math.sqrt(Math.min(v.dist / 0.11, 1));
      pos.set([v.x, v.y, foldHeight(v.x, v.y, folds) + sign * puff], i * 3);
      uv.set([(v.x - box.minX) / box.w, (v.y - box.minY) / box.h], i * 2);
    });
    const index = sign > 0 ? tris : [];
    if (sign < 0) {
      for (let t = 0; t < tris.length; t += 3) index.push(tris[t], tris[t + 2], tris[t + 1]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(index);
    geo.computeVertexNormals();
    return geo;
  };

  return { front: makeSide(1), back: makeSide(-1), box };
}

/* ----------------------------------------------------------------- tekstur */

const css = (hex) => `#${hex.toString(16).padStart(6, '0')}`;

function shade(hex, amount) {
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color(amount < 0 ? 0x000000 : 0xffffff), Math.abs(amount));
  return `#${c.getHexString()}`;
}

function paintFabricBase(ctx, size, color, variant, rand) {
  ctx.fillStyle = css(color);
  ctx.fillRect(0, 0, size, size);

  // Bayangan lipatan lembut
  for (let i = 0; i < 26; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 30 + rand() * 80;
    const light = rand() > 0.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rand() - 0.5) * 2.4);
    ctx.scale(0.22 + rand() * 0.2, 1);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, light ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.16)');
    g.addColorStop(1, light ? 'rgba(255,255,255,0)' : 'rgba(15,23,42,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();
  }

  // Serat kain
  const grains = variant === 'towel' ? 14000 : 5000;
  for (let i = 0; i < grains; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.11)';
    if (variant === 'jeans') {
      ctx.fillRect(x, y, 1, 4); // alur twill denim
    } else {
      ctx.fillRect(x, y, variant === 'towel' ? 2.5 : 1.4, variant === 'towel' ? 2.5 : 1.4);
    }
  }
}

function paintDetails(ctx, size, variant, color, accent, poly, box) {
  const X = (x) => ((x - box.minX) / box.w) * size;
  const Y = (y) => ((box.maxY - y) / box.h) * size;

  const path = (pts, closed = false) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
    if (closed) ctx.closePath();
  };
  const curve = (x0, y0, cx, cy, x1, y1) => {
    ctx.beginPath();
    ctx.moveTo(X(x0), Y(y0));
    ctx.quadraticCurveTo(X(cx), Y(cy), X(x1), Y(y1));
  };
  const stroke = (style, width, dash = []) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.setLineDash([]);
  };
  // Jahitan: garis gelap tipis + benang putus-putus
  const seam = (pts, thread = shade(color, 0.45)) => {
    path(pts);
    stroke(shade(color, -0.35), 3);
    ctx.save();
    ctx.translate(0, 4);
    path(pts);
    stroke(thread, 1.6, [5, 4]);
    ctx.restore();
  };
  const button = (x, y) => {
    ctx.beginPath();
    ctx.arc(X(x), Y(y), 7, 0, Math.PI * 2);
    ctx.fillStyle = css(accent);
    ctx.fill();
    stroke('rgba(15,23,42,0.45)', 2);
    ctx.fillStyle = 'rgba(15,23,42,0.6)';
    ctx.fillRect(X(x) - 3, Y(y) - 1, 2, 2);
    ctx.fillRect(X(x) + 1, Y(y) - 1, 2, 2);
  };

  // Jahitan keliling mengikuti tepi siluet
  const outline = poly.map((p) => [p.x, p.y]);
  path(outline, true);
  stroke(shade(color, -0.28), 16);
  path(outline, true);
  stroke(shade(color, 0.3), 12, [1, 0]);
  path(outline, true);
  stroke(css(color), 9);
  path(outline, true);
  stroke(shade(color, 0.5), 2, [6, 5]);

  const neckline = (topY, depthY, halfW) => {
    // Rongga dalam leher (memberi kesan pakaian berongga)
    ctx.beginPath();
    ctx.moveTo(X(-halfW), Y(topY));
    ctx.quadraticCurveTo(X(0), Y(depthY), X(halfW), Y(topY));
    ctx.quadraticCurveTo(X(0), Y(topY + 0.03), X(-halfW), Y(topY));
    ctx.fillStyle = shade(color, -0.55);
    ctx.fill();
    curve(-halfW, topY, 0, depthY, halfW, topY);
    stroke(css(accent), 15);
    curve(-halfW, topY, 0, depthY, halfW, topY);
    stroke('rgba(15,23,42,0.25)', 15, [2, 5]);
  };

  if (variant === 'tshirt') {
    neckline(0.64, 0.4, 0.18);
    seam([[0.4, 0.55], [0.39, 0.17]]);
    seam([[-0.4, 0.55], [-0.39, 0.17]]);
    seam([[0.6, 0.07], [0.74, 0.28]]);
    seam([[-0.6, 0.07], [-0.74, 0.28]]);
    seam([[-0.4, -0.57], [0, -0.62], [0.4, -0.57]]);
    // Saku dada
    path([[0.07, 0.24], [0.27, 0.24], [0.27, 0.05], [0.17, 0.01], [0.07, 0.05]], true);
    ctx.fillStyle = shade(color, -0.08);
    ctx.fill();
    seam([[0.07, 0.24], [0.07, 0.05], [0.17, 0.01], [0.27, 0.05], [0.27, 0.24], [0.07, 0.24]]);
  } else if (variant === 'shirt') {
    seam([[-0.045, 0.54], [-0.045, -0.7]]);
    seam([[0.045, 0.54], [0.045, -0.7]]);
    seam([[0.4, 0.55], [0.39, 0.2]]);
    seam([[-0.4, 0.55], [-0.39, 0.2]]);
    seam([[0.62, -0.38], [0.79, -0.33]]);
    seam([[-0.62, -0.38], [-0.79, -0.33]]);
    seam([[0.1, 0.28], [0.1, 0.09], [0.28, 0.09], [0.28, 0.28], [0.1, 0.28]]);
    // Kerah berlipat
    for (const s of [-1, 1]) {
      path([[0, 0.55], [s * 0.19, 0.68], [s * 0.27, 0.52], [s * 0.1, 0.4]], true);
      ctx.fillStyle = shade(color, 0.22);
      ctx.fill();
      stroke(shade(color, -0.4), 3);
    }
    for (let b = 0; b < 6; b++) button(0, 0.34 - b * 0.18);
  } else if (variant === 'hoodie') {
    ctx.beginPath();
    ctx.moveTo(X(-0.17), Y(0.58));
    ctx.quadraticCurveTo(X(-0.25), Y(0.81), X(0), Y(0.81));
    ctx.quadraticCurveTo(X(0.25), Y(0.81), X(0.17), Y(0.58));
    ctx.quadraticCurveTo(X(0), Y(0.34), X(-0.17), Y(0.58));
    ctx.fillStyle = shade(color, -0.5);
    ctx.fill();
    stroke(shade(color, 0.18), 12);
    for (const s of [-1, 1]) {
      curve(s * 0.07, 0.47, s * 0.12, 0.24, s * 0.08, 0.04);
      stroke(css(accent), 7);
      path([[s * 0.08, 0.05], [s * 0.08, -0.01]]);
      stroke(shade(accent, -0.35), 11);
      seam([[s * 0.4, 0.5], [s * 0.41, 0.16]]);
    }
    path([[-0.17, -0.18], [0.17, -0.18], [0.3, -0.46], [-0.3, -0.46]], true);
    ctx.fillStyle = shade(color, -0.1);
    ctx.fill();
    seam([[-0.17, -0.18], [0.17, -0.18], [0.3, -0.46], [-0.3, -0.46], [-0.17, -0.18]]);
    // Rib bawah
    for (let x = -0.4; x <= 0.4; x += 0.022) {
      path([[x, -0.56], [x, -0.65]]);
      stroke(shade(color, -0.25), 3);
    }
    seam([[-0.41, -0.55], [0.41, -0.55]]);
  } else if (variant === 'jeans') {
    const thread = '#e8a43c';
    seam([[-0.35, 0.62], [0, 0.58], [0.35, 0.62]], thread);
    seam([[0, 0.58], [0, 0.26]], thread);
    seam([[0, 0.42], [0.07, 0.36], [0.06, 0.58]], thread);
    for (const s of [-1, 1]) {
      seam([[s * 0.36, 0.45], [s * 0.2, 0.42], [s * 0.13, 0.58]], thread);
      seam([[s * 0.39, 0.1], [s * 0.37, -0.68]], thread);
      seam([[s * 0.38, -0.69], [s * 0.11, -0.69]], thread);
      // Efek pudar pada paha
      const g = ctx.createRadialGradient(X(s * 0.21), Y(0.02), 0, X(s * 0.21), Y(0.02), 80);
      g.addColorStop(0, 'rgba(255,255,255,0.28)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }
    button(0, 0.64);
  } else if (variant === 'dress') {
    neckline(0.7, 0.42, 0.14);
    seam([[-0.23, 0.16], [0, 0.12], [0.23, 0.16]]);
    path([[-0.23, 0.14], [0, 0.1], [0.23, 0.14]]);
    stroke(css(accent), 22);
    for (let i = -3; i <= 3; i++) {
      path([[i * 0.05, 0.08], [i * 0.13, -0.74]]);
      stroke(i % 2 ? shade(color, -0.2) : shade(color, 0.16), 7);
    }
  } else if (variant === 'towel') {
    for (const y of [0.45, 0.36, -0.36, -0.45]) {
      path([[-0.5, y], [0.5, y]]);
      stroke(css(accent), Math.abs(y) > 0.4 ? 22 : 9);
    }
  } else if (variant === 'sock') {
    for (let i = 0; i < 3; i++) {
      path([[-0.26, 0.4 - i * 0.12], [0.18, 0.4 - i * 0.12]]);
      stroke(css(accent), 20);
    }
    for (let x = -0.22; x <= 0.14; x += 0.03) {
      path([[x, 0.62], [x, 0.5]]);
      stroke(shade(color, -0.22), 5);
    }
    // Tumit & ujung jari
    for (const [x, y, r] of [[-0.16, -0.32, 0.15], [0.44, -0.5, 0.17]]) {
      ctx.beginPath();
      ctx.arc(X(x), Y(y), (r / box.w) * size, 0, Math.PI * 2);
      ctx.fillStyle = css(accent);
      ctx.fill();
    }
  }
}

function makeCanvasTexture(size, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  paint(canvas.getContext('2d'));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Tekstur anyaman kain untuk bump map. */
export function createFabricBumpTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const checker = ((x + y) / 4) % 2 === 0;
      ctx.fillStyle = checker ? '#a0a0a0' : '#606060';
      ctx.fillRect(x, y, 2, 2);
      ctx.fillStyle = checker ? '#6a6a6a' : '#969696';
      ctx.fillRect(x + 2, y + 2, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 7);
  return tex;
}

/* ------------------------------------------------------------ kain lentur */

const CLOTH_PARS = /* glsl */ `
uniform float uTime;
uniform float uAmp;
uniform float uSpeed;
uniform float uCurl;
uniform float uTwist;
uniform float uPhase;

vec3 clothDeform(vec3 p) {
  float t = uTime * uSpeed;
  float sleeve = smoothstep(0.28, 0.8, abs(p.x));
  float hem = clamp((0.25 - p.y) / 0.95, 0.0, 1.0);
  float freedom = 0.3 + sleeve * 1.1 + hem * 0.85;
  vec3 q = p;
  q.z += (sin(p.y * 4.4 - t + uPhase + p.x * 1.8) * 0.65
        + sin(p.x * 6.3 + t * 1.37 + uPhase * 2.0 - p.y * 2.2) * 0.35) * uAmp * freedom;
  q.y += sleeve * sin(t * 0.85 + uPhase + p.x * 3.1) * uAmp * 1.5;
  q.x += hem * sin(t * 0.65 + p.y * 3.4 + uPhase) * uAmp;
  q.z += uCurl * (p.x * p.x * (0.8 + 0.3 * sin(t * 0.31 + uPhase))
        + p.y * p.y * 0.55 * sin(t * 0.43 + uPhase * 1.7));
  float a = p.y * uTwist * sin(t * 0.37 + uPhase);
  float c = cos(a);
  float s = sin(a);
  q.xz = vec2(c * q.x + s * q.z, -s * q.x + c * q.z);
  return q;
}
`;

const CLOTH_NORMAL = /* glsl */ `
vec3 baseNormal = normalize(normal);
vec3 tanA = normalize(cross(baseNormal, abs(baseNormal.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
vec3 tanB = cross(baseNormal, tanA);
vec3 defP = clothDeform(position);
vec3 objectNormal = normalize(cross(
  clothDeform(position + tanA * 0.01) - defP,
  clothDeform(position + tanB * 0.01) - defP
));
`;

function createClothMaterial(map, color, fabricBump, uniforms, fade) {
  const mat = new THREE.MeshPhysicalMaterial({
    map,
    bumpMap: fabricBump,
    bumpScale: 0.9,
    roughness: 0.84,
    metalness: 0,
    sheen: 0.5,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.5),
    envMapIntensity: 0.55,
    side: THREE.DoubleSide,
    transparent: fade,
  });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${CLOTH_PARS}`)
      .replace('#include <beginnormal_vertex>', CLOTH_NORMAL)
      .replace('#include <begin_vertex>', 'vec3 transformed = defP;');
  };
  mat.customProgramCacheKey = () => 'kilora-cloth';
  return mat;
}

/**
 * Satu helai pakaian lentur. `uniforms` dianimasikan dari loop render.
 * variant: tshirt | shirt | hoodie | jeans | dress | towel | sock
 */
export function buildGarment({ variant, color, accent, fabricBump, seed = 1, fade = false, textureSize = 512 }) {
  const rand = seededRandom(seed * 7919);
  const poly = outlinePoints(variant);
  const thickness = variant === 'towel' ? 0.035 : variant === 'hoodie' ? 0.085 : 0.062;
  const { front, back, box } = buildClothGeometry(poly, makeFolds(rand), thickness);

  const paintSide = (withDetails) =>
    makeCanvasTexture(textureSize, (ctx) => {
      const size = 512;
      ctx.scale(textureSize / size, textureSize / size);
      paintFabricBase(ctx, size, color, variant, seededRandom(seed * 31));
      if (withDetails) paintDetails(ctx, size, variant, color, accent, poly, box);
    });

  const uniforms = {
    uTime: { value: 0 },
    uAmp: { value: 0.045 },
    uSpeed: { value: 3.2 },
    uCurl: { value: 0.12 },
    uTwist: { value: 0.22 },
    uPhase: { value: seed * 1.7 },
  };

  const materials = [
    createClothMaterial(paintSide(true), color, fabricBump, uniforms, fade),
    createClothMaterial(paintSide(false), color, fabricBump, uniforms, fade),
  ];

  const holder = new THREE.Group();
  [front, back].forEach((geo, i) => {
    const mesh = new THREE.Mesh(geo, materials[i]);
    mesh.frustumCulled = false; // posisi vertex diubah di shader
    holder.add(mesh);
  });

  return { holder, uniforms, materials };
}

/* -------------------------------------------------------- pakaian terlipat */

/**
 * Helai pakaian terlipat: kotak empuk bertepi bulat, permukaan sedikit kendur & berkerut,
 * dengan celah lipatan di sisi depan.
 */
export function buildFoldedGarment({ color, accent, width, height, depth, seed, fabricBump, collar = false }) {
  const rand = seededRandom(seed * 101);
  const geo = new THREE.BoxGeometry(width, height, depth, 64, 16, 48);
  const pos = geo.attributes.position;
  const radius = height * 0.48;
  const inner = new THREE.Vector3(width / 2 - radius, height / 2 - radius, depth / 2 - radius);
  const v = new THREE.Vector3();
  const core = new THREE.Vector3();
  const phase = rand() * 6;

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    core.copy(v).clamp(inner.clone().negate(), inner);
    v.sub(core);
    if (v.lengthSq() > 0) v.setLength(radius);
    v.add(core);

    const u = v.x / (width / 2);
    const w = v.z / (depth / 2);
    // Celah antar lapisan lipatan di sisi depan & samping
    const edge = Math.max(Math.abs(u), Math.abs(w));
    if (edge > 0.86) {
      const crease = Math.exp(-((v.y / (height * 0.08)) ** 2));
      v.x *= 1 - crease * 0.025;
      v.z *= 1 - crease * 0.045;
    }
    v.y +=
      Math.sin(v.x * 7 + phase) * Math.sin(v.z * 5 + phase * 2) * 0.012 +
      Math.sin(v.x * 17 + v.z * 9 + phase) * 0.004 -
      Math.abs(u) ** 4 * 0.025;
    v.z += Math.sin(v.x * 5.5 + phase) * 0.018;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();

  const paint = (details) =>
    makeCanvasTexture(512, (ctx) => {
      paintFabricBase(ctx, 512, color, 'tshirt', seededRandom(seed * 13));
      if (!details) return;
      ctx.strokeStyle = shade(color, -0.22);
      ctx.lineWidth = 5;
      for (const x of [105, 407]) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + (x < 256 ? 18 : -18), 512);
        ctx.stroke();
      }
      if (!collar) return;
      ctx.fillStyle = shade(color, -0.45);
      ctx.beginPath();
      ctx.ellipse(256, 96, 74, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(256, 118);
        ctx.lineTo(256 + s * 84, 62);
        ctx.lineTo(256 + s * 108, 140);
        ctx.lineTo(256 + s * 30, 182);
        ctx.closePath();
        ctx.fillStyle = shade(color, -0.04);
        ctx.fill();
        ctx.strokeStyle = shade(color, -0.35);
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.strokeStyle = shade(color, -0.25);
      ctx.beginPath();
      ctx.moveTo(256, 130);
      ctx.lineTo(256, 512);
      ctx.stroke();
      ctx.fillStyle = css(accent);
      for (let y = 168; y < 500; y += 74) {
        ctx.beginPath();
        ctx.arc(256, y, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    });

  const material = (details) =>
    new THREE.MeshPhysicalMaterial({
      map: paint(details),
      bumpMap: fabricBump,
      bumpScale: 0.9,
      roughness: 0.85,
      sheen: 0.45,
      sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.5),
      envMapIntensity: 0.55,
    });

  const side = material(false);
  const top = material(true);
  // Urutan grup BoxGeometry: +x, -x, +y, -y, +z, -z
  const mesh = new THREE.Mesh(geo, [side, side, top, side, side, side]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
