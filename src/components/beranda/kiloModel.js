import * as THREE from 'three';

/**
 * Model 3D Kilo, makhluk busa sabun yang gembul: kepala bulat besar, mata
 * berbinar, pipi merona, jambul busa, serta tangan dan kaki pendek. Warna dan
 * emblem perutnya diturunkan dari logo. Kaki berdiri di y = 0.
 */

const BIRU = '#5aaeff';
const BIRU_TUA = '#3d86e8';
const KRIM = '#fff4ea';

// Setengah sumbu kepala (elipsoid) dan titik pusatnya di dalam grup kepala
const KEPALA = new THREE.Vector3(1.17, 1.02, 1.04);
const PUSAT_KEPALA = 0.9;

const lembut = (color, extra = {}) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.45,
    clearcoat: 0.45,
    clearcoatRoughness: 0.35,
    ...extra,
  });

function pasang(induk, geometry, material, [x, y, z] = [0, 0, 0], bagian) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  if (bagian) mesh.userData.bagian = bagian;
  induk.add(mesh);
  return mesh;
}

function elips(induk, material, [rx, ry, rz], posisi, bagian) {
  const mesh = pasang(induk, new THREE.SphereGeometry(1, 40, 28), material, posisi, bagian);
  mesh.scale.set(rx, ry, rz);
  return mesh;
}

const haluskan = (tepi0, tepi1, nilai) => THREE.MathUtils.smoothstep(nilai, tepi0, tepi1);

/** Mewarnai simpul geometri: `porsiKrim(x, y, z)` bernilai 0 (biru) sampai 1 (krim). */
function warnai(geometry, porsiKrim) {
  const posisi = geometry.attributes.position;
  const biru = new THREE.Color(BIRU);
  const krim = new THREE.Color(KRIM);
  const warna = new THREE.Color();
  const data = new Float32Array(posisi.count * 3);
  for (let i = 0; i < posisi.count; i += 1) {
    warna.lerpColors(biru, krim, porsiKrim(posisi.getX(i), posisi.getY(i), posisi.getZ(i)));
    warna.toArray(data, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return geometry;
}

/** Bercak wajah berbentuk hati: dua lingkaran di sekitar mata dan satu dagu. */
function porsiWajah(x, y, z) {
  if (z <= 0) return 0;
  const jarak = Math.min(
    Math.hypot(x - 0.34, y + 0.06) - 0.6,
    Math.hypot(x + 0.34, y + 0.06) - 0.6,
    (Math.hypot(x / 0.85, (y + 0.3) / 0.55) - 1) * 0.55,
  );
  return 1 - haluskan(-0.015, 0.015, jarak);
}

/**
 * Titik jangkar yang menempel pada permukaan depan kepala dan menghadap
 * keluar, sehingga mata dan pipi mengikuti lengkung wajah.
 */
function tempel(induk, x, y, angkat = 0) {
  const z = KEPALA.z * Math.sqrt(Math.max(0, 1 - (x / KEPALA.x) ** 2 - (y / KEPALA.y) ** 2));
  const normal = new THREE.Vector3(x / KEPALA.x ** 2, y / KEPALA.y ** 2, z / KEPALA.z ** 2).normalize();
  const jangkar = new THREE.Group();
  jangkar.position.set(x, PUSAT_KEPALA + y, z).addScaledVector(normal, angkat);
  jangkar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
  induk.add(jangkar);
  return jangkar;
}

function teksturKanvas(lebar, tinggi, gambar) {
  const kanvas = document.createElement('canvas');
  kanvas.width = lebar;
  kanvas.height = tinggi;
  gambar(kanvas.getContext('2d'), lebar, tinggi);
  const tekstur = new THREE.CanvasTexture(kanvas);
  tekstur.colorSpace = THREE.SRGBColorSpace;
  tekstur.anisotropy = 4;
  return tekstur;
}

// Jendela mesin cuci dari logo Kilora
const teksturEmblem = () =>
  teksturKanvas(256, 256, (g) => {
    const air = g.createLinearGradient(0, 0, 256, 256);
    air.addColorStop(0, '#4a9dff');
    air.addColorStop(1, '#2c62d8');
    g.fillStyle = air;
    g.beginPath();
    g.arc(128, 128, 128, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(14, 142);
    g.bezierCurveTo(60, 98, 106, 98, 134, 134);
    g.bezierCurveTo(164, 170, 208, 162, 242, 122);
    g.bezierCurveTo(240, 200, 190, 246, 128, 246);
    g.bezierCurveTo(70, 246, 22, 204, 14, 142);
    g.fill();

    g.strokeStyle = '#ffffff';
    g.lineWidth = 11;
    g.beginPath();
    g.arc(168, 72, 26, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(108, 60, 11, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#7ee7f7';
    g.beginPath();
    g.arc(78, 94, 8, 0, Math.PI * 2);
    g.fill();
  });

const teksturBulat = (isi, tengah) =>
  teksturKanvas(128, 128, (g) => {
    const gradasi = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradasi.addColorStop(0, isi);
    gradasi.addColorStop(tengah, isi);
    gradasi.addColorStop(1, isi.replace(/[\d.]+\)$/, '0)'));
    g.fillStyle = gradasi;
    g.fillRect(0, 0, 128, 128);
  });

/** Geometri hati kecil untuk efek sayang. Lebarnya kira-kira 1 satuan. */
export function buatGeometriHati() {
  const bentuk = new THREE.Shape();
  bentuk.moveTo(0, -0.42);
  bentuk.bezierCurveTo(-0.16, -0.28, -0.5, -0.06, -0.5, 0.18);
  bentuk.bezierCurveTo(-0.5, 0.46, -0.14, 0.52, 0, 0.26);
  bentuk.bezierCurveTo(0.14, 0.52, 0.5, 0.46, 0.5, 0.18);
  bentuk.bezierCurveTo(0.5, -0.06, 0.16, -0.28, 0, -0.42);
  const geometry = new THREE.ExtrudeGeometry(bentuk, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.07,
    bevelSegments: 4,
    curveSegments: 20,
  });
  geometry.center();
  return geometry;
}

function buatMata(kepala, sisi, bahan) {
  const jangkar = tempel(kepala, sisi * 0.39, -0.1);
  const grup = new THREE.Group();
  jangkar.add(grup);

  const buka = new THREE.Group();
  elips(buka, bahan.mata, [0.165, 0.205, 0.07], [0, 0, -0.01], 'kepala');
  elips(buka, bahan.kilau, [0.06, 0.066, 0.025], [0.055, 0.072, 0.058], 'kepala');
  elips(buka, bahan.kilau, [0.028, 0.028, 0.015], [-0.062, -0.075, 0.055], 'kepala');

  // Mata senang (^) dan mata terpejam (u)
  const senang = new THREE.Group();
  pasang(senang, new THREE.TorusGeometry(0.13, 0.036, 12, 32, Math.PI), bahan.mata, [0, -0.05, 0.05]);
  const pejam = new THREE.Group();
  const garis = pasang(
    pejam,
    new THREE.TorusGeometry(0.13, 0.03, 12, 32, Math.PI),
    bahan.mata,
    [0, 0.02, 0.045],
  );
  garis.rotation.z = Math.PI;
  garis.scale.y = 0.55;

  senang.visible = false;
  pejam.visible = false;
  grup.add(buka, senang, pejam);
  return { grup, buka, senang, pejam, x: 0, y: 0 };
}

function buatMulut(kepala, bahan) {
  const jangkar = tempel(kepala, 0, -0.35, 0.025);

  // Mulut kucing mungil: dua lengkung kecil berdampingan
  const senyum = new THREE.Group();
  for (const sisi of [-1, 1]) {
    const lengkung = pasang(
      senyum,
      new THREE.TorusGeometry(0.062, 0.022, 10, 24, Math.PI),
      bahan.mata,
      [sisi * 0.062, 0.015, 0],
    );
    lengkung.rotation.z = Math.PI;
  }

  const tawa = new THREE.Group();
  const rongga = pasang(tawa, new THREE.CircleGeometry(0.15, 32, Math.PI, Math.PI), bahan.rongga, [0, 0.06, 0.01]);
  rongga.scale.y = 1.15;
  elips(tawa, bahan.lidah, [0.085, 0.055, 0.02], [0, -0.055, 0.018]);

  const bulat = new THREE.Group();
  elips(bulat, bahan.rongga, [0.07, 0.085, 0.03], [0, -0.01, 0]);

  tawa.visible = false;
  bulat.visible = false;
  jangkar.add(senyum, tawa, bulat);
  return { senyum, tawa, bulat };
}

function buatJambul(kepala, bahan) {
  const busa = new THREE.Group();
  busa.position.y = PUSAT_KEPALA + 0.98;
  busa.scale.setScalar(1.18); // jambul lebat
  kepala.add(busa);

  const gumpalan = [
    [0.31, [0, 0.06, 0.08]],
    [0.22, [-0.34, -0.03, 0.12]],
    [0.2, [0.33, -0.01, 0.16]],
    [0.22, [0.2, 0.03, -0.24]],
    [0.18, [-0.2, 0.02, -0.24]],
    [0.18, [0.06, 0.34, 0.04]],
    [0.11, [0.17, 0.5, 0.06]],
  ];
  for (const [r, posisi] of gumpalan) {
    pasang(busa, new THREE.SphereGeometry(r, 32, 24), bahan.busa, posisi, 'busa');
  }
  pasang(busa, new THREE.SphereGeometry(0.095, 24, 18), bahan.cyan, [-0.5, 0.2, 0.12], 'busa');
  return busa;
}

function buatLengan(induk, sisi, bahan) {
  const bahu = new THREE.Group();
  bahu.position.set(sisi * 0.64, 1.04, 0.16);
  induk.add(bahu);
  pasang(bahu, new THREE.CapsuleGeometry(0.15, 0.3, 8, 24), bahan.biru, [0, -0.26, 0], 'tangan');
  pasang(bahu, new THREE.SphereGeometry(0.19, 32, 24), bahan.biru, [0, -0.52, 0], 'tangan');
  // Bantalan telapak yang lembut
  elips(bahu, bahan.krim, [0.095, 0.095, 0.05], [0, -0.55, 0.165], 'tangan');
  return bahu;
}

export function buatKilo() {
  const bahan = {
    biru: lembut(BIRU),
    biruTua: lembut(BIRU_TUA),
    // Putih sebagai dasar; warna biru dan krim berasal dari simpul geometri
    corak: lembut('#ffffff', { vertexColors: true }),
    krim: lembut(KRIM),
    busa: lembut('#ffffff', { roughness: 0.7, clearcoat: 0.2, emissive: '#7fb6ff', emissiveIntensity: 0.07 }),
    cyan: lembut('#7ee7f7', { roughness: 0.3 }),
    mata: lembut('#1b2147', { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08 }),
    kilau: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    rongga: new THREE.MeshBasicMaterial({ color: '#8a2f52' }),
    lidah: new THREE.MeshBasicMaterial({ color: '#ff8fa8' }),
    pipi: new THREE.MeshBasicMaterial({
      map: teksturBulat('rgba(255, 128, 160, 0.8)', 0.25),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  };

  const akar = new THREE.Group();
  const tubuh = new THREE.Group();
  akar.add(tubuh);

  // Badan kecil berbentuk telur
  const profil = [
    [0, 0.2], [0.4, 0.22], [0.66, 0.38], [0.74, 0.62], [0.69, 0.88],
    [0.55, 1.12], [0.36, 1.28], [0, 1.34],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const titik = new THREE.SplineCurve(profil).getPoints(80);
  for (const p of titik) p.x = Math.max(0, p.x);
  const geometriBadan = warnai(new THREE.LatheGeometry(titik, 128), (x, y, z) => {
    if (z <= 0) return 0;
    return 1 - haluskan(0.46, 0.485, Math.hypot(x, (y - 0.62) * 1.12));
  });
  pasang(tubuh, geometriBadan, bahan.corak, [0, 0, 0], 'badan');

  // Emblem logo di perut
  const emblem = pasang(
    tubuh,
    new THREE.CircleGeometry(0.185, 48),
    new THREE.MeshPhysicalMaterial({ map: teksturEmblem(), roughness: 0.25, clearcoat: 1 }),
    [0, 0.6, 0.752],
    'badan',
  );
  emblem.rotation.x = -0.02;

  // Kaki pendek bulat
  for (const sisi of [-1, 1]) {
    const kaki = elips(tubuh, bahan.biruTua, [0.26, 0.17, 0.33], [sisi * 0.34, 0.17, 0.14], 'badan');
    kaki.rotation.y = sisi * 0.18;
  }

  const lenganKiri = buatLengan(tubuh, -1, bahan);
  const lenganKanan = buatLengan(tubuh, 1, bahan);

  // Kepala besar dengan poros di leher
  const kepala = new THREE.Group();
  kepala.position.y = 1.12;
  tubuh.add(kepala);

  const geometriKepala = new THREE.SphereGeometry(1, 192, 144);
  geometriKepala.scale(KEPALA.x, KEPALA.y, KEPALA.z);
  warnai(geometriKepala, porsiWajah);
  pasang(kepala, geometriKepala, bahan.corak, [0, PUSAT_KEPALA, 0], 'kepala');

  const mata = [-1, 1].map((sisi) => buatMata(kepala, sisi, bahan));
  const { senyum, tawa, bulat } = buatMulut(kepala, bahan);

  for (const sisi of [-1, 1]) {
    const pipi = tempel(kepala, sisi * 0.67, -0.34, 0.012);
    pasang(pipi, new THREE.PlaneGeometry(0.4, 0.26), bahan.pipi, [0, 0, 0], 'kepala');
  }

  const busa = buatJambul(kepala, bahan);

  const bayangan = pasang(
    akar,
    new THREE.PlaneGeometry(2.5, 1.4),
    new THREE.MeshBasicMaterial({
      map: teksturBulat('rgba(20, 40, 90, 0.34)', 0.1),
      transparent: true,
      depthWrite: false,
    }),
    [0, 0.01, 0.05],
  );
  bayangan.rotation.x = -Math.PI / 2;

  return { akar, tubuh, kepala, lenganKiri, lenganKanan, mata, senyum, tawa, bulat, busa, bayangan };
}
