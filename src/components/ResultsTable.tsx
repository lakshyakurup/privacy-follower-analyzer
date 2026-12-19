"use client";

import { useMemo, useState } from "react";
import type { AccountEntry } from "@/lib/types";
import {
  downloadText,
  filterByQuery,
  formatDate,
  profileUrl,
  sortAccounts,
  toCsv,
} from "@/lib/utils";
import { SORT_OPTIONS } from "@/lib/types";

interface ResultsTableProps {
  title: string;
  description: string;
  emptyMessage: string;
  accounts: AccountEntry[];
  showTimestamps?: boolean;
}

export function ResultsTable({
  title,
  description,
  emptyMessage,
  accounts,
  showTimestamps = true,
}: ResultsTableProps) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"az" | "za" | "newest" | "oldest">("az");

  const filtered = useMemo(() => {
    const f = filterByQuery(accounts, query);
    return sortAccounts(f, sort);
  }, [accounts, query, sort]);

  const handleExport = () => {
    const csv = toCsv(filtered, title);
    const safeName = title.toLowerCase().replace(/\s+/g, "-");
    downloadText(`pfa-${safeName}.csv`, csv);
  };

  const copyUsername = async (username: string) => {
    try {
      await navigator.clipboard.writeText(username);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-4 border-b border-[#E5E5EA] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="text-[22px] font-semibold tracking-[-0.03em] text-[#111111]">
            {title}
          </h3>
          <p className="mt-1 text-[13px] text-[#6E6E73]">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <span className="text-[12px] tabular-nums text-[#8E8E93]" aria-live="polite">
            {filtered.length} of {accounts.length}
          </span>
          <input
            type="search"
            placeholder="Filter username..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-9 w-full rounded-lg border border-[#E5E5EA] bg-white px-3 text-[13px] text-[#111111] placeholder:text-[#8E8E93] sm:w-[220px] sm:max-w-[320px]"
          />
          <select
            value={sort}
            aria-label="Sort"
            onChange={(e) =>
              setSort(e.target.value as "az" | "za" | "newest" | "oldest")
            }
            className="h-9 rounded-lg border border-[#E5E5EA] bg-white px-2 text-[13px] text-[#111111]"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="h-9 rounded-full border border-[#E5E5EA] px-3.5 text-[13px] text-[#111111] hover:bg-[#F5F5F7] disabled:opacity-40"
          >
            Export CSV
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-[15px] text-[#6E6E73]">
            {accounts.length === 0 ? emptyMessage : "No usernames match your filter."}
          </p>
          {accounts.length > 0 && query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-4 rounded-full bg-[#111111] px-4 py-2 text-[13px] text-white"
            >
              Reset filter
            </button>
          )}
        </div>
      ) : (
        <div className="max-h-[32rem] overflow-auto">
          <table className="w-full text-left text-[14px]">
            <thead className="sticky top-0 z-10 bg-white">
              <tr className="border-b border-[#E5E5EA] text-[12px] font-medium text-[#8E8E93]">
                <th className="py-3 pr-4 font-medium">Account</th>
                {showTimestamps && (
                  <th className="hidden py-3 pr-4 font-medium sm:table-cell">Date</th>
                )}
                <th className="py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr key={a.username} className="border-b border-[#E5E5EA] hover:bg-[#F5F5F7]">
                  <td className="h-14 pr-4">
                    <span className="font-medium tracking-[-0.01em] text-[#111111]">@{a.username}</span>
                    {showTimestamps && (
                      <span className="mt-0.5 block text-[12px] tabular-nums text-[#8E8E93] sm:hidden">
                        {formatDate(a.timestamp ?? a.date)}
                      </span>
                    )}
                  </td>
                  {showTimestamps && (
                    <td className="hidden h-14 pr-4 tabular-nums text-[#6E6E73] sm:table-cell">
                      {formatDate(a.timestamp ?? a.date)}
                    </td>
                  )}
                  <td className="h-14">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => copyUsername(a.username)}
                        className="rounded-full px-3 py-1.5 text-[13px] text-[#111111] hover:bg-white"
                        title="Copy username"
                      >
                        Copy
                      </button>
                      <a
                        href={profileUrl(a.username)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] text-[#111111] hover:bg-white"
                      >
                        Profile
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
                          <path d="M3 9L9 3M9 3H4.5M9 3V7.5" stroke="currentColor" strokeWidth="1.2" />
                        </svg>
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
