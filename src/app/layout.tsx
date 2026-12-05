'use client'

import { Cairo } from 'next/font/google'
import './globals.css'
import { useEffect } from 'react'

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  variable: '--font-cairo',
  display: 'swap',
})

function GlobalSound() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }

    const playClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement

      const clickable =
        target.closest('button') ||
        target.closest('a') ||
        target.closest('[role="button"]') ||
        target.classList.contains('cursor-pointer')

      if (clickable && clickable !== true && 'classList' in clickable) {
        const isSpecialSound = clickable.classList.contains('play-success-sound')

        if (isSpecialSound) {
          const successAudio = new Audio('/success.mp3')
          successAudio.volume = 0.3
          successAudio.play().catch((err) => console.log('Success audio error:', err))
        } else {
          const defaultAudio = new Audio('/click.mp3')
          defaultAudio.volume = 0.15
          defaultAudio.play().catch(() => {})
        }
      }
    }

    window.addEventListener('click', playClick)
    return () => window.removeEventListener('click', playClick)
  }, [])

  return null
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <meta name="theme-color" content="#d97706" />
      </head>
      <body className="antialiased bg-background text-foreground">
        <GlobalSound />
        {children}
      </body>
    </html>
  )
}
