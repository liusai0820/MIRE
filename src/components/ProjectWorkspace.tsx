"use client";

import { useEffect, useMemo, useState } from "react";
import SignOutButton from "@/components/SignOutButton";
import type { Project, ProjectPage, ProjectStep } from "@/types";

const defaultSteps = [
  { id: 1, title: "问题定义" },
  { id: 2, title: "Issue Tree" },
  { id: 3, title: "假设形成" },
  { id: 4, title: "论证方式" },
  { id: 5, title: "页面设计" },
  { id: 6, title: "数据收集" },
  { id: 7, title: "报告生成" },
  { id: 8, title: "导出分享" },
];

const themes = [
  { name: "MIRE Classic", primary: "#00205B", accent: "#00A3A1" },
  { name: "BCG Green", primary: "#00743F", accent: "#FFB81C" },
  { name: "Bain Red", primary: "#C8102E", accent: "#1A1A1A" },
  { name: "Deloitte Green", primary: "#86BC25", accent: "#0076A8" },
  { name: "Modern Blue", primary: "#0066FF", accent: "#6C63FF" },
  { name: "Corporate Gray", primary: "#2C3E50", accent: "#E74C3C" },
];

const buildStatuses = (currentStep: number) =>
  defaultSteps.map((step) => {
    if (step.id < currentStep) return { ...step, status: "done" } as const;
    if (step.id === currentStep) return { ...step, status: "active" } as const;
    return { ...step, status: "todo" } as const;
  });

const mapPages = (pages: ProjectPage[]) =>
  pages.map((page) => ({
    id: page.id,
    title: page.title,
    layout: page.layout_type,
    chart: page.chart_type,
    dependency: page.dependencies?.length ? "依赖" : "独立",
    status: page.status,
  }));

const getStepOutput = (steps: ProjectStep[], stepNumber: number) => {
  const step = steps.find((item) => item.step_number === stepNumber);
  return (step?.output_data as any) ?? {};
};

const IssueNode = ({ node }: { node: any }) => {
  return (
    <div className="rounded-2xl border border-[var(--border-soft)] bg-white/90 p-4">
      <p className="text-sm font-semibold text-[var(--ink-strong)]">
        {node.title}
      </p>
      {Array.isArray(node.sub_issues) && node.sub_issues.length ? (
        <div className="mt-2 space-y-2">
          {node.sub_issues.map((child: any) => (
            <div
              key={child.title}
              className="rounded-xl border border-[var(--border-soft)] bg-white px-3 py-2 text-xs text-[var(--ink-soft)]"
            >
              {child.title}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export default function ProjectWorkspace({
  project,
  steps,
  pages,
  userEmail,
}: {
  project: Project;
  steps: ProjectStep[];
  pages: ProjectPage[];
  userEmail?: string | null;
}) {
  const [localSteps, setLocalSteps] = useState<ProjectStep[]>(steps);
  const [localPages, setLocalPages] = useState<ProjectPage[]>(pages);
  const [saving, setSaving] = useState(false);

  const [step1Input, setStep1Input] = useState("");
  const [step3Input, setStep3Input] = useState("");
  const [step4Input, setStep4Input] = useState("");
  const [issueTreeDraft, setIssueTreeDraft] = useState<any[]>([]);
  const [hypothesesDraft, setHypothesesDraft] = useState<any[]>([]);
  const [argumentationDraft, setArgumentationDraft] = useState<any[]>([]);
  const [newIssueTitle, setNewIssueTitle] = useState("");
  const [actionError, setActionError] = useState("");

  const stepStatuses = useMemo(
    () => buildStatuses(project.current_step ?? 1),
    [project.current_step]
  );

  const step1Output = getStepOutput(localSteps, 1);
  const step2Output = getStepOutput(localSteps, 2);
  const step3Output = getStepOutput(localSteps, 3);
  const step4Output = getStepOutput(localSteps, 4);

  useEffect(() => {
    setIssueTreeDraft(
      Array.isArray(step2Output.issue_tree) ? step2Output.issue_tree : []
    );
    setHypothesesDraft(
      Array.isArray(step3Output.hypotheses) ? step3Output.hypotheses : []
    );
    setArgumentationDraft(
      Array.isArray(step4Output.argumentation)
        ? step4Output.argumentation
        : []
    );
  }, [step2Output.issue_tree, step3Output.hypotheses, step4Output.argumentation]);

  const searchLogs = Array.isArray(step3Output.search_logs)
    ? step3Output.search_logs
    : [];

  const pagePlan = localPages.length ? mapPages(localPages) : [];

  const refreshPages = async () => {
    const response = await fetch(`/api/projects/${project.id}/pages`);
    if (!response.ok) return;
    const data = await response.json();
    if (data?.pages) {
      setLocalPages(data.pages);
    }
  };

  const saveStep = async (stepNumber: number, payload: Record<string, unknown>) => {
    const response = await fetch(
      `/api/projects/${project.id}/steps/${stepNumber}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setActionError(data?.error ?? `步骤 ${stepNumber} 保存失败 (${response.status})`);
      return null;
    }
    const data = await response.json();
    if (data?.step) {
      const nextSteps = localSteps.filter(
        (step) => step.step_number !== data.step.step_number
      );
      setLocalSteps([...nextSteps, data.step]);
    }
    return data?.step ?? null;
  };

  // Step 4 自动模式：AI 基于假设生成论证方式
  const handleStep4Auto = async (hypotheses: any[], goal: string) => {
    const hypothesesSummary = hypotheses
      .map((h: any) => `- ${h.title}: ${h.detail}`)
      .join("\n");

    await saveStep(4, {
      step_name: "论证方式",
      messages: [
        {
          role: "user",
          content: `基于以下研究假设，请设计论证路径：\n\n${hypothesesSummary}\n\n目标：${goal}`
        }
      ],
      system:
        "你是McKinsey顾问。请为每个假设设计论证方式（论点、证据类型、论证方法），最后输出JSON：{\"argumentation\":[{\"claim\":\"论点\",\"evidence\":\"需要的证据\",\"method\":\"论证方法\"}]}。可以先思考，最后用```json包裹。",
      completed: true,
    });
  };

  // Step 3 自动模式：AI 基于 Issue Tree 自己生成假设
  const handleStep3Auto = async (issueTree: any[], goal: string) => {
    const issueTreeSummary = issueTree
      .map((node: any) => `- ${node.title}: ${node.sub_issues?.map((s: any) => s.title).join(", ")}`)
      .join("\n");

    const step3 = await saveStep(3, {
      step_name: "假设形成",
      messages: [
        {
          role: "user",
          content: `基于以下 Issue Tree，请生成研究假设和搜索方向：\n\n${issueTreeSummary}\n\n核心目标：${goal}`
        }
      ],
      system:
        "你是McKinsey顾问。请生成3-5个研究假设和对应的搜索方向，最后输出JSON：{\"hypotheses\":[{\"title\":\"假设标题\",\"detail\":\"假设详情\"}],\"search_logs\":[\"搜索关键词1\",\"搜索关键词2\"]}。可以先思考，最后用```json包裹。",
      completed: true,
    });

    if (!step3) return;

    // 直接从返回值提取数据，不依赖状态
    const hypotheses = step3.output_data?.hypotheses || [];

    // 自动触发 Step 4，传入数据
    await handleStep4Auto(hypotheses, goal);
  };

  const handleStep1 = async () => {
    if (!step1Input.trim()) return;
    setSaving(true);
    setActionError("");

    // Step 1: 问题定义
    const step1 = await saveStep(1, {
      step_name: "问题定义",
      messages: [{ role: "user", content: step1Input.trim() }],
      system:
        "你是McKinsey顾问。请基于用户问题定义，输出JSON格式：{\"goal\":\"核心目标\",\"non_goal\":\"排除范围\",\"scope\":\"研究范围\",\"deliverables\":\"交付物\"}。可以先思考，最后用```json包裹输出。",
      completed: true,
    });

    if (!step1) {
      setSaving(false);
      return;
    }

    // 直接从返回值提取数据
    const goal = step1.output_data?.goal || "";
    const scope = step1.output_data?.scope || "";
    const non_goal = step1.output_data?.non_goal || "";
    const deliverables = step1.output_data?.deliverables || "";

    // 自动触发 Step 2，传入数据
    await handleStep2(goal, scope, non_goal, deliverables);
    setSaving(false);
  };

  const handleStep2 = async (goal?: string, scope?: string, non_goal?: string, deliverables?: string) => {
    setSaving(true);
    setActionError("");

    // 如果没传参数，从状态读取（用户手动点击按钮的情况）
    const context = {
      goal: goal ?? step1Output.goal,
      scope: scope ?? step1Output.scope,
      non_goal: non_goal ?? step1Output.non_goal,
      deliverables: deliverables ?? step1Output.deliverables,
    };

    const step2 = await saveStep(2, {
      step_name: "Issue Tree",
      messages: [
        {
          role: "user",
          content: `请基于以下问题定义，用MECE原则生成Issue Tree。\n\n${JSON.stringify(context, null, 2)}\n\n要求：\n1. 生成4个一级分支，每个最多3个子分支\n2. 不要更深层级\n3. 最后必须输出JSON格式：{\"issue_tree\":[{\"title\":\"分支名\",\"sub_issues\":[{\"title\":\"子分支\"}]}]}`
        }
      ],
      system:
        "你是McKinsey顾问，擅长MECE拆解。请先思考如何拆解问题，然后在回答最后输出一个JSON对象（用```json包裹）。",
      completed: true,
    });

    if (!step2) {
      setSaving(false);
      return;
    }

    // 直接从返回值提取数据
    const issueTree = step2.output_data?.issue_tree || [];

    // 自动触发 Step 3，传入数据
    await handleStep3Auto(issueTree, context.goal);
    setSaving(false);
  };

  const handleStep2Save = async () => {
    setSaving(true);
    await saveStep(2, {
      step_name: "Issue Tree",
      output_data: { ...step2Output, issue_tree: issueTreeDraft },
    });
    setSaving(false);
  };

  // Step 3 手动模式：用户补充输入（高级选项）
  const handleStep3 = async () => {
    if (!step3Input.trim()) return;
    setSaving(true);
    const conversation = [
      ...(Array.isArray(step3Output.messages) ? step3Output.messages : []),
      { role: "user", content: step3Input.trim() },
    ];
    await saveStep(3, {
      step_name: "假设形成",
      messages: conversation,
      system:
        "你是McKinsey顾问。请生成假设和搜索方向，最后输出JSON：{\"hypotheses\":[{\"title\":\"\",\"detail\":\"\"}],\"search_logs\":[]}。可以先思考，最后用```json包裹。",
      completed: true,
    });
    setStep3Input("");
    setSaving(false);
  };

  const handleStep3Save = async () => {
    setSaving(true);
    await saveStep(3, {
      step_name: "假设形成",
      output_data: { ...step3Output, hypotheses: hypothesesDraft },
    });
    setSaving(false);
  };

  // Step 4 手动模式：用户补充输入（高级选项）
  const handleStep4 = async () => {
    if (!step4Input.trim()) return;
    setSaving(true);
    await saveStep(4, {
      step_name: "论证方式",
      messages: [{ role: "user", content: step4Input.trim() }],
      system:
        "你是McKinsey顾问。请设计论证路径，最后输出JSON：{\"argumentation\":[{\"claim\":\"\",\"evidence\":\"\",\"method\":\"\"}]}。可以先思考，最后用```json包裹。",
      completed: true,
    });
    setStep4Input("");
    setSaving(false);
  };

  const handleStep4Save = async () => {
    setSaving(true);
    await saveStep(4, {
      step_name: "论证方式",
      output_data: { ...step4Output, argumentation: argumentationDraft },
    });
    setSaving(false);
  };

  const handleGeneratePages = async () => {
    setSaving(true);
    const context = {
      goal: step1Output.goal,
      hypotheses: hypothesesDraft,
      argumentation: argumentationDraft,
    };
    const step = await saveStep(5, {
      step_name: "页面设计",
      messages: [{ role: "user", content: JSON.stringify(context) }],
      system:
        "你是McKinsey顾问。请设计PPT页面规划，最后输出JSON：{\"pages\":[{\"title\":\"\",\"layout_type\":\"单图表\",\"chart_type\":\"柱状图\",\"content_requirements\":{},\"dependencies\":[],\"search_queries\":[]}]}。可以先思考，最后用```json包裹。",
      completed: true,
    });

    if (step?.output_data?.pages && Array.isArray(step.output_data.pages)) {
      const created: ProjectPage[] = [];
      for (const [index, page] of step.output_data.pages.entries()) {
        const response = await fetch(`/api/projects/${project.id}/pages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            page_number: index + 1,
            title: page.title,
            layout_type: page.layout_type ?? "单图表",
            chart_type: page.chart_type ?? "柱状图",
            content_requirements: page.content_requirements ?? {},
            dependencies: page.dependencies ?? [],
            search_queries: page.search_queries ?? [],
          }),
        });
        if (response.ok) {
          const data = await response.json();
          if (data?.page) created.push(data.page);
        }
      }
      if (created.length) {
        setLocalPages(created);
      }
    }
    setSaving(false);
  };

  const handleGeneratePage = async (pageId: string) => {
    const response = await fetch(`/api/projects/${project.id}/pages/${pageId}/generate`, {
      method: "POST",
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setActionError(data?.error ?? "页面生成失败");
      return;
    }
    await refreshPages();
  };

  const handleGenerateAllPages = async () => {
    setSaving(true);
    for (const page of localPages) {
      await handleGeneratePage(page.id);
    }
    setSaving(false);
  };

  const handleAddPage = async () => {
    const title = window.prompt("页面标题", "市场规模");
    if (!title) return;

    const response = await fetch(`/api/projects/${project.id}/pages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        page_number: localPages.length + 1,
        layout_type: "单图表",
        chart_type: "柱状图",
      }),
    });

    if (!response.ok) return;
    const data = await response.json();
    if (data?.page) {
      setLocalPages([...localPages, data.page]);
    }
  };

  const handleShare = async () => {
    const response = await fetch(`/api/projects/${project.id}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ access: "public" }),
    });
    if (!response.ok) return;
    const data = await response.json();
    if (data?.url) {
      const fullUrl = `${window.location.origin}${data.url}`;
      navigator.clipboard?.writeText(fullUrl);
      window.alert(`分享链接已复制: ${fullUrl}`);
    }
  };

  const downloadFile = async (endpoint: string, filename: string) => {
    const response = await fetch(endpoint, { method: "POST" });
    if (!response.ok) return;
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen px-6 py-8 lg:px-10">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[var(--border-soft)] bg-[var(--panel)] px-6 py-4 shadow-[var(--shadow)]">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-strong)] text-sm font-semibold text-white">
              MIRE
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-[var(--ink-soft)]">
                MECE Insight Report Engine
              </p>
              <h1 className="font-[var(--font-display)] text-2xl text-[var(--ink-strong)]">
                咨询级商业分析工作台
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-white/80 px-4 py-2 text-xs font-semibold text-[var(--ink-strong)] shadow-sm">
              {userEmail ?? "Consultant"}
            </div>
            <SignOutButton />
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="rounded-3xl border border-[var(--border-soft)] bg-[var(--panel)] p-5 shadow-[var(--shadow)]">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--ink-soft)]">
              8步引导式
            </p>
            <ul className="mt-5 space-y-3">
              {stepStatuses.map((step) => {
                const isActive = step.status === "active";
                return (
                  <li
                    key={step.id}
                    className={`flex items-center justify-between rounded-2xl border px-4 py-3 transition ${
                      isActive
                        ? "border-[var(--accent-strong)] bg-white"
                        : "border-transparent bg-white/60"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold text-[var(--ink-soft)]">
                        STEP {step.id}
                      </p>
                      <p className="text-sm font-semibold text-[var(--ink-strong)]">
                        {step.title}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase ${
                        step.status === "done"
                          ? "bg-emerald-100 text-emerald-700"
                          : step.status === "active"
                          ? "bg-[var(--accent-strong)] text-white"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {step.status === "done"
                        ? "Done"
                        : step.status === "active"
                        ? "Now"
                        : "Next"}
                    </span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-6 rounded-2xl border border-dashed border-[var(--border-soft)] bg-white/70 p-4">
              <p className="text-xs font-semibold text-[var(--ink-soft)]">项目状态</p>
              <p className="mt-2 text-sm font-semibold text-[var(--ink-strong)]">
                {project.title}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-soft)]">
                当前进度: Step {project.current_step}, 已完成
                {Math.max(project.current_step - 1, 0)}/8
              </p>
            </div>
          </aside>

          <main className="space-y-6">
            {actionError ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {actionError}
              </div>
            ) : null}
            <section className="rounded-3xl border border-[var(--border-soft)] bg-[var(--panel-strong)] p-6 shadow-[var(--shadow)]">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--ink-soft)]">
                Step 1 - 问题定义
              </p>
              <h2 className="mt-2 font-[var(--font-display)] text-2xl text-[var(--ink-strong)]">
                定义问题边界
              </h2>
              <div className="mt-4 space-y-3">
                <textarea
                  value={step1Input}
                  onChange={(event) => setStep1Input(event.target.value)}
                  className="h-24 w-full rounded-2xl border border-[var(--border-soft)] bg-white p-3 text-sm outline-none focus:border-[var(--accent-strong)]"
                  placeholder="请描述客户问题、范围、行业、地域与预期交付物"
                />
                <button
                  type="button"
                  onClick={handleStep1}
                  disabled={saving}
                  className="rounded-full bg-[var(--accent-strong)] px-4 py-2 text-xs font-semibold text-white"
                >
                  {saving ? "生成中..." : "生成问题定义"}
                </button>
                {step1Output.goal ? (
                  <div className="rounded-2xl border border-[var(--border-soft)] bg-white/90 p-4 text-sm text-[var(--ink-strong)]">
                    <p className="font-semibold">核心目标</p>
                    <p className="mt-1 text-[var(--ink-soft)]">{step1Output.goal}</p>
                    <p className="mt-3 font-semibold">排除范围</p>
                    <p className="mt-1 text-[var(--ink-soft)]">
                      {step1Output.non_goal}
                    </p>
                  </div>
                ) : null}
              </div>
            </section>

            <section className="rounded-3xl border border-[var(--border-soft)] bg-[var(--panel-strong)] p-6 shadow-[var(--shadow)]">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--ink-soft)]">
                Step 2 - Issue Tree
              </p>
              <h2 className="mt-2 font-[var(--font-display)] text-2xl text-[var(--ink-strong)]">
                MECE 拆解
              </h2>
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleStep2()}
                    disabled={saving || !step1Output.goal}
                    className="rounded-full bg-[var(--accent-strong)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                  >
                    生成 Issue Tree
                  </button>
                  <button
                    type="button"
                    onClick={handleStep2Save}
                    disabled={saving || !issueTreeDraft.length}
                    className="rounded-full border border-[var(--border-soft)] px-4 py-2 text-xs font-semibold text-[var(--ink-soft)]"
                  >
                    保存调整
                  </button>
                </div>
                {issueTreeDraft.length ? (
                  <>
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-xs text-emerald-700">
                      ✅ Issue Tree 已生成，共 {issueTreeDraft.length} 个一级分支
                    </div>
                    <div className="grid gap-3 md:grid-cols-2">
                      {issueTreeDraft.map((node: any) => (
                        <IssueNode key={node.title} node={node} />
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-white/70 p-4 text-xs text-[var(--ink-soft)]">
                    请先完成 Step 1，然后点击"生成 Issue Tree"
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <input
                    value={newIssueTitle}
                    onChange={(event) => setNewIssueTitle(event.target.value)}
                    className="flex-1 rounded-full border border-[var(--border-soft)] bg-white px-4 py-2 text-xs outline-none"
                    placeholder="新增一级分支"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newIssueTitle.trim()) return;
                      setIssueTreeDraft([
                        ...issueTreeDraft,
                        { title: newIssueTitle.trim(), sub_issues: [] },
                      ]);
                      setNewIssueTitle("");
                    }}
                    className="rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white"
                  >
                    添加
                  </button>
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-[var(--border-soft)] bg-[var(--panel-strong)] p-6 shadow-[var(--shadow)]">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--ink-soft)]">
                Step 3 - 假设形成
              </p>
              <h2 className="mt-2 font-[var(--font-display)] text-2xl text-[var(--ink-strong)]">
                假设驱动研究方向
              </h2>
              <div className="mt-4 space-y-3">
                {hypothesesDraft.length ? (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-xs text-emerald-700">
                    ✅ 已自动生成 {hypothesesDraft.length} 个研究假设
                  </div>
                ) : (
                  <p className="text-xs text-[var(--ink-soft)]">
                    💡 Step 3 会在 Step 2 完成后自动生成。如需补充或调整假设，可在下方输入。
                  </p>
                )}
                <details className="rounded-2xl border border-[var(--border-soft)] bg-white/70 p-4">
                  <summary className="cursor-pointer text-xs font-semibold text-[var(--ink-soft)]">
                    高级选项：手动补充假设
                  </summary>
                  <textarea
                    value={step3Input}
                    onChange={(event) => setStep3Input(event.target.value)}
                    className="mt-3 h-24 w-full rounded-2xl border border-[var(--border-soft)] bg-white p-3 text-sm outline-none focus:border-[var(--accent-strong)]"
                    placeholder="补充研究范围或指标，生成假设与搜索方向"
                  />
                  <button
                    type="button" onClick={handleStep3}
                    disabled={saving}
                    className="mt-2 rounded-full bg-[var(--accent-strong)] px-4 py-2 text-xs font-semibold text-white"
                  >
                    {saving ? "生成中..." : "补充假设"}
                  </button>
                </details>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button" onClick={handleStep3Save}
                    disabled={saving || !hypothesesDraft.length}
                    className="rounded-full border border-[var(--border-soft)] px-4 py-2 text-xs font-semibold text-[var(--ink-soft)]"
                  >
                    保存排序
                  </button>
                </div>
                {hypothesesDraft.length ? (
                  <div className="space-y-3">
                    {hypothesesDraft.map((item: any, index: number) => (
                      <div
                        key={item.title}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-soft)] bg-white/90 p-4"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[var(--ink-strong)]">
                            {item.title}
                          </p>
                          <p className="mt-1 text-xs text-[var(--ink-soft)]">
                            {item.detail}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <button
                            type="button" onClick={() => {
                              if (index === 0) return;
                              const next = [...hypothesesDraft];
                              const tmp = next[index - 1];
                              next[index - 1] = next[index];
                              next[index] = tmp;
                              setHypothesesDraft(next);
                            }}
                            className="rounded-full border border-[var(--border-soft)] px-3 py-1"
                          >
                            上移
                          </button>
                          <button
                            type="button" onClick={() => {
                              if (index === hypothesesDraft.length - 1) return;
                              const next = [...hypothesesDraft];
                              const tmp = next[index + 1];
                              next[index + 1] = next[index];
                              next[index] = tmp;
                              setHypothesesDraft(next);
                            }}
                            className="rounded-full border border-[var(--border-soft)] px-3 py-1"
                          >
                            下移
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
                {searchLogs.length ? (
                  <div className="rounded-2xl border border-[var(--border-soft)] bg-white/90 p-4 text-xs text-[var(--ink-soft)]">
                    <p className="font-semibold mb-2">搜索关键词：</p>
                    {searchLogs.map((log: string) => (
                      <p key={log}>- {log}</p>
                    ))}
                  </div>
                ) : null}
              </div>
            </section>

            <section className="rounded-3xl border border-[var(--border-soft)] bg-[var(--panel-strong)] p-6 shadow-[var(--shadow)]">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--ink-soft)]">
                Step 4 - 论证方式
              </p>
              <h2 className="mt-2 font-[var(--font-display)] text-2xl text-[var(--ink-strong)]">
                论证路径设计
              </h2>
              <div className="mt-4 space-y-3">
                {argumentationDraft.length ? (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-xs text-emerald-700">
                    ✅ 已自动生成 {argumentationDraft.length} 个论证路径
                  </div>
                ) : (
                  <p className="text-xs text-[var(--ink-soft)]">
                    💡 Step 4 会在 Step 3 完成后自动生成。如需补充或调整论证方式，可在下方输入。
                  </p>
                )}
                <details className="rounded-2xl border border-[var(--border-soft)] bg-white/70 p-4">
                  <summary className="cursor-pointer text-xs font-semibold text-[var(--ink-soft)]">
                    高级选项：手动补充论证方式
                  </summary>
                  <textarea
                    value={step4Input}
                    onChange={(event) => setStep4Input(event.target.value)}
                    className="mt-3 h-24 w-full rounded-2xl border border-[var(--border-soft)] bg-white p-3 text-sm outline-none focus:border-[var(--accent-strong)]"
                    placeholder="说明需要的论证方式与判断标准"
                  />
                  <button
                    type="button" onClick={handleStep4}
                    disabled={saving}
                    className="mt-2 rounded-full bg-[var(--accent-strong)] px-4 py-2 text-xs font-semibold text-white"
                  >
                    {saving ? "生成中..." : "补充论证方式"}
                  </button>
                </details>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button" onClick={handleStep4Save}
                    disabled={saving || !argumentationDraft.length}
                    className="rounded-full border border-[var(--border-soft)] px-4 py-2 text-xs font-semibold text-[var(--ink-soft)]"
                  >
                    保存调整
                  </button>
                </div>
                {argumentationDraft.length ? (
                  <div className="grid gap-3 md:grid-cols-2">
                    {argumentationDraft.map((item: any) => (
                      <div
                        key={item.claim}
                        className="rounded-2xl border border-[var(--border-soft)] bg-white/90 p-4"
                      >
                        <p className="text-sm font-semibold text-[var(--ink-strong)]">
                          {item.claim}
                        </p>
                        <p className="mt-1 text-xs text-[var(--ink-soft)]">
                          证据: {item.evidence}
                        </p>
                        <p className="mt-1 text-xs text-[var(--ink-soft)]">
                          方法: {item.method}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </section>

            <section className="rounded-3xl border border-[var(--border-soft)] bg-[var(--panel-strong)] p-6 shadow-[var(--shadow)]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--ink-soft)]">
                    Step 5 - 页面设计
                  </p>
                  <h3 className="mt-2 font-[var(--font-display)] text-2xl text-[var(--ink-strong)]">
                    Dummy Pages 规划
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button" onClick={handleGeneratePages}
                    disabled={saving}
                    className="rounded-full bg-[var(--accent-strong)] px-4 py-2 text-xs font-semibold text-white"
                  >
                    {saving ? "生成中..." : "AI生成页面"}
                  </button>
                  <button
                    type="button" onClick={handleAddPage}
                    className="rounded-full border border-[var(--border-soft)] px-4 py-2 text-xs font-semibold text-[var(--ink-soft)]"
                  >
                    新增页面
                  </button>
                  <button
                    type="button" onClick={refreshPages}
                    className="rounded-full border border-[var(--border-soft)] px-4 py-2 text-xs font-semibold text-[var(--ink-soft)]"
                  >
                    刷新
                  </button>
                </div>
              </div>

              {pagePlan.length ? (
                <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {pagePlan.map((page) => (
                    <article
                      key={page.id}
                      className="rounded-2xl border border-[var(--border-soft)] bg-white/90 p-4 transition hover:-translate-y-1 hover:shadow-lg"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-[var(--ink-strong)]">
                          {page.title}
                        </p>
                        <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">
                          {page.dependency}
                        </span>
                      </div>
                      <div className="mt-4 space-y-2 text-xs text-[var(--ink-soft)]">
                        <p>布局: {page.layout}</p>
                        <p>图表: {page.chart}</p>
                        <p>状态: {page.status}</p>
                      </div>
                      <button
                        type="button" onClick={() => handleGeneratePage(page.id)}
                        className="mt-4 w-full rounded-xl border border-[var(--border-soft)] px-3 py-2 text-xs font-semibold text-[var(--ink-soft)] transition hover:bg-[var(--accent)] hover:text-white"
                      >
                        生成此页
                      </button>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-[var(--border-soft)] bg-white/70 p-6 text-sm text-[var(--ink-soft)]">
                  暂无页面数据，请先在 Step 5 创建 Dummy Pages。
                </div>
              )}

              <div className="mt-6 rounded-2xl border border-dashed border-[var(--border-soft)] bg-white/70 p-4">
                <p className="text-xs font-semibold text-[var(--ink-soft)]">选择报告配色主题</p>
                <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {themes.map((theme, index) => (
                    <div
                      key={theme.name}
                      className={`rounded-2xl border px-4 py-3 text-xs transition ${
                        index === 0
                          ? "border-[var(--accent-strong)] bg-white"
                          : "border-[var(--border-soft)] bg-white/90"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-[var(--ink-strong)]">
                          {theme.name}
                        </p>
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ background: theme.primary }}
                        />
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <span
                          className="h-2 w-6 rounded-full"
                          style={{ background: theme.primary }}
                        />
                        <span
                          className="h-2 w-6 rounded-full"
                          style={{ background: theme.accent }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button" onClick={handleGenerateAllPages}
                    className="rounded-full bg-[var(--accent-strong)] px-4 py-2 text-xs font-semibold text-white"
                  >
                    生成报告内容
                  </button>
                  <button type="button" className="rounded-full border border-[var(--border-soft)] px-4 py-2 text-xs font-semibold text-[var(--ink-soft)]">
                    自定义主题
                  </button>
                </div>
              </div>
            </section>

            <section className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-[var(--border-soft)] bg-[var(--panel-strong)] p-6 shadow-[var(--shadow)]">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--ink-soft)]">
                  Step 6-7 - 逐页生成
                </p>
                <h3 className="mt-2 font-[var(--font-display)] text-2xl text-[var(--ink-strong)]">
                  当前生成进度
                </h3>
                <div className="mt-5 space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-soft)]">
                      <span>
                        已生成 {localPages.filter((p) => p.status === "completed").length}/
                        {localPages.length} 页
                      </span>
                      <span>
                        {localPages.length
                          ? Math.round(
                              (localPages.filter((p) => p.status === "completed").length /
                                localPages.length) *
                                100
                            )
                          : 0}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[var(--accent-strong)]"
                        style={{
                          width: `${localPages.length
                            ? Math.round(
                                (localPages.filter((p) => p.status === "completed").length /
                                  localPages.length) *
                                  100
                              )
                            : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[var(--border-soft)] bg-white/90 p-4 text-sm text-[var(--ink-strong)]">
                    <p className="font-semibold">
                      当前页面: {localPages[0]?.title ?? "-"}
                    </p>
                    <p className="mt-2 text-xs text-[var(--ink-soft)]">
                      搜索进度: 已完成 3/5 次搜索
                    </p>
                    <div className="mt-3 space-y-1 text-xs text-[var(--ink-soft)]">
                      {searchLogs.slice(0, 2).map((log: string) => (
                        <p key={log}>- {log}</p>
                      ))}
                    </div>
                    <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-emerald-700">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      Excel数据已记录
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button" onClick={handleGenerateAllPages}
                      className="rounded-full bg-[var(--accent-strong)] px-4 py-2 text-xs font-semibold text-white"
                    >
                      生成全部页面
                    </button>
                    <button
                      type="button" onClick={refreshPages}
                      className="rounded-full border border-[var(--border-soft)] px-4 py-2 text-xs font-semibold text-[var(--ink-soft)]"
                    >
                      刷新进度
                    </button>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-[var(--border-soft)] bg-[var(--panel-strong)] p-6 shadow-[var(--shadow)]">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--ink-soft)]">
                  Step 8 - 导出分享
                </p>
                <h3 className="mt-2 font-[var(--font-display)] text-2xl text-[var(--ink-strong)]">
                  报告导出中心
                </h3>
                <div className="mt-5 space-y-3">
                  <div className="rounded-2xl border border-[var(--border-soft)] bg-white/90 p-4">
                    <p className="text-sm font-semibold text-[var(--ink-strong)]">
                      HTML报告
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button" onClick={() =>
                          window.open(
                            `/api/projects/${project.id}/report`,
                            "_blank"
                          )
                        }
                        className="rounded-full bg-[var(--accent-strong)] px-4 py-2 text-xs font-semibold text-white"
                      >
                        在线查看
                      </button>
                      <button
                        type="button" onClick={handleShare}
                        className="rounded-full border border-[var(--border-soft)] px-4 py-2 text-xs font-semibold text-[var(--ink-soft)]"
                      >
                        分享链接
                      </button>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[var(--border-soft)] bg-white/90 p-4">
                    <p className="text-sm font-semibold text-[var(--ink-strong)]">
                      Excel数据文件
                    </p>
                    <button
                      type="button" onClick={() =>
                        downloadFile(
                          `/api/projects/${project.id}/export/excel`,
                          `${project.title}.xlsx`
                        )
                      }
                      className="mt-3 rounded-full border border-[var(--border-soft)] px-4 py-2 text-xs font-semibold text-[var(--ink-soft)]"
                    >
                      下载 .xlsx
                    </button>
                  </div>
                  <div className="rounded-2xl border border-[var(--border-soft)] bg-white/90 p-4">
                    <p className="text-sm font-semibold text-[var(--ink-strong)]">
                      PDF版本
                    </p>
                    <button
                      type="button" onClick={() =>
                        downloadFile(
                          `/api/projects/${project.id}/export/pdf`,
                          `${project.title}.pdf`
                        )
                      }
                      className="mt-3 rounded-full border border-[var(--border-soft)] px-4 py-2 text-xs font-semibold text-[var(--ink-soft)]"
                    >
                      导出 PDF
                    </button>
                  </div>
                  <div className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-white/70 p-4 text-xs text-[var(--ink-soft)]">
                    PPTX导出功能将对接AI-PPT工具。
                  </div>
                </div>
              </div>
            </section>
          </main>
        </div>
      </div>
    </div>
  );
}
