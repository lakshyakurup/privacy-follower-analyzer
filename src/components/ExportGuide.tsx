"use client";

const STEPS = [
  {
    n: "01",
    title: "Open Accounts Center.",
    body: "Instagram → Settings → Accounts Center → Your information and permissions → Download your information.",
  },
  {
    n: "02",
    title: "Select Followers and following.",
    body: "Choose only that category. Set Date range to All time and Format to JSON. HTML works too.",
  },
  {
    n: "03",
    title: "Download and drop the ZIP.",
    body: "Wait for the email, download the file, then drop it above. It never leaves this browser.",
  },
];

export function ExportGuide() {
  return (
    <section aria-labelledby="export-guide-heading" className="pt-4">
      <h2
        id="export-guide-heading"
        className="border-t border-[#E5E5EA] pt-8 text-[13px] font-medium uppercase tracking-[0.08em] text-[#8E8E93]"
      >
        How to export
      </h2>
      <ol className="mt-6 grid gap-8 sm:grid-cols-3">
        {STEPS.map((s) => (
          <li key={s.n} className="border-t border-[#E5E5EA] pt-4">
            <p className="text-[12px] tabular-nums text-[#8E8E93]">{s.n}</p>
            <p className="mt-2 text-[17px] font-semibold tracking-[-0.02em] text-[#111111]">
              {s.title}
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-[#6E6E73]">{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
