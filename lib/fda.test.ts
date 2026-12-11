import { afterEach, expect, test, vi } from "vitest";
import { lookupLabel } from "./fda";

afterEach(() => vi.unstubAllGlobals());

test("returns trimmed interactions", async () => {
  const long = "Ibuprofen may reduce the effect of diuretics. ".repeat(100);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({ results: [{ drug_interactions: [long], warnings: ["Heart failure risk."] }] }),
    ),
  );
  const r = await lookupLabel("ibuprofen");
  expect(r?.drug).toBe("ibuprofen");
  expect(r?.interactions.length).toBeLessThanOrEqual(1500);
  expect(r?.interactions.startsWith("Ibuprofen may reduce")).toBe(true);
  expect(r?.warnings).toBe("Heart failure risk.");
  expect(r?.url).toContain("api.fda.gov/drug/label.json");
});

test("OTC label without interactions section uses ask_doctor text", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({ results: [{ ask_doctor: ["Ask a doctor before use if you are taking a diuretic"], ask_doctor_or_pharmacist: ["Ask if taking aspirin"] }] }),
    ),
  );
  const r = await lookupLabel("ibuprofen");
  expect(r?.interactions).toBe("Ask a doctor before use if you are taking a diuretic Ask if taking aspirin");
});

test("returns null on 404", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 404 })));
  expect(await lookupLabel("notadrug")).toBeNull();
});
