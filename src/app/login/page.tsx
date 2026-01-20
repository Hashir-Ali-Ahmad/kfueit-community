'use client'
import { signIn, useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useEffect, Suspense } from 'react'
import { toast } from "sonner";
import LoadingScreen from "@/components/LoadingScreen";
import { 
  ShieldCheck, 
  UserCheck, 
  AlertCircle,
  ArrowRight
} from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import Link from 'next/link';

const LoginForm = () => {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Show error toast if authentication failed
  useEffect(() => {
    const error = searchParams.get('error');
    if (error) {
      toast.error(error || "Authentication failed");
    }
  }, [searchParams]);

  // Redirect to home if already logged in
  useEffect(() => {
    if (status === "authenticated" && session?.user) {
      sessionStorage.setItem('justLoggedIn', 'true');
      router.replace("/");
    }
  }, [session, status, router]);

  // Show loading state while checking auth status
  if (status === "loading") {
    return (
      <LoadingScreen
        message="Initializing Secure Session..."
        subMessage="Checking authentication status"
      />
    );
  }

  // If authenticated, don't render login page
  if (status === "authenticated") {
    return null;
  }

  return (
    <div className="h-screen w-full bg-background overflow-hidden flex relative transition-colors duration-300">
      {/* Background Split for Large Screens - Full viewport coverage */}
      <div className="absolute inset-0 hidden lg:flex">
        <div className="w-1/2 bg-background"></div>
        <div className="w-1/2 bg-background"></div>
      </div>

      {/* Content Container - Padded for Navbar but background stays full-screen */}
      <div className="max-w-7xl mx-auto w-full h-full flex relative z-10 px-4 sm:px-6 lg:px-8 pt-18">
        
        {/* LEFT SIDE - HERO / INFO (Inside constrained container) */}
        <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-center gap-12 py-10 xl:py-14 pr-12">
          {/* Subtle Background Patterns */}
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-accent/5 rounded-full blur-[120px] -translate-y-1/2 translate-x-1/2 -z-10 animate-pulse duration-[10s]"></div>
          <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-primary/5 rounded-full blur-[100px] translate-y-1/2 -translate-x-1/2 -z-10"></div>
          
          <div className="relative z-10">
            <div className="max-w-md">
              <h1 className="text-4xl xl:text-5xl font-extrabold leading-tight mb-6 tracking-tight text-foreground">
                Connect. Share. <br />
                <span className="bg-gradient-to-r from-accent to-accent/60 bg-clip-text text-transparent">Thrive Together.</span>
              </h1>
              <p className="text-muted-foreground text-lg leading-relaxed opacity-90">
                Your central university hub. Engage in meaningful discussions, stay updated, and grow with your peers.
              </p>
            </div>
          </div>

          {/* Optimized Guidelines Card */}
          <div className="relative z-10 bg-secondary/30 backdrop-blur-xl rounded-3xl p-8 border border-border/50 shadow-2xl max-w-md group hover:border-accent/40 transition-colors duration-500">
            <h3 className="text-foreground text-lg font-bold mb-5 flex items-center gap-3">
              <div className="p-2 bg-accent rounded-xl shadow-lg shadow-accent/20">
                <ShieldCheck className="w-5 h-5 text-accent-foreground" />
              </div>
              Community Guidelines
            </h3>
            <div className="grid gap-4">
              {[
                "Login requires an official @kfueit.edu.pk account.",
                "All content is moderated and subject to approval.",
                "Submissions must be text-only.",
                "Harassment reporting is strictly anonymous.",
                "Adherence to university policies is mandatory."
              ].map((rule, i) => (
                <div key={i} className="flex items-start gap-3 text-[13px] leading-tight text-foreground/80">
                  <div className="w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0 shadow-[0_0_8px_rgba(var(--accent-rgb),0.6)]"></div>
                  <p className="opacity-90">{rule}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative z-10 text-xs font-bold text-muted-foreground uppercase tracking-widest">
            © {new Date().getFullYear()} KFUEIT Community Platform
          </div>
        </div>

        {/* RIGHT SIDE - LOGIN FORM */}
        <div className="w-full lg:w-1/2 flex items-center justify-end p-6 sm:p-8">
          <div className="w-full max-w-[400px] bg-card p-8 rounded-3xl shadow-2xl shadow-accent/5 border border-border">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-foreground text-background mb-4 shadow-lg shadow-black/10 transform rotate-3">
                <UserCheck className="w-7 h-7" />
              </div>
              <h2 className="text-2xl font-bold text-foreground mb-2 tracking-tight">Welcome Back</h2>
              <p className="text-muted-foreground text-sm">Please sign in to your secure account</p>
            </div>

            <div className="space-y-4">
              <button
                onClick={() => signIn('google', { callbackUrl: '/' })}
                className="group relative w-full flex items-center justify-center gap-3 bg-foreground text-background hover:opacity-90 px-6 py-3.5 rounded-xl font-bold transition-all duration-300 shadow-md hover:shadow-xl hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="bg-white p-1 rounded-full">
                   <FcGoogle className="text-lg" />
                </div>
                <span className="text-sm tracking-wide">Continue with Google</span>
                <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all absolute right-4 opacity-70" />
              </button>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-border"></div>
                <span className="flex-shrink-0 mx-4 text-muted-foreground text-[9px] font-bold tracking-widest uppercase">Required</span>
                <div className="flex-grow border-t border-border"></div>
              </div>

              <div className="bg-secondary/50 rounded-xl p-4 border border-border/50">
                <div className="flex items-start gap-3">
                  <div className="p-1.5 bg-card rounded-lg shadow-sm shrink-0">
                    <AlertCircle className="w-4 h-4 text-accent" />
                  </div>
                  <div>
                     <p className="text-sm font-semibold text-foreground mb-0.5">University Email Required</p>
                     <p className="text-[12px] text-muted-foreground leading-tight">
                      Use your official <span className="font-mono font-medium text-foreground">@kfueit.edu.pk</span> account.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 text-center border-t border-border pt-6">
              <p className="text-[12px] text-muted-foreground">
                By logging in, you agree to our <Link href='/terms' className="text-accent font-semibold hover:underline cursor-pointer transition-colors">Terms</Link> and <Link href='/terms' className="text-accent font-semibold hover:underline cursor-pointer transition-colors">Privacy Policy</Link>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const Login = () => {
  return (
    <Suspense fallback={<LoadingScreen message="Loading Login..." />}>
      <LoginForm />
    </Suspense>
  );
};

export default Login;
