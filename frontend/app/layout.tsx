import type { Metadata } from "next";

import { Providers } from "@/components/layout/Providers";

import "./globals.css";

export const metadata: Metadata = {
  title: "SmartVeg — Smart Vegetable Waste Management",
  description:
    "AI-driven smart vegetable waste collection and resource recovery management system for markets, collection vehicles and processing facilities.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
