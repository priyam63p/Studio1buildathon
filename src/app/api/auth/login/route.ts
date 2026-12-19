import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { createSession } from "@/lib/auth";
export async function POST(req: Request) {
  const { email, password } = await req.json();
  await connectDB();
  const user = await User.findOne({ email: String(email).toLowerCase() });
  if (!user || !(await bcrypt.compare(String(password), user.passwordHash))) return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  await createSession(String(user._id));
  return NextResponse.json({ user: { id: String(user._id), name: user.name, email: user.email } });
}