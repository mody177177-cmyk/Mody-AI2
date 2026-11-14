import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import "./globals.css";

const siteUrl = new URL("https://mody-ai.vercel.app");
const pageTitle = "Mody AI | Free AI Chat";
const pageDescription =
  "Chat with free AI models in one focused workspace. Ask questions, explore ideas, and choose a model for your task.";

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: pageTitle,
  description: pageDescription,
  applicationName: "Mody AI",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [{ url: "/icon.png", type: "image/png", sizes: "512x512" }],
    apple: [{ url: "/icon.png", type: "image/png", sizes: "512x512" }],
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Mody AI",
    title: pageTitle,
    description: pageDescription,
    images: [
      {
        url: "/og-mody-ai.png",
        width: 1200,
        height: 630,
        alt: "Mody AI, free AI chat in one focused workspace",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: pageDescription,
    images: ["/og-mody-ai.png"],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="antialiased tracking-tight">
        {/* Ambient blobs: Modern Dark Cinema (UI/UX Pro Max) */}
        <div className="ambient-blob ambient-blob-1" aria-hidden="true" />
        <div className="ambient-blob ambient-blob-2" aria-hidden="true" />
        <div className="ambient-blob ambient-blob-3" aria-hidden="true" />
        <ThemeProvider>{children}</ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
