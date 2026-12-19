export function Footer() {
  return (
    <footer className="mt-auto bg-[#f5f5f7]">
      <div className="mx-auto max-w-5xl px-5 py-10 text-[12px] leading-[1.3] tracking-[-0.01em] text-[#6e6e73] sm:px-8">
        <p>
          This project is independent and is not affiliated with, endorsed by,
          or associated with Instagram or Meta Platforms, Inc.
        </p>
        <p className="mt-2">
          All processing happens entirely in your browser. Your data never
          leaves your device.
        </p>
        <p className="mt-4">
          <a
            href="https://github.com/lakshyakurup/privacy-follower-analyzer"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#424245] underline-offset-2 hover:underline"
          >
            View source on GitHub
          </a>
          <span className="px-2 text-[#d2d2d7]">|</span>
          MIT License
        </p>
      </div>
    </footer>
  );
}
