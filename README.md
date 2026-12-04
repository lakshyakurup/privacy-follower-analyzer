# Privacy Follower Analyzer

**100% client-side · Zero uploads · Zero login · Offline-ready**

A privacy-first Instagram follower & relationship analyzer built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS**.

All ZIP extraction, JSON/HTML parsing, list comparisons, and optional snapshot diffs run **strictly inside the browser**. Your export never leaves your device.

---

## Table of Contents

| Section | Description |
|---------|-------------|
| [Privacy Guarantees](#privacy-guarantees) | What never leaves your browser |
| [Features](#features) | Full capability matrix |
| [Architecture](#architecture) | Data flow & module map |
| [How Instagram Export Works](#how-to-export-data-from-instagram) | 3-step guide |
| [Getting Started](#getting-started) | Local development |
| [Deploy to Vercel](#deploy-to-vercel) | One-click production |
| [Project Structure](#project-structure) | File & folder layout |
| [Technical Deep Dive](#technical-deep-dive) | Parsing, diff, storage |
| [Sample Data Mode](#sample-data-mode) | Test without a real export |
| [Local Snapshot Comparison](#local-snapshot-comparison) | Unfollowed / New followers |
| [CSV Export](#csv-export) | Per-tab downloads |
| [Browser Support](#browser-support) | Compatibility notes |
| [Disclaimer](#disclaimer) | Independent project notice |
| [License](#license) | MIT |

---

## Privacy Guarantees

```
┌─────────────────────────────────────────────────────────────┐
│                     YOUR DEVICE                              │
│  ┌─────────────┐    ┌──────────────┐    ┌────────────────┐  │
│  │  ZIP / JSON │───▶│  JSZip +     │───▶│  Relationship  │  │
│  │  HTML file  │    │  JSON.parse  │    │  Diff Engine   │  │
│  └─────────────┘    └──────────────┘    └────────────────┘  │
│         │                                        │           │
│         │           localStorage (optional)      │           │
│         │           usernames only               ▼           │
│         └────────────────────────────────▶  Results UI       │
│                                                              │
│  ✗  No network request containing your data                  │
│  ✗  No backend / API route that receives the export          │
│  ✗  No third-party analytics on the analysis path            │
└─────────────────────────────────────────────────────────────┘
```

| Guarantee | Implementation |
|-----------|----------------|
| Zero server upload | Parsing uses only `File`, `JSZip`, `JSON.parse`, and DOM APIs |
| Zero login | No OAuth, no Instagram credentials, no accounts |
| Offline / airplane-mode | “Try with sample data” exercises every tab without a file |
| Optional local memory | Snapshot stores **usernames + timestamp only** in `localStorage` |
| One-click wipe | “Clear saved data” removes the snapshot immediately |

---

## Features

| Feature | Description | Client-side |
|---------|-------------|-------------|
| ZIP ingestion | Unextracted Instagram export `.zip` | ✅ JSZip |
| JSON / HTML fallback | Standalone `followers_*.json`, `following.json`, HTML exports | ✅ |
| Don’t follow you back | You follow → they don’t | ✅ |
| You don’t follow back | They follow → you don’t | ✅ |
| Mutuals | Two-way follows | ✅ |
| Pending requests | Outgoing requests still open | ✅ |
| Unfollowed you | Disappeared since last snapshot | ✅ (when snapshot exists) |
| New followers | Appeared since last snapshot | ✅ (when snapshot exists) |
| Live search | Filter any tab by username | ✅ |
| Sort | A–Z / Z–A / Newest / Oldest | ✅ |
| Profile links | `https://www.instagram.com/<user>/` (new tab) | ✅ |
| Copy username | One-click clipboard | ✅ |
| Export CSV | Per-tab download | ✅ |
| Sample data mode | Full demo without any file | ✅ |
| Privacy badge | Always-visible “100% Client-side” indicator | ✅ |

---

## Architecture

### High-level data flow

```
User selects file
       │
       ▼
┌──────────────────┐
│   Dropzone.tsx   │  drag & drop / file picker
└────────┬─────────┘
         │ File
         ▼
┌──────────────────┐
│   parser.ts      │  JSZip.loadAsync → walk entries
│                  │  parseJsonArray / parseHtmlFollowers
└────────┬─────────┘
         │ AccountEntry[]
         ▼
┌──────────────────┐
│   diff.ts        │  set difference → notFollowingBack,
│                  │  youDontFollowBack, mutuals
│                  │  + optional snapshot delta
└────────┬─────────┘
         │ AnalysisResult
         ▼
┌──────────────────┐
│ ResultsDashboard │  tabs · metrics · tables · CSV
└──────────────────┘
```

### Module map

| Path | Responsibility |
|------|----------------|
| `src/lib/types.ts` | Strict TypeScript domain models |
| `src/lib/parser.ts` | ZIP / JSON / HTML ingestion & normalization |
| `src/lib/diff.ts` | Pure relationship + snapshot delta computation |
| `src/lib/sampleData.ts` | Deterministic offline demo dataset |
| `src/lib/storage.ts` | `localStorage` snapshot load / save / clear |
| `src/lib/utils.ts` | Sort, filter, CSV, download helpers |
| `src/components/Dropzone.tsx` | Accessible drag-and-drop zone |
| `src/components/ResultsDashboard.tsx` | Metrics, tabs, remember toggle |
| `src/components/ResultsTable.tsx` | Search, sort, export, profile links |
| `src/components/ExportGuide.tsx` | 3-step Instagram export instructions |
| `src/components/PrivacyBadge.tsx` | Live privacy status indicator |
| `src/app/page.tsx` | Orchestration (client component) |

---

## How to export data from Instagram

1. **Accounts Center**  
   Instagram (app or web) → **Settings** → **Accounts Center** → **Your information and permissions** → **Download your information**.

2. **Select the right package**  
   - Information: **Followers and following** only  
   - Date range: **All time**  
   - Format: **JSON** (HTML is also accepted as fallback)

3. **Download & drop**  
   Request the export → wait for the notification / email → download the `.zip` → drag it into the dropzone.  
   Nothing is uploaded; parsing starts immediately in your browser.

> Tip: You can also drop a single `followers_1.json` / `following.json` file if you already extracted the archive.

---

## Getting Started

### Prerequisites

- Node.js **18.18+** (or 20 LTS recommended)
- npm 9+

### Install & run

```bash
git clone https://github.com/lakshyakurup/privacy-follower-analyzer.git
cd privacy-follower-analyzer
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Local development server |
| `npm run build` | Production build |
| `npm run start` | Serve production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |

---

## Deploy to Vercel

1. Push the repository to GitHub (already done).
2. Import the repo in the [Vercel dashboard](https://vercel.com/new).
3. Framework preset: **Next.js** (auto-detected).
4. Deploy. No environment variables required.

Because the app is fully static after build (no server-side data handling), it also works on any static host that supports Next.js / React.

---

## Project Structure

```
privacy-follower-analyzer/
├── public/
├── src/
│   ├── app/
│   │   ├── globals.css          # Dark monochrome theme
│   │   ├── layout.tsx           # Root layout + metadata
│   │   └── page.tsx             # Main client orchestrator
│   ├── components/
│   │   ├── Dropzone.tsx
│   │   ├── ExportGuide.tsx
│   │   ├── Footer.tsx
│   │   ├── Header.tsx
│   │   ├── PrivacyBadge.tsx
│   │   ├── ResultsDashboard.tsx
│   │   └── ResultsTable.tsx
│   └── lib/
│       ├── diff.ts
│       ├── parser.ts
│       ├── sampleData.ts
│       ├── storage.ts
│       ├── types.ts
│       └── utils.ts
├── next.config.ts
├── package.json
├── tsconfig.json
├── README.md
└── LICENSE
```

---

## Technical Deep Dive

### Parsing pipeline (`parser.ts`)

1. Detect ZIP vs standalone JSON/HTML by extension + MIME.
2. For ZIP: `JSZip.loadAsync` → iterate entries, skip media/messages.
3. Match filenames with regexes:
   - `followers(?:_\d+)?\.json`
   - `following.json`
   - `pending_follow_requests.json`
4. Normalize every Instagram shape (`title`, `string_list_data[].value`, `href`, etc.) into a clean `AccountEntry`.
5. Deduplicate by username (case-insensitive).
6. Hand off pure arrays to `diff.ts`.

### Relationship computation (`diff.ts`)

```
notFollowingBack  = following − followers
youDontFollowBack = followers − following
mutuals           = following ∩ followers
```

When a previous snapshot exists:

```
unfollowedYou = previous.followers − current.followers
newFollowers  = current.followers − previous.followers
```

All operations are pure functions – easy to unit-test and tree-shake.

### Snapshot storage (`storage.ts`)

```ts
interface Snapshot {
  version: 1;
  savedAt: string;      // ISO
  followers: string[];  // usernames only
  following?: string[];
}
```

Stored under the key `pfa_snapshot_v1`. No media, no messages, no full export ever touches `localStorage`.

---

## Sample Data Mode

Click **“Try with sample data”** to load a deterministic dataset that exercises every tab, including **Unfollowed you** and **New followers**. Useful for:

- Verifying the UI offline / on airplane mode
- Demonstrations without sharing a real export
- Regression testing of the diff engine

---

## Local Snapshot Comparison

1. Analyze an export.
2. Enable **“Remember results on this device for future comparisons”**.
3. Later, analyze a newer export.
4. The **Unfollowed you** and **New followers** tabs appear automatically.

**Clear saved data** removes the snapshot in one click.

---

## CSV Export

Every results table has an **Export CSV** button. Columns:

| Column | Content |
|--------|---------|
| username | Instagram handle |
| profile_url | Direct profile link |
| timestamp | Unix seconds (when present) |
| date | ISO date (when present) |

---

## Browser Support

| Browser | Status |
|---------|--------|
| Chrome / Edge (latest) | ✅ Full |
| Firefox (latest) | ✅ Full |
| Safari 16+ | ✅ Full (File / JSZip / localStorage) |
| Mobile browsers | ✅ Drag-and-drop may fall back to file picker |

Requires a modern browser with ES2020+ support.

---

## Disclaimer

This project is **independent** and is **not affiliated with, endorsed by, or associated with Instagram or Meta Platforms, Inc.**

It is provided for personal, educational, and privacy-conscious use. Always respect Instagram’s Terms of Service and the privacy of other users. The authors accept no liability for misuse of the tool or of any data obtained through official Instagram export mechanisms.

---

## License

MIT License

Copyright (c) 2025–2026 Lakshya Kurup

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
