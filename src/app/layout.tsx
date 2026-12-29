import type { Metadata } from "next";
import {
  Plus_Jakarta_Sans,
  Inter,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { ErasMoveLProvider } from "@/context/ErasMoveLContext";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ErasMoveL — Erasmus, Move and Learn",
    template: "%s · ErasMoveL",
  },
  description:
    "ErasMoveL — Erasmus+ Proje Tasarım ve Ortaklık Stüdyosu",
  icons: {
    icon: "/assets/erasmovel-logo.png",
    shortcut: "/assets/erasmovel-logo.png",
    apple: "/assets/erasmovel-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="tr"
      className={`${plusJakartaSans.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        <ErasMoveLProvider>{children}</ErasMoveLProvider>
      </body>
    </html>
  );
}
