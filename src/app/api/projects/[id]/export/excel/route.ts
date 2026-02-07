import { createSupabaseDataClient } from "@/lib/supabase/data-client";
import { errorJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { buildExcel } from "@/lib/report";

export const runtime = "nodejs";

export async function POST(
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

  const { data: pages, error: pagesError } = await supabase
    .from("pages")
    .select("*")
    .eq("project_id", id)
    .order("page_number", { ascending: true });

  if (pagesError) {
    return errorJson(pagesError.message, 500);
  }

  const buffer = await buildExcel({ project, pages: pages ?? [] });

  const filename = `${project.title}.xlsx`;
  const encoded = encodeURIComponent(filename);

  return new Response(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename=\"report.xlsx\"; filename*=UTF-8''${encoded}`,
    },
  });
}
