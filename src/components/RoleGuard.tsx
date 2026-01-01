"use client";

import { useSession } from "next-auth/react";
import { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";

interface Props {
  allowedRoles?: string[];
  allowedBadges?: string[];
  children: ReactNode;
}

export default function RoleGuard({ allowedRoles = [], allowedBadges = [], children }: Props) {
  const { data: session, status } = useSession();
  const router = useRouter();

  if (status === "loading") {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-slate-50 gap-6">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-slate-200 border-t-slate-900 rounded-full animate-spin"></div>
          <div className="absolute inset-0 flex items-center justify-center">
             <ShieldCheck className="w-6 h-6 text-slate-900" />
          </div>
        </div>
        <div className="flex flex-col items-center gap-1">
          <h3 className="text-slate-900 font-bold text-lg tracking-tight">Security Check</h3>
          <p className="text-slate-500 text-sm font-medium animate-pulse">Verifying access permissions...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    router.replace("/login");
    return null;
  }

  const userRole = session.user.role || "";
  const userBadges = (session.user as any).badges || [];

  const hasRole = allowedRoles.length === 0 || allowedRoles.includes(userRole);
  const hasBadge = allowedBadges.length === 0 ? false : allowedBadges.some(b => userBadges.includes(b));

  // If roles are specified, they must match OR a badge match is found
  // If neither are specified, hasRole will be true (allowing any auth user)
  const isAuthorized = hasRole || hasBadge;

  if (!isAuthorized) {
    router.replace("/unauthorized");
    return null;
  }

  return <div className="min-h-screen">{children}</div>;
}
