import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ThreeDEffects from "../components/ThreeDEffects";
import { ThemeProvider } from "../components/ThemeProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "SalePop — Automated Price Tracking & Deal Discovery",
  description: "SalePop monitors product prices around the clock and alerts you the moment they drop below your target. Created by Maryam Fatima.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <ThreeDEffects />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
