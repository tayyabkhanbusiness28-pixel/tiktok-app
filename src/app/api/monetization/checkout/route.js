import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { createStripeCheckoutSession } from "@/lib/stripe";
import { connectDB } from "@/lib/db";
import Transaction from "@/models/Transaction";

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { type = "coin_purchase", amountCents = 499, productName = "VibeSphere 500 Coins", coins = 500 } = await req.json();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    const result = await createStripeCheckoutSession({
      amountCents,
      mode: type === "subscription" ? "subscription" : "payment",
      productName,
      metadata: { userId: user._id, type, coins },
      successUrl: `${appUrl}/creator?payment=success`,
      cancelUrl: `${appUrl}/creator?payment=canceled`,
    });

    if (!result.configured) {
      return NextResponse.json(
        {
          configured: false,
          error: "Stripe is not configured. Set STRIPE_SECRET_KEY in .env.local.",
        },
        { status: 503 }
      );
    }

    await connectDB();
    await Transaction.create({
      user: user._id,
      type,
      amountCents,
      coins,
      status: "pending",
      stripeSessionId: result.session.id,
    });

    return NextResponse.json({ configured: true, url: result.session.url, id: result.session.id });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Checkout failed" }, { status: 500 });
  }
}
