import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next, Kalam } from "next/font/google";
import "./globals.css";

// Braille Institute face for low-vision readers: fits older patients and tired night-shift eyes alike.
const sans = Atkinson_Hyperlegible_Next({ variable: "--font-atkinson", subsets: ["latin", "latin-ext"] });
const mono = Atkinson_Hyperlegible_Mono({ variable: "--font-hl-mono", subsets: ["latin"] });
// liquid-chalk marker: only for handwritten numbers and marks on the board, never body text
const marker = Kalam({ variable: "--font-kalam", subsets: ["latin"], weight: ["400", "700"] });

// shortcut: falls back to localhost until the Vercel production URL exists
const SITE = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000";
const DESCRIPTION =
  "A follow-up agent that checks in daily in the patient's language, flags who is slipping by rules, and lets a nurse approve every care reply.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Homeward: the first week home after heart failure",
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    title: "Homeward: the first week home after heart failure",
    description: DESCRIPTION,
    images: [{ url: "/og.png", width: 1200, height: 630 }],
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} ${marker.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
