"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";

const ERASMUS_CITIES = [
  "İstanbul",
  "Roma",
  "Barselona",
  "Berlin",
  "Paris",
  "Prag",
  "Viyana",
  "Lizbon",
  "Varşova",
  "Helsinki",
  "Amsterdam",
  "Atina",
  "Bologna",
  "Krakow",
  "Sevilla",
  "Floransa",
  "Brüksel",
  "Dublin",
  "Budapeşte",
  "Oslo",
  "Porto",
  "Selanik",
  "Lyon",
  "Diyarbakır",
];

const DEFAULT_CITIES = ["İstanbul", "Roma", "Barselona", "Prag", "Helsinki"];

function pickFiveRandomCities(): string[] {
  const pool = [...ERASMUS_CITIES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 5);
}

const FOOT_NODES = [
  { x: 66, color: "#6D4AFF", bg: "#F3EEFF", delayMs: 280 },
  { x: 128, color: "#C8105C", bg: "#FFF0F6", delayMs: 1120 },
  { x: 230, color: "#00899A", bg: "#ECFEFF", delayMs: 1920 },
  { x: 332, color: "#FF5A1F", bg: "#FFF4ED", delayMs: 2640 },
  { x: 394, color: "#0097A7", bg: "#E6FFFA", delayMs: 3250 },
];

type AnimStage = "arches" | "settle" | "wordmark" | "complete";

/**
 * Merkezî Hareketli ErasMoveL Hero Logosu:
 * 1. Üç iç içe yarım daire kemer çizilirken ayaklarının değdiği noktaya
 *    rastgele 5 Erasmus+ şehri halka dalgası eşliğinde yerleşir.
 * 2. Şehirler ufuk çizgisine süzülüp erir, logo orijinal hâline kavuşur.
 * 3. ErasMoveL + kep + "Erasmus, Move and Learn" yazısı soldan akarak gelir.
 * Tıklandığında yeni 5 rastgele Erasmus+ şehriyle tekrar oynatılır.
 */
export function AnimatedHeroLogo({
  variant = "hero",
  onNavigateHome,
}: {
  variant?: "hero" | "header";
  onNavigateHome?: () => void;
}) {
  const isHeader = variant === "header";
  const router = useRouter();
  const [cities, setCities] = useState<string[]>(DEFAULT_CITIES);
  const [cycle, setCycle] = useState(0);
  const [stage, setStage] = useState<AnimStage>("arches");
  const [reducedMotion, setReducedMotion] = useState(false);

  const replay = useCallback(() => {
    setCities(pickFiveRandomCities());
    setStage("arches");
    setCycle((c) => c + 1);
  }, []);

  const handleClick = useCallback(() => {
    if (!reducedMotion) {
      replay();
    }
    if (isHeader) {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("erasmovel:go-studio-home"));
      }
      onNavigateHome?.();
      router.push("/studyo");
      return;
    }
    if (onNavigateHome) {
      onNavigateHome();
    }
  }, [reducedMotion, replay, isHeader, onNavigateHome, router]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // İstemcide ilk yüklemede ve her yeni döngüde rastgele 5 Erasmus+ şehri seç
  useEffect(() => {
    if (reducedMotion) return;
    if (cycle === 0) {
      setCities(pickFiveRandomCities());
    }
    setStage("arches");

    const tSettle = window.setTimeout(() => setStage("settle"), 3900);
    const tWordmark = window.setTimeout(() => setStage("wordmark"), 4650);
    const tComplete = window.setTimeout(() => setStage("complete"), 5550);
    const tLoop = window.setTimeout(() => {
      setCities(pickFiveRandomCities());
      setCycle((c) => c + 1);
    }, 12200);

    return () => {
      window.clearTimeout(tSettle);
      window.clearTimeout(tWordmark);
      window.clearTimeout(tComplete);
      window.clearTimeout(tLoop);
    };
  }, [cycle, reducedMotion]);

  if (reducedMotion) {
    if (isHeader || onNavigateHome) {
      return (
        <button
          type="button"
          onClick={handleClick}
          title="Ana Sayfaya Dön — ErasMoveL"
          aria-label="Ana Sayfaya Dön — ErasMoveL"
          className={`flex items-center ${
            isHeader ? "justify-start shrink-0" : "justify-center"
          } rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary cursor-pointer bg-transparent border-0`}
          translate="no"
        >
          <BrandLogo size={isHeader ? "sm" : "lg"} showTagline={true} />
        </button>
      );
    }
    return (
      <div className="flex justify-center py-2">
        <BrandLogo size="lg" showTagline={true} />
      </div>
    );
  }

  const showCities = stage === "arches";
  const showHorizonBar = stage === "settle" || stage === "wordmark" || stage === "complete";
  const showWordmark = stage === "wordmark" || stage === "complete";

  return (
    <button
      type="button"
      onClick={handleClick}
      title={
        isHeader
          ? "Ana Sayfaya Dön — ErasMoveL"
          : "Animasyonu yeni Erasmus+ şehirleriyle tekrar oynat"
      }
      aria-label={
        isHeader
          ? "Ana Sayfaya Dön — ErasMoveL"
          : "ErasMoveL — Erasmus, Move and Learn"
      }
      className={`group relative flex flex-col items-center justify-center rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary cursor-pointer bg-transparent border-0 ${
        isHeader
          ? "shrink-0 w-[138px] min-[400px]:w-[154px] sm:w-[196px] lg:w-[210px] xl:w-[234px] py-0.5 px-0.5"
          : "mx-auto w-full max-w-[400px] sm:max-w-[460px] p-1"
      }`}
      translate="no"
    >
      {/* Üst Animasyonlu Kemerler ve Şehir Ayak İzleri */}
      <div key={`arch-${cycle}`} className="relative w-full">
        <svg
          viewBox="0 0 460 198"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-auto block overflow-visible"
        >
          <defs>
            <linearGradient id="em-hero-arch-violet" x1="66" y1="152" x2="230" y2="70" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6D4AFF" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
            <linearGradient id="em-hero-arch-crimson" x1="128" y1="152" x2="332" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#C8105C" />
              <stop offset="52%" stopColor="#E92652" />
              <stop offset="100%" stopColor="#FF5A1F" />
            </linearGradient>
            <linearGradient id="em-hero-arch-teal" x1="230" y1="152" x2="394" y2="70" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#00899A" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
            <linearGradient id="em-hero-bar-grad" x1="48" y1="168" x2="412" y2="168" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6D4AFF" />
              <stop offset="48%" stopColor="#D11D6D" />
              <stop offset="100%" stopColor="#0097A7" />
            </linearGradient>
          </defs>

          {/* Turuncu 4 Köşeli Yıldız (Kutup Yıldızı) */}
          <g
            transform="translate(230, 26)"
            className="em-hero-star"
          >
            <path
              d="M0 -18 L4.6 -4.6 L18 0 L4.6 4.6 L0 18 L-4.6 4.6 L-18 0 L-4.6 -4.6 Z"
              fill="#FF6210"
            />
          </g>

          {/* Sol Mor Kemer (Foot 1 -> Foot 3) */}
          <path
            d="M 66 152 A 82 82 0 0 1 230 152"
            stroke="url(#em-hero-arch-violet)"
            strokeWidth="17"
            strokeLinecap="round"
            pathLength={100}
            className="em-hero-arch em-hero-arch-1"
          />

          {/* Sağ Turkuaz Kemer (Foot 3 -> Foot 5) */}
          <path
            d="M 230 152 A 82 82 0 0 1 394 152"
            stroke="url(#em-hero-arch-teal)"
            strokeWidth="17"
            strokeLinecap="round"
            pathLength={100}
            className="em-hero-arch em-hero-arch-3"
          />

          {/* Orta Büyük Bordo-Turuncu Kemer (Foot 2 -> Foot 4) */}
          <path
            d="M 128 152 A 102 102 0 0 1 332 152"
            stroke="#FFFFFF"
            strokeWidth="23"
            strokeLinecap="round"
            pathLength={100}
            className="em-hero-arch em-hero-arch-2"
          />
          <path
            d="M 128 152 A 102 102 0 0 1 332 152"
            stroke="url(#em-hero-arch-crimson)"
            strokeWidth="17"
            strokeLinecap="round"
            pathLength={100}
            className="em-hero-arch em-hero-arch-2"
          />

          {/* 5 Ayak Noktası + Konma Dalgası */}
          {FOOT_NODES.map((node, idx) => (
            <g key={node.x} transform={`translate(${node.x}, 152)`}>
              <circle
                r="10"
                fill="none"
                stroke={node.color}
                strokeWidth="2.4"
                style={{ animationDelay: `${node.delayMs}ms` }}
                className="em-hero-ripple"
              />
              <circle
                r="11"
                fill="#FFFFFF"
                style={{ animationDelay: `${node.delayMs}ms` }}
                className="em-hero-dot"
              />
              <circle
                r="7.4"
                fill={node.color}
                style={{ animationDelay: `${node.delayMs}ms` }}
                className="em-hero-dot"
              />
              {/* Kemer ayakları konduğu noktaya yazılan rastgele Erasmus+ şehir etiketi */}
              <g
                transform={`translate(0, ${idx % 2 === 0 ? 31 : 17})`}
                style={{
                  opacity: showCities ? 1 : 0,
                  transform: showCities
                    ? `translate(0px, ${idx % 2 === 0 ? 33 : 21}px) scale(1)`
                    : `translate(0px, 12px) scale(0.65)`,
                  transition: `opacity 480ms ease ${showCities ? node.delayMs : 0}ms, transform 560ms cubic-bezier(0.22, 1, 0.36, 1) ${showCities ? node.delayMs : 0}ms`,
                }}
              >
                <rect
                  x="-42"
                  y="-11"
                  width="84"
                  height="20"
                  rx="10"
                  fill={node.bg}
                  stroke={node.color}
                  strokeWidth="1.2"
                />
                <text
                  x="0"
                  y="3"
                  textAnchor="middle"
                  fontSize={isHeader ? "11.5" : "10.2"}
                  fontWeight="700"
                  fontFamily="var(--font-space-grotesk), sans-serif"
                  fill={node.color}
                >
                  {cities[idx] || DEFAULT_CITIES[idx]}
                </text>
              </g>
            </g>
          ))}

          {/* Orijinal Alt Gradient Ufuk Çizgisi */}
          <rect
            x="48"
            y="168"
            width="364"
            height="10"
            rx="5"
            fill="url(#em-hero-bar-grad)"
            className={showHorizonBar ? "em-hero-bar-visible" : "em-hero-bar-hidden"}
          />
        </svg>
      </div>

      {/* Soldan kayarak yerleşen ErasMoveL + Mezuniyet Kepi + Kırmızı Slogan */}
      <div
        style={{
          opacity: showWordmark ? 1 : 0,
          transform: showWordmark
            ? "translate3d(0, 0, 0)"
            : `translate3d(${isHeader ? "-54px" : "-96px"}, 0, 0)`,
          transition:
            "opacity 650ms cubic-bezier(0.22, 1, 0.36, 1), transform 780ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className={`w-full flex flex-col items-center justify-center ${
          isHeader ? "-mt-1.5 sm:-mt-2" : "-mt-3 sm:-mt-4"
        }`}
      >
        <div
          className={`relative inline-flex items-center justify-center whitespace-nowrap font-headline font-extrabold tracking-tight leading-none ${
            isHeader
              ? "text-[17.5px] min-[400px]:text-[19.5px] sm:text-[23px] xl:text-[25px]"
              : "text-[40px] sm:text-[52px]"
          }`}
        >
          <span className="text-[#262335]">Eras</span>
          <span className="text-[#7033D5]">Move</span>
          <span
            className={`relative ml-0.5 inline-flex items-center justify-center bg-gradient-to-br from-[#B40A56] to-[#900043] border-[#6D4AFF] text-white shadow-md ${
              isHeader
                ? "w-[19px] h-[19px] min-[400px]:w-[21px] min-[400px]:h-[21px] sm:w-[25px] sm:h-[25px] xl:w-[27px] xl:h-[27px] rounded-[5px] sm:rounded-[6px] border-[1.5px]"
                : "ml-1 w-[42px] h-[42px] sm:w-[54px] sm:h-[54px] rounded-[10px] border-[2px]"
            }`}
          >
            <span
              className={`font-extrabold leading-none ${
                isHeader
                  ? "text-[13.5px] min-[400px]:text-[15px] sm:text-[17.5px] xl:text-[19px]"
                  : "text-[30px] sm:text-[38px]"
              }`}
            >
              L
            </span>
            {/* Mezuniyet Kepi (SVG) */}
            <svg
              viewBox="0 0 64 42"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className={`absolute rotate-[12deg] drop-shadow-sm ${
                isHeader
                  ? "-top-2 -right-2 w-5 h-3.5 sm:-top-2.5 sm:-right-2.5 sm:w-6 sm:h-4 xl:-top-3 xl:-right-3 xl:w-7 xl:h-5"
                  : "-top-4 -right-4 sm:-top-5 sm:-right-5 w-10 h-7 sm:w-12 sm:h-8"
              }`}
            >
              <polygon
                points="32,4 60,16 32,28 4,16"
                fill="#1E3A5F"
                stroke="#0F2340"
                strokeWidth="1.5"
              />
              <path
                d="M17 22 V31 C22 36 42 36 47 31 V22 L32 28 Z"
                fill="#152B47"
              />
              <path
                d="M52 19 V34"
                stroke="#F59E0B"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <circle cx="52" cy="36" r="2.8" fill="#F59E0B" />
            </svg>
          </span>
        </div>
        <span
          className={`whitespace-nowrap font-headline font-extrabold tracking-tight text-[#DC2626] leading-none ${
            isHeader
              ? "mt-0.5 text-[9px] min-[400px]:text-[9.8px] sm:text-[11px] xl:text-[12px]"
              : "mt-1 text-[19px] sm:text-[25px]"
          }`}
        >
          Erasmus, Move and Learn
        </span>
      </div>
    </button>
  );
}
