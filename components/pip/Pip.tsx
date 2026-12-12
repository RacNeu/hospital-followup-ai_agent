"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import type { Move } from "@/lib/pip/moves";
import { PipSvg } from "./svg";

const KEY = "homeward-still";
const listeners = new Set<() => void>();
const query = () => window.matchMedia("(prefers-reduced-motion: reduce)");
function subscribe(f: () => void) {
  const q = query();
  listeners.add(f);
  q.addEventListener("change", f);
  return () => {
    listeners.delete(f);
    q.removeEventListener("change", f);
  };
}
const off = () => localStorage.getItem(KEY) === "1";
/** True when Pip should hold a pose: the visitor turned animation off here, or asked their device for less motion. */
export const useStill = () => useSyncExternalStore(subscribe, () => off() || query().matches, () => false);
export function setStill(still: boolean) {
  if (still) localStorage.setItem(KEY, "1");
  else localStorage.removeItem(KEY);
  listeners.forEach((f) => f());
}

/** Pip. Decorative: anything Pip "says" must also be on screen as text. */
export function Pip({ move = "idle", dir = 1, glasses = false, className = "" }: { move?: Move; dir?: 1 | -1; glasses?: boolean; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const pip = useRef<PipSvg | null>(null);
  const still = useStill();

  useEffect(() => {
    const p = (pip.current = new PipSvg(host.current!, { glasses }));
    return () => {
      p.dispose();
      pip.current = null;
    };
  }, [glasses]);
  useEffect(() => {
    if (!pip.current) return;
    pip.current.dir = dir;
    pip.current.set(move, still);
  }, [move, dir, still, glasses]);
  useEffect(() => {
    if (still) return;
    let raf = 0;
    let last = performance.now();
    let seen = true;
    const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting));
    io.observe(host.current!);
    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (seen) pip.current?.tick(now / 1000, dt); // off screen: no work
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [still]);

  return <div ref={host} aria-hidden className={className} style={{ aspectRatio: "400 / 440" }} />;
}
