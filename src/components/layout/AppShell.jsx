"use client";

import DesktopSidebar from "@/components/navigation/DesktopSidebar";
import MobileBottomNav from "@/components/navigation/MobileBottomNav";
import CommentsDrawer from "@/components/comments/CommentsDrawer";
import ShareModal from "@/components/video/ShareModal";

export default function AppShell({ children, fullBleed = false }) {
  return (
    <div className="min-h-screen bg-black text-white flex">
      <DesktopSidebar />
      <main
        className={
          fullBleed
            ? "flex-1 md:ml-60 lg:ml-64 min-h-screen w-full"
            : "flex-1 md:ml-60 lg:ml-64 min-h-screen pb-20 md:pb-8 px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 max-w-full"
        }
      >
        {children}
      </main>
      <MobileBottomNav />
      <CommentsDrawer />
      <ShareModal />
    </div>
  );
}
