'use client'
import { SessionProvider } from 'next-auth/react'
import SessionValidator from '@/components/SessionValidator'
import { SocketProvider } from '@/components/SocketContext'
import NotificationListener from '@/components/NotificationListener'
import { Toaster } from 'sonner'
import React from 'react'

const ClientProvider = ({children}:{children:React.ReactNode}) => {
  return (
    <div>
        <SessionProvider>
          <SocketProvider>
            <SessionValidator />
            <NotificationListener />
            <Toaster 
              position="top-right"
              richColors
              closeButton
            />
            {children}
          </SocketProvider>
        </SessionProvider>
    </div>
  )
}

export default ClientProvider