import type { Metadata } from "next";
import "./globals.css";
import ClientProvider from "./components/ClientProvider";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "KFUEIT Community | Connect & Share",
  description: "The official community platform for KFUEIT students and faculty.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <ClientProvider>
          <Navbar />
          {children}
        </ClientProvider>
      </body>
    </html>
  );
}
