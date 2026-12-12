"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-light-surface p-6">
      <article className="w-full max-w-lg bg-light-surface-container-lowest border-2 border-light-error rounded-sm p-6 flex flex-col gap-4">
        <div className="flex items-center gap-2 text-light-error">
          <AlertTriangle className="w-5 h-5" />
          <span className="font-mono text-mono-sm uppercase font-bold">
            Beklenmeyen Uygulama Hatası
          </span>
        </div>
        <h1 className="font-headline text-headline-md text-light-on-surface">
          Sayfa yüklenirken bir sorun oluştu
        </h1>
        <p className="text-body-sm text-light-on-surface-variant">
          Yerel taslak verileriniz korunmaktadır. Sayfayı yeniden yüklemeyi deneyebilir veya Proje Stüdyosuna dönebilirsiniz.
        </p>
        {error?.message && (
          <pre className="p-2.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm overflow-x-auto">
            {error.message}
          </pre>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-light-primary text-light-on-primary font-label text-label-md"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Tekrar Dene</span>
          </button>
          <Link
            href="/studyo"
            className="px-4 py-2 rounded-sm border border-light-outline-variant font-label text-label-md"
          >
            Proje Stüdyosuna Dön
          </Link>
        </div>
      </article>
    </div>
  );
}
