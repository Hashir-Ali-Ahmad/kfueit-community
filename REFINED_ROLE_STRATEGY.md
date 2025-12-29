# Refined Role & Badge Strategy Proposal v3

## 1. Core Philosophy: Identity vs. Responsibility

We are separating **System Roles** (what you can *do* technically) from **Academic Badges** (who you *are*).

*   **Roles** control the buttons you see (Approve, Delete, Ban).
*   **Badges** control your social credibility and access to sensitive committees.

---

## 2. Renamed System Roles (Technical Permissions)

These roles determine "Power" on the platform.

| Current Name | **New Name** | Description & Powers |
| :--- | :--- | :--- |
| `USER` | **STUDENT** | **The Standard User.**<br>• Can create posts (Status: `PENDING`).<br>• Can vote and comment.<br>• Cannot approve/delete anything. |
| `ADMIN` | **FACULTY** | **The Trusted Voice.**<br>• Can create posts (Status: `APPROVED` automatically).<br>• **Cannot** approve/reject other students' posts (prevents bias).<br>• **Cannot** ban users. |
| `MODERATOR` | **MODERATOR** | **The Gatekeeper.**<br>• **Primary Job:** Reviewing `PENDING` posts.<br>• Can Approve/Reject posts.<br>• Can Delete posts.<br>• **Cannot** create "Official" Faculty posts (unless they also hold a badge). |
| `SUPER_ADMIN` | **ADMIN** | **The System Manager.**<br>• Full control over users (Ban/Unban).<br>• Manage Badges (Promote Student to TA, Faculty to HoD).<br>• Site Configuration. |
| `OWNER` | **OWNER** | **The Creator.**<br>• Ultimate control. |

---

## 3. The Badge System (Identity & Special Access)

We will add a `badges` array to the User model. A user can have **multiple** badges.

### A. Academic Badges (Display Titles)
These appear next to the username.
1.  `TEACHING_ASSISTANT`
2.  `VISITING_FACULTY`
3.  `LECTURER`
4.  `ASSISTANT_PROFESSOR`
5.  `PROFESSOR`
6.  `HOD`

### B. Access Badges (Functional Permissions)
7.  `HARASSMENT_COMMITTEE` (Grants access to `/harassment`)

---

## 4. Badge Management Plan

### Who can give badges?
*   **OWNER:** Can assign ANY badge to ANYONE.
*   **ADMIN (Super Admin):** Can assign all badges *except* `HARASSMENT_COMMITTEE` (unless specifically authorized, but usually Admin manages this).
    *   *Refinement:* It's safer if only **OWNER** assigns the `HARASSMENT_COMMITTEE` badge to ensure privacy, OR trusted Admins.

### Where do we manage them?
We do **not** need a new page. We will enhance the existing **Super Admin Dashboard**.

#### UI Changes (`UserRow.tsx` & `UserTable.tsx`)
1.  **New Button:** Add a "Badges" button (icon: `Award` or `Tag`) to the Actions column in `UserRow`.
2.  **Badge Modal:** Clicking the button opens a `BadgeManagementModal`.
    *   Lists all available badges with checkboxes.
    *   Shows current badges.
    *   "Save Changes" button.
3.  **Visual Indicator:** In the `UserTable`, display small icons or pill tags for assigned badges under the user's name.

#### Backend Changes (`/api/super-admin/users/[id]`)
1.  Update the `PATCH` handler to accept a `badges` array.
2.  Validate that the requester has permission to assign these badges.

### Step-by-Step Implementation Guide

1.  **Database:**
    *   Modify `src/models/User.ts`: Add `badges: { type: [String], enum: [...] }`.
2.  **Backend API:**
    *   Update `src/app/api/super-admin/users/[id]/route.ts`: Handle `badges` update in `PATCH`.
3.  **Frontend Components:**
    *   Create `src/components/super-admin/BadgeModal.tsx`.
    *   Update `src/components/super-admin/UserRow.tsx` to include the logic to open this modal.
    *   Update `src/lib/auth.ts` (NextAuth) to include `badges` in the session so we can check them on the client side (e.g., for the Harassment route).
4.  **Route Protection:**
    *   Update `src/app/harassment/page.tsx` to check `session.user.badges.includes("HARASSMENT_COMMITTEE")`.

This plan keeps everything centralized in the existing User Management flow, avoiding the need for complex new routes.
