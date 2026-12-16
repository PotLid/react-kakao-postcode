import { useState } from 'react'
import { useKakaoPostcode } from 'react-kakao-postcode'

export default function HookSearch({ lang = 'ko' }: { lang?: 'ko' | 'en' }) {
  const ko = lang === 'ko'
  const [query, setQuery] = useState('판교역로 166')
  const [result, setResult] = useState('')
  const { open, isReady, isLoading, error, retry } = useKakaoPostcode({
    scriptOptions: { removeScript: false },
    onChange(data) {
      const selected = data.userSelectedType === 'J' ? data.jibunAddress : data.roadAddress
      setResult(`[${data.zonecode}] ${selected || data.address}`)
    },
  })

  return (
    <form className="checkout" onSubmit={event => event.preventDefault()}>
      <div className="postcode-row">
        <label>
          {ko ? '검색어' : 'Search term'}
          <input value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <button type="submit" disabled={!isReady} onClick={() => open({ q: query.trim() })}>
          {ko ? '팝업 열기' : 'Open popup'}
        </button>
      </div>
      {isLoading && <p role="status">{ko ? '불러오는 중…' : 'Loading…'}</p>}
      {error && (
        <div role="alert">
          {ko ? '주소 검색을 불러오지 못했습니다.' : 'Address search failed to load.'}
          <button type="button" onClick={() => retry()}>{ko ? '다시 시도' : 'Retry'}</button>
        </div>
      )}
      <output>{result}</output>
    </form>
  )
}
