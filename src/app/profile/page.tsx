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
    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 animate-pulse">
      <div className="flex items-center gap-3">
         <div className="w-10 h-10 rounded-full bg-slate-200"></div>
         <div className="flex-1 space-y-2">
            <div className="h-4 bg-slate-200 rounded w-1/3"></div>
            <div className="h-3 bg-slate-200 rounded w-1/4"></div>
         </div>
      </div>
      <div className="space-y-2">
         <div className="h-4 bg-slate-200 rounded w-full"></div>
         <div className="h-4 bg-slate-200 rounded w-5/6"></div>
         <div className="h-4 bg-slate-200 rounded w-4/6"></div>
      </div>
      <div className="pt-4 flex items-center justify-between border-t border-slate-100">
         <div className="h-6 bg-slate-200 rounded w-16"></div>
         <div className="h-6 bg-slate-200 rounded w-20"></div>
      </div>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <main className="min-h-screen bg-slate-50 pt-24 pb-12 animate-pulse">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Header Skeleton */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden mb-10 relative">
          <div className="h-2 w-full bg-slate-200"></div>
          <div className="px-8 pt-10 pb-8 flex flex-col items-center text-center space-y-6">
            <div className="flex flex-col items-center gap-4 w-full">
              <div className="h-8 bg-slate-200 rounded-md w-1/3"></div>
              <div className="h-6 bg-slate-200 rounded-full w-24"></div>
            </div>
            <div className="flex gap-4 justify-center w-full">
               <div className="h-4 bg-slate-200 rounded w-32"></div>
               <div className="h-4 bg-slate-200 rounded w-32"></div>
            </div>
            <div className="flex gap-2 justify-center w-full mt-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-6 bg-slate-200 rounded-full w-20"></div>
              ))}
            </div>
          </div>
          <div className="border-t border-slate-100 bg-slate-50/50 grid grid-cols-2 divide-x divide-slate-200">
             <div className="py-6 flex flex-col items-center gap-2">
                <div className="h-8 bg-slate-200 rounded w-10"></div>
                <div className="h-3 bg-slate-200 rounded w-12"></div>
             </div>
             <div className="py-6 flex flex-col items-center gap-2">
                <div className="h-8 bg-slate-200 rounded w-10"></div>
                <div className="h-3 bg-slate-200 rounded w-12"></div>
             </div>
          </div>
        </div>

        {/* Activity Header Skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-2 border-b border-slate-200">
          <div className="flex items-center gap-3">
             <div className="w-9 h-9 bg-slate-200 rounded-lg"></div>
             <div className="h-8 bg-slate-200 rounded w-40"></div>
          </div>
          <div className="h-10 bg-slate-200 rounded-xl w-full sm:w-64"></div>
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
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden mb-10 relative">
      <div className="h-2 w-full bg-gradient-to-r from-slate-200 via-slate-400 to-slate-200"></div>

      <div className="px-8 pt-10 pb-8 flex flex-col items-center text-center">
        <div className="space-y-3 max-w-lg mx-auto">
          <div className="flex flex-col items-center gap-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {profile.name}
            </h1>
            <span className={`px-4 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-sm border whitespace-nowrap ${
                profile.role === "SUPER_ADMIN" || profile.role === "OWNER" 
                ? "bg-slate-900 text-white border-slate-900" 
                : "bg-white text-slate-700 border-slate-200"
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
          
          <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-slate-500 font-medium pt-1">
             <div className="flex items-center gap-1.5 hover:text-slate-800 transition-colors">
               <Mail size={14} />
               {profile.email}
             </div>
             <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
             <div className="flex items-center gap-1.5 hover:text-slate-800 transition-colors">
               <Calendar size={14} />
               Joined {joinDate}
             </div>
          </div>
        </div>

        {profile.badges && profile.badges.length > 0 && (
          <div className="mt-6 flex flex-wrap justify-center gap-2">
             {profile.badges.map((badge) => (
              <span key={badge} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 text-slate-700 text-[10px] font-bold border border-slate-200 uppercase tracking-wide">
                <CheckCircle2 size={12} className="text-blue-500" />
                {badge.replace(/_/g, " ")}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-slate-100 bg-slate-50/50 grid grid-cols-2 divide-x divide-slate-200">
         <div className="py-6 flex flex-col items-center justify-center hover:bg-slate-50 transition-colors">
            <span className="text-2xl font-bold text-slate-900">{stats.totalPosts}</span>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">Posts</span>
         </div>
         <div className="py-6 flex flex-col items-center justify-center hover:bg-slate-50 transition-colors">
            <span className="text-2xl font-bold text-slate-900">{stats.totalHearts}</span>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">Hearts</span>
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
    <main className="min-h-screen bg-slate-50 pt-24 pb-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        
        <ProfileHeader profile={userProfile} stats={stats} />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-2 border-b border-slate-200">
          <h2 className="flex items-center gap-3 font-bold text-2xl text-slate-900 tracking-tight">
            <div className="p-2 bg-slate-900 rounded-lg text-white">
               <Activity size={20} />
            </div>
            My Activity
          </h2>
          
          <div className="flex p-1 bg-white rounded-xl border border-slate-200 shadow-sm">
            {(["APPROVED", "PENDING", "REJECTED"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 w-1/3 cursor-pointer py-2 rounded-lg text-xs font-bold transition-all ${
                  activeTab === tab
                    ? "bg-slate-900 text-white shadow-md"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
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
            <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-300 animate-in fade-in zoom-in duration-500">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
                <Activity className="w-10 h-10 text-slate-400" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">No {activeTab.toLowerCase()} posts</h3>
              <p className="text-slate-500 max-w-xs mx-auto">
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