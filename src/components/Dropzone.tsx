"use client";

import { useCallback, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface DropzoneProps {
  onFile: (file: File) => void;
  onSample: () => void;
  disabled?: boolean;
  isProcessing?: boolean;
}

export function Dropzone({
  onFile,
  onSample,
  disabled,
  isProcessing,
}: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0 || disabled || isProcessing) return;
      const file = files[0];
      onFile(file);
    },
    [onFile, disabled, isProcessing]
  );

  return (
    <div className="space-y-4">
      <div
        role="button"
        tabIndex={0}
        aria-label="Drop Instagram export ZIP or click to select"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => !disabled && !isProcessing && inputRef.current?.click()}
        className={cn(
          "group relative flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-14 transition-colors",
          dragOver
            ? "border-zinc-400 bg-zinc-900/80"
            : "border-zinc-700 bg-zinc-950/40 hover:border-zinc-500 hover:bg-zinc-900/60",
          (disabled || isProcessing) && "pointer-events-none opacity-60"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".zip,.json,.html,application/zip,application/json,text/html"
          className="sr-only"
          onChange={(e) => handleFiles(e.target.files)}
          disabled={disabled || isProcessing}
        />

        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-zinc-300 transition group-hover:border-zinc-500">
          {isProcessing ? (
            <svg
              className="h-5 w-5 animate-spin"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="3"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
              />
            </svg>
          ) : (
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
              aria-hidden
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
              />
            </svg>
          )}
        </div>

        <p className="text-center text-sm font-medium text-zinc-100">
          {isProcessing
            ? "Parsing in your browser…"
            : "Drop your Instagram export ZIP here"}
        </p>
        <p className="mt-1 text-center text-xs text-zinc-500">
          or click to browse · JSON / HTML also accepted
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onSample}
          disabled={isProcessing}
          className="rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 disabled:opacity-50"
        >
          Try with sample data
        </button>
        <span className="text-xs text-zinc-600">
          No file needed · works offline
        </span>
      </div>
    </div>
  );
}
