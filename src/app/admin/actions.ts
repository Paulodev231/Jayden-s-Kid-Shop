"use server";

import { redirect } from "next/navigation";
import { safeAdminPath } from "@/lib/auth";
import { getServerSupabase } from "@/lib/supabase/server";

export type SignInResult = { ok: true; redirectTo: string } | { ok: false; error: string };

/**
 * Email + password sign-in. Inputs are untrusted (a Server Action can be
 * called directly), so they are checked here even though the form checks too.
 */
export async function signIn(input: {
  email: unknown;
  password: unknown;
  next?: unknown;
}): Promise<SignInResult> {
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (!email || email.length > 254 || !email.includes("@")) {
    return { ok: false, error: "Enter the email address of your admin account." };
  }
  if (!password || password.length > 200) {
    return { ok: false, error: "Enter your password." };
  }

  const supabase = await getServerSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.user) {
    return { ok: false, error: "That email and password don't match. Check them and try again." };
  }

  const { data: admin } = await supabase
    .from("admins")
    .select("user_id")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (!admin) {
    await supabase.auth.signOut();
    return {
      ok: false,
      error: "This account is not an admin. Ask whoever set up the shop to add it (README, step 7).",
    };
  }

  return { ok: true, redirectTo: safeAdminPath(input.next) };
}

export async function signOut() {
  const supabase = await getServerSupabase();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
