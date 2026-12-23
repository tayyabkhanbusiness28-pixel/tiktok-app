import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Follow from "@/models/Follow";
import { getSessionUser } from "@/lib/session";

export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const limit = Math.min(30, Math.max(1, Number(searchParams.get("limit") || 12)));
    const q = (searchParams.get("q") || "").trim();

    const sessionUser = await getSessionUser();
    const filter = { isBanned: false };
    if (q) {
      filter.$or = [
        { username: { $regex: q, $options: "i" } },
        { displayName: { $regex: q, $options: "i" } },
        { name: { $regex: q, $options: "i" } },
      ];
    }

    const users = await User.find(filter)
      .select("name username displayName avatar image bio isVerified isOnline followersCount followingCount likesCount")
      .sort({ followersCount: -1 })
      .limit(limit)
      .lean();

    let followingSet = new Set();
    if (sessionUser?._id) {
      const follows = await Follow.find({ follower: sessionUser._id }).select("following").lean();
      followingSet = new Set(follows.map((f) => String(f.following)));
    }

    return NextResponse.json({
      users: users.map((u) => ({
        ...u,
        _id: String(u._id),
        isFollowing: followingSet.has(String(u._id)),
      })),
    });
  } catch (err) {
    return NextResponse.json({ users: [], error: err?.message }, { status: 500 });
  }
}
