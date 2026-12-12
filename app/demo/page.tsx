import type { Metadata } from "next";
import { SideBySide } from "@/components/demo/SideBySide";

export const metadata: Metadata = { title: "Both apps side by side" };
export const instant = false;

export default function Page() {
  return <SideBySide />;
}
