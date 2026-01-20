"use client";

import Link from "next/link";
import { FileQuestion, Home, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 transition-colors duration-300">
      <div className="max-w-md w-full bg-card rounded-3xl shadow-2xl shadow-black/5 border border-border p-8 sm:p-10 text-center relative overflow-hidden group">
        {/* Subtle Background Pattern */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-accent/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:bg-accent/10 transition-colors" />
        
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-secondary text-foreground mb-8 border border-border rotate-12 group-hover:rotate-0 transition-transform duration-500 shadow-lg">
          <FileQuestion className="w-10 h-10 text-accent" />
        </div>
        
        <div className="space-y-2 mb-8">
          <h1 className="text-3xl font-extrabold text-foreground tracking-tight">
            404
          </h1>
          <h2 className="text-xl font-bold text-foreground/80">
            Page Not Found
          </h2>
          <p className="text-muted-foreground leading-relaxed text-sm max-w-[280px] mx-auto">
            We couldn't find the page you're looking for. It might have been moved or doesn't exist.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <Link 
            href="/"
            className="inline-flex items-center justify-center gap-2 w-full bg-foreground text-background px-6 py-4 rounded-xl font-bold hover:opacity-90 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:scale-95"
          >
            <Home className="w-4 h-4" />
            <span>Protect to Home</span>
          </Link>
          
          <button 
            onClick={() => window.history.back()}
            className="inline-flex items-center justify-center gap-2 w-full bg-secondary text-foreground px-6 py-4 rounded-xl font-bold hover:bg-border transition-all active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Go Back</span>
          </button>
        </div>
        
        <p className="mt-8 text-[10px] uppercase tracking-widest font-bold text-muted-foreground opacity-40">
          KFUEIT Community Error System
        </p>
      </div>
    </div>
  );
}
