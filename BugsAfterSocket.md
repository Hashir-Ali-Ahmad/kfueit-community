# Bugs Discovered After Socket.IO Implementation

The following issues were identified in the codebase after the real-time implementation. These bugs primarily concern memory leaks, event listener conflicts, and potential race conditions.

## 1. Dangerous Event Cleanup in `NotificationBell.tsx`

**Severity:** HIGH 🔴
**Location:** `src/components/users/NotificationBell.tsx` (Line 72)

**Issue:**
The cleanup function uses `socket.off("notification")` without passing the specific callback function.
```typescript
return () => {
  socket.off("notification"); // ❌ Removes ALL listeners for this event
};
```

**Impact:**
This removes **all** listeners for the "notification" event, including the one in `NotificationListener.tsx` which handles global toasts and sound effects.
*   **Result:** If the `NotificationBell` component re-renders or unmounts, the global toast notifications (popups) will silently stop working for the entire application until a full page reload.

**Fix Required:**
Store the callback in a variable and pass it to `socket.off`.

## 2. Potential Memory Leak in `PostCard.tsx` (Polls)

**Severity:** MEDIUM 🟠
**Location:** `src/components/feed/PostCard.tsx`

**Issue:**
The cleanup logic for poll updates is conditionally wrapped based on `post.type`.
```typescript
return () => {
  if (post.type === "POLL") { // ⚠️ Risky if post prop changes
      socket.off("poll-updated", handlePollUpdate);
  }
  // ...
};
```
If the `post` prop updates and `type` changes (though rare in this specific app logic), the listener might not be removed, leading to attempts to update state on unmounted components.

**Fix Required:**
Always remove the listener in the cleanup phase, regardless of the current prop state, or ensure `handlePollUpdate` is stable.

## 3. Duplicate Listener Logic in `PostCard.tsx`

**Severity:** LOW 🟡
**Location:** `src/components/feed/PostCard.tsx`

**Issue:**
The `useEffect` dependency array includes `[socket, post._id, post.type]`.
If `post` object reference changes (even if data is same) from the parent, the effect re-runs, detaching and re-attaching listeners.
While not a fatal bug, it causes unnecessary churn.

**Fix Required:**
Ensure parent components (like `FeedList`) memoize the `post` objects or only pass primitive IDs if possible, or accept this behavior as typical React overhead.

---

**Recommendation:**
Prioritize fixing **Bug #1** immediately as it breaks core notification functionality.


<!-- Sending Notification to all Harassment -->

if (post.section === "HARASSMENT") {
    // 1. Improved Query: Ensure we are matching exact strings
    const recipients = await User.find({
        $or: [
            { role: "SUPER_ADMIN" },
            { role: "OWNER" },
            { badges: "HARASSMENT_COMMITTEE" }
        ]
    }).select("_id role badges");

    console.log(`[DEBUG] Found ${recipients.length} total recipients.`);

    for (const recipient of recipients) {
        try {
            await sendNotification(
                recipient._id.toString(),
                "HARASSMENT_REPORT",
                "New Harassment Report", // Fixed: removed trailing comma
                "A new harassment report has been submitted.",
                "/moderation?section=HARASSMENT"
            );
            console.log(` - Success: Sent to ${recipient.role} (${recipient._id})`);
        } catch (err) {
            console.error(` - Failed: Notification for ${recipient._id} failed`, err);
        }
    }
    
    // ... Author notification code ...
}