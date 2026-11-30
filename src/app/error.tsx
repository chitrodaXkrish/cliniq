"use client";

import { useEffect } from "react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-canvas px-4 py-16">
      <div className="card w-full max-w-lg p-8 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
          CLINIQ · Something went wrong
        </p>
        <h1 className="mt-3 text-2xl font-semibold text-ink">This page could not load</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
          The clinic service did not answer. Your data is safe — nothing was saved or changed.
        </p>
        {error.digest ? (
          <p className="mt-3 text-xs text-muted">Reference: {error.digest}</p>
        ) : null}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={reset} className="btn btn-primary">
            Try again
          </button>
          <a href="/login" className="btn border border-ink/10 bg-white text-ink hover:bg-canvas">
            Back to sign in
          </a>
        </div>
      </div>
    </div>
  );
}
