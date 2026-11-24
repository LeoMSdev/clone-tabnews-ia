"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Confetti from "react-confetti";

const PIECE_COUNT = 200;
const CONFETTI_DURATION_MS = 5000;
const RESIZE_DEBOUNCE_MS = 150;

const SERVER_SIZE = { width: 0, height: 0 };
let cachedSize = SERVER_SIZE;

function getViewportSize() {
  if (typeof window === "undefined") return cachedSize;
  const { innerWidth: width, innerHeight: height } = window;
  if (cachedSize.width !== width || cachedSize.height !== height) {
    cachedSize = { width, height };
  }
  return cachedSize;
}

function getServerViewportSize() {
  return SERVER_SIZE;
}

function subscribeToViewportSize(onChange: () => void) {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const onResize = () => {
    clearTimeout(timeout);
    timeout = setTimeout(onChange, RESIZE_DEBOUNCE_MS);
  };
  window.addEventListener("resize", onResize, { passive: true });
  return () => {
    window.removeEventListener("resize", onResize);
    clearTimeout(timeout);
  };
}

function getPrefersReducedMotion() {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getServerPrefersReducedMotion() {
  return true;
}

function subscribeToPrefersReducedMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  return () => {
    query.removeEventListener("change", onChange);
  };
}

export default function ConfettiEffect() {
  const size = useSyncExternalStore(
    subscribeToViewportSize,
    getViewportSize,
    getServerViewportSize,
  );
  const prefersReducedMotion = useSyncExternalStore(
    subscribeToPrefersReducedMotion,
    getPrefersReducedMotion,
    getServerPrefersReducedMotion,
  );
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const stop = setTimeout(() => setRunning(false), CONFETTI_DURATION_MS);
    return () => {
      clearTimeout(stop);
    };
  }, [prefersReducedMotion]);

  if (prefersReducedMotion || !running || size.width === 0) return null;

  return (
    <Confetti
      width={size.width}
      height={size.height}
      numberOfPieces={PIECE_COUNT}
      recycle={false}
      onConfettiComplete={() => setRunning(false)}
    />
  );
}
