import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import StoreProviderBridge from "../context/StoreProvider";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";
import CartDrawer from "../components/cart/CartDrawer";
import { Suspense } from "react";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "TechDrop — Premium Tech Marketplace", template: "%s | TechDrop" },
  description:
    "Discover premium tech products. Curated keyboards, monitors, audio gear and more.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="flex min-h-screen flex-col bg-background text-text-primary antialiased">
        <StoreProviderBridge>
          <Suspense fallback={<header className="h-28 bg-border" aria-hidden="true" />}>
            <Header />
          </Suspense>
          <main className="flex-1">{children}</main>
          <Footer />
          <CartDrawer />
        </StoreProviderBridge>
      </body>
    </html>
  );
}
