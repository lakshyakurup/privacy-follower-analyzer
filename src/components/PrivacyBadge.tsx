"use client";

import { cn } from "@/lib/utils";

interface PrivacyBadgeProps {
  className?: string;
}

export function PrivacyBadge({ className }: PrivacyBadgeProps) {
  return (
    <p className={cn("text-[12px] text-[#6E6E73]", className)} role="status">
      On-device · Zero upload
    </p>
  );
}
