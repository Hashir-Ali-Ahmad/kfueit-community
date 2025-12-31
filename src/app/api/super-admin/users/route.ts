import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { requireSuperAdmin } from "@/lib/requireSuperAdmin";
import { success, error } from "@/lib/apiResponse";

// GET — List users with search and role filter
export async function GET(req: Request) {
  try {
    await requireSuperAdmin();
    await connectDB();

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search");
    const role = searchParams.get("role");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const skip = (page - 1) * limit;

    const query: any = {};

    // Search by name or email or badge
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { badges: { $elemMatch: { $regex: search, $options: "i" } } },
      ];
    }

    // Filter by role
    if (role && role !== "ALL") {
      query.role = role;
    }

    const totalUsers = await User.countDocuments(query);
    const totalPages = Math.ceil(totalUsers / limit);

    const users = await User.find(query)
      .select("-__v")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("createdBy", "name email");

    return success({
      users,
      pagination: {
        totalUsers,
        totalPages,
        currentPage: page,
        limit
      }
    });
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

    if (name.trim().length < 3) {
      return error("Name must be at least 3 characters long");
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail.endsWith("@gmail.com") && !normalizedEmail.endsWith("@kfueit.edu.pk")) {
      return error("Email must end with @gmail.com or @kfueit.edu.pk");
    }

    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      return error("User already exists");
    }

    if (role === "SUPER_ADMIN" && session.user.role !== "OWNER") {
        return error("Only Owner can create Super Admins", 403);
    }

    const user = await User.create({
      name,
      email,
      role,
      createdBy: session.user.id,
    });

    const io = (global as any).io;
    if (io) {
      io.emit("new-user");
    }

    return success(user, 201);
  } catch {
    return error("Unauthorized", 401);
  }
}
