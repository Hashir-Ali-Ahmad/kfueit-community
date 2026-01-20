import ModerationPageContent from "./ModerationPageContent";

// Prevent static pre-rendering for this protected page
export const dynamic = "force-dynamic";

export default function ModerationPage() {
  return <ModerationPageContent />;
}
