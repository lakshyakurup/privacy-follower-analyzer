"use client";

const STEPS = [
  {
    n: "1",
    title: "Open Accounts Center",
    body: "Instagram app or web → Settings → Accounts Center → Your information and permissions → Download your information.",
  },
  {
    n: "2",
    title: "Select Followers and following",
    body: "Choose only “Followers and following”. Set Date range to All time and Format to JSON (HTML also works).",
  },
  {
    n: "3",
    title: "Download & drop the ZIP",
    body: "Request the export, wait for the email/notification, download the .zip, then drag it into the dropzone below. Nothing is uploaded.",
  },
];

export function ExportGuide() {
  return (
    <section
      aria-labelledby="export-guide-heading"
      className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-5"
    >
      <h2
        id="export-guide-heading"
        className="mb-4 text-sm font-semibold uppercase tracking-wider text-zinc-400"
      >
        How to export from Instagram
      </h2>
      <ol className="space-y-4">
        {STEPS.map((s) => (
          <li key={s.n} className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-xs font-bold text-zinc-200">
              {s.n}
            </span>
            <div>
              <p className="text-sm font-medium text-zinc-100">{s.title}</p>
              <p className="mt-0.5 text-sm leading-relaxed text-zinc-400">
                {s.body}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
