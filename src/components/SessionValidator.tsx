"use client";

import { useSession, signOut } from "next-auth/react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useSocket } from "@/components/SocketContext";

export default function SessionValidator() {
  const { data: session, status, update } = useSession();
  const router = useRouter();
  const { socket } = useSocket();

  // Listen for role updates
  useEffect(() => {
    if (!socket) return;

    const handleRoleUpdate = async (data: any) => {
      console.log("Role/Badges updated:", data);
      await update(); // This triggers the jwt callback on backend
      toast.info("Your permissions have been updated.");
      router.refresh(); // Refresh current page to apply new permissions
    };

    socket.on("role-updated", handleRoleUpdate);

    return () => {
      socket.off("role-updated", handleRoleUpdate);
    };
  }, [socket, update, router]);

  useEffect(() => {
    // If no session after loading, user was logged out
    if (status === "unauthenticated") {
      return;
    }

    // Show welcome toast if just logged in
    if (status === "authenticated" && sessionStorage.getItem('justLoggedIn')) {
      toast.success("Welcome back!", {
        description: `Logged in as ${session?.user?.name}`,
      });
      sessionStorage.removeItem('justLoggedIn');
    }

    // If session is invalid (missing id), logout the user
    if (status === "authenticated" && !session?.user?.id) {
      toast.error("Your account is no longer active. You have been logged out.");
      signOut({ callbackUrl: "/login" });
      return;
    }

    // Optional: Periodically verify user still exists (every 5 minutes)
    const verifyUser = async () => {
      try {
        const res = await fetch("/api/auth/verify");
        if (!res.ok) {
          // User no longer exists or is blocked
          toast.error("Your account was removed or blocked. You have been logged out.");
          await signOut({ callbackUrl: "/login" });
        }
      } catch (err) {
        console.error("Session verification failed:", err);
      }
    };

    const interval = setInterval(verifyUser, 5 * 60 * 1000); // Every 5 minutes
    return () => clearInterval(interval);
  }, [session, status]);

  return null;
}
