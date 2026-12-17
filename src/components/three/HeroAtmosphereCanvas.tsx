"use client";

import { useMemo, useRef, useEffect, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { WebGLErrorBoundary } from "./WebGLErrorBoundary";
import { useDevicePerf } from "@/lib/devicePerf";

interface AtmosphereProps {
  theme: "light" | "dark";
  active?: boolean;
  variant?: "hero" | "footer";
}

function createHaloTexture(innerColor: string, midColor: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const c = size / 2;
    const grad = ctx.createRadialGradient(c, c, 3, c, c, c - 2);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.4, midColor);
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createCelestialTexture(isSun: boolean): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const c = size / 2;
    if (isSun) {
      const grad = ctx.createRadialGradient(c * 0.85, c * 0.85, 6, c, c, c);
      grad.addColorStop(0, "#fffce6");
      grad.addColorStop(0.55, "#ffe284");
      grad.addColorStop(1, "#f5b548");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    } else {
      const grad = ctx.createRadialGradient(c * 0.82, c * 0.8, 8, c, c, c);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.62, "#e5effb");
      grad.addColorStop(1, "#b4cde8");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      const craters = [
        { x: 48, y: 54, r: 15, a: 0.14 },
        { x: 78, y: 46, r: 10, a: 0.12 },
        { x: 70, y: 76, r: 16, a: 0.11 },
      ];
      craters.forEach((cr) => {
        const cg = ctx.createRadialGradient(cr.x, cr.y, 1, cr.x, cr.y, cr.r);
        cg.addColorStop(0, `rgba(92, 122, 162, ${cr.a})`);
        cg.addColorStop(1, "rgba(92, 122, 162, 0)");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cr.x, cr.y, cr.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/* ============================================================
   ULTRA-LIGHTWEIGHT TRANSPARENT 3D CELESTIAL & WATER-GLINT OVERLAY
   Shades ONLY the 3D Sun, 3D Moon, 3D stars, and a narrow shimmering ocean band
   instead of running a heavy full-screen 2-texture fragment shader (~85% less GPU!).
   ============================================================ */
const WATER_GLINT_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const WATER_GLINT_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uNight;
  uniform float uBeamX;
  varying vec2 vUv;

  void main() {
    float twilight = pow(max(sin(uNight * 3.14159265), 0.0), 1.1);
    float spread = mix(0.24, 0.09, vUv.y);
    float dist = abs(vUv.x - uBeamX);
    float colMask = exp(-pow(dist / spread, 2.0));

    float r1 = sin(vUv.y * 54.0 - uTime * 2.1 + vUv.x * 14.0) * 0.5 + 0.5;
    float r2 = sin(vUv.y * 86.0 + uTime * 2.9 - vUv.x * 20.0) * 0.5 + 0.5;
    float glint = pow(r1 * r2, 2.2);
    float vFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.72, vUv.y);

    vec3 dayCol = vec3(1.0, 0.96, 0.8);
    vec3 twiCol = vec3(1.0, 0.72, 0.42);
    vec3 nightCol = vec3(0.75, 0.93, 1.0);
    vec3 col = mix(mix(dayCol, nightCol, uNight), twiCol, twilight * 0.85);

    float intensity = colMask * vFade * (0.1 + glint * 0.52) * (0.68 + twilight * 0.32);
    gl_FragColor = vec4(col * intensity, intensity);
  }
`;

function CelestialSky3D({
  theme,
  isLowPower,
}: {
  theme: "light" | "dark";
  isLowPower: boolean;
}) {
  const viewport = useThree((s) => s.viewport);
  const camera = useThree((s) => s.camera);

  const { sunBaseX, sunTopY, horizonWorldY, celestialScale, vpWidth } = useMemo(() => {
    const vpSun = viewport.getCurrentViewport(camera, new THREE.Vector3(0, 0, -7.2));
    // Ocean horizon sits ~31% up from bottom edge -> worldY = -vpHeight * (0.5 - 0.31)
    const horY = -vpSun.height * 0.19;
    const isPortrait = vpSun.width < vpSun.height * 1.05;
    // Place Sun/Moon cleanly in the wide-open upper-left sky, far clear of the centered hero headline
    // and safely below the top-left location pill
    const sx = isPortrait
      ? -vpSun.width * 0.31
      : -vpSun.width * 0.365;
    const sy = isPortrait
      ? vpSun.height * 0.36
      : vpSun.height * 0.295;
    const cScale = isPortrait ? 0.68 : vpSun.width < 13 ? 0.84 : 0.94;
    return {
      sunBaseX: sx,
      sunTopY: sy,
      horizonWorldY: horY,
      celestialScale: cScale,
      vpWidth: vpSun.width,
    };
  }, [viewport, camera]);

  const transitionRef = useRef({
    current: theme === "dark" ? 1 : 0,
    target: theme === "dark" ? 1 : 0,
  });

  useEffect(() => {
    transitionRef.current.target = theme === "dark" ? 1 : 0;
  }, [theme]);

  // Horizon clipping plane aligned right at the ocean horizon line
  const horizonClipPlane = useMemo(
    () => [new THREE.Plane(new THREE.Vector3(0, 1, 0), -horizonWorldY)],
    [horizonWorldY]
  );

  const sunGroupRef = useRef<THREE.Group>(null);
  const sunCoreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const sunHaloMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const moonGroupRef = useRef<THREE.Group>(null);
  const moonCoreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const moonHaloMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const starsRef = useRef<THREE.Points>(null);
  const starsMatRef = useRef<THREE.PointsMaterial>(null);
  const glintMeshRef = useRef<THREE.Mesh>(null);

  const sunTex = useMemo(() => createCelestialTexture(true), []);
  const moonTex = useMemo(() => createCelestialTexture(false), []);
  const sunHaloTex = useMemo(
    () => createHaloTexture("rgba(255, 240, 175, 0.9)", "rgba(255, 174, 96, 0.28)"),
    []
  );
  const moonHaloTex = useMemo(
    () => createHaloTexture("rgba(220, 240, 255, 0.78)", "rgba(90, 205, 224, 0.22)"),
    []
  );

  useEffect(() => {
    return () => {
      sunTex.dispose();
      moonTex.dispose();
      sunHaloTex.dispose();
      moonHaloTex.dispose();
    };
  }, [sunTex, moonTex, sunHaloTex, moonHaloTex]);

  const glintUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uNight: { value: theme === "dark" ? 1 : 0 },
      uBeamX: { value: 0.28 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const starPositions = useMemo(() => {
    const count = isLowPower ? 160 : 340;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 12.9898 + 1.23) * 43758.5453;
      const s2 = Math.sin(i * 78.233 + 4.56) * 43758.5453;
      const s3 = Math.sin(i * 39.425 + 7.89) * 43758.5453;
      arr[i * 3] = (s1 - Math.floor(s1) - 0.5) * 22;
      arr[i * 3 + 1] = -0.6 + (s2 - Math.floor(s2)) * 7.2;
      arr[i * 3 + 2] = -7.0 - (s3 - Math.floor(s3)) * 2.0;
    }
    return arr;
  }, [isLowPower]);

  const colA = useMemo(() => new THREE.Color(), []);
  const colB = useMemo(() => new THREE.Color(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.elapsedTime;

    const tr = transitionRef.current;
    tr.current = THREE.MathUtils.lerp(tr.current, tr.target, 1 - Math.exp(-dt * 2.1));
    const n = tr.current;
    const twilight = Math.pow(Math.max(Math.sin(n * Math.PI), 0), 1.12);
    const sinkY = horizonWorldY - 1.05;

    // 3D Sun gracefully arcs down behind the ocean horizon
    if (
      sunGroupRef.current &&
      sunCoreMatRef.current &&
      sunHaloMatRef.current
    ) {
      const p = THREE.MathUtils.clamp(n / 0.62, 0, 1);
      const eased = p * p * (3 - 2 * p);
      const sx = sunBaseX - Math.sin(eased * Math.PI) * 0.32;
      const sy =
        THREE.MathUtils.lerp(sunTopY, sinkY, eased) + Math.sin(elapsed * 0.65) * 0.04;
      sunGroupRef.current.position.set(sx, sy, -7.2);
      sunGroupRef.current.rotation.y += dt * 0.1;

      const sunVis = 1 - THREE.MathUtils.smoothstep(n, 0.42, 0.64);
      sunGroupRef.current.visible = sunVis > 0.01;
      sunGroupRef.current.scale.setScalar(celestialScale * (0.85 + 0.15 * sunVis));

      colA.set("#ffe68a");
      colB.set("#ff8954");
      sunCoreMatRef.current.emissive.copy(colA).lerp(colB, eased);
      sunCoreMatRef.current.opacity = sunVis;
      sunHaloMatRef.current.opacity = sunVis * (0.76 + twilight * 0.24);
    }

    // 3D Moon gracefully rises out of the ocean horizon
    if (
      moonGroupRef.current &&
      moonCoreMatRef.current &&
      moonHaloMatRef.current
    ) {
      const p = THREE.MathUtils.clamp((n - 0.36) / 0.64, 0, 1);
      const eased = p * p * (3 - 2 * p);
      const mx = sunBaseX - Math.sin(eased * Math.PI) * 0.28;
      const my =
        THREE.MathUtils.lerp(sinkY, sunTopY - 0.04, eased) +
        Math.cos(elapsed * 0.6) * 0.04;
      moonGroupRef.current.position.set(mx, my, -7.2);
      moonGroupRef.current.rotation.y -= dt * 0.08;

      const moonVis = THREE.MathUtils.smoothstep(n, 0.34, 0.64);
      moonGroupRef.current.visible = moonVis > 0.01;
      moonGroupRef.current.scale.setScalar(celestialScale * (0.85 + 0.15 * moonVis));

      moonCoreMatRef.current.opacity = moonVis;
      moonHaloMatRef.current.opacity = moonVis * 0.7;
    }

    // Narrow additive shimmer strip over the real turquoise ocean
    if (glintMeshRef.current) {
      const mat = glintMeshRef.current.material as THREE.ShaderMaterial;
      mat.uniforms.uTime.value = elapsed;
      mat.uniforms.uNight.value = n;
      mat.uniforms.uBeamX.value = 0.5 + (sunBaseX / Math.max(vpWidth, 1));
    }

    if (starsRef.current && starsMatRef.current) {
      starsRef.current.rotation.z += dt * 0.005;
      starsMatRef.current.opacity = THREE.MathUtils.smoothstep(n, 0.42, 0.94) * 0.84;
    }
  });

  return (
    <>
      <ambientLight intensity={1.15} />
      <directionalLight position={[-4, 6, 5]} intensity={1.4} color="#fff7e2" />

      {/* Lightweight 3D Twinkling Stars */}
      <points ref={starsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[starPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          ref={starsMatRef}
          size={0.075}
          color="#f0f6ff"
          transparent
          opacity={theme === "dark" ? 0.82 : 0}
          sizeAttenuation
          depthWrite={false}
        />
      </points>

      {/* 3D Golden Sun (Natural, Horizon-Clipped — no sci-fi rings) */}
      <group ref={sunGroupRef} position={[sunBaseX, sunTopY, -7.2]}>
        <mesh position={[0, 0, -0.22]}>
          <planeGeometry args={[4.1, 4.1]} />
          <meshBasicMaterial
            ref={sunHaloMatRef}
            map={sunHaloTex}
            transparent
            opacity={0.76}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            clippingPlanes={horizonClipPlane}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.58, 24, 24]} />
          <meshStandardMaterial
            ref={sunCoreMatRef}
            map={sunTex}
            emissive="#ffe68a"
            emissiveIntensity={0.85}
            roughness={0.3}
            transparent
            clippingPlanes={horizonClipPlane}
          />
        </mesh>
      </group>

      {/* 3D Silver-Ivory Moon (Natural, Horizon-Clipped — no sci-fi rings) */}
      <group ref={moonGroupRef} position={[sunBaseX, sunTopY, -7.2]}>
        <mesh position={[0, 0, -0.22]}>
          <planeGeometry args={[3.9, 3.9]} />
          <meshBasicMaterial
            ref={moonHaloMatRef}
            map={moonHaloTex}
            transparent
            opacity={0.7}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            clippingPlanes={horizonClipPlane}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.56, 24, 24]} />
          <meshStandardMaterial
            ref={moonCoreMatRef}
            map={moonTex}
            emissive="#d6e8ff"
            emissiveIntensity={0.58}
            roughness={0.45}
            transparent
            clippingPlanes={horizonClipPlane}
          />
        </mesh>
      </group>

      {/* Narrow Shimmering Water-Glint Strip ONLY along the Ocean Band */}
      <mesh ref={glintMeshRef} position={[0, horizonWorldY - 0.95, -7.15]}>
        <planeGeometry args={[Math.max(vpWidth, 12), 1.9]} />
        <shaderMaterial
          vertexShader={WATER_GLINT_VERTEX}
          fragmentShader={WATER_GLINT_FRAGMENT}
          uniforms={glintUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </>
  );
}

export function HeroAtmosphereCanvas({
  theme,
  active = true,
  variant = "hero",
}: AtmosphereProps) {
  const perf = useDevicePerf();
  const parallaxRef = useRef<HTMLDivElement>(null);
  const prevThemeRef = useRef(theme);
  const [twilightBloom, setTwilightBloom] = useState(false);

  // Subtle GPU translate3d pointer parallax on the photorealistic beach layer (zero WebGL shader cost!)
  useEffect(() => {
    if (variant !== "hero" || !active || perf.isLowPower || perf.reducedMotion) {
      return;
    }
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let rafId = 0;

    const tick = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      if (parallaxRef.current) {
        parallaxRef.current.style.transform = `translate3d(${cx}px, ${cy}px, 0) scale(1.045)`;
      }
      if (Math.abs(tx - cx) > 0.1 || Math.abs(ty - cy) > 0.1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const onMove = (e: MouseEvent) => {
      tx = -(e.clientX / window.innerWidth - 0.5) * 22;
      ty = -(e.clientY / window.innerHeight - 0.5) * 14;
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMove);
    };
  }, [variant, active, perf.isLowPower, perf.reducedMotion]);

  useEffect(() => {
    if (prevThemeRef.current === theme) return;
    prevThemeRef.current = theme;
    const rafId = window.requestAnimationFrame(() => setTwilightBloom(true));
    const timer = window.setTimeout(() => setTwilightBloom(false), 950);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timer);
    };
  }, [theme]);

  const isLight = theme === "light";
  const dayImg = perf.isSmallScreen
    ? "/uploads/beach-day-mobile.webp"
    : "/uploads/beach-day.webp";
  const nightImg = perf.isSmallScreen
    ? "/uploads/beach-night-mobile.webp"
    : "/uploads/beach-night.webp";

  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 1,
        overflow: "hidden",
      }}
    >
      {/* Hardware-Accelerated Photorealistic Tropical Pandan Beach Layer (Day <-> Night Crossfade) */}
      <div
        ref={parallaxRef}
        style={{
          position: "absolute",
          inset: "-2.5%",
          transform: "translate3d(0, 0, 0) scale(1.045)",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `url("${dayImg}")`,
            backgroundSize: "cover",
            backgroundPosition: variant === "hero" ? "center 56%" : "center 74%",
            opacity: isLight ? 1 : 0,
            transition: "opacity 1.5s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `url("${nightImg}")`,
            backgroundSize: "cover",
            backgroundPosition: variant === "hero" ? "center 56%" : "center 74%",
            opacity: isLight ? 0 : 1,
            transition: "opacity 1.5s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />
      </div>

      {/* Hero-Only Lightweight WebGL 3D Sun, 3D Moon, Stars & Ocean Shimmer (Footer needs 0 WebGL!) */}
      {variant === "hero" && !perf.reducedMotion && (
        <WebGLErrorBoundary fallback={null}>
          <div style={{ position: "absolute", inset: 0, zIndex: 2 }}>
            <Canvas
              frameloop={active ? "always" : "never"}
              dpr={[1, Math.min(perf.maxDpr, 1.25)]}
              camera={{ position: [0, 0, 5.2], fov: 46, near: 0.1, far: 30 }}
              gl={{
                antialias: false,
                alpha: true,
                depth: false,
                stencil: false,
                powerPreference: "high-performance",
                localClippingEnabled: true,
              }}
            >
              <CelestialSky3D theme={theme} isLowPower={perf.isLowPower} />
            </Canvas>
          </div>
        </WebGLErrorBoundary>
      )}

      {/* Soft Golden-Hour Sunset / Sunrise Horizon Bloom during Day <-> Night Transition */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 3,
          background:
            "radial-gradient(ellipse 95% 65% at 28% 66%, rgba(255, 176, 112, 0.66) 0%, rgba(236, 122, 118, 0.36) 42%, rgba(74, 72, 134, 0.16) 74%, transparent 100%)",
          mixBlendMode: "screen",
          opacity: twilightBloom ? 0.9 : 0,
          transition: "opacity 0.9s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />

      {variant === "footer" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 4,
            background:
              "linear-gradient(180deg, var(--sheet-bg) 0%, transparent 32%, transparent 80%, rgba(7, 18, 36, 0.58) 100%)",
          }}
        />
      )}
    </div>
  );
}
