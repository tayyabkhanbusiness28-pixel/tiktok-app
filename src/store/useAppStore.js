"use client";

import { create } from "zustand";

export const useAppStore = create((set) => ({
  user: null,
  authChecked: false,
  isMuted: false,
  activeVideoId: null,
  activeTab: "for-you",
  unreadNotifications: 0,
  commentsDrawerVideoId: null,
  shareModalVideo: null,
  storyViewerIndex: null,

  setUser: (user) => set({ user, authChecked: true }),
  setAuthChecked: (authChecked) => set({ authChecked }),
  toggleMuted: () => set((s) => ({ isMuted: !s.isMuted })),
  setMuted: (isMuted) => set({ isMuted }),
  setActiveVideoId: (activeVideoId) => set({ activeVideoId }),
  setActiveTab: (activeTab) => set({ activeTab }),
  setUnreadNotifications: (unreadNotifications) => set({ unreadNotifications }),
  openComments: (videoId) => set({ commentsDrawerVideoId: videoId }),
  closeComments: () => set({ commentsDrawerVideoId: null }),
  openShare: (video) => set({ shareModalVideo: video }),
  closeShare: () => set({ shareModalVideo: null }),
  openStoryViewer: (index) => set({ storyViewerIndex: index }),
  closeStoryViewer: () => set({ storyViewerIndex: null }),
}));
