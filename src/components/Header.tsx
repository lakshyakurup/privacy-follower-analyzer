"use client";

import { PrivacyBadge } from "./PrivacyBadge";

export function Header() {
  return (
    <header className="border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-sm font-bold text-zinc-100">
            PFA
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-zinc-100">
              Privacy Follower Analyzer
            </h1>
            <p className="text-xs text-zinc-500">
              Instagram relationship insights · browser only
            </p>
          </div>
        </div>
        <PrivacyBadge className="hidden sm:inline-flex" />
      </div>
    </header>
  );
}
