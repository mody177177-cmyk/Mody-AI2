import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "MODY AI — Your AI Assistant",
  description: "Your AI Assistant",
  icons: {
    icon: [
      {
        url: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='8' fill='black'/><text x='16' y='22' text-anchor='middle' font-size='18' font-weight='bold' fill='white' font-family='Inter,sans-serif'>M</text></svg>",
        type: "image/svg+xml",
      },
    ],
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
