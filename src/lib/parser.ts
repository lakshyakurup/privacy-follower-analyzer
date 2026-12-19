/**
 * Client-side Instagram data export parser.
 * ZIP, JSON, and HTML stay in the browser. Nothing is uploaded.
 */

import JSZip from "jszip";
import type { AccountEntry, ParseError, ParseOutcome } from "./types";
import { computeRelationships } from "./diff";

type Bucket = "followers" | "following" | "pending";

const RESERVED = new Set([
  "_u",
  "p",
  "reel",
  "reels",
  "stories",
  "explore",
  "accounts",
  "direct",
  "about",
  "legal",
  "privacy",
  "tv",
  "share",
]);

export interface ExtractedLists {
  followers: AccountEntry[];
  following: AccountEntry[];
  pending: AccountEntry[];
  filesRead: string[];
  coverage?: { start: string; end: string } | null;
  error?: ParseError;
}

function normalizeHandle(raw: string): string | null {
  let handle = raw.trim().toLowerCase().replace(/^@/, "").replace(/\/+$/, "");
  try {
    handle = decodeURIComponent(handle);
  } catch {
    /* keep the raw handle */
  }
  if (!/^[a-z0-9._]{1,30}$/.test(handle)) return null;
  if (RESERVED.has(handle) || handle.startsWith(".") || handle.endsWith(".")) return null;
  return handle;
}

function usernameFromHref(href: string): string | null {
  let path = href.trim();
  try {
    path = new URL(href, "https://www.instagram.com").pathname;
  } catch {
    const match = href.match(/instagram\.com(\/[^?#]*)/i);
    path = match?.[1] ?? href;
  }
  const parts = path.split("/").filter(Boolean);
  for (let i = parts.length - 1; i >= 0; i--) {
    const handle = normalizeHandle(parts[i] ?? "");
    if (handle) return handle;
  }
  return null;
}

function toAccount(raw: unknown): AccountEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  let fromValue: string | null = null;
  let fromTitle: string | null = null;
  let fromHref: string | null = null;
  let timestamp: number | undefined;

  if (typeof obj.value === "string") fromValue = normalizeHandle(obj.value);
  if (!fromValue && typeof obj.username === "string") fromValue = normalizeHandle(obj.username);
  if (typeof obj.title === "string") fromTitle = normalizeHandle(obj.title);
  if (typeof obj.href === "string") fromHref = usernameFromHref(obj.href);
  if (typeof obj.timestamp === "number") timestamp = obj.timestamp;

  if (Array.isArray(obj.string_list_data)) {
    for (const item of obj.string_list_data) {
      if (!item || typeof item !== "object") continue;
      const row = item as Record<string, unknown>;
      if (!fromValue && typeof row.value === "string") fromValue = normalizeHandle(row.value);
      if (!fromHref && typeof row.href === "string") fromHref = usernameFromHref(row.href);
      if (timestamp === undefined && typeof row.timestamp === "number") timestamp = row.timestamp;
    }
  }

  if (Array.isArray(obj.label_values)) {
    for (const item of obj.label_values) {
      if (!item || typeof item !== "object") continue;
      const row = item as Record<string, unknown>;
      const label = typeof row.label === "string" ? row.label.toLowerCase() : "";
      if (typeof row.value === "string") {
        if (!fromHref && /href|url|link/.test(label)) fromHref = usernameFromHref(row.value);
        if (!fromValue && /user|name|title|value/.test(label)) fromValue = normalizeHandle(row.value);
        if (!fromHref) fromHref = usernameFromHref(row.value);
      }
      if (timestamp === undefined && typeof row.timestamp === "number") timestamp = row.timestamp;
    }
  }

  const username = fromValue || fromHref || fromTitle;
  if (!username) return null;
  const entry: AccountEntry = { username };
  if (timestamp !== undefined && Number.isFinite(timestamp) && timestamp > 0) {
    entry.timestamp = timestamp;
    entry.date = new Date(timestamp * 1000).toISOString();
  }
  return entry;
}

function dedupe(list: AccountEntry[]): AccountEntry[] {
  const seen = new Map<string, AccountEntry>();
  for (const entry of list) {
    const prev = seen.get(entry.username);
    if (!prev || (entry.timestamp && !prev.timestamp)) seen.set(entry.username, entry);
  }
  return [...seen.values()];
}

function collectFromJson(node: unknown, into: AccountEntry[], depth = 0) {
  if (depth > 10 || node == null) return;
  if (Array.isArray(node)) {
    for (const item of node) collectFromJson(item, into, depth + 1);
    return;
  }
  if (typeof node !== "object") return;
  const obj = node as Record<string, unknown>;
  const direct = toAccount(obj);
  if (direct && (obj.string_list_data || obj.label_values || obj.href || obj.username || obj.title || obj.value)) {
    into.push(direct);
  }
  for (const value of Object.values(obj)) {
    if (value && typeof value === "object") collectFromJson(value, into, depth + 1);
  }
}

function scrapeLoose(text: string): AccountEntry[] {
  const found: AccountEntry[] = [];
  const titleRe = /"title"\s*:\s*"([^"\\]{1,64})"/g;
  let match: RegExpExecArray | null;
  while ((match = titleRe.exec(text))) {
    const username = normalizeHandle(match[1] ?? "");
    if (username) found.push({ username });
  }
  const hrefRe = /instagram\.com\/(?:_u\/)?([A-Za-z0-9._]{1,30})/gi;
  while ((match = hrefRe.exec(text))) {
    const username = normalizeHandle(match[1] ?? "");
    if (username) found.push({ username });
  }
  return dedupe(found);
}

function parseJson(text: string): AccountEntry[] {
  const cleaned = text.replace(/^\uFEFF/, "").trim();
  if (!cleaned) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return scrapeLoose(cleaned);
  }
  const found: AccountEntry[] = [];
  collectFromJson(parsed, found);
  const accounts = dedupe(found);
  return accounts.length > 0 ? accounts : scrapeLoose(cleaned);
}

function parseIgDate(text: string): number | undefined {
  const cleaned = text.replace(/\u202f/g, " ").replace(/\s+/g, " ").trim();
  const match = cleaned.match(
    /^([A-Za-z]{3,9})\s+(\d{1,2}),\s+(\d{4})\s+(\d{1,2}):(\d{2})\s*([ap]m)$/i,
  );
  if (!match) return;
  const months: Record<string, number> = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
  };
  const month = months[match[1].slice(0, 3).toLowerCase()];
  if (month === undefined) return;
  const ms = Date.UTC(Number(match[3]), month, Number(match[2]), 12, 0, 0);
  if (!Number.isFinite(ms)) return;
  return Math.floor(ms / 1000);
}

function dated(username: string, when?: number): AccountEntry {
  const entry: AccountEntry = { username };
  if (when && when > 0) {
    entry.timestamp = when;
    entry.date = new Date(when * 1000).toISOString();
  }
  return entry;
}

function parseHtml(html: string): AccountEntry[] {
  const found: AccountEntry[] = [];
  const linkRe =
    /<a[^>]*href="(https?:\/\/(?:www\.)?instagram\.com\/[^"]+)"[^>]*>[\s\S]*?<\/a>(?:\s*<\/div>\s*<div>([^<]+)<\/div>)?/gi;
  let match: RegExpExecArray | null;
  while ((match = linkRe.exec(html))) {
    const username = usernameFromHref(match[1] ?? "");
    if (!username) continue;
    found.push(dated(username, match[2] ? parseIgDate(match[2]) : undefined));
  }

  const rowRe =
    /Username<\/td>\s*<td[^>]*>\s*([^<]+?)\s*<\/td>[\s\S]{0,500}?_a6-o">([^<]+)</gi;
  while ((match = rowRe.exec(html))) {
    const username = normalizeHandle(match[1] ?? "");
    if (!username) continue;
    found.push(dated(username, parseIgDate(match[2] ?? "")));
  }

  return found.length ? dedupe(found) : scrapeLoose(html);
}

function readCoverage(text: string): { start: string; end: string } | null {
  const times = [...text.matchAll(/datetime="(\d{4}-\d{2}-\d{2}T[^"]+)"/g)].map((m) => m[1]);
  if (times.length >= 3) return { start: times[1] ?? "", end: times[2] ?? "" };
  return null;
}

/** Use the file name only. The parent folder is named followers_and_following for every list. */
function classifyName(path: string): Bucket | null {
  const base = path.replace(/\\/g, "/").split("/").pop()?.toLowerCase() ?? "";
  if (!/\.(json|html?)$/.test(base)) return null;
  if (
    /blocked|restrict|close_friend|hide_story|recently_unfollowed|removed_suggestion|recent_follow_request|hashtag|favorited|liked_|secret_/.test(
      base,
    )
  ) {
    return null;
  }
  if (base.includes("pending")) return "pending";
  if (base.includes("following") && !base.includes("follower")) return "following";
  if (base.includes("follower")) return "followers";
  return null;
}

function kindFromText(text: string, fallback: Bucket | null): Bucket | null {
  const head = text.slice(0, 8000).toLowerCase();
  if (head.includes("relationships_follow_requests") || head.includes("follow_requests_sent")) return "pending";
  if (head.includes("relationships_following")) return "following";
  if (head.includes("relationships_followers")) return "followers";
  return fallback;
}

function skipPath(path: string): boolean {
  const lower = path.toLowerCase();
  return /\/(media|messages|stories|ads|inbox)\//.test(lower) || /\.(jpe?g|png|mp4|webp|heic|mov)$/.test(lower);
}

function accountsFrom(name: string, text: string): AccountEntry[] {
  const lower = name.toLowerCase();
  const trimmed = text.trim();
  if (lower.endsWith(".html") || lower.endsWith(".htm") || trimmed.startsWith("<")) return parseHtml(text);
  return parseJson(text);
}

function isZipFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return name.endsWith(".zip") || file.type === "application/zip" || file.type === "application/x-zip-compressed";
}

async function extractFromZip(file: File): Promise<ExtractedLists> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(file);
  } catch {
    try {
      zip = await JSZip.loadAsync(await file.arrayBuffer());
    } catch {
      return {
        followers: [],
        following: [],
        pending: [],
        filesRead: [],
        error: {
          code: "INVALID_ZIP",
          message: "Could not read that ZIP. Download the export again from the Instagram email and drop the .zip.",
        },
      };
    }
  }

  const buckets: Record<Bucket, AccountEntry[]> = { followers: [], following: [], pending: [] };
  const filesRead: string[] = [];
  let coverage: { start: string; end: string } | null = null;

  for (const name of Object.keys(zip.files)) {
    const entry = zip.files[name];
    if (!entry || entry.dir || skipPath(name)) continue;
    const lower = name.toLowerCase();
    if (!/\.(json|html?)$/.test(lower)) continue;
    const named = classifyName(name);
    if (
      !named &&
      !/follow/.test(lower) &&
      !lower.endsWith(".html") &&
      !lower.endsWith(".htm")
    ) {
      continue;
    }

    let text = "";
    try {
      text = await entry.async("text");
    } catch {
      filesRead.push(`${name.split("/").pop()} → unreadable`);
      continue;
    }
    if (!text.trim()) continue;
    if (!coverage) coverage = readCoverage(text);

    const kind = kindFromText(text, named);
    if (!kind) continue;
    const accounts = accountsFrom(name, text);
    filesRead.push(`${name.split("/").pop()} → ${kind} (${accounts.length})`);
    if (accounts.length) buckets[kind] = buckets[kind].concat(accounts);
  }

  return {
    followers: dedupe(buckets.followers),
    following: dedupe(buckets.following),
    pending: dedupe(buckets.pending),
    filesRead,
    coverage,
  };
}

async function extractLoose(file: File): Promise<ExtractedLists> {
  const text = await file.text();
  const named = classifyName(file.name);
  const lower = file.name.toLowerCase();
  const trimmed = text.trim();
  const isJson = lower.endsWith(".json") || trimmed.startsWith("{") || trimmed.startsWith("[");
  const isHtml = lower.endsWith(".html") || lower.endsWith(".htm") || trimmed.startsWith("<") || text.includes("instagram.com");

  if (!isJson && !isHtml) {
    return {
      followers: [],
      following: [],
      pending: [],
      filesRead: [],
      error: {
        code: "UNSUPPORTED_FORMAT",
        message: "Use Instagram’s .zip, or the followers and following .json / .html files.",
      },
    };
  }

  if (
    /blocked|restrict|close_friend|hide_story|recently_unfollowed|removed_suggestion|recent_follow_request|hashtag|favorited|liked_|secret_/.test(
      lower,
    )
  ) {
    return { followers: [], following: [], pending: [], filesRead: [] };
  }

  const accounts = isHtml && !isJson ? parseHtml(text) : accountsFrom(file.name, text);
  const guessed =
    named ??
    (lower.includes("pending")
      ? "pending"
      : lower.includes("following") && !lower.includes("follower")
        ? "following"
        : lower.includes("follower")
          ? "followers"
          : null);
  const kind = kindFromText(text, guessed);
  if (!kind || !accounts.length) {
    return {
      followers: [],
      following: [],
      pending: [],
      filesRead: kind ? [`${file.name} → ${kind} (0)`] : [],
      error: {
        code: "NO_FOLLOWERS",
        message: `${file.name} did not contain a followers or following list.`,
      },
    };
  }

  return {
    followers: kind === "followers" ? accounts : [],
    following: kind === "following" ? accounts : [],
    pending: kind === "pending" ? accounts : [],
    filesRead: [`${file.name} → ${kind} (${accounts.length})`],
    coverage: readCoverage(text),
  };
}

export async function parseExportFile(input: File | File[]): Promise<ParseOutcome> {
  const files = (Array.isArray(input) ? input : [input]).filter((file) => file && file.size > 0);
  if (!files.length) {
    return { ok: false, error: { code: "EMPTY_FILE", message: "The selected file is empty." } };
  }

  let followers: AccountEntry[] = [];
  let following: AccountEntry[] = [];
  let pending: AccountEntry[] = [];
  const filesRead: string[] = [];
  let coverage: { start: string; end: string } | null = null;
  let onlyError: ParseError | undefined;

  for (const file of files) {
    const part = isZipFile(file) ? await extractFromZip(file) : await extractLoose(file);
    filesRead.push(...part.filesRead);
    if (!coverage && part.coverage) coverage = part.coverage;
    if (part.error) {
      onlyError = part.error;
      continue;
    }
    followers = followers.concat(part.followers);
    following = following.concat(part.following);
    pending = pending.concat(part.pending);
  }

  followers = dedupe(followers);
  following = dedupe(following);
  pending = dedupe(pending);

  if (!followers.length && !following.length) {
    return {
      ok: false,
      error: onlyError ?? {
        code: "NO_FOLLOWERS",
        message: "No followers or following list was in that upload. Export Followers and following, All time, as JSON.",
        details: filesRead.length ? `Read: ${filesRead.join(", ")}` : undefined,
      },
    };
  }

  const analysis = computeRelationships(followers, following, pending, "upload");
  analysis.meta.filesRead = filesRead;
  applyCoverage(analysis, coverage);
  return { ok: true, data: analysis };
}

function applyCoverage(
  analysis: { meta: { warning?: string; coverage?: string } },
  coverage: { start: string; end: string } | null,
) {
  if (!coverage?.start || !coverage.end) return;
  const start = new Date(coverage.start);
  const end = new Date(coverage.end);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return;
  const days = (end.getTime() - start.getTime()) / 86_400_000;
  const fmt = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  const label = `${fmt(coverage.start)} – ${fmt(coverage.end)}`;
  analysis.meta.coverage = label;
  if (days > 0 && days < 400 && !analysis.meta.warning) {
    analysis.meta.warning = `This ZIP is not your whole account. Instagram says it only contains ${label}. Your profile counts everyone, including people from before ${fmt(coverage.start)}, so these totals will not match the profile. Export again and set Date range to All time.`;
  }
}
