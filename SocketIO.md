# Socket.io Implementation Plan: Monolith Strategy

This document outlines the strategy for integrating **Socket.io** directly into the KFUEIT Community Platform as a single, unified service. This approach is optimized for deployment on platforms like **Railway**.

---

## 1. Architecture: The Monolith Approach

Instead of running two separate servers, we will use a **Custom Next.js Server**.

*   **How it works:** We replace the default `next start` command with a custom `server.ts` file.
*   **Unified Port:** Both the Next.js App and the Socket.io Engine will run on the same process and port (e.g., 3000).
*   **Deployment:** When deployed to Railway, the platform will see one single application. No CORS issues or secondary URLs needed.

---

## 2. Notification Strategy (Feature-Specific)

Since the platform currently focuses on Posts, Polls, and Moderation, notifications will be tailored to these flows.

| Event Trigger | Recipient | Notification Message | Sound? |
| :--- | :--- | :--- | :--- |
| **Post Approved** | **Post Author** | "✅ Your post in [Category] has been approved!" | Yes |
| **Post Rejected** | **Post Author** | "❌ Your post was rejected." | Yes |
| **New Harassment Report**| **Super Admin / Owner** | "⚠️ New Harassment Complaint submitted." | **Urgent Ping** |
| **New Pending Post** | **Moderator / Admin** | "📝 A new post is waiting for review." | Subtle |
| **New Announcement** | **All Users** | "📢 New Announcement: [Title]" | Yes |

---

## 3. UI/UX Changes

### A. Navbar: The Notification Hub
*   **Bell Icon:** A new bell icon will be added to the desktop and mobile navbar.
*   **Live Badge:** A red counter (e.g., `1`) will appear instantly when a notification arrives.
*   **Dropdown:** A clean list showing recent activities. Clicking an item redirects the user to the specific post or moderation view.

### B. In-App Toasts
*   If a user is active on the site, a "Sonner" toast will slide in from the top/bottom providing immediate feedback even if the notification dropdown is closed.

### C. Sound & Mobile
*   **Audio:** A short, professional "ping" sound will play for new notifications.
*   **Mobile Web:** Since this is a web app, notifications work while the browser tab is open. (Note: True background push notifications require Service Workers/PWA, which can be a Phase 2 addition).

---

## 4. Real-Time Interactive Features

### A. Live Polls (PostCard.tsx)
*   When any user votes on a poll, the percentages and bars will update **instantly** for every other user currently looking at that post.

### B. Live Feed "New Posts" Banner
*   If a user is at the top of the feed and a new post is approved, a button will appear: **"↑ See New Posts"**.

### C. Live Admin Tables
*   The `/admin`, `/moderation`, and `/harassment` tables will append new rows in real-time as users are created or reports are submitted.

---

## 5. Technical Implementation Steps



1.  **Server Setup:**

    *   Create `src/server.ts` using `http` and `socket.io`.

    *   Update `package.json` scripts: `"dev": "ts-node src/server.ts"`.

2.  **Global Provider:**

    *   Create `SocketContext.tsx` to allow any component to access the `socket` instance.

3.  **API Integration:**

    *   Update Post and Reaction APIs to "emit" events to the connected socket server.

4.  **UI Components:**

    *   Implement `NotificationBell.tsx`.

    *   Add real-time listeners to `UserTable.tsx`, `ModerationTable.tsx`, and `PostCard.tsx`.



---



## 6. Phase 2: PWA & Background Push Notifications



While Socket.io is perfect for real-time updates when the app is **open**, it cannot reach users when their browser tab is **closed**. Phase 2 solves this by converting the platform into a **Progressive Web App (PWA)**.



### A. Key Features

*   **Home Screen Installation:** Users can "Install" the community platform on their Android or iPhone as a native app.

*   **Web Push API:** Enables **system-level notifications** (similar to WhatsApp or Facebook) that appear on the user's lock screen even if they aren't using the app.

*   **App Icon Badging:** The app icon on the home screen can show a red dot/number for unread notifications.

*   **Offline Mode:** Users can view cached posts even without an internet connection.



### B. Technical Integration

*   **Service Worker:** A background script that stays active even when the site is closed. It listens for "Push" events from the server.

*   **Manifest.json:** Defines the app's name, icons, and theme colors for the mobile OS.

*   **VAPID Keys:** Secure keys used to identify our server to the Google/Apple push notification services.



### C. Synergy with Socket.io

1.  **Site Open:** Socket.io handles everything (Fast, light, in-app toasts).

2.  **Site Closed:** The server detects the user is offline and automatically sends a **Web Push Notification** instead.



---



## 7. Q&A: Identifying Users



**Q: How do we know which specific user to notify?**



**A:** We use **Socket.io Rooms**.

*   **Connection:** When a user's browser connects to the socket server, it sends their unique Database User ID.

*   **Authentication:** The server verifies this ID (via the session token) and automatically places that connection into a private room named `user_[ID]`.

*   **Targeting:** When an event happens (e.g., a post is approved), the backend triggers a signal to that specific room: `io.to("user_658af...").emit("notification", data)`.

*   **Multi-Device:** If a user is logged in on both their phone and laptop, both devices join the same room and receive the notification simultaneously.
