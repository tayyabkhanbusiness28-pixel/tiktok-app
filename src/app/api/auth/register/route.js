import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { registerSchema } from "@/validators";
import { setSessionCookie } from "@/lib/session";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { slugifyUsername } from "@/lib/utils";

export async function POST(req) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`register:${ip}`, { limit: 15, windowMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const normalizedBody = {
      name: String(body?.name || "").trim(),
      username: String(body?.username || "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ".")
        .replace(/[^a-z0-9_.]/g, ""),
      email: String(body?.email || "").trim().toLowerCase(),
      password: String(body?.password || ""),
    };

    const parsed = registerSchema.safeParse(normalizedBody);
    if (!parsed.success) {
      const fields = parsed.error.flatten().fieldErrors;
      const messages = [];
      if (fields.name) messages.push("Display name must be at least 2 characters");
      if (fields.username) messages.push("Username must be 3-30 characters (letters, numbers, . or _)");
      if (fields.email) messages.push("Please enter a valid email address");
      if (fields.password) messages.push("Password must be at least 8 characters");
      return NextResponse.json(
        { error: messages[0] || "Invalid input", details: fields },
        { status: 400 }
      );
    }

    const { name, email, password } = parsed.data;
    const username = slugifyUsername(parsed.data.username);

    await connectDB();

    const existing = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username }],
    }).lean();

    if (existing) {
      return NextResponse.json(
        { error: existing.email === email.toLowerCase() ? "Email already registered" : "Username already taken" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      displayName: name,
      username,
      email: email.toLowerCase(),
      passwordHash,
      avatar: `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(username)}&backgroundColor=191919`,
      role: "creator",
    });

    await setSessionCookie(user);

    const safeUser = {
      _id: String(user._id),
      id: String(user._id),
      name: user.name,
      displayName: user.displayName,
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      role: user.role,
      followersCount: user.followersCount,
      followingCount: user.followingCount,
      likesCount: user.likesCount,
      coinsBalance: user.coinsBalance,
    };

    return NextResponse.json({ user: safeUser }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Registration failed" },
      { status: 500 }
    );
  }
}
