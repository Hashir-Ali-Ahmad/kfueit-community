# KFUEIT Community Platform - Comprehensive Documentation

**Project Overview:**
*   **Title:** KFUEIT Community Platform
*   **Objective:** To provide a unified digital campus platform for students, faculty, and administration of KFUEIT to connect, share information, report issues, and participate in campus life through a modern, real-time web application.

---

## 1. Introduction

### Purpose
The KFUEIT Community Platform serves as a central hub for campus interaction. It bridges the gap between students and faculty, streamlines the dissemination of official announcements, provides a safe channel for harassment reporting, and fosters community engagement through polls and discussions.

### Scope
The system encompasses user authentication, role-based access control, content creation and moderation, real-time notifications, and administrative management tools. It is designed to be scalable, secure, and user-friendly, catering to the diverse needs of the university ecosystem.

### Key Technologies
*   **Framework:** Next.js 16 (App Router)
*   **Language:** TypeScript
*   **Frontend:** React 19, Tailwind CSS, Lucide React
*   **Backend:** Next.js API Routes, Custom Node.js Server (`server.ts`)
*   **Database:** MongoDB (via Mongoose)
*   **Authentication:** NextAuth.js v4 (Credentials Provider)
*   **Real-Time Communication:** Socket.IO
*   **State Management:** React Context (for Socket.IO and Auth)

---

## 2. Architecture

The project follows a modern full-stack architecture using the Next.js framework, enhanced with a custom Node.js server to support persistent WebSocket connections.

### High-Level Architecture
1.  **Client Layer:** React components responsible for UI/UX, interacting with API routes and Socket.IO client.
2.  **Server Layer (Next.js):** Handles SSR (Server-Side Rendering) and API routes for CRUD operations.
3.  **Real-Time Layer:** A custom `server.ts` entry point initializes both the Next.js app and a Socket.IO server on the same port, enabling bidirectional communication.
4.  **Database Layer:** MongoDB stores all persistent data (Users, Posts, Notifications).

### Data Flow
*   **User Requests:** Client -> Next.js API Routes -> Mongoose -> MongoDB.
*   **Real-Time Events:** Client -> Socket.IO Server -> Broadcast to specific Clients.
*   **Authentication:** Client -> NextAuth (JWT) -> Session Cookie.

---

## 3. Functionality

### Core Features

#### 1. Authentication & Security
*   **Registration:** Secure student registration with email verification flow.
*   **Login:** Credential-based login (Email/Password).
*   **Session Management:** Persistent sessions via HTTP-only cookies.
*   **Role Guards:** Client-side and server-side protection for authorized routes.

#### 2. News Feed & Posts
*   **Create Post:** Users can draft posts with text content.
*   **Categories:** Posts are categorized into `ANNOUNCEMENT`, `LOST_FOUND`, `HELP_AND_SUPPORT`, `HARASSMENT`, and `POLL`.
*   **Pinning:** Admins can pin critical posts to the top of the feed.
*   **Pagination:** Efficient content loading via numbered pages.

#### 3. Interactive Polls
*   **Create Polls:** Users can create polls with multiple options.
*   **Live Voting:** Votes are recorded instantly.
*   **Real-Time Results:** Poll progress bars update live for all connected users without refreshing.

#### 4. Engagement
*   **Reactions:** "Heart" system to like posts.
*   **Notification Bell:** Real-time dropdown showing alerts for approved posts, reactions, etc.

#### 5. Moderation System
*   **Approval Queue:** All new posts enter a "Pending" state.
*   **Moderation Dashboard:** Moderators review content before it goes live.
*   **Actions:** Approve, Reject, or Delete posts.
*   **Harassment Reporting:** A dedicated, secure channel for reporting incidents, accessible only to the "Harassment Committee".

#### 6. User Profile
*   **Activity Log:** Users can view their own approved, pending, and rejected posts.
*   **Stats:** Overview of total posts and hearts received.
*   **Identity:** Displays user role, badges, and join date.

---

## 4. Roles & Permissions

The system implements a strict hierarchical Role-Based Access Control (RBAC) model.

### Defined Roles

| Role | Description |
| :--- | :--- |
| **USER** | Standard student account. Can post, vote, and like. |
| **MODERATOR** | Can approve/reject posts and view the moderation dashboard. |
| **ADMIN** | Faculty level. Includes Moderator privileges plus ability to create Announcements. |
| **SUPER_ADMIN** | System administrator. Can manage users, assign roles/badges, and fully manage content. |
| **OWNER** | Highest level. Has full control over the entire system, including managing Super Admins. |

### Permission Matrix

| Feature | User | Moderator | Admin | Super Admin | Owner |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Create Post | ✅ | ✅ | ✅ | ✅ | ✅ |
| Vote/Like | ✅ | ✅ | ✅ | ✅ | ✅ |
| Approve Posts | ❌ | ✅ | ✅ | ✅ | ✅ |
| Pin Posts | ❌ | ❌ | ✅ | ✅ | ✅ |
| Manage Users | ❌ | ❌ | ❌ | ✅ | ✅ |
| Delete Users | ❌ | ❌ | ❌ | ✅ | ✅ |
| View Harassment | ❌ | ❌ | ❌ | ✅ | ✅ |

Super Admin can create - User, Moderator, Admin and can manage them
Super Admin can create - User, Moderator, Admin, Super-Admin and can manage them and can also promote someone to owner Role

### Badges
Special identifiers assigned to Faculty/Staff (e.g., "HOD", "Professor", "Harassment Committee") that may grant specific viewing rights (like Harassment reports) independent of the base role.

---

## 5. Workflows

### User Registration Flow
1.  User enters Name, Email, Password, Gender.
2.  System creates a `USER` account with `ACTIVE` status.
3.  User is redirected to Login.

### Post Submission & Moderation Flow
1.  **Submission:** User submits a post (e.g., "Lost ID Card").
2.  **Pending State:** Post saved to DB with status `PENDING`.
3.  **Notification:** Moderators receive a real-time alert via "New Post" banner.
4.  **Review:** Moderator views the post in the Moderation Dashboard.
5.  **Decision:**
    *   **Approve:** Status updates to `APPROVED`. Author gets a notification. Post appears in Main Feed.
    *   **Reject:** Status updates to `REJECTED`. Author gets a notification. Post is hidden.

### Real-Time Notification Flow
1.  Event occurs (e.g., User A likes User B's post).
2.  Server emits `notification` event via Socket.IO to User B's room.
3.  User B's client receives event, plays a sound, and updates the Notification Bell count.
4.  Toast notification appears on screen.

---

## 6. Technical Details

### API Endpoints (Key Routes)

*   **Auth:**
    *   `POST /api/auth/register`: Create new user.
    *   `POST /api/auth/verify`: Check email existence.
*   **Feed & Posts:**
    *   `GET /api/feed`: Fetch paginated posts.
    *   `POST /api/posts`: Create a new post.
    *   `PUT /api/posts/[id]/vote`: Vote on a poll.
    *   `PUT /api/posts/[id]/pin`: Pin/Unpin a post.
    *   `DELETE /api/posts/[id]`: Delete a post.
*   **User Management:**
    *   `GET /api/users/me`: Get current user profile.
    *   `GET /api/super-admin/users`: List all users (Paginated/Search).
    *   `POST /api/super-admin/users`: Create a faculty/staff user manually.

### Database Schema (Simplified)

**User Collection:**
```typescript
{
  name: String,
  email: String, // Unique
  role: Enum(USER, ADMIN, ...),
  badges: [String],
  status: Enum(ACTIVE, BLOCKED),
  ...timestamps
}
```

**Post Collection:**
```typescript
{
  content: String,
  section: Enum(ANNOUNCEMENT, LOST_FOUND, ...),
  author: ObjectId(User),
  status: Enum(PENDING, APPROVED, REJECTED),
  type: Enum(TEXT, POLL),
  pollOptions: [{ text: String, voteCount: Number }],
  reactions: [{ user: ObjectId, createdAt: Date }],
  isPinned: Boolean,
  ...timestamps
}
```

---

## 7. Deployment & Operations

### Deployment Steps
1.  **Build:** Run `npm run build` to compile the Next.js app.
2.  **Environment:** Ensure `.env` contains `MONGODB_URI`, `NEXTAUTH_SECRET`, and `NEXTAUTH_URL`.
3.  **Start:** Run `npm start` (or `node dist/server.js`) to launch the custom server.

### Monitoring
*   **Logs:** Application logs (stdout/stderr) capture API errors and runtime exceptions.
*   **Socket Status:** Client connection logs show real-time user activity.

### Maintenance
*   **Database Backups:** Regular `mongodump` of the production database.
*   **Schema Updates:** Mongoose handles schema evolution; strictly additive changes recommended.

---

## 8. Future Enhancements

*   **Media Support:** Image and file uploads for posts.
*   **Comments:** Threaded discussions on posts.
*   **PWA:** Offline support and push notifications for mobile users.
*   **AI Integration:** Automated toxicity detection and content tagging.
*   **Events Calendar:** Dedicated view for academic schedules.
