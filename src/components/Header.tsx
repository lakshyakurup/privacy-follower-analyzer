"use client";

interface HeaderProps {
  onReset?: () => void;
  onClear?: () => void;
}

export function Header({ onReset, onClear }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[#E5E5EA] bg-white/85 backdrop-blur-[16px]">
      <div className="mx-auto flex h-full max-w-[1120px] items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <a href="/" className="truncate text-[15px] font-semibold tracking-[-0.02em] text-[#111111]">
            Privacy Follower Analyzer
          </a>
          <span className="hidden text-[12px] text-[#6E6E73] sm:inline">
            On-device · Zero upload
          </span>
        </div>
        {onReset && onClear ? (
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onClear}
              className="rounded-full px-3 py-1.5 text-[13px] text-[#111111] hover:bg-[#F5F5F7]"
            >
              <span className="sm:hidden">Clear</span>
              <span className="hidden sm:inline">Clear saved data</span>
            </button>
            <button
              type="button"
              onClick={onReset}
              className="rounded-full bg-[#111111] px-3.5 py-1.5 text-[13px] text-white hover:bg-black"
            >
              Analyze another export
            </button>
          </div>
        ) : (
          <span className="text-[12px] text-[#6E6E73] sm:hidden">On-device</span>
        )}
      </div>
    </header>
  );
}
