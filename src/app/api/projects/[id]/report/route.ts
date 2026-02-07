import { createSupabaseDataClient } from "@/lib/supabase/data-client";
import { errorJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { buildReportHtml } from "@/lib/report";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireUser(request);
  if (!user) {
    return errorJson(error ?? "Unauthorized", 401);
  }

  const { id } = await params;
  const supabase = await createSupabaseDataClient(user.id);

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (projectError || !project) {
    return errorJson(projectError?.message ?? "Project not found", 404);
  }

  const { data: steps, error: stepsError } = await supabase
    .from("project_steps")
    .select("*")
    .eq("project_id", id)
    .in("step_number", [1, 2, 3, 4])
    .order("step_number", { ascending: true });

  if (stepsError) {
    return errorJson(stepsError.message, 500);
  }

  const html = buildReportHtml({ project, steps: steps ?? [] });

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
    },
  });
}
