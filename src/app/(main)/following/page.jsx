import AppShell from "@/components/layout/AppShell";
import VideoFeed from "@/components/feed/VideoFeed";

export default function FollowingPage() {
  return (
    <AppShell fullBleed>
      <VideoFeed feedType="following" />
    </AppShell>
  );
}
