import type { Metadata } from "next";
import { FollowUps } from "@/components/nurse/FollowUps";

export const metadata: Metadata = { title: "Follow-ups" };

export const instant = false; // read from the browser, like the whole nurse app

export default function Page() {
  return <FollowUps />;
}
