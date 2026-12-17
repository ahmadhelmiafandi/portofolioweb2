"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { WebGLErrorBoundary } from "./WebGLErrorBoundary";
import { studioAudio } from "@/lib/ambientAudio";
import { useDevicePerf } from "@/lib/devicePerf";
import { RotateCw } from "lucide-react";

interface Lanyard3DProps {
  image?: string | null;
  name: string;
  location: string;
  badgeText: string;
  theme: "light" | "dark";
  active?: boolean;
}

const NODE_COUNT = 8;
const CURVE_SAMPLES = 22;
const ANCHOR_Y = 2.55;
const CLASP_REST_Y = 0.88;
const TOTAL_REST_LEN = ANCHOR_Y - CLASP_REST_Y;
const SEG_REST_LEN = TOTAL_REST_LEN / (NODE_COUNT - 1);
const STRAP_HALF_W = 0.088;
const STRAP_SPREAD_TOP = 0.36;
const CARD_HANG_OFFSET = 1.26; // Distance from swivel clasp to center of card

function createWovenStrapTexture(): THREE.CanvasTexture {
  const w = 64;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#182436";
    ctx.fillRect(0, 0, w, h);

    // Subtle diagonal woven nylon twill texture
    ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
    ctx.lineWidth = 2;
    for (let y = -w; y < h + w; y += 8) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + w * 0.55);
      ctx.stroke();
    }

    // Fine edge stitching rails
    ctx.fillStyle = "rgba(255, 255, 255, 0.1)";
    ctx.fillRect(3, 0, 2, h);
    ctx.fillRect(w - 5, 0, 2, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildFrontCardCanvas(
  name: string,
  location: string,
  badgeText: string,
  imgEl?: HTMLImageElement | null
): HTMLCanvasElement {
  const w = 512;
  const h = 720;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.fillStyle = "#111b2b";
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "#1d2c44";
  ctx.fillRect(0, 0, w, 52);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 17px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FULL-STACK DEVELOPER", w / 2, 27);

  const px = 64;
  const py = 92;
  const pw = w - 128;
  const ph = 420;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 24);
  ctx.clip();

  const photoBg = ctx.createLinearGradient(px, py, px + pw, py + ph);
  photoBg.addColorStop(0, "#1e3252");
  photoBg.addColorStop(1, "#0f1c31");
  ctx.fillStyle = photoBg;
  ctx.fillRect(px, py, pw, ph);

  if (imgEl && imgEl.naturalWidth > 0) {
    const imgRatio = imgEl.naturalWidth / imgEl.naturalHeight;
    const boxRatio = pw / ph;
    let dw = pw;
    let dh = ph;
    let dx = px;
    let dy = py;
    if (imgRatio > boxRatio) {
      dh = ph;
      dw = dh * imgRatio;
      dx = px - (dw - pw) / 2;
    } else {
      dw = pw;
      dh = dw / imgRatio;
      dy = py;
    }
    ctx.drawImage(imgEl, dx, dy, dw, dh);
  } else {
    ctx.fillStyle = "#2dd4bf";
    ctx.font = "700 160px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText((name.charAt(0) || "H").toUpperCase(), w / 2, py + ph / 2);
  }
  ctx.restore();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 24);
  ctx.stroke();

  ctx.fillStyle = "#f5f2eb";
  ctx.font = "700 32px Georgia, serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(name.slice(0, 22), 54, 540);

  ctx.fillStyle = "#94acc9";
  ctx.font = "600 18px monospace";
  ctx.fillText(location.toUpperCase(), 54, 588);

  ctx.fillStyle = "rgba(45, 212, 191, 0.14)";
  ctx.beginPath();
  ctx.roundRect(54, 634, 240, 40, 20);
  ctx.fill();
  ctx.fillStyle = "#2dd4bf";
  ctx.beginPath();
  ctx.arc(78, 654, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f5f2eb";
  ctx.font = "600 15px monospace";
  ctx.textBaseline = "middle";
  ctx.fillText(badgeText.slice(0, 18).toUpperCase(), 96, 654);

  return canvas;
}

function buildBackCardCanvas(name: string, location: string): HTMLCanvasElement {
  const w = 512;
  const h = 720;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, "#f1ede2");
  bgGrad.addColorStop(1, "#e2dccb");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "#101b2e";
  ctx.fillRect(0, 56, w, 58);

  ctx.fillStyle = "#0d9488";
  ctx.font = "700 17px monospace";
  ctx.textAlign = "left";
  ctx.fillText("FOCUS AREAS", 48, 174);

  const lines = [
    "Next.js & React",
    "TypeScript & Node.js",
    "PostgreSQL & Prisma",
    "Progressive Web Apps",
    "POS & Business Systems",
  ];
  ctx.fillStyle = "#101b2e";
  ctx.font = "600 25px Georgia, serif";
  lines.forEach((line, i) => {
    ctx.fillText(line, 48, 224 + i * 50);
  });

  ctx.strokeStyle = "rgba(16, 27, 46, 0.16)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 520);
  ctx.lineTo(w - 48, 520);
  ctx.stroke();

  ctx.fillStyle = "#101b2e";
  ctx.font = "700 24px Georgia, serif";
  ctx.fillText(name.slice(0, 22), 48, 568);
  ctx.fillStyle = "#43556e";
  ctx.font = "500 16px monospace";
  ctx.fillText(location.toUpperCase(), 48, 606);
  ctx.fillStyle = "#0d9488";
  ctx.fillText("helmiafandi.web.id", 48, 638);

  return canvas;
}

function buildInitialRibbonBuffers(sideSign: -1 | 1) {
  const vertCount = (CURVE_SAMPLES + 1) * 2;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  for (let i = 0; i <= CURVE_SAMPLES; i++) {
    const t = i / CURVE_SAMPLES;
    const cx = sideSign * STRAP_SPREAD_TOP * Math.pow(1 - t, 1.45);
    const cy = ANCHOR_Y - t * TOTAL_REST_LEN;
    const cz = -(1 - t) * 0.06;

    const base = i * 6;
    positions[base + 0] = cx - STRAP_HALF_W;
    positions[base + 1] = cy;
    positions[base + 2] = cz;
    positions[base + 3] = cx + STRAP_HALF_W;
    positions[base + 4] = cy;
    positions[base + 5] = cz;

    uvs[i * 4 + 0] = 0;
    uvs[i * 4 + 1] = t;
    uvs[i * 4 + 2] = 1;
    uvs[i * 4 + 3] = t;

    if (i < CURVE_SAMPLES) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }
  return {
    positions,
    uvs,
    indices: new Uint16Array(indices),
  };
}

function projectClientToWorldZ0(
  clientX: number,
  clientY: number,
  domElement: HTMLCanvasElement,
  camera: THREE.Camera,
  rayVec: THREE.Vector3,
  rayDir: THREE.Vector3,
  out: THREE.Vector3
) {
  const rect = domElement.getBoundingClientRect();
  const ndcX = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
  const ndcY = -((clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
  rayVec.set(ndcX, ndcY, 0.5).unproject(camera);
  rayDir.subVectors(rayVec, camera.position).normalize();
  const dist = -camera.position.z / (rayDir.z || -1);
  out.copy(camera.position).addScaledVector(rayDir, dist);
}

function updateRibbonVertices(
  geo: THREE.BufferGeometry | null,
  curve: THREE.CatmullRomCurve3,
  sideSign: -1 | 1,
  scratchPts: THREE.Vector3[],
  tangent: THREE.Vector3,
  sideVec: THREE.Vector3,
  zAxis: THREE.Vector3
) {
  if (!geo) return;
  const posAttr = geo.attributes.position as THREE.BufferAttribute | undefined;
  if (!posAttr) return;
  const arr = posAttr.array as Float32Array;

  for (let i = 0; i <= CURVE_SAMPLES; i++) {
    const t = i / CURVE_SAMPLES;
    curve.getPoint(t, scratchPts[i]);
    const spread = sideSign * STRAP_SPREAD_TOP * Math.pow(1 - t, 1.45);
    scratchPts[i].x += spread;
    scratchPts[i].z -= (1 - t) * 0.06;
  }

  for (let i = 0; i <= CURVE_SAMPLES; i++) {
    const prev = scratchPts[Math.max(0, i - 1)];
    const next = scratchPts[Math.min(CURVE_SAMPLES, i + 1)];
    tangent.subVectors(next, prev);
    if (tangent.lengthSq() < 1e-6) {
      tangent.set(0, -1, 0);
    } else {
      tangent.normalize();
    }

    sideVec.crossVectors(tangent, zAxis);
    if (sideVec.lengthSq() < 1e-6) {
      sideVec.set(1, 0, 0);
    } else {
      sideVec.normalize();
    }

    const p = scratchPts[i];
    const base = i * 6;
    arr[base + 0] = p.x - sideVec.x * STRAP_HALF_W;
    arr[base + 1] = p.y - sideVec.y * STRAP_HALF_W;
    arr[base + 2] = p.z - sideVec.z * STRAP_HALF_W;

    arr[base + 3] = p.x + sideVec.x * STRAP_HALF_W;
    arr[base + 4] = p.y + sideVec.y * STRAP_HALF_W;
    arr[base + 5] = p.z + sideVec.z * STRAP_HALF_W;
  }

  posAttr.needsUpdate = true;
  geo.computeVertexNormals();
}

function ElasticLanyardAssembly({
  image,
  name,
  location,
  badgeText,
  flipped,
  onToggleFlip,
}: {
  image?: string | null;
  name: string;
  location: string;
  badgeText: string;
  flipped: boolean;
  onToggleFlip: () => void;
}) {
  const { camera, gl } = useThree();
  const claspGroupRef = useRef<THREE.Group>(null);
  const cardPivotRef = useRef<THREE.Group>(null);
  const leftStrapGeoRef = useRef<THREE.BufferGeometry>(null);
  const rightStrapGeoRef = useRef<THREE.BufferGeometry>(null);

  const leftBuffers = useMemo(() => buildInitialRibbonBuffers(-1), []);
  const rightBuffers = useMemo(() => buildInitialRibbonBuffers(1), []);
  const strapTexture = useMemo(() => createWovenStrapTexture(), []);

  // Mutable Verlet chain + card rigid-body spring state (zero GC in useFrame)
  const physicsRef = useRef({
    nodes: Array.from(
      { length: NODE_COUNT },
      (_, i) => new THREE.Vector3(0, ANCHOR_Y - i * SEG_REST_LEN, 0)
    ),
    prevNodes: Array.from(
      { length: NODE_COUNT },
      (_, i) => new THREE.Vector3(0, ANCHOR_Y - i * SEG_REST_LEN, 0)
    ),
    dragging: false,
    moved: false,
    startClientX: 0,
    startClientY: 0,
    grabOffsetX: 0,
    grabOffsetY: 0,
    targetClasp: new THREE.Vector3(0, CLASP_REST_Y, 0),
    claspVel: new THREE.Vector3(),
    cardRotZ: 0,
    cardAngVelZ: 0,
    cardRotX: 0,
    cardAngVelX: 0,
    cardTwistY: 0,
    cardTwistVelY: 0,
    flipCurrentY: 0,
    curve: new THREE.CatmullRomCurve3(
      Array.from(
        { length: NODE_COUNT },
        (_, i) => new THREE.Vector3(0, ANCHOR_Y - i * SEG_REST_LEN, 0)
      )
    ),
    scratchPts: Array.from({ length: CURVE_SAMPLES + 1 }, () => new THREE.Vector3()),
    tangent: new THREE.Vector3(),
    sideVec: new THREE.Vector3(),
    zAxis: new THREE.Vector3(0, 0, 1),
    deltaVec: new THREE.Vector3(),
    rayVec: new THREE.Vector3(),
    rayDir: new THREE.Vector3(),
    worldPt: new THREE.Vector3(),
  });

  const [loadedImg, setLoadedImg] = useState<{
    src: string;
    el: HTMLImageElement;
  } | null>(null);

  useEffect(() => {
    if (!image) return;
    let cancelled = false;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!cancelled) setLoadedImg({ src: image, el: img });
    };
    img.onerror = () => {
      if (!cancelled) setLoadedImg(null);
    };
    img.src = image;
    return () => {
      cancelled = true;
    };
  }, [image]);

  const activeImg = image && loadedImg?.src === image ? loadedImg.el : null;

  const frontTexture = useMemo(() => {
    const c = buildFrontCardCanvas(name, location, badgeText, activeImg);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }, [name, location, badgeText, activeImg]);

  const backTexture = useMemo(() => {
    const c = buildBackCardCanvas(name, location);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }, [name, location]);

  useEffect(() => {
    return () => {
      frontTexture.dispose();
      backTexture.dispose();
      strapTexture.dispose();
    };
  }, [frontTexture, backTexture, strapTexture]);

  // Global window pointer listeners so fast pulls across the screen never drop the grab
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const p = physicsRef.current;
      if (!p.dragging) return;

      const dx = e.clientX - p.startClientX;
      const dy = e.clientY - p.startClientY;
      if (Math.hypot(dx, dy) > 7) {
        p.moved = true;
      }

      projectClientToWorldZ0(
        e.clientX,
        e.clientY,
        gl.domElement,
        camera,
        p.rayVec,
        p.rayDir,
        p.worldPt
      );

      const rawX = p.worldPt.x + p.grabOffsetX;
      const rawY = p.worldPt.y + p.grabOffsetY;

      // Progressive elastic stretch resistance beyond rest rope length
      const vx = rawX;
      const vy = rawY - ANCHOR_Y;
      const dist = Math.hypot(vx, vy);
      let finalX = rawX;
      let finalY = rawY;
      if (dist > TOTAL_REST_LEN && dist > 1e-4) {
        const excess = dist - TOTAL_REST_LEN;
        const elasticDist = TOTAL_REST_LEN + excess / (1 + excess * 0.4);
        const scale = elasticDist / dist;
        finalX = vx * scale;
        finalY = ANCHOR_Y + vy * scale;
      }

      p.targetClasp.set(
        THREE.MathUtils.clamp(finalX, -2.05, 2.05),
        THREE.MathUtils.clamp(finalY, -0.78, 2.15),
        0.34
      );
    };

    const onPointerUp = () => {
      const p = physicsRef.current;
      if (!p.dragging) return;
      const wasClick = !p.moved;
      p.dragging = false;
      document.body.style.cursor = "auto";

      if (wasClick) {
        onToggleFlip();
      } else {
        studioAudio.playKeyClick(380);
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [camera, gl, onToggleFlip]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.033);
    if (dt <= 0) return;

    const p = physicsRef.current;
    const { nodes, prevNodes, deltaVec } = p;
    const substeps = 6;
    const subDt = dt / substeps;
    const subDtSq = subDt * subDt;
    const lastIdx = NODE_COUNT - 1;

    const oldClaspX = nodes[lastIdx].x;
    const oldClaspY = nodes[lastIdx].y;

    for (let step = 0; step < substeps; step++) {
      // 1. Verlet integration (gravity + gentle ambient breeze + elastic rebound)
      const breeze = p.dragging
        ? 0
        : Math.sin(state.clock.elapsedTime * 1.15) * 0.65;

      // Elastic restoring spring force when released from a stretched pull
      let elasticAccX = 0;
      let elasticAccY = 0;
      const anchorDx = nodes[lastIdx].x;
      const anchorDy = nodes[lastIdx].y - ANCHOR_Y;
      const anchorDist = Math.hypot(anchorDx, anchorDy);
      if (!p.dragging && anchorDist > TOTAL_REST_LEN && anchorDist > 1e-4) {
        const stretch = anchorDist - TOTAL_REST_LEN;
        const springMag = stretch * 95;
        elasticAccX = -(anchorDx / anchorDist) * springMag;
        elasticAccY = -(anchorDy / anchorDist) * springMag;
      }

      for (let i = 1; i < NODE_COUNT; i++) {
        const cur = nodes[i];
        const prev = prevNodes[i];

        const vx = (cur.x - prev.x) * 0.992;
        const vy = (cur.y - prev.y) * 0.992;
        const vz = (cur.z - prev.z) * 0.975;

        prev.copy(cur);

        const grav = i === lastIdx ? -28 : -16;
        const ex = i === lastIdx ? elasticAccX : 0;
        const ey = i === lastIdx ? elasticAccY : 0;
        cur.x += vx + (breeze + ex) * subDtSq;
        cur.y += vy + (grav + ey) * subDtSq;
        cur.z += vz + -cur.z * 14 * subDtSq;
      }

      // 2. While user pulls the card, move clasp smoothly to pointer target
      if (p.dragging) {
        const clasp = nodes[lastIdx];
        const prev = prevNodes[lastIdx];
        const nextX = THREE.MathUtils.lerp(clasp.x, p.targetClasp.x, 0.42);
        const nextY = THREE.MathUtils.lerp(clasp.y, p.targetClasp.y, 0.42);
        const nextZ = THREE.MathUtils.lerp(clasp.z, p.targetClasp.z, 0.35);

        prev.set(
          nextX - THREE.MathUtils.clamp(nextX - clasp.x, -0.095, 0.095),
          nextY - THREE.MathUtils.clamp(nextY - clasp.y, -0.095, 0.095),
          nextZ - THREE.MathUtils.clamp(nextZ - clasp.z, -0.04, 0.04)
        );
        clasp.set(nextX, nextY, nextZ);
      }

      // 3. Rope distance constraints (allows natural slack when pushed up, smooth stretch when pulled)
      const curDist = Math.hypot(nodes[lastIdx].x, nodes[lastIdx].y - ANCHOR_Y);
      const activeSegLen =
        curDist > TOTAL_REST_LEN ? curDist / (NODE_COUNT - 1) : SEG_REST_LEN;

      for (let iter = 0; iter < 5; iter++) {
        nodes[0].set(0, ANCHOR_Y, 0);

        for (let i = 0; i < NODE_COUNT - 1; i++) {
          const a = nodes[i];
          const b = nodes[i + 1];
          deltaVec.subVectors(b, a);
          const dist = deltaVec.length();
          if (dist < 1e-5) continue;

          if (dist > activeSegLen) {
            const diff = (dist - activeSegLen) / dist;
            const stiffness = p.dragging ? 0.92 : 0.82;
            const corr = diff * stiffness;

            if (i === 0) {
              b.addScaledVector(deltaVec, -corr);
            } else if (i + 1 === lastIdx && p.dragging) {
              a.addScaledVector(deltaVec, corr);
            } else {
              const weightA = i + 1 === lastIdx ? 0.72 : 0.5;
              const weightB = 1 - weightA;
              a.addScaledVector(deltaVec, corr * weightA);
              b.addScaledVector(deltaVec, -corr * weightB);
            }
          }
        }
      }

      // Soft visual containment after wild flings
      if (!p.dragging) {
        const clasp = nodes[lastIdx];
        if (clasp.x > 2.2) clasp.x = 2.2;
        if (clasp.x < -2.2) clasp.x = -2.2;
        if (clasp.y < -1.15) clasp.y = -1.15;
      }
    }

    // 4. Secondary card inertia & orientation physics
    const clasp = nodes[lastIdx];
    const upperNode = nodes[lastIdx - 2];
    const newVelX = (clasp.x - oldClaspX) / dt;
    const newVelY = (clasp.y - oldClaspY) / dt;
    const accelX = (newVelX - p.claspVel.x) / dt;
    const accelY = (newVelY - p.claspVel.y) / dt;
    p.claspVel.set(newVelX, newVelY, 0);

    const ropeAngleZ = Math.atan2(clasp.x - upperNode.x, upperNode.y - clasp.y);
    const targetRotZ = THREE.MathUtils.clamp(ropeAngleZ * 0.92, -0.95, 0.95);
    const springTorqueZ =
      (targetRotZ - p.cardRotZ) * 34 -
      THREE.MathUtils.clamp(accelX * 0.032, -16, 16);
    p.cardAngVelZ = (p.cardAngVelZ + springTorqueZ * dt) * Math.exp(-4.5 * dt);
    p.cardRotZ = THREE.MathUtils.clamp(p.cardRotZ + p.cardAngVelZ * dt, -1.15, 1.15);

    const targetRotX = p.dragging
      ? THREE.MathUtils.clamp(-newVelY * 0.035 + 0.08, -0.32, 0.36)
      : THREE.MathUtils.clamp(-newVelY * 0.028, -0.28, 0.28);
    const springTorqueX =
      (targetRotX - p.cardRotX) * 28 -
      THREE.MathUtils.clamp(accelY * 0.012, -8, 8);
    p.cardAngVelX = (p.cardAngVelX + springTorqueX * dt) * Math.exp(-5.2 * dt);
    p.cardRotX = THREE.MathUtils.clamp(p.cardRotX + p.cardAngVelX * dt, -0.45, 0.45);

    const twistKick = THREE.MathUtils.clamp(newVelX * 0.14, -1.1, 1.1);
    const twistTorque = (twistKick - p.cardTwistY) * 24;
    p.cardTwistVelY = (p.cardTwistVelY + twistTorque * dt) * Math.exp(-5.0 * dt);
    p.cardTwistY = THREE.MathUtils.clamp(p.cardTwistY + p.cardTwistVelY * dt, -1.25, 1.25);

    const flipTarget = flipped ? Math.PI : 0;
    p.flipCurrentY = THREE.MathUtils.lerp(
      p.flipCurrentY,
      flipTarget,
      1 - Math.exp(-dt * 8.5)
    );

    // 5. Apply transforms to swivel clasp & hanging card
    if (claspGroupRef.current) {
      claspGroupRef.current.position.copy(clasp);
      claspGroupRef.current.rotation.z = ropeAngleZ * 0.85;
    }

    if (cardPivotRef.current) {
      cardPivotRef.current.position.copy(clasp);
      cardPivotRef.current.rotation.z = p.cardRotZ;
      cardPivotRef.current.rotation.x = p.cardRotX;
      cardPivotRef.current.rotation.y = p.flipCurrentY + p.cardTwistY;
    }

    // 6. Update curved 3D woven lanyard ribbon vertices in-place
    for (let i = 0; i < NODE_COUNT; i++) {
      p.curve.points[i].copy(nodes[i]);
    }
    updateRibbonVertices(
      leftStrapGeoRef.current,
      p.curve,
      -1,
      p.scratchPts,
      p.tangent,
      p.sideVec,
      p.zAxis
    );
    updateRibbonVertices(
      rightStrapGeoRef.current,
      p.curve,
      1,
      p.scratchPts,
      p.tangent,
      p.sideVec,
      p.zAxis
    );
  });

  const handleCardPointerDown = (e: {
    stopPropagation: () => void;
    clientX: number;
    clientY: number;
  }) => {
    e.stopPropagation();
    const p = physicsRef.current;
    const clasp = p.nodes[NODE_COUNT - 1];
    projectClientToWorldZ0(
      e.clientX,
      e.clientY,
      gl.domElement,
      camera,
      p.rayVec,
      p.rayDir,
      p.worldPt
    );

    p.dragging = true;
    p.moved = false;
    p.startClientX = e.clientX;
    p.startClientY = e.clientY;
    p.grabOffsetX = clasp.x - p.worldPt.x;
    p.grabOffsetY = clasp.y - p.worldPt.y;
    p.targetClasp.set(clasp.x, clasp.y, 0.34);

    document.body.style.cursor = "grabbing";
  };

  return (
    <group>
      {/* Dynamic Curved 3D Woven Lanyard Straps (Left & Right Loop) */}
      <mesh frustumCulled={false}>
        <bufferGeometry ref={leftStrapGeoRef}>
          <bufferAttribute
            attach="attributes-position"
            args={[leftBuffers.positions, 3]}
          />
          <bufferAttribute attach="attributes-uv" args={[leftBuffers.uvs, 2]} />
          <bufferAttribute attach="index" args={[leftBuffers.indices, 1]} />
        </bufferGeometry>
        <meshStandardMaterial
          map={strapTexture}
          roughness={0.82}
          metalness={0.06}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh frustumCulled={false}>
        <bufferGeometry ref={rightStrapGeoRef}>
          <bufferAttribute
            attach="attributes-position"
            args={[rightBuffers.positions, 3]}
          />
          <bufferAttribute
            attach="attributes-uv"
            args={[rightBuffers.uvs, 2]}
          />
          <bufferAttribute attach="index" args={[rightBuffers.indices, 1]} />
        </bufferGeometry>
        <meshStandardMaterial
          map={strapTexture}
          roughness={0.82}
          metalness={0.06}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Metallic Swivel Clasp Assembly moving dynamically at the tip of the lanyard */}
      <group
        ref={claspGroupRef}
        position={[0, CLASP_REST_Y, 0]}
        onPointerDown={handleCardPointerDown}
      >
        <mesh position={[0, 0.05, 0]}>
          <torusGeometry args={[0.125, 0.026, 12, 28]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.22} />
        </mesh>
        <mesh position={[0, -0.075, 0]}>
          <cylinderGeometry args={[0.05, 0.06, 0.14, 18]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* Hanging Elastic 3D ID Card pivoted right below the swivel clasp */}
      <group ref={cardPivotRef} position={[0, CLASP_REST_Y, 0]}>
        <group
          position={[0, -CARD_HANG_OFFSET, 0]}
          onPointerOver={() => {
            if (!physicsRef.current.dragging) {
              document.body.style.cursor = "grab";
            }
          }}
          onPointerOut={() => {
            if (!physicsRef.current.dragging) {
              document.body.style.cursor = "auto";
            }
          }}
          onPointerDown={handleCardPointerDown}
        >
          {/* Protective Acrylic Sleeve */}
          <RoundedBox args={[1.82, 2.52, 0.1]} radius={0.12} smoothness={3}>
            <meshStandardMaterial
              color="#dce8f5"
              roughness={0.18}
              metalness={0.2}
              transparent
              opacity={0.26}
            />
          </RoundedBox>

          {/* Rigid Card Core */}
          <RoundedBox args={[1.66, 2.34, 0.052]} radius={0.085} smoothness={3}>
            <meshStandardMaterial color="#0f1c31" roughness={0.4} metalness={0.18} />
          </RoundedBox>

          {/* Front Printed Face */}
          <mesh position={[0, 0, 0.03]}>
            <planeGeometry args={[1.62, 2.28]} />
            <meshStandardMaterial map={frontTexture} roughness={0.32} metalness={0.05} />
          </mesh>

          {/* Back Printed Face */}
          <mesh position={[0, 0, -0.03]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[1.62, 2.28]} />
            <meshStandardMaterial map={backTexture} roughness={0.36} metalness={0.05} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export function Lanyard3DCanvas({
  image,
  name,
  location,
  badgeText,
  theme,
  active = true,
}: Lanyard3DProps) {
  const perf = useDevicePerf();
  const [flipped, setFlipped] = useState(false);

  const handleFlip = useCallback(() => {
    setFlipped((prev) => {
      studioAudio.playKeyClick(prev ? 480 : 620);
      return !prev;
    });
  }, []);

  return (
    <div style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div
        style={{
          width: "100%",
          maxWidth: 460,
          height: "clamp(410px, 52vw, 490px)",
          position: "relative",
          touchAction: "none",
          userSelect: "none",
        }}
      >
        <WebGLErrorBoundary
          fallback={
            <div
              className="card"
              style={{
                height: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
              }}
            >
              <strong style={{ fontFamily: "var(--font-fraunces), serif", fontSize: 22 }}>
                {name}
              </strong>
              <span style={{ color: "var(--text-muted)", fontSize: 13 }}>{location}</span>
            </div>
          }
        >
          <Canvas
            frameloop={active && !perf.reducedMotion ? "always" : "never"}
            dpr={[1, Math.min(perf.maxDpr, 1.25)]}
            camera={{ position: [0, -0.15, 6.4], fov: 40 }}
            gl={{
              antialias: !perf.isLowPower,
              alpha: true,
              stencil: false,
              powerPreference: "high-performance",
            }}
          >
            <ambientLight intensity={theme === "light" ? 1.25 : 1.0} />
            <directionalLight position={[4, 5, 5]} intensity={1.65} color="#fff9ef" />
            <directionalLight position={[-4, -2, 3]} intensity={0.75} color="#dbeafe" />

            <ElasticLanyardAssembly
              image={image}
              name={name}
              location={location}
              badgeText={badgeText}
              flipped={flipped}
              onToggleFlip={handleFlip}
            />
          </Canvas>
        </WebGLErrorBoundary>
      </div>

      {/* Flip control button */}
      <button
        onClick={handleFlip}
        type="button"
        style={{
          marginTop: -6,
          display: "inline-flex",
          alignItems: "center",
          gap: 7,
          padding: "7px 14px",
          borderRadius: 9999,
          background: "var(--surface)",
          border: "1px solid var(--border)",
          color: "var(--text-secondary)",
          fontFamily: "var(--font-mono), monospace",
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: "0.06em",
          cursor: "pointer",
          transition: "var(--transition)",
        }}
      >
        <RotateCw size={12} style={{ color: "var(--accent)" }} />
        <span>{flipped ? "Show Front" : "Flip Card"}</span>
      </button>
    </div>
  );
}
