import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Visit from "@/models/Visit";
import { getVisitBriefing } from "@/lib/geniffy";
import { detectAllergyConflicts, detectRepeatedTests } from "@/lib/alerts";
export async function POST(req: Request) {
  const id = await getSessionUserId(); if (!id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { reason } = await req.json();
  if (!reason || String(reason).trim().length < 3) return NextResponse.json({ error: "Enter the reason for this visit first." }, { status: 400 });
  await connectDB(); const visits = await Visit.find({ userId: id }).sort({ visitDate: -1 }).lean();
  let briefing = "No previous visit records found.";
  try { briefing = await getVisitBriefing(id, `Current visit reason: ${reason}. Prepare a concise continuity-of-care briefing from prior confirmed history.`); }
  catch { briefing = "Geniffy could not be reached. Structured visit records are shown separately."; }
  return NextResponse.json({ briefing, alerts: [...detectAllergyConflicts(visits), ...detectRepeatedTests(visits)], recentVisits: visits.slice(0, 8) });
}