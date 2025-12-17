import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { requireSuperAdmin } from "@/lib/requireSuperAdmin";
import { success, error } from "@/lib/apiResponse";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdmin();
    await connectDB();

    const { id } = await params;
    const body = await req.json();
    const { role, status } = body;

    console.log("Updating user:", id, { role, status });

    const updateData: any = {};
    if (role) updateData.role = role;
    if (status) updateData.status = status;

    const user = await User.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );

    if (!user) {
      console.error("User not found for ID:", id);
      return error("User not found", 404);
    }

    return success(user);
  } catch (err: any) {
    console.error("PATCH error:", err);
    return error(err.message || "Unauthorized", 401);
  }
}
