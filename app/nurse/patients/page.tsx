import type { Metadata } from "next";
import { Directory } from "@/components/nurse/Directory";

export const metadata: Metadata = { title: "Patients" };

export const instant = false; // read from the browser, like the whole nurse app

export default function Page() {
  return <Directory />;
}
