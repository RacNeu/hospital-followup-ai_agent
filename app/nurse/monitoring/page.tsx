import type { Metadata } from "next";

export const metadata: Metadata = { title: "Home monitoring" };

// The camera itself is part of the layout, so it keeps watching on every page.
export const instant = false; // read from the browser, like the whole nurse app

export default function Page() {
  return null;
}
