import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";

const sans = Figtree({ variable: "--font-figtree", subsets: ["latin", "latin-ext"] });

// shortcut: falls back to localhost until the Vercel production URL exists
const SITE = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000";
const TITLE = "Homeward: better care doesn’t stop at discharge";
const DESCRIPTION = "Homeward helps hospital nurses spot heart-failure patients who are getting worse at home. Daily check-ins in the patient's language, risk set by written rules, and a nurse behind every care reply.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: TITLE, template: "%s | Homeward" },
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, images: [{ url: "/og.png", width: 1200, height: 630 }], type: "website" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#F4F7F8" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
