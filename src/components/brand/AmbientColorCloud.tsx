import React from "react";

interface AmbientColorCloudProps {
  intensity?: "subtle" | "rich";
  fixed?: boolean;
  variant?: "workspace" | "login";
}

interface JetTrajectoryConfig {
  id: string;
  positionClass: string;
  animClass: string;
  angleDeg: number;
  gradId: string;
  stops: { offset: string; color: string; opacity: number }[];
  wingTint: string;
  tailTint: string;
  scaleClass: string;
}

const JET_TRAJECTORIES: JetTrajectoryConfig[] = [
  {
    id: "w-to-e-climb",
    positionClass: "top-[9%] left-0",
    animClass: "animate-jet-dir-1",
    angleDeg: -8,
    gradId: "em-jet-grad-1",
    stops: [
      { offset: "0%", color: "#7C3AED", opacity: 0 },
      { offset: "35%", color: "#EC4899", opacity: 0.34 },
      { offset: "72%", color: "#F43F5E", opacity: 0.62 },
      { offset: "100%", color: "#F59E0B", opacity: 0.85 },
    ],
    wingTint: "#7033D5",
    tailTint: "#EC4899",
    scaleClass: "w-[280px] sm:w-[390px] h-16 opacity-[0.44]",
  },
  {
    id: "e-to-w-glide",
    positionClass: "top-[24%] left-0",
    animClass: "animate-jet-dir-2",
    angleDeg: 172,
    gradId: "em-jet-grad-2",
    stops: [
      { offset: "0%", color: "#06B6D4", opacity: 0 },
      { offset: "35%", color: "#10B981", opacity: 0.36 },
      { offset: "74%", color: "#84CC16", opacity: 0.56 },
      { offset: "100%", color: "#0EA5E9", opacity: 0.84 },
    ],
    wingTint: "#0D9488",
    tailTint: "#10B981",
    scaleClass: "w-[260px] sm:w-[360px] h-16 opacity-[0.40]",
  },
  {
    id: "sw-to-ne",
    positionClass: "bottom-[10%] left-0",
    animClass: "animate-jet-dir-3",
    angleDeg: -26,
    gradId: "em-jet-grad-3",
    stops: [
      { offset: "0%", color: "#1D4ED8", opacity: 0 },
      { offset: "32%", color: "#0EA5E9", opacity: 0.38 },
      { offset: "68%", color: "#7C3AED", opacity: 0.64 },
      { offset: "100%", color: "#EC4899", opacity: 0.86 },
    ],
    wingTint: "#1C4DD7",
    tailTint: "#7C3AED",
    scaleClass: "w-[300px] sm:w-[410px] h-16 opacity-[0.44]",
  },
  {
    id: "nw-to-se",
    positionClass: "top-[5%] left-0",
    animClass: "animate-jet-dir-4",
    angleDeg: 24,
    gradId: "em-jet-grad-4",
    stops: [
      { offset: "0%", color: "#F97316", opacity: 0 },
      { offset: "36%", color: "#F59E0B", opacity: 0.36 },
      { offset: "72%", color: "#FACC15", opacity: 0.54 },
      { offset: "100%", color: "#EA580C", opacity: 0.82 },
    ],
    wingTint: "#EA580C",
    tailTint: "#F59E0B",
    scaleClass: "w-[250px] sm:w-[350px] h-16 opacity-[0.38]",
  },
  {
    id: "se-to-nw",
    positionClass: "bottom-[8%] left-0",
    animClass: "animate-jet-dir-5",
    angleDeg: -154,
    gradId: "em-jet-grad-5",
    stops: [
      { offset: "0%", color: "#C026D3", opacity: 0 },
      { offset: "35%", color: "#F472B6", opacity: 0.38 },
      { offset: "72%", color: "#FB923C", opacity: 0.62 },
      { offset: "100%", color: "#B40A56", opacity: 0.86 },
    ],
    wingTint: "#B40A56",
    tailTint: "#C026D3",
    scaleClass: "w-[270px] sm:w-[375px] h-16 opacity-[0.40]",
  },
  {
    id: "ne-to-sw",
    positionClass: "top-[14%] left-0",
    animClass: "animate-jet-dir-6",
    angleDeg: 154,
    gradId: "em-jet-grad-6",
    stops: [
      { offset: "0%", color: "#0D9488", opacity: 0 },
      { offset: "35%", color: "#2DD4BF", opacity: 0.35 },
      { offset: "70%", color: "#6366F1", opacity: 0.60 },
      { offset: "100%", color: "#312E81", opacity: 0.82 },
    ],
    wingTint: "#0F766E",
    tailTint: "#6366F1",
    scaleClass: "w-[265px] sm:w-[365px] h-16 opacity-[0.38]",
  },
  {
    id: "rainbow-cruise",
    positionClass: "top-[74%] left-0",
    animClass: "animate-jet-dir-7",
    angleDeg: -4,
    gradId: "em-jet-grad-7",
    stops: [
      { offset: "0%", color: "#7C3AED", opacity: 0 },
      { offset: "22%", color: "#2563EB", opacity: 0.36 },
      { offset: "45%", color: "#10B981", opacity: 0.50 },
      { offset: "70%", color: "#F59E0B", opacity: 0.65 },
      { offset: "100%", color: "#E11D48", opacity: 0.88 },
    ],
    wingTint: "#4F46E5",
    tailTint: "#E11D48",
    scaleClass: "w-[310px] sm:w-[430px] h-16 opacity-[0.46]",
  },
  {
    id: "high-arc-rtl",
    positionClass: "top-[51%] left-0",
    animClass: "animate-jet-dir-8",
    angleDeg: 186,
    gradId: "em-jet-grad-8",
    stops: [
      { offset: "0%", color: "#4338CA", opacity: 0 },
      { offset: "36%", color: "#06B6D4", opacity: 0.34 },
      { offset: "72%", color: "#F43F5E", opacity: 0.62 },
      { offset: "100%", color: "#7033D5", opacity: 0.85 },
    ],
    wingTint: "#4338CA",
    tailTint: "#06B6D4",
    scaleClass: "w-[275px] sm:w-[385px] h-16 opacity-[0.38]",
  },
];

function RealisticJetSvg({ jet }: { jet: JetTrajectoryConfig }) {
  return (
    <div className={`em-flight-lane absolute ${jet.positionClass} ${jet.animClass}`}>
      <div style={{ transform: `rotate(${jet.angleDeg}deg)` }}>
        <svg
          viewBox="0 0 420 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={jet.scaleClass}
        >
          <defs>
            <linearGradient
              id={jet.gradId}
              x1="0"
              y1="32"
              x2="352"
              y2="32"
              gradientUnits="userSpaceOnUse"
            >
              {jet.stops.map((s) => (
                <stop
                  key={s.offset}
                  offset={s.offset}
                  stopColor={s.color}
                  stopOpacity={s.opacity}
                />
              ))}
            </linearGradient>
            <filter id={`${jet.gradId}-glow`} x="-5%" y="-40%" width="115%" height="180%">
              <feGaussianBlur stdDeviation="2.4" />
            </filter>
            <linearGradient id={`${jet.gradId}-fuselage`} x1="340" y1="26" x2="340" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#E2E8F0" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>
          </defs>

          {/* Geniş tüylü prizmatik duman/boya izi */}
          <path
            d="M 0 38 C 90 29, 200 35, 344 33 L 344 31 C 200 28, 90 24, 0 27 Z"
            fill={`url(#${jet.gradId})`}
            filter={`url(#${jet.gradId}-glow)`}
          />
          {/* Çift motor çekirdek izi (üst & alt turbofan) */}
          <path
            d="M 18 24 C 120 22, 235 26, 362 24"
            stroke={`url(#${jet.gradId})`}
            strokeWidth="2.8"
            strokeLinecap="round"
            opacity="0.86"
          />
          <path
            d="M 18 40 C 120 42, 235 38, 362 40"
            stroke={`url(#${jet.gradId})`}
            strokeWidth="2.8"
            strokeLinecap="round"
            opacity="0.86"
          />
          {/* Kanat ucu ince buhar izleri */}
          <path
            d="M 65 13 C 175 11, 275 12, 355 11"
            stroke={`url(#${jet.gradId})`}
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.52"
          />
          <path
            d="M 65 51 C 175 53, 275 52, 355 53"
            stroke={`url(#${jet.gradId})`}
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.52"
          />

          {/* Detaylı Gerçekçi Yolcu Uçağı (üstten görünüm, sağa dönük) */}
          <g transform="translate(338, 4)">
            {/* Yumuşak gölge */}
            <ellipse cx="34" cy="30" rx="22" ry="6" fill="#0F172A" opacity="0.09" />

            {/* Gerçekçi ok açılı ana kanatlar + kanatçıklar (winglets) */}
            <path
              d="M 38 25 L 18 5 L 24 4.5 L 50 25 Z"
              fill="#F1F5F9"
              stroke={jet.wingTint}
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            <path
              d="M 38 31 L 18 51 L 24 51.5 L 50 31 Z"
              fill="#E2E8F0"
              stroke={jet.wingTint}
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            {/* Winglet uç boyaları */}
            <path d="M 18 5 L 21 3 L 24 4.5 Z" fill={jet.tailTint} />
            <path d="M 18 51 L 21 53 L 24 51.5 Z" fill={jet.tailTint} />

            {/* İkiz turbofan motor kaportaları */}
            <rect x="31" y="17.5" width="11" height="4.2" rx="2.1" fill="#475569" />
            <rect x="33" y="18.3" width="6" height="1.2" rx="0.6" fill="#CBD5E1" opacity="0.8" />
            <rect x="31" y="34.3" width="11" height="4.2" rx="2.1" fill="#475569" />
            <rect x="33" y="35.1" width="6" height="1.2" rx="0.6" fill="#CBD5E1" opacity="0.8" />

            {/* Yatay kuyruk kanatçıkları */}
            <path
              d="M 12 26.5 L 3 16.5 L 7.5 16.5 L 17 26.5 Z"
              fill={jet.wingTint}
              opacity="0.88"
            />
            <path
              d="M 12 29.5 L 3 39.5 L 7.5 39.5 L 17 29.5 Z"
              fill={jet.wingTint}
              opacity="0.88"
            />

            {/* Aerodinamik gövde */}
            <path
              d="M 4 28 C 4 26.2 8 24.4 16 24.2 L 56 24.2 C 65 24.2 72 26.5 74 28 C 72 29.5 65 31.8 56 31.8 L 16 31.8 C 8 31.6 4 29.8 4 28 Z"
              fill={`url(#${jet.gradId}-fuselage)`}
              stroke="#64748B"
              strokeWidth="0.7"
            />
            {/* Gövde üstü renkli havayolu şeridi */}
            <path
              d="M 10 27.4 L 58 27.4 L 61 28 L 58 28.6 L 10 28.6 Z"
              fill={jet.tailTint}
              opacity="0.62"
            />
            {/* Kokpit camları */}
            <path
              d="M 61 25.8 C 64.5 26 67 27 67.5 28 C 67 29 64.5 30 61 30.2 C 62 29 62 27 61 25.8 Z"
              fill="#0F172A"
              opacity="0.82"
            />
            {/* Dikey kuyruk yüzgeci */}
            <path
              d="M 6 28 L 1 28 L 4 27.2 L 15 27.2 L 15 28.8 L 4 28.8 Z"
              fill={jet.tailTint}
            />
            {/* Kanat ucu seyir ışıkları (sol kırmızı, sağ yeşil) */}
            <circle cx="19" cy="5.5" r="1.4" fill="#EF4444" />
            <circle cx="19" cy="50.5" r="1.4" fill="#22C55E" />
          </g>
        </svg>
      </div>
    </div>
  );
}

/**
 * Sanatçı dokunuşlu ErasMoveL dinamik arka planı:
 * - Tepeden dökülen şeffaf prizmatik suluboya katmanları
 * - Fine-art kağıt dokusu (grain)
 * - Yavaş dönen kartografik pusula gülleri ve meridyen yayları
 * - Her yöne uçan gerçekçi yolcu uçakları ve gökkuşağı izleri
 */
export function AmbientColorCloud({
  intensity = "subtle",
  fixed = false,
  variant = "workspace",
}: AmbientColorCloudProps) {
  const positionClass = fixed ? "fixed" : "absolute";
  const isRich = intensity === "rich";

  const pourOpacityA = isRich ? "opacity-[0.36]" : "opacity-[0.26]";
  const pourOpacityB = isRich ? "opacity-[0.30]" : "opacity-[0.20]";
  const primaryOpacity = isRich ? "bg-light-primary/26" : "bg-light-primary/14";
  const secondaryOpacity = isRich ? "bg-light-secondary/22" : "bg-light-secondary/11";
  const tertiaryOpacity = isRich ? "bg-light-tertiary/22" : "bg-light-tertiary/12";
  const accentOpacity = isRich ? "bg-cyan-400/20" : "bg-cyan-400/12";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none ${positionClass} inset-0 z-0 overflow-hidden`}
    >
      {/* 1. Katman: Tepeden boya kovası dökülmüş gibi şeffaf prizmatik suluboya akışları */}
      <svg
        viewBox="0 0 1440 560"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`animate-paint-a absolute top-0 left-0 w-full h-[56vh] min-h-[350px] blur-[28px] ${pourOpacityA}`}
      >
        <defs>
          <linearGradient id="em-pour-grad-1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7033D5" stopOpacity="0.90" />
            <stop offset="22%" stopColor="#EC4899" stopOpacity="0.76" />
            <stop offset="44%" stopColor="#F97316" stopOpacity="0.62" />
            <stop offset="65%" stopColor="#10B981" stopOpacity="0.58" />
            <stop offset="84%" stopColor="#06B6D4" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#1C4DD7" stopOpacity="0.80" />
          </linearGradient>
        </defs>
        <path
          d="M0,0 L1440,0 L1440,185 C1375,270 1320,165 1260,305 C1205,425 1155,190 1085,225 C1020,255 970,415 900,325 C835,240 770,135 695,285 C625,415 560,220 490,265 C415,315 360,435 280,295 C215,180 155,345 85,245 C42,185 18,215 0,165 Z"
          fill="url(#em-pour-grad-1)"
        />
      </svg>

      <svg
        viewBox="0 0 1440 500"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`animate-paint-b absolute -top-4 left-0 w-full h-[48vh] min-h-[300px] blur-[40px] ${pourOpacityB}`}
      >
        <defs>
          <linearGradient id="em-pour-grad-2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.68" />
            <stop offset="30%" stopColor="#3B82F6" stopOpacity="0.76" />
            <stop offset="65%" stopColor="#9333EA" stopOpacity="0.80" />
            <stop offset="100%" stopColor="#F43F5E" stopOpacity="0.66" />
          </linearGradient>
        </defs>
        <path
          d="M0,0 L1440,0 L1440,125 C1385,215 1300,345 1210,185 C1130,50 1065,295 980,210 C895,130 825,375 735,220 C655,85 570,305 480,195 C395,100 325,360 245,215 C170,85 95,265 0,195 Z"
          fill="url(#em-pour-grad-2)"
        />
      </svg>

      {/* Yumuşak renk bulutları */}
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

      {/* 2. Katman: Yavaş dönen kartografik pusula gülleri ve Avrupa meridyen yayları */}
      {variant === "workspace" && (
        <>
          <svg
            viewBox="0 0 520 520"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="animate-compass-slow absolute -top-28 -right-28 w-[460px] h-[460px] sm:w-[600px] sm:h-[600px] opacity-[0.09]"
          >
            <circle cx="260" cy="260" r="240" stroke="#7033D5" strokeWidth="1" strokeDasharray="6 8" />
            <circle cx="260" cy="260" r="190" stroke="#06B6D4" strokeWidth="0.9" />
            <circle cx="260" cy="260" r="130" stroke="#B40A56" strokeWidth="0.8" strokeDasharray="3 5" />
            <line x1="260" y1="12" x2="260" y2="508" stroke="#7033D5" strokeWidth="0.7" />
            <line x1="12" y1="260" x2="508" y2="260" stroke="#7033D5" strokeWidth="0.7" />
            <line x1="84" y1="84" x2="436" y2="436" stroke="#06B6D4" strokeWidth="0.6" />
            <line x1="436" y1="84" x2="84" y2="436" stroke="#06B6D4" strokeWidth="0.6" />
            <path d="M260 18 L272 248 L502 260 L272 272 L260 502 L248 272 L18 260 L248 248 Z" stroke="#7033D5" strokeWidth="0.8" fill="none" />
          </svg>

          <svg
            viewBox="0 0 460 460"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="animate-compass-slow-reverse absolute -bottom-32 -left-28 w-[420px] h-[420px] sm:w-[560px] sm:h-[560px] opacity-[0.08]"
          >
            <circle cx="230" cy="230" r="210" stroke="#1C4DD7" strokeWidth="1" strokeDasharray="8 6" />
            <circle cx="230" cy="230" r="158" stroke="#EC4899" strokeWidth="0.8" />
            <circle cx="230" cy="230" r="102" stroke="#10B981" strokeWidth="0.8" strokeDasharray="4 6" />
            <ellipse cx="230" cy="230" rx="210" ry="86" stroke="#7033D5" strokeWidth="0.7" />
            <ellipse cx="230" cy="230" rx="86" ry="210" stroke="#06B6D4" strokeWidth="0.7" />
          </svg>

          {/* İnce fırça darbesi aurora şeritleri */}
          <svg
            viewBox="0 0 1440 900"
            preserveAspectRatio="none"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="absolute inset-0 w-full h-full opacity-[0.14]"
          >
            <path
              d="M -60 660 C 260 540, 520 790, 880 610 C 1180 460, 1340 580, 1500 470"
              stroke="url(#em-pour-grad-1)"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M -40 310 C 240 430, 590 210, 960 360 C 1220 465, 1360 340, 1500 290"
              stroke="url(#em-pour-grad-2)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="14 10"
            />
          </svg>
        </>
      )}

      {/* 3. Katman: Her yöne uçan 8 gerçekçi yolcu uçağı + gökkuşağı izleri */}
      {variant === "workspace" && (
        <div className="absolute inset-0 overflow-hidden">
          {JET_TRAJECTORIES.map((jet) => (
            <RealisticJetSvg key={jet.id} jet={jet} />
          ))}
        </div>
      )}

      {/* 4. Katman: Fine-art kağıt dokusu (gallery canvas grain) */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="absolute inset-0 w-full h-full opacity-[0.032] mix-blend-multiply"
      >
        <filter id="em-art-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.75"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#em-art-grain)" />
      </svg>

      {/* 5. Katman: Gözü yormayan şeffaf okunabilirlik tülü */}
      {variant === "workspace" && (
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/22 to-white/40" />
      )}
    </div>
  );
}
