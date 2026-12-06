'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buatGeometriHati, buatKilo } from '@/components/beranda/kiloModel';

// Lama tiap reaksi dalam detik
const DURASI = {
  lambai: 1.9,
  lompat: 0.95,
  putar: 1.15,
  joget: 2.8,
  geli: 1.3,
  tunjuk: 2,
  kaget: 0.9,
  pusing: 2.2,
  salto: 1.2,
  terbang: 2.6,
  tepuk: 1.9,
  cium: 1.7,
  mandi: 2.8,
  elus: 1.5,
};

const SPONTAN = ['lambai', 'lompat', 'joget', 'tepuk', 'terbang', 'cium'];
const WARNA_KONFETI = [0x5aaeff, 0x7ee7f7, 0xff6f9c, 0xffd35a, 0x7be0a8, 0xb99cff];

const TIDUR_SETELAH = 30; // detik tanpa kegiatan
const jepit = THREE.MathUtils.clamp;
const acak = (a, b) => a + Math.random() * (b - a);

/** Pose dasar; reaksi hanya mengubah bagian yang diperlukan. */
function poseDiam() {
  return {
    y: 0, x: 0, gepeng: 1, miring: 0,
    kepalaX: 0, kepalaY: 0, kepalaZ: 0,
    lenganKiri: -0.55, lenganKanan: 0.55, lenganMaju: 0,
    mata: 'buka', mulut: 'senyum', besarMata: 1,
  };
}

function poseReaksi(pose, nama, t, p) {
  const irama = Math.sin(t * 7);
  switch (nama) {
    case 'lambai':
      pose.lenganKanan = 2.1 + Math.sin(t * 11) * 0.28;
      pose.kepalaZ = 0.14; // miring menjauhi tangan yang melambai
      pose.mulut = 'tawa';
      break;
    case 'lompat': {
      const udara = jepit((p - 0.18) / 0.64, 0, 1);
      const diUdara = udara > 0 && udara < 1;
      pose.y = Math.sin(udara * Math.PI) * 0.58;
      pose.gepeng = diUdara ? 1.08 : 1 - Math.sin((p < 0.5 ? p / 0.18 : (p - 0.82) / 0.18) * Math.PI) * 0.17;
      pose.lenganKiri = diUdara ? -2.15 : -0.8;
      pose.lenganKanan = diUdara ? 2.15 : 0.8;
      pose.mata = 'senang';
      pose.mulut = 'tawa';
      break;
    }
    case 'putar':
      pose.y = Math.sin(p * Math.PI) * 0.45;
      pose.lenganKiri = -1.6;
      pose.lenganKanan = 1.6;
      pose.mata = 'senang';
      pose.mulut = 'tawa';
      break;
    case 'joget':
      pose.y = Math.abs(irama) * 0.16;
      pose.miring = irama * 0.14;
      pose.kepalaZ = -irama * 0.14;
      pose.lenganKiri = -1.4 - irama * 0.7;
      pose.lenganKanan = 1.4 - irama * 0.7;
      pose.mata = 'senang';
      pose.mulut = 'tawa';
      break;
    case 'geli':
      pose.x = Math.sin(t * 34) * 0.045;
      pose.gepeng = 1 + Math.sin(t * 22) * 0.035;
      pose.lenganKiri = -1.2;
      pose.lenganKanan = 1.2;
      pose.kepalaZ = Math.sin(t * 13) * 0.1;
      pose.mata = 'senang';
      pose.mulut = 'tawa';
      break;
    case 'tunjuk':
      pose.lenganKiri = -1.65 + Math.sin(t * 8) * 0.14;
      pose.kepalaY = -0.42;
      pose.miring = 0.07;
      pose.mulut = 'tawa';
      break;
    case 'kaget':
      pose.y = Math.sin(Math.min(1, p * 2) * Math.PI) * 0.22;
      pose.lenganKiri = -1.35;
      pose.lenganKanan = 1.35;
      pose.besarMata = 1.2;
      pose.mulut = 'bulat';
      break;
    case 'pusing':
      pose.kepalaZ = Math.sin(t * 6) * 0.24 * (1 - p);
      pose.miring = Math.cos(t * 6) * 0.1 * (1 - p);
      pose.mata = 'pejam';
      pose.mulut = 'bulat';
      break;
    case 'salto':
      pose.y = Math.sin(p * Math.PI) * 0.55;
      pose.lenganKiri = -2;
      pose.lenganKanan = 2;
      pose.mata = 'senang';
      pose.mulut = 'tawa';
      break;
    case 'terbang': {
      const kepak = Math.sin(t * 17) * 0.55;
      pose.y = Math.sin(p * Math.PI) * 0.68 + Math.sin(t * 6) * 0.05;
      pose.miring = Math.sin(t * 3) * 0.1;
      pose.x = Math.sin(t * 2.4) * 0.22;
      pose.lenganKiri = -1.65 - kepak;
      pose.lenganKanan = 1.65 + kepak;
      pose.mata = 'senang';
      pose.mulut = 'tawa';
      break;
    }
    case 'tepuk': {
      const jarak = Math.abs(Math.sin(t * 10));
      pose.lenganMaju = -1.35;
      pose.lenganKiri = 0.55 - jarak * 0.8;
      pose.lenganKanan = -0.55 + jarak * 0.8;
      pose.y = jarak * 0.07;
      pose.mata = 'senang';
      pose.mulut = 'tawa';
      break;
    }
    case 'cium':
      pose.kepalaX = p < 0.45 ? -0.14 : 0.2; // ancang-ancang lalu maju
      pose.kepalaY = 0;
      pose.kepalaZ = 0.17;
      pose.lenganKiri = -1.2;
      pose.lenganKanan = 1.2;
      pose.gepeng = p < 0.45 ? 1.05 : 0.95;
      pose.mata = 'pejam';
      pose.mulut = 'bulat';
      break;
    case 'mandi':
      pose.x = Math.sin(t * 19) * 0.07;
      pose.gepeng = 1 + Math.sin(t * 14) * 0.06;
      pose.lenganKiri = -1.3 + Math.sin(t * 12) * 0.6;
      pose.lenganKanan = 1.3 + Math.sin(t * 12) * 0.6;
      pose.mata = 'senang';
      pose.mulut = 'tawa';
      break;
    case 'elus':
      pose.kepalaZ = Math.sin(t * 4.5) * 0.17;
      pose.kepalaX = 0.1;
      pose.gepeng = 0.95 + Math.sin(t * 9) * 0.015;
      pose.lenganKiri = -0.9;
      pose.lenganKanan = 0.9;
      pose.mata = 'senang';
      pose.mulut = 'senyum';
      break;
    default:
  }
}

/**
 * Kilo 3D yang bisa diajak berinteraksi: mengikuti penunjuk, bereaksi saat diketuk
 * per bagian tubuh (ketuk ganda untuk salto, beruntun untuk pesta), dielus dengan
 * usapan atau tekan lama, diputar dengan geseran, memecahkan gelembung, dan tertidur
 * bila lama didiamkan. `onKejadian(nama, data, titik)`; `titik` berisi posisi ketukan
 * dalam persen.
 */
export default function KiloCanvas({ apiRef, onKejadian, onGagal }) {
  const wadahRef = useRef(null);
  const panggilRef = useRef({ onKejadian, onGagal });

  useEffect(() => {
    panggilRef.current = { onKejadian, onGagal };
  }, [onKejadian, onGagal]);

  useEffect(() => {
    const wadah = wadahRef.current;
    if (!wadah) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      queueMicrotask(() => panggilRef.current.onGagal?.());
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.NeutralToneMapping;
    const layar = renderer.domElement;
    layar.style.cursor = 'grab';
    layar.style.touchAction = 'pan-y';
    wadah.appendChild(layar);

    const diam = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const gerak = diam ? 0 : 1;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const ruang = new RoomEnvironment();
    const lingkungan = pmrem.fromScene(ruang, 0.04);
    scene.environment = lingkungan.texture;
    scene.environmentIntensity = 0.65;
    pmrem.dispose();

    const kamera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x6b8fd6, 0.7));
    const utama = new THREE.DirectionalLight(0xffffff, 1.7);
    utama.position.set(3, 6, 5);
    scene.add(utama);
    const tepi = new THREE.DirectionalLight(0x7ee8fa, 1.4);
    tepi.position.set(-4, 3, -3);
    scene.add(tepi);

    const kilo = buatKilo();
    scene.add(kilo.akar, kilo.bayangan);

    // Gelembung sabun yang bisa dipecahkan
    const bentukGelembung = new THREE.SphereGeometry(1, 24, 18);
    const gelembung = Array.from({ length: 9 }, (_, i) => {
      const mesh = new THREE.Mesh(
        bentukGelembung,
        new THREE.MeshPhysicalMaterial({
          color: 0x9be8ff, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.45, depthWrite: false,
        })
      );
      mesh.userData.bagian = 'gelembung';
      scene.add(mesh);
      const g = { mesh, pecah: 0 };
      const lahir = (y) => {
        g.dasarX = (i % 2 ? 1 : -1) * acak(1.45, 2.3);
        g.ukuran = acak(0.09, 0.22);
        g.laju = acak(0.18, 0.42);
        g.fase = acak(0, 6);
        g.pecah = 0;
        mesh.position.set(g.dasarX, y, acak(-0.4, 0.9));
        mesh.scale.setScalar(g.ukuran);
        mesh.material.opacity = 0.45;
      };
      g.lahir = lahir;
      lahir(acak(0.2, 4.4));
      return g;
    });

    // Hati kecil yang melayang saat Kilo disayang
    const bentukHati = buatGeometriHati();
    const hati = Array.from({ length: 7 }, () => {
      const mesh = new THREE.Mesh(
        bentukHati,
        new THREE.MeshStandardMaterial({
          color: 0xff6f9c, emissive: 0xff3d78, emissiveIntensity: 0.25, roughness: 0.4,
          transparent: true, depthWrite: false,
        })
      );
      mesh.visible = false;
      scene.add(mesh);
      return { mesh, umur: 0, x: 0, y: 0, ukuran: 0 };
    });
    const pancarkanHati = () => {
      if (diam) return;
      hati.forEach((h, i) => {
        h.umur = -i * 0.09; // muncul bergiliran
        h.x = (i % 2 ? 1 : -1) * acak(0.55, 1.35);
        h.y = acak(2.2, 3);
        h.ukuran = acak(0.2, 0.36);
      });
    };

    // Konfeti untuk momen perayaan
    const bentukKonfeti = new THREE.PlaneGeometry(0.11, 0.17);
    const konfeti = Array.from({ length: 36 }, (_, i) => {
      const mesh = new THREE.Mesh(
        bentukKonfeti,
        new THREE.MeshBasicMaterial({
          color: WARNA_KONFETI[i % WARNA_KONFETI.length], side: THREE.DoubleSide,
          transparent: true, depthWrite: false, toneMapped: false,
        })
      );
      mesh.visible = false;
      scene.add(mesh);
      return { mesh, umur: 0, aktif: false, vx: 0, vy: 0, putar: 0 };
    });
    const taburKonfeti = () => {
      if (diam) return;
      for (const c of konfeti) {
        c.aktif = true;
        c.umur = 0;
        c.vx = acak(-2.1, 2.1);
        c.vy = acak(0.8, 3.4);
        c.putar = acak(4, 11);
        c.mesh.position.set(acak(-0.3, 0.3), 2.6, acak(0.6, 1.4));
      }
    };

    const ukur = () => {
      const w = Math.max(wadah.clientWidth, 1);
      const h = Math.max(wadah.clientHeight, 1);
      renderer.setSize(w, h);
      kamera.aspect = w / h;
      // Mundur bila wadah sempit agar tangan tidak terpotong
      const jarak = Math.max(8.1, 3.35 / (0.536 * kamera.aspect));
      kamera.position.set(0, 2.4, jarak);
      kamera.lookAt(0, 2.02, 0);
      kamera.updateProjectionMatrix();
    };
    const pengamatUkuran = new ResizeObserver(ukur);
    pengamatUkuran.observe(wadah);
    ukur();

    let terlihat = true;
    const pengamatLayar = new IntersectionObserver(([masuk]) => {
      terlihat = masuk.isIntersecting;
    });
    pengamatLayar.observe(wadah);

    // ---------- Keadaan ----------
    let waktu = 0;
    let reaksi = null; // { nama, mulai }
    let tidur = false;
    let aktivitasTerakhir = 0;
    let spontanBerikut = 6;
    let kedipBerikut = 2;
    let kedipSisa = 0;
    let disorot = false;
    let jumlahPecah = 0;
    let goyangBusa = 0;
    let putarGeser = 0;
    let geser = null; // { x, y, jarak, mulai, objek, dipakai }
    let usapan = 0; // jarak usapan penunjuk di atas kepala
    let usapTerakhir = null;
    let kombo = 0;
    let ketukTerakhir = -10;
    const arah = { x: 0, y: 0 };

    const mulai = (nama) => {
      reaksi = { nama, mulai: waktu };
      goyangBusa = 1;
    };
    const kabari = (nama, data, di) => panggilRef.current.onKejadian?.(nama, data, di);

    const bangunkan = () => {
      aktivitasTerakhir = waktu;
      if (!tidur) return false;
      tidur = false;
      mulai('kaget');
      kabari('bangun');
      return true;
    };

    // Efek tambahan yang menyertai sebuah gerakan
    const efek = (nama, pesan) => {
      if (['geli', 'cium', 'elus'].includes(nama) || pesan === 'tos') pancarkanHati();
      if (['salto', 'tepuk'].includes(nama) || pesan === 'pesta') taburKonfeti();
      if (pesan === 'pesta') pancarkanHati();
      if (nama === 'mandi' && !diam) {
        for (const g of gelembung) g.lahir(acak(-0.3, 1.8));
      }
    };

    const aksi = (nama, pesan = nama, data, di) => {
      aktivitasTerakhir = waktu;
      tidur = false;
      mulai(nama);
      spontanBerikut = waktu + acak(9, 14);
      efek(nama, pesan);
      kabari(pesan, data, di);
    };

    if (apiRef) apiRef.current = { aksi };

    // ---------- Penunjuk ----------
    const sinar = new THREE.Raycaster();
    const titik = new THREE.Vector2();
    const kenai = (e) => {
      const kotak = layar.getBoundingClientRect();
      titik.set(((e.clientX - kotak.left) / kotak.width) * 2 - 1, -((e.clientY - kotak.top) / kotak.height) * 2 + 1);
      sinar.setFromCamera(titik, kamera);
      const kena = sinar.intersectObjects([kilo.akar, ...gelembung.map((g) => g.mesh)], true);
      const hasil = kena.find((k) => k.object.userData.bagian);
      return hasil ? hasil.object : null;
    };

    const ketuk = (objek, di) => {
      const bagian = objek?.userData.bagian;
      if (!bagian) return;
      const selang = waktu - ketukTerakhir;
      ketukTerakhir = waktu;
      kombo = selang < 1.4 ? kombo + 1 : 1;

      if (bagian !== 'gelembung') {
        if (kombo >= 5) {
          kombo = 0;
          aksi('salto', 'pesta', undefined, di);
          return;
        }
        if (selang < 0.35) {
          aksi('salto', 'salto', kombo, di);
          return;
        }
      }

      if (bagian === 'gelembung') {
        const g = gelembung.find((x) => x.mesh === objek);
        if (g && !g.pecah) {
          g.pecah = 0.001;
          jumlahPecah += 1;
          aktivitasTerakhir = waktu;
          mulai('kaget');
          if (jumlahPecah % 5 === 0) taburKonfeti();
          kabari('gelembung', jumlahPecah, di);
        }
      } else if (bagian === 'kepala') aksi('geli', 'geli', kombo, di);
      else if (bagian === 'badan') aksi('putar', 'putar', kombo, di);
      else if (bagian === 'tangan') aksi('lambai', 'tos', kombo, di);
      else if (bagian === 'busa') aksi('kaget', 'busa', kombo, di);
    };

    const posisiPersen = (e) => {
      const kotak = layar.getBoundingClientRect();
      return {
        x: ((e.clientX - kotak.left) / kotak.width) * 100,
        y: ((e.clientY - kotak.top) / kotak.height) * 100,
      };
    };

    const elus = (di) => {
      if (reaksi?.nama === 'elus' && waktu - reaksi.mulai < 1) {
        aktivitasTerakhir = waktu;
        return;
      }
      aksi('elus', 'elus', undefined, di);
    };

    const gerakPenunjuk = (e) => {
      const kotak = layar.getBoundingClientRect();
      arah.x = jepit((e.clientX - (kotak.left + kotak.width / 2)) / (window.innerWidth / 2.4), -1, 1);
      arah.y = jepit((e.clientY - (kotak.top + kotak.height * 0.35)) / (window.innerHeight / 2), -1, 1);
      if (terlihat) bangunkan();

      if (geser) {
        const dx = e.clientX - geser.x;
        geser.jarak += Math.abs(dx) + Math.abs(e.clientY - geser.y);
        geser.x = e.clientX;
        geser.y = e.clientY;
        if (!geser.dipakai) putarGeser += dx * 0.016;
      } else if (e.target === layar) {
        const objek = kenai(e);
        disorot = Boolean(objek);
        layar.style.cursor = objek ? 'pointer' : 'grab';
        // Mengusap kepala bolak-balik dihitung sebagai elusan
        const diKepala = ['kepala', 'busa'].includes(objek?.userData.bagian);
        if (diKepala && usapTerakhir) {
          usapan += Math.hypot(e.clientX - usapTerakhir.x, e.clientY - usapTerakhir.y);
        } else usapan = 0;
        usapTerakhir = { x: e.clientX, y: e.clientY };
        if (usapan > 260) {
          usapan = 0;
          elus(posisiPersen(e));
        }
      }
    };

    const tekan = (e) => {
      geser = {
        x: e.clientX, y: e.clientY, jarak: 0, mulai: waktu, dipakai: false,
        objek: kenai(e), di: posisiPersen(e),
      };
      layar.setPointerCapture(e.pointerId);
      layar.style.cursor = 'grabbing';
      bangunkan();
    };
    const lepas = () => {
      if (!geser) return;
      if (!geser.dipakai) {
        if (geser.jarak < 10) ketuk(geser.objek, geser.di);
        else if (Math.abs(putarGeser) > 3) aksi('pusing');
      }
      geser = null;
      layar.style.cursor = 'grab';
    };
    const batal = () => {
      geser = null;
    };
    const keluar = () => {
      disorot = false;
      usapan = 0;
      usapTerakhir = null;
    };
    const tanpaMenu = (e) => e.preventDefault(); // tekan lama di ponsel dipakai untuk mengelus

    // Kilo ikut bereaksi saat penunjuk atau fokus berada di tombol bertanda data-kilo
    let tandaTerakhir = null;
    const sorotTombol = (e) => {
      const el = e.target instanceof Element ? e.target.closest('[data-kilo]') : null;
      if (el === tandaTerakhir) return;
      tandaTerakhir = el;
      if (!el || !terlihat) return;
      if (el.dataset.kilo === 'pesan') aksi('joget', 'pesan');
      if (el.dataset.kilo === 'estimasi') aksi('tunjuk', 'estimasi');
    };

    window.addEventListener('pointermove', gerakPenunjuk, { passive: true });
    layar.addEventListener('pointerdown', tekan);
    layar.addEventListener('pointerup', lepas);
    layar.addEventListener('pointercancel', batal);
    layar.addEventListener('pointerleave', keluar);
    layar.addEventListener('contextmenu', tanpaMenu);
    document.addEventListener('pointerover', sorotTombol);
    document.addEventListener('focusin', sorotTombol);

    // ---------- Animasi ----------
    const kini = poseDiam(); // pose yang sedang tampil, dilunakkan menuju target
    let raf = 0;
    let lalu = performance.now();

    const animasi = (sekarang) => {
      raf = requestAnimationFrame(animasi);
      const dt = Math.min((sekarang - lalu) / 1000, 0.05);
      lalu = sekarang;
      if (!terlihat || document.hidden) return;
      waktu += dt;

      if (waktu === dt) mulai('lambai'); // sapaan pembuka

      if (!tidur && !diam && waktu - aktivitasTerakhir > TIDUR_SETELAH) {
        tidur = true;
        reaksi = null;
        kabari('tidur');
      }
      if (!tidur && !reaksi && !diam && waktu > spontanBerikut) {
        const nama = SPONTAN[Math.floor(Math.random() * SPONTAN.length)];
        mulai(nama);
        efek(nama, nama);
        spontanBerikut = waktu + acak(9, 14);
      }

      // Tekan lama pada Kilo = elusan
      const bagianDitekan = geser?.objek?.userData.bagian;
      if (bagianDitekan && bagianDitekan !== 'gelembung' && geser.jarak < 10 && waktu - geser.mulai > 0.55) {
        geser.dipakai = true;
        geser.mulai = waktu - 0.1; // diulang selama masih ditekan
        elus(geser.di);
      }

      const target = poseDiam();
      target.kepalaY = arah.x * 0.52;
      target.kepalaX = arah.y * 0.24;
      target.kepalaZ = Math.sin(waktu * 0.7) * 0.07 * gerak; // kepala miring-miring manja
      if (disorot) {
        target.kepalaZ = 0.14;
        target.besarMata = 1.14;
        target.mulut = 'tawa';
      }

      let putar = 0;
      let salto = 0;
      if (tidur) {
        Object.assign(target, {
          kepalaX: 0.22, kepalaY: 0, kepalaZ: 0.16, mata: 'pejam', mulut: 'bulat',
          lenganKiri: -0.3, lenganKanan: 0.3, besarMata: 1,
        });
      } else if (reaksi) {
        const t = waktu - reaksi.mulai;
        const p = t / DURASI[reaksi.nama];
        if (p >= 1) reaksi = null;
        else {
          poseReaksi(target, reaksi.nama, t, p);
          const halus = THREE.MathUtils.smootherstep(p, 0, 1);
          if (reaksi.nama === 'putar') putar = halus * Math.PI * 2 * gerak;
          if (reaksi.nama === 'salto') salto = -halus * Math.PI * 2 * gerak;
          if (reaksi.nama === 'mandi') putar = Math.sin(t * 8) * 0.45 * gerak;
        }
      }

      // Lunakkan perpindahan pose
      const k = 1 - Math.exp(-dt * 14);
      for (const kunci of Object.keys(target)) {
        if (typeof target[kunci] === 'number') kini[kunci] += (target[kunci] - kini[kunci]) * k;
        else kini[kunci] = target[kunci];
      }

      // Putaran geser kembali ke depan lewat jalan terdekat
      if (!geser) {
        const depan = Math.round(putarGeser / (Math.PI * 2)) * Math.PI * 2;
        putarGeser += (depan - putarGeser) * (1 - Math.exp(-dt * 4));
      }

      const napas = Math.sin(waktu * (tidur ? 1.4 : 2.4)) * gerak;
      const tinggi = kini.y * gerak;
      const gepeng = 1 + (kini.gepeng - 1) * gerak + napas * 0.012;

      // Salto berporos di tengah badan, bukan di telapak kaki
      const poros = 1.4;
      kilo.akar.position.set(
        kini.x * gerak,
        tinggi + poros * (1 - Math.cos(salto)),
        -poros * Math.sin(salto),
      );
      kilo.akar.rotation.set(salto, arah.x * 0.16 + putar + putarGeser, kini.miring * gerak);
      kilo.tubuh.scale.set(1 / Math.sqrt(gepeng), gepeng, 1 / Math.sqrt(gepeng));
      kilo.kepala.rotation.set(kini.kepalaX, kini.kepalaY, kini.kepalaZ + napas * 0.018);
      kilo.lenganKiri.rotation.z = kini.lenganKiri - napas * 0.04;
      kilo.lenganKanan.rotation.z = kini.lenganKanan + napas * 0.04;
      // Tangan yang terangkat digeser keluar dan ke depan agar tidak tertutup kepala
      for (const [sisi, lengan] of [[-1, kilo.lenganKiri], [1, kilo.lenganKanan]]) {
        const angkat = jepit(Math.abs(lengan.rotation.z) - 0.9, 0, 1);
        lengan.position.x = sisi * (0.64 + angkat * 0.14);
        lengan.position.z = 0.16 + angkat * 0.24;
        lengan.rotation.x = kini.lenganMaju;
      }

      goyangBusa = Math.max(0, goyangBusa - dt * 0.9);
      kilo.busa.rotation.z = Math.sin(waktu * 14) * 0.16 * goyangBusa * gerak + napas * 0.03;

      if (waktu > kedipBerikut) {
        kedipSisa = 0.14;
        kedipBerikut = waktu + acak(1.8, 4.5);
      }
      kedipSisa = Math.max(0, kedipSisa - dt);

      for (const m of kilo.mata) {
        m.grup.position.set(m.x + arah.x * 0.045, m.y - arah.y * 0.04, 0);
        m.buka.visible = kini.mata === 'buka';
        m.senang.visible = kini.mata === 'senang';
        m.pejam.visible = kini.mata === 'pejam';
        m.buka.scale.set(kini.besarMata, kini.besarMata * (kedipSisa > 0 ? 0.1 : 1), 1);
      }
      kilo.senyum.visible = kini.mulut === 'senyum';
      kilo.tawa.visible = kini.mulut === 'tawa';
      kilo.bulat.visible = kini.mulut === 'bulat';

      kilo.bayangan.scale.setScalar(1 - tinggi * 0.35);
      kilo.bayangan.material.opacity = 1 - tinggi * 0.5;

      const deras = reaksi?.nama === 'mandi' ? 4.5 : 1;
      for (const g of gelembung) {
        if (g.pecah) {
          g.pecah += dt;
          g.mesh.scale.setScalar(g.ukuran * (1 + g.pecah * 6));
          g.mesh.material.opacity = Math.max(0, 0.45 - g.pecah * 2.4);
          if (g.pecah > 0.9) g.lahir(-0.2);
        } else {
          g.mesh.position.y += g.laju * deras * dt * gerak;
          g.mesh.position.x = g.dasarX + Math.sin(waktu * 1.3 + g.fase) * 0.14 * gerak;
          if (g.mesh.position.y > 4.8) g.lahir(-0.2);
        }
      }

      for (const h of hati) {
        if (!h.ukuran) continue;
        h.umur += dt;
        const p = h.umur / 1.5;
        h.mesh.visible = p > 0 && p < 1;
        if (p >= 1) h.ukuran = 0;
        if (!h.mesh.visible) continue;
        h.mesh.position.set(h.x + Math.sin(h.umur * 5 + h.x) * 0.1, h.y + p * 1.1, 1.1);
        h.mesh.rotation.z = Math.sin(h.umur * 4 + h.x) * 0.25;
        h.mesh.scale.setScalar(h.ukuran * Math.min(1, p * 5));
        h.mesh.material.opacity = Math.min(1, (1 - p) * 2.5);
      }

      for (const c of konfeti) {
        if (!c.aktif) continue;
        c.umur += dt;
        c.vy -= 4.2 * dt;
        c.mesh.position.x += c.vx * dt;
        c.mesh.position.y += c.vy * dt;
        c.mesh.rotation.set(c.umur * c.putar, c.umur * c.putar * 0.6, c.vx);
        c.mesh.material.opacity = Math.min(1, (1.8 - c.umur) * 2);
        c.aktif = c.umur < 1.8;
        c.mesh.visible = c.aktif;
      }

      renderer.render(scene, kamera);
    };
    raf = requestAnimationFrame(animasi);

    return () => {
      cancelAnimationFrame(raf);
      if (apiRef) apiRef.current = null;
      window.removeEventListener('pointermove', gerakPenunjuk);
      layar.removeEventListener('pointerdown', tekan);
      layar.removeEventListener('pointerup', lepas);
      layar.removeEventListener('pointercancel', batal);
      layar.removeEventListener('pointerleave', keluar);
      layar.removeEventListener('contextmenu', tanpaMenu);
      document.removeEventListener('pointerover', sorotTombol);
      document.removeEventListener('focusin', sorotTombol);
      pengamatUkuran.disconnect();
      pengamatLayar.disconnect();
      scene.traverse((obj) => {
        obj.geometry?.dispose();
        for (const m of [obj.material].flat()) {
          m?.map?.dispose();
          m?.dispose();
        }
      });
      ruang.dispose();
      lingkungan.dispose();
      renderer.dispose();
      layar.remove();
    };
  }, [apiRef]);

  return <div ref={wadahRef} aria-hidden="true" className="h-84 w-full sm:h-[26rem]" />;
}
