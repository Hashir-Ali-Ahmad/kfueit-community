# 🚀 Live vs. Pending Features

This document provides a comprehensive overview of the current state of the **KFUEIT Community Platform** as of December 31, 2025.

---

## ✅ Live Features (Implemented)

### 🔐 Authentication & Roles
- **System**: Custom credentials-based authentication via `NextAuth.js`.
- **Registration**: Student registration with email verification flow.
- **Roles**:
  - **Student (User)**: Create posts, vote, like.
  - **Faculty (Admin)**: Create announcements, view basic admin panels.
  - **Moderator**: Approve/Reject posts, manage content.
  - **Super Admin**: Manage users (create/delete), manage roles, full system access.
  - **Owner**: Ultimate control, can manage Super Admins.
- **Role Guards**: Protected routes and components ensuring users only access permitted areas.

### 📝 Posts & Feed
- **Create Post**: Users can submit posts to various categories (Lost & Found, Academic, Social, Confessions, etc.).
- **Anonymity**: Option to post anonymously (Identity hidden from public, visible to high-level admins if necessary).
- **Rich Feeds**:
  - **Main Feed**: Aggregated content from all categories.
  - **Pinned Posts**: Admins can pin important announcements to the top.
  - **Pagination**: Numbered pagination for browsing history.
- **Moderation Workflow**:
  - New posts go to a "Pending" queue.
  - Moderators/Admins approve or reject them.
  - Approved posts go live instantly.

### 📊 Polls
- **Creation**: Support for creating multi-option polls.
- **Voting**: Users can vote once per poll.
- **Real-time Results**: Poll bars update instantly for all viewers as votes come in (via Socket.io).

### ❤️ Interactions
- **Reactions**: "Like" system with real-time counter updates.
- **Harassment Reporting**: dedicated "Harassment" category for anonymous, safe reporting of incidents. Access is strictly limited to the "Harassment Committee" badge holders.

### ⚡ Real-Time System (Socket.io)
- **Live Notifications**:
  - "Post Approved" / "Post Rejected" alerts for authors.
  - "New Post" banner in the feed (like Twitter/X).
  - "New Complaint" alerts for admins on the Harassment page.
- **Live Updates**:
  - Poll results animate in real-time.
  - Like counts update instantly.
  - Admin tables (User/Moderation) update without refreshing when changes occur.

### 🔔 Notification System
- **In-App Toasts**: Professional toast notifications (using `sonner`) for success/error/info states.
- **Notification Bell**: Navbar dropdown showing recent activity.
- **Sound Effects**: Audio cues for important notifications.

### 🛠️ Administration
- **User Management**:
  - Create Users (Faculty/Staff).
  - Delete Users.
  - Change User Roles.
  - Assign Badges (e.g., "HOD", "Professor", "Harassment Committee").
- **Content Moderation**: Centralized dashboard to review pending posts.
- **Block System**: Ability to set user status to "BLOCKED".

### 🎨 UI/UX
- **Responsive Design**: Mobile-first layout optimized for all devices.
- **Modals**: Professional confirmation dialogs for sensitive actions (Delete, Ban).
- **Loading States**: Skeletons and spinners for better perceived performance.
- **Badges**: Visual indicators for specific roles (e.g., Faculty tags).

---

## 🚧 Pending Features (Roadmap)

### 💬 Social Engagement
- **Comments System**: Threaded replies and nested comments on posts.
- **Comment Moderation**: Tools to report and remove toxic comments.
- **Share**: Built-in social sharing options.

### 📸 Media Support
- **Image Uploads**: Ability to attach images to posts (currently text-only).
- **File Attachments**: PDF/Doc support for Academic resources.
- **Media Optimization**: Integration with Cloudinary or AWS S3.

### 👤 User Profiles
- **Public Profiles**: View user history (non-anonymous posts).
- **Bio & Links**: Add personal details and social media links.
- **Avatar Uploads**: Custom profile pictures.

### ⚙️ Advanced Features
- **Search**: Advanced filtering by date, author, tag, or keyword.
- **Timeouts**: Automated temporary bans (e.g., "Muted for 24h") - currently only permanent "BLOCK" is available.
- **Events Calendar**: Dedicated view for university events and schedules.
- **Private Chat**: Direct messaging between users.

### 📱 Progressive Web App (PWA)
- **Offline Support**: Caching content for offline reading.
- **Push Notifications**: System-level notifications (Mobile/Desktop) even when the app is closed.
- **Installability**: "Add to Home Screen" prompt.

### 🧠 AI Integration (Gemini)
- **Toxicity Detection**: Auto-flagging harmful content before submission.
- **Auto-Tagging**: AI suggesting the correct category for a post.
- **Chatbot**: RAG-based campus assistant for FAQs.

### 🔧 Technical & Ops
- **Automated Testing**: Unit (Jest) and E2E (Playwright) test suites.
- **Dark Mode**: System-wide dark theme toggle.
- **Analytics Dashboard**: Visual charts for user engagement and activity stats.
