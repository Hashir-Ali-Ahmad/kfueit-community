'use client'
import { SessionProvider } from 'next-auth/react'
import SessionValidator from '@/components/SessionValidator'
import React from 'react'

const ClientProvider = ({children}:{children:React.ReactNode}) => {
  return (
    <div>
        <SessionProvider>
            <SessionValidator />
            {children}
        </SessionProvider>
    </div>
  )
}

export default ClientProvider