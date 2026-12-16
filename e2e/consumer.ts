import { createElement, createRef } from 'react'
import Postcode, {
    useKakaoPostcode,
    type ReactKakaoPostcodeHandle,
    type RKakaoPostcodeProps,
} from 'react-kakao-postcode'

const props: RKakaoPostcodeProps = {
    onChange(data) {
        const zonecode: string = data.zonecode
        console.log(zonecode, data.userSelectedType)
    },
    scriptOptions: { onError: error => console.error(error.message) },
    postcodeOptions: { showHNameGuide: true },
}
const ref = createRef<ReactKakaoPostcodeHandle>()
createElement(Postcode, { ...props, ref })
ref.current?.preload()
ref.current?.open()
ref.current?.open({ q: '판교' })
ref.current?.close()
ref.current?.retry()

export function Headless() {
    const { isReady, isLoading, error, open, close, retry, preload, embedRef } = useKakaoPostcode({
        lazy: true,
        mode: 'embed',
        onChange: props.onChange,
    })
    const failure: Error | null = error
    const disabled: boolean = isLoading || !isReady
    return createElement('section', null,
        createElement('div', { ref: embedRef }),
        createElement('button', { disabled, onFocus: preload, onClick: () => open({ q: '판교', autoClose: false }) }),
        createElement('button', { onClick: close }),
        failure && createElement('button', { onClick: retry }, failure.message),
    )
}
