"use client";

import { useRouter } from "next/navigation";
import PullToRefresh from "@/components/ui/PullToRefresh";
import { ReactNode } from "react";

interface PullToRefreshWrapperProps {
  children: ReactNode;
}

export default function PullToRefreshWrapper({ children }: PullToRefreshWrapperProps) {
  const router = useRouter();

  const handleRefresh = async () => {
    // Add a small delay for visual feedback
    await new Promise((resolve) => setTimeout(resolve, 500));
    router.refresh();
  };

  return (
    <PullToRefresh onRefresh={handleRefresh}>
      {children}
    </PullToRefresh>
  );
}
