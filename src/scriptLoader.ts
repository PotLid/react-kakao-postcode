import React from 'react'

const { useEffect, useLayoutEffect, useRef, useState } = React

export interface Options {
    callback?: () => void
    onError?: (error: Error) => void
    removeScript?: boolean
}

export const useClientLayoutEffect: typeof import('react').useLayoutEffect =
    typeof window === 'undefined' ? useEffect : useLayoutEffect

export function useLatest<T>(value: T): { readonly current: T } {
    const ref = useRef(value)
    useClientLayoutEffect(() => { ref.current = value })
    return ref
}

type Result = 'loading' | 'ready' | Error
type Subscriber = (result: Result) => void

// One request per SDK. A retry must also recover callers that stayed mounted.
export function createScriptLoader(src: string, getPostcode: () => unknown) {
    const subscribers = new Set<Subscriber>()
    const failedHosts = new WeakSet<HTMLScriptElement>()
    let owned: HTMLScriptElement | undefined
    let keep = false
    let cancel: (() => void) | undefined
    let state: Result | undefined

    function notify(result: Result) {
        state = result
        subscribers.forEach(update => update(result))
    }

    function start(id: string) {
        if (state === 'loading') return
        if (getPostcode()) return notify('ready')

        const existing = document.getElementById(id)
        // Also recognize the protocol-relative URL from Kakao's examples on localhost.
        const host = Array.from(document.scripts).find(tag => !failedHosts.has(tag) &&
            (tag.src === src || tag.getAttribute('src') === src.slice('https:'.length)))
        if (!host && existing && !(existing instanceof HTMLScriptElement && failedHosts.has(existing))) {
            return notify(new Error(`Postcode script ID "${id}" is already in use`))
        }

        const script = host ?? document.createElement('script')
        if (!host) {
            if (!existing) script.id = id
            script.src = src
            owned = script
            keep = false
        }

        function finish() {
            cancel?.()
            if (getPostcode()) return notify('ready')
            if (host) failedHosts.add(host)
            else script.remove()
            owned = undefined
            notify(new Error('Kakao Postcode failed to load'))
        }

        // A host tag may have already fired its error event before we mounted.
        const timer = window.setTimeout(finish, 15000)
        cancel = () => {
            window.clearTimeout(timer)
            script.removeEventListener('load', finish)
            script.removeEventListener('error', finish)
            cancel = undefined
        }
        script.addEventListener('load', finish)
        script.addEventListener('error', finish)
        notify('loading')
        if (!host) document.head.appendChild(script)
    }

    return function useScript(id: string, options?: Options, lazy = false) {
        const latest = useLatest(options)
        const [result, setResult] = useState<Result>('loading')
        const [requested, setRequested] = useState(!lazy)
        const enabled = requested || !lazy
        const preload = React.useCallback(() => setRequested(true), [])

        useEffect(() => {
            if (!enabled) return
            function update(next: Result) {
                setResult(next)
                if (next === 'ready') latest.current?.callback?.()
                if (next instanceof Error) latest.current?.onError?.(next)
            }

            // Drop the transient subscription created by React Strict Mode.
            let active = true
            Promise.resolve().then(() => {
                if (!active) return
                subscribers.add(update)
                if (state === 'loading' || (state === 'ready' && getPostcode())) update(state)
                else start(id)
            })

            return () => {
                active = false
                if (!subscribers.delete(update)) return
                if (latest.current?.removeScript === false) keep = true
                if (subscribers.size || (owned && keep)) return
                cancel?.()
                owned?.remove()
                owned = undefined
                state = undefined
            }
        }, [id, latest, enabled])

        const retry = React.useCallback(() => {
            if (enabled && state instanceof Error) start(id)
        }, [id, enabled])
        return { result: enabled ? result : 'idle' as const, retry, preload }
    }
}
