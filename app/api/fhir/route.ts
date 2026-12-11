import { connection } from "next/server";
import { FHIR_BASE, loadFhirPatients } from "@/lib/fhir";

/** Imports heart-failure patients from a FHIR R4 server (public sandbox with synthetic data). */
export async function GET() {
  await connection(); // live data: never prerender at build time
  try {
    const patients = await loadFhirPatients(3);
    if (patients.length === 0) return Response.json({ error: "No usable heart-failure patients found" }, { status: 404 });
    return Response.json({ source: FHIR_BASE, patients });
  } catch (e) {
    console.error("fhir import failed", e);
    return Response.json({ error: e instanceof Error ? e.message : "FHIR import failed" }, { status: 502 });
  }
}
