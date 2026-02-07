export const getEnv = (name: string) => process.env[name];

export const requireEnv = (name: string) => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env: ${name}`);
  }
  return value;
};

const supabaseAnonFallback =
  getEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY") ??
  getEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY");

export const requireSupabaseAnonKey = () => {
  if (!supabaseAnonFallback) {
    throw new Error(
      "Missing Supabase anon key. Set NEXT_PUBLIC_SUPABASE_ANON_KEY or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY."
    );
  }
  return supabaseAnonFallback;
};

export const requireSupabaseUrl = () => {
  const url = getEnv("NEXT_PUBLIC_SUPABASE_URL");
  if (!url) {
    throw new Error("Missing Supabase URL. Set NEXT_PUBLIC_SUPABASE_URL.");
  }
  return url;
};

export const env = {
  supabaseUrl: getEnv("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseAnonKey: supabaseAnonFallback,
  supabaseServiceRoleKey: getEnv("SUPABASE_SERVICE_ROLE_KEY"),
  anthropicApiKey: getEnv("ANTHROPIC_API_KEY"),
  appBaseUrl: getEnv("APP_BASE_URL"),
  devUserId: getEnv("DEV_USER_ID"),
};
