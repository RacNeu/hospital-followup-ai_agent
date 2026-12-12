import type { Metadata } from "next";
import { Shell } from "@/components/nurse/Shell";

export const metadata: Metadata = { title: "Nurse dashboard" };

// everything here is read from the browser, so there is nothing to check for server-side instant navigation
export const instant = false;

export default function NurseLayout({ children }: { children: React.ReactNode }) {
  return <Shell>{children}</Shell>;
}
