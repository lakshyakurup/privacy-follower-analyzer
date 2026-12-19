import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Privacy Follower Analyzer",
  description:
    "Privacy-first, 100% client-side Instagram follower & relationship analyzer. Zero data leaves your browser.",
  keywords: [
    "instagram",
    "followers",
    "privacy",
    "client-side",
    "analyzer",
    "mutuals",
  ],
  authors: [{ name: "Lakshya Kurup" }],
  openGraph: {
    title: "Privacy Follower Analyzer",
    description:
      "100% client-side Instagram relationship insights. Your data never leaves your device.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-white text-[#1d1d1f]">
        {children}
      </body>
    </html>
  );
}
