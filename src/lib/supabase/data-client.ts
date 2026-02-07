import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";

export const createSupabaseDataClient = async (userId?: string | null) => {
  if (env.devUserId && userId === env.devUserId && process.env.NODE_ENV !== "production") {
    return createSupabaseAdminClient();
  }

  return await createSupabaseServerClient();
};
