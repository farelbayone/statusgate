import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";
import RegisterSW from "@/components/RegisterSW";

const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const viewport = { themeColor: "#0b1120" };

export const metadata: Metadata = {
  title: "StatusGate: API Flow Challenge",
  description: "Game edukatif HTTP status code. Jadilah API Gateway: seret setiap request ke status code yang tepat sebelum timeout.",
  authors: [{ name: "Farel Bayone Meijabar", url: "https://github.com/farelbayone" }],
  openGraph: { title: "StatusGate: API Flow Challenge", description: "Seret request ke HTTP status code yang tepat sebelum timeout.", type: "website" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${mono.variable}`}>
      <body>{children}<RegisterSW /></body>
    </html>
  );
}
