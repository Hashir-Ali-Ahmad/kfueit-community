import CreateUserPageContent from "./CreateUserPageContent";

// Prevent static pre-rendering for this protected page
export const dynamic = "force-dynamic";

export default function CreateUserPage() {
  return <CreateUserPageContent />;
}
