import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VoltPark City — Smart Parking & EV Charging Finder",
  description:
    "City-wide smart parking and EV charging platform with live availability, dynamic pricing, charger specs, turn-by-turn navigation, instant reservations, and digital payments.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}
