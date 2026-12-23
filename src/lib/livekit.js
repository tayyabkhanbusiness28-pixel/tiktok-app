import { AccessToken } from "livekit-server-sdk";

export function isLiveKitConfigured() {
  return Boolean(
    process.env.LIVEKIT_URL &&
      process.env.LIVEKIT_API_KEY &&
      process.env.LIVEKIT_API_SECRET
  );
}

/**
 * Generates a signed LiveKit AccessToken strictly on the server.
 * LIVEKIT_API_SECRET is never exposed to the browser.
 */
export async function createLiveKitToken({
  roomName,
  participantIdentity,
  participantName,
  canPublish = false,
  canSubscribe = true,
  canPublishData = true,
  ttl = "2h",
}) {
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  const url = process.env.LIVEKIT_URL;

  if (!apiKey || !apiSecret || !url) {
    return {
      configured: false,
      url: null,
      token: null,
      roomName,
      error:
        "LiveKit is not configured. Set LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET in your environment variables.",
    };
  }

  const at = new AccessToken(apiKey, apiSecret, {
    identity: String(participantIdentity),
    name: participantName || String(participantIdentity),
    ttl,
  });

  at.addGrant({
    room: roomName,
    roomJoin: true,
    canPublish: Boolean(canPublish),
    canSubscribe: Boolean(canSubscribe),
    canPublishData: Boolean(canPublishData),
  });

  const token = await at.toJwt();

  return {
    configured: true,
    url,
    token,
    roomName,
    role: canPublish ? "publisher" : "subscriber",
  };
}
