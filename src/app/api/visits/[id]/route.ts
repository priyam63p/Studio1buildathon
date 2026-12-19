import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { getSessionUserId } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Visit from "@/models/Visit";
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}, "Enter a valid date");
const followUpSchema = z.object({
  followUpDate: dateOnly.nullable(),
  followUpNote: z.string().max(500),
  followUpStatus: z.enum(["planned", "completed"])
}).partial().refine(value => Object.keys(value).length > 0, "Provide at least one follow-up field");

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid visit ID" }, { status: 400 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = followUpSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid follow-up data" }, { status: 400 });

  const changes = parsed.data;
  const update: Record<string, string | Date | null> = {};
  if (changes.followUpDate !== undefined) {
    update.followUpDate = changes.followUpDate ? new Date(`${changes.followUpDate}T00:00:00.000Z`) : null;
  }
  if (changes.followUpNote !== undefined) update.followUpNote = changes.followUpNote;
  if (changes.followUpStatus !== undefined) update.followUpStatus = changes.followUpStatus;

  await connectDB();
  const visit = await Visit.findOneAndUpdate({ _id: id, userId }, { $set: update }, { new: true, runValidators: true });
  if (!visit) return NextResponse.json({ error: "Visit not found" }, { status: 404 });
  return NextResponse.json({ visit });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getSessionUserId(); if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params; await connectDB();
  const deleted = await Visit.findOneAndDelete({ _id: id, userId });
  if (!deleted) return NextResponse.json({ error: "Visit not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}