import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { CreateWorkspaceForm } from "@/components/workspace/CreateWorkspaceForm";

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
    .select("id, name, status, created_at, completed_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <div className="mb-8">
        <p className="text-xs text-brand-muted">{user.email}</p>
        <h1 className="mt-1 font-display text-3xl text-brand-text">Workspaces</h1>
        <p className="mt-2 text-sm text-brand-muted">
          Compare offers, run teaser rankings, and unlock full decision reports.
        </p>
      </div>

      <CreateWorkspaceForm />

      <section className="mt-10">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-muted">
          Your workspaces
        </h2>
        {workspaces && workspaces.length > 0 ? (
          <ul className="mt-4 space-y-2">
            {workspaces.map((workspace) => (
              <li key={workspace.id}>
                <Link
                  href={`/workspace/${workspace.id}`}
                  className="surface flex items-center justify-between rounded-xl px-4 py-3 transition-colors hover:border-brand-gold/20"
                >
                  <div>
                    <p className="font-medium text-brand-text">{workspace.name}</p>
                    <p className="text-xs text-brand-muted">
                      {workspace.status === "completed" ? "Completed" : "Active"} ·{" "}
                      {new Date(workspace.created_at).toLocaleDateString("en-US")}
                    </p>
                  </div>
                  <span className="text-xs text-brand-gold">Open →</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-white/15 px-6 py-8 text-center">
            <p className="text-sm text-brand-muted">No workspaces yet. Create one above to get started.</p>
          </div>
        )}
      </section>
    </div>
  );
}
