import { createSupabaseDataClient } from "@/lib/supabase/data-client";
import { errorJson, json } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { ensureProjectOwned } from "@/lib/project-guards";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; pageId: string }> }
) {
  const { user, error } = await requireUser(request);
  if (!user) {
    return errorJson(error ?? "Unauthorized", 401);
  }

  const payload = await request.json().catch(() => ({}));
  const { id, pageId } = await params;
  const owned = await ensureProjectOwned(id, user.id);
  if (!owned) {
    return errorJson("Project not found", 404);
  }

  const supabase = await createSupabaseDataClient(user.id);
  const { data, error: dbError } = await supabase
    .from("pages")
    .update({
      title: payload.title,
      layout_type: payload.layout_type,
      chart_type: payload.chart_type,
      content_requirements: payload.content_requirements,
      dependencies: payload.dependencies,
      search_queries: payload.search_queries,
      data_sources: payload.data_sources,
      generated_content: payload.generated_content,
      status: payload.status,
    })
    .eq("id", pageId)
    .eq("project_id", id)
    .select("*")
    .single();

  if (dbError) {
    return errorJson(dbError.message, 500);
  }

  return json({ page: data });
}
