"use client";

import { signOut, useSession } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

export default function Page() {
  const { data: session, status } = useSession();

  const [loading, setLoading] = useState(false)

  const handleSignOut = async ()=>{
    setLoading(true)
    try {
      await signOut()
      setLoading(false)
    } catch (error) {
      setLoading(false)
    }
  }

  return (
    <div className="w-full min-h-screen bg-black text-white flex flex-col items-center justify-center">
      {status === "loading" && (
        <p className="text-2xl">Loading...</p>
      )}

      {status === "authenticated" && (
        <div className="border-2 flex items-center justify-center flex-col p-10">
          <div className="relative w-32 h-32 rounded-full border-2 border-white overflow-hidden">
          {/* <Image src={session.user.image!} fill alt="Profile Picture" className="object-cover"/> */}
          </div>
          <p className="mt-5 ">Welcome, {session.user.name}</p>
          <button onClick={handleSignOut} className="px-4 py-2 rounded bg-blue-500 mt-5 cursor-pointer hover:bg-blue-400">Logout</button>
        </div>
      )}

      {status === "unauthenticated" && (
        <>
        <p>You are not logged in</p>
        <div className="mt-5">
        <Link href='/register' className="px-4 py-2 inline-block rounded bg-blue-500 mr-3" >Register</Link>
        <Link href='/login' className="px-4 py-2 inline-block rounded bg-blue-500" >Login</Link>
          </div> 
        </>
      )}
    </div>
  );
}
