export interface Options {
    callback?: () => void;
    onError?: (error: Error) => void;
    removeScript?: boolean;
}
export declare const useClientLayoutEffect: typeof import('react').useLayoutEffect;
export declare function useLatest<T>(value: T): {
    readonly current: T;
};
type Result = 'loading' | 'ready' | Error;
export declare function createScriptLoader(src: string, getPostcode: () => unknown): (id: string, options?: Options, lazy?: boolean) => {
    result: "idle" | Result;
    retry: () => void;
    preload: () => void;
};
export {};
