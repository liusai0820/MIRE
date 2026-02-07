import { createClient } from "@supabase/supabase-js";
import { requireEnv, requireSupabaseUrl } from "@/lib/env";

export const createSupabaseAdminClient = () => {
  return createClient(
    requireSupabaseUrl(),
    requireEnv("SUPABASE_SERVICE_ROLE_KEY")
  );
};
