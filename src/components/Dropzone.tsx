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
          "flex cursor-pointer flex-col items-center justify-center rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] px-6 py-14 text-center transition-colors",
          dragOver && "bg-[#EFEFF2]",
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
          <svg className="mb-4 h-6 w-6 animate-spin text-[#111111]" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
            <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
          </svg>
        ) : null}

        <p className="text-[21px] font-semibold tracking-[-0.03em] text-[#111111]">
          {isProcessing ? "Reading the file." : "Drop your export."}
        </p>
        <p className="mt-2 max-w-sm text-[14px] text-[#6E6E73]">
          ZIP, or the followers and following JSON or HTML files.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onSample}
          disabled={isProcessing}
          className="rounded-full bg-[#111111] px-5 py-2.5 text-[15px] text-white hover:bg-black disabled:opacity-50"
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
          className="rounded-full border border-[#E5E5EA] px-5 py-2.5 text-[15px] text-[#111111] hover:bg-[#F5F5F7] disabled:opacity-50"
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
