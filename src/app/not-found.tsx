import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-light-surface p-6">
      <article className="w-full max-w-lg bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-6 flex flex-col gap-4">
        <BrandLogo size="md" />
        <div className="flex flex-col gap-1 pt-2 border-t border-light-outline-variant">
          <span className="font-mono text-mono-sm text-light-secondary">
            404 · SAYFA BULUNAMADI
          </span>
          <h1 className="font-headline text-headline-md text-light-on-surface">
            Aradığınız çalışma sayfası mevcut değil veya taşındı
          </h1>
          <p className="text-body-sm text-light-on-surface-variant">
            Avrupa ortak haritasına veya Proje Stüdyosuna aşağıdaki bağlantılarla dönebilirsiniz.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/studyo"
            className="px-4 py-2 rounded-sm bg-light-primary text-light-on-primary font-label text-label-md"
          >
            Proje Stüdyosunu Aç
          </Link>
          <Link
            href="/harita"
            className="px-4 py-2 rounded-sm border border-light-primary text-light-primary font-label text-label-md"
          >
            Avrupa Haritası
          </Link>
        </div>
      </article>
    </div>
  );
}
