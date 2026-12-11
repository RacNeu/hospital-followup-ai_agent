const MAX = 1500;

export type LabelInfo = { drug: string; interactions: string; warnings: string; url: string };

/** Official FDA drug label (openFDA, no key). null when not found or on error. */
export async function lookupLabel(drug: string): Promise<LabelInfo | null> {
  const q = drug.trim().toLowerCase().replace(/"/g, "");
  const url = `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"${encodeURIComponent(q)}"+openfda.brand_name:"${encodeURIComponent(q)}"&limit=1`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const label = (await res.json()).results?.[0];
    if (!label) return null;
    const text = (k: string) => String(label[k]?.[0] ?? "").slice(0, MAX);
    // OTC labels have no drug_interactions section; their "ask a doctor" sections carry the same info
    const interactions =
      text("drug_interactions") || [text("ask_doctor"), text("ask_doctor_or_pharmacist")].filter(Boolean).join(" ").slice(0, MAX);
    return { drug: q, interactions, warnings: text("warnings") || text("boxed_warning"), url };
  } catch {
    return null;
  }
}
