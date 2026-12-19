"use client";

import { cn } from "@/lib/utils";

interface PrivacyBadgeProps {
  className?: string;
}

export function PrivacyBadge({ className }: PrivacyBadgeProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 text-[12px] font-normal tracking-[-0.01em] text-[#6e6e73]",
        className
      )}
      role="status"
      aria-label="Privacy status: all processing happens locally in your browser"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[#1d1d1f]" />
      <span>On this device. Nothing uploaded.</span>
    </div>
  );
}
