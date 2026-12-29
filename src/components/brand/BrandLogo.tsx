"use client";

import React from "react";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg" | "header";
  showTagline?: boolean;
  className?: string;
}

/**
 * ErasMoveL Resmi Marka Logosu (/assets/erasmovel-logo.png).
 * Şeffaf arka plan, en-boy oranı, renkler, mezuniyet kepi ve slogan
 * tüm görünüm ve boyutlarda bozulmadan korunur.
 */
export function BrandLogo({
  size = "md",
  showTagline = true,
  className = "",
}: BrandLogoProps) {
  const heightClasses =
    size === "lg"
      ? "h-32 sm:h-40"
      : size === "header"
      ? "h-28 sm:h-32"
      : size === "sm"
      ? "h-20 sm:h-24"
      : "h-24 sm:h-28";

  return (
    <span
      className={`inline-flex items-center shrink-0 select-none ${className}`}
      translate="no"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/erasmovel-logo.png"
        alt={
          showTagline
            ? "ErasMoveL — Erasmus, Move and Learn"
            : "ErasMoveL"
        }
        width={753}
        height={720}
        decoding="async"
        className={`${heightClasses} w-auto max-w-full object-contain block`}
        style={{ objectFit: "contain" }}
      />
    </span>
  );
}
