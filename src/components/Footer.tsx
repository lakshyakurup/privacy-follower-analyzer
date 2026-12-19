export function Footer() {
  return (
    <footer className="mt-auto border-t border-[#E5E5EA]">
      <div className="mx-auto flex max-w-[1120px] flex-col gap-2 px-5 py-8 text-[12px] leading-[1.4] text-[#8E8E93] sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p className="max-w-3xl">
          Independent project. Not affiliated with, endorsed by, or associated
          with Instagram or Meta Platforms, Inc. Processing stays in this
          browser. Your data never leaves this device.
        </p>
        <p className="shrink-0">
          <a
            href="https://github.com/lakshyakurup/privacy-follower-analyzer"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#111111] hover:underline"
          >
            GitHub
          </a>
          <span className="px-2 text-[#E5E5EA]">/</span>
          MIT
        </p>
      </div>
    </footer>
  );
}
