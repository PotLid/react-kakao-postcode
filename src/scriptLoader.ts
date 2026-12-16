import React from 'react'

const { useEffect, useLayoutEffect, useRef, useState } = React

export interface Options {
    callback?: () => void
    onError?: (error: Error) => void
    removeScript?: boolean
}

// SDK events can outlive the render that opened the widget.
export const useClientLayoutEffect: typeof import('react').useLayoutEffect =
    typeof window === 'undefined' ? useEffect : useLayoutEffect

export function useLatest<T>(value: T): { readonly current: T } {
    const ref = useRef(value)
    useClientLayoutEffect(() => { ref.current = value })
    return ref
}

// Only scripts created by this module are eligible for removal.
const owned = new WeakMap<HTMLScriptElement, { users: number, keep: boolean }>()

export default function useScript(src: string, id: string, getPostcode: () => unknown, options?: Options) {
    const latest = useLatest(options)
    const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

    useEffect(() => {
        let active = true
        setStatus('loading')
        function failed() {
            if (!active) return
            setStatus('error')
            latest.current?.onError?.(new Error('Kakao Postcode failed to load'))
        }

        const ready = Boolean(getPostcode())
        const existing = document.getElementById(id)
        // A host can provide a ready SDK or use another ID and a protocol-relative URL.
        let script = existing instanceof HTMLScriptElement && existing.src === src
            ? existing
            : Array.from(document.scripts).find(tag => tag.src === src)
        if (!ready && !script && existing) {
            Promise.resolve().then(() => {
                if (!active) return
                setStatus('error')
                latest.current?.onError?.(new Error(`Postcode script ID "${id}" is already in use`))
            })
            return () => { active = false }
        }
        const inject = !script && !ready
        if (inject) {
            script = document.createElement('script')
            script.id = id
            script.src = src
            owned.set(script, { users: 0, keep: false })
            // Even a retained tag can fail after its last subscriber unmounts.
            const tag = script
            tag.addEventListener('error', () => tag.remove(), { once: true })
        }

        const entry = script && owned.get(script)
        if (entry) entry.users++

        function loaded() {
            if (!active) return
            if (!getPostcode()) {
                if (entry) script?.remove()
                failed()
                return
            }
            setStatus('ready')
            latest.current?.callback?.()
        }

        if (ready) {
            // Cancel the first notification on a StrictMode cleanup/remount.
            Promise.resolve().then(loaded)
        } else if (script) {
            script.addEventListener('load', loaded, { once: true })
            script.addEventListener('error', failed, { once: true })
            if (inject) document.head.appendChild(script)
        }

        return () => {
            active = false
            script?.removeEventListener('load', loaded)
            script?.removeEventListener('error', failed)
            if (!script || !entry) return
            if (latest.current?.removeScript === false) entry.keep = true
            entry.users--
            // Reuse an in-flight request if React immediately mounts a replacement.
            Promise.resolve().then(() => {
                if (!entry.users && !entry.keep) script.remove()
            })
        }
    }, [src, id, getPostcode, latest])

    return status
}
