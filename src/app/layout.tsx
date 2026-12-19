import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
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
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className={`${inter.className} flex min-h-full flex-col bg-white text-[#111111]`}>
        {children}
      </body>
    </html>
  );
}
