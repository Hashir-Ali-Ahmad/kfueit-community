# Refined Role & Badge Strategy Proposal v2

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

We will add a `badges` array to the User model. A user can have **multiple** badges (e.g., a "Professor" who is also on the "Harassment Committee").

### A. Academic Badges (Display Titles)
These badges appear next to the username to give weight to their words.

1.  `TEACHING_ASSISTANT` (TA)
2.  `VISITING_FACULTY`
3.  `LECTURER`
4.  `ASSISTANT_PROFESSOR`
5.  `PROFESSOR`
6.  `HOD` (Head of Department)

### B. Access Badges (Functional Permissions)
These badges grant access to private sections of the app.

7.  `HARASSMENT_COMMITTEE`
    *   **Power:** Grants access to the `/harassment` route.
    *   **Who gets it?** Can be assigned to a Professor, an external psychologist, or a specific Student Leader. It is independent of their Role.

---

## 4. Permission Scenarios

| Scenario | Role | Badge | Result |
| :--- | :--- | :--- | :--- |
| **User posting about a lost bag** | `STUDENT` | (None) | Post goes to **Pending**. Needs Mod approval. |
| **Prof. Smith posting an exam schedule** | `FACULTY` | `PROFESSOR` | Post is **Auto-Approved**. Shows "Professor" badge. |
| **TA approving the lost bag post** | `MODERATOR` | `TEACHING_ASSISTANT` | Can **Approve** the student's post. Shows "TA" badge. |
| **HoD viewing a harassment report** | `FACULTY` | `HOD`, `HARASSMENT_COMMITTEE` | Can view the sensitive complaint because of the **Badge**, not the Role. |
| **Random Student trying to view complaints** | `STUDENT` | (None) | **Access Denied**. |

---

## 5. Implementation Roadmap

### Phase 1: Database
*   Update `User` Schema:
    ```typescript
    badges: [{
      type: String,
      enum: [
        "TEACHING_ASSISTANT",
        "VISITING_FACULTY",
        "LECTURER",
        "ASSISTANT_PROFESSOR",
        "PROFESSOR",
        "HOD",
        "HARASSMENT_COMMITTEE"
      ]
    }]
    ```

### Phase 2: Logic Updates
*   **Auto-Approval:** In `POST /api/posts`, if `role === 'FACULTY'`, set `status = 'APPROVED'`.
*   **Committee Guard:** Update `/harassment` page to check `user.badges.includes('HARASSMENT_COMMITTEE')` instead of just checking for `SUPER_ADMIN`.
*   **Badge UI:** Create a `BadgeIcon` component to display these titles next to names in the Feed.

### Phase 3: Role Renaming (Optional but Cleaner)
*   We can keep the code roles as `ADMIN`, `USER` etc. to avoid breaking everything, and just change the **Display Labels** in the UI.
    *   Code: `ADMIN` -> UI Display: "Faculty"
    *   Code: `USER` -> UI Display: "Student"
    *   Code: `SUPER_ADMIN` -> UI Display: "Admin"
*   *Or* we can run a full migration script to rename them in the database (more effort, cleaner long-term).