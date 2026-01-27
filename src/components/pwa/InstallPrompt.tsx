"use client";

import { useState, useEffect } from "react";

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    // Check if prompt was dismissed
    const dismissed = localStorage.getItem("install-prompt-dismissed");
    if (dismissed) return;

    // Listen for beforeinstallprompt event
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      
      // Show prompt after 30 seconds of interaction
      setTimeout(() => {
        setShowPrompt(true);
      }, 30000);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // Listen for app installed event
    window.addEventListener("appinstalled", () => {
      console.log("[PWA] App installed successfully");
      setShowPrompt(false);
      setDeferredPrompt(null);
    });

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    // Show the install prompt
    deferredPrompt.prompt();

    // Wait for the user's response
    const { outcome } = await deferredPrompt.userChoice;

    console.log(`[PWA] User response: ${outcome}`);

    // Clear the deferred prompt
    setDeferredPrompt(null);
    setShowPrompt(false);

    if (outcome === "accepted") {
      localStorage.setItem("install-prompt-dismissed", "accepted");
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem("install-prompt-dismissed", "dismissed");
  };

  if (!showPrompt || !deferredPrompt) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg animate-slide-up">
      <div className="container mx-auto max-w-2xl">
        <div className="flex items-start gap-4">
          {/* App Icon */}
          <div className="flex-shrink-0">
            <div className="w-16 h-16 bg-white rounded-xl flex items-center justify-center shadow-lg p-2">
              <img 
                src="/icon.svg" 
                alt="KFUEIT Community" 
                className="w-full h-full"
              />
            </div>
          </div>

          {/* Content */}
          <div className="flex-1">
            <h3 className="font-bold text-lg">Install KFUEIT Community</h3>
            <p className="text-sm opacity-90 mt-1">
              Add to your home screen for quick access and offline features
            </p>

            {/* Buttons */}
            <div className="flex gap-3 mt-3">
              <button
                onClick={handleInstall}
                className="px-5 cursor-pointer py-2 bg-white text-purple-600 rounded-lg font-semibold hover:bg-gray-100 transition shadow-md"
              >
                Install
              </button>
              <button
                onClick={handleDismiss}
                className="px-5 cursor-pointer py-2 bg-white/20 text-white rounded-lg hover:bg-white/30 transition"
              >
                Not Now
              </button>
            </div>
          </div>

          {/* Close button */}
          <button
            onClick={handleDismiss}
            className="flex-shrink-0 p-1 cursor-pointer hover:bg-white/20 rounded-full transition"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
