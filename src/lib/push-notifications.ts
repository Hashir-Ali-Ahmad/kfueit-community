import webpush from "web-push";
import PushSubscription from "@/models/PushSubscription";
import { connectDB } from "@/lib/db";

// Configure web-push with V APID keys
const vapidPublicKey = process.env.VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
const vapidSubject = process.env.VAPID_SUBJECT || "mailto:admin@kfueit.edu.pk";

if (vapidPublicKey && vapidPrivateKey) {
  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
} else {
  console.warn(
    "[Push Notifications] VAPID keys not configured. Push notifications will not work.",
  );
}

interface PushPayload {
  title: string;
  message: string;
  link?: string;
  type?: string;
}

/**
 * Send push notification to a specific user
 */
export async function sendPushNotification(
  userId: string,
  payload: PushPayload,
): Promise<boolean> {
  try {
    if (!vapidPublicKey || !vapidPrivateKey) {
      console.warn("[Push] VAPID keys not configured, skipping push");
      return false;
    }

    await connectDB();

    // Get all subscriptions for this user
    const subscriptions = await PushSubscription.find({ userId });

    if (subscriptions.length === 0) {
      console.log(`[Push] No subscriptions found for user ${userId}`);
      return false;
    }

    const pushData = JSON.stringify(payload);
    const results = await Promise.allSettled(
      subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.keys.p256dh,
                auth: sub.keys.auth,
              },
            },
            pushData,
          );
          return true;
        } catch (error: any) {
          // Handle expired/invalid subscriptions
          if (error.statusCode === 410 || error.statusCode === 404) {
            console.log(
              `[Push] Subscription expired, removing: ${sub.endpoint}`,
            );
            await PushSubscription.deleteOne({ _id: sub._id });
          } else {
            console.error(`[Push] Error sending to ${sub.endpoint}:`, error);
          }
          return false;
        }
      }),
    );

    const successCount = results.filter(
      (r) => r.status === "fulfilled" && r.value === true,
    ).length;
    console.log(
      `[Push] Sent ${successCount}/${subscriptions.length} notifications to user ${userId}`,
    );

    return successCount > 0;
  } catch (error) {
    console.error("[Push] Error in sendPushNotification:", error);
    return false;
  }
}

/**
 * Broadcast push notification to all users
 * Used for ANNOUNCEMENT and POLL notifications
 */
export async function broadcastPushNotification(
  payload: PushPayload,
): Promise<number> {
  try {
    if (!vapidPublicKey || !vapidPrivateKey) {
      console.warn("[Push] VAPID keys not configured, skipping broadcast");
      return 0;
    }

    await connectDB();

    // Get all unique user subscriptions
    const subscriptions = await PushSubscription.find();

    if (subscriptions.length === 0) {
      console.log("[Push] No subscriptions found for broadcast");
      return 0;
    }

    const pushData = JSON.stringify(payload);
    const results = await Promise.allSettled(
      subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.keys.p256dh,
                auth: sub.keys.auth,
              },
            },
            pushData,
          );
          return true;
        } catch (error: any) {
          // Handle expired/invalid subscriptions
          if (error.statusCode === 410 || error.statusCode === 404) {
            await PushSubscription.deleteOne({ _id: sub._id });
          }
          return false;
        }
      }),
    );

    const successCount = results.filter(
      (r) => r.status === "fulfilled" && r.value === true,
    ).length;
    console.log(
      `[Push] Broadcast sent to ${successCount}/${subscriptions.length} users`,
    );

    return successCount;
  } catch (error) {
    console.error("[Push] Error in broadcastPushNotification:", error);
    return 0;
  }
}

/**
 * Check if user is online via Socket.IO
 */
function isUserOnline(userId: string): boolean {
  const io = (global as any).io;
  if (!io) return false;

  // Check if user has any active socket connections in their room
  const room = io.sockets.adapter.rooms.get(`user_${userId}`);
  return room && room.size > 0;
}

/**
 * Hybrid notification: Socket.IO if online, Push if offline
 */
export async function sendHybridNotification(
  userId: string,
  payload: PushPayload,
): Promise<void> {
  // Check if user is online
  if (isUserOnline(userId)) {
    console.log(`[Hybrid] User ${userId} is online, using Socket.IO`);
    // Socket.IO notification is already sent by sendNotification() in notifications.ts
    // We don't need to do anything here
    return;
  }

  // User is offline, send push notification
  console.log(`[Hybrid] User ${userId} is offline, sending push`);
  await sendPushNotification(userId, payload);
}
