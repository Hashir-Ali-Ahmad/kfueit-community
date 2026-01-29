'use client'
import { SessionProvider } from 'next-auth/react'
import SessionValidator from '@/components/SessionValidator'
import { SocketProvider } from '@/components/SocketContext'
import NotificationListener from '@/components/NotificationListener'
import { Toaster } from 'sonner'
import React from 'react'

import { ThemeProvider } from '@/components/ThemeProvider'
import PullToRefreshWrapper from '@/components/pwa/PullToRefreshWrapper'

const ClientProvider = ({children}:{children:React.ReactNode}) => {
  return (
    <ThemeProvider>
        <SessionProvider>
          <SocketProvider>
            <SessionValidator />
            <NotificationListener />
            <Toaster 
              position="top-right"
              richColors
              closeButton
            />
            <PullToRefreshWrapper>
              {children}
            </PullToRefreshWrapper>
          </SocketProvider>
        </SessionProvider>
    </ThemeProvider>
  )
}

export default ClientProvider
