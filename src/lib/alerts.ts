const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
type VisitRecord = {
  _id?: unknown;
  hospital?: string;
  visitDate?: string | Date;
  allergies?: string[];
  medicines?: { name?: string; status?: string }[];
  tests?: { name?: string; date?: string | Date }[];
};

const allergyTerms: Record<string, string[]> = {
  penicillin: ["amoxicillin", "ampicillin", "penicillin", "augmentin"],
  sulfa: ["sulfamethoxazole", "trimethoprim-sulfamethoxazole", "co-trimoxazole"],
  aspirin: ["aspirin", "acetylsalicylicacid"]
};

/** Demo-only rule set. Real deployments require a clinically governed interaction dataset. */
export function detectAllergyConflicts(visits: VisitRecord[]) {
  const allergies = [...new Set(visits.flatMap(v => v.allergies || []).map(x => x.trim().toLowerCase()).filter(Boolean))];
  const activeMeds = visits.flatMap(v => (v.medicines || [])
    .filter(m => m.status === "active" && m.name?.trim())
    .map(m => ({ ...m, hospital: v.hospital || "unknown location" })));
  const alerts: string[] = [];
  for (const allergy of allergies) {
    const key = Object.keys(allergyTerms).find(k => allergy.includes(k));
    if (!key) continue;
    for (const med of activeMeds) {
      const name = normalize(med.name || "");
      if (allergyTerms[key].some(term => name.includes(normalize(term)))) {
        alerts.push(`Possible allergy conflict: recorded ${allergy} allergy; active medicine ${med.name} (${med.hospital}). Verify with a qualified clinician.`);
      }
    }
  }
  return [...new Set(alerts)];
}

export function detectRepeatedTests(visits: VisitRecord[], days = 30) {
  const now = Date.now();
  const cutoff = now - days * 24 * 60 * 60 * 1000;
  const seen = new Map<string, { hospital: string; visitId?: string }>();
  const alerts: string[] = [];
  for (const visit of [...visits].sort((a,b) => new Date(b.visitDate || 0).getTime() - new Date(a.visitDate || 0).getTime())) {
    for (const test of visit.tests || []) {
      const name = normalize(test.name || "");
      if (!name) continue;
      const date = new Date(test.date || visit.visitDate || 0);
      if (date.getTime() < cutoff || date.getTime() > now) continue;
      if (seen.has(name)) {
        const prior = seen.get(name)!;
        if (String(visit._id || "") !== prior.visitId) {
          alerts.push(`Recently repeated test: ${test.name} appears in records from ${visit.hospital || "unknown location"} and ${prior.hospital} within ${days} days. Confirm the records and discuss whether repeating it is needed.`);
        }
      } else seen.set(name, { hospital: visit.hospital || "unknown location", visitId: visit._id ? String(visit._id) : undefined });
    }
  }
  return [...new Set(alerts)];
}