/**
 * IndexedDB Utility for Offline Caching
 * Supports posts, harassment cases, and harassment chats with role-based access
 */

const DB_NAME = "kfueit-community-pwa";
const DB_VERSION = 1;

// Store names
const STORES = {
  POSTS: "posts",
  HARASSMENT_CASES: "harassment-cases",
  HARASSMENT_CHATS: "harassment-chats",
  USER_ROLE: "user-role",
};

interface Post {
  _id: string;
  content: string;
  section: string;
  author: any;
  createdAt: Date;
  [key: string]: any;
}

interface HarassmentCase extends Post {
  section: "HARASSMENT";
}

interface HarassmentChat {
  postId: string;
  messages: any[];
  participants: any[];
  [key: string]: any;
}

/**
 * Open IndexedDB connection
 */
export async function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // Create posts store
      if (!db.objectStoreNames.contains(STORES.POSTS)) {
        const postStore = db.createObjectStore(STORES.POSTS, {
          keyPath: "_id",
        });
        postStore.createIndex("createdAt", "createdAt", { unique: false });
        postStore.createIndex("section", "section", { unique: false });
      }

      // Create harassment cases store
      if (!db.objectStoreNames.contains(STORES.HARASSMENT_CASES)) {
        db.createObjectStore(STORES.HARASSMENT_CASES, { keyPath: "_id" });
      }

      // Create harassment chats store
      if (!db.objectStoreNames.contains(STORES.HARASSMENT_CHATS)) {
        db.createObjectStore(STORES.HARASSMENT_CHATS, { keyPath: "postId" });
      }

      // Create user role store
      if (!db.objectStoreNames.contains(STORES.USER_ROLE)) {
        db.createObjectStore(STORES.USER_ROLE, { keyPath: "id" });
      }
    };
  });
}

/**
 * Save user role to IndexedDB
 */
export async function saveUserRole(
  role: string,
  badges: string[],
): Promise<void> {
  const db = await openDB();
  const transaction = db.transaction([STORES.USER_ROLE], "readwrite");
  const store = transaction.objectStore(STORES.USER_ROLE);

  return new Promise((resolve, reject) => {
    const request = store.put({ id: "current-user", role, badges });
    request.onsuccess = () => {
      db.close();
      resolve();
    };
    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
}

/**
 * Check if user has harassment access
 */
export async function hasHarassmentAccess(): Promise<boolean> {
  try {
    const db = await openDB();
    const transaction = db.transaction([STORES.USER_ROLE], "readonly");
    const store = transaction.objectStore(STORES.USER_ROLE);

    const result = await new Promise<any>((resolve, reject) => {
      const request = store.get("current-user");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    db.close();

    if (!result) return false;

    const { role, badges } = result;
    return (
      role === "SUPER_ADMIN" ||
      role === "OWNER" ||
      badges?.includes("HARASSMENT_COMMITTEE")
    );
  } catch (error) {
    console.error("[IDB] Error checking harassment access:", error);
    return false;
  }
}

/**
 * Save post to IndexedDB
 */
export async function savePost(post: Post): Promise<void> {
  const db = await openDB();
  const transaction = db.transaction([STORES.POSTS], "readwrite");
  const store = transaction.objectStore(STORES.POSTS);

  return new Promise(async (resolve, reject) => {
    const request = store.put(post);
    request.onsuccess = async () => {
      // Enforce 50 post limit (LRU eviction)
      try {
        await clearOldPosts();
        db.close();
        resolve();
      } catch (error) {
        db.close();
        reject(error);
      }
    };
    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
}

/**
 * Get post from IndexedDB
 */
export async function getPost(postId: string): Promise<Post | null> {
  try {
    const db = await openDB();
    const transaction = db.transaction([STORES.POSTS], "readonly");
    const store = transaction.objectStore(STORES.POSTS);

    const result = await new Promise<Post>((resolve, reject) => {
      const request = store.get(postId);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    db.close();
    return result || null;
  } catch (error) {
    console.error("[IDB] Error getting post:", error);
    return null;
  }
}

/**
 * Get all cached posts
 */
export async function getAllPosts(): Promise<Post[]> {
  try {
    const db = await openDB();
    const transaction = db.transaction([STORES.POSTS], "readonly");
    const store = transaction.objectStore(STORES.POSTS);

    const result = await new Promise<Post[]>((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    db.close();
    return result;
  } catch (error) {
    console.error("[IDB] Error getting all posts:", error);
    return [];
  }
}

/**
 * Clear old posts (keep only 50 most recent)
 */
async function clearOldPosts(): Promise<void> {
  const db = await openDB();
  const transaction = db.transaction([STORES.POSTS], "readwrite");
  const store = transaction.objectStore(STORES.POSTS);
  const index = store.index("createdAt");

  // Get all posts sorted by createdAt descending
  const posts = await new Promise<Post[]>((resolve, reject) => {
    const request = index.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  // Sort by date descending
  posts.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  // Delete posts beyond the 50th
  if (posts.length > 50) {
    const postsToDelete = posts.slice(50);
    for (const post of postsToDelete) {
      await store.delete(post._id);
    }
    console.log(`[IDB] Deleted ${postsToDelete.length} old posts`);
  }

  db.close();
}

/**
 * Save harassment case (only if user has access)
 */
export async function saveHarassmentCase(
  harassmentCase: HarassmentCase,
): Promise<void> {
  const hasAccess = await hasHarassmentAccess();
  if (!hasAccess) {
    console.warn("[IDB] User does not have harassment access, skipping cache");
    return;
  }

  const db = await openDB();
  const transaction = db.transaction([STORES.HARASSMENT_CASES], "readwrite");
  const store = transaction.objectStore(STORES.HARASSMENT_CASES);

  return new Promise((resolve, reject) => {
    const request = store.put(harassmentCase);
    request.onsuccess = () => {
      db.close();
      resolve();
    };
    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
}

/**
 * Get all harassment cases (only if user has access)
 */
export async function getHarassmentCases(): Promise<HarassmentCase[]> {
  const hasAccess = await hasHarassmentAccess();
  if (!hasAccess) {
    return [];
  }

  try {
    const db = await openDB();
    const transaction = db.transaction([STORES.HARASSMENT_CASES], "readonly");
    const store = transaction.objectStore(STORES.HARASSMENT_CASES);

    const result = await new Promise<HarassmentCase[]>((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    db.close();
    return result;
  } catch (error) {
    console.error("[IDB] Error getting harassment cases:", error);
    return [];
  }
}

/**
 * Save harassment chat (only if user has access)
 */
export async function saveHarassmentChat(chat: HarassmentChat): Promise<void> {
  const hasAccess = await hasHarassmentAccess();
  if (!hasAccess) {
    console.warn(
      "[IDB] User does not have harassment access, skipping chat cache",
    );
    return;
  }

  const db = await openDB();
  const transaction = db.transaction([STORES.HARASSMENT_CHATS], "readwrite");
  const store = transaction.objectStore(STORES.HARASSMENT_CHATS);

  return new Promise((resolve, reject) => {
    const request = store.put(chat);
    request.onsuccess = () => {
      db.close();
      resolve();
    };
    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
}

/**
 * Get harassment chat (only if user has access)
 */
export async function getHarassmentChat(
  postId: string,
): Promise<HarassmentChat | null> {
  const hasAccess = await hasHarassmentAccess();
  if (!hasAccess) {
    return null;
  }

  try {
    const db = await openDB();
    const transaction = db.transaction([STORES.HARASSMENT_CHATS], "readonly");
    const store = transaction.objectStore(STORES.HARASSMENT_CHATS);

    const result = await new Promise<HarassmentChat>((resolve, reject) => {
      const request = store.get(postId);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    db.close();
    return result || null;
  } catch (error) {
    console.error("[IDB] Error getting harassment chat:", error);
    return null;
  }
}

/**
 * Clear all cached data
 */
export async function clearAllCache(): Promise<void> {
  const db = await openDB();
  const transaction = db.transaction(
    [STORES.POSTS, STORES.HARASSMENT_CASES, STORES.HARASSMENT_CHATS],
    "readwrite",
  );

  await Promise.all([
    transaction.objectStore(STORES.POSTS).clear(),
    transaction.objectStore(STORES.HARASSMENT_CASES).clear(),
    transaction.objectStore(STORES.HARASSMENT_CHATS).clear(),
  ]);

  db.close();
  console.log("[IDB] All cache cleared");
}
