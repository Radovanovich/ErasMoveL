"use client";

import React, { useId } from "react";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  className?: string;
}

/**
 * ErasMoveL Resmi Marka Logosu (Kültür Köprüsü).
 * Logo üzerindeki marka metni ve slogan ("ErasMoveL" · "Erasmus, Move and Learn")
 * tüm dillerde sabit kalır, çevrilmez.
 */
export function BrandLogo({
  size = "md",
  showTagline = true,
  className = "",
}: BrandLogoProps) {
  const uid = useId().replace(/:/g, "");
  const gradArch1 = `bridgeArch1_${uid}`;
  const gradArch2 = `bridgeArch2_${uid}`;
  const gradArch3 = `bridgeArch3_${uid}`;
  const gradBase = `bridgeBase_${uid}`;

  const iconBoxClasses =
    size === "lg"
      ? "w-16 h-11 px-1.5"
      : size === "sm"
      ? "w-9 h-7 px-1"
      : "w-11 h-8 px-1";

  const svgClasses =
    size === "lg" ? "w-14 h-9" : size === "sm" ? "w-7 h-5" : "w-9 h-6";

  const textClasses =
    size === "lg"
      ? "text-2xl sm:text-3xl"
      : size === "sm"
      ? "text-title-md"
      : "text-title-lg";

  const badgeClasses =
    size === "lg"
      ? "ml-1.5 px-2 py-0.5 text-base"
      : size === "sm"
      ? "ml-1 px-1 py-0.5 text-xs"
      : "ml-1 px-1.5 py-0.5 text-sm";

  const taglineClasses =
    size === "lg"
      ? "text-xs sm:text-sm"
      : size === "sm"
      ? "text-[9px]"
      : "text-[10px]";

  return (
    <div
      className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}
      translate="no"
    >
      <div
        className={`${iconBoxClasses} rounded-sm bg-light-surface-container-low border border-light-primary-container flex items-center justify-center shrink-0`}
      >
        <svg
          viewBox="0 0 280 156"
          className={svgClasses}
          role="img"
          aria-label="ErasMoveL Kültür Köprüsü Resmi Logosu"
        >
          <defs>
            <linearGradient id={gradArch1} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#5B3DF5" />
              <stop offset="100%" stopColor="#8C6EFF" />
            </linearGradient>
            <linearGradient id={gradArch2} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#C2185B" />
              <stop offset="55%" stopColor="#E91E63" />
              <stop offset="100%" stopColor="#FF6D00" />
            </linearGradient>
            <linearGradient id={gradArch3} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0097A7" />
              <stop offset="100%" stopColor="#00ACC1" />
            </linearGradient>
            <linearGradient id={gradBase} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#5B3DF5" />
              <stop offset="50%" stopColor="#D81B60" />
              <stop offset="100%" stopColor="#00ACC1" />
            </linearGradient>
          </defs>

          {/* Keystone Energy Spark */}
          <path
            d="M140 10 L143.5 20 L153.5 23.5 L143.5 27 L140 37 L136.5 27 L126.5 23.5 L136.5 20 Z"
            fill="#FF6D00"
          />

          {/* Left Culture Arch (Purple) */}
          <path
            d="M28 118 A56 56 0 0 1 140 118"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="18"
            strokeLinecap="round"
          />
          <path
            d="M28 118 A56 56 0 0 1 140 118"
            fill="none"
            stroke={`url(#${gradArch1})`}
            strokeWidth="12"
            strokeLinecap="round"
          />

          {/* Right Culture Arch (Teal) */}
          <path
            d="M140 118 A56 56 0 0 1 252 118"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="18"
            strokeLinecap="round"
          />
          <path
            d="M140 118 A56 56 0 0 1 252 118"
            fill="none"
            stroke={`url(#${gradArch3})`}
            strokeWidth="12"
            strokeLinecap="round"
          />

          {/* Center Connecting Keystone Arch (Magenta/Coral) */}
          <path
            d="M78 118 A62 62 0 0 1 202 118"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="20"
            strokeLinecap="round"
          />
          <path
            d="M78 118 A62 62 0 0 1 202 118"
            fill="none"
            stroke={`url(#${gradArch2})`}
            strokeWidth="13"
            strokeLinecap="round"
          />

          {/* Unified Horizon Baseline */}
          <rect
            x="20"
            y="130"
            width="240"
            height="6"
            rx="3"
            fill={`url(#${gradBase})`}
          />

          {/* Anchor Nodes */}
          <circle cx="28" cy="118" r="6" fill="#5B3DF5" stroke="#FFFFFF" strokeWidth="2.5" />
          <circle cx="78" cy="118" r="6" fill="#D81B60" stroke="#FFFFFF" strokeWidth="2.5" />
          <circle cx="202" cy="118" r="6" fill="#FF6D00" stroke="#FFFFFF" strokeWidth="2.5" />
          <circle cx="252" cy="118" r="6" fill="#00ACC1" stroke="#FFFFFF" strokeWidth="2.5" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`font-headline ${textClasses} font-bold tracking-tight whitespace-nowrap flex items-center`}
        >
          <span className="text-light-on-surface">Eras</span>
          <span className="text-light-primary">Move</span>
          <span
            className={`inline-flex items-center justify-center ${badgeClasses} rounded-sm bg-light-secondary text-light-on-secondary font-bold border border-light-tertiary/60 leading-none`}
          >
            L
          </span>
        </span>
        {showTagline && (
          <span
            className={`font-headline ${taglineClasses} font-bold tracking-wide text-red-600 whitespace-nowrap mt-0.5`}
          >
            Erasmus, Move and Learn
          </span>
        )}
      </div>
    </div>
  );
}
