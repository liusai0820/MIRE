import { createSupabaseServerClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";

export const requireUser = async (request?: Request) => {
  const supabase = await createSupabaseServerClient();
  if (request) {
    const authHeader = request.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.slice("Bearer ".length);
      const { data, error } = await supabase.auth.getUser(token);
      if (!error && data?.user) {
        return { user: data.user, error: null };
      }
    }
  }

  const { data, error } = await supabase.auth.getUser();
  if (!data?.user) {
    if (env.devUserId && process.env.NODE_ENV !== "production") {
      return { user: { id: env.devUserId }, error: null };
    }
    return { user: null, error: error?.message ?? "Unauthorized" };
  }

  return { user: data.user, error: null };
};
