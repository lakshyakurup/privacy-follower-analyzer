"use client";

import { useState } from "react";
import type { AnalysisResult, TabId } from "@/lib/types";
import { ResultsTable } from "./ResultsTable";
import { cn } from "@/lib/utils";
import { saveSnapshot } from "@/lib/storage";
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
}

export function ResultsDashboard({
  result,
  remember,
  onRememberChange,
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

  const analyzed = new Date(result.meta.analyzedAt).toLocaleString();
  const source =
    result.meta.source === "sample" ? "Sample data" : "Uploaded export";

  return (
    <div className="space-y-8">
      <section aria-label="Export totals">
        <div className="grid grid-cols-2 divide-x divide-y divide-[#E5E5EA] border-y border-[#E5E5EA] sm:grid-cols-4 sm:divide-y-0">
          {[
            { label: "Followers", value: result.meta.followersCount },
            { label: "Following", value: result.meta.followingCount },
            { label: "Mutuals", value: result.mutuals.length },
            { label: "Not back", value: result.notFollowingBack.length },
          ].map((m) => (
            <div key={m.label} className="px-4 py-5 sm:px-6">
              <p className="text-[12px] text-[#6E6E73]">{m.label}</p>
              <p className="mt-2 text-[clamp(2.25rem,4vw,3.5rem)] font-semibold leading-none tracking-[-0.03em] text-[#111111] tabular-nums">
                {m.value.toLocaleString()}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-[#6E6E73]">
            Scoped to uploaded export · Analyzed{" "}
            <span className="tabular-nums">{analyzed}</span> · {source}
            {result.meta.hasPreviousSnapshot ? " · Compared with saved snapshot" : ""}
          </p>
          <button
            type="button"
            role="switch"
            aria-checked={remember}
            onClick={() => handleRememberToggle(!remember)}
            className="inline-flex items-center gap-3 self-start text-[13px] text-[#111111]"
          >
            <span
              className={cn(
                "relative h-6 w-10 shrink-0 rounded-full transition-colors",
                remember ? "bg-[#111111]" : "bg-[#E5E5EA]"
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform",
                  remember ? "translate-x-[18px]" : "translate-x-0.5"
                )}
              />
            </span>
            Remember results on this device
          </button>
        </div>
      </section>

      {result.meta.warning && (
        <p role="alert" className="border-l-2 border-[#111111] pl-3 text-[13px] leading-relaxed text-[#111111]">
          {result.meta.warning}
        </p>
      )}

      {result.meta.filesRead && result.meta.filesRead.length > 0 && (
        <p className="text-[12px] leading-relaxed text-[#8E8E93]">
          {result.meta.filesRead.join(" · ")}
        </p>
      )}

      <div className="-mx-5 overflow-x-auto px-5 snap-x sm:mx-0 sm:px-0">
        <nav className="flex w-max gap-2" role="tablist" aria-label="Result categories">
          {visibleTabs.map((t, index) => {
            const count = t.get(result).length;
            const isActive = current.id === t.id;
            return (
              <button
                key={t.id}
                id={`tab-${t.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                onClick={() => setActive(t.id)}
                onKeyDown={(e) => {
                  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                  e.preventDefault();
                  const next =
                    e.key === "ArrowRight"
                      ? (index + 1) % visibleTabs.length
                      : (index - 1 + visibleTabs.length) % visibleTabs.length;
                  const id = visibleTabs[next].id;
                  setActive(id);
                  document.getElementById(`tab-${id}`)?.focus();
                }}
                className={cn(
                  "snap-start whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] transition-colors",
                  isActive
                    ? "bg-[#111111] font-medium text-white"
                    : "text-[#6E6E73] hover:text-[#111111]"
                )}
              >
                {t.label}
                <span className={cn("ml-1.5 tabular-nums", isActive ? "text-white/70" : "text-[#8E8E93]")}>
                  {count}
                </span>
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
    </div>
  );
}
