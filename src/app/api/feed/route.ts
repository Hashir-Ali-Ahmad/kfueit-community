import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Post from "@/models/Post";
import Reaction from "@/models/Reaction";
import PollVote from "@/models/PollVote";
import { getAuthSession } from "@/lib/session";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const session = await getAuthSession();

    const { searchParams } = new URL(req.url);

    const page = Number(searchParams.get("page")) || 1;
    const limit = 6;
    const skip = (page - 1) * limit;

    const section = searchParams.get("section");
    const time = searchParams.get("time");
    const search = searchParams.get("search"); // 🔍 NEW
    const excludeHarassment = searchParams.get("excludeHarassment") === "true";

    console.log(`[Feed API] Fetching page=${page}, section=${section}, time=${time}, excludeHarassment=${excludeHarassment}, search=${search}`);

    const filter: Record<string, any> = {
      status: "APPROVED",
    };

    // SEARCH FILTER
    if (search) {
      filter.content = { $regex: search, $options: "i" }; // Case-insensitive search
      console.log(`[Feed API] Searching for "${search}"`);
    }

    // SECTION FILTER
    if (excludeHarassment) {
      // When excluding harassment, show all sections except HARASSMENT
      filter.section = { $ne: "HARASSMENT" };
      console.log(`[Feed API] Excluding harassment - filter.section = { $ne: "HARASSMENT" }`);
    } else if (section && section !== "ALL") {
      // When a specific section is selected, show only that section
      filter.section = section;
      console.log(`[Feed API] Filtering by section ${section}`);
    }

    // TIME FILTER - Use approvedAt instead of createdAt
    if (time && time !== "ALL") {
      const now = new Date();
      let fromDate: Date | null = null;

      if (time === "TODAY") {
        fromDate = new Date();
        fromDate.setHours(0, 0, 0, 0);
      }

      if (time === "WEEK") {
        fromDate = new Date();
        fromDate.setDate(fromDate.getDate() - 7);
      }

      if (time === "MONTH") {
        fromDate = new Date();
        fromDate.setMonth(fromDate.getMonth() - 1);
      }

      if (fromDate) {
        filter.approvedAt = { $gte: fromDate };
      }
    }

    const posts = await Post.find(filter)
      .sort({ isPinned: -1, approvedAt: -1, updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("author", "name email role")
      .lean();

    // Check likes & poll votes for current user
    let postsWithUserData = posts;
    if (session?.user?.id) {
      const postIds = posts.map((p) => p._id);
      
      const [userReactions, userPollVotes] = await Promise.all([
        Reaction.find({ user: session.user.id, post: { $in: postIds } }).select("post"),
        PollVote.find({ user: session.user.id, post: { $in: postIds } }).select("post optionIndex")
      ]);

      const likedPostIds = new Set(userReactions.map((r) => r.post.toString()));
      const pollVoteMap = new Map(userPollVotes.map((v) => [v.post.toString(), v.optionIndex]));

      postsWithUserData = posts.map((post) => ({
        ...post,
        isLiked: likedPostIds.has(post._id.toString()),
        hasVoted: pollVoteMap.has(post._id.toString()),
        votedOption: pollVoteMap.get(post._id.toString()),
      }));
    } else {
      postsWithUserData = posts.map((post) => ({
        ...post,
        isLiked: false,
        hasVoted: false,
        votedOption: null,
      }));
    }

    const totalPosts = await Post.countDocuments(filter);

    console.log(`[Feed API] Fetched ${posts.length} posts (${totalPosts} total matching filter), totalPages=${Math.ceil(totalPosts / limit)}`);
    console.log(`[Feed API] Posts sections: ${posts.map(p => p.section).join(", ")}`);

    return NextResponse.json({
      posts: postsWithUserData,
      currentPage: page,
      totalPages: Math.ceil(totalPosts / limit),
    });
  } catch (error) {
    console.error("Feed error:", error);
    return NextResponse.json(
      { message: "Server error", posts: [], totalPages: 0, error: String(error) },
      { status: 500 }
    );
  }
}
