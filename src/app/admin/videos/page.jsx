"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Video, Lock, Trash2 } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import { formatCompactNumber } from "@/lib/utils";
import { toast } from "sonner";

export default function AdminVideosPage() {
  const [videos, setVideos] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch("/api/admin/videos")
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || "Forbidden");
        return json;
      })
      .then((json) => setVideos(json.videos || []))
      .catch((err) => setError(err.message));
  }, []);

  async function handleDelete(videoId) {
    if (!window.confirm("Admin: permanently delete this video?")) return;
    try {
      const res = await fetch(`/api/videos/${videoId}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Delete failed");
      setVideos((prev) => prev.filter((v) => String(v._id) !== String(videoId)));
      toast.success("Video deleted");
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-5">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Video className="h-6 w-6 text-[#8B5CF6]" /> Manage Videos
        </h1>
        {error ? (
          <div className="rounded-2xl bg-[#111111] border border-white/10 p-10 text-center text-zinc-400">
            <Lock className="h-8 w-8 text-[#FE2C55] mx-auto mb-2" />
            {error}
          </div>
        ) : (
          <div className="rounded-2xl bg-[#111111] border border-white/10 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#191919] text-zinc-400 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">Caption</th>
                  <th className="px-4 py-3">Creator</th>
                  <th className="px-4 py-3">Views</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {videos.map((v) => (
                  <tr key={v._id} className="hover:bg-white/5">
                    <td className="px-4 py-3 text-white max-w-xs truncate">
                      <Link href={`/for-you?video=${v._id}`} className="hover:underline">
                        {v.caption}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-zinc-400">@{v.author?.username || "—"}</td>
                    <td className="px-4 py-3 text-zinc-300">{formatCompactNumber(v.viewsCount)}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded bg-white/10 text-xs text-zinc-200">{v.status}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(v._id)}
                        className="px-3 py-1.5 rounded-lg bg-[#FE2C55]/20 hover:bg-[#FE2C55] text-[#FE2C55] hover:text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
