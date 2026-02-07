import { createSupabaseDataClient } from "@/lib/supabase/data-client";
import { errorJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { buildReportHtml } from "@/lib/report";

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

  const html = buildReportHtml({ project, pages: pages ?? [] });

  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "networkidle" });
  const buffer = await page.pdf({ format: "A4", printBackground: true });
  await browser.close();

  const filename = `${project.title}.pdf`;
  const encoded = encodeURIComponent(filename);

  return new Response(buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="report.pdf"; filename*=UTF-8''${encoded}`,
    },
  });
}
