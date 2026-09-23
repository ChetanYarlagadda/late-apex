import type { Metadata } from "next";
import { Barlow, Barlow_Condensed, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/ui/Nav";

const body = Barlow({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const display = Barlow_Condensed({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Late Apex — learn to race",
  description:
    "An interactive racing academy: racing lines, braking, vehicle dynamics, engines and aero — with 3D simulators and a Nürburgring lap explorer.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${body.variable} ${display.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="ground min-h-full flex flex-col">
        <Nav />
        <div className="flex-1">{children}</div>
        <footer className="border-t border-line mt-24">
          <div className="mx-auto max-w-6xl px-5 py-8 text-sm text-fg-faint flex flex-wrap gap-4 justify-between">
            <span>Late Apex · a personal racing academy</span>
            <span className="font-mono">v0.1 · built for Assetto Corsa drivers</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
