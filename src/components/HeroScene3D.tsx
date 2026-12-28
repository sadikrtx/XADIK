import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import {
  activateRuntimeLiteMode,
  detectIsLowPowerDevice,
  isLiteModeActive,
} from '../utils/performanceMode';
import { subscribeScroll } from '../utils/scrollHub';

interface HeroScene3DProps {
  /** Shared normalized pointer/tilt target in range [-1, 1] (no React re-renders). */
  pointerRef: RefObject<{ x: number; y: number }>;
  /** Container used to pause rendering when scrolled out of view. */
  containerRef: RefObject<HTMLElement | null>;
  /** Called once the first WebGL frame has been drawn so the canvas can fade in. */
  onReady?: () => void;
  /** Called if WebGL initialization fails so the static CSS fallback stays visible. */
  onError?: () => void;
}

const WAVE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPointer;
  varying float vElevation;
  varying vec2 vUv;
  varying float vDist;

  // Smooth trigonometric interference field — zero texture lookups, super fast on mobile GPUs
  float waveField(vec2 p, float t) {
    float w1 = sin(p.x * 0.42 + t * 0.42) * cos(p.y * 0.34 - t * 0.28) * 0.85;
    float w2 = sin((p.x * 0.28 - p.y * 0.46) + t * 0.36) * 0.55;
    float w3 = cos(length(p * 0.26 - vec2(0.4, -0.2)) * 2.2 - t * 0.52) * 0.42;
    return w1 + w2 + w3;
  }

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Gentle cursor ripple influence
    vec2 focus = vec2(uPointer.x * 4.5, -uPointer.y * 3.0);
    float dist = length(pos.xy - focus);
    vDist = dist;

    float h = waveField(pos.xy, uTime);
    h += exp(-dist * dist * 0.04) * 0.55 * sin(dist * 0.85 - uTime * 1.4);

    pos.z += h;
    vElevation = h;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const WAVE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  varying float vElevation;
  varying vec2 vUv;
  varying float vDist;

  void main() {
    // Normalize elevation into [0, 1]
    float crest = smoothstep(-1.1, 1.35, vElevation);

    // Subtle glowing topographic contour bands along height isolines
    float contour = abs(fract(vElevation * 2.15) - 0.5);
    float line = 1.0 - smoothstep(0.015, 0.065, contour);

    vec3 deepBase = vec3(0.043, 0.059, 0.078);   // #0B0F14
    vec3 teal = vec3(0.176, 0.831, 0.749);       // #2DD4BF
    vec3 cyan = vec3(0.133, 0.827, 0.933);       // #22D3EE
    vec3 marigold = vec3(0.914, 0.643, 0.149);   // #E9A426 (tiny whisper only)

    float gradMix = smoothstep(0.18, 0.88, vUv.x + crest * 0.25);
    vec3 ridgeColor = mix(teal, cyan, gradMix);

    // Whisper of warm marigold only along the highest sunlit crest on the portrait side
    float goldMask = smoothstep(0.76, 0.98, crest) * smoothstep(0.42, 0.88, vUv.x) * 0.28;
    ridgeColor = mix(ridgeColor, marigold, goldMask);

    // Soft elliptical fade around plane edges so the mesh melts seamlessly into #0B0F14
    vec2 centered = (vUv - 0.5) * 2.0;
    float edgeFade = 1.0 - smoothstep(0.32, 0.98, length(centered * vec2(0.92, 1.05)));

    // Keep left copy side calmer for effortless typography readability
    float copyCalm = mix(0.42, 1.0, smoothstep(0.12, 0.68, vUv.x));

    // Faint mesh surface + crisp luminous isoline ridges
    float surfaceGlow = pow(crest, 2.2) * 0.16;
    float lineGlow = line * (0.14 + crest * 0.44);
    float alpha = (surfaceGlow + lineGlow) * edgeFade * copyCalm;

    vec3 color = mix(deepBase, ridgeColor, clamp(crest * 0.85 + line * 0.55, 0.0, 1.0));
    gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.68));
  }
`;

const WIRE_FRAGMENT_SHADER = /* glsl */ `
  varying float vElevation;
  varying vec2 vUv;

  void main() {
    float crest = smoothstep(-1.0, 1.25, vElevation);
    vec3 teal = vec3(0.176, 0.831, 0.749);
    vec3 cyan = vec3(0.133, 0.827, 0.933);
    vec3 color = mix(teal, cyan, vUv.x);

    vec2 centered = (vUv - 0.5) * 2.0;
    float edgeFade = 1.0 - smoothstep(0.28, 0.96, length(centered * vec2(0.9, 1.05)));
    float copyCalm = mix(0.25, 1.0, smoothstep(0.14, 0.72, vUv.x));
    float alpha = (0.045 + pow(crest, 1.9) * 0.13) * edgeFade * copyCalm;

    gl_FragColor = vec4(color, alpha);
  }
`;

const PARTICLE_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vec3 pos = position;

    // Slow organic vertical drift & gentle lateral sway
    pos.y += sin(uTime * 0.28 + aPhase) * 0.32;
    pos.x += cos(uTime * 0.19 + aPhase * 1.3) * 0.22;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float depth = max(1.5, -mvPosition.z);

    gl_PointSize = clamp(aSize * uPixelRatio * (19.0 / depth), 1.2, 8.5);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.58 + 0.42 * sin(uTime * 0.95 + aPhase * 2.7);
    float depthFade = smoothstep(28.0, 6.0, depth);
    vAlpha = twinkle * depthFade * 0.65;
  }
`;

const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;

    // Soft glowing optical bokeh falloff
    float core = smoothstep(0.5, 0.04, d);
    float alpha = pow(core, 1.8) * vAlpha;
    gl_FragColor = vec4(vColor, alpha);
  }
`;

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function HeroScene3D({ pointerRef, containerRef, onReady, onError }: HeroScene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onReadyRef = useRef(onReady);
  const onErrorRef = useRef(onError);
  onReadyRef.current = onReady;
  onErrorRef.current = onError;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // Bail out cleanly if Lite Mode or WebGL is disabled/unavailable
    if (isLiteModeActive()) {
      onErrorRef.current?.();
      return;
    }

    const isSoftwareGl = detectSoftwareGl();
    const isWeak = detectIsLowPowerDevice();
    const isNarrow = window.innerWidth < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !isWeak,
        alpha: true,
        powerPreference: isWeak ? 'low-power' : 'high-performance',
        stencil: false,
      });
    } catch {
      onErrorRef.current?.();
      return;
    }

    const dpr = isSoftwareGl || isWeak ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x0b0f14, 0);
    renderer.setSize(mount.clientWidth || window.innerWidth, mount.clientHeight || window.innerHeight, false);

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.setAttribute('aria-hidden', 'true');
    mount.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0b0f14, 0.042);

    const width = Math.max(1, mount.clientWidth || window.innerWidth);
    const height = Math.max(1, mount.clientHeight || window.innerHeight);
    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 70);
    camera.position.set(0, 1.35, 11.4);
    camera.lookAt(0, -0.25, 0);

    // Master parallax group
    const rig = new THREE.Group();
    scene.add(rig);

    // Layer 1: Primary flowing teal-cyan topographic mesh wave (tuned segment density)
    const segX = isWeak ? 28 : isNarrow ? 38 : 64;
    const segY = isWeak ? 18 : isNarrow ? 24 : 42;
    const waveGeo = new THREE.PlaneGeometry(34, 20, segX, segY);

    const sharedTimeUniform = { value: 0 };
    const sharedPointerUniform = { value: new THREE.Vector2(0, 0) };

    const waveMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: sharedTimeUniform,
        uPointer: sharedPointerUniform,
      },
      vertexShader: WAVE_VERTEX_SHADER,
      fragmentShader: WAVE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });

    const waveMesh = new THREE.Mesh(waveGeo, waveMat);
    waveMesh.rotation.x = -Math.PI * 0.39;
    waveMesh.position.set(1.2, -2.5, -2.2);
    rig.add(waveMesh);

    // Layer 1b: Subtle precision wireframe overlay tracing the exact wave ridges
    const wireGeo = new THREE.PlaneGeometry(
      34,
      20,
      isWeak ? 18 : isNarrow ? 24 : 38,
      isWeak ? 12 : isNarrow ? 16 : 24
    );
    const wireMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: sharedTimeUniform,
        uPointer: sharedPointerUniform,
      },
      vertexShader: WAVE_VERTEX_SHADER,
      fragmentShader: WIRE_FRAGMENT_SHADER,
      wireframe: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    wireMesh.rotation.x = waveMesh.rotation.x;
    wireMesh.position.copy(waveMesh.position);
    wireMesh.position.y += 0.08;
    rig.add(wireMesh);

    // Layer 1c: Distant elevated horizon wave plane for genuine 3D parallax depth
    const horizonGeo = new THREE.PlaneGeometry(
      38,
      16,
      isWeak ? 16 : isNarrow ? 20 : 32,
      isWeak ? 10 : isNarrow ? 12 : 16
    );
    const horizonMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: sharedTimeUniform,
        uPointer: sharedPointerUniform,
      },
      vertexShader: WAVE_VERTEX_SHADER,
      fragmentShader: WIRE_FRAGMENT_SHADER,
      wireframe: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const horizonMesh = new THREE.Mesh(horizonGeo, horizonMat);
    horizonMesh.rotation.x = Math.PI * 0.44;
    horizonMesh.position.set(0.4, 4.6, -7.8);
    rig.add(horizonMesh);

    // Layer 2: Multi-depth luminous particle field (Prompt 40 v2 tier caps: desktop <=900, mobile <=350, weak <=150)
    const particleCount = isWeak || isSoftwareGl ? 120 : isNarrow ? 280 : 720;
    const positions = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    const phases = new Float32Array(particleCount);
    const colors = new Float32Array(particleCount * 3);

    const colTeal = new THREE.Color(0x2dd4bf);
    const colCyan = new THREE.Color(0x22d3ee);
    const colIce = new THREE.Color(0xf4f1ea);
    const colMarigold = new THREE.Color(0xe9a426);
    const scratchColor = new THREE.Color();

    let seed = 280719;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      const tier = rand();
      const u = rand();
      const x = (Math.pow(u, 0.85) * 2 - 1) * 18 + 1.0;
      const y = (rand() - 0.5) * 12.0 + 0.3;
      // 3 distinct Z-depth strata for obvious mouse/scroll parallax separation
      const z =
        tier > 0.84
          ? 2.0 + rand() * 4.2 // crisp foreground bokeh
          : tier > 0.35
            ? -5.0 + rand() * 7.0 // rich midground cloud
            : -14.0 + rand() * 9.0; // distant atmospheric dust

      positions[i3] = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;

      sizes[i] = tier > 0.84 ? 1.8 + rand() * 2.2 : 0.75 + Math.pow(rand(), 2.0) * 2.1;
      phases[i] = rand() * Math.PI * 2;

      const paletteRoll = rand();
      if (paletteRoll > 0.96) {
        scratchColor.copy(colMarigold);
      } else if (paletteRoll > 0.82) {
        scratchColor.copy(colIce);
      } else if (paletteRoll > 0.42) {
        scratchColor.copy(colCyan);
      } else {
        scratchColor.copy(colTeal);
      }
      colors[i3] = scratchColor.r;
      colors[i3 + 1] = scratchColor.g;
      colors[i3 + 2] = scratchColor.b;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    particleGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    particleGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    const particleMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: sharedTimeUniform,
        uPixelRatio: { value: dpr },
      },
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const particles = new THREE.Points(particleGeo, particleMat);
    rig.add(particles);

    // Sculptural orbital system framing the portrait side with real 3D depth
    const orbitalGroup = new THREE.Group();
    orbitalGroup.position.set(3.2, 0.25, -2.6);
    rig.add(orbitalGroup);

    const arcGeo = new THREE.TorusGeometry(3.85, 0.022, 10, 112);
    const arcMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const arcRing = new THREE.Mesh(arcGeo, arcMat);
    arcRing.rotation.set(0.42, -0.58, 0.22);
    orbitalGroup.add(arcRing);

    const arcRingOuterGeo = new THREE.TorusGeometry(5.15, 0.012, 8, 128);
    const arcRingOuterMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const arcRingOuter = new THREE.Mesh(arcRingOuterGeo, arcRingOuterMat);
    arcRingOuter.rotation.set(-0.28, -0.45, -0.18);
    orbitalGroup.add(arcRingOuter);

    const arcInnerGeo = new THREE.TorusGeometry(2.65, 0.016, 8, 84);
    const arcInnerMat = new THREE.MeshBasicMaterial({
      color: 0xe9a426,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const arcInner = new THREE.Mesh(arcInnerGeo, arcInnerMat);
    arcInner.rotation.set(0.95, 0.25, 0.1);
    orbitalGroup.add(arcInner);

    // Glowing specular node satellites orbiting the rings
    const nodeGeo = new THREE.SphereGeometry(0.085, 12, 12);
    const nodeTealMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.9 });
    const nodeGoldMat = new THREE.MeshBasicMaterial({ color: 0xe9a426, transparent: true, opacity: 0.85 });
    const node1 = new THREE.Mesh(nodeGeo, nodeTealMat);
    node1.position.set(3.85, 0, 0);
    arcRing.add(node1);
    const node2 = new THREE.Mesh(nodeGeo, nodeGoldMat);
    node2.scale.setScalar(0.8);
    node2.position.set(-2.65, 0, 0);
    arcInner.add(node2);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let disposed = false;
    let contextLost = false;
    let isVisible = true;
    let isHeroInView = true;
    let announcedReady = false;
    let frameId = 0;
    let timeoutId = 0;
    let resizeTimer = 0;
    let lastNow = performance.now();
    let elapsed = 0;
    let scrollTilt = 0;
    let degradeStage = 0;
    let lowFpsAccumSec = 0;
    let smoothFps = 60;
    const dampedPointer = { x: 0, y: 0 };

    const handleResize = () => {
      if (disposed || !mount) return;
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = 0;
        if (disposed || !mount) return;
        const w = Math.max(1, mount.clientWidth || window.innerWidth);
        const h = Math.max(1, mount.clientHeight || window.innerHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        const nextDpr = isSoftwareGl || isWeak ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
        renderer.setPixelRatio(nextDpr);
        particleMat.uniforms.uPixelRatio.value = nextDpr;
        renderer.setSize(w, h, false);
      }, 150);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(timeoutId);
      onErrorRef.current?.();
    };

    const onContextRestored = () => {
      contextLost = false;
      lastNow = performance.now();
      scheduleNext();
    };

    const afterDraw = (cb: () => void) => {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed || contextLost) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED) {
              timeoutId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              timeoutId = window.setTimeout(cb, 80);
            }
          };
          timeoutId = window.setTimeout(poll, 5);
          return;
        }
      } catch {
        // fall through to gentle timer
      }
      timeoutId = window.setTimeout(cb, 90);
    };

    const shouldRun = () => !disposed && !contextLost && isVisible && isHeroInView;

    const scheduleNext = () => {
      if (!shouldRun()) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      if (!shouldRun()) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
      lastNow = now;
      elapsed += dt;

      const target = pointerRef.current || { x: 0, y: 0 };
      dampedPointer.x = THREE.MathUtils.damp(dampedPointer.x, target.x, 4.2, dt);
      dampedPointer.y = THREE.MathUtils.damp(dampedPointer.y, target.y, 4.2, dt);

      sharedTimeUniform.value = elapsed;
      sharedPointerUniform.value.set(dampedPointer.x, dampedPointer.y);

      // Clearly perceptible, velvety 3D camera glide + scroll depth pull
      camera.position.x = dampedPointer.x * 1.45;
      camera.position.y = 1.35 - dampedPointer.y * 0.85 - scrollTilt * 1.05;
      camera.position.z = 11.4 - scrollTilt * 1.65;
      camera.lookAt(dampedPointer.x * 0.34, -0.25 + dampedPointer.y * 0.22 - scrollTilt * 0.4, 0);

      particles.rotation.y = elapsed * 0.025 + dampedPointer.x * 0.11;
      particles.rotation.x = dampedPointer.y * 0.08;

      orbitalGroup.rotation.y = dampedPointer.x * 0.36;
      orbitalGroup.rotation.x = -dampedPointer.y * 0.24 + scrollTilt * 0.26;
      arcRing.rotation.z = 0.22 + elapsed * 0.15;
      arcRingOuter.rotation.z = -0.18 - elapsed * 0.1;
      arcInner.rotation.z = 0.1 + elapsed * 0.24;

      renderer.render(scene, camera);

      if (!announcedReady) {
        announcedReady = true;
        onReadyRef.current?.();
      }

      // Sustained low-FPS silent auto-degrade (ignore software GL which self-throttles)
      if (!isSoftwareGl && dt > 0.004 && dt < 0.2) {
        const instFps = 1 / dt;
        smoothFps = smoothFps * 0.9 + instFps * 0.1;
        if (smoothFps < 45) {
          lowFpsAccumSec += dt;
          if (lowFpsAccumSec >= 2.0) {
            lowFpsAccumSec = 0;
            if (degradeStage === 0) {
              degradeStage = 1;
              particleGeo.setDrawRange(0, Math.max(60, Math.floor(particleCount * 0.5)));
              horizonMesh.visible = false;
            } else {
              disposed = true;
              cancelAnimationFrame(frameId);
              activateRuntimeLiteMode();
              onErrorRef.current?.();
              return;
            }
          }
        } else {
          lowFpsAccumSec = Math.max(0, lowFpsAccumSec - dt * 0.5);
        }
      }

      scheduleNext();
    };

    const onVisibilityChange = () => {
      isVisible = !document.hidden;
      if (isVisible && isHeroInView) {
        lastNow = performance.now();
        scheduleNext();
      } else {
        cancelAnimationFrame(frameId);
        window.clearTimeout(timeoutId);
      }
    };

    const unsubscribeScroll = subscribeScroll((snap) => {
      scrollTilt = Math.max(0, Math.min(1, snap.y / Math.max(1, snap.vh)));
    });

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined' && containerRef.current) {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isHeroInView = Boolean(entry?.isIntersecting);
          if (isHeroInView && isVisible) {
            lastNow = performance.now();
            scheduleNext();
          } else {
            cancelAnimationFrame(frameId);
            window.clearTimeout(timeoutId);
          }
        },
        { threshold: 0.01 }
      );
      io.observe(containerRef.current);
    }

    canvas.addEventListener('webglcontextlost', onContextLost, false);
    canvas.addEventListener('webglcontextrestored', onContextRestored, false);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('resize', handleResize, { passive: true });

    // Kick off first render frame immediately
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(timeoutId);
      if (resizeTimer) window.clearTimeout(resizeTimer);
      io?.disconnect();
      unsubscribeScroll();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', handleResize);

      waveGeo.dispose();
      waveMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      horizonGeo.dispose();
      horizonMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      arcGeo.dispose();
      arcMat.dispose();
      arcRingOuterGeo.dispose();
      arcRingOuterMat.dispose();
      arcInnerGeo.dispose();
      arcInnerMat.dispose();
      nodeGeo.dispose();
      nodeTealMat.dispose();
      nodeGoldMat.dispose();
      renderer.dispose();
      if (canvas.parentNode === mount) {
        mount.removeChild(canvas);
      }
    };
  }, [pointerRef, containerRef]);

  return <div ref={mountRef} aria-hidden="true" className="h-full w-full" />;
}
