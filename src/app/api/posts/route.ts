import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Post from "@/models/Post";
import User from "@/models/User";
import { requireAuth } from "@/lib/reqAuth";

export async function GET(req: Request) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const pending = searchParams.get("pending");
    const status = searchParams.get("status");
    const section = searchParams.get("section");
    const excludeSection = searchParams.get("excludeSection");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const skip = (page - 1) * limit;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const query: any = {};
    
    // Support both legacy 'pending' param and new 'status' param
    if (pending === "true") {
      query.status = "PENDING";
    } else if (status && status !== "ALL") {
      query.status = status;
    }

    // Add section filter for category
    if (section && section !== "ALL") {
      query.section = section;
    } else if (excludeSection) {
      const exclusions = excludeSection.split(",");
      query.section = { $nin: exclusions };
    }

    const totalPosts = await Post.countDocuments(query);
    const totalPages = Math.ceil(totalPosts / limit);

    const posts = await Post.find(query)
      .populate("author", "name email badges")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Map author data to top level for easier access
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mappedPosts = posts.map((post: Record<string, any>) => ({
      ...post,
      authorName: post.author?.name || "Anonymous",
      authorEmail: post.author?.email || "N/A",
      authorBadges: post.author?.badges || [],
    }));

    return NextResponse.json({ 
      data: mappedPosts, 
      success: true,
      pagination: {
        totalPosts,
        totalPages,
        currentPage: page,
        limit
      }
    });
  } catch (error) {
    console.error("Post fetch error:", error);
    return NextResponse.json({ message: "Server error", data: [] }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    await connectDB();

    const { content, category, type, pollOptions } = await req.json();

    if (!content || content.length > 1500) {
      return NextResponse.json({ message: "Max Length 1500 Characters" }, { status: 400 });
    }

    const user = await User.findById(session.user.id);

    // Only Faculty, Admins, Owner or users with academic badges can create announcement posts
    const academicBadges = ["TEACHING_ASSISTANT", "VISITING_FACULTY", "LECTURER", "ASSISTANT_PROFESSOR", "PROFESSOR", "HOD"];
    const hasAcademicBadge = session.user.badges?.some((b: string) => academicBadges.includes(b));
    const canCreateAnnouncement = ["ADMIN", "SUPER_ADMIN", "OWNER"].includes(session.user.role!) || hasAcademicBadge;

    if (category === "ANNOUNCEMENT" && !canCreateAnnouncement) {
      return NextResponse.json(
        { message: "Only Faculty and Admins can create announcement posts" },
        { status: 403 }
      );
    }

    // Prepare Poll Options
    let formattedPollOptions: { text: string; voteCount: number }[] = [];
    if (type === "POLL") {
      // 🔒 POLL RESTRICTION: Only SUPER_ADMIN and OWNER can create polls
      if (session.user.role !== "SUPER_ADMIN" && session.user.role !== "OWNER") {
        return NextResponse.json(
          { message: "Only Super Admins can create polls" },
          { status: 403 }
        );
      }

      if (!pollOptions || !Array.isArray(pollOptions) || pollOptions.length < 2) {
        return NextResponse.json({ message: "Poll must have at least 2 options" }, { status: 400 });
      }
      formattedPollOptions = pollOptions.map((text: string) => ({ text, voteCount: 0 }));
    }

    const now = new Date();
    // Only Super Admin and Owner get auto-approved
    const isPrivileged = ["SUPER_ADMIN", "OWNER"].includes(session.user.role!);
    const isPoll = type === "POLL";

    // NORMAL POSTS
    const post = await Post.create({
      content,
      section: isPoll ? "POLL" : category, // Force "POLL" section for polls
      author: user._id,
      isAnonymous: false,
      type: type || "TEXT",
      status: (isPoll || isPrivileged) ? "APPROVED" : "PENDING", // Auto-approve polls and Faculty/Admin posts
      approvedAt: (isPoll || isPrivileged) ? now : null, // Auto-timestamp
      createdAt: now,
      pollOptions: formattedPollOptions,
    });

    return NextResponse.json({ success: true, data: post });
  } catch (error) {
    console.error("Post creation error:", error);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
