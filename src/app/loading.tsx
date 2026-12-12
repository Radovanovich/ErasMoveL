import React from "react";

export default function GlobalLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-light-surface p-6">
      <div className="w-full max-w-md bg-light-surface-container-lowest border-2 border-light-primary-container rounded-sm p-6 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-mono-sm text-light-primary font-bold">
            ERASMOVEL · YÜKLENİYOR
          </span>
          <span className="w-3 h-3 rounded-full bg-light-primary animate-pulse" />
        </div>
        <p className="text-body-md text-light-on-surface">
          Çalışma alanı ve sürümlü çağrı kuralları hazırlanıyor...
        </p>
        <div className="h-1.5 w-full rounded-full bg-light-surface-container overflow-hidden">
          <div className="h-full w-1/2 bg-light-primary rounded-full animate-pulse" />
        </div>
      </div>
    </div>
  );
}
