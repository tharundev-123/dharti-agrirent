import type { Metadata } from "next";
import "./globals.css";
import { DhartiProvider } from "@/components/DhartiProvider";
import { ToastHost } from "@/components/ToastHost";

export const metadata: Metadata = {
  title: "Dharti Rentale Ai — Smart Machinery, Smarter Farming",
  description:
    "Unified bilingual farm machinery rental platform for Indore's 40 villages: smart scheduling, offline field logs, small tool deposits, maintenance, and 0% GST billing.",
  icons: {
    icon: "/images/dharti-logo.png?v=2",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Sora:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased dharti-app-bg text-[#101C2C]">
        <DhartiProvider>
          {children}
          <ToastHost />
        </DhartiProvider>
      </body>
    </html>
  );
}
