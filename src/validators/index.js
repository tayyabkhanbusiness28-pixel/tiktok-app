import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2).max(60),
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_.]+$/),
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const videoCreateSchema = z.object({
  title: z.string().max(150).optional().default(""),
  caption: z.string().min(1).max(2200),
  videoUrl: z.string().url(),
  hlsUrl: z.string().url().optional().or(z.literal("")),
  thumbnailUrl: z.string().url().optional().or(z.literal("")),
  duration: z.number().min(0).max(3600).optional().default(0),
  aspectRatio: z.string().optional().default("9:16"),
  hashtags: z.array(z.string()).optional().default([]),
  mentions: z.array(z.string()).optional().default([]),
  location: z.string().max(100).optional().default(""),
  soundTitle: z.string().max(120).optional().default("Original Sound"),
  soundArtist: z.string().max(120).optional().default(""),
  soundUrl: z.string().optional().default(""),
  soundArtwork: z.string().optional().default(""),
  privacy: z.enum(["public", "friends", "private"]).optional().default("public"),
  allowComments: z.boolean().optional().default(true),
  status: z.enum(["draft", "published", "scheduled"]).optional().default("published"),
  scheduledAt: z.string().optional().nullable(),
});

export const postCreateSchema = z.object({
  caption: z.string().min(1).max(2200),
  mediaType: z.enum(["image", "carousel", "video", "text"]).optional().default("image"),
  mediaUrls: z.array(z.string().url()).optional().default([]),
  hashtags: z.array(z.string()).optional().default([]),
  location: z.string().max(100).optional().default(""),
  privacy: z.enum(["public", "friends", "private"]).optional().default("public"),
});

export const commentCreateSchema = z.object({
  targetType: z.enum(["video", "post"]).optional().default("video"),
  targetId: z.string().min(1),
  text: z.string().min(1).max(1000),
  parentId: z.string().optional().nullable(),
});

export const storyCreateSchema = z.object({
  mediaType: z.enum(["image", "video"]).default("image"),
  mediaUrl: z.string().url(),
  caption: z.string().max(240).optional().default(""),
  privacy: z.enum(["public", "friends", "close_friends"]).optional().default("public"),
});

export const messageCreateSchema = z.object({
  conversationId: z.string().min(1),
  type: z.enum(["text", "image", "video", "document", "voice"]).optional().default("text"),
  text: z.string().max(4000).optional().default(""),
  mediaUrl: z.string().url().optional().or(z.literal("")),
  replyToId: z.string().optional().nullable(),
});

export const profileUpdateSchema = z.object({
  displayName: z.string().min(1).max(60).optional(),
  bio: z.string().max(200).optional(),
  website: z.string().max(200).optional(),
  avatar: z.string().optional(),
  coverImage: z.string().optional(),
  isPrivate: z.boolean().optional(),
});

export const liveStartSchema = z.object({
  title: z.string().min(2).max(120),
  category: z.string().max(50).optional().default("Chatting"),
  thumbnailUrl: z.string().optional().default(""),
});

export const reportCreateSchema = z.object({
  targetType: z.enum(["video", "post", "comment", "user", "live", "sound"]),
  targetId: z.string().min(1),
  reason: z.string().min(2).max(120),
  details: z.string().max(1000).optional().default(""),
});
