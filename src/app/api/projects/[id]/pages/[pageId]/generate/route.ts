import { createSupabaseDataClient } from "@/lib/supabase/data-client";
import { errorJson, json } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { ensureProjectOwned } from "@/lib/project-guards";
import { callClaude } from "@/lib/claude";
import { getEnv } from "@/lib/env";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; pageId: string }> }
) {
  const { user, error } = await requireUser(request);
  if (!user) {
    return errorJson(error ?? "Unauthorized", 401);
  }

  const { id, pageId } = await params;
  const owned = await ensureProjectOwned(id, user.id);
  if (!owned) {
    return errorJson("Project not found", 404);
  }
  const supabase = await createSupabaseDataClient(user.id);

  const { data: page, error: pageError } = await supabase
    .from("pages")
    .select("*")
    .eq("id", pageId)
    .eq("project_id", id)
    .single();

  if (pageError || !page) {
    return errorJson(pageError?.message ?? "Page not found", 404);
  }

  let generated = {
    summary: `AI生成: ${page.title}`,
    insights: [
      "基于搜索结果，趋势呈现上行。",
      "一线城市渗透率领先全国均值。",
    ],
    chart: {
      type: page.chart_type,
      data: [
        { name: "2023", value: 120 },
        { name: "2024", value: 165 },
        { name: "2025", value: 210 },
      ],
    },
  };

  if (getEnv("OPENROUTER_API_KEY")) {
    const response = await callClaude({
      system:
        "你是咨询顾问。请根据页面信息输出JSON，包含summary、insights(数组)、chart(type,data数组)。",
      messages: [
        {
          role: "user",
          content: JSON.stringify({
            title: page.title,
            layout: page.layout_type,
            chart: page.chart_type,
            requirements: page.content_requirements,
          }),
        },
      ],
      maxTokens: 800,
    });
    const content = response?.choices?.[0]?.message?.content;
    if (typeof content === "string") {
      try {
        generated = JSON.parse(content);
      } catch {
        generated = { ...generated, raw: content };
      }
    }
  }

  const { data, error: updateError } = await supabase
    .from("pages")
    .update({
      generated_content: generated,
      status: "completed",
    })
    .eq("id", pageId)
    .select("*")
    .single();

  if (updateError) {
    return errorJson(updateError.message, 500);
  }

  return json({ page: data });
}
