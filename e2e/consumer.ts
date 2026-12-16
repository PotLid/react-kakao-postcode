import { createElement, createRef } from 'react'
import Postcode, { type ReactKakaoPostcodeHandle, type RKakaoPostcodeProps } from 'react-kakao-postcode'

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
ref.current?.open()
ref.current?.close()
