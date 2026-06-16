import type { Metadata } from "next";
// Use the locally-bundled Geist fonts instead of next/font/google so the
// production build doesn't need to reach Google Fonts (which fails in the
// network-isolated Docker build).
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "PhysioTrack",
  description: "Health monitoring dashboard for managers and their teams.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
