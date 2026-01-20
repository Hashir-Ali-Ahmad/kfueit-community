import { Suspense } from "react";
import HarassmentPageContent from "./HarassmentPageContent";
import LoadingScreen from "@/components/LoadingScreen";

// Prevent static pre-rendering for this protected page
export const dynamic = "force-dynamic";

export default function HarassmentPage() {
  return (
    <Suspense fallback={<LoadingScreen message="Loading Complaints..." subMessage="Accessing confidential data..." />}>
      <HarassmentPageContent />
    </Suspense>
  );
}