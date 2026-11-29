'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  buildFoldedLaundryStack,
  buildParticlesAndShockwave,
  buildWashingMachine,
  createContactShadowTexture,
  createStudioEnvironment,
} from '@/components/landing/laundrySceneBuilder';

function checkWebGLSupport() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

/**
 * Fallback visual bersih berwarna silver metalik apabila perangkat tidak mendukung WebGL.
 */
function StaticLaundryFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center p-6">
      <div className="relative flex h-72 w-60 flex-col items-center justify-between rounded-3xl border border-white/20 bg-gradient-to-br from-slate-800/80 via-slate-900/80 to-indigo-950/80 p-5 shadow-xl sm:h-80 sm:w-68">
        <div className="flex w-full items-center justify-between border-b border-white/15 pb-3">
          <div className="h-3 w-12 rounded-full bg-white/20" />
          <div className="h-6 w-6 rounded-full border-2 border-cyan-400 bg-slate-900" />
          <div className="flex h-5 w-14 items-center justify-center rounded bg-slate-950 text-[9px] font-mono text-cyan-300">
            00:42
          </div>
        </div>
        <div className="relative flex h-40 w-40 items-center justify-center rounded-full border-8 border-slate-700 bg-gradient-to-br from-[#235DDF]/50 via-slate-900 to-cyan-950/60 shadow-inner">
          <div className="h-24 w-24 rounded-full border-4 border-[#A5F3FC]/70 bg-gradient-to-tr from-[#3770EE]/30 to-[#A5F3FC]/30" />
        </div>
        <p className="text-xs font-semibold text-slate-200">Silver Front-Load 3D</p>
      </div>
    </div>
  );
}

/**
 * Tampilan 3D statis untuk hero beranda:
 * menampilkan mesin cuci front-load silver, tumpukan pakaian bersih terlipat,
 * dan gelembung sabun tanpa animasi scroll.
 */
export default function LaundryExperienceCanvas() {
  const containerRef = useRef(null);
  const [webglReady] = useState(() => checkWebGLSupport());

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !webglReady) return;

    const initialW = Math.max(container.clientWidth, 1);
    const initialH = Math.max(container.clientHeight, 1);
    const isNarrow = initialW < 520;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      isNarrow ? 42 : 35,
      initialW / initialH,
      0.1,
      50
    );

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initialW, initialH);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !isNarrow;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const envTexture = createStudioEnvironment(renderer);
    scene.environment = envTexture;

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.15);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffcf5, 2.0);
    keyLight.position.set(4.8, 6.8, 6.2);
    keyLight.castShadow = !isNarrow;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 1.1);
    fillLight.position.set(-5.8, 3.2, 3.5);
    scene.add(fillLight);

    const backRimLight = new THREE.DirectionalLight(0xffffff, 1.35);
    backRimLight.position.set(-2.5, 4.5, -5.5);
    scene.add(backRimLight);

    const machine = buildWashingMachine();
    const foldedStack = buildFoldedLaundryStack();
    const fx = buildParticlesAndShockwave(isNarrow);

    const shadowTex = createContactShadowTexture();
    const shadowFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 3.8),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      })
    );
    shadowFloor.rotation.x = -Math.PI / 2;

    scene.add(machine.root);
    scene.add(foldedStack);
    scene.add(fx.group);
    scene.add(shadowFloor);

    // Sembunyikan percikan & cincin ledakan — hanya tampilkan komposisi statis yang bersih
    fx.dropletMesh.visible = false;
    for (const sr of fx.shockRings) {
      sr.mesh.visible = false;
    }

    // Posisi statis pakaian di dalam drum
    for (const c of machine.drumClothes) {
      const a = -0.65 * (1 - (c.index % 3) * 0.06) + c.offset;
      const radius = 0.28 + Math.sin(a * 2 + c.index) * 0.04 - (c.index % 2) * 0.14;
      c.holder.position.set(
        Math.cos(a) * radius,
        Math.sin(a) * radius - 0.04,
        ((c.index % 4) - 1.5) * 0.07 + 0.04
      );
      c.holder.rotation.set(
        Math.sin(a * 0.7 + c.index) * 0.6,
        Math.cos(a * 0.6 + c.index * 2) * 0.7,
        a + Math.PI / 2 + Math.sin(a * 1.3) * 0.5
      );
      c.uniforms.uTime.value = c.index;
    }

    machine.coreLight.intensity = 0.35;
    machine.coreGlowMat.opacity = 0;
    foldedStack.visible = true;

    const dummy = new THREE.Object3D();

    const layoutAndRender = (w, h) => {
      const narrowNow = w < 520;
      const scale = narrowNow ? 0.78 : 0.92;

      camera.fov = narrowNow ? 42 : 35;
      camera.aspect = w / Math.max(h, 1);
      camera.position.set(0, 0.28, narrowNow ? 7.2 : 6.1);
      camera.lookAt(0.1, -0.1, 0);
      camera.updateProjectionMatrix();

      machine.root.position.set(narrowNow ? -0.35 : -0.58, -0.02, 0);
      machine.root.rotation.set(0.04, -0.26, 0);
      machine.root.scale.setScalar(scale);

      shadowFloor.position.set(
        machine.root.position.x,
        -1.28 * scale,
        machine.root.position.z
      );
      shadowFloor.scale.setScalar(scale);

      foldedStack.scale.setScalar(narrowNow ? 0.44 : 0.58);
      foldedStack.position.set(narrowNow ? 0.75 : 1.08, -0.62, 0.78);
      foldedStack.rotation.set(0, -0.38, 0);

      for (let i = 0; i < fx.bubbleSeeds.length; i++) {
        const b = fx.bubbleSeeds[i];
        dummy.position.set(b.x * 0.85, b.y * 0.7, b.z * 0.7);
        dummy.scale.setScalar(b.radius * scale * 0.85);
        dummy.updateMatrix();
        fx.bubbleMesh.setMatrixAt(i, dummy.matrix);
      }
      fx.bubbleMesh.instanceMatrix.needsUpdate = true;

      renderer.setSize(w, h);
      renderer.render(scene, camera);
    };

    layoutAndRender(initialW, initialH);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 1);
      const h = Math.max(entry.contentRect.height, 1);
      layoutAndRender(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      envTexture.dispose();
      shadowTex.dispose();
      machine.fabricBump.dispose();
      scene.traverse((obj) => {
        obj.geometry?.dispose();
        for (const m of [obj.material].flat()) {
          m?.map?.dispose();
          m?.bumpMap?.dispose();
          m?.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [webglReady]);

  if (!webglReady) {
    return <StaticLaundryFallback />;
  }

  return (
    <div aria-hidden="true" className="relative h-full w-full">
      <div ref={containerRef} className="absolute inset-0" />
    </div>
  );
}
