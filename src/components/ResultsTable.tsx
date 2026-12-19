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
    <div className="flex flex-col gap-4 rounded-2xl border border-[#d2d2d7] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="text-[28px] font-semibold leading-[1.14] tracking-[0.007em] text-[#1d1d1f]">
            {title}
          </h3>
          <p className="mt-1 text-[14px] leading-[1.43] tracking-[-0.016em] text-[#6e6e73]">
            {description}
          </p>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-4 sm:mt-0">
          <span className="text-[12px] tabular-nums tracking-[-0.01em] text-[#6e6e73]">
            {filtered.length} of {accounts.length}
          </span>
          <button
            type="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="text-[14px] text-[#0066cc] hover:underline disabled:opacity-40"
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          type="search"
          placeholder="Filter by username"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-xl bg-[#f5f5f7] px-4 py-2.5 text-[14px] tracking-[-0.016em] text-[#1d1d1f] placeholder:text-[#6e6e73] focus:outline-none focus:ring-2 focus:ring-[#0071e3] sm:max-w-xs"
        />
        <select
          value={sort}
          onChange={(e) =>
            setSort(e.target.value as "az" | "za" | "newest" | "oldest")
          }
          className="rounded-xl bg-[#f5f5f7] px-4 py-2.5 text-[14px] tracking-[-0.016em] text-[#1d1d1f] focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#f5f5f7] px-4 py-12 text-center text-[17px] tracking-[-0.022em] text-[#6e6e73]">
          {accounts.length === 0
            ? emptyMessage
            : "No usernames match your filter."}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#d2d2d7]">
          <div className="max-h-[28rem] overflow-auto">
            <table className="w-full text-left text-[14px] tracking-[-0.016em]">
              <thead className="sticky top-0 z-10 border-b border-[#d2d2d7] bg-white/95 backdrop-blur">
                <tr>
                  <th className="py-3 pr-4 font-normal text-[#6e6e73]">
                    Username
                  </th>
                  {showTimestamps && (
                    <th className="hidden py-3 pr-4 font-normal text-[#6e6e73] sm:table-cell">
                      Date
                    </th>
                  )}
                  <th className="py-3 text-right font-normal text-[#6e6e73]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.username} className="border-b border-[#d2d2d7]">
                    <td className="py-3.5 pr-4 font-semibold text-[#1d1d1f]">
                      @{a.username}
                    </td>
                    {showTimestamps && (
                      <td className="hidden py-3.5 pr-4 text-[#6e6e73] sm:table-cell">
                        {formatDate(a.timestamp ?? a.date)}
                      </td>
                    )}
                    <td className="py-3.5">
                      <div className="flex items-center justify-end gap-4">
                        <button
                          type="button"
                          onClick={() => copyUsername(a.username)}
                          className="text-[14px] text-[#0066cc] hover:underline"
                          title="Copy username"
                        >
                          Copy
                        </button>
                        <a
                          href={profileUrl(a.username)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[14px] text-[#0066cc] hover:underline"
                        >
                          Profile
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
