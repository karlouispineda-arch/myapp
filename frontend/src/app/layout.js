
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import RegisterSW from "./RegisterSW";
import PWAInstallPrompter from "./PWAInstallPrompter";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Day 6 - Next.js and NestJS Integration Example",
  description:
    "This is a simple example of integrating a Next.js frontend with a NestJS backend.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-100 font-sans text-slate-900 antialiased">
        <header className="bg-red-800 p-4 text-center text-2xl font-bold text-white">
          <span
            className="text-3xl"
            style={{
              color: "transparent",
              WebkitTextStroke: "1px white",
            }}
          >
            A
          </span>
          <span className="rounded px-2 py-1">vasia</span>
        </header>

        <RegisterSW />
        <PWAInstallPrompter />

        {children}
      </body>
    </html>
  );
}
