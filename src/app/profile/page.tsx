"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { 
  Activity, 
  Mail, 
  Calendar, 
  CheckCircle2
} from "lucide-react";
import PostCard from "@/components/feed/PostCard";
import { toast } from "sonner";
import { useSocket } from "@/components/SocketContext";
import RoleGuard from "@/components/RoleGuard";

// --- Types ---
interface UserProfile {
  _id: string;
  name: string;
  email: string;
  image?: string;
  role: string;
  createdAt: string;
  badges?: string[];
}

interface Stats {
  totalPosts: number;
  totalHearts: number;
}

// --- Sub-Components ---

function PostSkeleton() {
  return (
    <div className="bg-card rounded-2xl border border-border p-6 space-y-4 animate-pulse">
      <div className="flex items-center gap-3">
         <div className="w-10 h-10 rounded-full bg-muted"></div>
         <div className="flex-1 space-y-2">
            <div className="h-4 bg-muted rounded w-1/3"></div>
            <div className="h-3 bg-muted rounded w-1/4"></div>
         </div>
      </div>
      <div className="space-y-2">
         <div className="h-4 bg-muted rounded w-full"></div>
         <div className="h-4 bg-muted rounded w-5/6"></div>
         <div className="h-4 bg-muted rounded w-4/6"></div>
      </div>
      <div className="pt-4 flex items-center justify-between border-t border-border">
         <div className="h-6 bg-muted rounded w-16"></div>
         <div className="h-6 bg-muted rounded w-20"></div>
      </div>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <main className="min-h-screen bg-background pt-24 pb-12 animate-pulse">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Header Skeleton */}
        <div className="bg-card rounded-3xl border border-border shadow-sm overflow-hidden mb-10 relative">
          <div className="h-2 w-full bg-muted"></div>
          <div className="px-8 pt-10 pb-8 flex flex-col items-center text-center space-y-6">
            <div className="flex flex-col items-center gap-4 w-full">
              <div className="h-8 bg-muted rounded-md w-1/3"></div>
              <div className="h-6 bg-muted rounded-full w-24"></div>
            </div>
            <div className="flex gap-4 justify-center w-full">
               <div className="h-4 bg-muted rounded w-32"></div>
               <div className="h-4 bg-muted rounded w-32"></div>
            </div>
            <div className="flex gap-2 justify-center w-full mt-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-6 bg-muted rounded-full w-20"></div>
              ))}
            </div>
          </div>
          <div className="border-t border-border bg-secondary/50 grid grid-cols-2 divide-x divide-border">
             <div className="py-6 flex flex-col items-center gap-2">
                <div className="h-8 bg-muted rounded w-10"></div>
                <div className="h-3 bg-muted rounded w-12"></div>
             </div>
             <div className="py-6 flex flex-col items-center gap-2">
                <div className="h-8 bg-muted rounded w-10"></div>
                <div className="h-3 bg-muted rounded w-12"></div>
             </div>
          </div>
        </div>

        {/* Activity Header Skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-2 border-b border-border">
          <div className="flex items-center gap-3">
             <div className="w-9 h-9 bg-muted rounded-lg"></div>
             <div className="h-8 bg-muted rounded w-40"></div>
          </div>
          <div className="h-10 bg-muted rounded-xl w-full sm:w-64"></div>
        </div>

        {/* Posts Skeleton */}
        <div className="grid gap-6">
           {[...Array(3)].map((_, i) => (
             <PostSkeleton key={i} />
           ))}
        </div>
      </div>
    </main>
  );
}

function ProfileHeader({ profile, stats }: { profile: UserProfile; stats: Stats }) {
  const joinDate = new Date(profile.createdAt).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="bg-card rounded-3xl border border-border shadow-sm overflow-hidden mb-10 relative transition-colors group/header">
      <div className="h-2 w-full bg-gradient-to-r from-accent/40 via-accent to-accent/40 group-hover/header:h-3 transition-all duration-500"></div>

      <div className="px-8 pt-10 pb-8 flex flex-col items-center text-center">
        <div className="space-y-3 max-w-lg mx-auto">
          <div className="flex flex-col items-center gap-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
              {profile.name}
            </h1>
            <span className={`px-4 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-sm border whitespace-nowrap transition-colors ${
                profile.role === "SUPER_ADMIN" || profile.role === "OWNER" 
                ? "bg-primary text-primary-foreground border-primary" 
                : "bg-card text-muted-foreground border-border"
             }`}>
                {
                  profile.role === "USER" ? "Student" :
                  profile.role === "ADMIN" ? "Faculty" :
                  profile.role === "MODERATOR" ? "Moderator" :
                  profile.role === "SUPER_ADMIN" ? "Super Admin" :
                  profile.role === "OWNER" ? "Owner" :
                  profile.role.replace(/_/g, " ")
                }
             </span>
          </div>
          
          <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-muted-foreground font-medium pt-1">
             <div className="flex items-center gap-1.5 hover:text-foreground transition-colors group cursor-default">
               <Mail size={14} className="group-hover:text-accent transition-colors" />
               {profile.email}
             </div>
             <span className="w-1 h-1 bg-border rounded-full"></span>
             <div className="flex items-center gap-1.5 hover:text-foreground transition-colors group cursor-default">
               <Calendar size={14} className="group-hover:text-accent transition-colors" />
               Joined {joinDate}
             </div>
          </div>
        </div>

        {profile.badges && profile.badges.length > 0 && (
          <div className="mt-6 flex flex-wrap justify-center gap-2">
             {profile.badges.map((badge) => (
              <span key={badge} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary text-foreground text-[10px] font-bold border border-border uppercase tracking-wide">
                <CheckCircle2 size={12} className="text-accent" />
                {badge.replace(/_/g, " ")}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-border bg-secondary/50 grid grid-cols-2 divide-x divide-border">
         <div className="py-6 flex flex-col items-center justify-center hover:bg-secondary transition-colors cursor-default">
            <span className="text-2xl font-bold text-foreground">{stats.totalPosts}</span>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mt-1">Posts</span>
         </div>
         <div className="py-6 flex flex-col items-center justify-center hover:bg-secondary transition-colors cursor-default">
            <span className="text-2xl font-bold text-foreground">{stats.totalHearts}</span>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mt-1">Hearts</span>
         </div>
      </div>
    </div>
  );
}

// --- Main Content Component ---

function ProfileContent() {
  const { status } = useSession();

  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [activeTab, setActiveTab] = useState<"APPROVED" | "PENDING" | "REJECTED">("APPROVED");
  const { socket } = useSocket();
  
  const [stats, setStats] = useState<Stats>({
    totalPosts: 0,
    totalHearts: 0
  });

  // Real-time Updates
  useEffect(() => {
    if (!socket) return;

    const handleStatusChange = (data: { postId: string, status: string, action?: string }) => {
      setPosts((prevPosts) => {
        const postExists = prevPosts.find(p => p._id === data.postId);
        if (!postExists) return prevPosts;

        if (data.action === "DELETE" || data.status === "DELETED" || data.status !== activeTab) {
          return prevPosts.filter(p => p._id !== data.postId);
        }

        return prevPosts.map(p => p._id === data.postId ? { ...p, status: data.status } : p);
      });
    };

    const handlePostDeleted = (data: { postId: string }) => {
      setPosts((prev) => prev.filter(p => p._id !== data.postId));
    };

    socket.on("post-status-changed", handleStatusChange);
    socket.on("post-deleted", handlePostDeleted);

    return () => {
      socket.off("post-status-changed", handleStatusChange);
      socket.off("post-deleted", handlePostDeleted);
    };
  }, [socket, activeTab]);

  // Sync Stats with Posts (Client-side)
  useEffect(() => {
    if (activeTab === "APPROVED") {
      const hearts = posts.reduce((acc: number, post: any) => acc + (post.heartCount || 0), 0);
      setStats({
        totalPosts: posts.length,
        totalHearts: hearts
      });
    }
  }, [posts, activeTab]);

  useEffect(() => {
    if (status === "authenticated") {
      fetchProfile();
    }
  }, [status]);

  async function fetchProfile() {
    try {
      setLoadingProfile(true);
      const res = await fetch("/api/users/me");
      if (!res.ok) throw new Error("Failed to fetch profile");
      const data = await res.json();
      setUserProfile(data);
    } catch (error) {
      console.error(error);
      toast.error("Could not load profile");
    } finally {
      setLoadingProfile(false);
    }
  }

  useEffect(() => {
    if (userProfile?._id) {
      fetchUserPosts();
    }
  }, [userProfile, activeTab]);

  async function fetchUserPosts() {
    try {
      setLoadingPosts(true);
      const statusParam = activeTab === "APPROVED" ? "" : `&status=${activeTab}`;
      const res = await fetch(`/api/feed?author=${userProfile!._id}&limit=50${statusParam}`);
      if (!res.ok) throw new Error("Failed to fetch posts");
      const data = await res.json();
      const userPosts = data.posts || [];
      setPosts(userPosts);
      
      if (activeTab === "APPROVED") {
        const hearts = userPosts.reduce((acc: number, post: any) => acc + (post.heartCount || 0), 0);
        setStats({
          totalPosts: userPosts.length,
          totalHearts: hearts
        });
      }
    } catch (error) {
      console.error(error);
      toast.error("Could not load activity");
    } finally {
      setLoadingPosts(false);
    }
  }

  if (loadingProfile) {
    return <ProfileSkeleton />;
  }

  if (!userProfile) return null;

  return (
    <main className="min-h-screen bg-background pt-24 pb-12 transition-colors">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        
        <ProfileHeader profile={userProfile} stats={stats} />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-2 border-b border-border">
          <h2 className="flex items-center gap-3 font-bold text-2xl text-foreground tracking-tight">
            <div className="p-2 bg-accent rounded-lg text-accent-foreground shadow-lg shadow-accent/20 group-hover:scale-110 transition-transform">
               <Activity size={20} />
            </div>
            My Activity
          </h2>
          
          <div className="flex p-1 bg-card rounded-xl border border-border shadow-sm">
            {(["APPROVED", "PENDING", "REJECTED"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 w-1/3 cursor-pointer py-2 rounded-lg text-xs font-bold transition-all ${
                  activeTab === tab
                    ? "bg-accent text-accent-foreground shadow-lg shadow-accent/20 scale-105"
                    : "text-muted-foreground hover:bg-accent/5 hover:text-accent"
                }`}
              >
                {tab === "APPROVED" ? "Approved" : tab === "PENDING" ? "Pending" : "Rejected"}
              </button>
            ))}
          </div>
        </div>

        <section aria-label="User Posts" className="space-y-6 min-h-[300px]">
          {loadingPosts ? (
            <div className="grid gap-6">
               {[...Array(3)].map((_, i) => (
                 <PostSkeleton key={i} />
               ))}
            </div>
          ) : posts.length > 0 ? (
            <div className="grid gap-6 animate-in fade-in slide-in-from-bottom-8 duration-700">
              {posts.map((post) => (
                <PostCard 
                  key={post._id} 
                  post={post} 
                  hidePin={true}
                  onDelete={(id) => setPosts((prev) => prev.filter(p => p._id !== id))}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-card rounded-3xl border border-dashed border-border animate-in fade-in zoom-in duration-500">
              <div className="w-20 h-20 bg-secondary rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
                <Activity className="w-10 h-10 text-muted-foreground/30" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2">No {activeTab.toLowerCase()} posts</h3>
              <p className="text-muted-foreground max-w-xs mx-auto">
                {activeTab === "APPROVED" ? "You haven't posted anything yet." : 
                 activeTab === "PENDING" ? "You have no pending posts." : 
                 "You have no rejected posts."}
              </p>
            </div>
          )}
        </section>

      </div>
    </main>
  );
}

export default function ProfilePage() {
  return (
    <RoleGuard>
      <ProfileContent />
    </RoleGuard>
  );
}