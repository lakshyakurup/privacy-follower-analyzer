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
        className="text-[21px] font-semibold leading-[1.19] tracking-[0.011em] text-[#1d1d1f]"
      >
        How to export.
      </h2>
      <ol className="mt-6 grid gap-3 sm:grid-cols-3">
        {STEPS.map((s) => (
          <li
            key={s.n}
            className="rounded-2xl border border-[#d2d2d7] bg-white px-5 py-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
          >
            <p className="text-[12px] font-semibold tracking-[0.06em] text-[#6e6e73]">
              {s.n}
            </p>
            <p className="mt-2 text-[19px] font-semibold leading-[1.2] tracking-[0.012em] text-[#1d1d1f]">
              {s.title}
            </p>
            <p className="mt-2 text-[14px] leading-[1.43] tracking-[-0.016em] text-[#6e6e73]">
              {s.body}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
