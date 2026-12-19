"use client";

import { PrivacyBadge } from "./PrivacyBadge";

export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-[#d2d2d7]/80 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-12 max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
        <a href="/" className="text-[12px] font-semibold tracking-[-0.01em] text-[#1d1d1f]">
          Privacy Follower Analyzer
        </a>
        <PrivacyBadge className="hidden sm:inline-flex" />
      </div>
    </header>
  );
}
