import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Prime Medical Center & Hospital | Palladam",
  description:
    "Compassionate, accessible, and round-the-clock healthcare in the heart of Palladam. 24/7 emergency care, in-house pharmacy, and cashless insurance facility.",
  keywords:
    "hospital Palladam, medical center Palladam, 24 hour hospital Tamil Nadu, PMCH, Prime Medical Center",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body>{children}</body>
    </html>
  );
}
