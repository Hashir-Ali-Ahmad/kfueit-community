import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import PushSubscription from "@/models/PushSubscription";
import { getAuthSession } from "@/lib/session";

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthSession();

    if (!session || !session.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const subscription = await req.json();

    if (
      !subscription.endpoint ||
      !subscription.keys?.p256dh ||
      !subscription.keys?.auth
    ) {
      return NextResponse.json(
        { error: "Invalid subscription object" },
        { status: 400 },
      );
    }

    await connectDB();

    // Check if subscription already exists
    const existing = await PushSubscription.findOne({
      endpoint: subscription.endpoint,
    });

    if (existing) {
      // Update if user changed
      if (existing.userId.toString() !== session.user.id) {
        existing.userId = session.user.id;
        await existing.save();
      }

      return NextResponse.json({
        success: true,
        message: "Subscription updated",
      });
    }

    // Create new subscription
    await PushSubscription.create({
      userId: session.user.id,
      endpoint: subscription.endpoint,
      keys: {
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
      },
      userAgent: req.headers.get("user-agent") || undefined,
    });

    return NextResponse.json({
      success: true,
      message: "Subscription created",
    });
  } catch (error) {
    console.error("Push subscription error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// Unsubscribe endpoint
export async function DELETE(req: NextRequest) {
  try {
    const session = await getAuthSession();

    if (!session || !session.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { endpoint } = await req.json();

    if (!endpoint) {
      return NextResponse.json({ error: "Endpoint required" }, { status: 400 });
    }

    await connectDB();

    await PushSubscription.deleteOne({
      userId: session.user.id,
      endpoint,
    });

    return NextResponse.json({
      success: true,
      message: "Subscription deleted",
    });
  } catch (error) {
    console.error("Push unsubscribe error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
