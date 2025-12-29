# University Platform Role & Identity Management Proposal

## 1. Core Philosophy: "What You Can Do" vs. "Who You Are"

To manage a diverse university ecosystem (Students, TAs, Professors, HoDs) effectively, it is best to separate **System Roles** (permissions) from **University Titles** (identity).

*   **System Roles:** Determine technical access (e.g., "Can I ban users?", "Can I configure the site?").
*   **University Titles:** Determine social weight and credibility (e.g., "Am I a Professor?", "Am I a Student?").

Creating a separate system role for every job title (e.g., `ASSISTANT_PROFESSOR`, `PROFESSOR`, `HOD`) usually leads to "Permission Bloat" where you have 10 roles that all have the exact same permissions (posting and commenting).

---

## 2. Proposed System Roles (Permissions)

We should refine your current list to better support a community platform structure, specifically adding the **Moderator** role as you suggested.

| Role | Responsibility | Who usually has this? |
| :--- | :--- | :--- |
| **OWNER** | Full control, technical access, cannot be deleted. | You / Project Lead |
| **SUPER_ADMIN** | Technical maintenance, user management, system config. | Core Dev Team / Senior IT |
| **ADMIN** | High-level community oversight, managing moderators. | Senior Faculty or Student Council Heads |
| **MODERATOR** | **(New)** Daily content cleanup, flagging posts, resolving disputes. | Trusted Students, TAs, or Junior Staff |
| **USER** | Standard posting, commenting, voting. | Students, Most Faculty, Alumni |

### Why a Moderator Role?
Adding a `MODERATOR` role is an **excellent idea**. It allows you to crowdsource safety without giving dangerous powers (like deleting users or changing site settings) to volunteers. TAs and active senior students make great Moderators.

---

## 3. Proposed University Titles (Identity)

Instead of making "Professor" a role, make it a **Profile Attribute**. This allows you to display badges (e.g., a "Faculty" verified badge) next to their name, giving their posts more authority without complicating your code.

**New User Field:** `universityTitle` or `affiliation`

**Suggested Categories:**
1.  **Student** (Default)
2.  **Teaching Assistant (TA)**
3.  **Faculty** (Includes Lecturers, Asst. Professors, Professors)
4.  **Head of Department (HoD)**
5.  **Staff / Admin** (University administration, not site admin)
6.  **Alumni**

### How this looks in the UI:
*   **Student:** `John Doe` (No badge)
*   **Professor:** `Dr. Smith [Faculty ✅]` -> *Users trust this answer more.*
*   **TA:** `Jane Doe [TA - CS101]` -> *Students know she helps with labs.*

---

## 4. Special Permissions for Titles
Even though they are just "Users" in the system, you can code specific logic for titles if needed:

*   **HoD:** Can post in a special "Department Announcements" feed.
*   **Faculty:** Their posts might be automatically "Pinned" or highlighted in their specific course channels.
*   **TA:** Can "Mark as Answer" on questions in their assigned subjects.

---

## 5. Implementation Plan

### Phase 1: Refine System Roles
1.  Rename/Map current `ADMIN` to `MODERATOR` (or keep both if you want a hierarchy).
2.  Define `MODERATOR` permissions: Delete posts, mute users, view reports (but NOT ban users permanently or access database configs).

### Phase 2: Add Identity Attributes
1.  Update `User` model to add `affiliation` (Enum) and `department` (String).
2.  Add a verification flow (e.g., email domain `@faculty.uni.edu` auto-assigns Faculty status, or manual verification by Super Admin).

### Phase 3: Visual Distinction
1.  Update `PostCard` and `Comment` components.
2.  Show a "Badge" next to the username based on `affiliation`.

---

## Summary Recommendation

**Do not** create roles like `ROLE_HOD` or `ROLE_PROFESSOR`.
**Do** create:
1.  **System Role:** `MODERATOR` (for TAs/Student Leaders to help clean up).
2.  **User Attribute:** `Title/Affiliation` (to display "Professor", "HoD", etc. visually).
