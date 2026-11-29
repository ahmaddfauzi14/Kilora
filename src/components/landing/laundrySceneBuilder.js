import * as THREE from 'three';
import {
  buildFoldedGarment,
  buildGarment,
  createFabricBumpTexture,
} from '@/components/landing/garmentBuilder';

/**
 * Environment studio kontras tinggi (softbox putih + negative-fill gelap lembut)
 * agar permukaan logam silver & krom menampilkan pantulan realistis dan tidak datar.
 */
export function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xdbeafe);

  const addPanel = (w, h, color, pos, rot) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    envScene.add(mesh);
    return { geo, mat };
  };

  const disposables = [
    // Softbox atas terang (highlight utama pada bevel atas mesin silver)
    addPanel(16, 12, 0xffffff, [0, 9, 1], [Math.PI / 2, 0, 0]),
    // Softbox samping kanan terang (memberi kilau metalik tajam di sisi kanan)
    addPanel(8, 12, 0xffffff, [9, 2.5, 3], [0, -Math.PI / 2.2, 0]),
    // Softbox biru es lembut kiri atas
    addPanel(9, 10, 0xbfdbfe, [-9, 3.5, 2], [0, Math.PI / 2.2, 0]),
    // Strip negative-fill gelap di tepi samping (kunci kontras logam silver nyata!)
    addPanel(4, 14, 0x334155, [-8.5, -1, -3], [0, Math.PI / 2.8, 0]),
    addPanel(4, 14, 0x475569, [8.5, -1, -3], [0, -Math.PI / 2.8, 0]),
    // Strip fill depan atas
    addPanel(10, 3.2, 0xffffff, [0, 4.5, 9], [0, Math.PI, 0]),
    // Lantai pantulan terang
    addPanel(18, 18, 0xf1f5f9, [0, -7, 0], [-Math.PI / 2, 0, 0]),
  ];

  const target = pmrem.fromScene(envScene, 0.03);
  pmrem.dispose();
  for (const d of disposables) {
    d.geo.dispose();
    d.mat.dispose();
  }
  return target.texture;
}

/**
 * Tekstur logam brushed silver (albedo + bump + roughness) untuk bodi mesin cuci nyata.
 */
function createBrushedSilverTextures() {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  // Gradasi perak halus anodized aluminium
  const baseGrad = cCtx.createLinearGradient(0, 0, size, size);
  baseGrad.addColorStop(0, '#dde3eb');
  baseGrad.addColorStop(0.45, '#c7d0dc');
  baseGrad.addColorStop(0.75, '#d8dfe8');
  baseGrad.addColorStop(1, '#bcc6d4');
  cCtx.fillStyle = baseGrad;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Guratan halus horizontal khas brushed stainless / silver metal
  for (let i = 0; i < 1600; i++) {
    const y = Math.random() * size;
    const x = Math.random() * size;
    const len = 45 + Math.random() * 190;
    const alpha = 0.03 + Math.random() * 0.06;
    const bright = Math.random() > 0.5;
    cCtx.strokeStyle = bright
      ? `rgba(255,255,255,${alpha})`
      : `rgba(71,85,105,${alpha * 0.85})`;
    cCtx.lineWidth = 0.7 + Math.random() * 0.9;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    cCtx.lineTo(x + len, y);
    cCtx.stroke();

    bCtx.strokeStyle = bright
      ? `rgba(215,215,215,${alpha * 1.4})`
      : `rgba(45,45,45,${alpha * 1.4})`;
    bCtx.lineWidth = 1;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + len, y);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * Tekstur panel kontrol digital LED modern (menampilkan waktu, RPM, dan indikator biru).
 */
function createLedDisplayTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 200;
  const ctx = canvas.getContext('2d');

  // Kaca akrilik gelap glossy
  const bg = ctx.createLinearGradient(0, 0, 512, 200);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(1, '#1e293b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 200);

  // Border lembut biru es
  ctx.strokeStyle = 'rgba(96, 165, 250, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 184);

  // Angka digital timer
  ctx.fillStyle = '#93c5fd';
  ctx.font = 'bold 74px monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText('00:42', 36, 94);

  // Info RPM & Suhu
  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('1400 RPM', 310, 68);
  ctx.fillStyle = '#60a5fa';
  ctx.font = '600 22px sans-serif';
  ctx.fillText('ECO FRESH', 310, 114);

  // Bar progres LED biru menyala
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i < 4 ? '#3b82f6' : '#334155';
    ctx.fillRect(38 + i * 74, 152, 58, 12);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Tekstur drum stainless steel berlubang untuk efek putaran realistis.
 */
function createDrumTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#cbd5e1');
  grad.addColorStop(0.5, '#f8fafc');
  grad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Lubang-lubang mikro stainless drum
  for (let y = 14; y < 256; y += 22) {
    for (let x = 14; x < 512; x += 22) {
      const ox = x + ((y / 22) % 2) * 11;
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(ox, y, 4.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 1);
  return texture;
}

/**
 * Tekstur bayangan kontak lembut di lantai di bawah mesin cuci.
 */
export function createContactShadowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 16, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(30, 58, 138, 0.34)');
  grad.addColorStop(0.55, 'rgba(30, 58, 138, 0.12)');
  grad.addColorStop(1, 'rgba(30, 58, 138, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Bentuk persegi panjang bersudut membulat untuk bodi mesin cuci & pakaian lipat.
 */
function createRoundedRectShape(width, height, radius) {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  s.moveTo(x + r, y);
  s.lineTo(x + width - r, y);
  s.quadraticCurveTo(x + width, y, x + width, y + r);
  s.lineTo(x + width, y + height - r);
  s.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  s.lineTo(x + r, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/**
 * Membangun model 3D mesin cuci front-loading warna SILVER METALIK NYATA (brushed stainless silver)
 * dengan detail laci, panel LED digital, dial krom, pintu kaca cembung gelap, dan drum berputar.
 */
export function buildWashingMachine() {
  const root = new THREE.Group();
  const { map: silverMap, bumpMap: silverBump } = createBrushedSilverTextures();
  const ledTex = createLedDisplayTexture();

  // Material utama bodi brushed silver metalik nyata
  const brushedSilverMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9e0e8,
    map: silverMap,
    bumpMap: silverBump,
    bumpScale: 0.004,
    metalness: 0.84,
    roughness: 0.28,
    clearcoat: 0.35,
    clearcoatRoughness: 0.22,
  });

  // Material panel muka perak sedikit lebih terang
  const frontSilverMat = new THREE.MeshPhysicalMaterial({
    color: 0xe4e9f0,
    map: silverMap,
    bumpMap: silverBump,
    bumpScale: 0.003,
    metalness: 0.8,
    roughness: 0.25,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
  });

  // Material krom mengilap untuk bezel pintu & dial
  const polishedChromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    metalness: 0.96,
    roughness: 0.09,
  });

  // Material titanium gelap untuk bingkai pintu & aksen mekanis
  const darkTitaniumMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.65,
    roughness: 0.28,
  });

  const blueAccentMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    emissive: 0x2563eb,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.2,
  });

  // 1. Bodi utama kabinet silver metalik dengan bevel halus
  const bodyShape = createRoundedRectShape(1.96, 2.42, 0.14);
  const doorHole = new THREE.Path();
  doorHole.absarc(0, -0.16, 0.65, 0, Math.PI * 2, true); // bevel mengecilkan lubang jadi ~0.59
  bodyShape.holes.push(doorHole);
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.54,
    curveSegments: 40,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 6,
  });
  bodyGeo.center();
  const bodyMesh = new THREE.Mesh(bodyGeo, brushedSilverMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  root.add(bodyMesh);

  // Pelat belakang penutup lubang tembus
  const backPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.1), brushedSilverMat);
  backPlate.rotation.y = Math.PI;
  backPlate.position.set(0, 0, -0.845);
  root.add(backPlate);

  // Pelat atas (top lid) silver sedikit terpisah seperti mesin cuci asli
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.06, 1.62), frontSilverMat);
  topCap.position.set(0, 1.26, 0);
  root.add(topCap);

  // Garis seam tipis pemisah panel kontrol atas
  const seamLine = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.018, 0.04), darkTitaniumMat);
  seamLine.position.set(0, 0.72, 0.845);
  root.add(seamLine);

  // Garis aksen cahaya biru halus di bawah panel kontrol
  const accentStrip = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.014, 0.03), blueAccentMat);
  accentStrip.position.set(0, 0.7, 0.855);
  root.add(accentStrip);

  // 2. Panel Kontrol Atas (laci deterjen + dial krom + layar LED digital)
  const topFascia = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.48, 0.09), frontSilverMat);
  topFascia.position.set(0, 0.98, 0.82);
  root.add(topFascia);

  // Laci deterjen di kiri atas dengan pegangan krom
  const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.05), brushedSilverMat);
  drawer.position.set(-0.6, 0.98, 0.86);
  root.add(drawer);
  const drawerTrim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.028, 0.03), polishedChromeMat);
  drawerTrim.position.set(-0.6, 0.88, 0.89);
  root.add(drawerTrim);

  // Dial pemutar program di tengah (ring cahaya biru + kenop krom bergerigi)
  const dialGroup = new THREE.Group();
  dialGroup.position.set(0, 0.98, 0.875);
  const dialBase = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.135, 0.04, 36), darkTitaniumMat);
  dialBase.rotation.x = Math.PI / 2;
  dialGroup.add(dialBase);
  const dialRing = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.014, 16, 40), blueAccentMat);
  dialRing.position.z = 0.015;
  dialGroup.add(dialRing);
  const dialKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.112, 0.085, 36), polishedChromeMat);
  dialKnob.rotation.x = Math.PI / 2;
  dialKnob.position.z = 0.04;
  dialGroup.add(dialKnob);
  const dialMarker = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.05, 0.02), blueAccentMat);
  dialMarker.position.set(0, 0.055, 0.082);
  dialGroup.add(dialMarker);
  root.add(dialGroup);

  // Layar LED digital gelap glossy di kanan atas
  const ledFrame = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.28, 0.04), darkTitaniumMat);
  ledFrame.position.set(0.56, 0.98, 0.865);
  root.add(ledFrame);
  const ledFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.61, 0.23),
    new THREE.MeshBasicMaterial({ map: ledTex })
  );
  ledFace.position.set(0.56, 0.98, 0.887);
  root.add(ledFace);

  // Kaki penyangga karet gelap
  const footGeo = new THREE.CylinderGeometry(0.095, 0.11, 0.1, 20);
  const footMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75 });
  const footPositions = [
    [-0.78, -1.31, 0.56],
    [0.78, -1.31, 0.56],
    [-0.78, -1.31, -0.56],
    [0.78, -1.31, -0.56],
  ];
  for (const [fx, fy, fz] of footPositions) {
    const foot = new THREE.Mesh(footGeo, footMat);
    foot.position.set(fx, fy, fz);
    root.add(foot);
  }

  // 3. Pintu Porthole Modern (outer dark smoked ring + chrome rim + gasket + convex glass)
  const doorCenterY = -0.16;
  const doorZ = 0.84;

  // Ring luar titanium gelap elegan (seperti LG/Samsung silver modern)
  const outerBezel = new THREE.Mesh(new THREE.TorusGeometry(0.71, 0.07, 24, 64), darkTitaniumMat);
  outerBezel.position.set(0, doorCenterY, doorZ + 0.035);
  root.add(outerBezel);

  // Ring aksen krom mengilap
  const chromeRim = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.032, 20, 64), polishedChromeMat);
  chromeRim.position.set(0, doorCenterY, doorZ + 0.068);
  root.add(chromeRim);

  // Handle pintu & engsel krom di sisi kiri/kanan
  const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.06), polishedChromeMat);
  doorHandle.position.set(0.71, doorCenterY, doorZ + 0.06);
  root.add(doorHandle);
  const doorHinge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.22, 0.05), darkTitaniumMat);
  doorHinge.position.set(-0.73, doorCenterY, doorZ + 0.04);
  root.add(doorHinge);

  // Karet gasket dalam gelap
  const gasket = new THREE.Mesh(
    new THREE.TorusGeometry(0.585, 0.045, 18, 48),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 })
  );
  gasket.position.set(0, doorCenterY, doorZ - 0.01);
  root.add(gasket);

  // Latar dalam drum gelap metalik
  const cavityBack = new THREE.Mesh(
    new THREE.CircleGeometry(0.58, 48),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.65 })
  );
  cavityBack.position.set(0, doorCenterY, doorZ - 0.56);
  root.add(cavityBack);

  // Drum stainless steel berputar di dalam
  const drumGroup = new THREE.Group();
  drumGroup.position.set(0, doorCenterY, doorZ - 0.26);

  const drumTex = createDrumTexture();
  const drumWall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 0.62, 48, 1, true),
    new THREE.MeshStandardMaterial({
      map: drumTex,
      metalness: 0.88,
      roughness: 0.22,
      side: THREE.BackSide,
    })
  );
  drumWall.rotation.x = Math.PI / 2;
  drumGroup.add(drumWall);

  // 3 pengaduk (lifter) stainless
  const lifterGeo = new THREE.BoxGeometry(0.075, 0.1, 0.52);
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2;
    const lifter = new THREE.Mesh(lifterGeo, polishedChromeMat);
    lifter.position.set(Math.cos(angle) * 0.5, Math.sin(angle) * 0.5, 0);
    lifter.rotation.z = angle;
    drumGroup.add(lifter);
  }

  root.add(drumGroup);

  // Pakaian di dalam drum: grup terpisah supaya berputar lebih pelan daripada drum
  // (bentuknya tetap terbaca) dan tiap helai terguling & menekuk sendiri-sendiri
  const fabricBump = createFabricBumpTexture();
  const laundryGroup = new THREE.Group();
  laundryGroup.position.copy(drumGroup.position);
  const drumConfigs = [
    { variant: 'tshirt', color: 0xdc2626, accent: 0xfecaca },
    { variant: 'jeans', color: 0x31558c, accent: 0xd6a35c },
    { variant: 'sock', color: 0xf1f5f9, accent: 0x2563eb },
    { variant: 'shirt', color: 0xf8fafc, accent: 0x3b82f6 },
    { variant: 'towel', color: 0xf59e0b, accent: 0xfff7ed },
    { variant: 'dress', color: 0x8b5cf6, accent: 0xede9fe },
    { variant: 'hoodie', color: 0x059669, accent: 0xd1fae5 },
    { variant: 'sock', color: 0xec4899, accent: 0xfce7f3 },
  ];
  const drumClothes = drumConfigs.map((cfg, i) => {
    const garment = buildGarment({ ...cfg, fabricBump, seed: 20 + i, textureSize: 256 });
    garment.uniforms.uCurl.value = 0.34;
    garment.uniforms.uTwist.value = 0.7;
    garment.uniforms.uAmp.value = 0.07;
    garment.holder.scale.setScalar(cfg.variant === 'sock' ? 0.26 : 0.36);
    laundryGroup.add(garment.holder);
    return { ...garment, index: i, offset: (i / drumConfigs.length) * Math.PI * 2 };
  });
  root.add(laundryGroup);

  // Lampu putih di dalam drum agar warna & lipatan kain terbaca
  const drumLight = new THREE.PointLight(0xffffff, 0.4, 1.8, 1);
  drumLight.position.set(0.15, doorCenterY + 0.3, doorZ + 0.05);
  root.add(drumLight);

  // Kaca cembung transparan dengan sedikit tint biru es realistis
  const glassDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.61, 40, 22, 0, Math.PI * 2, 0, Math.PI * 0.36),
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      roughness: 0.04,
      metalness: 0.04,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
    })
  );
  glassDome.rotation.x = Math.PI / 2;
  glassDome.position.set(0, doorCenterY, doorZ - 0.36);
  root.add(glassDome);

  // Cahaya energi biru-putih di dalam drum
  const coreLight = new THREE.PointLight(0x60a5fa, 0.5, 14);
  coreLight.position.set(0, doorCenterY, doorZ + 0.18);
  root.add(coreLight);

  const coreGlowMat = new THREE.MeshBasicMaterial({
    color: 0xbfdbfe,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreGlowDisk = new THREE.Mesh(new THREE.CircleGeometry(0.58, 36), coreGlowMat);
  coreGlowDisk.position.set(0, doorCenterY, doorZ + 0.12);
  root.add(coreGlowDisk);

  return {
    root,
    drumGroup,
    drumClothes,
    fabricBump,
    coreLight,
    coreGlowMat,
    dialGroup,
  };
}

/**
 * Membangun 8 pakaian 3D berwarna variatif untuk dilempar-lempar ke atas di sisi kiri & kanan
 * bersamaan dengan munculnya mesin cuci silver di scroll kedua.
 */
export function buildFlyingClothes() {
  const fabricBump = createFabricBumpTexture();

  // 8 warna pakaian variatif (merah koral, biru denim, kuning mustard, hijau mint, ungu lavender, putih bersih, oranye hangat, biru langit)
  const configs = [
    { side: -1, variant: 'tshirt', color: 0xef4444, accent: 0xfecaca, start: 0.16, laneX: -2.45, apexY:  0.85, laneZ:  0.45, tossFreq: 1.45, burst: [-6.0,  3.6,  2.2] },
    { side:  1, variant: 'hoodie', color: 0x2563eb, accent: 0xbfdbfe, start: 0.19, laneX:  2.55, apexY:  0.65, laneZ:  0.35, tossFreq: 1.35, burst: [ 6.3,  2.9,  1.9] },
    { side: -1, variant: 'jeans',  color: 0x31558c, accent: 0xd6a35c, start: 0.22, laneX: -3.25, apexY: -0.25, laneZ: -0.35, tossFreq: 1.6,  burst: [-5.6, -2.8,  2.5] },
    { side:  1, variant: 'dress',  color: 0x10b981, accent: 0xd1fae5, start: 0.25, laneX:  3.25, apexY: -0.35, laneZ: -0.25, tossFreq: 1.5,  burst: [ 5.8, -3.1,  2.1] },
    { side: -1, variant: 'hoodie', color: 0x8b5cf6, accent: 0xede9fe, start: 0.29, laneX: -2.2,  apexY: -0.95, laneZ:  0.75, tossFreq: 1.3,  burst: [-6.5,  0.9, -1.8] },
    { side:  1, variant: 'shirt',  color: 0xf8fafc, accent: 0x3b82f6, start: 0.32, laneX:  2.25, apexY:  1.15, laneZ: -0.55, tossFreq: 1.55, burst: [ 5.5,  4.2, -1.7] },
    { side: -1, variant: 'towel',  color: 0xf97316, accent: 0xffedd5, start: 0.36, laneX: -3.0,  apexY:  1.25, laneZ: -0.7,  tossFreq: 1.25, burst: [-5.2,  4.0, -2.1] },
    { side:  1, variant: 'sock',   color: 0x06b6d4, accent: 0xf8fafc, start: 0.39, laneX:  2.9,  apexY: -0.95, laneZ:  0.65, tossFreq: 1.4,  burst: [ 6.1, -3.6,  1.6] },
  ];

  const group = new THREE.Group();
  const garments = configs.map((cfg, idx) => {
    const built = buildGarment({
      variant: cfg.variant,
      color: cfg.color,
      accent: cfg.accent,
      fabricBump,
      seed: idx + 1,
      fade: true,
    });
    built.holder.scale.setScalar(0.84);
    group.add(built.holder);

    return {
      ...built,
      ...cfg,
      phase: idx * 0.92,
      baseAngle: cfg.side < 0 ? Math.PI : 0,
    };
  });

  return { group, garments, fabricBump };
}

/**
 * Tumpukan pakaian bersih aneka warna & putih tersusun rapi untuk bagian Clean Reveal.
 */
export function buildFoldedLaundryStack() {
  const group = new THREE.Group();
  const fabricBump = createFabricBumpTexture();

  // Alas kaca melayang minimalis
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.52, 1.62, 0.1, 48),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.12,
      metalness: 0.08,
      clearcoat: 0.95,
      transparent: true,
      opacity: 0.92,
    })
  );
  plinth.position.y = -0.82;
  group.add(plinth);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.024, 14, 64),
    new THREE.MeshStandardMaterial({ color: 0x60a5fa, metalness: 0.6, roughness: 0.25 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.77;
  group.add(ring);

  // Tumpukan 5 pakaian terlipat (kaos, jeans, handuk, kemeja berkerah di puncak)
  const layers = [
    { color: 0x2563eb, accent: 0xbfdbfe, y: -0.6, w: 1.54, d: 1.08, rotY: 0.06, x: 0.02 },
    { color: 0x31558c, accent: 0xd6a35c, y: -0.35, w: 1.47, d: 1.04, rotY: -0.05, x: -0.03 },
    { color: 0xf59e0b, accent: 0xfff7ed, y: -0.1, w: 1.42, d: 1.0, rotY: 0.04, x: 0.03 },
    { color: 0xdbeafe, accent: 0x2563eb, y: 0.15, w: 1.37, d: 0.97, rotY: -0.04, x: -0.02 },
    { color: 0xffffff, accent: 0x2563eb, y: 0.4, w: 1.32, d: 0.94, rotY: 0.03, x: 0, collar: true },
  ];

  layers.forEach((layer, i) => {
    const mesh = buildFoldedGarment({
      color: layer.color,
      accent: layer.accent,
      width: layer.w,
      height: 0.25,
      depth: layer.d,
      collar: layer.collar,
      fabricBump,
      seed: i + 1,
    });
    mesh.position.set(layer.x, layer.y, 0);
    mesh.rotation.y = layer.rotY;
    group.add(mesh);
  });

  group.visible = false;
  return group;
}

/**
 * Gelembung sabun iridisens, percikan air 3D, dan cincin shockwave energi.
 */
export function buildParticlesAndShockwave(isMobile) {
  const group = new THREE.Group();

  // 1. Gelembung sabun transparan iridisens (InstancedMesh)
  const bubbleCount = isMobile ? 52 : 120;
  const bubbleGeo = new THREE.SphereGeometry(1, 18, 18);
  const bubbleMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    roughness: 0.03,
    metalness: 0.04,
    transmission: 0.82,
    transparent: true,
    opacity: 0.62,
    clearcoat: 1,
    iridescence: 0.85,
    iridescenceIOR: 1.32,
  });
  const bubbleMesh = new THREE.InstancedMesh(bubbleGeo, bubbleMat, bubbleCount);
  const bubbleSeeds = [];
  for (let i = 0; i < bubbleCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const dist = 1.4 + Math.random() * 4.6;
    bubbleSeeds.push({
      x: Math.sin(phi) * Math.cos(theta) * dist,
      y: (Math.random() - 0.5) * 4.8,
      z: Math.sin(phi) * Math.sin(theta) * dist * 0.65,
      dirX: Math.sin(phi) * Math.cos(theta),
      dirY: Math.cos(phi),
      dirZ: Math.sin(phi) * Math.sin(theta),
      radius: 0.045 + Math.random() * 0.125,
      speed: 0.35 + Math.random() * 1.05,
      phase: Math.random() * Math.PI * 2,
    });
  }
  group.add(bubbleMesh);

  // 2. Partikel air & percikan busa (InstancedMesh)
  const dropletCount = isMobile ? 75 : 190;
  const dropletGeo = new THREE.SphereGeometry(0.055, 10, 10);
  const dropletMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    emissive: 0x2563eb,
    emissiveIntensity: 0.22,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1,
    transparent: true,
    opacity: 0.88,
  });
  const dropletMesh = new THREE.InstancedMesh(dropletGeo, dropletMat, dropletCount);
  const dropletSeeds = [];
  for (let i = 0; i < dropletCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    dropletSeeds.push({
      dirX: Math.sin(phi) * Math.cos(theta),
      dirY: Math.cos(phi),
      dirZ: Math.sin(phi) * Math.sin(theta),
      burstDist: 2.8 + Math.random() * 6.8,
      swirlRadius: 0.95 + Math.random() * 1.65,
      phase: Math.random() * Math.PI * 2,
      scale: 0.5 + Math.random() * 1.35,
    });
  }
  group.add(dropletMesh);

  // 3. Cincin Shockwave Gelombang Energi Biru-Putih
  const shockRings = [];
  const ringColors = [0xffffff, 0x93c5fd, 0x2563eb];
  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: ringColors[i],
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.84 + i * 0.06, 64), mat);
    mesh.position.set(0, -0.16, 0.92);
    group.add(mesh);
    shockRings.push({ mesh, mat, delay: i * 0.024 });
  }

  return {
    group,
    bubbleMesh,
    bubbleSeeds,
    dropletMesh,
    dropletSeeds,
    dropletMat,
    shockRings,
  };
}
