"use client";

import { useCallback, useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Dropzone } from "@/components/Dropzone";
import { ExportGuide } from "@/components/ExportGuide";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { PrivacyBadge } from "@/components/PrivacyBadge";
import { parseExportFile } from "@/lib/parser";
import { getSampleAnalysis } from "@/lib/sampleData";
import { computeRelationships } from "@/lib/diff";
import { loadSnapshot, clearSnapshot, hasSnapshot } from "@/lib/storage";
import type { AnalysisResult, ParseError } from "@/lib/types";

export default function HomePage() {
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<ParseError | null>(null);
  const [processing, setProcessing] = useState(false);
  const [remember, setRemember] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);

  useEffect(() => {
    setHasSaved(hasSnapshot());
    setRemember(hasSnapshot());
  }, []);

  const runAnalysis = useCallback(async (files: File[]) => {
    setProcessing(true);
    setError(null);
    setResult(null);
    try {
      const outcome = await parseExportFile(files);
      if (!outcome.ok) {
        setError(outcome.error);
        return;
      }
      const snap = loadSnapshot();
      const withDiff = computeRelationships(
        outcome.data.followers,
        outcome.data.following,
        outcome.data.pending,
        "upload",
        snap
      );
      withDiff.meta.filesRead = outcome.data.meta.filesRead;
      withDiff.meta.coverage = outcome.data.meta.coverage;
      if (outcome.data.meta.warning && !withDiff.meta.warning) {
        withDiff.meta.warning = outcome.data.meta.warning;
      }
      setResult(withDiff);
    } catch (e) {
      setError({
        code: "PARSE_FAILED",
        message: "Unexpected error while parsing the file.",
        details: e instanceof Error ? e.message : String(e),
      });
    } finally {
      setProcessing(false);
    }
  }, []);

  const loadSample = useCallback(() => {
    setError(null);
    setProcessing(false);
    setResult(getSampleAnalysis());
  }, []);

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#09090b] text-zinc-100">
      <Header />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {!result ? (
          <div className="space-y-10">
            <div className="space-y-4 text-center">
              <PrivacyBadge className="sm:hidden" />
              <h2 className="text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
                Know who follows you back
              </h2>
              <p className="mx-auto max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
                Upload your Instagram data export. Everything is parsed{" "}
                <span className="text-zinc-200">locally in your browser</span>.
                No accounts, no servers, no tracking.
              </p>
            </div>

            <Dropzone
              onFile={runAnalysis}
              onSample={loadSample}
              isProcessing={processing}
            />

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-900/60 bg-red-950/40 px-4 py-3 text-sm text-red-200"
              >
                <p className="font-medium">{error.message}</p>
                {error.details && (
                  <p className="mt-1 text-xs text-red-300/80">{error.details}</p>
                )}
              </div>
            )}

            <ExportGuide />

            {hasSaved && (
              <p className="text-center text-xs text-zinc-500">
                A previous snapshot is saved on this device. New analyses will
                show Unfollowed you / New followers deltas.
              </p>
            )}
          </div>
        ) : (
          <ResultsDashboard
            result={result}
            remember={remember}
            onRememberChange={setRemember}
            onClearSaved={() => {
              clearSnapshot();
              setHasSaved(false);
              setRemember(false);
            }}
            onReset={reset}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}
