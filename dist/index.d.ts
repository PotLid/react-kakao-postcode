import type { ForwardRefExoticComponent, RefAttributes } from 'react';
import type { Options as ScriptOptions } from './scriptLoader.js';
export type { ScriptOptions };
export type PostcodeAddressType = 'R' | 'J';
export type PostcodeYN = 'Y' | 'N';
export type PostcodeLanguageType = 'K' | 'E';
export interface PostcodeCompleteData {
    zonecode: string;
    address: string;
    addressEnglish: string;
    addressType: PostcodeAddressType;
    userSelectedType: PostcodeAddressType;
    noSelected: PostcodeYN;
    userLanguageType: PostcodeLanguageType;
    roadAddress: string;
    roadAddressEnglish: string;
    jibunAddress: string;
    jibunAddressEnglish: string;
    autoRoadAddress: string;
    autoRoadAddressEnglish: string;
    autoJibunAddress: string;
    autoJibunAddressEnglish: string;
    buildingCode: string;
    buildingName: string;
    apartment: PostcodeYN;
    sido: string;
    sidoEnglish: string;
    sigungu: string;
    sigunguEnglish: string;
    sigunguCode: string;
    roadnameCode: string;
    bcode: string;
    roadname: string;
    roadnameEnglish: string;
    bname: string;
    bnameEnglish: string;
    bname1: string;
    bname1English: string;
    bname2: string;
    bname2English: string;
    hname: string;
    query: string;
    /** @deprecated old-style postcode, not updated since 2020-03-09 by Daum/Kakao */
    postcode: string;
}
export type PostcodeSize = {
    width: number;
    height: number;
};
export type PostcodeCloseState = 'FORCE_CLOSE' | 'COMPLETE_CLOSE';
export type PostcodeSearchData = {
    q: string;
    count: number;
};
export type PostcodeTheme = {
    bgColor?: string;
    searchBgColor?: string;
    contentBgColor?: string;
    pageBgColor?: string;
    textColor?: string;
    queryTextColor?: string;
    postcodeTextColor?: string;
    emphTextColor?: string;
    outlineColor?: string;
};
export type PostcodeOptions = {
    width?: number | string;
    height?: number | string;
    minWidth?: number;
    animation?: boolean;
    focusInput?: boolean;
    autoMapping?: boolean;
    autoMappingRoad?: boolean;
    autoMappingJibun?: boolean;
    shorthand?: boolean;
    pleaseReadGuide?: number;
    pleaseReadGuideTimer?: number;
    maxSuggestItems?: number;
    showMoreHName?: boolean;
    showHNameGuide?: boolean;
    showHNameGuideDetail?: boolean;
    hideMapBtn?: boolean;
    hideEngBtn?: boolean;
    alwaysShowEngAddr?: boolean;
    submitMode?: boolean;
    useBannerLink?: boolean;
    theme?: PostcodeTheme;
};
export type PostcodeOpenOptions = {
    q?: string;
    autoClose?: boolean;
    left?: number;
    top?: number;
    popupTitle?: string;
    popupKey?: string;
};
export type ReactKakaoPostcodeHandle = {
    /** Per-call options override openOptions for this invocation only. */
    open: (overrides?: PostcodeOpenOptions) => void;
    /** Dismiss the inline widget. The SDK owns popup windows. */
    close: () => void;
    retry: () => void;
    /** Start a lazy SDK load without opening a popup or embed. */
    preload: () => void;
};
export type UseKakaoPostcodeOptions = {
    onChange: (data: PostcodeCompleteData) => void;
    onClose?: (state: PostcodeCloseState) => void;
    onResize?: (size: PostcodeSize) => void;
    onSearch?: (data: PostcodeSearchData) => void;
    scriptId?: string;
    scriptOptions?: ScriptOptions;
    postcodeOptions?: PostcodeOptions;
    openOptions?: PostcodeOpenOptions;
    mode?: 'embed' | 'popup';
    /** Defer the SDK request until open or preload. Defaults to false. */
    lazy?: boolean;
};
export type UseKakaoPostcodeResult = ReactKakaoPostcodeHandle & {
    /** Attach to an empty div when using embed mode. */
    embedRef: (element: HTMLDivElement | null) => void;
    isReady: boolean;
    isLoading: boolean;
    error: Error | null;
};
export type RKakaoPostcodeProps = UseKakaoPostcodeOptions & {
    className?: string;
    hideDefaultButtons?: boolean;
};
type PostcodeComponent = ForwardRefExoticComponent<RKakaoPostcodeProps & RefAttributes<ReactKakaoPostcodeHandle>>;
/** Headless address search. Defaults to popup so no DOM container is required. */
export declare function useKakaoPostcode(props: UseKakaoPostcodeOptions): UseKakaoPostcodeResult;
declare const ReactKakaoPostcode: PostcodeComponent;
export default ReactKakaoPostcode;
