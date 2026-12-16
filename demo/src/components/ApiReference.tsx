import { propRows, postcodeOptionKeys, themeKeys, completeDataKeys, type Lang } from '../content'

export default function ApiReference({ lang }: { lang: Lang }) {
  return (
    <div className="api-reference">
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Prop</th>
              <th>{lang === 'en' ? 'Type' : '타입'}</th>
              <th>{lang === 'en' ? 'Default' : '기본값'}</th>
              <th>{lang === 'en' ? 'Description' : '설명'}</th>
            </tr>
          </thead>
          <tbody>
            {propRows.map((row) => (
              <tr key={row.name}>
                <td><code>{row.name}</code></td>
                <td><code className="type-cell">{row.type}</code></td>
                <td><code>{row.def}</code></td>
                <td>{row.desc[lang]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>{lang === 'en' ? 'Component ref' : '컴포넌트 ref'}</h3>
      <p className="muted">
        {lang === 'en'
          ? 'Use ref.current?.preload() to load the SDK without opening it. ref.current?.open(overrides) optionally overrides openOptions for one search. ref.current?.retry() retries a failed load. ref.current?.close() dismisses inline widgets only.'
          : 'ref.current?.preload()는 위젯을 열지 않고 SDK만 불러옵니다. ref.current?.open(overrides)으로 한 번의 검색에만 openOptions를 덮어쓸 수 있습니다. ref.current?.retry()로 로딩을 재시도하고 ref.current?.close()로 인라인 위젯만 닫을 수 있습니다.'}
      </p>
      <h3>useKakaoPostcode</h3>
      <p className="muted">
        {lang === 'en'
          ? 'The hook defaults to popup mode. With lazy enabled, call preload() on input focus. Call open({ q }) from a click when isReady is true. Use isLoading for progress and retry() on error. For inline search, set mode to "embed", attach embedRef to an empty div and call close() to dismiss it.'
          : '훅의 기본 모드는 팝업입니다. lazy 모드에서는 입력란에 포커스가 오면 preload()를 호출하세요. isReady가 true일 때 클릭 이벤트에서 open({ q })를 호출하세요. isLoading으로 로딩 상태를 표시하고 error가 있으면 retry()를 호출하세요. 인라인 검색은 mode를 "embed"로 설정하고 빈 div에 embedRef를 연결하세요. close()로 닫을 수 있습니다.'}
      </p>

      <h3>{lang === 'en' ? 'Lazy loading' : '지연 로딩'}</h3>
      <p className="muted">
        {lang === 'en'
          ? 'Before loading starts, isReady and isLoading are both false and error is null. The first open() loads the SDK and opens an inline widget automatically. A popup needs a user gesture, so if the SDK was not ready, click again after loading.'
          : '로딩 전에는 isReady와 isLoading이 모두 false이고 error는 null입니다. 인라인 위젯은 첫 open() 호출로 SDK를 불러온 뒤 자동으로 열립니다. 팝업은 사용자 동작이 필요하므로 SDK가 준비되지 않았다면 로딩이 끝난 뒤 다시 클릭하세요.'}
      </p>

      <div className="key-lists">
        <div>
          <h3>PostcodeOptions</h3>
          <p className="muted">
            {lang === 'en'
              ? 'showHNameGuide defaults to false and is ignored when showMoreHName is true. When the guide is active, showHNameGuideDetail defaults to true.'
              : 'showHNameGuide의 기본값은 false이며 showMoreHName이 true이면 무시됩니다. 안내를 표시할 때 showHNameGuideDetail의 기본값은 true입니다.'}
          </p>
          <ul className="key-chips">
            {postcodeOptionKeys.map((k) => <li key={k}><code>{k}</code></li>)}
          </ul>
        </div>

        <div>
          <h3>theme</h3>
          <ul className="key-chips">
            {themeKeys.map((k) => <li key={k}><code>{k}</code></li>)}
          </ul>
        </div>

        <div>
          <h3>PostcodeCompleteData</h3>
          <p className="muted">
            {lang === 'en'
              ? 'Address fields available in onChange.'
              : '주소 선택 시 onChange로 전달되는 필드입니다.'}
          </p>
          <ul className="key-chips">
            {completeDataKeys.map((k) => <li key={k}><code>{k}</code></li>)}
          </ul>
        </div>
      </div>
    </div>
  )
}
