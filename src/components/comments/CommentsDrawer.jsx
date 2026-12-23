"use client";

import { useEffect, useState } from "react";
import { X, Send, Heart, MessageCircle, CornerDownRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useAppStore } from "@/store/useAppStore";
import { getInitials } from "@/lib/utils";
import { toast } from "sonner";

export default function CommentsDrawer() {
  const videoId = useAppStore((s) => s.commentsDrawerVideoId);
  const closeComments = useAppStore((s) => s.closeComments);
  const user = useAppStore((s) => s.user);

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!videoId) return;
    let active = true;
    setLoading(true);
    fetch(`/api/comments?targetType=video&targetId=${encodeURIComponent(videoId)}`)
      .then((r) => r.json())
      .then((data) => {
        if (active) {
          setComments(data.comments || []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [videoId]);

  if (!videoId) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!user) {
      toast.info("Log in to post a comment");
      return;
    }
    if (!text.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: "video",
          targetId: videoId,
          text: text.trim(),
          parentId: replyTo?._id || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to comment");
      setComments((prev) => [data.comment, ...prev]);
      setText("");
      setReplyTo(null);
      toast.success("Comment posted");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeComments} />
      <div className="relative z-10 w-full max-w-md h-full bg-[#111111] border-l border-white/10 flex flex-col">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-[#FE2C55]" />
            Comments ({comments.length})
          </h3>
          <button
            onClick={closeComments}
            className="h-8 w-8 rounded-full hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-xl skeleton-shimmer" />
              ))}
            </div>
          ) : comments.length === 0 ? (
            <div className="py-16 text-center text-sm text-zinc-400">
              No comments yet. Start the conversation!
            </div>
          ) : (
            comments.map((c) => (
              <div key={c._id} className="flex gap-3">
                <div className="h-9 w-9 rounded-full overflow-hidden bg-[#191919] shrink-0 flex items-center justify-center text-xs font-bold">
                  {c.author?.avatar ? (
                    <img src={c.author.avatar} alt={c.author.username} className="h-full w-full object-cover" />
                  ) : (
                    getInitials(c.author?.displayName || c.author?.username)
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">
                      @{c.author?.username || "user"}
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      {c.createdAt ? formatDistanceToNow(new Date(c.createdAt), { addSuffix: true }) : ""}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-200 mt-0.5 break-words">{c.text}</p>
                  <div className="flex items-center gap-4 mt-1.5 text-[11px] text-zinc-400">
                    <button
                      onClick={() => setReplyTo(c)}
                      className="hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CornerDownRight className="h-3 w-3" />
                      Reply
                    </button>
                    <span className="inline-flex items-center gap-1">
                      <Heart className="h-3 w-3" />
                      {c.likesCount || 0}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-3 border-t border-white/10 bg-[#141414]">
          {replyTo && (
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-2 px-2">
              <span>Replying to @{replyTo.author?.username}</span>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                className="text-[#FE2C55] hover:underline cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={user ? "Add a comment..." : "Log in to comment..."}
              className="flex-1 bg-[#191919] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FE2C55]"
            />
            <button
              type="submit"
              disabled={submitting || !text.trim()}
              className="h-10 w-10 rounded-xl bg-[#FE2C55] hover:bg-[#e5234b] disabled:opacity-40 flex items-center justify-center text-white transition-colors cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
