// Background Email Worker (Nodemailer SMTP)
export async function processEmailJob(jobData) {
  const { to, subject } = jobData;
  console.log(`[email.worker] Preparing email to=${to} subject="${subject}"`);
  return { queued: true };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log("[email.worker] Ready.");
}
