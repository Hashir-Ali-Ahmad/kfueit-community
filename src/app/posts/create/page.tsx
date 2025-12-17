import CreatePostForm from "@/components/posts/CreatePostForm";

export default function CreatePostPage() {
  return (
    <div className="max-w-2xl mx-auto py-10">
      <h1 className="text-2xl font-semibold mb-6">Create Post</h1>
      <CreatePostForm />
    </div>
  );
}
