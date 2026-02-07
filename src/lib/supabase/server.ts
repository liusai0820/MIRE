import { cookies, headers } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { requireSupabaseAnonKey, requireSupabaseUrl } from "@/lib/env";

const parseCookieHeader = (cookieHeader: string) => {
  if (!cookieHeader) {
    return [];
  }
  return cookieHeader.split(";").map((pair) => {
    const [name, ...rest] = pair.trim().split("=");
    return {
      name,
      value: rest.join("="),
    };
  });
};

export const createSupabaseServerClient = async () => {
  const cookieStore = await cookies();
  const headerStore = await headers();
  const headerCookies = parseCookieHeader(headerStore.get("cookie") ?? "");
  const cookieStoreHasGetAll = typeof cookieStore.getAll === "function";

  return createServerClient(
    requireSupabaseUrl(),
    requireSupabaseAnonKey(),
    {
      cookies: {
        getAll() {
          return cookieStoreHasGetAll ? cookieStore.getAll() : headerCookies;
        },
        setAll(cookiesToSet) {
          if (typeof cookieStore.set !== "function") {
            return;
          }
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        },
      },
    }
  );
};
