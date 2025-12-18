'use client'
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react'
import { FcGoogle } from "react-icons/fc";


const Login = () => {
  return (
    <div className='min-h-screen flex items-center justify-center bg-black text-white'>
        <div className="bg-gray-800 p-10 border-2 border-white hover:border-green-500">
            <h2 className='text-center mb-6 text-2xl font-semibold'>Login</h2>
            
                <button 
                onClick={()=>{
                signIn('google',{
                callbackUrl:'/'
                })
                }}
                className='flex items-center justify-center gap-2 bg-white w-full text-black py-2 px-4 rounded font-semibold cursor-pointer'> Continue with Google <FcGoogle /> </button>
        </div>
    </div>
  )
}

export default Login