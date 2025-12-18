import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Post from "@/models/Post";

export async function GET(req: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(req.url);

    const page = Number(searchParams.get("page")) || 1;
    const limit = 6;
    const skip = (page - 1) * limit;

    const section = searchParams.get("section");
    const time = searchParams.get("time");

    const filter: Record<string, any> = {
      status: "APPROVED",
    };

    // SECTION FILTER
    if (section && section !== "ALL") {
      filter.section = section;
    }

    // Optionally exclude harassment from results (used by public feed)
    const excludeHarassment = searchParams.get("excludeHarassment") === "true";
    if (excludeHarassment) {
      filter.section = { $ne: "HARASSMENT" };
    }

    // TIME FILTER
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
        filter.createdAt = { $gte: fromDate };
      }
    }

    const posts = await Post.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("author", "name email role")
      .lean();

    const totalPosts = await Post.countDocuments(filter);

    return NextResponse.json({
      posts,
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
