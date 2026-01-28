"use client";

import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { processQueue, getQueueCount } from "@/lib/pwa/sync-queue";
import { saveUserRole } from "@/lib/pwa/idb";

/**
 * SyncManager - Handles background sync and user role caching
 * - Listens for online events to process queued posts
 * - Saves user role to IndexedDB for offline access control
 */
export default function SyncManager() {
  const { data: session } = useSession();
  const isProcessing = useRef(false);

  // Save user role to IndexedDB when session changes
  useEffect(() => {
    if (session?.user) {
      const role = session.user.role || "USER";
      const badges = (session.user as any).badges || [];
      
      saveUserRole(role, badges).catch((err) => {
        console.error("[SyncManager] Failed to save user role:", err);
      });
    }
  }, [session]);

  // Process sync queue when coming back online
  useEffect(() => {
    const handleOnline = async () => {
      if (isProcessing.current) return;
      
      const queueCount = getQueueCount();
      if (queueCount === 0) return;

      isProcessing.current = true;
      
      try {
        toast.info(`Syncing ${queueCount} pending post${queueCount > 1 ? "s" : ""}...`);
        
        const successCount = await processQueue();
        
        if (successCount > 0) {
          toast.success(`Synced ${successCount} post${successCount > 1 ? "s" : ""} successfully!`);
        }
        
        const remaining = getQueueCount();
        if (remaining > 0) {
          toast.warning(`${remaining} post${remaining > 1 ? "s" : ""} failed to sync. Will retry later.`);
        }
      } catch (error) {
        console.error("[SyncManager] Sync error:", error);
        toast.error("Failed to sync some posts");
      } finally {
        isProcessing.current = false;
      }
    };

    // Check on mount if we're online and have pending items
    if (navigator.onLine) {
      handleOnline();
    }

    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, []);

  // This component doesn't render anything visible
  return null;
}
