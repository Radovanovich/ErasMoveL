import type { Metadata } from "next";
import {
  Space_Grotesk,
  Instrument_Sans,
  Space_Mono,
} from "next/font/google";
import "./globals.css";
import { ErasMoveLProvider } from "@/context/ErasMoveLContext";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const spaceMono = Space_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
  variable: "--font-space-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ErasMoveL — Erasmus+ Proje Tasarım ve Ortaklık Stüdyosu",
    template: "%s · ErasMoveL",
  },
  description:
    "ErasMoveL ile doğrulanmış Erasmus+ çağrı kurallarına uygun proje hazırlık taslakları geliştirin, Avrupa ortak haritasında kurumlarla eşleşin ve ekibinizle birlikte çalışın.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="tr"
      className={`${spaceGrotesk.variable} ${instrumentSans.variable} ${spaceMono.variable}`}
    >
      <body>
        <ErasMoveLProvider>{children}</ErasMoveLProvider>
      </body>
    </html>
  );
}
