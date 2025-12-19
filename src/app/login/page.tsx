'use client'
import { signIn, useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useEffect } from 'react'
import { FcGoogle } from "react-icons/fc";
import { toast } from "sonner";
import { MdEmail, MdCheckCircle, MdDescription, MdNotifications, MdHandshake } from "react-icons/md";
import { GiShield } from "react-icons/gi";

const Login = () => {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Show error toast if authentication failed
  useEffect(() => {
    const error = searchParams.get('error');
    if (error) {
      toast.error(error);
    }
  }, [searchParams]);

  // Redirect to home if already logged in
  useEffect(() => {
    if (status === "authenticated" && session?.user) {
      toast.success("Logged in successfully");
      router.replace("/");
    }
  }, [session, status, router]);

  // Show loading state while checking auth status
  if (status === "loading") {
    return (
      <div className='min-h-screen flex items-center justify-center'>
        <div className="text-blue-900 text-xl">Loading...</div>
      </div>
    );
  }

  // If authenticated, don't render login page
  if (status === "authenticated") {
    return null;
  }
  return (
    <div className='min-h-screen pt-20 flex items-center justify-center  relative overflow-hidden p-4'>
      

      {/* Main Container */}
      <div className="w-full px-2 sm:px-12 mx-auto relative z-10">
        <div className="flex flex-col gap-4 sm:flex-row justify-evenly items-center">
          
          {/* LEFT SECTION - LOGIN */}
          
          <div className="flex flex-col gap-6 bg-white rounded p-6 border-2 border-blue-900">
            {/* Rules Header */}
              {/* <GiShield className="text-4xl text-blue-600" /> */}
              <h2 className="text-lg sm:text-2xl font-bold text-white bg-blue-900 p-2 rounded text-center sm:text-left">Platform Rules & Guidelines</h2>

            {/* Rules List */}
            <div className="">
              {/* Rule 1 */}
              <div className="flex items-center gap-4 p-2">
                <MdEmail className="text-3xl text-blue-900 shrink-0" />
                <p className="text-gray-800 font-medium text-sm sm:text-base">
                  Must use official <span className="font-bold">@kfueit.edu.pk</span> Google account.
                </p>
              </div>

              {/* Rule 2 */}
              <div className="flex items-center gap-4 p-2">
                <MdCheckCircle className="text-3xl text-blue-900 shrink-0" />
                <p className="text-gray-800 font-medium text-sm sm:text-base">
                  All posts subject to administrator approval.
                </p>
              </div>

              {/* Rule 3 */}
              <div className="flex items-center gap-4 p-2">
                <MdDescription className="text-3xl text-blue-900 shrink-0" />
                <p className="text-gray-800 font-medium text-sm sm:text-base">
                  Submissions must be text-only.
                </p>
              </div>

              {/* Rule 4 */}
              <div className="flex items-center gap-4 p-2">
                <MdNotifications className="text-3xl text-blue-900 shrink-0" />
                <p className="text-gray-800 font-medium text-sm sm:text-base">
                  Harassment reporting is anonymous for female students.
                </p>
              </div>

              {/* Rule 5 */}
              <div className="flex items-center gap-4 p-2">
                <MdHandshake className="text-3xl text-blue-900 shrink-0" />
                <p className="text-gray-800 font-medium text-sm sm:text-base">
                  Adherence to university policies is mandatory.
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT SECTION - PLATFORM RULES */}
          <div className="flex flex-col items-center justify-center">
            <div className="bg-white rounded p-6 w-full  border-2 border-blue-900">
              
              {/* Logo Circle */}
              <div className="flex justify-center mb-8">
                <div className="w-32 h-32 bg-linear-to-br from-blue-900 to-blue-950 rounded-full flex items-center justify-center shadow-lg border-4 border-blue-900 relative">
                  <span className="text-6xl">🎓</span>
                  {/* Decorative circle around logo */}
                  <div className="absolute inset-2 rounded-full border-2 border-blue-400 opacity-30"></div>
                </div>
              </div>

              {/* Title and Subtitle */}
              <h1 className="text-center text-lg sm:text-xl font-bold text-blue-900 mb-1">
                University Community Platform
              </h1>
              <p className="text-center text-blue-900 font-bold text-lg sm:text-xl mb-4">
                Secure Login
              </p>

              {/* Google Sign In Button */}
              <button 
                onClick={() => {
                  signIn('google', {
                    callbackUrl: '/'
                  })
                }}
                className='flex items-center gap-3 bg-blue-900 hover:bg-blue-950 w-full text-white py-4 px-6 rounded font-bold cursor-pointer transition sm:text-lg'
              > 
              <div className="bg-white p-2 rounded">
                <FcGoogle className="text-2xl" />
              </div>
                <span>Continue with @kfueit.edu.pk</span>
              </button>

              {/* Helper Text */}
              <p className="text-center text-gray-600 text-sm mt-6 font-medium">
                Use your official @kfueit.edu.pk account
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login