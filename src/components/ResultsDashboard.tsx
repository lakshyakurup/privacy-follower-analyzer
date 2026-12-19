"use client";

import { useState } from "react";
import type { AnalysisResult, TabId } from "@/lib/types";
import { ResultsTable } from "./ResultsTable";
import { cn } from "@/lib/utils";
import { clearSnapshot, saveSnapshot } from "@/lib/storage";
import { createSnapshot } from "@/lib/diff";

const TABS: {
  id: TabId;
  label: string;
  description: string;
  empty: string;
  get: (r: AnalysisResult) => AnalysisResult["notFollowingBack"];
}[] = [
  {
    id: "notFollowingBack",
    label: "Don't follow you back",
    description: "Accounts you follow that are not following you.",
    empty: "Everyone you follow follows you back.",
    get: (r) => r.notFollowingBack,
  },
  {
    id: "youDontFollowBack",
    label: "You don't follow back",
    description: "Accounts that follow you which you don't follow.",
    empty: "You follow everyone who follows you.",
    get: (r) => r.youDontFollowBack,
  },
  {
    id: "mutuals",
    label: "Mutuals",
    description: "Accounts with a two-way follow relationship.",
    empty: "No mutual follows found.",
    get: (r) => r.mutuals,
  },
  {
    id: "pending",
    label: "Pending requests",
    description: "Outgoing follow requests still pending.",
    empty: "No pending outgoing requests.",
    get: (r) => r.pending,
  },
  {
    id: "unfollowedYou",
    label: "Unfollowed you",
    description: "Were in your previous snapshot, missing now.",
    empty: "No one unfollowed you since the last snapshot.",
    get: (r) => r.unfollowedYou ?? [],
  },
  {
    id: "newFollowers",
    label: "New followers",
    description: "Appeared in followers since the last snapshot.",
    empty: "No new followers since the last snapshot.",
    get: (r) => r.newFollowers ?? [],
  },
];

interface ResultsDashboardProps {
  result: AnalysisResult;
  remember: boolean;
  onRememberChange: (v: boolean) => void;
  onClearSaved: () => void;
  onReset: () => void;
}

export function ResultsDashboard({
  result,
  remember,
  onRememberChange,
  onClearSaved,
  onReset,
}: ResultsDashboardProps) {
  const [active, setActive] = useState<TabId>("notFollowingBack");

  const visibleTabs = TABS.filter((t) => {
    if (t.id === "unfollowedYou" || t.id === "newFollowers") {
      return result.meta.hasPreviousSnapshot;
    }
    return true;
  });

  const current = visibleTabs.find((t) => t.id === active) ?? visibleTabs[0];
  const blocked =
    Boolean(result.meta.warning) &&
    (current.id === "notFollowingBack" ||
      current.id === "youDontFollowBack" ||
      current.id === "mutuals");

  const handleRememberToggle = (checked: boolean) => {
    onRememberChange(checked);
    if (checked) {
      saveSnapshot(createSnapshot(result));
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Followers", value: result.meta.followersCount },
          { label: "Following", value: result.meta.followingCount },
          { label: "Mutuals", value: result.mutuals.length },
          { label: "Not back", value: result.notFollowingBack.length },
        ].map((m) => (
          <div
            key={m.label}
            className="rounded-2xl border border-[#d2d2d7] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
          >
            <p className="text-[12px] font-semibold tracking-[0.02em] text-[#6e6e73]">
              {m.label}
            </p>
            <p className="mt-2 text-[36px] font-semibold leading-none tracking-[-0.03em] text-[#1d1d1f] tabular-nums sm:text-[44px]">
              {m.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      <p className="text-[13px] leading-[1.43] tracking-[-0.016em] text-[#6e6e73]">
        These counts are whoever is inside the export, not the number on your Instagram profile.
      </p>

      {result.meta.warning && (
        <div
          role="alert"
          className="rounded-2xl border border-[#d2d2d7] bg-[#f5f5f7] px-5 py-4 text-[14px] leading-[1.47] tracking-[-0.016em] text-[#1d1d1f]"
        >
          {result.meta.warning}
        </div>
      )}

      {result.meta.filesRead && result.meta.filesRead.length > 0 && (
        <p className="text-[12px] leading-[1.4] tracking-[-0.01em] text-[#6e6e73]">
          Read from your upload: {result.meta.filesRead.join(" · ")}
        </p>
      )}

      <div className="flex flex-col gap-4 rounded-2xl border border-[#d2d2d7] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:flex-row sm:items-center sm:justify-between">
        <label className="flex cursor-pointer items-center gap-3 text-[14px] tracking-[-0.016em] text-[#1d1d1f]">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => handleRememberToggle(e.target.checked)}
            className="h-4 w-4 rounded border-[#d2d2d7] accent-[#0071e3]"
          />
          Remember results on this device
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              clearSnapshot();
              onClearSaved();
            }}
            className="rounded-full border border-[#d2d2d7] bg-white px-4 py-2 text-[14px] text-[#1d1d1f] hover:bg-[#f5f5f7]"
          >
            Clear saved data
          </button>
          <button
            type="button"
            onClick={onReset}
            className="rounded-full bg-[#0071e3] px-4 py-2 text-[14px] text-white hover:bg-[#0077ed]"
          >
            Analyze another export
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-[#f5f5f7] p-1">
        <nav className="flex min-w-max gap-1" aria-label="Result categories">
          {visibleTabs.map((t) => {
            const count = t.get(result).length;
            const isActive = current.id === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActive(t.id)}
                className={cn(
                  "whitespace-nowrap rounded-xl px-3 py-2 text-[13px] tracking-[-0.016em] transition",
                  isActive
                    ? "bg-white font-semibold text-[#1d1d1f] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                    : "text-[#6e6e73] hover:text-[#1d1d1f]"
                )}
              >
                {t.label}
                <span className="ml-1.5 tabular-nums text-[#6e6e73]">{count}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <ResultsTable
        title={current.label}
        description={current.description}
        emptyMessage={
          blocked
            ? "Not calculated. This upload did not include the list of accounts you follow."
            : current.empty
        }
        accounts={current.get(result)}
        showTimestamps={current.id !== "unfollowedYou"}
      />

      <p className="text-[12px] tracking-[-0.01em] text-[#6e6e73]">
        Analyzed {new Date(result.meta.analyzedAt).toLocaleString()} ·{" "}
        {result.meta.source === "sample" ? "Sample data" : "Local upload"}
        {result.meta.hasPreviousSnapshot ? " · Compared with saved snapshot" : ""}
      </p>
    </div>
  );
}
