import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Post from "@/models/Post";
import PollVote from "@/models/PollVote";
import { requireAuth } from "@/lib/reqAuth";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    await connectDB();
    const { id } = await params;
    const { optionIndex } = await req.json();

    if (typeof optionIndex !== "number") {
      return NextResponse.json({ error: "Invalid option index" }, { status: 400 });
    }

    const post = await Post.findById(id);
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    if (post.type !== "POLL") {
      return NextResponse.json({ error: "This post is not a poll" }, { status: 400 });
    }

    if (optionIndex < 0 || optionIndex >= post.pollOptions.length) {
      return NextResponse.json({ error: "Invalid option index" }, { status: 400 });
    }

    // Check if user already voted
    const existingVote = await PollVote.findOne({
      user: session.user.id,
      post: id,
    });

    if (existingVote) {
      return NextResponse.json({ error: "You have already voted" }, { status: 400 });
    }

    // Create vote
    await PollVote.create({
      user: session.user.id,
      post: id,
      optionIndex,
    });

    // Increment vote count atomically
    const updatedPost = await Post.findByIdAndUpdate(
      id,
      {
        $inc: { [`pollOptions.${optionIndex}.voteCount`]: 1 },
      },
      { new: true }
    );

    return NextResponse.json({
      success: true,
      data: updatedPost,
      votedOption: optionIndex,
    });
  } catch (error) {
    console.error("Vote error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
