import ModerationTable from "@/components/posts/ModerationTable";

export default function ModerationPage() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-semibold mb-6">Post Moderation</h1>
      <ModerationTable />
    </div>
  );
}
