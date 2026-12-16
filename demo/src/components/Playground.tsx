import { useState, type KeyboardEvent } from 'react'
import { useKakaoPostcode, type PostcodeCompleteData } from 'react-kakao-postcode'
import CodeBlock from './CodeBlock'
import Checkout from './Checkout'
import checkoutExample from './Checkout.tsx?raw'
import HookSearch from './HookSearch'
import hookExample from './HookSearch.tsx?raw'
import { addressExample, type Lang } from '../content'

const TABS = ['embed', 'popup', 'theme', 'ref', 'hook'] as const
type Tab = typeof TABS[number]

const TAB_LABELS: Record<Tab, Record<Lang, string>> = {
  embed: { en: 'Lazy embed', ko: '인라인 지연 로딩' },
  popup: { en: 'Popup mode', ko: '팝업 모드' },
  theme: { en: 'Custom theme', ko: '커스텀 테마' },
  ref: { en: 'Custom trigger (ref)', ko: '커스텀 트리거 (ref)' },
  hook: { en: 'Headless hook', ko: '헤드리스 훅' },
}

const THEME_OPTIONS = {
  animation: true,
  autoMappingRoad: false,
  theme: { bgColor: '#0B1220', searchBgColor: '#0B65C8', queryTextColor: '#FFFFFF' },
}

const CODE: Record<Tab, string> = {
  embed: addressExample(`
      lazy`),
  popup: addressExample(`
      mode="popup"
      openOptions={{ autoClose: true }}`),
  theme: addressExample(`
      postcodeOptions={{
        animation: true,
        autoMappingRoad: false,
        theme: {
          bgColor: '#0B1220',
          searchBgColor: '#0B65C8',
          queryTextColor: '#FFFFFF',
        },
      }}`),
  ref: checkoutExample,
  hook: hookExample,
}

function ResultPreview({ data, lang }: { data: PostcodeCompleteData | null, lang: Lang }) {
  if (!data) {
    return (
      <p className="result-empty">
        {lang === 'en' ? 'No address selected yet.' : '아직 선택된 주소가 없습니다.'}
      </p>
    )
  }
  return (
    <dl className="result-grid">
      <dt>zonecode</dt><dd>{data.zonecode}</dd>
      <dt>address</dt><dd>{data.address}</dd>
      <dt>roadAddress</dt><dd>{data.roadAddress}</dd>
      <dt>buildingName</dt><dd>{data.buildingName || '—'}</dd>
    </dl>
  )
}

function WidgetExample({ tab, lang }: { tab: Tab, lang: Lang }) {
  const ko = lang === 'ko'
  const popup = tab === 'popup'
  const [result, setResult] = useState<PostcodeCompleteData | null>(null)
  const { open, close, retry, embedRef, isReady, isLoading, error } = useKakaoPostcode({
    mode: popup ? 'popup' : 'embed',
    lazy: tab === 'embed',
    openOptions: popup ? { autoClose: true } : undefined,
    postcodeOptions: tab === 'theme' ? THEME_OPTIONS : undefined,
    scriptOptions: { removeScript: false },
    onChange: setResult,
  })

  return (
    <>
      {!popup && <div ref={embedRef} />}
      <button type="button" disabled={isLoading || !!error} onClick={() => open()}>
        {ko ? '열기' : 'open'}
      </button>
      {!popup && (
        <button type="button" onClick={close}>{ko ? '닫기' : 'close'}</button>
      )}

      <div className="result-box" aria-live="polite">
        {!isReady && !isLoading && !error && (
          <p className="result-empty">{ko ? '처음 열 때 카카오 우편번호 서비스를 불러옵니다.' : 'The first open loads Kakao Postcode.'}</p>
        )}
        {isLoading && (
          <p className="result-empty">{ko ? '카카오 우편번호 서비스를 불러오는 중…' : 'Loading Kakao Postcode…'}</p>
        )}
        {error && (
          <div role="alert">
            {ko ? '카카오 우편번호 서비스를 불러오지 못했습니다.' : 'Could not load Kakao Postcode.'}
            <button type="button" onClick={retry}>{ko ? '다시 시도' : 'Retry'}</button>
          </div>
        )}
        {isReady && <ResultPreview data={result} lang={lang} />}
      </div>
    </>
  )
}

export default function Playground({ lang }: { lang: Lang }) {
  const [tab, setTab] = useState<Tab>('embed')

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: Tab
    switch (event.key) {
      case 'ArrowLeft': next = TABS[(index + TABS.length - 1) % TABS.length]; break
      case 'ArrowRight': next = TABS[(index + 1) % TABS.length]; break
      case 'Home': next = TABS[0]; break
      case 'End': next = TABS[TABS.length - 1]; break
      default: return
    }
    event.preventDefault()
    setTab(next)
    document.getElementById(`tab-${next}`)?.focus()
  }

  return (
    <div className="playground">
      <div className="tabs" role="tablist" aria-label={lang === 'en' ? 'Examples' : '예제'}>
        {TABS.map((t, index) => (
          <button
            key={t}
            id={`tab-${t}`}
            type="button"
            role="tab"
            aria-controls="playground-panel"
            aria-selected={tab === t}
            tabIndex={tab === t ? 0 : -1}
            className={`tab ${tab === t ? 'tab-active' : ''}`}
            onClick={() => setTab(t)}
            onKeyDown={(event) => navigate(event, index)}
          >
            {TAB_LABELS[t][lang]}
          </button>
        ))}
      </div>

      <div className="playground-grid" id="playground-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        <div className="playground-demo">
          {tab === 'ref' && <Checkout lang={lang} />}
          {tab === 'hook' && <HookSearch lang={lang} />}
          {tab !== 'ref' && tab !== 'hook' && <WidgetExample key={tab} tab={tab} lang={lang} />}
        </div>

        <CodeBlock code={CODE[tab]} />
      </div>
    </div>
  )
}
