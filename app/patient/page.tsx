import type { Metadata } from "next";
import { PatientApp } from "@/components/patient/App";

export const metadata: Metadata = { title: "Patient app" };
// the whole app is read from the browser, like the nurse app
export const instant = false;

export default function Page() {
  return <PatientApp />;
}
