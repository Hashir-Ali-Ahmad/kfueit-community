import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import HarassmentChat from "@/models/HarassmentChat";
import Post from "@/models/Post";
import User from "@/models/User";
import { getAuthSession } from "@/lib/session";
import { sendNotification } from "@/lib/notifications";

// Helper to check if user has access to harassment chat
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

// GET: Fetch chat for a specific harassment post
export async function GET(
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

    // Verify the post exists and is a harassment post
    const post = await Post.findById(postId);
    if (!post || post.section !== "HARASSMENT") {
      return NextResponse.json(
        { error: "Post not found or not a harassment case" },
        { status: 404 },
      );
    }

    // Get or create the chat
    let chat = await HarassmentChat.findOne({ post: postId })
      .populate("participants", "name email role badges")
      .populate("messages.sender", "name email role badges");

    if (!chat) {
      // Return empty chat state
      return NextResponse.json({
        chat: null,
        members: await getHarassmentMembers(),
        postId,
      });
    }

    // Enrich messages with reply content
    const enrichedMessages = chat.messages.map((msg: any) => {
      const msgObj = msg.toObject ? msg.toObject() : msg;

      // Ensure seenBy exists (for older messages)
      if (!msgObj.seenBy) {
        msgObj.seenBy = [];
      }

      if (msgObj.replyTo) {
        const repliedMessage = chat!.messages.find(
          (m: any) => m._id.toString() === msgObj.replyTo?.toString(),
        );
        msgObj.replyToContent =
          repliedMessage?.content?.substring(0, 100) || "[Deleted]";
      }
      return msgObj;
    });

    return NextResponse.json({
      chat: {
        ...chat.toObject(),
        messages: enrichedMessages,
      },
      members: await getHarassmentMembers(),
      postId,
    });
  } catch (error) {
    console.error("Harassment chat GET error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// POST: Send a new message to the chat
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
    const { content, replyTo } = await req.json();

    if (!content || content.length > 1000) {
      return NextResponse.json(
        { error: "Invalid message content" },
        { status: 400 },
      );
    }

    // Verify the post exists and is a harassment post
    const post = await Post.findById(postId);
    if (!post || post.section !== "HARASSMENT") {
      return NextResponse.json(
        { error: "Post not found or not a harassment case" },
        { status: 404 },
      );
    }

    const senderId = session!.user.id;
    const senderName = session!.user.name || "Unknown";

    // Create message object
    const newMessage = {
      sender: senderId,
      content,
      replyTo: replyTo || null,
      seenBy: [{ userId: senderId, seenAt: new Date() }],
      createdAt: new Date(),
    };

    // Find or create chat and add message
    let chat = await HarassmentChat.findOneAndUpdate(
      { post: postId },
      {
        $push: { messages: newMessage },
        $addToSet: { participants: senderId },
      },
      { upsert: true, new: true },
    );

    // Get the newly added message (last in array)
    const addedMessage = chat.messages[chat.messages.length - 1];

    // Get replyToContent if this is a reply
    let replyToContent: string | null = null;
    if (replyTo) {
      const repliedMessage = chat.messages.find(
        (m: any) => m._id.toString() === replyTo.toString(),
      );
      replyToContent =
        repliedMessage?.content?.substring(0, 100) || "[Deleted]";
    }

    // Emit socket event for live update
    const io = (global as any).io;
    if (io) {
      const messageData = (addedMessage as any).toObject
        ? (addedMessage as any).toObject()
        : addedMessage;
      io.to(`harassment_chat_${postId}`).emit("new-harassment-message", {
        chatId: chat._id.toString(),
        postId,
        message: {
          ...messageData,
          senderName,
          senderRole: session!.user.role,
          replyToContent, // Include the reply preview
        },
      });
    }

    // Send notifications to all harassment-access members (except sender)
    const membersToNotify = await User.find({
      _id: { $ne: senderId },
      $or: [
        { role: { $in: ["SUPER_ADMIN", "OWNER"] } },
        { badges: "HARASSMENT_COMMITTEE" },
      ],
    }).select("_id");

    for (const member of membersToNotify) {
      await sendNotification(
        member._id.toString(),
        "HARASSMENT_CHAT",
        "New Chat Message",
        `${senderName} sent a message in a harassment case discussion.`,
        `/harassment?chat=${postId}`,
      );
    }

    return NextResponse.json({
      success: true,
      message: {
        ...((addedMessage as any).toObject
          ? (addedMessage as any).toObject()
          : addedMessage),
        senderName,
      },
    });
  } catch (error) {
    console.error("Harassment chat POST error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// Helper to get all members with harassment access
async function getHarassmentMembers() {
  const members = await User.find({
    $or: [
      { role: { $in: ["SUPER_ADMIN", "OWNER"] } },
      { badges: "HARASSMENT_COMMITTEE" },
    ],
  }).select("_id name email role badges");

  return members;
}
