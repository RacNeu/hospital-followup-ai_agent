import type { Metadata } from "next";
import Link from "next/link";
import { Pip } from "@/components/pip/Pip";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-svh max-w-[640px] content-center justify-items-center px-5 py-16 text-center">
      <Pip move="think" className="w-[220px]" />
      <h1 className="mt-6 text-4xl font-extrabold tracking-[-0.025em]">Pip can’t find this page</h1>
      <p className="mt-3 text-lg text-dim">It may have moved. The start page has links to both apps.</p>
      <Link href="/" className="btn mt-7">Back to the start</Link>
    </main>
  );
}
