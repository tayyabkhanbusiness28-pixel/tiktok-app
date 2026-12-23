// Run with: node scripts/seed.js
// Requires MONGODB_URI in environment (or .env.local loaded via node --env-file=.env.local scripts/seed.js)
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { SEED_USERS, SEED_SOUNDS, SEED_GIFTS, SEED_HASHTAGS } from "../src/lib/seed-data.js";

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error("Missing MONGODB_URI. Run: node --env-file=.env.local scripts/seed.js");
  process.exit(1);
}

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log("Connected to MongoDB");

  const {
    User,
    Video,
    Sound,
    Gift,
    Hashtag,
    Story,
    Follow,
    LiveStream,
  } = await import("../src/models/index.js");

  const passwordHash = await bcrypt.hash("VibeSphere123!", 10);

  const users = [];
  for (const data of SEED_USERS) {
    const existing = await User.findOne({ username: data.username });
    if (existing) {
      users.push(existing);
    } else {
      const created = await User.create({ ...data, passwordHash });
      users.push(created);
    }
  }

  const sounds = [];
  for (const s of SEED_SOUNDS) {
    const doc = await Sound.findOneAndUpdate({ title: s.title }, s, { upsert: true, new: true });
    sounds.push(doc);
  }

  for (const g of SEED_GIFTS) {
    await Gift.findOneAndUpdate({ name: g.name }, g, { upsert: true });
  }

  for (const h of SEED_HASHTAGS) {
    await Hashtag.findOneAndUpdate({ name: h.name }, h, { upsert: true });
  }

  const videoCount = await Video.countDocuments();
  if (videoCount === 0 && users.length >= 4) {
    const sampleVideos = [
      {
        author: users[0]._id,
        title: "Neon Rain Over Downtown",
        caption: "Caught the city glowing after midnight rain. Shot handheld in 4K 60fps #cinematography #neon #vibesphere",
        videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        thumbnailUrl: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=720&q=80",
        duration: 15,
        hashtags: ["cinematography", "neon", "vibesphere"],
        sound: sounds[0]?._id || null,
        soundTitle: sounds[0]?.title || "Midnight Neon Drive",
        soundArtist: sounds[0]?.artist || "SynthPulse",
        soundArtwork: sounds[0]?.artworkUrl || "",
        viewsCount: 48200,
        likesCount: 9420,
        commentsCount: 312,
        sharesCount: 1180,
        bookmarksCount: 2450,
        completionRate: 0.82,
      },
      {
        author: users[1]._id,
        title: "Shibuya Beat Drop",
        caption: "Testing this new transition combo on the crosswalk beat drop #streetdance #tokyo #music",
        videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
        thumbnailUrl: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=720&q=80",
        duration: 15,
        hashtags: ["streetdance", "tokyo", "music"],
        sound: sounds[1]?._id || null,
        soundTitle: sounds[1]?.title || "Tokyo Rain Echo",
        soundArtist: sounds[1]?.artist || "Kai Motion",
        soundArtwork: sounds[1]?.artworkUrl || "",
        viewsCount: 125400,
        likesCount: 28700,
        commentsCount: 840,
        sharesCount: 4320,
        bookmarksCount: 6810,
        completionRate: 0.78,
      },
      {
        author: users[2]._id,
        title: "Crispy Garlic Ramen Hack",
        caption: "Late-night 3-minute ramen upgrade that hits way harder than takeout #foodtok #cooking #viral",
        videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
        thumbnailUrl: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=720&q=80",
        duration: 60,
        hashtags: ["foodtok", "cooking", "viral"],
        sound: sounds[2]?._id || null,
        soundTitle: sounds[2]?.title || "Golden Hour Lo-Fi",
        soundArtist: sounds[2]?.artist || "CloudBeats",
        soundArtwork: sounds[2]?.artworkUrl || "",
        viewsCount: 312000,
        likesCount: 64100,
        commentsCount: 1920,
        sharesCount: 11400,
        bookmarksCount: 22900,
        completionRate: 0.86,
      },
      {
        author: users[3]._id,
        title: "Minimal Creator Desk 2026",
        caption: "Upgraded my editing bay with ambient bias lighting and clean cable routing #desksetup #tech #design",
        videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4",
        thumbnailUrl: "https://images.unsplash.com/photo-1593640408182-31c70c8268f5?w=720&q=80",
        duration: 15,
        hashtags: ["desksetup", "tech", "design"],
        sound: sounds[0]?._id || null,
        soundTitle: sounds[0]?.title || "Midnight Neon Drive",
        soundArtist: sounds[0]?.artist || "SynthPulse",
        soundArtwork: sounds[0]?.artworkUrl || "",
        viewsCount: 67800,
        likesCount: 11200,
        commentsCount: 405,
        sharesCount: 1850,
        bookmarksCount: 5400,
        completionRate: 0.74,
      },
    ];
    await Video.insertMany(sampleVideos);
  }

  const storyCount = await Story.countDocuments();
  if (storyCount === 0 && users.length >= 3) {
    await Story.insertMany([
      {
        author: users[0]._id,
        mediaType: "image",
        mediaUrl: "https://images.unsplash.com/photo-1514565131-fce0801e5785?w=720&q=80",
        caption: "Late-night edit session in progress",
        privacy: "public",
      },
      {
        author: users[1]._id,
        mediaType: "image",
        mediaUrl: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=720&q=80",
        caption: "New choreography dropping tonight!",
        privacy: "public",
      },
      {
        author: users[2]._id,
        mediaType: "image",
        mediaUrl: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=720&q=80",
        caption: "Recipe test #4 turned out unreal",
        privacy: "public",
      },
    ]);
  }

  const liveCount = await LiveStream.countDocuments({ status: "live" });
  if (liveCount === 0 && users.length >= 2) {
    await LiveStream.create({
      host: users[1]._id,
      title: "Midnight Beat Making & Q&A",
      category: "Music",
      thumbnailUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=720&q=80",
      roomName: "live-kai-motion-main",
      status: "live",
      viewerCount: 1284,
      peakViewers: 1590,
      likesCount: 9420,
    });
  }

  // Mutual follow for friends feed example
  if (users.length >= 2) {
    await Follow.findOneAndUpdate(
      { follower: users[0]._id, following: users[1]._id },
      { follower: users[0]._id, following: users[1]._id },
      { upsert: true }
    );
    await Follow.findOneAndUpdate(
      { follower: users[1]._id, following: users[0]._id },
      { follower: users[1]._id, following: users[0]._id },
      { upsert: true }
    );
  }

  console.log("VibeSphere seed complete. Demo login password: VibeSphere123!");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
