'use client'
import { SessionProvider } from 'next-auth/react'
import SessionValidator from '@/components/SessionValidator'
import { Toaster } from 'sonner'
import React from 'react'

const ClientProvider = ({children}:{children:React.ReactNode}) => {
  return (
    <div>
        <SessionProvider>
            <SessionValidator />
            <Toaster 
              position="top-right"
              richColors
              closeButton
            />
            {children}
        </SessionProvider>
    </div>
  )
}

export default ClientProvider