import { useEffect, useRef, useState } from 'react'
import ReactKakaoPostcode, {
  type PostcodeCompleteData,
  type ReactKakaoPostcodeHandle,
} from 'react-kakao-postcode'

export default function Checkout({ lang = 'ko' }: { lang?: 'ko' | 'en' }) {
  const ko = lang === 'ko'
  const widget = useRef<ReactKakaoPostcodeHandle>(null)
  const detail = useRef<HTMLInputElement>(null)
  const [sdk, setSdk] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [data, setData] = useState<PostcodeCompleteData | null>(null)
  const selected = data?.userSelectedType === 'J' ? data.jibunAddress : data?.roadAddress
  const address = selected || data?.address || ''

  useEffect(() => {
    if (data) detail.current?.focus()
  }, [data])

  return (
    <fieldset className="checkout">
      <legend>{ko ? '배송지' : 'Delivery address'}</legend>
      <div className="postcode-row">
        <label>
          {ko ? '우편번호' : 'Postcode'}
          <input name="zonecode" readOnly value={data?.zonecode ?? ''} />
        </label>
        <button type="button" disabled={sdk !== 'ready'} onClick={() => widget.current?.open()}>
          {ko ? '주소 검색' : 'Search address'}
        </button>
      </div>
      <ReactKakaoPostcode
        ref={widget}
        hideDefaultButtons
        scriptOptions={{
          removeScript: false,
          callback: () => setSdk('ready'),
          onError: () => setSdk('failed'),
        }}
        onChange={setData}
      />
      {sdk === 'loading' && <p role="status">{ko ? '불러오는 중…' : 'Loading…'}</p>}
      {sdk === 'failed' && (
        <div role="alert">
          {ko ? '주소 검색을 불러오지 못했습니다.' : 'Address search failed to load.'}
          <button type="button" onClick={() => {
            setSdk('loading')
            widget.current?.retry()
          }}>{ko ? '다시 시도' : 'Retry'}</button>
        </div>
      )}
      <label>
        {ko ? '기본주소' : 'Street or lot address'}
        <input name="address" readOnly value={address} />
      </label>
      <label>
        {ko ? '상세주소' : 'Address details'}
        <input key={address} ref={detail} name="addressDetail" placeholder={ko ? '동·호수 등' : 'Building, apartment, unit'} />
      </label>
    </fieldset>
  )
}
