import type { Metadata } from "next";
import { Inter, Instrument_Serif } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["italic", "normal"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://1wan-studio-olive.vercel.app"),
  title: "Solène — Resort 2027 lookbook",
  description:
    "A runway lookbook: the looks stand in depth and step forward one by one, and each sells as a set. Built from the SmartDuke Studio prompt.",
  openGraph: {
    title: "Solène — Resort 2027 lookbook",
    description: "One wardrobe. Five moods. Pick a look and watch the model change.",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
