import SuperAdminPageContent from "./SuperAdminPageContent";

// Prevent static pre-rendering for this protected page
export const dynamic = "force-dynamic";

export default function SuperAdminPage() {
  return <SuperAdminPageContent />;
}
