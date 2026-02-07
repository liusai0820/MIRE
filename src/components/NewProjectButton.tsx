"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function NewProjectButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");

  const handleCreate = async () => {
    if (!title.trim()) {
      setError("请输入项目名称");
      return;
    }

    setLoading(true);
    setError("");
    const response = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: title.trim() }),
    });

    setLoading(false);

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data?.error ?? "创建失败，请稍后重试");
      return;
    }

    const data = await response.json();
    if (data?.project?.id) {
      setOpen(false);
      setTitle("");
      router.push(`/projects/${data.project.id}`);
      router.refresh();
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-full bg-[var(--accent-strong)] px-5 py-2 text-xs font-semibold text-white transition hover:opacity-90"
      >
        新建项目
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
          <div className="w-full max-w-md rounded-3xl border border-[var(--border-soft)] bg-white p-6 shadow-[var(--shadow)]">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--ink-soft)]">
              New Project
            </p>
            <h3 className="mt-2 text-xl font-semibold text-[var(--ink-strong)]">
              创建新项目
            </h3>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="mt-4 w-full rounded-2xl border border-[var(--border-soft)] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--accent-strong)]"
              placeholder="新能源乘用车市场研究"
            />
            {error ? (
              <p className="mt-2 text-xs text-red-600">{error}</p>
            ) : null}
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                onClick={() => setOpen(false)}
                className="rounded-full border border-[var(--border-soft)] px-4 py-2 text-xs font-semibold text-[var(--ink-soft)]"
              >
                取消
              </button>
              <button
                onClick={handleCreate}
                disabled={loading}
                className="rounded-full bg-[var(--accent-strong)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-70"
              >
                {loading ? "创建中..." : "创建"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
