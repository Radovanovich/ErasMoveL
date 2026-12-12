import React from "react";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  className?: string;
}

export function BrandLogo({
  size = "md",
  showTagline = true,
  className = "",
}: BrandLogoProps) {
  const iconBoxClasses =
    size === "lg"
      ? "w-14 h-11 px-1.5"
      : size === "sm"
      ? "w-8 h-7 px-1"
      : "w-10 h-8 px-1";

  const svgClasses =
    size === "lg" ? "w-11 h-7" : size === "sm" ? "w-6 h-4" : "w-8 h-5";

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

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <div
        className={`${iconBoxClasses} rounded-sm bg-light-surface-container-low border border-light-primary-container flex items-center justify-center shrink-0`}
      >
        <svg
          viewBox="0 0 120 72"
          className={svgClasses}
          role="img"
          aria-label="ErasMoveL Kültür Köprüsü Logosu"
        >
          <path
            d="M12 56 A24 24 0 0 1 60 56"
            fill="none"
            stroke="#5B3DF5"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M60 56 A24 24 0 0 1 108 56"
            fill="none"
            stroke="#00ACC1"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M34 56 A26 26 0 0 1 86 56"
            fill="none"
            stroke="#D81B60"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <rect x="10" y="63" width="100" height="4" rx="2" fill="#5B3DF5" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`font-headline ${textClasses} font-bold tracking-tight whitespace-nowrap flex items-center`}
        >
          <span className="text-light-on-surface">Eras</span>
          <span className="text-light-primary">Move</span>
          <span
            className={`inline-flex items-center justify-center ${badgeClasses} rounded-sm bg-light-secondary text-light-on-secondary font-bold leading-none`}
          >
            L
          </span>
        </span>
        {showTagline && (
          <span className="font-label text-[10px] font-semibold tracking-wide text-light-secondary whitespace-nowrap mt-0.5">
            Erasmus ile Keşfet ve Öğren
          </span>
        )}
      </div>
    </div>
  );
}
