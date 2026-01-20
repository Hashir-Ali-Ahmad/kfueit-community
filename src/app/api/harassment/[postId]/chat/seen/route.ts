import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import HarassmentChat from "@/models/HarassmentChat";
import { getAuthSession } from "@/lib/session";

// Helper to check if user has access to harassment chat (reused from main chat route)
async function hasHarassmentAccess(session: any): Promise<boolean> {
  if (!session) return false;
  const role = session.user?.role;
  const badges = session.user?.badges || [];

  return (
    role === "SUPER_ADMIN" ||
    role === "OWNER" ||
    badges.includes("HARASSMENT_COMMITTEE")
  );
}

// POST: Mark all messages as seen for a user in a specific chat
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> },
) {
  try {
    await connectDB();
    const session = await getAuthSession();

    if (!(await hasHarassmentAccess(session))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { postId } = await params;
    const userId = session!.user.id;

    // Use atomic updateOne to avoid VersionError and handle concurrent updates efficiently
    // This adds the user to seenBy for all messages they haven't seen yet in one operation
    const result = await HarassmentChat.updateOne(
      { post: postId },
      {
        $addToSet: {
          "messages.$[msg].seenBy": {
            userId: userId as any,
            seenAt: new Date(),
          },
        },
      },
      {
        arrayFilters: [{ "msg.seenBy.userId": { $ne: userId } }],
      },
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }

    // Emit socket event to notify other participants
    const io = (global as any).io;
    if (io) {
      io.to(`harassment_chat_${postId}`).emit("messages-seen", {
        postId,
        userId,
        seenAt: new Date(),
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Harassment chat seen POST error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
