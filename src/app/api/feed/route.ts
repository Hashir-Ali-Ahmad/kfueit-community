import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Post from "@/models/Post";
import { getAuthSession } from "@/lib/session";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const session = await getAuthSession();

    const { searchParams } = new URL(req.url);

    const page = Number(searchParams.get("page")) || 1;
    const limit = 15;
    const skip = (page - 1) * limit;

    const section = searchParams.get("section");
    const time = searchParams.get("time");
    const search = searchParams.get("search"); // 🔍 NEW
    const author = searchParams.get("author"); // 👤 NEW: Filter by author ID
    const statusParam = searchParams.get("status"); // 🆕 STATUS FILTER
    const excludeHarassment = searchParams.get("excludeHarassment") === "true";

    console.log(`[Feed API] Fetching page=${page}, section=${section}, time=${time}, excludeHarassment=${excludeHarassment}, search=${search}, author=${author}, status=${statusParam}`);

    const filter: Record<string, any> = {
      status: "APPROVED",
    };

    // AUTHOR FILTER & STATUS PERMISSION CHECK
    if (author) {
      filter.author = author;
      
      // If requesting pending/rejected posts, verify the user is requesting their own data
      if (statusParam && (statusParam === "PENDING" || statusParam === "REJECTED")) {
        if (!session || session.user.id !== author) {
           return NextResponse.json({ message: "Unauthorized to view these posts", posts: [] }, { status: 403 });
        }
        filter.status = statusParam;
      }
      console.log(`[Feed API] Filtering by author ${author} with status ${filter.status}`);
    } else {
       // If no author specified, enforce APPROVED only (public feed)
       filter.status = "APPROVED";
    }

    // SEARCH FILTER
    if (search) {
      filter.content = { $regex: search, $options: "i" }; // Case-insensitive search
      console.log(`[Feed API] Searching for "${search}"`);
    }

    // SECTION FILTER
    if (section === "HARASSMENT") {
       const isCommittee = (session?.user as any)?.badges?.includes("HARASSMENT_COMMITTEE");
       const isOwnerOrSuper = session?.user?.role === "SUPER_ADMIN" || session?.user?.role === "OWNER";
       if (!isCommittee && !isOwnerOrSuper) {
           return NextResponse.json({ message: "Unauthorized", posts: [] }, { status: 403 });
       }
       // Only show APPROVED harassment posts
       filter.status = "APPROVED";
       filter.section = "HARASSMENT";
    } else if (excludeHarassment) {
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
      .sort({ isPinned: -1, pinnedAt: -1, approvedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("author", "name email role badges")
      .lean();

    // Check likes & poll votes for current user
    let postsWithUserData = posts;
    if (session?.user?.id) {
      postsWithUserData = posts.map((post: any) => {
        const userId = session.user.id;
        
        // Check embedded reactions
        const isLiked = post.reactions?.some((r: any) => r.user.toString() === userId);
        
        // Check embedded votes
        const userVote = post.votes?.find((v: any) => v.user.toString() === userId);
        
        // Clean up response: remove heavy arrays and sensitive author object
        const { reactions, votes, author, ...cleanPost } = post;
        
        return {
          ...cleanPost,
          authorName: post.isAnonymous ? "Anonymous" : (post.author?.name || "Anonymous"),
          authorEmail: post.isAnonymous ? "N/A" : (post.author?.email || "N/A"),
          authorBadges: post.isAnonymous ? [] : (post.author?.badges || []),
          isLiked: !!isLiked,
          hasVoted: !!userVote,
          votedOption: userVote ? userVote.optionIndex : null,
        };
      });
    } else {
      postsWithUserData = posts.map((post: any) => {
         const { reactions, votes, author, ...cleanPost } = post;
         return {
          ...cleanPost,
          authorName: post.isAnonymous ? "Anonymous" : (post.author?.name || "Anonymous"),
          authorEmail: post.isAnonymous ? "N/A" : (post.author?.email || "N/A"),
          authorBadges: post.isAnonymous ? [] : (post.author?.badges || []),
          isLiked: false,
          hasVoted: false,
          votedOption: null,
        };
      });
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
