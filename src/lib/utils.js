import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatCompactNumber(value = 0) {
  const num = Number(value) || 0;
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1).replace(/\.0$/, "")}B`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(num);
}

export function formatDuration(seconds = 0) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function slugifyUsername(input = "") {
  return String(input)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_.]/g, "")
    .slice(0, 30);
}

export function extractHashtags(text = "") {
  const matches = String(text).match(/#[a-zA-Z0-9_]+/g) || [];
  return [...new Set(matches.map((tag) => tag.slice(1).toLowerCase()))];
}

export function extractMentions(text = "") {
  const matches = String(text).match(/@[a-zA-Z0-9_.]+/g) || [];
  return [...new Set(matches.map((m) => m.slice(1).toLowerCase()))];
}

export function getInitials(name = "VS") {
  return String(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

export function safeJsonError(message, status = 400, details = undefined) {
  const body = { error: message };
  if (details !== undefined) body.details = details;
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function isValidObjectId(id) {
  return typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);
}

export function sanitizeText(value = "") {
  return String(value).replace(/[<>]/g, "").trim();
}

export function isImageUrl(url = "") {
  return /\.(jpe?g|jfif|png|webp|gif|avif|bmp)(\?.*)?$/i.test(String(url));
}
