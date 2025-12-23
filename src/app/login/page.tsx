'use client'
import { signIn, useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useEffect, Suspense } from 'react'
import { toast } from "sonner";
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
      <div className='min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-4'>
        <div className="w-12 h-12 border-4 border-slate-200 border-t-slate-900 rounded-full animate-spin"></div>
        <div className="text-slate-500 font-medium animate-pulse">Initializing Secure Session...</div>
      </div>
    );
  }

  // If authenticated, don't render login page
  if (status === "authenticated") {
    return null;
  }

  return (
    <div className="h-screen w-full bg-slate-50 overflow-hidden pt-18 flex relative">
      {/* Background Split for Large Screens */}
      <div className="absolute inset-0 hidden lg:flex">
        <div className="w-1/2 bg-slate-950"></div>
        <div className="w-1/2 bg-slate-50"></div>
      </div>
      
      {/* Content Container - Aligned with Navbar and Home Route */}
      <div className="max-w-7xl  mx-auto w-full h-full flex relative z-10 px-4 sm:px-6 lg:px-8">
        
        {/* LEFT SIDE - HERO / INFO (Inside constrained container) */}
        <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-center gap-12 py-10 xl:py-14 text-white pr-12">
          {/* Background Patterns inside the half section */}
          <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-slate-800/20 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2 -z-10"></div>
          
          <div className="relative z-10">
      
            <div className="max-w-md">
              <h1 className="text-4xl xl:text-5xl font-extrabold leading-tight mb-4 tracking-tight text-white">
                Connect. Share. <br />
                <span className="text-slate-400">Thrive Together.</span>
              </h1>
              <p className="text-slate-400 text-base leading-relaxed">
                Your central hub for campus life. Engage in meaningful discussions and stay informed with official updates.
              </p>
            </div>
          </div>

          {/* Guidelines Card */}
          <div className="relative z-10 bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10 shadow-2xl max-w-md">
            <h3 className="text-slate-200 text-lg font-semibold mb-4 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-slate-400" />
              Community Guidelines
            </h3>
            <div className="grid gap-3">
              {[
                "Login requires an official @kfueit.edu.pk account.",
                "All content is moderated and subject to approval.",
                "Submissions must be text-only.",
                "Harassment reporting is strictly anonymous and secure.",
                "Adherence to university policies is mandatory."
              ].map((rule, i) => (
                <div key={i} className="flex items-start gap-3 text-sm leading-tight">
                  <div className="w-1 h-1 rounded-full bg-slate-500 mt-1.5 shrink-0"></div>
                  <p className="text-slate-300">{rule}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative z-10 text-sm text-slate-600 font-medium">
            © {new Date().getFullYear()} KFUEIT Community Platform.
          </div>
        </div>

        {/* RIGHT SIDE - LOGIN FORM */}
        <div className="w-full lg:w-1/2 flex items-center justify-end p-6 sm:p-8">
          <div className="w-full max-w-[400px] bg-white p-8 rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-slate-900 text-white mb-4 shadow-lg shadow-slate-900/20 transform rotate-3">
                <UserCheck className="w-7 h-7" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2 tracking-tight">Welcome Back</h2>
              <p className="text-slate-500 text-sm">Please sign in to your secure account</p>
            </div>

            <div className="space-y-4">
              <button
                onClick={() => signIn('google', { callbackUrl: '/' })}
                className="group relative w-full flex items-center justify-center gap-3 bg-slate-900 text-white hover:bg-slate-800 px-6 py-3.5 rounded-xl font-bold transition-all duration-300 shadow-md hover:shadow-xl hover:shadow-slate-900/20 hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="bg-white p-1 rounded-full">
                   <FcGoogle className="text-lg" />
                </div>
                <span className="text-sm tracking-wide">Continue with Google</span>
                <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all absolute right-4 text-slate-400" />
              </button>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-100"></div>
                <span className="flex-shrink-0 mx-4 text-slate-400 text-[9px] font-bold tracking-widest uppercase">Required</span>
                <div className="flex-grow border-t border-slate-100"></div>
              </div>

              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100/50">
                <div className="flex items-start gap-3">
                  <div className="p-1.5 bg-white rounded-lg shadow-sm shrink-0">
                    <AlertCircle className="w-4 h-4 text-slate-700" />
                  </div>
                  <div>
                     <p className="text-sm font-semibold text-slate-900 mb-0.5">University Email Required</p>
                     <p className="text-[12px] text-slate-500 leading-tight">
                      Use your official <span className="font-mono font-medium text-slate-700">@kfueit.edu.pk</span> account.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 text-center border-t border-slate-50 pt-6">
              <p className="text-[12px] text-slate-400">
                By logging in, you agree to our <Link href='/terms' className="text-slate-600 font-semibold hover:text-slate-900 hover:underline cursor-pointer transition-colors">Terms</Link> and <Link href='/terms' className="text-slate-600 font-semibold hover:text-slate-900 hover:underline cursor-pointer transition-colors">Privacy Policy</Link>.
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
    <Suspense fallback={
      <div className='min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-4'>
        <div className="w-12 h-12 border-4 border-slate-200 border-t-slate-900 rounded-full animate-spin"></div>
        <div className="text-slate-500 font-medium animate-pulse">Loading...</div>
      </div>
    }>
      <LoginForm />
    </Suspense>
  )
}

export default Login
