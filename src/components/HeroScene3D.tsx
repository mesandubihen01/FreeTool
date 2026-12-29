import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

function detectCapabilities(): {
  allowWebGL: boolean;
  isSoftwareGl: boolean;
} {
  if (typeof window === 'undefined') {
    return { allowWebGL: false, isSoftwareGl: false };
  }
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const smallMobile = window.innerWidth < 768;
  if (reducedMotion || smallMobile) {
    return { allowWebGL: false, isSoftwareGl: false };
  }

  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) {
      return { allowWebGL: false, isSoftwareGl: false };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Microsoft Basic|Software/i.test(rendererStr);
    return { allowWebGL: true, isSoftwareGl };
  } catch {
    return { allowWebGL: false, isSoftwareGl: false };
  }
}

function createCircuitTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#071329';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(34, 211, 238, 0.34)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }

    ctx.fillStyle = '#38bdf8';
    for (let x = 32; x < 256; x += 64) {
      for (let y = 32; y < 256; y += 64) {
        ctx.beginPath();
        ctx.arc(x, y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function HeroScene3D() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallbackActive, setFallbackActive] = useState(false);

  useEffect(() => {
    const { allowWebGL, isSoftwareGl } = detectCapabilities();
    if (!allowWebGL) {
      setFallbackActive(true);
      return;
    }

    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: isSoftwareGl ? 'low-power' : 'high-performance',
      });
    } catch {
      setFallbackActive(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 1.75));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.15, 6.2);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;

    // 3-point architectural lighting rig
    const keyLight = new THREE.DirectionalLight(0x60a5fa, 2.2);
    keyLight.position.set(4, 5, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x06b6d4, 1.8);
    rimLight.position.set(-4, -2, -3);
    scene.add(rimLight);

    const accentLight = new THREE.PointLight(0xf97316, 1.2, 12);
    accentLight.position.set(2.5, -1.8, 2.5);
    scene.add(accentLight);

    // Architectural Sculpture Group (6 cohesive elements)
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const circuitTex = createCircuitTexture();

    const coreGeo = new THREE.OctahedronGeometry(1.18, 1);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f2552,
      map: circuitTex,
      metalness: 0.72,
      roughness: 0.22,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      emissive: 0x071a38,
      emissiveIntensity: 0.45,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    rootGroup.add(coreMesh);

    const cageGeo = new THREE.IcosahedronGeometry(1.48, 1);
    const cageMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      wireframe: true,
      transparent: true,
      opacity: 0.26,
    });
    const cageMesh = new THREE.Mesh(cageGeo, cageMat);
    rootGroup.add(cageMesh);

    const ringPrimaryGeo = new THREE.TorusGeometry(2.05, 0.035, 16, 96);
    const ringPrimaryMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      metalness: 0.85,
      roughness: 0.18,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
    });
    const ringPrimary = new THREE.Mesh(ringPrimaryGeo, ringPrimaryMat);
    ringPrimary.rotation.x = Math.PI / 2.7;
    ringPrimary.rotation.y = 0.28;
    rootGroup.add(ringPrimary);

    const ringSecondaryGeo = new THREE.TorusGeometry(2.42, 0.02, 12, 96);
    const ringSecondaryMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      metalness: 0.65,
      roughness: 0.28,
      emissive: 0xc2410c,
      emissiveIntensity: 0.25,
    });
    const ringSecondary = new THREE.Mesh(ringSecondaryGeo, ringSecondaryMat);
    ringSecondary.rotation.x = -Math.PI / 3.2;
    ringSecondary.rotation.z = 0.52;
    rootGroup.add(ringSecondary);

    // Instanced orbital network nodes + delicate connecting starfield
    const nodeCount = 26;
    const nodeGeo = new THREE.SphereGeometry(0.052, 12, 12);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.4,
    });
    const nodesMesh = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
    const dummy = new THREE.Object3D();
    const nodeOrbits = Array.from({ length: nodeCount }, (_, idx) => {
      const phi = Math.acos(1 - (2 * (idx + 0.5)) / nodeCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * idx;
      const radius = 2.0 + (idx % 3) * 0.36;
      return {
        phi,
        theta,
        radius,
        speed: 0.14 + (idx % 5) * 0.03,
      };
    });
    rootGroup.add(nodesMesh);

    const linePositions = new Float32Array(nodeCount * 6);
    for (let i = 0; i < nodeCount; i++) {
      const orb = nodeOrbits[i];
      const next = nodeOrbits[(i + 3) % nodeCount];
      linePositions[i * 6 + 0] = orb.radius * Math.sin(orb.phi) * Math.cos(orb.theta);
      linePositions[i * 6 + 1] = orb.radius * Math.cos(orb.phi);
      linePositions[i * 6 + 2] = orb.radius * Math.sin(orb.phi) * Math.sin(orb.theta);
      linePositions[i * 6 + 3] = next.radius * Math.sin(next.phi) * Math.cos(next.theta);
      linePositions[i * 6 + 4] = next.radius * Math.cos(next.phi);
      linePositions[i * 6 + 5] = next.radius * Math.sin(next.phi) * Math.sin(next.theta);
    }
    const networkGeo = new THREE.BufferGeometry();
    networkGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    const networkMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.2,
    });
    const networkLines = new THREE.LineSegments(networkGeo, networkMat);
    rootGroup.add(networkLines);

    let pointerX = 0;
    let pointerY = 0;
    const handlePointerMove = (ev: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerX = ((ev.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((ev.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth, 280);
      const h = Math.max(container.clientHeight, 280);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    const startTime = performance.now();

    const afterDraw = (fn: () => void) => {
      if (isSoftwareGl) {
        timerId = window.setTimeout(fn, 48);
      } else {
        rafId = window.requestAnimationFrame(fn);
      }
    };

    const tick = () => {
      if (disposed) return;
      const t = (performance.now() - startTime) * 0.001;

      coreMesh.rotation.y = t * 0.28;
      coreMesh.rotation.x = Math.sin(t * 0.4) * 0.14;
      cageMesh.rotation.y = -t * 0.18;
      ringPrimary.rotation.z = t * 0.24;
      ringSecondary.rotation.y = -t * 0.19;
      networkLines.rotation.y = t * 0.08;

      for (let i = 0; i < nodeCount; i++) {
        const orb = nodeOrbits[i];
        const a = orb.theta + t * orb.speed;
        dummy.position.set(
          orb.radius * Math.sin(orb.phi) * Math.cos(a),
          orb.radius * Math.cos(orb.phi) + Math.sin(t + i) * 0.08,
          orb.radius * Math.sin(orb.phi) * Math.sin(a)
        );
        const s = 0.8 + Math.sin(t * 2 + i) * 0.22;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        nodesMesh.setMatrixAt(i, dummy.matrix);
      }
      nodesMesh.instanceMatrix.needsUpdate = true;

      // Gentle cursor parallax with clamped range
      const targetRotY = THREE.MathUtils.clamp(pointerX * 0.28, -0.35, 0.35);
      const targetRotX = THREE.MathUtils.clamp(-pointerY * 0.18, -0.25, 0.25);
      rootGroup.rotation.y += (targetRotY - rootGroup.rotation.y) * 0.05;
      rootGroup.rotation.x += (targetRotX - rootGroup.rotation.x) * 0.05;

      renderer.render(scene, camera);
      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      window.removeEventListener('pointermove', handlePointerMove);
      resizeObserver.disconnect();

      coreGeo.dispose();
      coreMat.dispose();
      cageGeo.dispose();
      cageMat.dispose();
      ringPrimaryGeo.dispose();
      ringPrimaryMat.dispose();
      ringSecondaryGeo.dispose();
      ringSecondaryMat.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      networkGeo.dispose();
      networkMat.dispose();
      circuitTex.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallbackActive) {
    return (
      <div
        aria-hidden="true"
        className="w-full h-full relative overflow-hidden flex items-center justify-center"
      >
        <svg
          viewBox="0 0 360 360"
          className="w-72 h-72 opacity-60 text-cyan-400"
          fill="none"
        >
          <circle cx="180" cy="180" r="138" stroke="currentColor" strokeOpacity="0.18" strokeDasharray="6 6" />
          <circle cx="180" cy="180" r="96" stroke="#3B82F6" strokeOpacity="0.28" />
          <polygon points="180,58 286,180 180,302 74,180" stroke="#22D3EE" strokeOpacity="0.35" strokeWidth="1.5" />
          <circle cx="286" cy="180" r="4" fill="#F97316" />
          <circle cx="180" cy="58" r="4" fill="#22D3EE" />
          <circle cx="74" cy="180" r="4" fill="#38BDF8" />
        </svg>
      </div>
    );
  }

  return <div ref={mountRef} aria-hidden="true" className="w-full h-full" />;
}
