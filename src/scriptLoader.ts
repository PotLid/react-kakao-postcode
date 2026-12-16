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

    function start(id: string, caller: Subscriber) {
        if (state === 'loading') return
        if (getPostcode()) return notify('ready')

        const existing = document.getElementById(id)
        // Also recognize the protocol-relative URL from Kakao's examples on localhost.
        const host = Array.from(document.scripts).find(tag => !failedHosts.has(tag) &&
            (tag.src === src || tag.getAttribute('src') === src.slice('https:'.length)))
        if (!host && existing && !(existing instanceof HTMLScriptElement && failedHosts.has(existing))) {
            // A name collision belongs to this caller, not to an SDK request.
            state = new Error(`Postcode script ID "${id}" is already in use`)
            caller(state)
            return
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
        const subscriber = useRef<Subscriber | null>(null)
        const preload = React.useCallback(() => {
            if (getPostcode()) setResult('ready')
            setRequested(true)
        }, [])

        useEffect(() => {
            if (!enabled) return
            function update(next: Result) {
                setResult(next)
                if (next === 'loading') return
                // Isolate user callbacks so a throw cannot interrupt delivery to other widgets.
                queueMicrotask(() => {
                    if (subscriber.current !== update) return
                    if (next === 'ready') latest.current?.callback?.()
                    else latest.current?.onError?.(next)
                })
            }

            subscriber.current = update
            subscribers.add(update)
            if (state === 'loading' || (state === 'ready' && getPostcode())) update(state)
            else start(id, update)

            return () => {
                subscriber.current = null
                subscribers.delete(update)
                if (latest.current?.removeScript === false) keep = true
                if (subscribers.size) return
                // Let replacements and Strict Mode re-subscribe before releasing the tag.
                queueMicrotask(() => {
                    if (subscribers.size || (owned && keep)) return
                    cancel?.()
                    owned?.remove()
                    owned = undefined
                    state = undefined
                })
            }
        }, [id, latest, enabled])

        const retry = React.useCallback(() => {
            if (subscriber.current && state instanceof Error) start(id, subscriber.current)
        }, [id])
        return { result: enabled ? result : 'idle' as const, retry, preload }
    }
}
