import type { Metadata } from "next";
import "./globals.css";
import ClientProvider from "./components/ClientProvider";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "KFUEIT Community",
  description: "Community platform for KFUEIT students",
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
