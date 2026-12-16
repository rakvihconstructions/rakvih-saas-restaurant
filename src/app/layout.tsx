import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { PosProvider } from "@/context/PosContext";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Rakvih Software — Restaurant POS & Management Software",
  description:
    "Restaurant POS and management software for billing, tables, kitchen operations, staff, inventory and owner reports.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={manrope.variable}>
      <body className="font-sans antialiased bg-white text-ink-950 selection:bg-brand-100 selection:text-brand-800">
        <PosProvider>{children}</PosProvider>
      </body>
    </html>
  );
}
