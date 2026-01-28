import type { Metadata, Viewport } from "next";
import "./globals.css";
import ClientProvider from "./components/ClientProvider";
import Navbar from "@/components/Navbar";
import ServiceWorkerRegistration from "@/components/sw-register";
import PushNotificationSetup from "@/components/pwa/PushNotificationSetup";
import OfflineIndicator from "@/components/pwa/OfflineIndicator";
import InstallPrompt from "@/components/pwa/InstallPrompt";
import SyncManager from "@/components/pwa/SyncManager";
import SyncStatusIndicator from "@/components/pwa/SyncStatusIndicator";

export const metadata: Metadata = {
  title: "KFUEIT Community | Connect & Share",
  description: "The official community platform for KFUEIT students and faculty.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "KFUEIT Community",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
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
          <OfflineIndicator />
          <Navbar />
          {children}
          <ServiceWorkerRegistration />
          <PushNotificationSetup />
          <InstallPrompt />
          <SyncManager />
          <SyncStatusIndicator />
        </ClientProvider>
      </body>
    </html>
  );
}

