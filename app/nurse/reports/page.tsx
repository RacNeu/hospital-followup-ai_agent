import type { Metadata } from "next";
import { Reports } from "@/components/nurse/Reports";

export const metadata: Metadata = { title: "Reports" };

export const instant = false; // read from the browser, like the whole nurse app

export default function Page() {
  return <Reports />;
}
