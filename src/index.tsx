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
    open: () => void,
    /** Dismiss the inline widget. The SDK owns popup windows. */
    close: () => void,
}

export type RKakaoPostcodeProps = {
    className?: string,
    onChange: (data: PostcodeCompleteData) => void,
    onClose?: (state: PostcodeCloseState) => void,
    onResize?: (size: PostcodeSize) => void,
    onSearch?: (data: PostcodeSearchData) => void,
    scriptId?: string,
    scriptOptions?: ScriptOptions,
    postcodeOptions?: PostcodeOptions,
    openOptions?: PostcodeOpenOptions,
    mode?: 'embed' | 'popup',
    hideDefaultButtons?: boolean,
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

const ReactKakaoPostcode: PostcodeComponent = React.forwardRef(
    function ReactKakaoPostcode(props, ref) {
        const { className, scriptId = 'kakao-script', scriptOptions, mode = 'embed', hideDefaultButtons } = props
        const latest = useLatest(props)
        const area = React.useRef<HTMLDivElement>(null)
        const active = React.useRef<object | null>(null)
        const status = useScript(scriptId, scriptOptions)

        // Ignore late SDK events when switching modes or unmounting.
        useClientLayoutEffect(() => () => { active.current = null }, [mode])

        function close() {
            if (!area.current) return
            active.current = null
            area.current.textContent = ''
            area.current.style.display = 'none'
            area.current.style.height = ''
        }

        function open() {
            const target = area.current
            if (mode === 'embed' && (!target || active.current)) return
            const Postcode = getPostcode()
            if (!Postcode) return

            const scroll = window.scrollY
            // Multiple popup windows can remain open. Only embeds are exclusive.
            const session = active.current ?? {}
            const postcode = new Postcode({
                ...(mode === 'embed' && EMBED_DEFAULTS),
                ...props.postcodeOptions,
                oncomplete(data) {
                    if (active.current !== session) return
                    if (target && props.openOptions?.autoClose !== false) window.scrollTo(window.scrollX, scroll)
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
            if (target) {
                // The SDK measures its container synchronously, before a React state update.
                target.style.display = 'block'
                try {
                    postcode.embed(target, props.openOptions ?? {})
                } catch (error) {
                    close()
                    throw error
                }
            } else {
                postcode.open(props.openOptions ?? {})
            }
        }

        React.useImperativeHandle(ref, () => ({ open, close }))

        return (
            <div className={className}>
                {mode === 'embed' && <div ref={area} style={{ display: 'none' }} />}
                {!hideDefaultButtons && (
                    <React.Fragment>
                        <button type="button" disabled={status !== 'ready'} onClick={open}>open</button>
                        {status instanceof Error && !scriptOptions?.onError && (
                            <span role="alert">우편번호 서비스를 불러오지 못했습니다. 페이지를 새로고침해 주세요.</span>
                        )}
                        {mode === 'embed' && <button type="button" onClick={close}>close</button>}
                    </React.Fragment>
                )}
            </div>
        )
    }
)

export default ReactKakaoPostcode
