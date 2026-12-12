import React from "react";

interface AmbientColorCloudProps {
  intensity?: "subtle" | "rich";
  fixed?: boolean;
}

/**
 * ZIP giriş ve çalışma ekranlarındaki ayırt edici yavaş akan dinamik renk bulutu.
 * Kullanıcı etkileşimini engellemez (pointer-events-none) ve prefers-reduced-motion ayarına saygı duyar.
 */
export function AmbientColorCloud({
  intensity = "subtle",
  fixed = false,
}: AmbientColorCloudProps) {
  const positionClass = fixed ? "fixed" : "absolute";
  const primaryOpacity = intensity === "rich" ? "bg-light-primary/28" : "bg-light-primary/18";
  const secondaryOpacity = intensity === "rich" ? "bg-light-secondary/24" : "bg-light-secondary/14";
  const tertiaryOpacity = intensity === "rich" ? "bg-light-tertiary/24" : "bg-light-tertiary/14";
  const accentOpacity = intensity === "rich" ? "bg-accent/26" : "bg-accent/16";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none ${positionClass} inset-0 z-0 overflow-hidden`}
    >
      <div
        className={`animate-riot-a absolute -top-24 -left-20 w-[340px] sm:w-[460px] h-[340px] sm:h-[460px] rounded-full ${primaryOpacity} blur-3xl`}
      />
      <div
        className={`animate-riot-b absolute top-1/4 -right-24 w-[320px] sm:w-[440px] h-[320px] sm:h-[440px] rounded-full ${secondaryOpacity} blur-3xl`}
      />
      <div
        className={`animate-riot-a absolute -bottom-24 left-1/4 w-[360px] sm:w-[480px] h-[360px] sm:h-[480px] rounded-full ${tertiaryOpacity} blur-3xl`}
      />
      <div
        className={`animate-riot-b absolute bottom-1/4 left-1/3 w-[280px] sm:w-[380px] h-[280px] sm:h-[380px] rounded-full ${accentOpacity} blur-3xl`}
      />
    </div>
  );
}
