import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

/**
 * @swagger
 * /api/auth/verify:
 *   get:
 *     summary: Verify user session is valid
 *     description: Check if the logged-in user still exists and is not blocked
 *     tags:
 *       - Auth
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User session is valid
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 valid:
 *                   type: boolean
 *       401:
 *         description: User not authenticated
 *       410:
 *         description: User account no longer exists or is blocked
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json(
        { valid: false, message: "Not authenticated" },
        { status: 401 }
      );
    }

    await connectDB();

    const user = await User.findOne({ email: session.user.email });

    // User doesn't exist or is blocked
    if (!user || user.status === "BLOCKED") {
      return NextResponse.json(
        { valid: false, message: "User account no longer exists or is blocked" },
        { status: 410 }
      );
    }

    return NextResponse.json({ valid: true, user: { id: user._id, email: user.email } });
  } catch (error) {
    console.error("Session verification error:", error);
    return NextResponse.json(
      { valid: false, message: "Server error" },
      { status: 500 }
    );
  }
}
