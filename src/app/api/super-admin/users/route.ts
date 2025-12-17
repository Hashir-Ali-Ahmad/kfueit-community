import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { requireSuperAdmin } from "@/lib/requireSuperAdmin";
import { success, error } from "@/lib/apiResponse";

// GET — List users
export async function GET() {
  try {
    await requireSuperAdmin();
    await connectDB();

    const users = await User.find()
      .select("-__v")
      .sort({ createdAt: -1 })
      .populate("createdBy", "name email");

    return success(users);
  } catch {
    return error("Unauthorized", 401);
  }
}

// POST — Create user
export async function POST(req: Request) {
  try {
    const session = await requireSuperAdmin();
    await connectDB();

    const { name, email, role } = await req.json();

    if (!name || !email || !role) {
      return error("All fields are required");
    }

    const exists = await User.findOne({ email });
    if (exists) {
      return error("User already exists");
    }

    const user = await User.create({
      name,
      email,
      role,
      createdBy: session.user.id,
    });

    return success(user, 201);
  } catch {
    return error("Unauthorized", 401);
  }
}
