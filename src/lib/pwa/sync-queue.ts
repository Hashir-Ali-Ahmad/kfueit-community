/**
 * Background Sync Queue Manager
 * Handles offline post creation with retry logic
 */

const QUEUE_KEY = "pwa-sync-queue";

interface QueueItem {
  id: string;
  type: "create-post";
  data: any;
  timestamp: number;
  retries: number;
}

/**
 * Add item to sync queue
 */
export function addToQueue(type: "create-post", data: any): string {
  const queue = getQueue();
  const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  const item: QueueItem = {
    id,
    type,
    data,
    timestamp: Date.now(),
    retries: 0,
  };

  queue.push(item);
  saveQueue(queue);

  // Request background sync if supported
  if (
    "serviceWorker" in navigator &&
    "sync" in (navigator.serviceWorker as any)
  ) {
    navigator.serviceWorker.ready.then((registration: any) => {
      registration.sync.register("sync-posts").catch((err: any) => {
        console.error("[Sync Queue] Background sync registration failed:", err);
      });
    });
  }

  return id;
}

/**
 * Get all queued items
 */
export function getQueue(): QueueItem[] {
  try {
    const stored = localStorage.getItem(QUEUE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error("[Sync Queue] Error reading queue:", error);
    return [];
  }
}

/**
 * Save queue to localStorage
 */
function saveQueue(queue: QueueItem[]): void {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch (error) {
    console.error("[Sync Queue] Error saving queue:", error);
  }
}

/**
 * Remove item from queue
 */
export function removeFromQueue(id: string): void {
  const queue = getQueue();
  const filtered = queue.filter((item) => item.id !== id);
  saveQueue(filtered);
}

/**
 * Process all queued items
 */
export async function processQueue(): Promise<number> {
  const queue = getQueue();
  if (queue.length === 0) return 0;

  let successCount = 0;

  for (const item of queue) {
    try {
      if (item.type === "create-post") {
        const response = await fetch("/api/posts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(item.data),
        });

        if (response.ok) {
          removeFromQueue(item.id);
          successCount++;
          console.log(`[Sync Queue] Successfully synced post ${item.id}`);
        } else {
          // Increment retry count
          item.retries++;
          if (item.retries >= 3) {
            // Max retries reached, remove from queue
            removeFromQueue(item.id);
            console.error(`[Sync Queue] Max retries reached for ${item.id}`);
          } else {
            // Update retry count
            const updated = queue.map((q) => (q.id === item.id ? item : q));
            saveQueue(updated);
          }
        }
      }
    } catch (error) {
      console.error(`[Sync Queue] Error syncing ${item.id}:`, error);
    }
  }

  return successCount;
}

/**
 * Get queue count
 */
export function getQueueCount(): number {
  return getQueue().length;
}

/**
 * Clear all queued items
 */
export function clearQueue(): void {
  saveQueue([]);
}
