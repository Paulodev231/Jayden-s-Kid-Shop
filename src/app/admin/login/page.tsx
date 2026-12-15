import type { Metadata } from "next";
import { Suspense } from "react";
import { BrandLockup } from "@/components/BrandLockup";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default function AdminLoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <BrandLockup size="lg" preload />
        <p className="text-sm font-bold tracking-wide text-ink-muted uppercase">Shop admin</p>
      </div>
      <div className="rounded-[28px] bg-white p-6 shadow-soft ring-1 ring-line">
        <h1 className="text-2xl font-extrabold tracking-tight">Sign in</h1>
        {/* The form reads ?next= and ?error= from the URL, so it renders
            per request; the card around it is part of the static shell. */}
        <Suspense fallback={<div className="h-[264px]" />}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
