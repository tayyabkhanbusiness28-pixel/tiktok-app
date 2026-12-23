import AppShell from "@/components/layout/AppShell";
import VideoFeed from "@/components/feed/VideoFeed";

export default function RootPage() {
  return (
    <AppShell fullBleed>
      <VideoFeed feedType="for-you" />
    </AppShell>
  );
}
