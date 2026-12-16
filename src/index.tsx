'use client'

import React from 'react'
import type { ForwardRefExoticComponent, RefAttributes } from 'react'
import { createScriptLoader, useClientLayoutEffect, useLatest } from './scriptLoader.js'
import type { Options as ScriptOptions } from './scriptLoader.js'

export type { ScriptOptions }

const KAKAO_API = 'https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js'

export type PostcodeAddressType = 'R' | 'J'
export type PostcodeYN = 'Y' | 'N'
export type PostcodeLanguageType = 'K' | 'E'

export interface PostcodeCompleteData {
    zonecode: string,
    address: string,
    addressEnglish: string,
    addressType: PostcodeAddressType,
    userSelectedType: PostcodeAddressType,
    noSelected: PostcodeYN,
    userLanguageType: PostcodeLanguageType,
    roadAddress: string,
    roadAddressEnglish: string,
    jibunAddress: string,
    jibunAddressEnglish: string,
    autoRoadAddress: string,
    autoRoadAddressEnglish: string,
    autoJibunAddress: string,
    autoJibunAddressEnglish: string,
    buildingCode: string,
    buildingName: string,
    apartment: PostcodeYN,
    sido: string,
    sidoEnglish: string,
    sigungu: string,
    sigunguEnglish: string,
    sigunguCode: string,
    roadnameCode: string,
    bcode: string,
    roadname: string,
    roadnameEnglish: string,
    bname: string,
    bnameEnglish: string,
    bname1: string,
    bname1English: string,
    bname2: string,
    bname2English: string,
    hname: string,
    query: string,
    /** @deprecated old-style postcode, not updated since 2020-03-09 by Daum/Kakao */
    postcode: string,
}

export type PostcodeSize = {
    width: number,
    height: number,
}

export type PostcodeCloseState = 'FORCE_CLOSE' | 'COMPLETE_CLOSE'

export type PostcodeSearchData = {
    q: string,
    count: number,
}

export type PostcodeTheme = {
    bgColor?: string,
    searchBgColor?: string,
    contentBgColor?: string,
    pageBgColor?: string,
    textColor?: string,
    queryTextColor?: string,
    postcodeTextColor?: string,
    emphTextColor?: string,
    outlineColor?: string,
}

export type PostcodeOptions = {
    width?: number | string,
    height?: number | string,
    minWidth?: number,
    animation?: boolean,
    focusInput?: boolean,
    autoMapping?: boolean,
    autoMappingRoad?: boolean,
    autoMappingJibun?: boolean,
    shorthand?: boolean,
    pleaseReadGuide?: number,
    pleaseReadGuideTimer?: number,
    maxSuggestItems?: number,
    showMoreHName?: boolean,
    showHNameGuide?: boolean,
    showHNameGuideDetail?: boolean,
    hideMapBtn?: boolean,
    hideEngBtn?: boolean,
    alwaysShowEngAddr?: boolean,
    submitMode?: boolean,
    useBannerLink?: boolean,
    theme?: PostcodeTheme,
}

export type PostcodeOpenOptions = {
    q?: string,
    autoClose?: boolean,
    left?: number,
    top?: number,
    popupTitle?: string,
    popupKey?: string,
}

export type ReactKakaoPostcodeHandle = {
    /** Per-call options override openOptions for this invocation only. */
    open: (overrides?: PostcodeOpenOptions) => void
    /** Dismiss the inline widget. The SDK owns popup windows. */
    close: () => void
    retry: () => void
    /** Start a lazy SDK load without opening a popup or embed. */
    preload: () => void
}

export type UseKakaoPostcodeOptions = {
    onChange: (data: PostcodeCompleteData) => void
    onClose?: (state: PostcodeCloseState) => void
    onResize?: (size: PostcodeSize) => void
    onSearch?: (data: PostcodeSearchData) => void
    scriptId?: string
    scriptOptions?: ScriptOptions
    postcodeOptions?: PostcodeOptions
    openOptions?: PostcodeOpenOptions
    mode?: 'embed' | 'popup'
    /** Defer the SDK request until open or preload. Defaults to false. */
    lazy?: boolean
}

export type UseKakaoPostcodeResult = ReactKakaoPostcodeHandle & {
    /** Attach to an empty div when using embed mode. */
    embedRef: (element: HTMLDivElement | null) => void
    isReady: boolean
    isLoading: boolean
    error: Error | null
}

export type RKakaoPostcodeProps = UseKakaoPostcodeOptions & {
    className?: string
    hideDefaultButtons?: boolean
}

const EMBED_DEFAULTS: PostcodeOptions = {
    width: '100%',
    height: '100%',
    animation: true,
}

type PostcodeConstructor = new (options: PostcodeOptions & {
    oncomplete: (data: PostcodeCompleteData) => void
    onresize: (size: PostcodeSize) => void
    onclose: (state: PostcodeCloseState) => void
    onsearch: (data: PostcodeSearchData) => void
}) => {
    embed(element: HTMLElement, options: PostcodeOpenOptions): void
    open(options: PostcodeOpenOptions): void
}

function getPostcode() {
    type Namespace = { Postcode?: PostcodeConstructor }
    const { kakao, daum } = window as Window & { kakao?: Namespace, daum?: Namespace }
    if (typeof kakao?.Postcode === 'function') return kakao.Postcode
    if (typeof daum?.Postcode === 'function') return daum.Postcode
    return undefined
}

const useScript = createScriptLoader(KAKAO_API, getPostcode)

type PostcodeComponent = ForwardRefExoticComponent<RKakaoPostcodeProps & RefAttributes<ReactKakaoPostcodeHandle>>

/** Headless address search. Defaults to popup so no DOM container is required. */
export function useKakaoPostcode(props: UseKakaoPostcodeOptions): UseKakaoPostcodeResult {
    const { scriptId = 'kakao-script', scriptOptions, mode = 'popup' } = props
    const latest = useLatest(props)
    const area = React.useRef<HTMLDivElement | null>(null)
    const active = React.useRef<object | null>(null)
    const pending = React.useRef<PostcodeOpenOptions | null>(null)
    const { result, retry: retryScript, preload: preloadScript } = useScript(scriptId, scriptOptions, props.lazy)
    // A retained command belongs to the mode in which the caller obtained it.
    const lifetime = React.useMemo(() => ({ mounted: false }), [mode])
    const preload = React.useCallback(() => {
        if (lifetime.mounted) preloadScript()
    }, [lifetime, preloadScript])
    const retry = React.useCallback(() => {
        if (lifetime.mounted) retryScript()
    }, [lifetime, retryScript])

    const close = React.useCallback(() => {
        if (!lifetime.mounted) return
        pending.current = null
        const target = area.current
        if (mode !== 'embed' || !target || !active.current) return
        active.current = null
        target.textContent = ''
        target.style.display = 'none'
        target.style.height = ''
    }, [mode, lifetime])

    const embedRef = React.useCallback((element: HTMLDivElement | null) => {
        if (area.current !== element) close()
        area.current = element
    }, [close])

    // Ignore late SDK callbacks on unmount, after replacing the container or changing modes.
    useClientLayoutEffect(() => {
        lifetime.mounted = true
        return () => {
            close()
            lifetime.mounted = false
            active.current = null
        }
    }, [lifetime, close])

    const openWithOptions = React.useCallback((options: PostcodeOpenOptions) => {
        if (!lifetime.mounted) return
        const target = mode === 'embed' ? area.current : null
        if (mode === 'embed' && (!target || active.current)) return
        if (result === 'idle') preload()
        const Postcode = getPostcode()
        if (!Postcode) {
            // Only inline search may open after the original user gesture ends.
            if (target && latest.current.lazy && !(result instanceof Error)) pending.current = options
            return
        }
        pending.current = null
        const scroll = window.scrollY
        // Multiple popup windows can remain open. Only embeds are exclusive.
        const session = active.current ?? {}
        const postcode = new Postcode({
            ...(target && EMBED_DEFAULTS),
            ...latest.current.postcodeOptions,
            oncomplete(data) {
                if (active.current !== session) return
                if (target && options.autoClose !== false) window.scrollTo(window.scrollX, scroll)
                latest.current.onChange(data)
            },
            onresize(size) {
                if (active.current !== session) return
                if (target) target.style.height = size.height + 'px'
                latest.current.onResize?.(size)
            },
            onclose(state) {
                if (active.current !== session) return
                if (target) close()
                latest.current.onClose?.(state)
            },
            onsearch(data) {
                if (active.current === session) latest.current.onSearch?.(data)
            },
        })

        active.current = session
        if (!target) {
            postcode.open(options)
            return
        }
        // The SDK measures its container synchronously.
        target.style.display = 'block'
        try {
            postcode.embed(target, options)
        } catch (error) {
            close()
            throw error
        }
    }, [mode, close, latest, result, preload, lifetime])

    const open = React.useCallback((overrides?: PostcodeOpenOptions) => {
        // Snapshot the full request at click time, even if defaults change during loading.
        openWithOptions({ ...latest.current.openOptions, ...overrides })
    }, [latest, openWithOptions])

    React.useEffect(() => {
        if (result instanceof Error) pending.current = null
        if (result === 'ready' && pending.current) openWithOptions(pending.current)
    }, [result, openWithOptions])

    return {
        open, close, retry, preload, embedRef,
        isReady: result === 'ready',
        isLoading: result === 'loading',
        error: result instanceof Error ? result : null,
    }
}

const ReactKakaoPostcode: PostcodeComponent = React.forwardRef(
    function ReactKakaoPostcode({ className, mode = 'embed', hideDefaultButtons, ...props }, ref) {
        const { open, close, retry, preload, embedRef, isReady, isLoading, error } = useKakaoPostcode({ ...props, mode })
        const coldPopup = mode === 'popup' && !isReady && !isLoading && !error
        React.useImperativeHandle(ref, () => ({ open, close, retry, preload }), [open, close, retry, preload])

        return (
            <div className={className}>
                {mode === 'embed' && <div ref={embedRef} style={{ display: 'none' }} />}
                {!hideDefaultButtons && (
                    <React.Fragment>
                        <button type="button" disabled={isLoading || !!error} onClick={coldPopup ? preload : () => open()}>
                            {coldPopup ? 'load' : 'open'}
                        </button>
                        {error && !props.scriptOptions?.onError && (
                            <span role="alert">
                                우편번호 서비스를 불러오지 못했습니다.
                                <button type="button" onClick={retry}>다시 시도</button>
                            </span>
                        )}
                        {mode === 'embed' && <button type="button" onClick={close}>close</button>}
                    </React.Fragment>
                )}
            </div>
        )
    }
)

export default ReactKakaoPostcode
