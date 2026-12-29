import React from "react";

interface ActionPinIconProps {
  color: string;
  size?: number;
  className?: string;
}

/**
 * Erasmus+ eylem kodlarına göre renklendirilmiş damla (teardrop) harita iğnesi.
 */
export function ActionPinIcon({
  color,
  size = 16,
  className = "",
}: ActionPinIconProps) {
  const height = Math.round((size * 26) / 20);
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 20 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path
        d="M10 25C10 25 2 16.4 2 10C2 5.58172 5.58172 2 10 2C14.4183 2 18 5.58172 18 10C18 16.4 10 25 10 25Z"
        fill={color}
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="9.5" r="2.6" fill="#FFFFFF" fillOpacity="0.9" />
    </svg>
  );
}
