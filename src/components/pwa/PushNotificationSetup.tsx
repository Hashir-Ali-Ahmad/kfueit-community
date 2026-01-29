"use client";

import { useState, useEffect } from "react";
import { pushManager } from "@/lib/pwa/push-manager";

export default function PushNotificationSetup() {
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    // Check if push notifications are supported
    if (!pushManager.isSupported()) {
      return;
    }

    // Get current permission status
    const currentPermission = pushManager.getPermissionStatus();
    setPermission(currentPermission);

    // Check if already subscribed
    pushManager.getSubscription().then((sub) => {
      setIsSubscribed(!!sub);
    });

    // Show prompt if permission is default and not dismissed before
    const dismissed = localStorage.getItem("push-prompt-dismissed");
    if (currentPermission === "default" && !dismissed) {
      // Show after 30 seconds of interaction
      setTimeout(() => setShowPrompt(true), 30000);
    }
  }, []);

  const handleEnable = async () => {
    setIsLoading(true);
    try {
      // Request permission
      const perm = await pushManager.requestPermission();
      setPermission(perm);

      if (perm === "granted") {
        // Subscribe to push
        const subscription = await pushManager.subscribeToPush();
        setIsSubscribed(!!subscription);
        setShowPrompt(false);
      }
    } catch (error) {
      console.error("Failed to enable push notifications:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem("push-prompt-dismissed", "true");
  };

  if (!pushManager.isSupported()) {
    return null;
  }

  // Don't show if already subscribed or permission denied
  if (isSubscribed || permission === "denied") {
    return null;
  }

  // Show prompt banner
  if (showPrompt && permission === "default") {
    return (
      <div className="fixed bottom-0 left-0 right-0 z-50 p-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg animate-slide-up">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex-1">
            <h3 className="font-semibold text-lg">Stay Updated! 🔔</h3>
            <p className="text-sm opacity-90">
              Get notifications for replies, approvals, and announcements - even when the app is
              closed
            </p>
          </div>
          <div className="flex gap-2 ml-4">
            <button
              onClick={handleDismiss}
              className="px-4 py-2 cursor-pointer text-sm bg-white/20 hover:bg-white/30 rounded-lg transition"
            >
              Not Now
            </button>
            <button
              onClick={handleEnable}
              disabled={isLoading}
              className="px-4 py-2 cursor-pointer text-sm bg-white text-blue-600 hover:bg-gray-100 rounded-lg font-semibold transition disabled:opacity-50"
            >
              {isLoading ? "Enabling..." : "Enable"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Show compact enable button in header/settings
  if (permission === "default") {
    return (
      <button
        onClick={handleEnable}
        disabled={isLoading}
        className="flex items-center gap-2 px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
      >
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
        {isLoading ? "Enabling..." : "Enable Notifications"}
      </button>
    );
  }

  return null;
}
