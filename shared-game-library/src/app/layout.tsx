import type { Metadata } from "next";
import { Mountains_of_Christmas, Nunito } from "next/font/google";

import { AppHeader } from "@/components/app-header";
import { Providers } from "@/components/providers";
import { Snowfall } from "@/components/snowfall";

import "./globals.css";

const nunito = Nunito({
  subsets: ["latin", "vietnamese"],
  variable: "--font-nunito",
  display: "swap",
});

const xmas = Mountains_of_Christmas({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-xmas",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Shared Game Library · Holiday Edition",
  description: "A shared game and download library for friends, with a little holiday cheer.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${nunito.variable} ${xmas.variable}`}>
      <body>
        <Providers>
          <Snowfall />
          <AppHeader />
          <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            {children}
          </main>
          <footer className="mx-auto max-w-7xl px-4 pb-10 pt-4 text-center text-sm text-muted-foreground sm:px-6 lg:px-8">
            <span className="font-display text-lg text-berry">Happy holidays &amp; happy gaming!</span>
            <span aria-hidden="true"> 🎁🎮🎄</span>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
