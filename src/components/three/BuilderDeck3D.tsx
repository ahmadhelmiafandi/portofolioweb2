"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";
import { useMusic, formatTrackTime } from "@/contexts/MusicContext";
import { WebGLErrorBoundary } from "./WebGLErrorBoundary";
import { useDevicePerf } from "@/lib/devicePerf";
import { Play, Pause } from "lucide-react";

interface DeckProps {
  theme: "light" | "dark";
  lang: "en" | "id";
  active?: boolean;
}

const SLIDER_WIDTH = 1.66;
const SLIDER_Y = 0.08;

/**
 * True smooth beveled stadium-pill ExtrudeGeometry (zero corner pinching artifacts).
 */
function createPillExtrudeGeometry(
  innerWidth: number,
  innerHeight: number,
  depth: number,
  bevelThickness: number,
  bevelSize: number
): THREE.ExtrudeGeometry {
  const r = innerHeight / 2;
  const hw = innerWidth / 2 - r;
  const shape = new THREE.Shape();
  shape.absarc(-hw, 0, r, Math.PI / 2, (Math.PI * 3) / 2, false);
  shape.absarc(hw, 0, r, -Math.PI / 2, Math.PI / 2, false);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 6,
    curveSegments: 40,
  });
  geo.center();
  return geo;
}

/**
 * Real crisp 3D Play triangle geometry (sharp vector edges instead of blurry texture).
 */
function createPlayTriangleGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.055, -0.072);
  shape.lineTo(0.082, 0);
  shape.lineTo(-0.055, 0.072);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * High-res 512px hi-fi ribbed acoustic speaker cone texture.
 */
function createSpeakerConeTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;

    const grad = ctx.createRadialGradient(cx, cy, 24, cx, cy, 252);
    grad.addColorStop(0, "#24272d");
    grad.addColorStop(0.28, "#181b20");
    grad.addColorStop(0.55, "#23262c");
    grad.addColorStop(0.82, "#121519");
    grad.addColorStop(1, "#0b0d10");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 254, 0, Math.PI * 2);
    ctx.fill();

    // Precision concentric acoustic woofer ribs
    for (let r = 56; r <= 228; r += 10) {
      ctx.strokeStyle =
        r % 20 === 0
          ? "rgba(255, 255, 255, 0.09)"
          : "rgba(0, 0, 0, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle radial specular sweep for metallic machined sheen
    const sheen = ctx.createLinearGradient(0, 0, size, size);
    sheen.addColorStop(0, "rgba(255, 250, 238, 0.11)");
    sheen.addColorStop(0.45, "rgba(255, 255, 255, 0)");
    sheen.addColorStop(0.55, "rgba(255, 255, 255, 0)");
    sheen.addColorStop(1, "rgba(255, 250, 238, 0.07)");
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.arc(cx, cy, 250, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Razor-sharp 1024px transparent typography overlay printed seamlessly onto ceramic chassis.
 */
function drawRadioLabelCanvas(
  canvas: HTMLCanvasElement,
  title: string,
  artist: string,
  currentTime: number,
  duration: number,
  isPlaying: boolean,
  isLoading: boolean
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);

  // Song Title
  ctx.fillStyle = "#171c26";
  ctx.font = "700 58px 'Plus Jakarta Sans', -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, w / 2, 78);

  // Artist Subtitle + subtle live dot only when playing
  const subtitle = isLoading ? "Connecting..." : artist;
  ctx.fillStyle = "#5c6472";
  ctx.font = "600 32px 'JetBrains Mono', monospace";
  ctx.fillText(subtitle, w / 2, 142);

  if (isPlaying) {
    const textW = ctx.measureText(subtitle).width;
    ctx.fillStyle = "#0d9488";
    ctx.beginPath();
    ctx.arc(w / 2 - textW / 2 - 22, 142, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp Monospace Timestamps cleanly aligned beneath the physical 3D slider
  ctx.fillStyle = "#48505e";
  ctx.font = "600 30px 'JetBrains Mono', monospace";
  ctx.textAlign = "left";
  ctx.fillText(formatTrackTime(currentTime), 83, 344);

  ctx.textAlign = "right";
  ctx.fillText(formatTrackTime(duration), w - 83, 344);
}

function HiFiSpeaker3D({
  position,
  speakerTex,
  isPlaying,
  phaseOffset = 0,
}: {
  position: [number, number, number];
  speakerTex: THREE.CanvasTexture;
  isPlaying: boolean;
  phaseOffset?: number;
}) {
  const coneGroupRef = useRef<THREE.Group>(null);
  const phasePlugRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const beat = isPlaying
      ? Math.sin(state.clock.elapsedTime * 7.2 + phaseOffset) * 0.5 +
        Math.sin(state.clock.elapsedTime * 14.4 + phaseOffset) * 0.25
      : 0;

    if (coneGroupRef.current) {
      const targetZ = isPlaying ? beat * 0.014 : 0;
      coneGroupRef.current.position.z = THREE.MathUtils.lerp(
        coneGroupRef.current.position.z,
        targetZ,
        dt * 16
      );
      const targetScale = isPlaying ? 1 + beat * 0.018 : 1;
      coneGroupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(coneGroupRef.current.scale.x, targetScale, dt * 16)
      );
    }

    if (phasePlugRef.current) {
      const targetPlugZ = 0.016 + (isPlaying ? beat * 0.016 : 0);
      phasePlugRef.current.position.z = THREE.MathUtils.lerp(
        phasePlugRef.current.position.z,
        targetPlugZ,
        dt * 18
      );
    }
  });

  return (
    <group position={position}>
      {/* Outer machined satin-aluminum chamfer bezel */}
      <mesh position={[0, 0, 0.008]}>
        <torusGeometry args={[0.565, 0.028, 20, 64]} />
        <meshStandardMaterial color="#d2ccc0" roughness={0.25} metalness={0.78} />
      </mesh>

      {/* Dark recessed acoustic housing wall */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.045]}>
        <cylinderGeometry args={[0.55, 0.51, 0.11, 48]} />
        <meshStandardMaterial color="#101216" roughness={0.45} metalness={0.4} />
      </mesh>

      {/* Matte acoustic rubber surround roll */}
      <mesh position={[0, 0, 0.006]}>
        <torusGeometry args={[0.505, 0.036, 18, 56]} />
        <meshStandardMaterial color="#1b1e23" roughness={0.62} metalness={0.18} />
      </mesh>

      {/* Pulsing recessed woofer diaphragm + spun-titanium center phase dome */}
      <group ref={coneGroupRef}>
        <mesh position={[0, 0, 0.004]}>
          <circleGeometry args={[0.485, 56]} />
          <meshStandardMaterial
            map={speakerTex}
            roughness={0.34}
            metalness={0.38}
          />
        </mesh>

        {/* Fine inner acoustic accent ring */}
        <mesh position={[0, 0, 0.01]}>
          <torusGeometry args={[0.175, 0.01, 14, 42]} />
          <meshStandardMaterial color="#a9a18e" roughness={0.28} metalness={0.75} />
        </mesh>

        {/* Sculpted 3D metallic center dust dome / phase plug */}
        <mesh
          ref={phasePlugRef}
          position={[0, 0, 0.016]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <sphereGeometry args={[0.145, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
          <meshStandardMaterial
            color="#d8d0be"
            roughness={0.22}
            metalness={0.82}
          />
        </mesh>
      </group>
    </group>
  );
}

function StudioRadioAssembly({
  theme,
  title,
  artist,
  currentTime,
  duration,
  isPlaying,
  isLoading,
  onTogglePlay,
  onSeek,
}: {
  theme: "light" | "dark";
  title: string;
  artist: string;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  isLoading: boolean;
  onTogglePlay: () => void;
  onSeek: (sec: number) => void;
}) {
  const radioRef = useRef<THREE.Group>(null);
  const playBtnRef = useRef<THREE.Group>(null);
  const labelMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const [btnHovered, setBtnHovered] = useState(false);
  const [btnPressed, setBtnPressed] = useState(false);

  const dragState = useRef({
    dragging: false,
    startX: 0,
    startY: 0,
    rotX: 0.09,
    rotY: -0.03,
  });

  // Sculpted multi-part geometries (disposed cleanly on unmount)
  const frontShellGeo = useMemo(
    () => createPillExtrudeGeometry(4.74, 1.44, 0.28, 0.08, 0.065),
    []
  );
  const metalFrameGeo = useMemo(
    () => createPillExtrudeGeometry(4.77, 1.46, 0.16, 0.035, 0.035),
    []
  );
  const playTriGeo = useMemo(() => createPlayTriangleGeometry(), []);
  const speakerTex = useMemo(() => createSpeakerConeTexture(), []);

  // High-DPI transparent label texture printed flush onto ceramic front
  const { labelCanvas, labelTex } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 384;
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 8;
    t.colorSpace = THREE.SRGBColorSpace;
    return { labelCanvas: c, labelTex: t };
  }, []);

  const wholeSec = Math.floor(currentTime);
  const progress =
    duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;

  useEffect(() => {
    drawRadioLabelCanvas(
      labelCanvas,
      title,
      artist,
      wholeSec,
      duration,
      isPlaying,
      isLoading
    );
    const mat = labelMatRef.current;
    if (mat?.map) {
      mat.map.needsUpdate = true;
    }
  }, [labelCanvas, title, artist, wholeSec, duration, isPlaying, isLoading]);

  useEffect(() => {
    return () => {
      frontShellGeo.dispose();
      metalFrameGeo.dispose();
      playTriGeo.dispose();
      speakerTex.dispose();
      labelTex.dispose();
    };
  }, [frontShellGeo, metalFrameGeo, playTriGeo, speakerTex, labelTex]);

  // Global pointer tracking while spinning radio in 3D
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragState.current;
      if (!d.dragging) return;
      const dx = (e.clientX - d.startX) * 0.0075;
      const dy = (e.clientY - d.startY) * 0.0055;
      d.rotY = THREE.MathUtils.clamp(d.rotY + dx, -0.58, 0.58);
      d.rotX = THREE.MathUtils.clamp(d.rotX + dy, -0.34, 0.45);
      d.startX = e.clientX;
      d.startY = e.clientY;
    };
    const onUp = () => {
      if (!dragState.current.dragging) return;
      dragState.current.dragging = false;
      document.body.style.cursor = "auto";
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);

    if (radioRef.current) {
      if (!dragState.current.dragging) {
        const idleY = Math.sin(state.clock.elapsedTime * 0.55) * 0.055;
        const idleX = 0.09 + Math.cos(state.clock.elapsedTime * 0.42) * 0.025;
        dragState.current.rotY = THREE.MathUtils.lerp(
          dragState.current.rotY,
          idleY,
          dt * 2.4
        );
        dragState.current.rotX = THREE.MathUtils.lerp(
          dragState.current.rotX,
          idleX,
          dt * 2.4
        );
      }
      radioRef.current.rotation.y = THREE.MathUtils.lerp(
        radioRef.current.rotation.y,
        dragState.current.rotY,
        dt * 10
      );
      radioRef.current.rotation.x = THREE.MathUtils.lerp(
        radioRef.current.rotation.x,
        dragState.current.rotX,
        dt * 10
      );
    }

    if (playBtnRef.current) {
      const targetZ = btnPressed ? 0.212 : btnHovered ? 0.242 : 0.228;
      playBtnRef.current.position.z = THREE.MathUtils.lerp(
        playBtnRef.current.position.z,
        targetZ,
        dt * 20
      );
    }
  });

  const chassisColor = theme === "light" ? "#f2eee6" : "#ede8dd";
  const trimColor = theme === "light" ? "#ccc6b9" : "#b8b1a3";
  const thumbX = -SLIDER_WIDTH / 2 + SLIDER_WIDTH * progress;
  const fillW = Math.max(0.04, SLIDER_WIDTH * progress);
  const fillX = -SLIDER_WIDTH / 2 + fillW / 2;

  return (
    <Float speed={1.25} rotationIntensity={0.035} floatIntensity={0.14}>
      <group
        ref={radioRef}
        onPointerDown={(e) => {
          dragState.current.dragging = true;
          dragState.current.startX = e.clientX;
          dragState.current.startY = e.clientY;
          document.body.style.cursor = "grabbing";
        }}
      >
        {/* Sculpted Ceramic Stadium-Pill Body (Smooth Bevel, Zero Corner Artifacts) */}
        <mesh geometry={frontShellGeo}>
          <meshStandardMaterial
            color={chassisColor}
            roughness={0.34}
            metalness={0.05}
          />
        </mesh>

        {/* Brushed Anodized Champagne-Aluminum Mid-Chassis Trim Band */}
        <mesh geometry={metalFrameGeo} position={[0, 0, -0.05]}>
          <meshStandardMaterial
            color={trimColor}
            roughness={0.26}
            metalness={0.72}
          />
        </mesh>

        {/* Subtle Dieter Rams-Style Top-Edge Hardware Details */}
        <group position={[0, 0.785, -0.02]}>
          {/* Volume - / + machined tactile micro-buttons */}
          <mesh position={[-0.46, 0, 0]}>
            <cylinderGeometry args={[0.055, 0.06, 0.045, 20]} />
            <meshStandardMaterial color="#c6bfb1" roughness={0.28} metalness={0.78} />
          </mesh>
          <mesh position={[-0.24, 0, 0]}>
            <cylinderGeometry args={[0.055, 0.06, 0.045, 20]} />
            <meshStandardMaterial color="#c6bfb1" roughness={0.28} metalness={0.78} />
          </mesh>
          {/* Sleek knurled tuning/volume crown on top-right shoulder */}
          <mesh position={[0.42, 0.005, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.075, 0.075, 0.08, 24]} />
            <meshStandardMaterial color="#b9b2a4" roughness={0.24} metalness={0.85} />
          </mesh>
        </group>

        {/* Left & Right Sculpted Hi-Fi 3D Speakers */}
        <HiFiSpeaker3D
          position={[-1.66, 0, 0.22]}
          speakerTex={speakerTex}
          isPlaying={isPlaying}
          phaseOffset={0}
        />
        <HiFiSpeaker3D
          position={[1.66, 0, 0.22]}
          speakerTex={speakerTex}
          isPlaying={isPlaying}
          phaseOffset={1.15}
        />

        {/* Seamless High-DPI Typography Printed Directly on Ceramic Face */}
        <mesh position={[0, 0.21, 0.223]}>
          <planeGeometry args={[1.98, 0.74]} />
          <meshBasicMaterial
            ref={labelMatRef}
            map={labelTex}
            transparent
            depthWrite={false}
          />
        </mesh>

        {/* Physical 3D Tactile Progress Track + Sliding Knob (Clickable Scrubbing) */}
        <group position={[0, SLIDER_Y, 0.224]}>
          {/* Invisible UV hit plane for exact scrubbing at any 3D rotation */}
          <mesh
            position={[0, 0, 0.025]}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              if (!dragState.current.dragging) document.body.style.cursor = "auto";
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (e.uv) {
                const ratio = THREE.MathUtils.clamp(e.uv.x, 0, 1);
                onSeek(ratio * duration);
              }
            }}
          >
            <planeGeometry args={[SLIDER_WIDTH, 0.28]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>

          {/* Recessed Track Groove */}
          <mesh>
            <boxGeometry args={[SLIDER_WIDTH, 0.044, 0.014]} />
            <meshStandardMaterial color="#c4beb0" roughness={0.6} metalness={0.08} />
          </mesh>
          <mesh position={[-SLIDER_WIDTH / 2, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.014, 16]} />
            <meshStandardMaterial color="#c4beb0" roughness={0.6} metalness={0.08} />
          </mesh>
          <mesh position={[SLIDER_WIDTH / 2, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.014, 16]} />
            <meshStandardMaterial color="#c4beb0" roughness={0.6} metalness={0.08} />
          </mesh>

          {/* Active Progress Fill Bar */}
          <mesh position={[fillX, 0, 0.004]}>
            <boxGeometry args={[fillW, 0.046, 0.016]} />
            <meshStandardMaterial
              color={isPlaying ? "#0d9488" : "#5e5a50"}
              roughness={0.35}
              metalness={0.15}
            />
          </mesh>

          {/* Sculpted 3D Sliding Metal-Rimmed Thumb Knob */}
          <group position={[thumbX, 0, 0.018]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.068, 0.072, 0.032, 24]} />
              <meshStandardMaterial
                color={isPlaying ? "#0d9488" : "#8b8578"}
                roughness={0.28}
                metalness={0.55}
              />
            </mesh>
            <mesh position={[0, 0, 0.014]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.052, 0.052, 0.012, 24]} />
              <meshStandardMaterial color="#faf7f0" roughness={0.25} metalness={0.1} />
            </mesh>
          </group>
        </group>

        {/* Physical 3D Round Play / Pause Button with Real 3D Vector Icon */}
        <group
          ref={playBtnRef}
          position={[0, -0.375, 0.228]}
          onPointerOver={(e) => {
            e.stopPropagation();
            setBtnHovered(true);
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            setBtnHovered(false);
            setBtnPressed(false);
            if (!dragState.current.dragging) document.body.style.cursor = "auto";
          }}
          onPointerDown={(e) => {
            e.stopPropagation();
            setBtnPressed(true);
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            setBtnPressed(false);
            onTogglePlay();
          }}
        >
          {/* Recessed metallic collar ring */}
          <mesh position={[0, 0, -0.008]}>
            <torusGeometry args={[0.215, 0.018, 16, 48]} />
            <meshStandardMaterial color="#cfc9bc" roughness={0.24} metalness={0.78} />
          </mesh>

          {/* Main tactile matte button cap */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.198, 0.212, 0.075, 44]} />
            <meshStandardMaterial
              color={isPlaying ? "#0d9488" : "#24231e"}
              roughness={0.34}
              metalness={0.18}
            />
          </mesh>

          {/* Crisp 3D Raised Play / Pause / Loading Symbols */}
          {isLoading ? (
            <group position={[0, 0, 0.044]}>
              {[-0.06, 0, 0.06].map((x) => (
                <mesh key={x} position={[x, 0, 0]}>
                  <sphereGeometry args={[0.019, 14, 14]} />
                  <meshStandardMaterial color="#faf8f3" roughness={0.25} />
                </mesh>
              ))}
            </group>
          ) : isPlaying ? (
            <group position={[0, 0, 0.044]}>
              <mesh position={[-0.044, 0, 0]}>
                <boxGeometry args={[0.042, 0.132, 0.018]} />
                <meshStandardMaterial color="#faf8f3" roughness={0.25} />
              </mesh>
              <mesh position={[0.044, 0, 0]}>
                <boxGeometry args={[0.042, 0.132, 0.018]} />
                <meshStandardMaterial color="#faf8f3" roughness={0.25} />
              </mesh>
            </group>
          ) : (
            <mesh geometry={playTriGeo} position={[0.014, 0, 0.044]}>
              <meshStandardMaterial color="#faf8f3" roughness={0.25} />
            </mesh>
          )}
        </group>
      </group>
    </Float>
  );
}

export function BuilderDeck3D({ theme, active = true }: DeckProps) {
  const perf = useDevicePerf();
  const {
    title,
    artist,
    isPlaying,
    isLoading,
    currentTime,
    duration,
    togglePlay,
    seekTo,
  } = useMusic();

  const fallbackRadio = (
    <button
      type="button"
      onClick={togglePlay}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 14,
        padding: "14px 26px",
        borderRadius: 9999,
        border: "1px solid rgba(255,255,255,0.4)",
        background: "#ede8dd",
        color: "#171c26",
        boxShadow: "0 20px 44px rgba(4,10,24,0.34)",
        cursor: "pointer",
      }}
    >
      <span
        style={{
          width: 36,
          height: 36,
          borderRadius: "50%",
          background: isPlaying ? "#0d9488" : "#24231e",
          color: "#faf8f3",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {isPlaying ? <Pause size={14} /> : <Play size={14} style={{ marginLeft: 2 }} />}
      </span>
      <span style={{ textAlign: "left", lineHeight: 1.25 }}>
        <strong style={{ display: "block", fontSize: 13 }}>{title}</strong>
        <span style={{ fontSize: 11, opacity: 0.7 }}>{artist}</span>
      </span>
    </button>
  );

  return (
    <div
      style={{
        width: "100%",
        maxWidth: 540,
        margin: "0 auto",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      <div
        style={{
          width: "100%",
          height: "clamp(175px, 22vw, 215px)",
          position: "relative",
          touchAction: "pan-y",
          cursor: "grab",
        }}
      >
        <WebGLErrorBoundary fallback={fallbackRadio}>
          <Canvas
            frameloop={active && !perf.reducedMotion ? "always" : "never"}
            dpr={[1, perf.isLowPower ? 1.2 : Math.min(perf.maxDpr, 1.75)]}
            camera={{
              position: [0, 0.1, perf.isSmallScreen ? 4.85 : 3.95],
              fov: perf.isSmallScreen ? 36 : 33,
            }}
            gl={{
              antialias: true,
              alpha: true,
              stencil: false,
              powerPreference: "high-performance",
            }}
          >
            {/* Clean 3-Point Industrial Studio Lighting */}
            <ambientLight intensity={1.05} />
            <directionalLight position={[3.5, 5.5, 6.5]} intensity={1.55} color="#fffaf0" />
            <directionalLight position={[-4.5, 2.5, 4]} intensity={0.7} color="#dbeafe" />
            <directionalLight position={[0, -4, 3]} intensity={0.55} color="#e6dfd0" />

            <StudioRadioAssembly
              theme={theme}
              title={title}
              artist={artist}
              currentTime={currentTime}
              duration={duration}
              isPlaying={isPlaying}
              isLoading={isLoading}
              onTogglePlay={togglePlay}
              onSeek={seekTo}
            />
          </Canvas>
        </WebGLErrorBoundary>
      </div>
    </div>
  );
}
