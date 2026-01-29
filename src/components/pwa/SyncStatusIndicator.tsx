"use client";

import { useState, useEffect } from "react";
import { getQueueCount, getQueue } from "@/lib/pwa/sync-queue";
import { CloudOff, X, Clock } from "lucide-react";

/**
 * SyncStatusIndicator - Shows pending sync count
 * Displays a floating badge when there are posts waiting to sync
 */
export default function SyncStatusIndicator() {
  const [count, setCount] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const [queueItems, setQueueItems] = useState<any[]>([]);

  // Poll for queue changes
  useEffect(() => {
    const checkQueue = () => {
      const newCount = getQueueCount();
      setCount(newCount);
      
      if (newCount > 0) {
        setQueueItems(getQueue());
      } else {
        setQueueItems([]);
        setIsExpanded(false);
      }
    };

    // Check immediately
    checkQueue();

    // Check periodically
    const interval = setInterval(checkQueue, 2000);

    // Also check when coming online/offline
    window.addEventListener("online", checkQueue);
    window.addEventListener("offline", checkQueue);

    return () => {
      clearInterval(interval);
      window.removeEventListener("online", checkQueue);
      window.removeEventListener("offline", checkQueue);
    };
  }, []);

  if (count === 0) return null;

  return (
    <>
      {/* Floating indicator */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="fixed bottom-24 right-4 z-40 flex items-center gap-2 px-4 py-2.5 bg-amber-500 text-white rounded-full shadow-lg shadow-amber-500/30 hover:bg-amber-600 transition-all cursor-pointer animate-in slide-in-from-bottom-4 hover:scale-105 active:scale-95"
      >
        <CloudOff size={18} />
        <span className="font-bold text-sm">
          {count} pending
        </span>
      </button>

      {/* Expanded panel */}
      {isExpanded && (
        <div className="fixed bottom-40 right-4 z-40 w-80 bg-card border border-border rounded-2xl shadow-xl animate-in slide-in-from-bottom-2 fade-in">
          <div className="flex items-center justify-between p-4 border-b border-border">
            <h3 className="font-bold text-foreground flex items-center gap-2">
              <CloudOff size={16} className="text-amber-500" />
              Pending Posts
            </h3>
            <button
              onClick={() => setIsExpanded(false)}
              className="p-1 hover:bg-secondary rounded-lg transition-colors cursor-pointer"
            >
              <X size={16} className="text-muted-foreground" />
            </button>
          </div>
          
          <div className="p-4 space-y-3 max-h-60 overflow-y-auto">
            {queueItems.map((item) => (
              <div
                key={item.id}
                className="p-3 bg-secondary rounded-xl"
              >
                <p className="text-sm text-foreground line-clamp-2">
                  {item.data?.content || "Post content"}
                </p>
                <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                  <Clock size={12} />
                  <span>
                    {new Date(item.timestamp).toLocaleTimeString()}
                  </span>
                  {item.retries > 0 && (
                    <span className="ml-2 text-amber-500">
                      ({item.retries} retries)
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
          
          <div className="p-4 pt-2 border-t border-border">
            <p className="text-xs text-muted-foreground text-center">
              Posts will sync automatically when you&apos;re back online
            </p>
          </div>
        </div>
      )}
    </>
  );
}
