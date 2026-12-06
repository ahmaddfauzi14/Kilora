'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  buildFoldedGarment,
  createFabricBumpTexture,
  createStudioEnvironment,
} from '@/components/beranda/timbangan3d';

const WARNA_CUCIAN = [
  [0x2563eb, 0xbfdbfe],
  [0xf59e0b, 0xfff7ed],
  [0x31558c, 0xd6a35c],
  [0x10b981, 0xd1fae5],
  [0xdc2626, 0xfecaca],
  [0x8b5cf6, 0xede9fe],
  [0xdbeafe, 0x2563eb],
  [0xffffff, 0x2563eb],
];

function buatDial() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const gambar = (maksimal) => {
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#172554';
    ctx.strokeStyle = '#172554';
    ctx.font = 'bold 38px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Skala 270 derajat: 0 di kiri bawah, maksimal di kanan bawah
    for (let i = 0; i <= 20; i++) {
      const a = Math.PI * 0.75 + (i / 20) * Math.PI * 1.5;
      const panjang = i % 5 === 0 ? 38 : 20;
      ctx.lineWidth = i % 5 === 0 ? 8 : 4;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * 228, 256 + Math.sin(a) * 228);
      ctx.lineTo(256 + Math.cos(a) * (228 - panjang), 256 + Math.sin(a) * (228 - panjang));
      ctx.stroke();
      if (i % 5 === 0) {
        ctx.fillText(String((maksimal * i) / 20), 256 + Math.cos(a) * 155, 256 + Math.sin(a) * 155);
      }
    }
    texture.needsUpdate = true;
  };

  return { texture, gambar };
}

/**
 * Timbangan 3D: piringan turun berpegas, jarum berputar, dan tumpukan cucian bertambah
 * mengikuti nilai slider.
 */
export default function TimbanganCanvas({ jumlah, maksimal, onGagal }) {
  const containerRef = useRef(null);
  const nilaiRef = useRef({ jumlah, maksimal });
  const onGagalRef = useRef(onGagal);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    nilaiRef.current = { jumlah, maksimal };
  }, [jumlah, maksimal]);

  useEffect(() => {
    onGagalRef.current = onGagal;
  }, [onGagal]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      queueMicrotask(() => {
        setGagal(true);
        onGagalRef.current?.();
      });
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(renderer.domElement);

    const diam = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = new THREE.Scene();
    const env = createStudioEnvironment(renderer);
    scene.environment = env;
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    camera.position.set(0, 2.1, 6.6);
    camera.lookAt(0, 0.35, 0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x94a3b8, 1));
    const lampu = new THREE.DirectionalLight(0xffffff, 1.6);
    lampu.position.set(3, 5, 4);
    scene.add(lampu);

    const perak = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.28 });
    const gelap = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.35 });
    const biru = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3 });

    const timbangan = new THREE.Group();
    scene.add(timbangan);

    const badan = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.15, 1.5), perak);
    badan.position.y = -0.55;
    timbangan.add(badan);
    const alas = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.16, 1.7), gelap);
    alas.position.y = -1.2;
    timbangan.add(alas);

    const dial = buatDial();
    const muka = new THREE.Mesh(
      new THREE.CircleGeometry(0.5, 48),
      new THREE.MeshBasicMaterial({ map: dial.texture })
    );
    muka.position.set(0, -0.55, 0.755);
    timbangan.add(muka);
    const bingkai = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.035, 14, 56), gelap);
    bingkai.position.copy(muka.position);
    timbangan.add(bingkai);
    const jarum = new THREE.Group();
    jarum.position.set(0, -0.55, 0.78);
    const bilah = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.4, 0.012), biru);
    bilah.position.y = 0.17;
    jarum.add(bilah);
    jarum.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), gelap));
    timbangan.add(jarum);

    const piringan = new THREE.Group();
    const tiang = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.55, 20), gelap);
    tiang.position.y = -0.22;
    piringan.add(tiang);
    const nampan = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.18, 0.1, 56), perak);
    nampan.position.y = 0.08;
    piringan.add(nampan);
    const tepi = new THREE.Mesh(new THREE.TorusGeometry(1.27, 0.035, 12, 64), biru);
    tepi.rotation.x = Math.PI / 2;
    tepi.position.y = 0.13;
    piringan.add(tepi);
    timbangan.add(piringan);

    const kain = createFabricBumpTexture();
    const tumpukan = WARNA_CUCIAN.map(([color, accent], i) => {
      const lipatan = buildFoldedGarment({
        color,
        accent,
        width: 1.45 - i * 0.04,
        height: 0.19,
        depth: 1.02 - i * 0.025,
        fabricBump: kain,
        seed: i + 3,
        collar: i === WARNA_CUCIAN.length - 1,
      });
      lipatan.rotation.y = (i % 2 ? -1 : 1) * 0.09;
      lipatan.visible = false;
      piringan.add(lipatan);
      return { mesh: lipatan, y: 0.23 + i * 0.17, muncul: 0 };
    });

    const ukur = () => {
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const pengamatUkuran = new ResizeObserver(ukur);
    pengamatUkuran.observe(container);
    ukur();

    let terlihat = true;
    const pengamatLayar = new IntersectionObserver(([entry]) => {
      terlihat = entry.isIntersecting;
    });
    pengamatLayar.observe(container);

    let raf = 0;
    let lalu = performance.now();
    let posisi = 0; // 0..1 isi timbangan, bergerak seperti pegas
    let laju = 0;
    let skalaDigambar = 0;
    let waktu = 0;

    const animasi = (sekarang) => {
      raf = requestAnimationFrame(animasi);
      const dt = Math.min((sekarang - lalu) / 1000, 0.04);
      lalu = sekarang;
      if (!terlihat || document.hidden) return;
      waktu += dt;

      const { jumlah: nilai, maksimal: batas } = nilaiRef.current;
      if (batas !== skalaDigambar) {
        dial.gambar(batas);
        skalaDigambar = batas;
      }
      const target = Math.min(1, nilai / batas);
      if (diam) {
        posisi = target;
      } else {
        laju += ((target - posisi) * 90 - laju * 9) * dt;
        posisi += laju * dt;
      }

      piringan.position.y = 0.18 - posisi * 0.2;
      jarum.rotation.z = THREE.MathUtils.degToRad(135 - posisi * 270);

      const banyak = Math.max(1, Math.round(target * tumpukan.length));
      tumpukan.forEach((lapis, i) => {
        const tampil = i < banyak;
        lapis.muncul = tampil ? Math.min(1, diam ? 1 : lapis.muncul + dt * 3.5) : 0;
        lapis.mesh.visible = tampil;
        lapis.mesh.position.y = lapis.y + (1 - lapis.muncul) ** 2 * 1.1;
      });

      timbangan.rotation.y = diam ? -0.18 : -0.18 + Math.sin(waktu * 0.5) * 0.12;
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animasi);

    return () => {
      cancelAnimationFrame(raf);
      pengamatUkuran.disconnect();
      pengamatLayar.disconnect();
      scene.traverse((obj) => {
        obj.geometry?.dispose();
        for (const m of [obj.material].flat()) {
          m?.map?.dispose();
          m?.dispose();
        }
      });
      kain.dispose();
      env.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  if (gagal) return null;

  return <div ref={containerRef} aria-hidden="true" className="h-60 w-full sm:h-76" />;
}
