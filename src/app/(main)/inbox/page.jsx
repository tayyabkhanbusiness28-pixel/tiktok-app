"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MessageCircle, Send, Phone, Video, Lock } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import { useAppStore } from "@/store/useAppStore";
import { getInitials } from "@/lib/utils";
import { toast } from "sonner";

export default function InboxPage() {
  const user = useAppStore((s) => s.user);
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    fetch("/api/conversations")
      .then((r) => r.json())
      .then((data) => {
        setConversations(data.conversations || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    if (!selected?._id) return;
    fetch(`/api/messages?conversationId=${selected._id}`)
      .then((r) => r.json())
      .then((data) => setMessages(data.messages || []))
      .catch(() => {});
  }, [selected]);

  async function handleSend(e) {
    e.preventDefault();
    if (!text.trim() || !selected) return;
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: selected._id, text: text.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send");
      setMessages((prev) => [...prev, data.message]);
      setText("");
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto h-[calc(100vh-7rem)] rounded-2xl bg-[#111111] border border-white/10 overflow-hidden flex">
        {!user ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
            <Lock className="h-10 w-10 text-[#FE2C55]" />
            <h2 className="text-xl font-bold text-white">Sign in to access Inbox</h2>
            <p className="text-sm text-zinc-400 max-w-sm">
              Private chats, group messaging, voice notes, and WebRTC/LiveKit audio & video calls require an account.
            </p>
            <Link href="/login" className="px-6 py-2.5 rounded-xl bg-[#FE2C55] text-white text-sm font-semibold">
              Log in
            </Link>
          </div>
        ) : (
          <>
            {/* Conversation List */}
            <aside className="w-72 sm:w-80 border-r border-white/10 flex flex-col bg-[#0e0e0e]">
              <div className="p-4 border-b border-white/10 flex items-center justify-between">
                <h1 className="text-base font-bold text-white flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-[#25F4EE]" /> Messages
                </h1>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-white/5">
                {loading ? (
                  <div className="p-4 space-y-2">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-14 rounded-xl skeleton-shimmer" />
                    ))}
                  </div>
                ) : conversations.length === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-500">
                    No conversations yet. Visit a creator&apos;s profile to start chatting!
                  </div>
                ) : (
                  conversations.map((c) => {
                    const other = c.participants?.find((p) => String(p._id) !== String(user._id)) || c.participants?.[0];
                    return (
                      <button
                        key={c._id}
                        onClick={() => setSelected(c)}
                        className={`w-full p-3.5 flex items-center gap-3 text-left hover:bg-white/5 cursor-pointer ${
                          selected?._id === c._id ? "bg-white/10" : ""
                        }`}
                      >
                        <div className="h-10 w-10 rounded-full bg-[#191919] overflow-hidden flex items-center justify-center text-xs font-bold shrink-0">
                          {other?.avatar ? (
                            <img src={other.avatar} alt="" className="h-full w-full object-cover" />
                          ) : (
                            getInitials(other?.displayName || other?.username)
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-white truncate">
                            {c.name || other?.displayName || other?.username || "Conversation"}
                          </p>
                          <p className="text-xs text-zinc-400 truncate">{c.lastMessageText || "No messages yet"}</p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>

            {/* Chat Panel */}
            <section className="flex-1 flex flex-col">
              {selected ? (
                <>
                  <header className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-white">
                      {selected.name ||
                        selected.participants?.find((p) => String(p._id) !== String(user._id))?.displayName ||
                        "Chat"}
                    </h2>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toast.info("Audio call signaling ready via LiveKit / Socket.IO")}
                        className="h-9 w-9 rounded-full bg-[#191919] hover:bg-white/10 flex items-center justify-center text-zinc-300 cursor-pointer"
                        aria-label="Audio call"
                      >
                        <Phone className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => toast.info("Video call signaling ready via LiveKit / Socket.IO")}
                        className="h-9 w-9 rounded-full bg-[#191919] hover:bg-white/10 flex items-center justify-center text-zinc-300 cursor-pointer"
                        aria-label="Video call"
                      >
                        <Video className="h-4 w-4" />
                      </button>
                    </div>
                  </header>

                  <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-3">
                    {messages.map((m) => {
                      const mine = String(m.sender?._id || m.sender) === String(user._id);
                      return (
                        <div key={m._id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                          <div
                            className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm ${
                              mine ? "bg-[#FE2C55] text-white" : "bg-[#191919] text-zinc-100"
                            }`}
                          >
                            {m.text}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <form onSubmit={handleSend} className="p-3 border-t border-white/10 flex items-center gap-2">
                    <input
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Write a message..."
                      className="flex-1 bg-[#191919] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#25F4EE]"
                    />
                    <button
                      type="submit"
                      className="h-10 w-10 rounded-xl bg-[#FE2C55] hover:bg-[#e5234b] flex items-center justify-center text-white cursor-pointer"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-sm text-zinc-500">
                  Select a conversation to start messaging
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
