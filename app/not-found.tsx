import type { Metadata } from "next";
import Link from "next/link";
import { DemoPlate } from "@/components/Board";

export const metadata: Metadata = { title: "Page not found: Homeward" };

export default function NotFound() {
  return (
    <main id="main" className="mx-auto grid min-h-svh max-w-[1360px] content-center px-5 py-16 md:px-8">
      <p className="font-marker text-[clamp(4rem,12vw,9rem)] leading-none text-mamber" aria-hidden>
        ?
      </p>
      <h1 className="mt-4 max-w-[18ch] text-[clamp(2rem,4.5vw,3.5rem)] font-bold leading-[1.05] tracking-[-0.022em] text-balance">
        No one is on the board at this address.
      </h1>
      <p className="mt-4 max-w-[55ch] text-lg text-chalk-dim">
        The page may have moved. The landing page explains Homeward, and the live demo runs a week of follow-up.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-6">
        <DemoPlate />
        <Link href="/" className="font-bold underline decoration-tape underline-offset-4 transition-colors duration-150 hover:decoration-chalk">
          Back to the landing page
        </Link>
      </div>
    </main>
  );
}
