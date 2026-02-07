import { createSupabaseDataClient } from "@/lib/supabase/data-client";
import { errorJson, json } from "@/lib/api";
import { requireUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { user, error } = await requireUser(request);
  if (!user) {
    return errorJson(error ?? "Unauthorized", 401);
  }

  const supabase = await createSupabaseDataClient(user.id);
  const { data, error: dbError } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (dbError) {
    return errorJson(dbError.message, 500);
  }

  return json({ projects: data ?? [] });
}

export async function POST(request: Request) {
  const { user, error } = await requireUser(request);
  if (!user) {
    return errorJson(error ?? "Unauthorized", 401);
  }

  const payload = await request.json().catch(() => ({}));
  const title = payload.title ?? "新项目";
  const industry = payload.industry ?? null;

  const supabase = await createSupabaseDataClient(user.id);
  const { data, error: dbError } = await supabase
    .from("projects")
    .insert({
      title,
      industry,
      user_id: user.id,
      status: "draft",
      current_step: 1,
    })
    .select("*")
    .single();

  if (dbError) {
    return errorJson(dbError.message, 500);
  }

  return json({ project: data }, 201);
}
