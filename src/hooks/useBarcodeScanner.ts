'use client'

import { useEffect, useRef } from 'react'

/**
 * useBarcodeScanner
 *
 * Hook باش نستقبلو القراءة ديال قارئ الباركود (keyboard-wedge scanner):
 * هاد النوع ديال القراء كايكتب الأرقام بزربة بزاف فـ الكيبورد الوهمي، من بعد كايصايفط Enter.
 * الهوك كايفرق بين الكتابة السريعة ديال السكانير و الكتابة العادية ديال بنادم عبر
 * قياس المدة الزمنية بين كل ضغطة و لي قبلها (threshold).
 *
 * الاستعمال:
 *   useBarcodeScanner(async (code) => {
 *     // code = السلسلة اللي قراها السكانير
 *   })
 *
 * @param onScan       الكولباك اللي غادي يتنادى مع الكود الكامل مجرد ما يكمل السكان
 * @param options
 *   - minLength        الطول الأدنى للكود باش يتعتبر سكان صحيح (default: 3)
 *   - maxDelayMs        أقصى مدة (بالميلي ثانية) بين ضغطتين باش يتعتبرو من نفس السكان (default: 50)
 *   - ignoreWhenTyping  إلا كان true، ما كايستقبلش السكان إلا كان التركيز فـ input/textarea/contenteditable (default: true)
 *   - enabled           باش تقدر توقف/تشغل الليسنر بشرط (default: true)
 */
export function useBarcodeScanner(
  onScan: (code: string) => void,
  options?: {
    minLength?: number
    maxDelayMs?: number
    ignoreWhenTyping?: boolean
    enabled?: boolean
  }
) {
  const minLength = options?.minLength ?? 3
  const maxDelayMs = options?.maxDelayMs ?? 50
  const ignoreWhenTyping = options?.ignoreWhenTyping ?? true
  const enabled = options?.enabled ?? true

  // نخزنو آخر نسخة ديال onScan فـ ref باش ما نعاودوش نربطو الليسنر
  // كلما تبدل الكولباك (مثلا فـ closures ديال useState)
  const onScanRef = useRef(onScan)
  useEffect(() => {
    onScanRef.current = onScan
  }, [onScan])

  useEffect(() => {
    if (!enabled) return

    let buffer = ''
    let lastKeyTime = 0

    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false
      const tag = target.tagName
      return (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target.isContentEditable
      )
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (ignoreWhenTyping && isEditableTarget(e.target)) {
        return
      }

      const now = Date.now()
      const delta = now - lastKeyTime
      lastKeyTime = now

      // إلا كانت المدة بين الضغطتين طويلة بزاف، معناها بدا سكان جديد
      // (أو بنادم كايكتب بيدو) — نفرغو البفر القديم
      if (delta > maxDelayMs) {
        buffer = ''
      }

      if (e.key === 'Enter') {
        if (buffer.length >= minLength) {
          onScanRef.current(buffer)
        }
        buffer = ''
        return
      }

      // نقبلو غير الحروف والأرقام (سكانرات الباركود عادة كايصايفطو أرقام/حروف)
      if (e.key.length === 1) {
        buffer += e.key
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [enabled, minLength, maxDelayMs, ignoreWhenTyping])
}