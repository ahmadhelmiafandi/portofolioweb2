"use client";

import { useSyncExternalStore } from "react";

export interface DevicePerfProfile {
  isSmallScreen: boolean;
  isCoarsePointer: boolean;
  isLowPower: boolean;
  reducedMotion: boolean;
  maxDpr: number;
}

const SERVER_PROFILE: DevicePerfProfile = {
  isSmallScreen: false,
  isCoarsePointer: false,
  isLowPower: false,
  reducedMotion: false,
  maxDpr: 1.5,
};

let cachedKey = "";
let cachedProfile: DevicePerfProfile = SERVER_PROFILE;

function readClientProfile(): DevicePerfProfile {
  if (typeof window === "undefined") return SERVER_PROFILE;
  const w = window.innerWidth;
  const isSmallScreen = w < 768;
  const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  const cores = navigator.hardwareConcurrency || 6;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory || 8;
  const isLowPower = isSmallScreen || isCoarsePointer || cores <= 4 || mem <= 4;
  const maxDpr = isLowPower ? 1.2 : 1.5;

  const key = `${isSmallScreen}-${isCoarsePointer}-${isLowPower}-${reducedMotion}-${maxDpr}`;
  if (key !== cachedKey) {
    cachedKey = key;
    cachedProfile = {
      isSmallScreen,
      isCoarsePointer,
      isLowPower,
      reducedMotion,
      maxDpr,
    };
  }
  return cachedProfile;
}

function subscribeProfile(callback: () => void) {
  const m1 = window.matchMedia("(pointer: coarse)");
  const m2 = window.matchMedia("(prefers-reduced-motion: reduce)");
  window.addEventListener("resize", callback, { passive: true });
  m1.addEventListener("change", callback);
  m2.addEventListener("change", callback);
  return () => {
    window.removeEventListener("resize", callback);
    m1.removeEventListener("change", callback);
    m2.removeEventListener("change", callback);
  };
}

export function useDevicePerf(): DevicePerfProfile {
  return useSyncExternalStore(
    subscribeProfile,
    readClientProfile,
    () => SERVER_PROFILE
  );
}
