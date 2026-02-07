import { createSupabaseDataClient } from "@/lib/supabase/data-client";
import { errorJson, json } from "@/lib/api";
import { requireUser } from "@/lib/auth";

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
  const { data, error: dbError } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (dbError) {
    return errorJson(dbError.message, 404);
  }

  return json({ project: data });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireUser(request);
  if (!user) {
    return errorJson(error ?? "Unauthorized", 401);
  }

  const payload = await request.json().catch(() => ({}));
  const { id } = await params;

  const supabase = await createSupabaseDataClient(user.id);
  const { data, error: dbError } = await supabase
    .from("projects")
    .update({
      title: payload.title,
      industry: payload.industry,
      status: payload.status,
      current_step: payload.current_step,
      theme_id: payload.theme_id,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (dbError) {
    return errorJson(dbError.message, 500);
  }

  return json({ project: data });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireUser(request);
  if (!user) {
    return errorJson(error ?? "Unauthorized", 401);
  }

  const { id } = await params;
  const supabase = await createSupabaseDataClient(user.id);
  const { error: dbError } = await supabase
    .from("projects")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (dbError) {
    return errorJson(dbError.message, 500);
  }

  return json({ ok: true });
}
