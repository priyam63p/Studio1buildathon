import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
export async function GET() {
  const id = await getSessionUserId();
  if (!id) return NextResponse.json({ user: null });
  await connectDB(); const user = await User.findById(id).select("name email");
  return NextResponse.json({ user: user ? { id, name: user.name, email: user.email } : null });
}