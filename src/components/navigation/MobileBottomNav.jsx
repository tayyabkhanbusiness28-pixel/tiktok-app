"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Users, Plus, MessageCircle, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

export default function MobileBottomNav() {
  const pathname = usePathname();
  const user = useAppStore((s) => s.user);

  const items = [
    { href: "/for-you", label: "Home", icon: Home, match: ["/", "/home", "/for-you"] },
    { href: "/friends", label: "Friends", icon: Users },
    { href: "/create", label: "Create", icon: Plus, isCreate: true },
    { href: "/inbox", label: "Inbox", icon: MessageCircle },
    {
      href: user ? `/profile/${user.username}` : "/login",
      label: "Profile",
      icon: User,
      matchPrefix: "/profile/",
    },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-black/95 backdrop-blur-lg border-t border-white/10 z-50 flex items-center justify-around px-2">
      {items.map((item) => {
        const Icon = item.icon;
        const active =
          item.match?.includes(pathname) ||
          pathname === item.href ||
          (item.matchPrefix && pathname.startsWith(item.matchPrefix));

        if (item.isCreate) {
          return (
            <Link key={item.href} href={item.href} className="relative flex items-center justify-center">
              <div className="h-8 w-12 rounded-xl bg-white flex items-center justify-center relative overflow-hidden">
                <div className="absolute inset-y-0 left-0 w-1.5 bg-[#25F4EE]" />
                <div className="absolute inset-y-0 right-0 w-1.5 bg-[#FE2C55]" />
                <Plus className="h-5 w-5 text-black stroke-[3]" />
              </div>
            </Link>
          );
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 min-w-[56px] py-1 transition-colors",
              active ? "text-white" : "text-zinc-500"
            )}
          >
            <Icon className={cn("h-5 w-5", active && "text-white")} />
            <span className="text-[10px] font-medium">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
