"use client";

import { ShieldCheck, Loader2 } from "lucide-react";

interface LoadingScreenProps {
  message?: string;
  subMessage?: string;
  showIcon?: boolean;
}

export default function LoadingScreen({ 
  message = "Loading...", 
  subMessage = "Please wait a moment", 
  showIcon = true 
}: LoadingScreenProps) {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-background gap-8 transition-colors duration-300">
      <div className="relative">
        {/* Main Spinner Ring */}
        <div className="w-20 h-20 border-4 border-muted border-t-accent rounded-full animate-spin"></div>
        
        {/* Inner Pulsing Glow */}
        <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-12 h-12 bg-accent/10 rounded-full animate-pulse blur-xl"></div>
        </div>

        {/* Optional Icon Overlay */}
        {showIcon && (
          <div className="absolute inset-0 flex items-center justify-center">
            <ShieldCheck className="w-8 h-8 text-accent animate-in fade-in zoom-in duration-500" />
          </div>
        )}
      </div>

      <div className="flex flex-col items-center gap-2 px-6 text-center">
        <h3 className="text-foreground font-bold text-xl tracking-tight animate-in fade-in slide-in-from-bottom-2 duration-500">
          {message}
        </h3>
        {subMessage && (
          <p className="text-muted-foreground text-sm font-medium animate-pulse">
            {subMessage}
          </p>
        )}
      </div>

      {/* Subtle Background Blobs */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-accent/5 rounded-full blur-[120px] -z-10"></div>
    </div>
  );
}
