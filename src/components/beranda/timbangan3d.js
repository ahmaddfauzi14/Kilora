import * as THREE from 'three';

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

const css = (hex) => `#${hex.toString(16).padStart(6, '0')}`;

function shade(hex, amount) {
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color(amount < 0 ? 0x000000 : 0xffffff), Math.abs(amount));
  return `#${c.getHexString()}`;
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

function paintFabricBase(ctx, size, color, rand) {
  ctx.fillStyle = css(color);
  ctx.fillRect(0, 0, size, size);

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

  for (let i = 0; i < 5000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.11)';
    ctx.fillRect(x, y, 1.4, 1.4);
  }
}

/**
 * Environment studio kontras tinggi agar permukaan logam timbangan menampilkan pantulan realistis.
 */
export function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xdbeafe);

  const panels = [
    [16, 12, 0xffffff, [0, 9, 1], [Math.PI / 2, 0, 0]],
    [8, 12, 0xffffff, [9, 2.5, 3], [0, -Math.PI / 2.2, 0]],
    [9, 10, 0xbfdbfe, [-9, 3.5, 2], [0, Math.PI / 2.2, 0]],
    [4, 14, 0x334155, [-8.5, -1, -3], [0, Math.PI / 2.8, 0]],
    [4, 14, 0x475569, [8.5, -1, -3], [0, -Math.PI / 2.8, 0]],
    [10, 3.2, 0xffffff, [0, 4.5, 9], [0, Math.PI, 0]],
    [18, 18, 0xf1f5f9, [0, -7, 0], [-Math.PI / 2, 0, 0]],
  ];

  const disposables = panels.map(([w, h, color, pos, rot]) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    envScene.add(mesh);
    return { geo, mat };
  });

  const target = pmrem.fromScene(envScene, 0.03);
  pmrem.dispose();
  for (const d of disposables) {
    d.geo.dispose();
    d.mat.dispose();
  }
  return target.texture;
}

/** Tekstur anyaman kain untuk bump map pakaian terlipat. */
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

/** Helai pakaian terlipat bertepi bulat untuk tumpukan di atas timbangan 3D. */
export function buildFoldedGarment({ color, accent, width, height, depth, seed, fabricBump, collar = false }) {
  const rand = seededRandom(seed * 101);
  const geo = new THREE.BoxGeometry(width, height, depth, 64, 16, 48);
  const pos = geo.attributes.position;
  const radius = height * 0.48;
  const inner = new THREE.Vector3(width / 2 - radius, height / 2 - radius, depth / 2 - radius);
  const negInner = inner.clone().negate();
  const v = new THREE.Vector3();
  const core = new THREE.Vector3();
  const phase = rand() * 6;

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    core.copy(v).clamp(negInner, inner);
    v.sub(core);
    if (v.lengthSq() > 0) v.setLength(radius);
    v.add(core);

    const u = v.x / (width / 2);
    const w = v.z / (depth / 2);
    if (Math.max(Math.abs(u), Math.abs(w)) > 0.86) {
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
      paintFabricBase(ctx, 512, color, seededRandom(seed * 13));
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
  const mesh = new THREE.Mesh(geo, [side, side, top, side, side, side]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
