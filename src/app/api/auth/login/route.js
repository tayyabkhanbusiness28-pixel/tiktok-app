import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { loginSchema } from "@/validators";
import { setSessionCookie } from "@/lib/session";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`login:${ip}`, { limit: 25, windowMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait a minute." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email or password format" }, { status: 400 });
    }

    await connectDB();

    const email = parsed.data.email.trim().toLowerCase();
    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { error: "No account found with this email. Please sign up first." },
        { status: 401 }
      );
    }

    if (user.isBanned) {
      return NextResponse.json({ error: "This account has been suspended" }, { status: 403 });
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Incorrect password. Please try again." }, { status: 401 });
    }

    user.isOnline = true;
    user.lastSeen = new Date();
    await user.save();

    await setSessionCookie(user);

    const safeUser = {
      _id: String(user._id),
      id: String(user._id),
      name: user.name,
      displayName: user.displayName || user.name,
      username: user.username,
      email: user.email,
      avatar: user.avatar || user.image,
      role: user.role,
      isVerified: user.isVerified,
      followersCount: user.followersCount,
      followingCount: user.followingCount,
      likesCount: user.likesCount,
      coinsBalance: user.coinsBalance,
    };

    return NextResponse.json({ user: safeUser });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Login failed" },
      { status: 500 }
    );
  }
}
