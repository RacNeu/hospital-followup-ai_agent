"use client";
import { useSyncExternalStore } from "react";
import Link from "next/link";

const framed = () => window.self !== window.top;
const never = () => () => {};

/** The way back for whoever is trying the demo. A real patient would not see it. Hidden where both apps are already side by side. */
export function DemoBar() {
  const inside = useSyncExternalStore(never, framed, () => false);
  if (inside) return null;
  const link = "flex min-h-11 items-center font-semibold underline underline-offset-4 hover:text-mint focus-visible:outline-white";
  return (
    <nav aria-label="Demo" lang="en" className="flex flex-wrap items-center justify-center gap-x-6 bg-navy px-4 text-[15px] text-white">
      <Link href="/" className={link}>Start page</Link>
      <Link href="/nurse" className={link}>Nurse dashboard</Link>
      <Link href="/demo" className={link}>Both side by side</Link>
    </nav>
  );
}
