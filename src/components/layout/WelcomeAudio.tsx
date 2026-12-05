'use client'

import { useEffect } from 'react'

const SESSION_KEY = 'khayatpro_welcome_played'

export default function WelcomeAudio() {
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.sessionStorage.getItem(SESSION_KEY) === '1') return

    const audio = new Audio('/welcome.mp3')
    audio.preload = 'auto'
    audio.volume = 0.8

    let played = false
    let isTrying = false

    const cleanupListeners = () => {
      window.removeEventListener('click', onFirstInteraction)
      window.removeEventListener('touchstart', onFirstInteraction)
      window.removeEventListener('pointerdown', onFirstInteraction)
      window.removeEventListener('keydown', onFirstInteraction)
    }

    const markAsPlayed = () => {
      if (played) return
      played = true
      window.sessionStorage.setItem(SESSION_KEY, '1')
      cleanupListeners()
    }

    const attemptPlay = () => {
      if (played || isTrying) return
      isTrying = true
      audio
        .play()
        .then(() => {
          isTrying = false
          markAsPlayed()
        })
        .catch(() => {
          isTrying = false
        })
    }

    function onFirstInteraction() {
      attemptPlay()
    }

    // محاولة أولية عند التحميل
    attemptPlay()

    // تشغيل مضمون عند أول لمسة أو ضغطة فالمتصفح والموبايل
    window.addEventListener('click', onFirstInteraction, { passive: true })
    window.addEventListener('touchstart', onFirstInteraction, { passive: true })
    window.addEventListener('pointerdown', onFirstInteraction, { passive: true })
    window.addEventListener('keydown', onFirstInteraction, { passive: true })

    return () => {
      cleanupListeners()
    }
  }, [])

  return null
}
