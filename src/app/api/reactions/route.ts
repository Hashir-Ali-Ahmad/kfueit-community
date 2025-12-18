import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Reaction from "@/models/Reaction";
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

    const reaction = await Reaction.findOne({
      user: session.user.id,
      post: postId,
    });

    return NextResponse.json({ liked: !!reaction });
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

    // Check if user already liked this post
    const existingReaction = await Reaction.findOne({
      user: session.user.id,
      post: postId,
    });

    // ❤️ REMOVE HEART
    if (existingReaction) {
      await Reaction.deleteOne({ _id: existingReaction._id });

      await Post.findByIdAndUpdate(postId, {
        $inc: { heartCount: -1 },
      });

      return NextResponse.json({ liked: false });
    }

    // ❤️ ADD HEART
    await Reaction.create({
      user: session.user.id,
      post: postId,
    });

    await Post.findByIdAndUpdate(postId, {
      $inc: { heartCount: 1 },
    });

    return NextResponse.json({ liked: true });
  } catch (error) {
    console.error("Error in reactions POST route:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}