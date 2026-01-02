# Bulk Operations Documentation

## Overview
The Bulk Operations feature allows Administrators, Moderators, and Owners to manage multiple posts simultaneously. This significantly improves moderation efficiency by allowing batch processing of approvals, rejections, and deletions.

## Key Features

### 1. UI/UX Implementation
- **Checkbox Selection**: Every post in the moderation table now includes a checkbox for selection.
- **Select All**: A master checkbox in the table header allows selecting/deselecting all posts on the current page.
- **Dynamic Action Toolbar**: A responsive toolbar appears at the top of the table when one or more posts are selected.
- **Intelligent Buttons**:
    - **Approve All**: Automatically disabled if all selected posts are already approved.
    - **Reject All**: Automatically disabled if all selected posts are already rejected.
    - **Delete All**: Always available for selected items.
- **Responsive Design**: On mobile devices, button text is hidden (`hidden sm:inline`), showing only icons to save space and prevent horizontal overflow.
- **Context-Aware Modals**: Confirmation modals dynamically display the count of selected items (e.g., "Approve 5 Posts?").

### 2. API & Logic (`/api/posts/batch`)
- **Atomic Processing**: Uses MongoDB's `updateMany` and `deleteMany` for efficient database operations.
- **Redundancy Protection**: The API filters target posts before processing. It only updates posts whose status actually needs to change, preventing duplicate notifications and unnecessary database writes.
- **Security & Permissions**:
    - **Role Validation**: Enforces that only authorized roles can access the batch route.
    - **Harassment Protection**: Standard Admins and Moderators are strictly blocked from performing bulk actions on Harassment posts. Only Super Admins and Owners can manage these via the batch API.

### 3. Real-time Integration
- **Socket.IO Sync**: Actions performed in bulk are emitted to all connected clients.
- **Instant Refresh**: 
    - Admins on other tabs see the posts disappear or update instantly.
    - The public feed is notified of new content if posts are approved (excluding harassment).

### 4. Notification System
- **Accurate Delivery**: Notifications are sent asynchronously only for the posts that were actually modified.
- **Harassment Sensitivity**:
    - **Privacy**: Approved harassment reports do not include a "View" link to protect user privacy.
    - **Committee Alerts**: Bulk approvals of harassment reports trigger a notification for the Harassment Committee members.
- **Standard Posts**: Approved posts link directly back to the main feed (`/`).

## Technical Implementation Details
- **Frontend State**: Managed using a `Set<string>` in React for O(1) selection/deselection performance.
- **Backend Optimization**: Processes all notifications in an async IIFE (Immediately Invoked Function Expression) to ensure the API response is not delayed by notification delivery.

---
*Created on Friday, January 2, 2026*