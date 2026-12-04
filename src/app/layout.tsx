import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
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
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#09090b] text-zinc-100">
        {children}
      </body>
    </html>
  );
}
