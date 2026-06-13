import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getOrCreateUserWorkspaceId } from "@/lib/workspace/single-workspace";

export const dynamic = "force-dynamic";

/** Single workspace per user — redirect straight to the decision dashboard. */
export default async function WorkspacePage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/workspace");
  }

  const workspaceId = await getOrCreateUserWorkspaceId(supabase, user.id);
  redirect(`/workspace/${workspaceId}`);
}
