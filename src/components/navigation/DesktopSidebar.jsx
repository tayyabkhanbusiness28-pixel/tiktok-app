"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Compass,
  Users,
  Radio,
  PlusSquare,
  MessageCircle,
  Bell,
  User,
  Settings,
  BarChart3,
  Shield,
  Music2,
  UserPlus,
  Flame,
  LogOut,
  LogIn,
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "sonner";

export function VibeSphereLogo({ compact = false }) {
  return (
    <Link href="/for-you" className="flex items-center gap-2.5 select-none group">
      <div className="relative h-9 w-9 rounded-xl bg-gradient-to-br from-[#FE2C55] via-[#8B5CF6] to-[#25F4EE] p-[2px] shadow-lg shadow-[#FE2C55]/20">
        <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-black font-black text-sm tracking-tighter text-white">
          VS
        </div>
      </div>
      {!compact && (
        <div className="leading-tight">
          <span className="text-lg font-extrabold tracking-tight text-white">
            Vibe<span className="text-[#FE2C55]">Sphere</span>
          </span>
          <p className="text-[10px] text-zinc-400 tracking-wide">Discover. Create. Connect.</p>
        </div>
      )}
    </Link>
  );
}

export default function DesktopSidebar() {
  const pathname = usePathname();
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const unreadNotifications = useAppStore((s) => s.unreadNotifications);

  const navItems = [
    { href: "/for-you", label: "For You", icon: Home, match: ["/", "/home", "/for-you"] },
    { href: "/following", label: "Following", icon: UserPlus },
    { href: "/friends", label: "Friends", icon: Users },
    { href: "/explore", label: "Explore", icon: Compass },
    { href: "/live", label: "LIVE", icon: Radio, badge: "LIVE" },
    { href: "/sounds", label: "Sounds", icon: Music2 },
    { href: "/create", label: "Create", icon: PlusSquare, accent: true },
    { href: "/inbox", label: "Inbox", icon: MessageCircle },
    {
      href: "/notifications",
      label: "Notifications",
      icon: Bell,
      count: unreadNotifications,
    },
    {
      href: user ? `/profile/${user.username}` : "/login",
      label: "Profile",
      icon: User,
      matchPrefix: "/profile/",
    },
    { href: "/creator", label: "Creator Studio", icon: BarChart3 },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  if (user && ["admin", "moderator"].includes(user.role)) {
    navItems.push({ href: "/admin/dashboard", label: "Admin Panel", icon: Shield, matchPrefix: "/admin/" });
  }

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      toast.success("Signed out");
    } catch {
      toast.error("Failed to sign out");
    }
  }

  return (
    <aside className="hidden md:flex fixed left-0 top-0 bottom-0 w-60 lg:w-64 flex-col bg-[#111111] border-r border-white/8 z-40 px-3 py-4">
      <div className="px-2 mb-5">
        <VibeSphereLogo />
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto custom-scrollbar pr-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.match?.includes(pathname) ||
            pathname === item.href ||
            (item.matchPrefix && pathname.startsWith(item.matchPrefix));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150",
                isActive
                  ? "bg-white/10 text-white"
                  : "text-zinc-400 hover:text-white hover:bg-white/5",
                item.accent && "bg-gradient-to-r from-[#FE2C55]/20 to-[#8B5CF6]/20 text-white border border-[#FE2C55]/30 hover:border-[#FE2C55]/60 my-2"
              )}
            >
              <Icon
                className={cn(
                  "h-5 w-5 shrink-0",
                  isActive && "text-[#FE2C55]",
                  item.badge && "text-[#FE2C55]"
                )}
              />
              <span className="flex-1 truncate">{item.label}</span>
              {item.badge && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-[#FE2C55] text-white animate-live-pulse">
                  {item.badge}
                </span>
              )}
              {item.count > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#FE2C55] text-white">
                  {item.count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="pt-3 mt-2 border-t border-white/8">
        {user ? (
          <div className="flex items-center gap-2.5 p-2 rounded-xl bg-[#191919]">
            <Link href={`/profile/${user.username}`} className="flex items-center gap-2.5 flex-1 min-w-0">
              <div className="h-9 w-9 rounded-full overflow-hidden bg-zinc-800 shrink-0 flex items-center justify-center text-xs font-bold border border-white/10">
                {user.avatar ? (
                  <img src={user.avatar} alt={user.username} className="h-full w-full object-cover" />
                ) : (
                  getInitials(user.displayName || user.name)
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-white truncate">
                  {user.displayName || user.name}
                </p>
                <p className="text-xs text-zinc-400 truncate">@{user.username}</p>
              </div>
            </Link>
            <button
              onClick={handleLogout}
              title="Sign out"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-[#FE2C55] hover:bg-white/5 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#FE2C55] hover:bg-[#e5234b] text-white font-semibold text-sm transition-colors"
          >
            <LogIn className="h-4 w-4" />
            Log in / Sign up
          </Link>
        )}
      </div>
    </aside>
  );
}
