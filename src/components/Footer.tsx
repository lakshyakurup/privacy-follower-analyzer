export function Footer() {
  return (
    <footer className="mt-auto border-t border-zinc-800/80 py-8">
      <div className="mx-auto max-w-5xl px-4 text-center text-xs leading-relaxed text-zinc-600 sm:px-6">
        <p>
          This project is independent and is{" "}
          <strong className="font-medium text-zinc-500">
            not affiliated with, endorsed by, or associated with Instagram or
            Meta Platforms, Inc.
          </strong>
        </p>
        <p className="mt-2">
          All processing happens entirely in your browser. Your data never
          leaves your device.
        </p>
        <p className="mt-3">
          <a
            href="https://github.com/lakshyakurup/privacy-follower-analyzer"
            target="_blank"
            rel="noopener noreferrer"
            className="text-zinc-400 underline-offset-2 hover:text-zinc-200 hover:underline"
          >
            View source on GitHub
          </a>
          {" · "}
          MIT License
        </p>
      </div>
    </footer>
  );
}
