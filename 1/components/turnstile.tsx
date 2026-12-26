'use client'

import { useEffect, useRef } from 'react'

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()
type Api = {
  render: (element: HTMLElement, options: object) => string
  remove: (id: string) => void
}
const api = () => (window as Window & { turnstile?: Api }).turnstile

let script: Promise<void> | null = null
function load() {
  return (script ??= new Promise((resolve, reject) => {
    const element = document.createElement('script')
    element.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    element.onload = () => resolve()
    element.onerror = () => {
      script = null
      reject()
    }
    document.head.append(element)
  }))
}

/** Optional bot check. A token works once, so every new attempt gets a new one. */
export function Turnstile({ attempt }: { attempt: number }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!siteKey) return
    let id: string | undefined
    let active = true
    load()
      .then(() => {
        if (active && box.current)
          id = api()?.render(box.current, { sitekey: siteKey, language: 'ar', size: 'flexible' })
      })
      .catch(() => {})
    return () => {
      active = false
      if (id) api()?.remove(id)
    }
  }, [attempt])
  return siteKey ? <div className="turnstile" ref={box} /> : null
}
