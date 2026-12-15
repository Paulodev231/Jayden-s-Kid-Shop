"use client";

import { useState, useTransition } from "react";

/**
 * Calls a Server Action from a form without ever losing what was typed.
 *
 * Plain `<form action={...}>` resets the form after submitting, and a dropped
 * connection (common on mobile data) throws to an error page. Admin forms
 * use controlled inputs plus this hook instead: on a network failure the
 * inputs keep their values, `networkError` turns on, and she taps Save again.
 */
export function useSafeAction<Args extends unknown[], Result>(
  action: (...args: Args) => Promise<Result>,
) {
  const [pending, startTransition] = useTransition();
  const [networkError, setNetworkError] = useState(false);

  function run(...args: Args): Promise<Result | undefined> {
    return new Promise((resolve) => {
      startTransition(async () => {
        setNetworkError(false);
        try {
          resolve(await action(...args));
        } catch {
          setNetworkError(true);
          resolve(undefined);
        }
      });
    });
  }

  return { run, pending, networkError };
}
