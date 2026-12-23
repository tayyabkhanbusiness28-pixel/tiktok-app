"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import SafeCamera from "@/components/video/SafeCamera";
import {
  X,
  Music2,
  RefreshCw,
  Zap,
  ZapOff,
  Timer,
  Sparkles,
  Palette,
  ChevronDown,
  Image as ImageIcon,
  Wand2,
  Loader2,
  ArrowLeft,
  Lock,
  MessageSquare,
  Check,
  Video,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "sonner";

const DURATIONS = [
  { id: "10m", label: "10m", seconds: 600 },
  { id: "60s", label: "60s", seconds: 60 },
  { id: "15s", label: "15s", seconds: 15 },
  { id: "text", label: "Text", seconds: 0 },
];

const FILTERS = [
  { id: "normal", label: "Normal", css: "none" },
  { id: "vivid", label: "Vivid", css: "saturate(1.45) contrast(1.1)" },
  { id: "warm", label: "Warm", css: "sepia(0.28) saturate(1.25) brightness(1.05)" },
  { id: "cool", label: "Cool", css: "hue-rotate(15deg) saturate(1.15) brightness(1.02)" },
  { id: "noir", label: "B&W", css: "grayscale(1) contrast(1.2)" },
  { id: "neon", label: "Cyber", css: "hue-rotate(-20deg) saturate(1.6) contrast(1.15)" },
];

const SPEEDS = ["0.5x", "1x", "2x", "3x"];
const TIMER_OPTIONS = [0, 3, 10];

const TEMPLATES = [
  { id: "neon-pulse", title: "Neon Pulse", desc: "Fast beat-sync cuts", gradient: "from-[#FE2C55] via-[#8B5CF6] to-[#25F4EE]" },
  { id: "golden-hour", title: "Golden Hour", desc: "Warm cinematic reel", gradient: "from-amber-500 via-orange-500 to-rose-500" },
  { id: "story-grid", title: "Triple Split", desc: "3-frame collage", gradient: "from-indigo-500 via-purple-500 to-pink-500" },
  { id: "retro-vhs", title: "Retro VHS", desc: "90s nostalgic glow", gradient: "from-cyan-400 via-blue-500 to-purple-600" },
];

export default function CreatePage() {
  const router = useRouter();
  const user = useAppStore((s) => s.user);

  const webcamRef = useRef(null);
  const recorderRef = useRef(null);
  const fileInputRef = useRef(null);
  const soundFileInputRef = useRef(null);
  const previewAudioRef = useRef(null);

  const [step, setStep] = useState("camera"); // "camera" | "publish"
  const [bottomMode, setBottomMode] = useState("camera"); // "camera" | "templates"
  const [durationId, setDurationId] = useState("15s");
  const [facingMode, setFacingMode] = useState("user");
  const [flashOn, setFlashOn] = useState(false);
  const [timerIdx, setTimerIdx] = useState(0);
  const [countdown, setCountdown] = useState(0);
  const [beautyOn, setBeautyOn] = useState(false);
  const [filterIdx, setFilterIdx] = useState(0);
  const [speedIdx, setSpeedIdx] = useState(1);
  const [showEffectsBar, setShowEffectsBar] = useState(false);
  const [showSoundModal, setShowSoundModal] = useState(false);
  const [sounds, setSounds] = useState([]);
  const [soundFilter, setSoundFilter] = useState("all");
  const [uploadingSound, setUploadingSound] = useState(false);
  const [previewPlayingId, setPreviewPlayingId] = useState(null);
  const [selectedSound, setSelectedSound] = useState({
    title: "Original Sound",
    artist: "",
    audioUrl: "",
    artworkUrl: "",
  });

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [cameraKey, setCameraKey] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [textModeContent, setTextModeContent] = useState("");

  // Selected / recorded media state for Publish step
  const [mediaFile, setMediaFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [title, setTitle] = useState("");
  const [privacy, setPrivacy] = useState("public");
  const [allowComments, setAllowComments] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const activeFilter = FILTERS[filterIdx];
  const activeSpeed = SPEEDS[speedIdx];
  const activeTimer = TIMER_OPTIONS[timerIdx];
  const activeDuration = DURATIONS.find((d) => d.id === durationId) || DURATIONS[2];

  // Cleanup active RecordRTC recorder on unmount
  useEffect(() => {
    return () => {
      if (recorderRef.current) {
        try {
          recorderRef.current.destroy();
        } catch {}
        recorderRef.current = null;
      }
    };
  }, []);

  // Load sounds for Add sound picker & preselect ?sound=... if provided
  useEffect(() => {
    fetch("/api/sounds")
      .then((r) => (r.ok ? r.json() : { sounds: [] }))
      .then((d) => setSounds(d.sounds || []))
      .catch(() => {});

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const qSound = params.get("sound");
      if (qSound) {
        setSelectedSound({
          title: qSound,
          artist: params.get("artist") || "",
          audioUrl: params.get("audioUrl") || "",
          artworkUrl: params.get("artworkUrl") || "",
        });
      }
    }
  }, []);

  // Recording timer
  useEffect(() => {
    if (!isRecording) {
      setRecordSeconds(0);
      return;
    }
    const id = setInterval(() => {
      setRecordSeconds((s) => {
        if (activeDuration.seconds > 0 && s + 1 >= activeDuration.seconds) {
          stopRecording();
        }
        return s + 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isRecording, activeDuration.seconds]);

  async function beginRecordingNow() {
    const stream = webcamRef.current?.stream;
    if (!stream) {
      toast.info("Camera not ready — allow camera access or tap Upload");
      return;
    }
    try {
      const RecordRTC = (await import("recordrtc")).default;
      const recorder = new RecordRTC(stream, {
        type: "video",
        mimeType: "video/webm",
        bitsPerSecond: 2_500_000,
      });
      recorder.startRecording();
      recorderRef.current = recorder;
      setIsRecording(true);
    } catch {
      toast.error("Could not start camera recording. Try Upload instead.");
    }
  }

  function handleRecordClick() {
    if (durationId === "text") {
      if (!textModeContent.trim()) {
        toast.info("Write something for your text post first");
        return;
      }
      setCaption(textModeContent.trim());
      setStep("publish");
      return;
    }

    if (isRecording) {
      stopRecording();
      return;
    }

    if (activeTimer > 0) {
      setCountdown(activeTimer);
      let left = activeTimer;
      const tick = setInterval(() => {
        left -= 1;
        setCountdown(left);
        if (left <= 0) {
          clearInterval(tick);
          beginRecordingNow();
        }
      }, 1000);
    } else {
      beginRecordingNow();
    }
  }

  function stopRecording() {
    const recorder = recorderRef.current;
    if (!recorder) {
      setIsRecording(false);
      return;
    }
    setIsRecording(false);
    recorder.stopRecording(() => {
      try {
        const blob = recorder.getBlob();
        const file = new File([blob], `vibesphere-${Date.now()}.webm`, {
          type: blob.type || "video/webm",
        });
        const url = URL.createObjectURL(blob);
        setMediaFile(file);
        setPreviewUrl(url);
        setVideoUrl("");
        setStep("publish");
      } catch {
        toast.error("Could not save recorded video");
      } finally {
        try {
          recorder.destroy();
        } catch {}
        recorderRef.current = null;
      }
    });
  }

  function handleFileSelected(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const url = URL.createObjectURL(file);
    setMediaFile(file);
    setPreviewUrl(url);
    setVideoUrl("");
    setStep("publish");
  }

  async function handleSoundFileSelected(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!user) {
      toast.info("Log in to extract or upload sound");
      return;
    }
    setUploadingSound(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("lang", soundFilter === "all" ? "instrumental" : soundFilter);
      const res = await fetch("/api/sounds/extract", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to extract sound");
      setSounds((prev) => [data.sound, ...prev]);
      setSelectedSound({
        title: data.sound.title,
        artist: data.sound.artist,
        audioUrl: data.sound.audioUrl,
        artworkUrl: data.sound.artworkUrl || "",
      });
      toast.success(
        data.sourceType === "video"
          ? `Sound taken from video: ${data.sound.title}`
          : `Sound attached: ${data.sound.title}`
      );
      setShowSoundModal(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingSound(false);
    }
  }

  function toggleModalSoundPreview(e, s) {
    e.stopPropagation();
    if (!s.audioUrl) {
      toast.info("No audio file yet. Upload a video or MP3 to add playable sound!");
      return;
    }
    if (previewPlayingId === s._id) {
      previewAudioRef.current?.pause();
      setPreviewPlayingId(null);
      return;
    }
    if (previewAudioRef.current) previewAudioRef.current.pause();
    const audio = new Audio(s.audioUrl);
    audio.onended = () => setPreviewPlayingId(null);
    previewAudioRef.current = audio;
    audio.play().then(() => setPreviewPlayingId(s._id)).catch(() => {});
  }

  async function handlePublish(e) {
    e.preventDefault();
    if (!user) {
      toast.info("Please log in to publish");
      router.push("/login");
      return;
    }

    setPublishing(true);
    try {
      let finalUrl = videoUrl.trim();

      if (mediaFile && !finalUrl) {
        setUploading(true);
        const fd = new FormData();
        fd.append("file", mediaFile);
        const upRes = await fetch("/api/uploads/video", { method: "POST", body: fd });
        const upData = await upRes.json();
        setUploading(false);
        if (!upRes.ok) throw new Error(upData.error || "Video upload failed");
        finalUrl = /^https?:\/\//i.test(upData.url)
          ? upData.url
          : `${window.location.origin}${upData.url}`;
      }

      if (!finalUrl) {
        throw new Error("Upload a video or paste a hosted video URL");
      }

      const isImg = mediaFile?.type?.startsWith("image/") || /\.(jpe?g|png|webp|gif|avif)(\?.*)?$/i.test(finalUrl);

      const res = await fetch("/api/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          caption: caption || title || "Created on VibeSphere",
          videoUrl: finalUrl,
          thumbnailUrl: isImg ? finalUrl : "",
          soundTitle: selectedSound.title,
          soundArtist: selectedSound.artist || user.displayName || user.username,
          soundUrl: selectedSound.audioUrl || "",
          soundArtwork: selectedSound.artworkUrl || "",
          privacy,
          allowComments,
          status: "published",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to publish video");
      toast.success("Video published to VibeSphere!");
      router.push("/for-you");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
      setPublishing(false);
    }
  }

  const combinedFilter =
    beautyOn && activeFilter.css !== "none"
      ? `${activeFilter.css} brightness(1.06) contrast(0.96)`
      : beautyOn
      ? "brightness(1.06) contrast(0.96)"
      : activeFilter.css;

  const progressPct =
    activeDuration.seconds > 0 ? Math.min(100, (recordSeconds / activeDuration.seconds) * 100) : 0;

  return (
    <div className="min-h-screen w-full bg-black flex items-center justify-center sm:p-4 select-none">
      {/* Hidden device file picker for Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*,image/*"
        className="hidden"
        onChange={handleFileSelected}
      />
      {/* Hidden device file picker for custom Video / MP3 Audio sound extraction */}
      <input
        ref={soundFileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,audio/mpeg,audio/mp3,audio/wav,audio/mp4,audio/x-m4a,audio/ogg,audio/webm"
        className="hidden"
        onChange={handleSoundFileSelected}
      />

      {/* Full-screen 9:16 TikTok Camera Stage */}
      <div className="relative w-full h-screen sm:h-[92vh] sm:max-w-[430px] sm:rounded-[28px] overflow-hidden bg-[#141414] shadow-2xl border border-white/10 flex flex-col">
        {step === "camera" ? (
          <>
            {/* Background Canvas: Live Camera / Text Mode / Templates */}
            {bottomMode === "templates" ? (
              <div className="absolute inset-0 bg-[#0d0d0f] pt-20 pb-36 px-4 overflow-y-auto no-scrollbar">
                <h2 className="text-lg font-bold text-white mb-1">Templates</h2>
                <p className="text-xs text-zinc-400 mb-4">Pick a style and upload your clips.</p>
                <div className="grid grid-cols-2 gap-3">
                  {TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-2xl overflow-hidden border border-white/10 text-left group cursor-pointer"
                    >
                      <div className={`h-40 bg-gradient-to-br ${tpl.gradient} flex items-center justify-center`}>
                        <Sparkles className="h-8 w-8 text-white/90 group-hover:scale-110 transition-transform" />
                      </div>
                      <div className="p-2.5 bg-[#191919]">
                        <p className="text-xs font-bold text-white">{tpl.title}</p>
                        <p className="text-[11px] text-zinc-400">{tpl.desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : durationId === "text" ? (
              <div className="absolute inset-0 bg-gradient-to-br from-[#FE2C55] via-[#8B5CF6] to-[#25F4EE] flex items-center justify-center p-8">
                <textarea
                  value={textModeContent}
                  onChange={(e) => setTextModeContent(e.target.value)}
                  placeholder="Type your vibe..."
                  rows={5}
                  className="w-full bg-transparent text-center text-2xl font-extrabold text-white placeholder:text-white/60 focus:outline-none resize-none drop-shadow-lg"
                />
              </div>
            ) : (
              <div className="absolute inset-0 bg-zinc-900">
                <SafeCamera
                  webcamRef={webcamRef}
                  facingMode={facingMode}
                  audio
                  style={{ filter: combinedFilter }}
                  onReady={() => {
                    setCameraReady(true);
                    setCameraError(null);
                  }}
                  onError={(err, msg) => {
                    setCameraReady(false);
                    setCameraError(msg);
                  }}
                  fallbackAction={
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2 rounded-full bg-[#FE2C55] hover:bg-[#e5234b] text-xs font-bold text-white cursor-pointer"
                    >
                      Upload video
                    </button>
                  }
                />
              </div>
            )}

            {/* Subtle top/bottom gradient scrims for crisp white icons */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/55 to-transparent z-10" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/80 via-black/35 to-transparent z-10" />

            {/* Countdown overlay */}
            {countdown > 0 && (
              <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/30">
                <span className="text-8xl font-black text-white drop-shadow-2xl animate-pulse">
                  {countdown}
                </span>
              </div>
            )}

            {/* Top Bar: X close + ♪ Add sound pill */}
            <div className="relative z-20 flex items-center justify-between px-4 pt-5">
              <button
                onClick={() => router.back()}
                className="h-9 w-9 rounded-full flex items-center justify-center text-white hover:bg-black/30 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="h-6 w-6 drop-shadow" />
              </button>

              <button
                onClick={() => setShowSoundModal(true)}
                className="px-4 py-2 rounded-full bg-black/50 backdrop-blur-md border border-white/15 text-xs font-bold text-white flex items-center gap-1.5 hover:bg-black/70 transition-colors cursor-pointer"
              >
                <Music2 className="h-3.5 w-3.5" />
                <span className="max-w-[140px] truncate">
                  {selectedSound.title === "Original Sound" ? "Add sound" : selectedSound.title}
                </span>
              </button>

              <div className="w-9" />
            </div>

            {/* Right Vertical Tool Rail (Flip, Flash, Timer, Beauty, Filters, Speed, More) */}
            <div className="absolute right-3 top-14 z-20 flex flex-col items-center gap-4 text-white">
              <button
                onClick={() => setFacingMode((m) => (m === "user" ? "environment" : "user"))}
                title="Flip camera"
                className="flex flex-col items-center gap-0.5 hover:scale-110 transition-transform cursor-pointer"
              >
                <RefreshCw className="h-6 w-6 drop-shadow" />
              </button>

              <button
                onClick={() => setFlashOn((f) => !f)}
                title="Flash"
                className="flex flex-col items-center gap-0.5 hover:scale-110 transition-transform cursor-pointer"
              >
                {flashOn ? (
                  <Zap className="h-6 w-6 text-amber-300 drop-shadow" />
                ) : (
                  <ZapOff className="h-6 w-6 drop-shadow" />
                )}
              </button>

              <button
                onClick={() => {
                  const next = (timerIdx + 1) % TIMER_OPTIONS.length;
                  setTimerIdx(next);
                  toast.info(TIMER_OPTIONS[next] === 0 ? "Timer off" : `Timer: ${TIMER_OPTIONS[next]}s`);
                }}
                title="Timer"
                className="relative flex flex-col items-center hover:scale-110 transition-transform cursor-pointer"
              >
                <Timer className={cn("h-6 w-6 drop-shadow", activeTimer > 0 && "text-[#25F4EE]")} />
                {activeTimer > 0 && (
                  <span className="text-[9px] font-bold text-[#25F4EE]">{activeTimer}s</span>
                )}
              </button>

              <button
                onClick={() => setBeautyOn((b) => !b)}
                title="Enhance"
                className="flex flex-col items-center hover:scale-110 transition-transform cursor-pointer"
              >
                <Sparkles className={cn("h-6 w-6 drop-shadow", beautyOn && "text-[#FE2C55]")} />
              </button>

              <button
                onClick={() => {
                  const next = (filterIdx + 1) % FILTERS.length;
                  setFilterIdx(next);
                  toast.info(`Filter: ${FILTERS[next].label}`);
                }}
                title="Filters"
                className="flex flex-col items-center hover:scale-110 transition-transform cursor-pointer"
              >
                <Palette className={cn("h-6 w-6 drop-shadow", filterIdx > 0 && "text-[#25F4EE]")} />
                {filterIdx > 0 && (
                  <span className="text-[9px] font-bold text-white drop-shadow">{activeFilter.label}</span>
                )}
              </button>

              <button
                onClick={() => {
                  const next = (speedIdx + 1) % SPEEDS.length;
                  setSpeedIdx(next);
                  toast.info(`Speed: ${SPEEDS[next]}`);
                }}
                title="Speed"
                className="flex flex-col items-center hover:scale-110 transition-transform cursor-pointer"
              >
                <span className="h-6 w-6 rounded-full border-2 border-white/80 flex items-center justify-center text-[10px] font-extrabold drop-shadow">
                  {activeSpeed}
                </span>
              </button>

              <button
                onClick={() => setShowEffectsBar((s) => !s)}
                title="More"
                className="h-7 w-7 rounded-full bg-black/35 backdrop-blur-sm flex items-center justify-center hover:bg-black/60 cursor-pointer"
              >
                <ChevronDown
                  className={cn("h-4 w-4 transition-transform", showEffectsBar && "rotate-180")}
                />
              </button>
            </div>

            {/* Expandable Effects / Filter Strip */}
            {showEffectsBar && (
              <div className="absolute bottom-48 left-4 right-4 z-30 flex items-center gap-2 overflow-x-auto no-scrollbar bg-black/60 backdrop-blur-md p-2 rounded-2xl border border-white/10">
                {FILTERS.map((f, i) => (
                  <button
                    key={f.id}
                    onClick={() => setFilterIdx(i)}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 cursor-pointer transition-colors",
                      filterIdx === i ? "bg-[#FE2C55] text-white" : "bg-white/10 text-zinc-200 hover:bg-white/20"
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}

            {/* Recording Duration Indicator */}
            {isRecording && (
              <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 px-3 py-1 rounded-full bg-[#FE2C55] text-xs font-bold text-white flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                {recordSeconds}s / {activeDuration.seconds}s
              </div>
            )}

            {/* Bottom Controls */}
            <div className="mt-auto relative z-20 pb-5 px-4 space-y-5">
              {/* Duration Selector Row: 10m | 60s | 15s | Text */}
              <div className="flex items-center justify-center gap-4">
                {DURATIONS.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setDurationId(d.id)}
                    className={cn(
                      "px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer",
                      durationId === d.id
                        ? "bg-white text-black shadow"
                        : "text-white/85 hover:text-white drop-shadow"
                    )}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              {/* Main Shutter Row: Effects | Big Red Record Button | Upload */}
              <div className="flex items-center justify-around px-2">
                {/* Effects button */}
                <button
                  onClick={() => setShowEffectsBar((s) => !s)}
                  className="flex flex-col items-center gap-1.5 group cursor-pointer"
                >
                  <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-sky-200 via-indigo-300 to-purple-500 border border-white/40 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                    <Wand2 className="h-5 w-5 text-white drop-shadow" />
                  </div>
                  <span className="text-[11px] font-semibold text-white drop-shadow">Effects</span>
                </button>

                {/* Big Red Record Button inside White Ring */}
                <button
                  onClick={handleRecordClick}
                  aria-label={isRecording ? "Stop recording" : "Start recording"}
                  className="relative h-20 w-20 rounded-full flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                >
                  <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 80 80">
                    <circle cx="40" cy="40" r="37" fill="none" stroke="white" strokeWidth="4" />
                    {isRecording && (
                      <circle
                        cx="40"
                        cy="40"
                        r="37"
                        fill="none"
                        stroke="#FE2C55"
                        strokeWidth="4"
                        strokeDasharray={2 * Math.PI * 37}
                        strokeDashoffset={2 * Math.PI * 37 * (1 - progressPct / 100)}
                      />
                    )}
                  </svg>
                  <div
                    className={cn(
                      "bg-[#FE2C55] transition-all duration-150 shadow-lg",
                      isRecording ? "h-8 w-8 rounded-lg" : "h-16 w-16 rounded-full"
                    )}
                  />
                </button>

                {/* Highlighted Upload Button */}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center gap-1.5 group cursor-pointer"
                >
                  <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-sky-300 via-amber-200 to-orange-400 border-2 border-white/60 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                    <ImageIcon className="h-5 w-5 text-white drop-shadow" />
                  </div>
                  <span className="text-[11px] font-semibold text-white drop-shadow">Upload</span>
                </button>
              </div>

              {/* Bottom Mode Tabs: Camera | Templates */}
              <div className="flex items-center justify-center gap-8 pt-1">
                {[
                  { id: "camera", label: "Camera" },
                  { id: "templates", label: "Templates" },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setBottomMode(m.id)}
                    className="flex flex-col items-center gap-1 cursor-pointer"
                  >
                    <span
                      className={cn(
                        "text-xs font-bold transition-colors",
                        bottomMode === m.id ? "text-white" : "text-zinc-400"
                      )}
                    >
                      {m.label}
                    </span>
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full transition-opacity",
                        bottomMode === m.id ? "bg-white opacity-100" : "opacity-0"
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>

          </>
        ) : (
          /* Publish Step */
          <form onSubmit={handlePublish} className="flex flex-col h-full bg-[#111111] p-5 space-y-4 overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep("camera")}
                className="flex items-center gap-1.5 text-sm font-semibold text-zinc-300 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
              <h2 className="text-base font-bold text-white">Post</h2>
              <div className="w-12" />
            </div>

            <div className="flex gap-3">
              <div className="w-24 aspect-[9/16] rounded-xl overflow-hidden bg-black border border-white/10 shrink-0">
                {previewUrl ? (
                  mediaFile?.type?.startsWith("image/") ? (
                    <img src={previewUrl} alt="Preview" className="h-full w-full object-cover" />
                  ) : (
                    <video
                      src={previewUrl}
                      autoPlay
                      muted
                      loop
                      playsInline
                      style={{ filter: combinedFilter }}
                      className="h-full w-full object-cover"
                    />
                  )
                ) : (
                  <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-[#FE2C55] to-[#8B5CF6] text-[10px] font-bold text-white p-2 text-center">
                    {caption || "Text Post"}
                  </div>
                )}
              </div>

              <textarea
                required
                rows={5}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write a catchy caption, add #hashtags and @mentions..."
                className="flex-1 bg-[#191919] border border-white/10 rounded-xl p-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FE2C55] resize-none"
              />
            </div>

            {!mediaFile && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-400">Or paste hosted Video URL</label>
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://.../video.mp4"
                  className="w-full bg-[#191919] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-400">Title (optional)</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Video title"
                className="w-full bg-[#191919] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-400 flex items-center gap-1">
                <Music2 className="h-3.5 w-3.5 text-[#25F4EE]" /> Sound
              </label>
              <button
                type="button"
                onClick={() => setShowSoundModal(true)}
                className="w-full bg-[#191919] border border-white/10 hover:border-[#25F4EE]/50 rounded-xl px-3.5 py-2.5 text-sm text-white flex items-center justify-between cursor-pointer"
              >
                <span className="truncate flex items-center gap-2">
                  <Music2 className="h-4 w-4 text-[#25F4EE] shrink-0" />
                  {selectedSound.title}
                  {selectedSound.audioUrl && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                      AUDIO
                    </span>
                  )}
                </span>
                <span className="text-xs font-semibold text-[#FE2C55] shrink-0">Change</span>
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-400 flex items-center gap-1">
                <Lock className="h-3.5 w-3.5 text-[#8B5CF6]" /> Who can watch this video
              </label>
              <select
                value={privacy}
                onChange={(e) => setPrivacy(e.target.value)}
                className="w-full bg-[#191919] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
              >
                <option value="public">Everyone</option>
                <option value="friends">Friends only</option>
                <option value="private">Only me</option>
              </select>
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl bg-[#191919] border border-white/5 cursor-pointer">
              <span className="text-sm text-zinc-200 flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-zinc-400" /> Allow comments
              </span>
              <input
                type="checkbox"
                checked={allowComments}
                onChange={(e) => setAllowComments(e.target.checked)}
                className="h-4 w-4 accent-[#FE2C55]"
              />
            </label>

            <div className="mt-auto pt-4 flex gap-3">
              <button
                type="button"
                onClick={() => setStep("camera")}
                className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-semibold text-white cursor-pointer"
              >
                Discard
              </button>
              <button
                type="submit"
                disabled={publishing}
                className="flex-1 py-3 rounded-xl bg-[#FE2C55] hover:bg-[#e5234b] disabled:opacity-60 text-sm font-bold text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                {publishing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {uploading ? "Uploading..." : "Publishing..."}
                  </>
                ) : (
                  "Post"
                )}
              </button>
            </div>
          </form>
        )}

        {/* Shared Add Sound Modal (available in both Camera and Publish steps) */}
        {showSoundModal && (
          <div className="absolute inset-0 z-50 flex flex-col justify-end">
            <div className="absolute inset-0 bg-black/60" onClick={() => setShowSoundModal(false)} />
            <div className="relative z-10 rounded-t-3xl bg-[#161616] border-t border-white/10 p-5 max-h-[65%] flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Music2 className="h-4 w-4 text-[#25F4EE]" /> Choose a sound
                </h3>
                <button type="button" onClick={() => setShowSoundModal(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mb-3">
                <button
                  type="button"
                  disabled={uploadingSound}
                  onClick={() => soundFileInputRef.current?.click()}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#25F4EE]/20 to-[#8B5CF6]/20 border border-[#25F4EE]/40 text-xs font-bold text-[#25F4EE] hover:bg-[#25F4EE]/25 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  {uploadingSound ? (
                    <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Extracting sound...</>
                  ) : (
                    <><Video className="h-3.5 w-3.5" /> Take sound from Video or MP3</>
                  )}
                </button>
              </div>
              <div className="flex items-center gap-2 mb-3 overflow-x-auto no-scrollbar">
                {[
                  { id: "all", label: "All" },
                  { id: "pashto", label: "Pashto / پښتو" },
                  { id: "urdu", label: "Urdu / اردو" },
                  { id: "instrumental", label: "Instrumental" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSoundFilter(t.id)}
                    className={cn(
                      "px-3 py-1 rounded-full text-[11px] font-bold shrink-0 cursor-pointer transition-colors",
                      soundFilter === t.id
                        ? "bg-[#FE2C55] text-white"
                        : "bg-white/10 text-zinc-300 hover:bg-white/20"
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="overflow-y-auto space-y-2 custom-scrollbar">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSound({ title: "Original Sound", artist: "", audioUrl: "", artworkUrl: "" });
                    setShowSoundModal(false);
                  }}
                  className="w-full p-3 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-between text-left cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">Original Sound</p>
                    <p className="text-xs text-zinc-400">Use camera audio</p>
                  </div>
                  {selectedSound.title === "Original Sound" && <Check className="h-4 w-4 text-[#25F4EE]" />}
                </button>
                {sounds
                  .filter((s) => soundFilter === "all" || s.lang === soundFilter)
                  .map((s) => (
                    <button
                      type="button"
                      key={s._id}
                      onClick={() => {
                        previewAudioRef.current?.pause();
                        setPreviewPlayingId(null);
                        setSelectedSound({
                          title: s.title,
                          artist: s.artist || "",
                          audioUrl: s.audioUrl || "",
                          artworkUrl: s.artworkUrl || "",
                        });
                        setShowSoundModal(false);
                      }}
                      className="w-full p-3 rounded-xl bg-white/5 hover:bg-white/10 flex items-center gap-3 text-left cursor-pointer"
                    >
                      <span
                        role="button"
                        onClick={(e) => toggleModalSoundPreview(e, s)}
                        className="h-8 w-8 rounded-full bg-black/50 border border-white/15 flex items-center justify-center shrink-0 text-[10px] font-bold text-white"
                      >
                        {previewPlayingId === s._id ? "❚❚" : "▶"}
                      </span>
                      <div className="min-w-0 flex-1 pr-2">
                        <p className="text-sm font-semibold text-white flex items-center gap-2 truncate">
                          <span className="truncate">{s.title}</span>
                          {s.lang && (
                            <span
                              className={cn(
                                "px-1.5 py-0.5 rounded text-[9px] uppercase font-bold shrink-0",
                                s.lang === "pashto" && "bg-[#25F4EE]/15 text-[#25F4EE]",
                                s.lang === "urdu" && "bg-[#FE2C55]/15 text-[#FE2C55]",
                                s.lang !== "pashto" && s.lang !== "urdu" && "bg-white/10 text-zinc-300"
                              )}
                            >
                              {s.lang}
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-zinc-400 truncate">
                          {s.artist} {s.audioUrl ? "• Playable" : "• Catalog"}
                        </p>
                      </div>
                      {selectedSound.title === s.title && <Check className="h-4 w-4 text-[#25F4EE] shrink-0" />}
                    </button>
                  ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
