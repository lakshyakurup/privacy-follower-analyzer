/**
 * Core domain types for the privacy-first follower analyzer.
 * All parsing, comparison and snapshot logic is strictly typed.
 */

export interface AccountEntry {
  username: string;
  /** Unix timestamp in seconds when available (Instagram exports) */
  timestamp?: number;
  /** ISO date string derived from timestamp when present */
  date?: string;
  /** Optional href from HTML exports */
  href?: string;
}

export type RelationshipBucket =
  | "notFollowingBack"
  | "youDontFollowBack"
  | "mutuals"
  | "pending"
  | "unfollowedYou"
  | "newFollowers";

export interface AnalysisResult {
  followers: AccountEntry[];
  following: AccountEntry[];
  pending: AccountEntry[];
  notFollowingBack: AccountEntry[];
  youDontFollowBack: AccountEntry[];
  mutuals: AccountEntry[];
  /** Present only when a previous snapshot exists */
  unfollowedYou?: AccountEntry[];
  newFollowers?: AccountEntry[];
  meta: {
    followersCount: number;
    followingCount: number;
    pendingCount: number;
    analyzedAt: string; // ISO
    source: "upload" | "sample";
    hasPreviousSnapshot: boolean;
    /** Which export files were opened, with the list each one produced. */
    filesRead?: string[];
    /** Set when the upload cannot support a real relationship comparison, or the export is date-limited. */
    warning?: string;
    /** Human range from the export header, when Instagram included one. */
    coverage?: string;
  };
}

export interface Snapshot {
  version: 1;
  savedAt: string; // ISO
  followers: string[]; // usernames only – lightweight
  following?: string[];
}

export interface ParseError {
  code:
    | "INVALID_ZIP"
    | "NO_FOLLOWERS"
    | "NO_FOLLOWING"
    | "PARSE_FAILED"
    | "UNSUPPORTED_FORMAT"
    | "EMPTY_FILE";
  message: string;
  details?: string;
}

export type ParseOutcome =
  | { ok: true; data: AnalysisResult }
  | { ok: false; error: ParseError };

export interface SortOption {
  id: "az" | "za" | "newest" | "oldest";
  label: string;
}

export const SORT_OPTIONS: SortOption[] = [
  { id: "az", label: "A → Z" },
  { id: "za", label: "Z → A" },
  { id: "newest", label: "Newest first" },
  { id: "oldest", label: "Oldest first" },
];

export type TabId = RelationshipBucket;

export interface TabConfig {
  id: TabId;
  label: string;
  description: string;
  emptyMessage: string;
}
