import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { createSession } from "@/lib/auth";
const schema = z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(8) });
export async function POST(req: Request) {
  try {
    const data = schema.parse(await req.json());
    await connectDB();
    if (await User.findOne({ email: data.email.toLowerCase() })) return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    const user = await User.create({ name: data.name, email: data.email, passwordHash: await bcrypt.hash(data.password, 12) });
    await createSession(String(user._id));
    return NextResponse.json({ user: { id: String(user._id), name: user.name, email: user.email } });
  } catch (e: any) { return NextResponse.json({ error: e?.issues?.[0]?.message || "Could not register" }, { status: 400 }); }
}