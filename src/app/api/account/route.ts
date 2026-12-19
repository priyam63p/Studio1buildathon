import { NextResponse } from "next/server";
import { getSessionUserId, clearSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Visit from "@/models/Visit";
import { forgetPatientMemory } from "@/lib/geniffy";
export async function DELETE() {
  const id = await getSessionUserId(); if (!id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectDB(); await Visit.deleteMany({ userId: id }); await User.findByIdAndDelete(id);
  try { await forgetPatientMemory(id); } catch { /* Account removal continues; review Geniffy console if API is unavailable. */ }
  await clearSession(); return NextResponse.json({ ok: true });
}