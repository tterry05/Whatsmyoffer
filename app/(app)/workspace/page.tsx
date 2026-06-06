import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function WorkspacePage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/workspace");
  }

  const { data: workspaces } = await supabase
    .from("workspaces")
    .select("id, name, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-8 px-6 py-12">
      <div>
        <p className="text-sm text-gray-500">Signed in as {user.email}</p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">Your workspace</h1>
        <p className="mt-2 text-gray-600">
          Compare offers, generate teaser reports, and unlock full decision reports from here.
        </p>
      </div>

      {workspaces && workspaces.length > 0 ? (
        <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
          {workspaces.map((workspace) => (
            <li key={workspace.id} className="px-4 py-3 text-sm text-gray-800">
              {workspace.name}
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-6 py-8 text-center">
          <p className="text-gray-700">No workspaces yet.</p>
          <p className="mt-2 text-sm text-gray-500">
            Use server actions or the upcoming workspace UI to create your first comparison.
          </p>
        </div>
      )}

      <Link href="/" className="text-sm text-indigo-600 hover:text-indigo-500">
        ← Back to home
      </Link>
    </main>
  );
}
