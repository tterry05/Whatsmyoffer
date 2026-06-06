import { fetchActiveDecisionPass } from "@/lib/billing/active-pass";
import { dispatchNegotiationJob } from "@/lib/trigger/dispatch";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    workspaceId?: string;
    targetOfferId?: string;
    tone?: "professional" | "assertive" | "warm";
    audience?: "recruiter" | "hiring_manager" | "hr";
    context?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { workspaceId, targetOfferId, tone = "professional", audience = "recruiter", context } =
    body;

  if (!workspaceId || !targetOfferId) {
    return NextResponse.json(
      { error: "workspaceId and targetOfferId are required" },
      { status: 400 }
    );
  }

  const { data: workspace, error: workspaceError } = await supabase
    .from("workspaces")
    .select("id, user_id")
    .eq("id", workspaceId)
    .single();

  if (workspaceError || !workspace || workspace.user_id !== user.id) {
    return NextResponse.json({ error: "Workspace not found or unauthorized" }, { status: 404 });
  }

  const activePass = await fetchActiveDecisionPass(supabase, user.id);
  if (!activePass) {
    return NextResponse.json({ error: "No active Decision Pass" }, { status: 402 });
  }

  try {
    const result = await dispatchNegotiationJob({
      userId: user.id,
      workspaceId,
      targetOfferId,
      tone,
      audience,
      context,
    });

    return NextResponse.json({
      script: result.script,
      decisionPassId: activePass.id,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Negotiation generation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
