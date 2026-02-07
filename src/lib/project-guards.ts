import { createSupabaseDataClient } from "@/lib/supabase/data-client";

export const ensureProjectOwned = async (
  projectId: string,
  userId: string
) => {
  const supabase = await createSupabaseDataClient(userId);
  const { data, error } = await supabase
    .from("projects")
    .select("id")
    .eq("id", projectId)
    .eq("user_id", userId)
    .single();

  if (error || !data) {
    return false;
  }

  return true;
};
