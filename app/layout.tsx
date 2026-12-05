import type { Metadata } from "next";
import { connection } from "next/server";
import "./globals.css";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";

export const metadata: Metadata = {
  title: { default: "TechDrop — Pakistan's Tech Marketplace", template: "%s | TechDrop" },
  description: "Buy and sell phones, computers, components and other tech in Pakistan.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await connection();

  return (
    <html lang="en-PK">
      <body className="flex min-h-screen flex-col bg-background text-text-primary antialiased">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
