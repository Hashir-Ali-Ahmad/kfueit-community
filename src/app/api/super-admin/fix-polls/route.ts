import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Post from "@/models/Post";
import { requireAuth } from "@/lib/reqAuth";

export async function GET(req: Request) {
  try {
    const session = await requireAuth();
    if (session.user.role !== "SUPER_ADMIN" && session.user.role !== "OWNER") {
        return NextResponse.json({ message: "Unauthorized" }, { status: 403 });
    }

    await connectDB();
    
    // Update all polls to have approvedAt = createdAt
    // We use an aggregation pipeline in updateMany to reference the createdAt field
    const result = await Post.updateMany(
      { type: "POLL" },
      [{ $set: { approvedAt: "$createdAt" } }]
    );

    return NextResponse.json({ 
        success: true, 
        message: `Processed polls. Matched: ${result.matchedCount}, Modified: ${result.modifiedCount}` 
    });
  } catch (error) {
    console.error("Fix polls error:", error);
    return NextResponse.json({ message: "Error", error: String(error) }, { status: 500 });
  }
}
