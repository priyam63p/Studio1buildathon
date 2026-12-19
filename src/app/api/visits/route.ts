import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserId } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Visit from "@/models/Visit";
import { addVisitMemory } from "@/lib/geniffy";
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}, "Enter a valid date");
const schema = z.object({
  hospital: z.string().min(2), visitDate: z.string().optional(), reason: z.string().optional(),
  diagnosis: z.string().optional(), medicines: z.array(z.object({ name: z.string(), dose: z.string().optional(), status: z.enum(["active","stopped"]).optional() })).optional(),
  allergies: z.array(z.string()).optional(), tests: z.array(z.object({ name: z.string(), date: z.string().optional(), result: z.string().optional() })).optional(), notes: z.string().optional(),
  followUpDate: dateOnly.optional(), followUpNote: z.string().max(500).optional()
});
export async function GET() {
  const id = await getSessionUserId(); if (!id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectDB(); const visits = await Visit.find({ userId: id }).sort({ visitDate: -1 }).lean();
  return NextResponse.json({ visits });
}
export async function POST(req: Request) {
  const id = await getSessionUserId(); if (!id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const data = schema.parse(await req.json()); await connectDB();
    const visit = await Visit.create({ ...data, userId: id, visitDate: data.visitDate ? new Date(data.visitDate) : new Date(),
      followUpDate: data.followUpDate ? new Date(`${data.followUpDate}T00:00:00.000Z`) : undefined,
      tests: (data.tests || []).map(t => ({ ...t, date: t.date ? new Date(t.date) : new Date() })) });
    const memoryText = `Patient-confirmed medical visit at ${data.hospital} on ${data.visitDate || new Date().toISOString().slice(0,10)}. Reason: ${data.reason || "not recorded"}. Diagnosis: ${data.diagnosis || "not recorded"}. Allergies: ${(data.allergies || []).join(", ") || "none recorded"}. Medicines: ${(data.medicines || []).map(m => `${m.name} ${m.dose || ""} (${m.status || "active"})`).join("; ") || "none recorded"}. Tests: ${(data.tests || []).map(t => t.name).join(", ") || "none recorded"}.`;
    try { await addVisitMemory(id, memoryText); } catch (err) { console.error("Geniffy save failed; MongoDB record is safe."); }
    return NextResponse.json({ visit }, { status: 201 });
  } catch (e: any) { return NextResponse.json({ error: e?.issues?.[0]?.message || "Invalid visit data" }, { status: 400 }); }
}