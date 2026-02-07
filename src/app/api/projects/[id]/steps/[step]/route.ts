import { createSupabaseDataClient } from "@/lib/supabase/data-client";
import { errorJson, json } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { ensureProjectOwned } from "@/lib/project-guards";
import { callClaude } from "@/lib/claude";
import { getEnv } from "@/lib/env";

export const runtime = "nodejs";

const tryParseJson = (content?: string) => {
  if (!content) return null;
  const trimmed = content.trim();
  const stripFences = trimmed.startsWith("```")
    ? trimmed.replace(/^```[a-zA-Z]*\n?/, "").replace(/```$/, "")
    : trimmed;
  const candidate = stripFences.trim();
  try {
    return JSON.parse(candidate);
  } catch {
    const first = candidate.indexOf("{");
    if (first < 0) return null;
    const slice = candidate.slice(first);
    let balance = 0;
    let end = -1;
    for (let i = 0; i < slice.length; i += 1) {
      const ch = slice[i];
      if (ch === "{") balance += 1;
      if (ch === "}") balance -= 1;
      if (balance === 0) {
        end = i;
        break;
      }
    }
    const body = end >= 0 ? slice.slice(0, end + 1) : slice;
    const repaired = end >= 0 ? body : `${body}${"}".repeat(Math.max(0, balance))}`;
    const noTrailingCommas = repaired.replace(/,\s*([}\]])/g, "$1");
    try {
      return JSON.parse(noTrailingCommas);
    } catch {
      return null;
    }
  }
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; step: string }> }
) {
  const { user, error } = await requireUser(request);
  if (!user) {
    return errorJson(error ?? "Unauthorized", 401);
  }

  const { id, step } = await params;
  const owned = await ensureProjectOwned(id, user.id);
  if (!owned) {
    return errorJson("Project not found", 404);
  }
  const supabase = await createSupabaseDataClient(user.id);
  const { data, error: dbError } = await supabase
    .from("project_steps")
    .select("*")
    .eq("project_id", id)
    .eq("step_number", Number(step))
    .single();

  if (dbError) {
    return errorJson(dbError.message, 404);
  }

  return json({ step: data });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; step: string }> }
) {
  const { user, error } = await requireUser(request);
  if (!user) {
    return errorJson(error ?? "Unauthorized", 401);
  }

  const payload = await request.json().catch(() => ({}));
  const { id, step } = await params;
  const owned = await ensureProjectOwned(id, user.id);
  if (!owned) {
    return errorJson("Project not found", 404);
  }

  let aiResponse = payload.ai_response ?? null;
  let parsedOutput: Record<string, unknown> | null = null;
  const shouldCallAI =
    Boolean(payload.messages?.length) && Boolean(getEnv("OPENROUTER_API_KEY"));
  if (shouldCallAI) {
    try {
      const response = await callClaude({
        system: payload.system,
        messages: payload.messages,
        maxTokens: payload.max_tokens ?? 8192, // 提高到 8K，确保不截断
      });
      aiResponse = response;
      const content = response?.choices?.[0]?.message?.content;

      // 🔍 调试日志
      console.log("=== Claude 返回内容 ===");
      console.log("Content:", content);
      console.log("Content type:", typeof content);

      if (typeof content === "string") {
        parsedOutput = tryParseJson(content);
        console.log("Parsed output:", parsedOutput);
      }
      if (!parsedOutput) {
        console.error("❌ JSON 解析失败，原始内容:", content);
        return errorJson(`AI output invalid JSON. 原始内容: ${content?.substring(0, 200)}`, 500);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unknown AI error";
      return errorJson(`AI调用失败: ${message}`, 500);
    }
  }

  const supabase = await createSupabaseDataClient(user.id);
  const outputData = {
    ...(payload.output_data ?? {}),
    ...(parsedOutput ?? {}),
    ai_response: aiResponse,
  };
  const { data, error: dbError } = await supabase
    .from("project_steps")
    .upsert(
      {
        project_id: id,
        step_number: Number(step),
        step_name: payload.step_name ?? `Step ${step}`,
        ai_conversation: payload.ai_conversation ?? payload.messages ?? [],
        output_data: outputData,
        completed_at: payload.completed ? new Date().toISOString() : null,
      },
      { onConflict: "project_id,step_number" }
    )
    .select("*")
    .single();

  if (dbError) {
    return errorJson(dbError.message, 500);
  }

  if (payload.completed) {
    await supabase
      .from("projects")
      .update({ current_step: Math.min(Number(step) + 1, 8) })
      .eq("id", id);
  }

  return json({ step: data });
}
