"use client";

import { PrivacyBadge } from "./PrivacyBadge";

export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-[#d2d2d7]/80 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-12 max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
        <a href="/" className="flex items-center gap-2 text-[13px] font-semibold tracking-[-0.01em] text-[#1d1d1f]">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#d2d2d7] bg-[#f5f5f7] text-[10px]">
            PFA
          </span>
          Privacy Follower Analyzer
        </a>
        <PrivacyBadge className="hidden sm:inline-flex" />
      </div>
    </header>
  );
}
