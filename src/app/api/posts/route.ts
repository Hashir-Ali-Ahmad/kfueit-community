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

    const query: Record<string, string> = {};
    
    // Support both legacy 'pending' param and new 'status' param
    if (pending === "true") {
      query.status = "PENDING";
    } else if (status && status !== "ALL") {
      query.status = status;
    }

    // Add section filter for category
    if (section && section !== "ALL") {
      query.section = section;
    }

    const posts = await Post.find(query)
      .populate("author", "name email")
      .sort({ createdAt: -1 })
      .lean();

    // Map author data to top level for easier access
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mappedPosts = posts.map((post: Record<string, any>) => ({
      ...post,
      authorName: post.author?.name || "Anonymous",
      authorEmail: post.author?.email || "N/A",
    }));

    return NextResponse.json({ data: mappedPosts, success: true });
  } catch (error) {
    console.error("Post fetch error:", error);
    return NextResponse.json({ message: "Server error", data: [] }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    await connectDB();

    const { content, category } = await req.json();

    if (!content || content.length > 1500) {
      return NextResponse.json({ message: "Max Length 1500 Characters" }, { status: 400 });
    }

    const user = await User.findById(session.user.id);

    // Only admins and super-admins can create announcement posts
    if (category === "ANNOUNCEMENT" && session.user.role === "USER") {
      return NextResponse.json(
        { message: "Only admins can create announcement posts" },
        { status: 403 }
      );
    }

    // 🚨 HARASSMENT RULE
    // if (category === "HARASSMENT") {
    //   if (user.gender !== "FEMALE") {
    //     return NextResponse.json(
    //       { message: "Only female users allowed" },
    //       { status: 403 }
    //     );
    //   }

    //   const post = await Post.create({
    //     content,
    //     section: category,
    //     isAnonymous: true,
    //   });

    //   return NextResponse.json({ success: true, data: post });
    // }

    // NORMAL POSTS
    const post = await Post.create({
      content,
      section: category,
      author: user._id,
      isAnonymous: false,
    });

    return NextResponse.json({ success: true, data: post });
  } catch (error) {
    console.error("Post creation error:", error);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
