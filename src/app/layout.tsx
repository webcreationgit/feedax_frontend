import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Devanagari, Nunito } from "next/font/google";
import type { ReactNode } from "react";

import { ToastProvider } from "@/components/ui/toast";
import { LanguageProvider } from "@/lib/i18n/provider";
import { QueryProvider } from "@/lib/query/query-provider";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
  display: "swap",
});

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "FEEDAX – MERO KISAN",
    template: "%s | FEEDAX",
  },
  description:
    "Nepali-first livestock and dairy management platform for farmers, staff and administrators.",
  applicationName: "FEEDAX – MERO KISAN",
};

export const viewport: Viewport = {
  themeColor: "#1b5733",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="ne"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${devanagari.variable} ${nunito.variable}`}
    >
      <body className="min-h-dvh bg-cream font-sans text-ink antialiased">
        <LanguageProvider>
          <QueryProvider>
            <ToastProvider>{children}</ToastProvider>
          </QueryProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
