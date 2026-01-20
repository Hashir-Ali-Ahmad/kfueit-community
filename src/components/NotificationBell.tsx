"use client";

import { useState, useEffect, useRef } from "react";
import { Bell, Trash2 } from "lucide-react";
import { useSocket } from "@/components/SocketContext";
import { toast } from "sonner";
import Link from "next/link";
import { useRouter } from "next/navigation";

// We need a partial interface for the client-side since we can't import the Mongoose document type directly effectively
interface ClientNotification {
  _id: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export default function NotificationBell() {
  const { socket, isConnected } = useSocket();
  const [notifications, setNotifications] = useState<ClientNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch initial notifications
  useEffect(() => {
    async function fetchNotifications() {
      try {
        const res = await fetch("/api/notifications");
        if (res.ok) {
          const data = await res.json();
          setNotifications(data.notifications);
          setUnreadCount(data.unreadCount);
        }
      } catch (error) {
        console.error("Failed to fetch notifications", error);
      }
    }
    fetchNotifications();
  }, []);

  // Listen for real-time notifications
  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (newNotification: ClientNotification) => {
      // Note: Sound and Toast are handled globally in NotificationListener.tsx
      // We only update the local list here.

      // Update state
      setNotifications((prev) => [newNotification, ...prev]);
      setUnreadCount((prev) => prev + 1);
    };

    socket.on("notification", handleNewNotification);

    return () => {
      socket.off("notification", handleNewNotification);
    };
  }, [socket]); // Removed router dep as it's unused in this effect now

  const markAsRead = async (id: string, link?: string) => {
    // Optimistic update
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
    // If it was unread, decrease count
    const wasUnread = notifications.find((n) => n._id === id && !n.isRead);
    if (wasUnread) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
    }

    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
    } catch (error) {
      console.error("Failed to mark as read", error);
    }

    setIsOpen(false);
    if (link) router.push(link);
  };

  const markAllAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);

    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
    } catch (error) {
      console.error("Failed to mark all as read", error);
    }
  };

  const deleteNotification = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation(); // Prevent triggering markAsRead
    setNotifications((prev) => prev.filter((n) => n._id !== id));
    
    // If it was unread, update count
    const wasUnread = notifications.find((n) => n._id === id && !n.isRead);
    if (wasUnread) setUnreadCount((prev) => Math.max(0, prev - 1));

    try {
      await fetch(`/api/notifications?id=${id}`, { method: "DELETE" });
    } catch (error) {
      console.error("Failed to delete notification", error);
    }
  };

  const deleteAllNotifications = async () => {
    setNotifications([]);
    setUnreadCount(0);

    try {
      await fetch("/api/notifications?deleteAll=true", { method: "DELETE" });
    } catch (error) {
      console.error("Failed to delete all notifications", error);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 cursor-pointer rounded-xl text-muted-foreground hover:bg-secondary hover:text-foreground transition-all duration-300"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-accent rounded-full border-2 border-card animate-pulse shadow-sm" />
        )}
      </button>

      {isOpen && (
        <div className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 mt-3 sm:w-85 bg-card/95 backdrop-blur-md rounded-2xl shadow-2xl border border-border overflow-hidden z-[60] animate-in fade-in zoom-in-95 duration-200">
          <div className="flex justify-between items-center px-4 py-3.5 border-b border-border bg-secondary/30">
            <h3 className="font-bold text-foreground text-sm uppercase tracking-wider">Notifications</h3>
            <div className="flex items-center gap-4">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-[10px] font-bold cursor-pointer text-accent hover:opacity-80 transition-opacity uppercase tracking-tighter"
                >
                  Mark all as read
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  onClick={deleteAllNotifications}
                  className="text-muted-foreground cursor-pointer hover:text-destructive transition-colors p-1 hover:bg-destructive/10 rounded-lg"
                  title="Clear all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-[450px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground gap-3">
                <div className="p-3 bg-secondary rounded-full">
                  <Bell className="w-6 h-6 opacity-20" />
                </div>
                <p className="text-sm font-medium">Your feed is clean!</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification._id}
                  onClick={() => markAsRead(notification._id, notification.link)}
                  className={`
                    p-4 border-b border-border/50 cursor-pointer transition-all group relative
                    ${notification.isRead 
                      ? "bg-transparent hover:bg-secondary/50" 
                      : "bg-accent/5 hover:bg-accent/10"}
                  `}
                >
                  <div className="flex gap-4">
                    <div className="flex-1 space-y-1.5">
                      <div className="flex justify-between items-start gap-2">
                        <p className={`text-sm leading-snug pr-6 transition-colors ${notification.isRead ? 'text-foreground/80' : 'text-foreground font-bold'}`}>
                          {notification.title}
                        </p>
                        {!notification.isRead && (
                          <div className="w-2 h-2 rounded-full bg-accent mt-1.5 shrink-0 shadow-[0_0_10px_rgba(var(--accent-rgb),0.5)]" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-normal">
                        {notification.message}
                      </p>
                      <p className="text-[10px] font-medium text-muted-foreground opacity-60">
                        {new Date(notification.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                  
                  {/* Delete Button (Visible on Hover) */}
                  <button
                    onClick={(e) => deleteNotification(e, notification._id)}
                    className="absolute top-3 right-3 p-2 text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-destructive hover:bg-destructive/10 rounded-xl transition-all duration-200 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
          
          {notifications.length > 0 && (
            <div className="p-2 bg-secondary/20 border-t border-border">
               <p className="text-[10px] text-center font-bold text-muted-foreground opacity-50 uppercase tracking-widest py-1">
                 End of notifications
               </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
