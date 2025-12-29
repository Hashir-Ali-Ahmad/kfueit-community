# Badge System Implementation Changelog

## Summary
Successfully implemented a comprehensive **Badge System** to separate "System Roles" (technical permissions) from "Academic/Social Identity" (titles and committee access).

## 1. Database Schema
*   **File:** `src/models/User.ts`
*   **Change:** Added `badges` array field.
*   **Enum:**
    *   `TEACHING_ASSISTANT`
    *   `VISITING_FACULTY`
    *   `LECTURER`
    *   `ASSISTANT_PROFESSOR`
    *   `PROFESSOR`
    *   `HOD`
    *   `HARASSMENT_COMMITTEE`

## 2. API Updates
*   **User Management (`/api/super-admin/users/[id]`):**
    *   Updated `PATCH` handler to accept `badges`.
    *   **Security Check:** Only the **OWNER** can assign/remove the `HARASSMENT_COMMITTEE` badge. Other badges can be assigned by Super Admins.
*   **Post Retrieval (`/api/posts` & `/api/posts/[id]`):**
    *   Updated `populate()` to include `badges` from the author record.

## 3. Authentication (NextAuth)
*   **File:** `src/lib/auth.ts`
*   **Change:** Updated `jwt` and `session` callbacks to persist `badges` in the user session. This allows client-side checks (e.g., `session.user.badges.includes(...)`).

## 4. Frontend - Badge Management
*   **New Component:** `src/components/super-admin/BadgeModal.tsx`
    *   A clean modal interface for toggling badges.
    *   Includes restricted logic (grays out "Harassment Committee" for non-owners).
*   **Integration:** `src/components/super-admin/UserRow.tsx`
    *   Added a new "Award" icon button to the actions column.
    *   Displays current badges as mini-tags under the user's email.

## 5. Frontend - Badge Display
*   **File:** `src/components/feed/PostCard.tsx`
*   **Change:** Badges now appear next to the Author's Name in the feed.
*   **Mapping:**
    *   `TEACHING_ASSISTANT` -> **TA**
    *   `PROFESSOR` -> **Professor**
    *   `HARASSMENT_COMMITTEE` -> **Committee**
    *   (and so on...)

## 6. Role & Permission Refinements (V3 Strategy)
*   **UI Renaming:** Standardized role labels across `UserRow`, `CreateUserForm`, and `Navbar`:
    *   `USER` -> **Student**
    *   `ADMIN` -> **Faculty**
    *   `MODERATOR` -> **Moderator**
    *   `SUPER_ADMIN` -> **Admin**
*   **Moderation Restrictions:**
    *   **Backend:** Updated `api/posts/[id]/route.ts` to prevent Faculty (`ADMIN`) from approving/rejecting/deleting posts.
    *   **Frontend:** Updated `ModerationTable.tsx` to hide action buttons for the Faculty role.
*   **Announcement Control:** Updated `api/posts/route.ts` to restrict Announcement creation to Faculty, Admins, Owner, or anyone holding an Academic Badge (TA, Lecturer, etc.).
*   **Proxy Security:** Updated `proxy.ts` (Middleware) to include `MODERATOR` in admin routes and properly handle `HARASSMENT_COMMITTEE` badge access.

## Completed "Next Steps"
*   ✅ **Renaming Roles in UI:** Fully integrated into the user management and navigation flows.
*   ✅ **Moderator Distinction:** Moderators now have clear responsibilities (Reviewing) distinct from Faculty (Trusted Voice).

