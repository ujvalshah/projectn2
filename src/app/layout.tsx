import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Nuggets - High-Signal Knowledge Curation",
    template: "%s | Nuggets",
  },
  description:
    "A high-signal knowledge curation platform for Finance, Tech, and Geopolitics. Capture, organize, and broadcast valuable insights.",
  keywords: ["finance", "tech", "geopolitics", "knowledge", "curation", "insights"],
  authors: [{ name: "Nuggets" }],
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Nuggets",
    title: "Nuggets - High-Signal Knowledge Curation",
    description:
      "A high-signal knowledge curation platform for Finance, Tech, and Geopolitics.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Nuggets - High-Signal Knowledge Curation",
    description:
      "A high-signal knowledge curation platform for Finance, Tech, and Geopolitics.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}
        suppressHydrationWarning
      >
        <Providers>{children}</Providers>
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
