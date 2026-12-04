import type { AccountEntry } from "./types";

export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(" ");
}

export function formatDate(isoOrTs?: string | number): string {
  if (isoOrTs === undefined || isoOrTs === null) return "—";

  const d =
    typeof isoOrTs === "number"
      ? new Date(isoOrTs * 1000)
      : new Date(isoOrTs);

  if (Number.isNaN(d.getTime())) return "—";

  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function sortAccounts(
  list: AccountEntry[],
  sort: "az" | "za" | "newest" | "oldest"
): AccountEntry[] {
  const copy = [...list];

  switch (sort) {
    case "az":
      return copy.sort((a, b) => a.username.localeCompare(b.username));
    case "za":
      return copy.sort((a, b) => b.username.localeCompare(a.username));
    case "newest":
      return copy.sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0));
    case "oldest":
      return copy.sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0));
    default:
      return copy;
  }
}

export function filterByQuery(
  list: AccountEntry[],
  query: string
): AccountEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter((a) => a.username.includes(q));
}

export function toCsv(list: AccountEntry[], tabLabel: string): string {
  const header = "username,profile_url,timestamp,date";
  const rows = list.map((a) => {
    const url = `https://www.instagram.com/${a.username}/`;
    const ts = a.timestamp ?? "";
    const date =
      a.date ??
      (a.timestamp ? new Date(a.timestamp * 1000).toISOString() : "");
    return `${escapeCsv(a.username)},${escapeCsv(url)},${ts},${escapeCsv(date)}`;
  });
  return [`# ${tabLabel}`, header, ...rows].join("\n");
}

function escapeCsv(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function downloadText(
  filename: string,
  content: string,
  mime = "text/csv"
): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function profileUrl(username: string): string {
  return `https://www.instagram.com/${username}/`;
}
