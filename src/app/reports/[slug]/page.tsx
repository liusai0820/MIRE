import { buildReportHtml } from "@/lib/report";
import { env } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export default async function ReportSharePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  if (!env.supabaseServiceRoleKey) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
        <h1 className="text-2xl font-semibold">分享链接尚未配置</h1>
        <p className="mt-3 text-sm text-slate-600">
          需要配置 SUPABASE_SERVICE_ROLE_KEY 以加载公开报告。
        </p>
      </main>
    );
  }

  const supabase = createSupabaseAdminClient();
  const { data: share, error: shareError } = await supabase
    .from("report_shares")
    .select("*")
    .eq("slug", slug)
    .single();

  if (shareError || !share) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
        <h1 className="text-2xl font-semibold">报告不存在或已失效</h1>
        <p className="mt-3 text-sm text-slate-600">请联系项目负责人。</p>
      </main>
    );
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("*")
    .eq("id", share.project_id)
    .single();

  const { data: pages } = await supabase
    .from("pages")
    .select("*")
    .eq("project_id", share.project_id)
    .order("page_number", { ascending: true });

  if (projectError || !project) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
        <h1 className="text-2xl font-semibold">报告加载失败</h1>
        <p className="mt-3 text-sm text-slate-600">请稍后重试。</p>
      </main>
    );
  }

  const html = buildReportHtml({ project, pages: pages ?? [] });

  return (
    <div className="h-screen w-full bg-slate-100">
      <iframe
        title={project.title}
        className="h-full w-full border-0"
        srcDoc={html}
      />
    </div>
  );
}
