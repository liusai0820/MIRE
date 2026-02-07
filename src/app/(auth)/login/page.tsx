"use client";

import { useState } from "react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">(
    "idle"
  );
  const [message, setMessage] = useState("");

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus("loading");
    setMessage("");

    const response = await fetch("/api/auth/sign-in", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setStatus("error");
      setMessage(data.error ?? "发送失败，请稍后再试。");
      return;
    }

    setStatus("sent");
    setMessage("登录链接已发送，请检查邮箱。");
  };

  return (
    <div className="min-h-screen px-6 py-12">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-6 rounded-3xl border border-[var(--border-soft)] bg-[var(--panel-strong)] p-8 shadow-[var(--shadow)]">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-[var(--ink-soft)]">
            MIRE
          </p>
          <h1 className="mt-3 font-[var(--font-display)] text-3xl text-[var(--ink-strong)]">
            登录你的咨询项目
          </h1>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">
            输入邮箱，我们将发送一次性登录链接。
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-2xl border border-[var(--border-soft)] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--accent-strong)]"
            placeholder="you@company.com"
            required
          />
          <button
            type="submit"
            disabled={status === "loading"}
            className="w-full rounded-2xl bg-[var(--accent-strong)] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {status === "loading" ? "发送中..." : "发送登录链接"}
          </button>
        </form>

        {message ? (
          <div
            className={`rounded-2xl px-4 py-3 text-sm ${
              status === "error"
                ? "bg-red-50 text-red-600"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {message}
          </div>
        ) : null}

        <div className="text-xs text-[var(--ink-soft)]">
          使用邮箱登录后将自动创建账户。
        </div>
      </div>
    </div>
  );
}
