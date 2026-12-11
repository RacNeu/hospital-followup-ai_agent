import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Live demo: Homeward nurse queue",
  description: "Run a week of heart-failure follow-up with three synthetic patients: reply as the patient, approve as the nurse.",
  alternates: { canonical: "/demo" },
  openGraph: {
    title: "Live demo: Homeward nurse queue",
    description: "Run a week of heart-failure follow-up with three synthetic patients: reply as the patient, approve as the nurse.",
    images: [{ url: "/og.png", width: 1200, height: 630 }],
  },
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
