import { createSupabaseDataClient } from "@/lib/supabase/data-client";
import { errorJson, json } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { ensureProjectOwned } from "@/lib/project-guards";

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
  const owned = await ensureProjectOwned(id, user.id);
  if (!owned) {
    return errorJson("Project not found", 404);
  }
  const supabase = await createSupabaseDataClient(user.id);
  const { data, error: dbError } = await supabase
    .from("pages")
    .select("*")
    .eq("project_id", id)
    .order("page_number", { ascending: true });

  if (dbError) {
    return errorJson(dbError.message, 500);
  }

  return json({ pages: data ?? [] });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireUser(request);
  if (!user) {
    return errorJson(error ?? "Unauthorized", 401);
  }

  const payload = await request.json().catch(() => ({}));
  const { id } = await params;
  const owned = await ensureProjectOwned(id, user.id);
  if (!owned) {
    return errorJson("Project not found", 404);
  }

  const supabase = await createSupabaseDataClient(user.id);
  const { data, error: dbError } = await supabase
    .from("pages")
    .insert({
      project_id: id,
      page_number: payload.page_number ?? 1,
      title: payload.title ?? "新页面",
      layout_type: payload.layout_type ?? "单图表",
      chart_type: payload.chart_type ?? "柱状图",
      content_requirements: payload.content_requirements ?? {},
      dependencies: payload.dependencies ?? [],
      search_queries: payload.search_queries ?? [],
      data_sources: payload.data_sources ?? [],
      generated_content: payload.generated_content ?? {},
      status: payload.status ?? "pending",
    })
    .select("*")
    .single();

  if (dbError) {
    return errorJson(dbError.message, 500);
  }

  return json({ page: data }, 201);
}
