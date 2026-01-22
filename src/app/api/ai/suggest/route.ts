import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAISuggestions } from "@/lib/aiService";

// Simple in-memory rate limiting for demonstration
// In production, use Redis or a similar store
const rateLimitMap = new Map<string, { count: number; lastReset: number }>();
const RATE_LIMIT = 15; // 15 requests per minute
const WINDOW_SIZE = 60 * 1000; // 1 minute

function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const userRate = rateLimitMap.get(userId) || { count: 0, lastReset: now };

  if (now - userRate.lastReset > WINDOW_SIZE) {
    userRate.count = 1;
    userRate.lastReset = now;
    rateLimitMap.set(userId, userRate);
    return false;
  }

  if (userRate.count >= RATE_LIMIT) {
    return true;
  }

  userRate.count += 1;
  rateLimitMap.set(userId, userRate);
  return false;
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { content, mode, category } = await req.json();
    if (!content) {
      return NextResponse.json(
        { message: "Content is required" },
        { status: 400 },
      );
    }

    // Rate limiting
    const userId = session.user.id || (session.user as any).email;
    if (isRateLimited(userId)) {
      return NextResponse.json(
        { message: "Too many requests. Please wait a minute." },
        { status: 429 },
      );
    }

    const suggestions = await getAISuggestions(content, mode, category);
    return NextResponse.json(suggestions);
  } catch (error) {
    console.error("AI Route Error:", error);
    return NextResponse.json(
      { message: "Internal Server Error" },
      { status: 500 },
    );
  }
}
