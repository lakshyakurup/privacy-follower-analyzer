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

  const username = fromValue || fromTitle || fromHref;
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
  if (depth > 8 || node == null) return;
  if (Array.isArray(node)) {
    for (const item of node) collectFromJson(item, into, depth + 1);
    return;
  }
  if (typeof node !== "object") return;
  const obj = node as Record<string, unknown>;
  const direct = toAccount(obj);
  if (direct && (obj.string_list_data || obj.href || obj.username || obj.title || obj.value)) {
    into.push(direct);
  }
  for (const value of Object.values(obj)) {
    if (value && typeof value === "object") collectFromJson(value, into, depth + 1);
  }
}

function parseJson(text: string): AccountEntry[] {
  const cleaned = text.replace(/^\uFEFF/, "").trim();
  if (!cleaned) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return [];
  }
  const found: AccountEntry[] = [];
  collectFromJson(parsed, found);
  return dedupe(found);
}

function parseHtml(html: string): AccountEntry[] {
  const found: AccountEntry[] = [];
  if (typeof DOMParser !== "undefined") {
    try {
      const doc = new DOMParser().parseFromString(html, "text/html");
      doc.querySelectorAll("a[href]").forEach((anchor) => {
        const href = anchor.getAttribute("href") || "";
        if (!/instagram\.com/i.test(href) && !href.startsWith("/")) return;
        const text = normalizeHandle(anchor.textContent || "");
        const fromHref = usernameFromHref(href);
        const username = text || fromHref;
        if (username) found.push({ username });
      });
    } catch {
      /* regex below */
    }
  }
  const re = /instagram\.com\/(?:_u\/)?([A-Za-z0-9._]{1,30})/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    const username = normalizeHandle(match[1] ?? "");
    if (username) found.push({ username });
  }
  return dedupe(found);
}

/** Use the file name only. The parent folder is named followers_and_following for every list. */
function classifyName(path: string): Bucket | null {
  const base = path.replace(/\\/g, "/").split("/").pop()?.toLowerCase() ?? "";
  if (!/\.(json|html?)$/.test(base)) return null;
  if (
    /blocked|restrict|close_friend|hide_story|recently_unfollowed|removed_suggestion|hashtag|favorited|liked_|secret_/.test(
      base,
    )
  ) {
    return null;
  }
  if (base.includes("pending") || base.includes("follow_request") || base.includes("requests_sent")) {
    return "pending";
  }
  if (base.includes("following") && !base.includes("follower")) return "following";
  if (base.includes("follower")) return "followers";
  return null;
}

function kindFromText(text: string, fallback: Bucket): Bucket {
  const head = text.slice(0, 4000).toLowerCase();
  if (head.includes("relationships_follow_requests") || head.includes("follow_requests_sent")) return "pending";
  if (head.includes("relationships_following")) return "following";
  if (head.includes("relationships_followers")) return "followers";
  return fallback;
}

function accountsFrom(name: string, text: string): AccountEntry[] {
  const lower = name.toLowerCase();
  if (lower.endsWith(".html") || lower.endsWith(".htm") || text.trim().startsWith("<")) return parseHtml(text);
  return parseJson(text);
}

async function extractFromZip(file: File): Promise<{
  followers: AccountEntry[];
  following: AccountEntry[];
  pending: AccountEntry[];
  filesRead: string[];
  error?: ParseError;
}> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(file);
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

  const buckets: Record<Bucket, AccountEntry[]> = { followers: [], following: [], pending: [] };
  const filesRead: string[] = [];

  for (const name of Object.keys(zip.files)) {
    const entry = zip.files[name];
    if (!entry || entry.dir) continue;
    const named = classifyName(name);
    if (!named) continue;
    let text = "";
    try {
      text = await entry.async("text");
    } catch {
      continue;
    }
    if (!text.trim()) continue;
    const kind = kindFromText(text, named);
    const accounts = accountsFrom(name, text);
    if (!accounts.length) continue;
    buckets[kind] = buckets[kind].concat(accounts);
    filesRead.push(`${name.split("/").pop()} (${accounts.length})`);
  }

  const followers = dedupe(buckets.followers);
  const following = dedupe(buckets.following);
  const pending = dedupe(buckets.pending);

  if (followers.length === 0 && following.length === 0) {
    return {
      followers,
      following,
      pending,
      filesRead,
      error: {
        code: "NO_FOLLOWERS",
        message:
          "No followers or following list was in that ZIP. Export Followers and following, All time, as JSON or HTML.",
        details: filesRead.length ? `Read: ${filesRead.join(", ")}` : undefined,
      },
    };
  }

  return { followers, following, pending, filesRead };
}

async function extractLoose(file: File): Promise<{
  followers: AccountEntry[];
  following: AccountEntry[];
  pending: AccountEntry[];
  error?: ParseError;
}> {
  const text = await file.text();
  const named = classifyName(file.name);
  const lower = file.name.toLowerCase();
  const isJson = lower.endsWith(".json") || text.trim().startsWith("{") || text.trim().startsWith("[");
  const isHtml = lower.endsWith(".html") || lower.endsWith(".htm") || text.includes("<html") || text.includes("instagram.com");

  if (!isJson && !isHtml) {
    return {
      followers: [],
      following: [],
      pending: [],
      error: {
        code: "UNSUPPORTED_FORMAT",
        message: "Use Instagram’s .zip, or a followers / following .json or .html file.",
      },
    };
  }

  const accounts = isHtml && !isJson ? parseHtml(text) : accountsFrom(file.name, text);
  if (!accounts.length) {
    return {
      followers: [],
      following: [],
      pending: [],
      error: { code: "NO_FOLLOWERS", message: "That file did not contain any Instagram usernames." },
    };
  }

  const kind = kindFromText(text, named ?? (lower.includes("pending") ? "pending" : lower.includes("following") ? "following" : "followers"));
  return {
    followers: kind === "followers" ? accounts : [],
    following: kind === "following" ? accounts : [],
    pending: kind === "pending" ? accounts : [],
  };
}

export async function parseExportFile(file: File): Promise<ParseOutcome> {
  if (!file || file.size === 0) {
    return { ok: false, error: { code: "EMPTY_FILE", message: "The selected file is empty." } };
  }

  const isZip =
    file.name.toLowerCase().endsWith(".zip") ||
    file.type === "application/zip" ||
    file.type === "application/x-zip-compressed";

  const extracted = isZip ? await extractFromZip(file) : await extractLoose(file);
  if (extracted.error) return { ok: false, error: extracted.error };

  return {
    ok: true,
    data: computeRelationships(extracted.followers, extracted.following, extracted.pending, "upload"),
  };
}
