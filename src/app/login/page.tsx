'use client'
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react'
import { FcGoogle } from "react-icons/fc";


const Login = () => {
    // const [email, setEmail] = useState('')
    // const [password, setPassword] = useState('')

    // const router = useRouter()

    // const SignIn = async (e:React.FormEvent)=>{
    //     e.preventDefault()
    //     try {
    //         const result = await signIn('credentials', {email,password,redirect:false})
    //         console.log(result);
    //         router.push('/')
    //     } catch (error) {
    //         console.log(error);

    //     }
    // }

  return (
    <div className='min-h-screen flex items-center justify-center bg-black text-white'>
        <div className="bg-gray-800 p-10 border-2 border-white hover:border-green-500">
            <h2 className='text-center mb-6 text-2xl font-semibold'>Login</h2>
            {/* <form
            method='post'
            onSubmit={SignIn}
            action="" className='space-y-6'>
                <div className="w-80">
                <label htmlFor="name">Email</label> <br />
                <input 
                type="email" 
                name='name'
                placeholder='Enter Your Email'
                className='border-b w-full outline-0 focus:border-green-500'
                onChange={(e)=>setEmail(e.target.value)}
                value={email}
                />
                </div>
                <div className="w-80">
                <label htmlFor="name">Password</label> <br />
                <input 
                type="password" 
                name='name'
                placeholder='Enter Your Password'
                className='border-b w-full outline-0 focus:border-green-500'
                onChange={(e)=>setPassword(e.target.value)}
                value={password}
                />
                </div>
                <p className='text-center'>Don&apos;t have an account? <span className='text-green-500 hover:underline cursor-pointer'
                onClick={()=>router.push('/register')}
                >Sign Up</span>
                </p>
                <button
                className='cursor-pointer w-full text-center py-2 font-semibold bg-white rounded text-black'
                >
                    Login
                </button>
            </form>
                <div className="flex items-center gap-1 justify-center my-2">
                    <hr className='grow bg-zinc-400' />
                    <p>OR</p>
                    <hr className='grow bg-zinc-400' />
                </div> */}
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