"use client";

import { ArrowLeft, Shield, Lock, FileText, Scale } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function TermsAndPrivacyPage() {
  const router = useRouter();

  return (
    <div className="bg-background min-h-screen pt-24 transition-colors duration-300">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 space-y-12">
        {/* Header Section */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-accent/10 text-accent mb-4 shadow-sm border border-accent/20">
            <Scale size={32} />
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold sm:font-extrabold text-foreground tracking-tight">
            Terms & Privacy
          </h1>
          <p className="text-sm sm:text-lg text-muted-foreground max-w-2xl mx-auto">
            Please read these guidelines carefully to maintain a healthy community.
          </p>
        </div>

        {/* Terms Section */}
        <section className="bg-card rounded-3xl shadow-xl shadow-black/5 border border-border overflow-hidden">
          <div className="p-8 sm:p-10 border-b border-border bg-secondary/30">
            <div className="flex items-center gap-4 mb-2">
              <div className="p-2.5 bg-accent text-accent-foreground rounded-xl shadow-lg shadow-accent/20">
                <FileText size={20} />
              </div>
              <h2 className="text-xl font-bold text-foreground">Terms of Service</h2>
            </div>
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest opacity-60">
              Last updated: January 2026
            </p>
          </div>
          
          <div className="p-8 sm:p-10 space-y-8">
            {[
              {
                title: "1. Acceptance of Terms",
                content: "By accessing and using the KFUEIT Community Platform, you agree to be bound by these terms. This platform is provided exclusively for the KFUEIT community to facilitate communication and information sharing.",
                icon: Shield
              },
              {
                title: "2. User Conduct",
                content: "Users must maintain professional and respectful behavior. Harassment, hate speech, or sharing sensitive personal data is strictly prohibited and leads to immediate account review.",
                icon: Lock
              },
              {
                title: "3. Content Standards",
                content: "All content must be text-only and related to university life or official announcements. Commercial advertising and spam are not permitted.",
                icon: FileText
              }
            ].map((item, idx) => (
              <div key={idx} className="flex gap-4 sm:gap-6 group">
                <div className="mt-1">
                  <div className="p-2 rounded-lg bg-secondary text-muted-foreground group-hover:text-accent group-hover:bg-accent/10 transition-colors">
                    <item.icon size={18} />
                  </div>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-foreground mb-2">{item.title}</h3>
                  <p className="text-muted-foreground leading-relaxed text-sm">
                    {item.content}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Privacy Section */}
        <section className="bg-card rounded-3xl shadow-xl shadow-black/5 border border-border overflow-hidden">
          <div className="p-8 sm:p-10 border-b border-border bg-secondary/30">
            <div className="flex items-center gap-4 mb-2">
              <div className="p-2.5 bg-accent text-accent-foreground rounded-xl shadow-lg shadow-accent/20">
                <Shield size={20} />
              </div>
              <h2 className="text-xl font-bold text-foreground">Privacy Policy</h2>
            </div>
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest opacity-60">
              Your data is secure with us
            </p>
          </div>

          <div className="p-8 sm:p-10 space-y-8">
            <div className="grid sm:grid-cols-2 gap-8">
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <Lock size={18} className="text-accent" />
                  Data Collection
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  We use Google Authentication to secure your account. We only store your official name and university email address to verify your identity.
                </p>
              </div>
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <Shield size={18} className="text-accent" />
                  Reporting Privacy
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Harassment reports are strictly confidential. Anonymous reports are encrypted and visible only to authorized Super Administrators.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <div className="text-center pt-8 pb-12 border-t border-border">
          <p className="text-muted-foreground text-xs font-medium">
            &copy; {new Date().getFullYear()} KFUEIT Community Platform. All rights reserved.
          </p>
          <div className="mt-6">
            <Link 
              href="/"
              className="px-6 py-2.5 bg-secondary text-foreground hover:bg-border rounded-full text-sm font-bold transition-all"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
