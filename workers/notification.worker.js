// Background Notification Worker (BullMQ + Socket.IO emitter)
export async function processNotificationJob(jobData) {
  const { recipientId, type, message } = jobData;
  console.log(`[notification.worker] Dispatching ${type} to ${recipientId}: ${message}`);
  return { delivered: true };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log("[notification.worker] Ready.");
}
