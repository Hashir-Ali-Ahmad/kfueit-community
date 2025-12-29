# Role Code vs. UI Labels: Why the Difference?

You noticed that our code uses **`USER`** but the UI displays **"Student"**. This document explains why this discrepancy exists and why it is a standard software engineering practice.

## 1. The Mapping Table

Here is how the internal system roles currently map to the visible UI labels:

| Internal Code Role (Database) | UI Display Label (What Users See) | Description |
| :--- | :--- | :--- |
| **`USER`** | **Student** | The default role for anyone who signs up. |
| **`MODERATOR`** | **Moderator** | Content cleaners (e.g., CRs, Senior Students). |
| **`ADMIN`** | **Faculty / Admin** | Trusted staff or faculty members. |
| **`SUPER_ADMIN`** | **Super Admin** | Platform developers or IT management. |
| **`OWNER`** | **Owner** | The highest level authority. |

## 2. Why don't we just name the role "STUDENT" in the code?

### A. Decoupling Logic from Presentation
*   **Stability:** Code variables (`USER`, `ADMIN`) are **structural**. They determine *permissions* (who can delete, who can post), not *identity*.
*   **Flexibility:** Today, the default user is a "Student". Tomorrow, you might want to allow "Alumni" or "Guests".
    *   *If the code says `USER`:* We just change the UI label or add a Badge. No database migration needed.
    *   *If the code says `STUDENT`:* We would have to rename the role in thousands of database documents if we wanted to invite Alumni, or we'd have weird code like `if (role === 'STUDENT' && isAlumni)`.

### B. Scalability & Standardization
*   **Library Standards:** The authentication library we use (`NextAuth.js`) and most industry standards use `USER` and `ADMIN` as default conventions. Sticking to these makes the codebase easier for new developers to understand immediately.
*   **Multiple Personas:** A "Student" might eventually become a "Teaching Assistant" (TA).
    *   In our system, they keep the `USER` role (permissions) but get a **Badge** (identity).
    *   If the role was hardcoded as `STUDENT`, it would be confusing to see a user with `role: STUDENT` but `badge: FACULTY`.

### C. Frontend Formatting
The UI handles the "Human Readable" translation. This allows us to easily change branding without touching the backend logic.

*   **Example Code (`Navbar.tsx`):**
    ```typescript
    // Easy to change distinct display names without breaking backend logic
    const roleLabel = role === "USER" ? "Student" : role;
    ```

## Summary
*   **Code Roles (`USER`)** = **What you can DO** (Permissions).
*   **UI Labels ("Student")** = **Who you ARE** (Identity).

Keeping them separate prevents the code from becoming "brittle" and hard to change in the future.
