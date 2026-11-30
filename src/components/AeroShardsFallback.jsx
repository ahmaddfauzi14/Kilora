'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createStudioEnvironment } from '@/components/landing/laundrySceneBuilder';

const LEVELS = 5;
const DEPTHS = [2.7, 3.9, 5.6, 8.1, 11.6];
const SHARE = [0.26, 0.23, 0.2, 0.17, 0.14];
const GROWTH = [1, 1.3, 1.8, 2.6, 3.6];
const FADE = [1, 0.8, 0.54, 0.34, 0.22];
const FULL_SLOPES = [
  [0.22, -0.76],
  [-0.7, 0.04],
  [0.56, -0.06],
  [-0.24, 0.62],
  [0.78, 0.28],
];
const TAU = Math.PI * 2;

function createRng(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createShardGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.0);
  shape.lineTo(0.36, -0.42);
  shape.lineTo(0, -0.78);
  shape.lineTo(-0.34, -0.45);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * Fallback WebGL/Three.js untuk <AeroShards /> apabila WebGPU tidak tersedia di browser.
 * Menampilkan pita pecahan kaca cyan-biru bertingkat kedalaman dengan interaksi kursor & klik.
 */
export default function AeroShardsFallback({
  shardColor = '#06b6d4',
  accentColor = '#3b82f6',
  count = 900,
  paused = false,
  className = '',
}) {
  const containerRef = useRef(null);
  const pausedRef = useRef(paused);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return undefined;
    }

    const w0 = Math.max(container.clientWidth, 1);
    const h0 = Math.max(container.clientHeight, 1);
    const isMobile = w0 < 768;
    const totalCount = isMobile ? Math.min(count, 450) : Math.min(count, 950);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w0, h0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = createStudioEnvironment(renderer);
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(42, w0 / h0, 0.1, 40);
    camera.position.set(0, 0, 4);

    // Pencahayaan studio cerah untuk efek kaca lembut (lightMode)
    const hemi = new THREE.HemisphereLight(0xffffff, 0xe0f2fe, 1.5);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
    keyLight.position.set(-3, 5, 6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.1);
    rimLight.position.set(5, -2, 3);
    scene.add(rimLight);

    const shardGeo = createShardGeometry();
    const shardMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xffffff),
      emissive: new THREE.Color(0xe0f2fe),
      emissiveIntensity: 0.28,
      roughness: 0.18,
      metalness: 0.08,
      transparent: true,
      opacity: 0.42,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const mesh = new THREE.InstancedMesh(shardGeo, shardMat, totalCount);
    mesh.frustumCulled = false;
    scene.add(mesh);

    // Marker '+' halus di beberapa kedalaman
    const markerCount = isMobile ? 24 : 48;
    const plusGroup = new THREE.Group();
    const markerMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(accentColor),
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const hBarGeo = new THREE.PlaneGeometry(0.055, 0.008);
    const vBarGeo = new THREE.PlaneGeometry(0.008, 0.055);
    const rng = createRng(1337);

    const markerSeeds = [];
    for (let i = 0; i < markerCount; i += 1) {
      const mGroup = new THREE.Group();
      mGroup.add(new THREE.Mesh(hBarGeo, markerMat));
      mGroup.add(new THREE.Mesh(vBarGeo, markerMat));
      const depth = DEPTHS[i % LEVELS];
      mGroup.position.set(
        (rng() - 0.5) * 7.5,
        (rng() - 0.5) * 4.2,
        4 - depth
      );
      const s = 0.8 + rng() * 0.6;
      mGroup.scale.setScalar(s);
      plusGroup.add(mGroup);
      markerSeeds.push({
        group: mGroup,
        baseX: mGroup.position.x,
        baseY: mGroup.position.y,
        speed: 0.06 + rng() * 0.06,
      });
    }
    scene.add(plusGroup);

    const baseColor = new THREE.Color(shardColor);
    const tintColor = new THREE.Color(accentColor);
    const workColor = new THREE.Color();

    const shards = [];
    let made = 0;
    for (let level = 0; level < LEVELS; level += 1) {
      const amount =
        level === LEVELS - 1 ? totalCount - made : Math.round(totalCount * SHARE[level]);
      made += amount;
      for (let i = 0; i < amount; i += 1) {
        const flat = rng() * 2 - 1;
        const idx = shards.length;
        workColor.copy(baseColor).lerp(tintColor, rng() * 0.72);
        // Padukan dengan putih agar tetap lembut & jernih di mode terang
        workColor.lerp(new THREE.Color(0xffffff), 0.35 + 0.35 * (1 - FADE[level]));
        mesh.setColorAt(idx, workColor);

        shards.push({
          level,
          phase: (i + rng()) / Math.max(amount, 1),
          lane: Math.sign(flat) * Math.pow(Math.abs(flat), 0.85),
          layer: (rng() - 0.5) * 0.18,
          size: (0.65 + rng() * 0.9) * GROWTH[level] * 0.065,
          twistOffset: rng() * TAU,
          bank: (rng() - 0.5) * 0.6,
          yaw: (rng() - 0.5) * 0.5,
          pitch: (rng() - 0.5) * 0.4,
          flutter: rng() * TAU,
          flutterSpeed: 0.5 + rng() * 0.7,
          pushX: 0,
          pushY: 0,
          flash: 0,
        });
      }
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    const pointer = { x: 0.5, y: 0.5, inside: false, yaw: 0, pitch: 0 };
    const pulses = [];

    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      pointer.x = (e.clientX - rect.left) / Math.max(rect.width, 1);
      pointer.y = (e.clientY - rect.top) / Math.max(rect.height, 1);
      pointer.inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
    };

    const onPointerDown = (e) => {
      if (e.button !== 0) return;
      if (
        e.target instanceof Element &&
        e.target.closest('a, button, input, textarea, select, label, [role="button"]')
      ) {
        return;
      }
      const rect = container.getBoundingClientRect();
      const aspect = rect.width / Math.max(rect.height, 1);
      pulses.push({
        x: ((e.clientX - rect.left) / Math.max(rect.width, 1) * 2 - 1) * aspect,
        y: 1 - ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2,
        age: 0,
      });
      if (pulses.length > 4) pulses.shift();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 1);
      const h = Math.max(entry.contentRect.height, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dummy = new THREE.Object3D();
    let rafId = 0;
    let last = performance.now();
    let clock = 0;
    let visible = true;

    const visObserver = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
    });
    visObserver.observe(container);

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden || !visible) {
        last = now;
        return;
      }

      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const moving = !pausedRef.current && !reducedMotion;
      if (moving) clock += dt;

      const aspect = container.clientWidth / Math.max(container.clientHeight, 1);
      const targetYaw = pointer.inside && !reducedMotion ? (pointer.x - 0.5) * 0.14 : 0;
      const targetPitch = pointer.inside && !reducedMotion ? (pointer.y - 0.5) * 0.08 : 0;
      pointer.yaw += (targetYaw - pointer.yaw) * Math.min(1, dt * 4);
      pointer.pitch += (targetPitch - pointer.pitch) * Math.min(1, dt * 4);

      camera.position.set(
        Math.sin(pointer.yaw) * 4,
        Math.sin(pointer.pitch) * 4,
        Math.cos(pointer.yaw) * 4
      );
      camera.lookAt(0, 0, 0);

      for (const p of pulses) p.age += dt;
      while (pulses.length && pulses[0].age > 2.2) pulses.shift();

      const cursorWorldX = (pointer.x - 0.5) * 2.6 * aspect;
      const cursorWorldY = (0.5 - pointer.y) * 2.4;

      for (let i = 0; i < shards.length; i += 1) {
        const sh = shards[i];
        const level = sh.level;
        const depth = DEPTHS[level];
        const depthScale = depth / 4;
        const s = (sh.phase + clock * (0.022 / depthScale)) % 1;

        const slope = FULL_SLOPES[level];
        const u = -1.32 + 2.64 * s;
        const v =
          slope[0] +
          (slope[1] - slope[0]) * s +
          0.11 * Math.sin(s * TAU * 0.7 + level * 2.3) +
          0.045 * Math.sin(s * TAU * 1.9 + level);
        const d = depth + 0.35 * Math.sin(s * Math.PI * 1.4 + level * 1.9);

        const baseX = (u * aspect * d) / 4;
        const baseY = (v * d) / 4;
        const baseZ = 4 - d;

        const spread = (0.16 + 0.036 * depth) * (0.8 + 0.3 * Math.sin(s * TAU * 1.3 + level));
        const angle = s * TAU * 0.65 + clock * 0.16 + level * 1.7;
        const billow =
          0.15 * depthScale * Math.sin(s * TAU * 1.3 - clock * 0.5 + level * 1.1);

        let x = baseX + Math.sin(angle) * sh.lane * spread;
        let y = baseY + Math.cos(angle) * sh.lane * spread + billow;
        const z = baseZ + sh.layer * depthScale;

        // Interaksi kursor ringan menyibak pecahan kaca
        if (pointer.inside && !reducedMotion) {
          const dx = x - cursorWorldX * depthScale;
          const dy = y - cursorWorldY * depthScale;
          const dist = Math.hypot(dx, dy);
          const reach = 0.55 * depthScale;
          if (dist < reach && dist > 0.001) {
            const strength = (1 - dist / reach) * 0.24 * depthScale;
            sh.pushX += ((dx / dist) * strength - sh.pushX) * Math.min(1, dt * 8);
            sh.pushY += ((dy / dist) * strength - sh.pushY) * Math.min(1, dt * 8);
          } else {
            sh.pushX *= Math.exp(-dt * 5);
            sh.pushY *= Math.exp(-dt * 5);
          }
        } else {
          sh.pushX *= Math.exp(-dt * 5);
          sh.pushY *= Math.exp(-dt * 5);
        }

        let ringBoost = 0;
        for (const p of pulses) {
          const radius = Math.max(0, p.age - level * 0.07) * 2.3;
          const dist = Math.hypot(x / (aspect * depthScale) - p.x, y / depthScale - p.y);
          const band = Math.exp(-Math.pow(dist - radius, 2) / 0.025) * Math.max(0, 1 - p.age / 2.2);
          ringBoost += band;
        }
        sh.flash += (ringBoost - sh.flash) * Math.min(1, dt * 10);

        x += sh.pushX;
        y += sh.pushY;

        const taper = Math.sin(s * Math.PI);
        const finalScale = sh.size * (0.4 + 0.6 * taper) * (1 + sh.flash * 0.35);

        dummy.position.set(x, y, z);
        dummy.rotation.set(
          sh.pitch + Math.sin(clock * 0.7 + sh.flutter) * 0.25 + sh.flash * 1.4,
          sh.yaw + angle * 0.5 + sh.bank,
          Math.atan2(slope[1] - slope[0], 2.64) + sh.twistOffset * 0.15 + Math.sin(clock * sh.flutterSpeed + sh.flutter) * 0.18
        );
        dummy.scale.setScalar(finalScale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;

      for (const m of markerSeeds) {
        m.group.position.x = ((m.baseX - clock * m.speed + 4.5) % 9) - 4.5;
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      resizeObserver.disconnect();
      visObserver.disconnect();
      shardGeo.dispose();
      shardMat.dispose();
      hBarGeo.dispose();
      vBarGeo.dispose();
      markerMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [accentColor, count, shardColor]);

  return (
    <div
      ref={containerRef}
      className={['relative h-full w-full overflow-hidden', className].filter(Boolean).join(' ')}
    />
  );
}
