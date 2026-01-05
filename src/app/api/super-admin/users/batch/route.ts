import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { requireAuth } from "@/lib/reqAuth";

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    const currentUserRole = session.user.role;

    // Only SUPER_ADMIN and OWNER can access this
    if (currentUserRole !== "SUPER_ADMIN" && currentUserRole !== "OWNER") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    await connectDB();
    const { userIds, action, value } = await req.json();

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json({ message: "No users selected" }, { status: 400 });
    }

    if (!["DELETE", "UPDATE_ROLE", "UPDATE_STATUS", "ADD_BADGES", "REMOVE_BADGES"].includes(action)) {
      return NextResponse.json({ message: "Invalid action" }, { status: 400 });
    }

    if ((action === "UPDATE_ROLE" || action === "UPDATE_STATUS" || action === "ADD_BADGES" || action === "REMOVE_BADGES") && !value) {
      return NextResponse.json({ message: "Value required for update" }, { status: 400 });
    }

    // 🔒 PERMISSION FILTERS
    // 1. Cannot act on Self
    let query: any = { _id: { $in: userIds, $ne: session.user.id } };

    // 2. Cannot act on OWNER (unless you are Owner, but Owner ID check above covers self-owner)
    // Actually, if I am Owner, I can act on other users. But I cannot act on another Owner if they existed (unlikely, usually 1 owner).
    // But critically: SUPER_ADMIN cannot act on OWNER or other SUPER_ADMINs.
    
    if (currentUserRole === "SUPER_ADMIN") {
        query.role = { $nin: ["OWNER", "SUPER_ADMIN"] };
    } else if (currentUserRole === "OWNER") {
        // Owner can act on anyone (except self, handled above)
        // But strictly, nobody should be able to delete/modify the Owner account externally.
        // We already exclude self.
        query.role = { $ne: "OWNER" }; // Safety: cannot affect other Owners if any
    }

    const io = (global as any).io;

    if (action === "DELETE") {
      const result = await User.deleteMany(query);
      
      if (io) {
        // Emit a bulk event to force refresh
        io.emit("bulk-users-updated", { action: "DELETE", count: result.deletedCount });
      }

      return NextResponse.json({ 
        success: true, 
        message: `Deleted ${result.deletedCount} users`,
        affectedCount: result.deletedCount
      });

    } else if (action === "UPDATE_STATUS") {
      // value should be "ACTIVE" or "BLOCKED"
      if (!["ACTIVE", "BLOCKED"].includes(value)) {
          return NextResponse.json({ message: "Invalid status value" }, { status: 400 });
      }

      const result = await User.updateMany(query, { status: value });

      if (io) {
         io.emit("bulk-users-updated", { action: "UPDATE_STATUS", count: result.modifiedCount });
      }

      return NextResponse.json({
        success: true,
        message: `Updated status for ${result.modifiedCount} users`,
        affectedCount: result.modifiedCount
      });

    } else if (action === "UPDATE_ROLE") {
      // value should be a valid role
      const validRoles = ["USER", "ADMIN", "MODERATOR", "SUPER_ADMIN"];
      // Note: Only OWNER can promote to SUPER_ADMIN or OWNER?
      // Check logic from UserRow: "Only Owner can promote to this role" (Super Admin)
      
      if (!validRoles.includes(value)) {
           // Maybe they tried to set OWNER? Not allowed via bulk usually.
           return NextResponse.json({ message: "Invalid role value" }, { status: 400 });
      }

      if (value === "SUPER_ADMIN" && currentUserRole !== "OWNER") {
           return NextResponse.json({ message: "Only Owner can promote to Super Admin" }, { status: 403 });
      }

      const result = await User.updateMany(query, { role: value });

      if (io) {
         io.emit("bulk-users-updated", { action: "UPDATE_ROLE", count: result.modifiedCount });
      }

      return NextResponse.json({
        success: true,
        message: `Updated role for ${result.modifiedCount} users`,
        affectedCount: result.modifiedCount
      });
    } else if (action === "ADD_BADGES" || action === "REMOVE_BADGES") {
       // Validate Badges
       const validBadges = [
        "TEACHING_ASSISTANT",
        "VISITING_FACULTY",
        "LECTURER",
        "ASSISTANT_PROFESSOR",
        "PROFESSOR",
        "HOD",
        "HARASSMENT_COMMITTEE",
       ];

       const badgesToProcess = Array.isArray(value) ? value : [value];
       const isValid = badgesToProcess.every(b => validBadges.includes(b));

       if (!isValid) {
          return NextResponse.json({ message: "Invalid badge provided" }, { status: 400 });
       }

       // For REMOVE_BADGES, we can still use updateMany as it just removes items
       if (action === "REMOVE_BADGES") {
          const updateOp = { $pull: { badges: { $in: badgesToProcess } } };
          const result = await User.updateMany(query, updateOp);
          
          if (io) {
            io.emit("bulk-users-updated", { action, count: result.modifiedCount });
          }

          return NextResponse.json({
            success: true,
            message: `Removed badges for ${result.modifiedCount} users`,
            affectedCount: result.modifiedCount
          });
       }

       // For ADD_BADGES, we need to enforce the limit (Max 2, preserve HC)
       // We must fetch users, calculate new badges, and bulkWrite updates
       const usersToUpdate = await User.find(query).select("_id badges");
       
       if (usersToUpdate.length === 0) {
           return NextResponse.json({ success: true, message: "No users to update", affectedCount: 0 });
       }

       const bulkOps = usersToUpdate.map((u) => {
           let currentBadges = Array.isArray(u.badges) ? [...u.badges] : [];
           
           // Add new badges (Set for uniqueness)
           const merged = new Set([...currentBadges, ...badgesToProcess]);
           let resultBadges = Array.from(merged);

           // Enforce Limit Logic
           if (resultBadges.length > 2) {
               if (resultBadges.includes("HARASSMENT_COMMITTEE")) {
                   // Keep HC, and keep the LAST (newest/added) non-HC badges to fill up to 2 (total 3? No, limit is usually 2 TOTAL unless HC is special?)
                   // BadgeModal logic: "Enforce max 2". If HC exists, it seems to imply HC takes one slot, so 1 other slot?
                   // Re-reading BadgeModal:
                   // "if (newSelection.length > 2) ... remove the first badge that isn't HC"
                   // This implies the length stays at 2? Or does it allow 2 + HC?
                   // The check `newSelection.length > 2` triggers removal. So the target size is 2.
                   
                   // Strategy: Filter out HC, take the last 1 (or 0 if none), then add HC back?
                   // No, if I have [A, B] and add HC -> [A, B, HC] (size 3) -> Remove A -> [B, HC]. Size 2.
                   // If I have [A, HC] and add B -> [A, HC, B] -> Remove A -> [HC, B]. Size 2.
                   
                   const hasHC = true;
                   const others = resultBadges.filter(b => b !== "HARASSMENT_COMMITTEE");
                   
                   // We want total size 2. HC takes 1. So others take 1.
                   // We take the LAST one from others (most recently added/existing).
                   const keptOthers = others.slice(-1); 
                   
                   resultBadges = [...keptOthers, "HARASSMENT_COMMITTEE"];
               } else {
                   // Simple: take last 2
                   resultBadges = resultBadges.slice(-2);
               }
           }

           return {
               updateOne: {
                   filter: { _id: u._id },
                   update: { $set: { badges: resultBadges } }
               }
           };
       });

       if (bulkOps.length > 0) {
           await User.bulkWrite(bulkOps);
       }

       if (io) {
          io.emit("bulk-users-updated", { action, count: usersToUpdate.length });
       }

       return NextResponse.json({
         success: true,
         message: `Added badges for ${usersToUpdate.length} users`,
         affectedCount: usersToUpdate.length
       });
    }

  } catch (error) {
    console.error("Batch user action error:", error);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
