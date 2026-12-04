/**
 * Deterministic sample dataset so every feature can be tested offline
 * without uploading a real Instagram export.
 */

import type { AccountEntry, AnalysisResult } from "./types";
import { computeRelationships } from "./diff";

const SAMPLE_FOLLOWERS: AccountEntry[] = [
  { username: "alice_dev", timestamp: 1717200000 },
  { username: "bob_codes", timestamp: 1717286400 },
  { username: "carol_design", timestamp: 1717372800 },
  { username: "dave_opensource", timestamp: 1717459200 },
  { username: "eve_security", timestamp: 1717545600 },
  { username: "frank_ui", timestamp: 1717632000 },
  { username: "grace_ml", timestamp: 1717718400 },
  { username: "heidi_crypto", timestamp: 1717804800 },
  { username: "ivan_backend", timestamp: 1717891200 },
  { username: "judy_frontend", timestamp: 1717977600 },
  { username: "new_follower_1", timestamp: 1720000000 },
  { username: "new_follower_2", timestamp: 1720086400 },
];

const SAMPLE_FOLLOWING: AccountEntry[] = [
  { username: "alice_dev", timestamp: 1710000000 },
  { username: "bob_codes", timestamp: 1711000000 },
  { username: "carol_design", timestamp: 1712000000 },
  { username: "dave_opensource", timestamp: 1713000000 },
  { username: "not_mutual_1", timestamp: 1714000000 },
  { username: "not_mutual_2", timestamp: 1715000000 },
  { username: "not_mutual_3", timestamp: 1716000000 },
  { username: "celebrity_x", timestamp: 1700000000 },
  { username: "brand_y", timestamp: 1701000000 },
  { username: "old_friend", timestamp: 1690000000 },
];

const SAMPLE_PENDING: AccountEntry[] = [
  { username: "pending_user_a", timestamp: 1721000000 },
  { username: "pending_user_b", timestamp: 1721086400 },
];

/** Simulated previous snapshot so Unfollowed / New Followers tabs light up */
const SAMPLE_PREVIOUS_FOLLOWERS = [
  "alice_dev",
  "bob_codes",
  "carol_design",
  "dave_opensource",
  "eve_security",
  "frank_ui",
  "grace_ml",
  "heidi_crypto",
  "ivan_backend",
  "judy_frontend",
  "left_me_1",
  "left_me_2",
];

export function getSampleAnalysis(): AnalysisResult {
  return computeRelationships(
    SAMPLE_FOLLOWERS,
    SAMPLE_FOLLOWING,
    SAMPLE_PENDING,
    "sample",
    {
      version: 1,
      savedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      followers: SAMPLE_PREVIOUS_FOLLOWERS,
    }
  );
}
