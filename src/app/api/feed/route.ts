import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Post from "@/models/Post";
import User from "@/models/User";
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
    const search = searchParams.get("search");
    const author = searchParams.get("author");
    const statusParam = searchParams.get("status");
    const excludeHarassment = searchParams.get("excludeHarassment") === "true";
    const verifiedOnly = searchParams.get("verifiedOnly") === "true"; // ✅ NEW

    console.log(`[Feed API] Fetching page=${page}, section=${section}, time=${time}, excludeHarassment=${excludeHarassment}, search=${search}, author=${author}, status=${statusParam}, verifiedOnly=${verifiedOnly}`);

    const filter: Record<string, any> = {
      status: "APPROVED",
    };

    // VERIFIED ONLY FILTER
    if (verifiedOnly) {
      // Find all users who are verified (Faculty/Admin roles)
      // Note: We check specifically for high-level roles
      const verifiedUsers = await User.find({
        role: { $in: ["ADMIN", "SUPER_ADMIN", "OWNER"] }
      }).select("_id");
      
      const verifiedUserIds = verifiedUsers.map(u => u._id);
      
      // If filtering by specific author AND verifiedOnly, intersect them
      if (author) {
        if (verifiedUserIds.some(id => id.toString() === author)) {
          filter.author = author;
        } else {
          // If the requested author is not verified, return nothing
          return NextResponse.json({ posts: [], currentPage: page, totalPages: 0 });
        }
      } else {
        filter.author = { $in: verifiedUserIds };
      }
      console.log(`[Feed API] Filtering verified posts only (${verifiedUserIds.length} authors found)`);
    } else if (author) {
       // Regular author filter (existing logic)
       filter.author = author;
       if (statusParam && (statusParam === "PENDING" || statusParam === "REJECTED")) {
         if (!session || session.user.id !== author) {
            return NextResponse.json({ message: "Unauthorized to view these posts", posts: [] }, { status: 403 });
         }
         filter.status = statusParam;
       }
    } else {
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
