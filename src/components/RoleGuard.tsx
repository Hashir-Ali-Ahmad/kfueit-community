"use client";

import { useSession } from "next-auth/react";
import { ReactNode } from "react";
import { useRouter } from "next/navigation";
import LoadingScreen from "./LoadingScreen";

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
      <LoadingScreen 
        message="Security Check" 
        subMessage="Verifying access permissions..." 
      />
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
