import type { Metadata } from "next";
import { Profile } from "@/components/nurse/Profile";

export const metadata: Metadata = { title: "Patient record" };

export const instant = false; // read from the browser, like the whole nurse app

export default function Page() {
  return <Profile />;
}
