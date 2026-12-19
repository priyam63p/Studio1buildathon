import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Visit from "@/models/Visit";
import { addVisitMemory } from "@/lib/geniffy";
export async function POST() {
  const id = await getSessionUserId(); if (!id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectDB();
  const count = await Visit.countDocuments({ userId: id });
  if (count) return NextResponse.json({ error: "Demo records can only be added to an empty patient history." }, { status: 409 });
  const first = await Visit.create({ userId: id, hospital: "City Care Hospital", visitDate: new Date(Date.now() - 45*86400000), reason: "Fever and sore throat", diagnosis: "Bacterial throat infection (demo)", allergies: ["Penicillin"], medicines: [{ name: "Paracetamol", dose: "500 mg as directed", status: "active" }], tests: [{ name: "Complete Blood Count (CBC)", date: new Date(Date.now() - 45*86400000), result: "Demo result: within expected range" }] });
  const second = await Visit.create({ userId: id, hospital: "Metro Multispeciality", visitDate: new Date(), reason: "Persistent cough", diagnosis: "Upper respiratory symptoms (demo)", allergies: [], medicines: [{ name: "Amoxicillin", dose: "500 mg", status: "active" }], tests: [{ name: "Complete Blood Count (CBC)", date: new Date(), result: "Pending (demo)" }] });
  for (const v of [first, second]) {
    const summary = `Synthetic demo visit at ${v.hospital}. Diagnosis: ${v.diagnosis}. Allergies: ${(v.allergies || []).join(", ")}. Medicines: ${(v.medicines || []).map((m:any)=>m.name).join(", ")}. Tests: ${(v.tests || []).map((t:any)=>t.name).join(", ")}.`;
    try { await addVisitMemory(id, summary); } catch {}
  }
  return NextResponse.json({ ok: true });
}