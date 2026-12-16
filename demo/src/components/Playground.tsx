import { useRef, useState, type KeyboardEvent } from 'react'
import ReactKakaoPostcode, { type PostcodeCompleteData, type ReactKakaoPostcodeHandle } from 'react-kakao-postcode'
import CodeBlock from './CodeBlock'
import { addressExample, type Lang } from '../content'

const TABS = ['embed', 'popup', 'theme', 'ref'] as const
type Tab = typeof TABS[number]

const TAB_LABELS: Record<Tab, Record<Lang, string>> = {
  embed: { en: 'Embed (default)', ko: '인라인 삽입 (기본)' },
  popup: { en: 'Popup mode', ko: '팝업 모드' },
  theme: { en: 'Custom theme', ko: '커스텀 테마' },
  ref: { en: 'Custom trigger (ref)', ko: '커스텀 트리거 (ref)' },
}

const THEME_OPTIONS = {
  animation: true,
  autoMappingRoad: false,
  theme: { bgColor: '#0B1220', searchBgColor: '#0B65C8', queryTextColor: '#FFFFFF' },
}

const CODE: Record<Tab, string> = {
  embed: addressExample(),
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
  ref: `
import { useRef } from 'react';
import ReactKakaoPostcode, {
  type ReactKakaoPostcodeHandle,
} from 'react-kakao-postcode';

export default function AddressField() {
  const ref = useRef<ReactKakaoPostcodeHandle>(null);

  return (
    <>
      <ReactKakaoPostcode
        ref={ref}
        hideDefaultButtons
        onChange={(data) => console.log(data)}
      />
      <button type="button" onClick={() => ref.current?.open()}>
        주소 검색
      </button>
    </>
  );
}
  `,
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

export default function Playground({ lang }: { lang: Lang }) {
  const [tab, setTab] = useState<Tab>('embed')
  const [result, setResult] = useState<PostcodeCompleteData | null>(null)
  const [sdk, setSdk] = useState<'loading' | 'ready' | 'failed'>('loading')
  const refHandle = useRef<ReactKakaoPostcodeHandle>(null)

  function selectTab(next: Tab) {
    if (next === tab) return
    setTab(next)
    setResult(null)
    if (sdk === 'failed') setSdk('loading')
  }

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
    selectTab(next)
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
            onClick={() => selectTab(t)}
            onKeyDown={(event) => navigate(event, index)}
          >
            {TAB_LABELS[t][lang]}
          </button>
        ))}
      </div>

      <div className="playground-grid" id="playground-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        <div className="playground-demo">
          <ReactKakaoPostcode
            key={tab}
            ref={refHandle}
            scriptOptions={{
              removeScript: false,
              callback: () => setSdk('ready'),
              onError: () => setSdk('failed'),
            }}
            mode={tab === 'popup' ? 'popup' : 'embed'}
            openOptions={tab === 'popup' ? { autoClose: true } : undefined}
            postcodeOptions={tab === 'theme' ? THEME_OPTIONS : undefined}
            hideDefaultButtons={tab === 'ref'}
            onChange={setResult}
          />
          {tab === 'ref' && (
            <button type="button" disabled={sdk !== 'ready'} className="btn-primary" onClick={() => refHandle.current?.open()}>
              {lang === 'en' ? 'Search address' : '주소 검색'}
            </button>
          )}

          <div className="result-box" aria-live="polite">
            {sdk === 'loading' && (
              <p className="result-empty">{lang === 'en' ? 'Loading Kakao Postcode…' : '카카오 우편번호 서비스 로딩 중…'}</p>
            )}
            {sdk === 'failed' && (
              <p>{lang === 'en'
                ? 'Could not load Kakao Postcode. Check your connection and reload the page.'
                : '카카오 우편번호 서비스를 불러오지 못했습니다. 인터넷 연결을 확인한 후 새로고침해 주세요.'}</p>
            )}
            {sdk === 'ready' && <ResultPreview data={result} lang={lang} />}
          </div>
        </div>

        <CodeBlock code={CODE[tab]} />
      </div>
    </div>
  )
}
