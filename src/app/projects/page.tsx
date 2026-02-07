import { redirect } from "next/navigation";
import { createSupabaseDataClient } from "@/lib/supabase/data-client";
import { getServerUser } from "@/lib/server-user";
import NewProjectButton from "@/components/NewProjectButton";

export const runtime = "nodejs";

export default async function ProjectsPage() {
  const user = await getServerUser();
  if (!user) {
    redirect("/login");
  }

  const supabase = await createSupabaseDataClient(user.id);
  const { data: projects } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="min-h-screen px-6 py-8 lg:px-10">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[var(--border-soft)] bg-[var(--panel)] px-6 py-4 shadow-[var(--shadow)]">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-[var(--ink-soft)]">
              MIRE Projects
            </p>
            <h1 className="mt-2 font-[var(--font-display)] text-3xl text-[var(--ink-strong)]">
              项目工作区
            </h1>
          </div>
          <NewProjectButton />
        </header>

        {projects && projects.length ? (
          <section className="grid gap-4 md:grid-cols-2">
            {projects.map((project) => (
              <article
                key={project.id}
                className="rounded-3xl border border-[var(--border-soft)] bg-white/90 p-5 shadow-[var(--shadow)]"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--ink-soft)]">
                  {project.industry ?? "未填写行业"}
                </p>
                <h2 className="mt-3 text-lg font-semibold text-[var(--ink-strong)]">
                  {project.title}
                </h2>
                <p className="mt-2 text-xs text-[var(--ink-soft)]">
                  当前状态: Step {project.current_step}
                </p>
                <a
                  href={`/projects/${project.id}`}
                  className="mt-4 inline-flex items-center rounded-full border border-[var(--border-soft)] px-4 py-2 text-xs font-semibold text-[var(--ink-soft)] transition hover:bg-[var(--accent-strong)] hover:text-white"
                >
                  进入工作台
                </a>
              </article>
            ))}
          </section>
        ) : (
          <section className="rounded-3xl border border-dashed border-[var(--border-soft)] bg-white/70 p-8 text-sm text-[var(--ink-soft)]">
            还没有项目，点击右上角创建一个新的咨询项目。
          </section>
        )}
      </div>
    </div>
  );
}
