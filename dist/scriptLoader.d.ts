export interface Options {
    callback?: () => void;
    onError?: (error: Error) => void;
    removeScript?: boolean;
}
export declare const useClientLayoutEffect: typeof import('react').useLayoutEffect;
export declare function useLatest<T>(value: T): {
    readonly current: T;
};
export default function useScript(src: string, id: string, getPostcode: () => unknown, options?: Options): "error" | "loading" | "ready";
