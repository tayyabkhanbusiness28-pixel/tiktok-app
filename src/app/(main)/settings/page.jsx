"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Settings, Save, Loader2, Camera, Upload } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import { useAppStore } from "@/store/useAppStore";
import { getInitials } from "@/lib/utils";
import { toast } from "sonner";

export default function SettingsPage() {
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const avatarInputRef = useRef(null);
  const coverInputRef = useRef(null);

  const [form, setForm] = useState({
    displayName: "",
    bio: "",
    website: "",
    avatar: "",
    coverImage: "",
    isPrivate: false,
  });
  const [saving, setSaving] = useState(false);
  const [uploadingKind, setUploadingKind] = useState(null);

  useEffect(() => {
    if (user) {
      setForm({
        displayName: user.displayName || user.name || "",
        bio: user.bio || "",
        website: user.website || "",
        avatar: user.avatar || user.image || "",
        coverImage: user.coverImage || "",
        isPrivate: Boolean(user.isPrivate),
      });
    }
  }, [user]);

  async function handleImageUpload(file, kind) {
    if (!file) return;
    setUploadingKind(kind);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", kind);
      const res = await fetch("/api/users/avatar", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setForm((f) => ({
        ...f,
        ...(kind === "cover" ? { coverImage: data.url } : { avatar: data.url }),
      }));
      if (data.user) setUser(data.user);
      toast.success(kind === "cover" ? "Cover image updated!" : "Profile image updated!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingKind(null);
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/users/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setUser(data.user);
      toast.success("Profile settings saved");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Settings className="h-6 w-6 text-[#25F4EE]" /> Account Settings
        </h1>

        {!user ? (
          <div className="rounded-2xl bg-[#111111] border border-white/10 p-10 text-center space-y-3">
            <p className="text-sm text-zinc-400">Log in to manage your profile and privacy settings.</p>
            <Link href="/login" className="inline-block px-5 py-2 rounded-xl bg-[#FE2C55] text-white text-sm font-semibold">
              Log in
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSave} className="rounded-2xl bg-[#111111] border border-white/10 p-6 space-y-5">
            {/* Profile Photo & Cover */}
            <div className="space-y-4 pb-5 border-b border-white/10">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Profile & Cover Images
              </p>

              <div className="relative h-28 rounded-xl overflow-hidden bg-gradient-to-r from-[#FE2C55]/25 via-[#8B5CF6]/25 to-[#25F4EE]/25 border border-white/10">
                {form.coverImage && (
                  <img src={form.coverImage} alt="Cover preview" className="h-full w-full object-cover" />
                )}
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    handleImageUpload(e.target.files?.[0], "cover");
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  disabled={uploadingKind === "cover"}
                  className="absolute bottom-2 right-2 px-3 py-1.5 rounded-lg bg-black/70 hover:bg-black text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                >
                  {uploadingKind === "cover" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                  Upload cover
                </button>
              </div>

              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  <div className="h-20 w-20 rounded-full overflow-hidden bg-[#191919] border-2 border-white/15 flex items-center justify-center text-xl font-bold">
                    {form.avatar ? (
                      <img src={form.avatar} alt="Avatar preview" className="h-full w-full object-cover" />
                    ) : (
                      getInitials(form.displayName || user.username)
                    )}
                  </div>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      handleImageUpload(e.target.files?.[0], "avatar");
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={uploadingKind === "avatar"}
                    className="absolute bottom-0 right-0 h-7 w-7 rounded-full bg-[#FE2C55] hover:bg-[#e5234b] border-2 border-[#111111] flex items-center justify-center text-white cursor-pointer"
                  >
                    {uploadingKind === "avatar" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Camera className="h-3 w-3" />}
                  </button>
                </div>

                <div className="flex-1 space-y-1.5">
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={uploadingKind === "avatar"}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
                  >
                    {uploadingKind === "avatar" ? "Uploading..." : "Choose profile image"}
                  </button>
                  <p className="text-[11px] text-zinc-500">JPG, PNG, WebP, or GIF up to 5 MB.</p>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Display Name</label>
              <input
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                className="w-full bg-[#191919] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Bio</label>
              <textarea
                rows={3}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className="w-full bg-[#191919] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Website</label>
              <input
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                placeholder="https://yoursite.com"
                className="w-full bg-[#191919] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl bg-[#191919] border border-white/5 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-white">Private account</p>
                <p className="text-xs text-zinc-400">Only approved followers can watch your videos.</p>
              </div>
              <input
                type="checkbox"
                checked={form.isPrivate}
                onChange={(e) => setForm({ ...form, isPrivate: e.target.checked })}
                className="h-4 w-4 accent-[#FE2C55]"
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#FE2C55] hover:bg-[#e5234b] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Changes
            </button>
          </form>
        )}
      </div>
    </AppShell>
  );
}
