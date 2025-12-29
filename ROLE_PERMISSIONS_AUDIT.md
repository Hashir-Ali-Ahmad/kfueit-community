# Role Permissions Audit & Improvement Plan

## 1. Current State: "Who Can Do What?"

Based on the current codebase analysis, here is the breakdown of powers.

### 👑 OWNER
*   **Status:** The "God Mode" user.
*   **Exclusive Powers:**
    *   Create `SUPER_ADMIN` accounts.
    *   Promote users to `OWNER` (transfer ownership).
    *   Delete `SUPER_ADMIN` accounts.
    *   Cannot be deleted or banned by anyone.
*   **Shared Powers:** Everything listed below.

### ⚡ SUPER_ADMIN
*   **Status:** Technical & System Administrator.
*   **Exclusive Powers:**
    *   View/Manage `HARASSMENT` complaints.
    *   Create `POLL` posts.
    *   Create `ANNOUNCEMENT` posts (shared with Admin/Mod).
    *   Delete any user (except Owner/other Super Admins).
    *   Delete any post (including Harassment/Polls).
    *   Pin/Unpin posts (Feed management).
*   **Limitation:** Cannot modify/delete Owner or other Super Admins.

### 🛡️ ADMIN
*   **Status:** Community Manager.
*   **Current Powers:**
    *   Create `ANNOUNCEMENT` posts.
    *   View/Approve/Reject `LOST_FOUND`, `HELP_AND_SUPPORT` posts.
    *   **Delete** `LOST_FOUND`, `HELP_AND_SUPPORT` posts.
    *   **Pin/Unpin** posts.
    *   Access Moderation Dashboard.
    *   **Cannot** see Harassment complaints.
    *   **Cannot** ban users (technically restricted in UI, though logic suggests they manage content, not users).

### ⚖️ MODERATOR (New)
*   **Status:** Content Filter.
*   **Current Powers:**
    *   Create `ANNOUNCEMENT` posts.
    *   View/Approve/Reject `LOST_FOUND`, `HELP_AND_SUPPORT` posts.
    *   **Delete** `LOST_FOUND`, `HELP_AND_SUPPORT` posts.
    *   **Pin/Unpin** posts.
    *   Access Moderation Dashboard.

---

## 2. The Problem: "Admin vs. Moderator" Identity Crisis

You correctly pointed out that **Admin and Moderator currently have almost identical powers.** They both manage content in the exact same sections (`LOST_FOUND`, `HELP_AND_SUPPORT`).

**The current redundancy:**
*   Both can pin.
*   Both can delete.
*   Both can approve.
*   Both view the same dashboard.

There is no hierarchy. An Admin cannot manage a Moderator.

---

## 3. Recommended Changes: Creating a Real Hierarchy

To make these roles distinct and meaningful, we should apply a **"Manager vs. Worker"** philosophy.

### Proposal A: The "User Manager" Distinction (Admin Power Up)
Give **Admins** power over **Users**, while **Moderators** only have power over **Content**.

| Feature | ⚖️ Moderator | 🛡️ Admin |
| :--- | :--- | :--- |
| **Approve/Reject Posts** | ✅ Yes | ✅ Yes |
| **Delete Posts** | ❌ **No** (Hide only) | ✅ Yes (Delete permanently) |
| **Pin Posts** | ❌ **No** | ✅ Yes |
| **Ban/Block Users** | ❌ **No** | ✅ **Yes** (Can ban Users/Mods) |
| **Create Announcements** | ❌ **No** | ✅ Yes |
| **View Harassment** | ❌ No | ❌ No (Keep Super Admin only) |

**Why this works:**
1.  **Moderators** become the "frontline." They clear the queue (Approve/Reject). If they see something terrible, they "Reject" it (which hides it). They don't need to permanently delete data.
2.  **Admins** become the "Managers." They deal with *people*. If a Moderator rejects 10 posts from the same spammer, the Admin steps in to **Ban** that user. Admin also curates the feed (Pinning) and makes official Announcements.

### Proposal B: The "Category" Distinction
Separate duties by *sensitivity*.

*   **Moderator:** Handles `LOST_FOUND` and `HELP_AND_SUPPORT` (Low risk).
*   **Admin:** Handles `ANNOUNCEMENTS`, `POLLS` (if opened up), and maybe first-triage on `HARASSMENT` (High risk).

---

## 4. Action Plan (If you agree with Proposal A)

1.  **Strip "Delete" from Moderator:** Update `DELETE` API to return 403 for Moderators.
2.  **Strip "Pin" from Moderator:** Update `PIN` API to return 403 for Moderators.
3.  **Strip "Announcement" from Moderator:** Update `create-post` logic.
4.  **Grant "Ban User" to Admin:** Update `UserRow` to allow Admins to toggle status of `USER` and `MODERATOR` roles.

This creates a clear career path:
`User` -> `Moderator` (Content cleaner) -> `Admin` (User manager) -> `Super Admin` (System owner).
