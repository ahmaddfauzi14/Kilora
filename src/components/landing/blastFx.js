import * as THREE from 'three';

/** Lama (detik) seluruh efek ledakan sejak dipicu. */
export const BLAST_DURATION = 1.8;

function radialTexture(stops) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function rayTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.translate(256, 256);
  for (let i = 0; i < 34; i++) {
    const angle = (i / 34) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
    const length = 130 + Math.random() * 126;
    const half = 0.008 + Math.random() * 0.03;
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, length);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.4, 'rgba(255,224,150,0.55)');
    g.addColorStop(1, 'rgba(96,165,250,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, length, angle - half, angle + half);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Bola api, sinar ledak, percikan, dan lampu kilat. Digerakkan oleh waktu (bukan scroll)
 * agar sentakannya tetap tajam walau pengguna menggulir pelan.
 */
export function buildBlastFx(isMobile) {
  const group = new THREE.Group();
  group.position.set(0, -0.16, 1.15);
  group.visible = false;

  const sprite = (map, order) => {
    const mat = new THREE.SpriteMaterial({
      map,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    });
    const s = new THREE.Sprite(mat);
    s.renderOrder = order;
    group.add(s);
    return s;
  };

  const fireball = sprite(
    radialTexture([
      [0, 'rgba(255,255,255,1)'],
      [0.25, 'rgba(254,240,138,0.95)'],
      [0.52, 'rgba(251,146,60,0.7)'],
      [0.78, 'rgba(59,130,246,0.28)'],
      [1, 'rgba(37,99,235,0)'],
    ]),
    20
  );
  const rays = sprite(rayTexture(), 21);
  const core = sprite(
    radialTexture([
      [0, 'rgba(255,255,255,1)'],
      [0.4, 'rgba(255,255,255,0.9)'],
      [1, 'rgba(255,255,255,0)'],
    ]),
    22
  );

  // Percikan memanjang yang melesat keluar lalu jatuh
  const sparkCount = isMobile ? 90 : 220;
  const sparkMat = new THREE.MeshBasicMaterial({
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), sparkMat, sparkCount);
  sparks.frustumCulled = false;
  const palette = [0xffffff, 0xfde68a, 0xfb923c, 0x93c5fd];
  const color = new THREE.Color();
  const seeds = [];
  for (let i = 0; i < sparkCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const z = (Math.random() - 0.35) * 0.9;
    const flat = Math.sqrt(1 - Math.min(z * z, 0.9));
    seeds.push({
      dir: new THREE.Vector3(Math.cos(theta) * flat, Math.sin(theta) * flat, z).normalize(),
      speed: 3 + Math.random() * 8.5,
      size: 0.014 + Math.random() * 0.03,
    });
    sparks.setColorAt(i, color.setHex(palette[i % palette.length]));
  }
  group.add(sparks);

  const light = new THREE.PointLight(0xfff1d6, 0, 22, 1.2);
  group.add(light);

  const dummy = new THREE.Object3D();
  const target = new THREE.Vector3();
  const velocity = new THREE.Vector3();

  /** t = detik sejak ledakan; di luar 0..BLAST_DURATION efek disembunyikan. */
  const update = (t, scale) => {
    group.visible = t >= 0 && t < BLAST_DURATION;
    if (!group.visible) {
      light.intensity = 0;
      return;
    }
    group.scale.setScalar(scale);
    const fade = 1 - t / BLAST_DURATION;
    const grow = 1 - Math.exp(-t * 7);

    core.scale.setScalar(0.6 + grow * 3.6);
    core.material.opacity = Math.exp(-t * 6);
    fireball.scale.setScalar(0.8 + grow * 5.4 + t * 1.2);
    fireball.material.opacity = Math.exp(-t * 2.6);
    rays.scale.setScalar(2 + grow * 8.5);
    rays.material.opacity = Math.exp(-t * 3.4);
    rays.material.rotation = t * 0.5;
    light.intensity = 60 * Math.exp(-t * 4);

    const drag = (1 - Math.exp(-t * 2.2)) / 2.2;
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      velocity.copy(s.dir).multiplyScalar(s.speed * Math.exp(-t * 2.2));
      velocity.y -= 2.2 * t;
      dummy.position.copy(s.dir).multiplyScalar(s.speed * drag);
      dummy.position.y -= 1.1 * t * t;
      dummy.lookAt(target.copy(dummy.position).add(velocity));
      const width = s.size * fade;
      dummy.scale.set(width, width, 0.02 + velocity.length() * 0.07);
      dummy.updateMatrix();
      sparks.setMatrixAt(i, dummy.matrix);
    }
    sparks.instanceMatrix.needsUpdate = true;
    sparkMat.opacity = Math.min(1, fade * 1.6);
  };

  return { group, update };
}
