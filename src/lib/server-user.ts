import { env } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const getServerUser = async () => {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();

  if (data?.user) {
    return { id: data.user.id, email: data.user.email ?? null };
  }

  if (env.devUserId && process.env.NODE_ENV !== "production") {
    return { id: env.devUserId, email: "dev@local" };
  }

  return null;
};
