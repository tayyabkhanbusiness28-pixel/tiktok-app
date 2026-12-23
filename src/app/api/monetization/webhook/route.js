import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Transaction from "@/models/Transaction";
import User from "@/models/User";
import { verifyStripeSignature } from "@/lib/stripe";

export async function POST(req) {
  try {
    const payload = await req.text();
    const sig = req.headers.get("stripe-signature");

    if (process.env.STRIPE_WEBHOOK_SECRET && !verifyStripeSignature(payload, sig)) {
      return NextResponse.json({ error: "Invalid Stripe signature" }, { status: 400 });
    }

    const event = JSON.parse(payload || "{}");
    if (event.type === "checkout.session.completed") {
      const session = event.data?.object;
      if (session?.id) {
        await connectDB();
        const tx = await Transaction.findOneAndUpdate(
          { stripeSessionId: session.id },
          { $set: { status: "completed" } },
          { new: true }
        );
        if (tx && tx.coins > 0) {
          await User.findByIdAndUpdate(tx.user, { $inc: { coinsBalance: tx.coins } });
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Webhook failed" }, { status: 500 });
  }
}
