import { createSupabaseServerClient } from "@/lib/supabase/server";
import { errorJson, json } from "@/lib/api";
import { requireEnv } from "@/lib/env";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const payload = await request.json().catch(() => ({}));
  const email = payload.email;
  if (!email) {
    return errorJson("Email required", 400);
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${requireEnv("APP_BASE_URL")}/auth/callback`,
    },
  });

  if (error) {
    return errorJson(error.message, 500);
  }

  return json({ ok: true });
}
