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
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-zinc-100">{title}</h3>
          <p className="text-sm text-zinc-500">{description}</p>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 sm:mt-0">
          <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-300">
            {filtered.length} / {accounts.length}
          </span>
          <button
            type="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-500 disabled:opacity-40"
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          type="search"
          placeholder="Filter by username…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-600 sm:max-w-xs"
        />
        <select
          value={sort}
          onChange={(e) =>
            setSort(e.target.value as "az" | "za" | "newest" | "oldest")
          }
          className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-200 focus:border-zinc-600 focus:outline-none"
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-zinc-800 bg-zinc-950/50 px-4 py-10 text-center text-sm text-zinc-500">
          {accounts.length === 0
            ? emptyMessage
            : "No usernames match your filter."}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-zinc-800">
          <div className="max-h-[28rem] overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-zinc-800 bg-zinc-900/95 backdrop-blur">
                <tr>
                  <th className="px-4 py-3 font-medium text-zinc-400">
                    Username
                  </th>
                  {showTimestamps && (
                    <th className="hidden px-4 py-3 font-medium text-zinc-400 sm:table-cell">
                      Date
                    </th>
                  )}
                  <th className="px-4 py-3 text-right font-medium text-zinc-400">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {filtered.map((a) => (
                  <tr
                    key={a.username}
                    className="bg-zinc-950/40 transition hover:bg-zinc-900/60"
                  >
                    <td className="px-4 py-2.5 font-medium text-zinc-100">
                      @{a.username}
                    </td>
                    {showTimestamps && (
                      <td className="hidden px-4 py-2.5 text-zinc-500 sm:table-cell">
                        {formatDate(a.timestamp ?? a.date)}
                      </td>
                    )}
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => copyUsername(a.username)}
                          className="rounded border border-zinc-800 px-2 py-1 text-xs text-zinc-400 transition hover:border-zinc-600 hover:text-zinc-200"
                          title="Copy username"
                        >
                          Copy
                        </button>
                        <a
                          href={profileUrl(a.username)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-zinc-200 transition hover:border-zinc-500"
                        >
                          Profile ↗
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
