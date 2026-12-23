"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Music2, Disc3, Play, Pause, Plus, Loader2, X, Video } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import { cn, formatCompactNumber, formatDuration } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "sonner";

const LANGUAGE_TABS = [
  { id: "all", label: "All Sounds" },
  { id: "pashto", label: "Pashto / پښتو" },
  { id: "urdu", label: "Urdu / اردو" },
  { id: "instrumental", label: "Instrumental" },
  { id: "english", label: "Global" },
];

export default function SoundsPage() {
  const user = useAppStore((s) => s.user);
  const audioRef = useRef(null);
  const fileInputRef = useRef(null);

  const [language, setLanguage] = useState("all");
  const [sounds, setSounds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [playingId, setPlayingId] = useState(null);

  // Add Sound from Video / Audio modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [soundTitle, setSoundTitle] = useState("");
  const [soundArtist, setSoundArtist] = useState("");
  const [soundLang, setSoundLang] = useState("pashto");
  const [extracting, setExtracting] = useState(false);

  async function loadSounds(lang = language) {
    setLoading(true);
    try {
      const url = lang === "all" ? "/api/sounds" : `/api/sounds?language=${encodeURIComponent(lang)}`;
      const r = await fetch(url);
      const data = await r.json();
      setSounds(data.sounds || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSounds(language);
  }, [language]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  function togglePreview(sound) {
    if (!sound.audioUrl) {
      toast.info("This catalog track has no audio yet. Use 'Add Sound from Video' to add real playable sound!");
      return;
    }

    if (playingId === sound._id) {
      audioRef.current?.pause();
      setPlayingId(null);
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
    }

    const audio = new Audio(sound.audioUrl);
    audio.onended = () => setPlayingId(null);
    audio.onerror = () => {
      setPlayingId(null);
      toast.error("Could not play this sound file");
    };
    audioRef.current = audio;
    audio
      .play()
      .then(() => setPlayingId(sound._id))
      .catch(() => toast.error("Tap again to play audio"));
  }

  async function handleExtractSound(e) {
    e.preventDefault();
    if (!user) {
      toast.info("Please log in to add sounds");
      return;
    }
    if (!uploadFile) {
      toast.info("Select a video or audio file first");
      return;
    }

    setExtracting(true);
    try {
      const fd = new FormData();
      fd.append("file", uploadFile);
      fd.append("title", soundTitle.trim());
      fd.append("artist", soundArtist.trim());
      fd.append("lang", soundLang);

      const res = await fetch("/api/sounds/extract", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to extract sound");

      toast.success(
        data.sourceType === "video"
          ? `Sound taken from video: ${data.sound.title}`
          : `Sound added: ${data.sound.title}`
      );
      setShowAddModal(false);
      setUploadFile(null);
      setSoundTitle("");
      setSoundArtist("");
      setLanguage("all");
      loadSounds("all");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setExtracting(false);
    }
  }

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Music2 className="h-6 w-6 text-[#8B5CF6]" /> Sound & Music Library
            </h1>
            <p className="text-sm text-zinc-400">
              Preview playable sounds, filter Pashto & Urdu tracks, or upload any video to take its sound.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FE2C55] to-[#8B5CF6] hover:opacity-95 text-white text-xs font-bold inline-flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add Sound from Video
          </button>
        </div>

        {/* Language Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {LANGUAGE_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setLanguage(tab.id)}
              className={cn(
                "px-4 py-2 rounded-full text-xs font-bold shrink-0 transition-colors cursor-pointer",
                language === tab.id
                  ? "bg-[#FE2C55] text-white"
                  : "bg-[#191919] text-zinc-300 hover:text-white border border-white/10"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 rounded-2xl skeleton-shimmer" />
            ))}
          </div>
        ) : sounds.length === 0 ? (
          <div className="rounded-2xl bg-[#111111] border border-white/10 p-10 text-center text-sm text-zinc-400">
            No sounds found for this language yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sounds.map((s) => {
              const isPlaying = playingId === s._id;
              return (
                <div
                  key={s._id}
                  className={cn(
                    "rounded-2xl bg-[#111111] border p-4 flex items-center gap-3.5 transition-colors",
                    isPlaying ? "border-[#25F4EE]" : "border-white/10 hover:border-[#8B5CF6]/50"
                  )}
                >
                  {/* Playable artwork button */}
                  <button
                    type="button"
                    onClick={() => togglePreview(s)}
                    title={s.audioUrl ? (isPlaying ? "Pause preview" : "Play sound") : "No audio file attached"}
                    className="relative h-16 w-16 rounded-xl overflow-hidden bg-[#191919] shrink-0 flex items-center justify-center group cursor-pointer"
                  >
                    {s.artworkUrl ? (
                      <img src={s.artworkUrl} alt={s.title} className="h-full w-full object-cover" />
                    ) : (
                      <Disc3 className={cn("h-7 w-7 text-[#25F4EE]", isPlaying && "animate-spin-slow")} />
                    )}
                    <div
                      className={cn(
                        "absolute inset-0 bg-black/45 flex items-center justify-center transition-opacity",
                        isPlaying ? "opacity-100" : "opacity-80 group-hover:opacity-100"
                      )}
                    >
                      {isPlaying ? (
                        <Pause className="h-6 w-6 text-[#25F4EE] fill-[#25F4EE]" />
                      ) : (
                        <Play className={cn("h-6 w-6 ml-0.5", s.audioUrl ? "text-white fill-white" : "text-zinc-500")} />
                      )}
                    </div>
                  </button>

                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/sounds/detail?title=${encodeURIComponent(s.title)}&artist=${encodeURIComponent(s.artist || "")}`}
                      className="flex items-center gap-2 hover:underline"
                    >
                      <h3 className="font-bold text-white text-sm truncate">{s.title}</h3>
                      {s.lang && (
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0",
                            s.lang === "pashto" && "bg-[#25F4EE]/15 text-[#25F4EE]",
                            s.lang === "urdu" && "bg-[#FE2C55]/15 text-[#FE2C55]",
                            s.lang !== "pashto" && s.lang !== "urdu" && "bg-white/10 text-zinc-300"
                          )}
                        >
                          {s.lang}
                        </span>
                      )}
                    </Link>
                    <p className="text-xs text-zinc-400 truncate">{s.artist}</p>
                    <p className="text-[11px] text-zinc-500 mt-1 flex items-center gap-1.5">
                      <span>{formatDuration(s.duration)} • {formatCompactNumber(s.usesCount)} videos</span>
                      {s.audioUrl ? (
                        <span className="text-emerald-400 font-semibold">• Playable</span>
                      ) : (
                        <span className="text-zinc-500">• Catalog</span>
                      )}
                    </p>
                  </div>

                  <Link
                    href={`/create?sound=${encodeURIComponent(s.title)}&artist=${encodeURIComponent(s.artist || "")}&audioUrl=${encodeURIComponent(s.audioUrl || "")}&artworkUrl=${encodeURIComponent(s.artworkUrl || "")}`}
                    className="px-3.5 py-2 rounded-xl bg-[#FE2C55] hover:bg-[#e5234b] text-white text-xs font-semibold shrink-0"
                  >
                    Use sound
                  </Link>
                </div>
              );
            })}
          </div>
        )}

        {/* Add Sound from Video / Audio Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setShowAddModal(false)} />
            <form
              onSubmit={handleExtractSound}
              className="relative z-10 w-full max-w-md rounded-2xl bg-[#191919] border border-white/10 p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Video className="h-5 w-5 text-[#25F4EE]" /> Take Sound from Video / Audio
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="text-xs text-zinc-400">
                Upload any video (MP4, WebM, MOV) or audio file (MP3, WAV, M4A). VibeSphere extracts its audio track and adds it to your Sounds library so anyone can play and use it!
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime,audio/mpeg,audio/mp3,audio/wav,audio/mp4,audio/x-m4a,audio/ogg"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) {
                    setUploadFile(f);
                    if (!soundTitle) {
                      setSoundTitle(f.name.replace(/\.[^.]+$/, "").slice(0, 60));
                    }
                  }
                }}
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-5 rounded-xl border-2 border-dashed border-[#25F4EE]/40 bg-[#111111] hover:border-[#25F4EE] text-center px-4 cursor-pointer transition-colors"
              >
                <p className="text-sm font-semibold text-white">
                  {uploadFile ? uploadFile.name : "Tap to choose Video or Audio file"}
                </p>
                <p className="text-[11px] text-zinc-400 mt-1">
                  {uploadFile
                    ? `${(uploadFile.size / (1024 * 1024)).toFixed(1)} MB ready`
                    : "MP4, WebM, MOV, MP3, WAV, M4A up to 100 MB"}
                </p>
              </button>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-300">Sound Title</label>
                <input
                  required
                  value={soundTitle}
                  onChange={(e) => setSoundTitle(e.target.value)}
                  placeholder="e.g. Rabab Viral Remix"
                  className="w-full bg-[#111111] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-300">Artist (optional)</label>
                  <input
                    value={soundArtist}
                    onChange={(e) => setSoundArtist(e.target.value)}
                    placeholder={user?.displayName || "Artist"}
                    className="w-full bg-[#111111] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-300">Language</label>
                  <select
                    value={soundLang}
                    onChange={(e) => setSoundLang(e.target.value)}
                    className="w-full bg-[#111111] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
                  >
                    <option value="pashto">Pashto / پښتو</option>
                    <option value="urdu">Urdu / اردو</option>
                    <option value="instrumental">Instrumental</option>
                    <option value="english">Global</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={extracting || !uploadFile}
                className="w-full py-2.5 rounded-xl bg-[#FE2C55] hover:bg-[#e5234b] disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {extracting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Saving sound...
                  </>
                ) : (
                  "Extract & Add Sound"
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
