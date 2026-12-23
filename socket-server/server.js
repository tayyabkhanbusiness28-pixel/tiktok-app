// Standalone persistent Socket.IO server for VibeSphere.
// Run separately from serverless Next.js deployments:
//   node socket-server/server.js
// Optional dependencies for production multi-instance scaling:
//   npm install socket.io @socket.io/redis-adapter redis
import http from "http";

const PORT = Number(process.env.SOCKET_PORT || 4000);
const ALLOWED_ORIGIN = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

async function start() {
  const { Server } = await import("socket.io");

  const httpServer = http.createServer((req, res) => {
    if (req.url === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok", service: "vibesphere-socket" }));
      return;
    }
    res.writeHead(404);
    res.end();
  });

  const io = new Server(httpServer, {
    cors: {
      origin: ALLOWED_ORIGIN,
      credentials: true,
    },
  });

  // Track online users in memory (use Redis adapter for multi-instance)
  const onlineUsers = new Map();

  // Optional authentication handshake middleware
  io.use((socket, next) => {
    const userId = socket.handshake.auth?.userId;
    if (!userId) {
      return next(new Error("Unauthorized: missing userId"));
    }
    socket.data.userId = String(userId);
    next();
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId;
    onlineUsers.set(userId, socket.id);
    socket.join(`user:${userId}`);
    io.emit("user:online", { userId });

    // Join authorized conversation room
    socket.on("conversation:join", ({ conversationId }) => {
      if (conversationId) socket.join(`conv:${conversationId}`);
    });

    // Real-time chat events
    socket.on("message:send", (payload) => {
      if (!payload?.conversationId) return;
      io.to(`conv:${payload.conversationId}`).emit("message:received", payload);
    });

    socket.on("message:delivered", (payload) => {
      if (payload?.conversationId) {
        io.to(`conv:${payload.conversationId}`).emit("message:delivered", payload);
      }
    });

    socket.on("message:read", (payload) => {
      if (payload?.conversationId) {
        io.to(`conv:${payload.conversationId}`).emit("message:read", payload);
      }
    });

    socket.on("message:reaction", (payload) => {
      if (payload?.conversationId) {
        io.to(`conv:${payload.conversationId}`).emit("message:reaction", payload);
      }
    });

    socket.on("typing:start", ({ conversationId }) => {
      socket.to(`conv:${conversationId}`).emit("typing:start", { userId, conversationId });
    });

    socket.on("typing:stop", ({ conversationId }) => {
      socket.to(`conv:${conversationId}`).emit("typing:stop", { userId, conversationId });
    });

    // Notifications
    socket.on("notification:send", ({ recipientId, notification }) => {
      if (recipientId) io.to(`user:${recipientId}`).emit("notification:new", notification);
    });

    // WebRTC / LiveKit call signaling
    socket.on("call:invite", ({ toUserId, roomName, callType }) => {
      io.to(`user:${toUserId}`).emit("call:incoming", { fromUserId: userId, roomName, callType });
    });

    socket.on("call:accept", ({ toUserId, roomName }) => {
      io.to(`user:${toUserId}`).emit("call:accepted", { fromUserId: userId, roomName });
    });

    socket.on("call:reject", ({ toUserId }) => {
      io.to(`user:${toUserId}`).emit("call:rejected", { fromUserId: userId });
    });

    socket.on("call:end", ({ toUserId, roomName }) => {
      io.to(`user:${toUserId}`).emit("call:ended", { fromUserId: userId, roomName });
    });

    // LIVE stream real-time events (scoped strictly to roomName)
    socket.on("live:join", ({ roomName, liveId }) => {
      if (!roomName) return;
      socket.join(`live:${roomName}`);
      const room = io.sockets.adapter.rooms.get(`live:${roomName}`);
      const count = room ? room.size : 1;
      io.to(`live:${roomName}`).emit("live:viewer-joined", { userId, liveId, roomName });
      io.to(`live:${roomName}`).emit("live:viewer-count", { roomName, liveId, count });
    });

    socket.on("live:leave", ({ roomName, liveId }) => {
      if (!roomName) return;
      socket.leave(`live:${roomName}`);
      const room = io.sockets.adapter.rooms.get(`live:${roomName}`);
      const count = room ? room.size : 0;
      io.to(`live:${roomName}`).emit("live:viewer-left", { userId, liveId, roomName });
      io.to(`live:${roomName}`).emit("live:viewer-count", { roomName, liveId, count });
    });

    socket.on("live:started", ({ roomName, stream }) => {
      if (roomName) io.emit("live:started", { roomName, stream });
    });

    socket.on("live:ended", ({ roomName, liveId, summary }) => {
      if (roomName) io.to(`live:${roomName}`).emit("live:ended", { roomName, liveId, summary });
    });

    socket.on("live:comment", ({ roomName, comment }) => {
      if (roomName) io.to(`live:${roomName}`).emit("live:comment", comment);
    });

    socket.on("live:comment-deleted", ({ roomName, commentId }) => {
      if (roomName) io.to(`live:${roomName}`).emit("live:comment-deleted", { commentId });
    });

    socket.on("live:comment-pinned", ({ roomName, comment }) => {
      if (roomName) io.to(`live:${roomName}`).emit("live:comment-pinned", { comment });
    });

    socket.on("live:like", ({ roomName, likesCount }) => {
      if (roomName) io.to(`live:${roomName}`).emit("live:like", { userId, likesCount });
    });

    socket.on("live:gift", ({ roomName, gift, senderUsername, quantity }) => {
      if (roomName) io.to(`live:${roomName}`).emit("live:gift", { gift, senderUsername, quantity });
    });

    socket.on("live:guest-invitation", ({ toUserId, roomName, liveId, hostUsername }) => {
      if (toUserId) io.to(`user:${toUserId}`).emit("live:guest-invitation", { roomName, liveId, hostUsername });
    });

    socket.on("live:guest-accepted", ({ roomName, guest }) => {
      if (roomName) io.to(`live:${roomName}`).emit("live:guest-accepted", { guest });
    });

    socket.on("live:guest-rejected", ({ roomName, userId: guestId }) => {
      if (roomName) io.to(`live:${roomName}`).emit("live:guest-rejected", { userId: guestId });
    });

    socket.on("live:guest-removed", ({ roomName, userId: guestId }) => {
      if (roomName) io.to(`live:${roomName}`).emit("live:guest-removed", { userId: guestId });
    });

    socket.on("live:moderation-update", ({ roomName, payload }) => {
      if (roomName) io.to(`live:${roomName}`).emit("live:moderation-update", payload);
    });

    socket.on("disconnect", () => {
      onlineUsers.delete(userId);
      io.emit("user:offline", { userId, lastSeen: new Date().toISOString() });
    });
  });

  httpServer.listen(PORT, () => {
    console.log(`VibeSphere Socket.IO server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start Socket.IO server:", err.message);
  console.error("Make sure socket.io is installed: npm install socket.io");
  process.exit(1);
});
