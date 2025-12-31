import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Post from "@/models/Post";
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

    // Check if user already voted (using embedded array)
    // We can do this efficiently in the query usually, but since we fetched 'post', let's check it.
    // However, 'post' might be large if many votes.
    // Better to use findOneAndUpdate with query condition.

    const alreadyVoted = await Post.findOne({
      _id: id,
      "votes.user": session.user.id
    });

    if (alreadyVoted) {
      return NextResponse.json({ error: "You have already voted" }, { status: 400 });
    }

    // Add vote and increment count atomically
    const updatedPost = await Post.findByIdAndUpdate(
      id,
      {
        $push: { votes: { user: session.user.id, optionIndex } },
        $inc: { [`pollOptions.${optionIndex}.voteCount`]: 1 },
      },
      { new: true, timestamps: false }
    );

    // --- SOCKET EMIT START ---
    const io = (global as any).io;
    if (io) {
      io.emit("poll-updated", {
        postId: id,
        pollOptions: updatedPost.pollOptions,
      });
    }
    // --- SOCKET EMIT END ---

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
