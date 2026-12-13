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
            className="rounded-xl border border-zinc-800 bg-zinc-950/70 px-4 py-3"
          >
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              {m.label}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-zinc-100">
              {m.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      <p className="text-center text-xs leading-relaxed text-zinc-500">
        These counts come from the export file, not the live profile. Instagram’s
        profile number updates immediately and is often a bit higher.
      </p>

      {result.meta.warning && (
        <div
          role="alert"
          className="rounded-xl border border-amber-900/70 bg-amber-950/40 px-4 py-3 text-sm leading-relaxed text-amber-100"
        >
          {result.meta.warning}
        </div>
      )}

      {result.meta.filesRead && result.meta.filesRead.length > 0 && (
        <p className="text-xs leading-relaxed text-zinc-500">
          Read from your upload: {result.meta.filesRead.join(" · ")}
        </p>
      )}

      <div className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-950/50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-300">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => handleRememberToggle(e.target.checked)}
            className="h-4 w-4 rounded border-zinc-600 bg-zinc-900 text-zinc-100 focus:ring-zinc-500"
          />
          Remember results on this device for future comparisons
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              clearSnapshot();
              onClearSaved();
            }}
            className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:border-zinc-500 hover:text-zinc-200"
          >
            Clear saved data
          </button>
          <button
            type="button"
            onClick={onReset}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-500"
          >
            Analyze another export
          </button>
        </div>
      </div>

      <div className="border-b border-zinc-800">
        <nav className="-mb-px flex gap-1 overflow-x-auto" aria-label="Result categories">
          {visibleTabs.map((t) => {
            const count = t.get(result).length;
            const isActive = current.id === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActive(t.id)}
                className={cn(
                  "whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition",
                  isActive
                    ? "border-zinc-100 text-zinc-100"
                    : "border-transparent text-zinc-500 hover:border-zinc-600 hover:text-zinc-300"
                )}
              >
                {t.label}
                <span
                  className={cn(
                    "ml-1.5 rounded-full px-1.5 py-0.5 text-xs tabular-nums",
                    isActive ? "bg-zinc-800 text-zinc-200" : "bg-zinc-900 text-zinc-500"
                  )}
                >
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

      <p className="text-center text-xs text-zinc-600">
        Analyzed at {new Date(result.meta.analyzedAt).toLocaleString()} · Source:{" "}
        {result.meta.source === "sample" ? "Sample data" : "Local upload"}
        {result.meta.hasPreviousSnapshot ? " · Compared with saved snapshot" : ""}
      </p>
    </div>
  );
}
