"use client";

import { useCallback, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface DropzoneProps {
  onFile: (files: File[]) => void;
  onSample: () => void;
  disabled?: boolean;
  isProcessing?: boolean;
}

function takeFiles(list: FileList | null): File[] {
  if (!list || list.length === 0) return [];
  return Array.from(list);
}

export function Dropzone({
  onFile,
  onSample,
  disabled,
  isProcessing,
}: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFiles = useCallback(
    (files: File[]) => {
      if (files.length === 0 || disabled || isProcessing) return;
      onFile(files);
    },
    [onFile, disabled, isProcessing]
  );

  return (
    <div className="space-y-5">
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
          handleFiles(takeFiles(e.dataTransfer.files));
        }}
        onClick={() => !disabled && !isProcessing && inputRef.current?.click()}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-[28px] px-6 py-16 text-center transition-colors sm:py-20",
          dragOver ? "bg-[#e8e8ed]" : "bg-[#f5f5f7] hover:bg-[#ececf0]",
          (disabled || isProcessing) && "pointer-events-none opacity-60"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".zip,.json,.html,application/zip,application/json,text/html"
          className="sr-only"
          onChange={(e) => {
            const picked = takeFiles(e.target.files);
            e.target.value = "";
            handleFiles(picked);
          }}
          disabled={disabled || isProcessing}
        />

        {isProcessing ? (
          <svg className="mb-4 h-6 w-6 animate-spin text-[#1d1d1f]" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
            <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
          </svg>
        ) : null}

        <p className="text-[21px] font-semibold leading-[1.19] tracking-[0.011em] text-[#1d1d1f]">
          {isProcessing ? "Reading the file." : "Drop your export."}
        </p>
        <p className="mt-2 max-w-sm text-[14px] leading-[1.43] tracking-[-0.016em] text-[#6e6e73]">
          ZIP, or the followers and following JSON or HTML files.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onSample}
          disabled={isProcessing}
          className="rounded-full bg-[#0071e3] px-[22px] py-[11px] text-[17px] leading-none tracking-[-0.022em] text-white transition hover:bg-[#0077ed] disabled:opacity-50"
        >
          Try sample data
        </button>
        <button
          type="button"
          onClick={() => {
            const input = folderRef.current;
            if (!input || disabled || isProcessing) return;
            input.setAttribute("webkitdirectory", "");
            input.setAttribute("directory", "");
            input.click();
          }}
          disabled={isProcessing}
          className="rounded-full bg-[#f5f5f7] px-[22px] py-[11px] text-[17px] leading-none tracking-[-0.022em] text-[#1d1d1f] transition hover:bg-[#e8e8ed] disabled:opacity-50"
        >
          Choose a folder
        </button>
        <input
          ref={folderRef}
          type="file"
          multiple
          className="sr-only"
          onChange={(e) => {
            const picked = takeFiles(e.target.files);
            e.target.value = "";
            handleFiles(picked);
          }}
          disabled={disabled || isProcessing}
        />
      </div>
    </div>
  );
}
