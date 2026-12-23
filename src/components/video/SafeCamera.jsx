"use client";

import { useEffect, useState } from "react";
import Webcam from "react-webcam";
import { VideoOff, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

function humanCameraError(err) {
  const name = err?.name || "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "Camera permission blocked. Click the camera icon in your browser address bar and choose Allow.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No camera found on this device. Connect a webcam or upload a video instead.";
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return "Camera is already being used by another app (Zoom, Teams, etc.). Close it and retry.";
  }
  if (name === "OverconstrainedError") {
    return "Webcam does not support requested resolution. Retrying with default settings...";
  }
  return err?.message || "Could not access camera. Check browser permissions.";
}

export default function SafeCamera({
  webcamRef,
  facingMode = "user",
  audio = true,
  className = "",
  style,
  onReady,
  onError,
  showFallbackUI = true,
  fallbackAction,
}) {
  // Progressive fallback levels:
  // 0: facingMode + audio
  // 1: simple video:true + audio (works on desktop webcams without facingMode)
  // 2: simple video:true, audio:false (works when PC has no mic or mic is blocked)
  const [fallbackLevel, setFallbackLevel] = useState(0);
  const [ready, setReady] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    setFallbackLevel(0);
    setReady(false);
    setErrorMsg(null);
  }, [facingMode]);

  const useAudio = fallbackLevel < 2 && audio;
  const videoConstraints =
    fallbackLevel === 0 ? { facingMode } : true;

  function handleUserMedia(stream) {
    setReady(true);
    setErrorMsg(null);
    if (onReady) onReady(stream);
  }

  function handleUserMediaError(err) {
    setReady(false);
    if (fallbackLevel < 2) {
      setFallbackLevel((lvl) => lvl + 1);
      return;
    }
    const msg = humanCameraError(err);
    setErrorMsg(msg);
    if (onError) onError(err, msg);
  }

  function handleRetry() {
    setFallbackLevel(0);
    setReady(false);
    setErrorMsg(null);
    setRetryKey((k) => k + 1);
  }

  return (
    <div className="relative h-full w-full bg-zinc-950">
      <Webcam
        key={`${facingMode}-${fallbackLevel}-${retryKey}`}
        ref={webcamRef}
        audio={useAudio}
        muted
        mirrored={facingMode === "user"}
        playsInline
        screenshotFormat="image/jpeg"
        videoConstraints={videoConstraints}
        onUserMedia={handleUserMedia}
        onUserMediaError={handleUserMediaError}
        style={style}
        className={cn(
          "h-full w-full object-cover transition-opacity duration-200",
          !ready && "opacity-0",
          className
        )}
      />

      {!ready && showFallbackUI && (
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center bg-gradient-to-b from-zinc-900 via-[#151517] to-black">
          <div className="h-14 w-14 rounded-full bg-white/10 flex items-center justify-center mb-3">
            <VideoOff className="h-7 w-7 text-zinc-300" />
          </div>
          <p className="text-sm font-bold text-white">
            {errorMsg ? "Camera unavailable" : "Starting camera..."}
          </p>
          <p className="text-xs text-zinc-400 mt-1.5 max-w-[260px] leading-relaxed">
            {errorMsg || "Please allow camera access when your browser asks."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
            <button
              type="button"
              onClick={handleRetry}
              className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Retry camera
            </button>
            {fallbackAction}
          </div>
        </div>
      )}
    </div>
  );
}
