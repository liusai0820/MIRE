import crypto from "node:crypto";
import { createSupabaseDataClient } from "@/lib/supabase/data-client";
import { errorJson, json } from "@/lib/api";
import { requireUser } from "@/lib/auth";

export const runtime = "nodejs";

const makeSlug = () => crypto.randomUUID().split("-")[0];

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

  const slug = makeSlug();
  const { data, error: shareError } = await supabase
    .from("report_shares")
    .insert({
      project_id: id,
      slug,
      access: payload.access ?? "internal",
      password_hash: payload.password_hash ?? null,
    })
    .select("*")
    .single();

  if (shareError) {
    return errorJson(shareError.message, 500);
  }

  return json({ share: data, url: `/reports/${slug}` }, 201);
}
