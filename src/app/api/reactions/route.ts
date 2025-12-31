import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Post from "@/models/Post";
import { getAuthSession } from "@/lib/session";

export async function GET(req: NextRequest) {
  try {
    const session = await getAuthSession();

    // If not authenticated, return not liked
    if (!session?.user?.id) {
      return NextResponse.json({ liked: false });
    }

    const { searchParams } = new URL(req.url);
    const postId = searchParams.get("postId");

    if (!postId) {
      return NextResponse.json(
        { error: "postId is required" },
        { status: 400 }
      );
    }

    await connectDB();

    const post = await Post.findOne({
      _id: postId,
      "reactions.user": session.user.id
    });

    return NextResponse.json({ liked: !!post });
  } catch (error) {
    console.error("Error in reactions GET route:", error);
    return NextResponse.json({ liked: false });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthSession();

    if (!session?.user?.id) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { postId } = await req.json();

    if (!postId) {
      return NextResponse.json(
        { error: "postId is required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Check if user already liked this post (check embedded array)
    const post = await Post.findOne({
      _id: postId,
      "reactions.user": session.user.id,
    });

    // ❤️ REMOVE HEART
    if (post) {
      const updatedPost = await Post.findByIdAndUpdate(postId, {
        $pull: { reactions: { user: session.user.id } },
        $inc: { heartCount: -1 },
      }, { new: true, timestamps: false });

      const io = (global as any).io;
      if (io) {
        io.emit("reaction-updated", {
          postId,
          heartCount: updatedPost.heartCount,
        });
      }

      return NextResponse.json({ liked: false, newHeartCount: updatedPost.heartCount });
    }

    // ❤️ ADD HEART
    const updatedPost = await Post.findByIdAndUpdate(postId, {
      $push: { reactions: { user: session.user.id } },
      $inc: { heartCount: 1 },
    }, { new: true, timestamps: false });

    const io = (global as any).io;
    if (io) {
      io.emit("reaction-updated", {
        postId,
        heartCount: updatedPost.heartCount,
      });
    }

    return NextResponse.json({ liked: true, newHeartCount: updatedPost.heartCount });
  } catch (error) {
    console.error("Error in reactions POST route:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}