"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Field } from "@/components/admin/Field";
import { useSafeAction } from "@/lib/use-safe-action";
import { signIn } from "../actions";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    params.get("error") === "not_admin"
      ? "That account is signed in but is not an admin. Sign in with the admin account."
      : null,
  );
  const { run, pending, networkError } = useSafeAction(signIn);

  return (
    <form
      className="mt-5 flex flex-col gap-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setError(null);
        const result = await run({ email, password, next: params.get("next") });
        if (!result) return; // network error: inputs untouched, message shown
        if (!result.ok) {
          setError(result.error);
          return;
        }
        router.replace(result.redirectTo);
        router.refresh();
      }}
    >
      <Field
        id="email"
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="username"
        autoCapitalize="none"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Field
        id="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      {error || networkError ? (
        <p role="alert" className="rounded-2xl bg-pink-50 px-4 py-3 text-sm font-semibold text-pink-700">
          {networkError
            ? "No connection to the server. Check your data or Wi-Fi and tap Sign in again."
            : error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="mt-1 h-13 rounded-full bg-pink-500 text-base font-extrabold text-white shadow-pink transition-transform active:scale-[0.98] disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
