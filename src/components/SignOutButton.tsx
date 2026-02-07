"use client";

import { useRouter } from "next/navigation";

export default function SignOutButton() {
  const router = useRouter();

  const handleSignOut = async () => {
    await fetch("/api/auth/sign-out", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <button
      onClick={handleSignOut}
      className="rounded-full border border-[var(--border-soft)] px-4 py-2 text-xs font-semibold text-[var(--ink-soft)] transition hover:border-transparent hover:bg-[var(--accent-strong)] hover:text-white"
    >
      登出
    </button>
  );
}
