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
*   **Mobile Web:** Since this is a web app, notifications work while the browser tab is open.

---

## 4. Real-Time Interactive Features

### A. Live Polls (PostCard.tsx)
*   When any user votes on a poll, the percentages and bars will update **instantly** for every other user currently looking at that post.

### B. Live Feed "New Posts" Banner
*   If a user is at the top of the feed and a new post is approved, a button will appear: **"↑ See New Posts"**.

### C. Live Admin Tables
*   The `/admin`, `/moderation`, and `/harassment` tables will append new rows in real-time as users are created or reports are submitted.

---

## 5. Phase 2: PWA & Background Push Notifications

Phase 2 converts the platform into a **Progressive Web App (PWA)** to reach users even when the browser is closed.

### A. Key Features
*   **Home Screen Installation:** Install as a native app on Android/iOS.
*   **Web Push API:** System-level lock-screen notifications.
*   **Push Services:** Integration with **Firebase Cloud Messaging (FCM)** for Android and **Apple Push Notification service (APNs)** via standard Web Push protocols.

### B. Technical Integration & Offline Detection
*   **Service Worker:** A background script that listens for "Push" events from the server.
*   **Offline Detection:** The server knows a user is offline when the Socket.io `disconnect` event triggers. We track "active" status in the database to decide whether to send a Socket message (online) or a Push notification (offline).

### C. Offline Caching Strategy
*   **Data Persistence:** The Service Worker will cache the latest **Posts, Polls, and User Profile** data.
*   **Media:** Critical UI icons and low-res avatars will be cached for instant loading on poor university Wi-Fi.

### D. User Permission Flow
*   Users will be prompted once with a professional modal: *"Stay updated with campus life. Enable notifications?"*
*   **Fallback:** If denied, the system will fallback to in-app Socket.io toasts only (no lock-screen alerts).

---

## 6. Technical Implementation Steps

1.  **Server Setup:** Create `src/server.ts` using `http` and `socket.io`.
2.  **Global Provider:** Create `SocketContext.tsx` for global socket access.
3.  **API Integration:** Update Post/Reaction APIs to "emit" events.
4.  **UI Components:** Implement `NotificationBell.tsx` and real-time listeners.

---

## 7. Q&A: Identifying Users

**Q: How do we know which specific user to notify?**

**A:** We use **Socket.io Rooms**.
*   **Connection:** When a browser connects, it sends the Database User ID.
*   **Authentication:** The server verifies the session and places the connection into a private room: `user_[ID]`.
*   **Targeting:** Backend signals the specific room: `io.to("user_123").emit("notification", data)`.
*   **Multi-Device:** Logged-in devices (phone/laptop) join the same room and update simultaneously.