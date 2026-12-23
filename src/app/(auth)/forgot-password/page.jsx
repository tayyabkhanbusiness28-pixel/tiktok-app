"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft, CheckCircle2 } from "lucide-react";
import { VibeSphereLogo } from "@/components/navigation/DesktopSidebar";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#111111] border border-white/10 p-7 space-y-6">
        <div className="flex flex-col items-center text-center gap-2">
          <VibeSphereLogo />
          <h1 className="text-2xl font-bold text-white mt-3">Reset password</h1>
          <p className="text-sm text-zinc-400">
            Enter your account email to receive a password reset link via SMTP.
          </p>
        </div>

        {sent ? (
          <div className="rounded-xl bg-[#191919] border border-[#25F4EE]/30 p-5 text-center space-y-2">
            <CheckCircle2 className="h-8 w-8 text-[#25F4EE] mx-auto" />
            <p className="text-sm text-white font-medium">Reset instructions prepared</p>
            <p className="text-xs text-zinc-400">
              If SMTP is configured for {email}, you will receive a reset link shortly.
            </p>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
            }}
            className="space-y-4"
          >
            <div className="relative">
              <Mail className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-[#191919] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#FE2C55]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#FE2C55] hover:bg-[#e5234b] text-white font-semibold text-sm cursor-pointer"
            >
              Send reset link
            </button>
          </form>
        )}

        <Link
          href="/login"
          className="flex items-center justify-center gap-1.5 text-xs text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to login
        </Link>
      </div>
    </div>
  );
}
