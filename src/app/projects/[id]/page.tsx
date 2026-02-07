import { redirect } from "next/navigation";
import { createSupabaseDataClient } from "@/lib/supabase/data-client";
import { getServerUser } from "@/lib/server-user";
import ProjectWorkspace from "@/components/ProjectWorkspace";

export const runtime = "nodejs";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getServerUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const supabase = await createSupabaseDataClient(user.id);

  const { data: project } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!project) {
    redirect("/projects");
  }

  const { data: steps } = await supabase
    .from("project_steps")
    .select("*")
    .eq("project_id", id)
    .order("step_number", { ascending: true });

  const { data: pages } = await supabase
    .from("pages")
    .select("*")
    .eq("project_id", id)
    .order("page_number", { ascending: true });

  return (
    <ProjectWorkspace
      project={project}
      steps={steps ?? []}
      pages={pages ?? []}
      userEmail={user.email}
    />
  );
}
