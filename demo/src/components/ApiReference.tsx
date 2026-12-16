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

      <p className="muted">
        {lang === 'en'
          ? 'Use ref.current?.open() in either mode. ref.current?.close() dismisses embedded widgets only.'
          : '두 모드 모두 ref.current?.open()으로 열 수 있습니다. ref.current?.close()는 인라인 위젯만 닫습니다.'}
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
