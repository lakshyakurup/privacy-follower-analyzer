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
    <div className="flex min-h-screen flex-col bg-white text-[#1d1d1f]">
      <Header />

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-16 sm:px-8 sm:py-24">
        {!result ? (
          <div className="space-y-16">
            <div className="mx-auto max-w-[720px] space-y-4 text-center">
              <PrivacyBadge className="sm:hidden" />
              <h2 className="text-[40px] font-semibold leading-[1.07] tracking-[-0.015em] text-[#1d1d1f] sm:text-[56px]">
                Know who follows you back.
              </h2>
              <p className="mx-auto max-w-[560px] text-[19px] leading-[1.42] tracking-[0.012em] text-[#6e6e73] sm:text-[21px]">
                Drop your Instagram export. It is read on this device.
                Nothing is uploaded.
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
                className="rounded-2xl bg-[#f5f5f7] px-5 py-4 text-[14px] leading-[1.43] text-[#1d1d1f]"
              >
                <p className="font-semibold">{error.message}</p>
                {error.details && (
                  <p className="mt-1 text-[#6e6e73]">{error.details}</p>
                )}
              </div>
            )}

            <ExportGuide />

            {hasSaved && (
              <p className="text-center text-[12px] leading-[1.3] tracking-[-0.01em] text-[#6e6e73]">
                A previous snapshot is saved on this device. New analyses will
                show who unfollowed you and who is new.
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
