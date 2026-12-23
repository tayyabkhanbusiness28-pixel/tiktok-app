import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Follow from "@/models/Follow";
import FollowRequest from "@/models/FollowRequest";
import User from "@/models/User";
import Notification from "@/models/Notification";
import { requireAuth } from "@/lib/session";
import { isValidObjectId } from "@/lib/utils";

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { targetUserId } = await req.json();
    if (!isValidObjectId(targetUserId)) {
      return NextResponse.json({ error: "Invalid targetUserId" }, { status: 400 });
    }
    if (String(targetUserId) === String(user._id)) {
      return NextResponse.json({ error: "You cannot follow yourself" }, { status: 400 });
    }

    await connectDB();
    const target = await User.findById(targetUserId);
    if (!target) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const existing = await Follow.findOne({ follower: user._id, following: target._id });
    if (existing) {
      return NextResponse.json({ following: true, followersCount: target.followersCount });
    }

    if (target.isPrivate) {
      await FollowRequest.findOneAndUpdate(
        { sender: user._id, recipient: target._id },
        { sender: user._id, recipient: target._id, status: "pending" },
        { upsert: true }
      );
      await Notification.create({
        recipient: target._id,
        actor: user._id,
        type: "follow_request",
        message: `${user.displayName || user.username} requested to follow you`,
        targetType: "user",
        targetId: user._id,
      });
      return NextResponse.json({ requested: true, following: false });
    }

    await Follow.create({ follower: user._id, following: target._id });
    await Promise.all([
      User.findByIdAndUpdate(user._id, { $inc: { followingCount: 1 } }),
      User.findByIdAndUpdate(target._id, { $inc: { followersCount: 1 } }),
      Notification.create({
        recipient: target._id,
        actor: user._id,
        type: "follow",
        message: `${user.displayName || user.username} started following you`,
        targetType: "user",
        targetId: user._id,
      }),
    ]);

    return NextResponse.json({ following: true, followersCount: target.followersCount + 1 });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to follow user" }, { status: 500 });
  }
}

export async function DELETE(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const body = await req.json().catch(() => ({}));
    const { searchParams } = new URL(req.url);
    const targetUserId = body.targetUserId || searchParams.get("targetUserId");

    if (!isValidObjectId(targetUserId)) {
      return NextResponse.json({ error: "Invalid targetUserId" }, { status: 400 });
    }

    await connectDB();
    const removed = await Follow.findOneAndDelete({
      follower: user._id,
      following: targetUserId,
    });

    if (removed) {
      await Promise.all([
        User.findByIdAndUpdate(user._id, { $inc: { followingCount: -1 } }),
        User.findByIdAndUpdate(targetUserId, { $inc: { followersCount: -1 } }),
      ]);
    }

    return NextResponse.json({ following: false });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to unfollow user" }, { status: 500 });
  }
}
