# React Kakao Postcode

[![npm version](https://img.shields.io/npm/v/react-kakao-postcode?color=15776a)](https://www.npmjs.com/package/react-kakao-postcode)
[![Monthly downloads](https://img.shields.io/npm/dm/react-kakao-postcode)](https://www.npmjs.com/package/react-kakao-postcode)
[![CI](https://github.com/PotLid/react-kakao-postcode/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/PotLid/react-kakao-postcode/actions/workflows/ci.yml)
[![MIT license](https://img.shields.io/github/license/PotLid/react-kakao-postcode)](https://github.com/PotLid/react-kakao-postcode/blob/master/LICENSE)

Search Korean addresses and postal codes in a React form. Embed the Kakao Postcode widget inline or open it in a popup.

[Live demo and API reference](https://potlid.github.io/react-kakao-postcode/) · [한국어 문서](#한국어-문서) · [Kakao guide](https://postcode.map.kakao.com/guide)

## Install

```sh
npm install react-kakao-postcode
```

Requires React and React DOM 16.8 or later. Includes TypeScript declarations, ES modules and CommonJS. The component loads the external Kakao SDK in the browser after mounting. Server rendering does not require a DOM.

## Show the selected address

```tsx
import { useState } from 'react'
import ReactKakaoPostcode from 'react-kakao-postcode'

export default function AddressField() {
  const [address, setAddress] = useState('')

  return (
    <>
      <ReactKakaoPostcode
        onChange={data => setAddress(`[${data.zonecode}] ${data.address}`)}
      />
      <output>{address}</output>
    </>
  )
}
```

By default the **open** button waits for the SDK to load. Selecting a result calls `onChange` and normally closes the widget. Set `openOptions={{ autoClose: false }}` to allow repeated selections.

### Popup mode

```tsx
<ReactKakaoPostcode
  mode="popup"
  openOptions={{ q: '판교역로', popupTitle: '주소 검색' }}
  postcodeOptions={{ theme: { searchBgColor: '#0B65C8' } }}
  onChange={data => {
    const selected = data.userSelectedType === 'J' ? data.jibunAddress : data.roadAddress
    setAddress(selected || data.address)
  }}
/>
```

For checkout forms, preserve the selected road (`R`) or lot (`J`) address and keep `zonecode` as a string. The [bilingual delivery form](https://github.com/PotLid/react-kakao-postcode/blob/master/demo/src/components/Checkout.tsx) puts focus in the editable apartment or unit field after selection.

## Headless hook

Use `useKakaoPostcode` for your own controls. The hook defaults to a popup. Pass the current query to `open()` directly in the click handler so it uses this click’s value and browser activation.

```tsx
import { useState } from 'react'
import { useKakaoPostcode } from 'react-kakao-postcode'

export default function Search() {
  const [query, setQuery] = useState('')
  const [address, setAddress] = useState('')
  const { open, isReady, isLoading, error, retry } = useKakaoPostcode({
    onChange: data => setAddress(data.address),
  })

  return (
    <>
      <input aria-label="검색어" value={query} onChange={e => setQuery(e.target.value)} />
      <button type="button" disabled={!isReady} onClick={() => open({ q: query })}>
        {isLoading ? 'Loading…' : 'Search'}
      </button>
      {error && <button type="button" onClick={retry}>Retry</button>}
      <output>{address}</output>
    </>
  )
}
```

For an inline search, set `mode: 'embed'` and attach the returned `embedRef` to an empty `<div ref={embedRef} />`. Keep that div mounted while searching. `close()` clears the embed. The hook and component share one SDK load.

### Lazy loading

Set `lazy` on the component or pass `lazy: true` to the hook to skip the SDK request on mount. Eager loading remains the default.

```tsx
<ReactKakaoPostcode lazy onChange={data => setAddress(data.address)} />
```

- **Inline** — The first `open()` starts loading and opens the embed once ready. `close()` cancels a pending open. After an error, retry the load and open again.
- **Popup** — Use `preload()` or `ref.current?.preload()` on focus or hover. Call `open()` from a click once `isReady` is true. If the SDK is unavailable, `open()` only starts loading. The built-in controls show **load** first and **open** when ready, so a popup always starts from a user gesture.
- **Idle state** — Before the first request, `isReady` and `isLoading` are both false and `error` is null. [See the hook example](https://github.com/PotLid/react-kakao-postcode/blob/master/demo/src/components/HookSearch.tsx).

### Custom trigger and load errors

```tsx
import { useRef, useState } from 'react'
import ReactKakaoPostcode, { type ReactKakaoPostcodeHandle } from 'react-kakao-postcode'

export default function AddressSearch() {
  const ref = useRef<ReactKakaoPostcodeHandle>(null)
  const [ready, setReady] = useState(false)
  const [message, setMessage] = useState('')

  return (
    <>
      <button type="button" disabled={!ready} onClick={() => ref.current?.open()}>
        Search address
      </button>
      <button type="button" onClick={() => ref.current?.close()}>Close</button>
      <ReactKakaoPostcode
        ref={ref}
        hideDefaultButtons
        scriptOptions={{
          callback: () => setReady(true),
          onError: () => setMessage('Address search is unavailable. Please reload.'),
        }}
        onChange={data => setMessage(data.address)}
      />
      <output>{message}</output>
    </>
  )
}
```

Both `open({ q, autoClose })` and `ref.current?.open({ q, autoClose })` merge overrides with `openOptions` for one call. Later calls use the original defaults. After a load failure, `retry()` or `ref.current?.retry()` retries for all mounted widgets.

With eager loading, wait for `scriptOptions.callback` before enabling a custom trigger. For popups, call it directly from a user gesture. `close()` dismisses an inline embed only. Kakao manages popup windows.

## Props

| Prop | Behavior |
| --- | --- |
| `onChange` | Required. Receives the selected `PostcodeCompleteData`, including `zonecode`, `address`, `roadAddress` and `jibunAddress`. |
| `mode` | The component defaults to `'embed'`. The hook defaults to `'popup'`. |
| `lazy` | Set to `true` to wait for `open()` or `preload()` before requesting the SDK. Defaults to `false`. |
| `postcodeOptions` | [Constructor settings](https://postcode.map.kakao.com/guide#attributes) including size, theme, `showHNameGuide` and `showHNameGuideDetail`. Embeds default to 100% width and height with animation enabled. |
| `openOptions` | `q` and `autoClose` for both modes. `left`, `top`, `popupTitle` and `popupKey` apply to popups. |
| `onClose` | Forwards Kakao’s `FORCE_CLOSE` or `COMPLETE_CLOSE`. Manually hiding an embed does not emit an SDK event. |
| `onResize` | Receives `{ width, height }` when the embed resizes. |
| `onSearch` | Receives `{ q, count }` after a search. |
| `scriptId` | ID for the injected script. Defaults to `kakao-script`. |
| `scriptOptions` | Optional `callback()` when ready, `onError(error)` on load failure and `removeScript` (default `true`). |
| `className` | CSS class on the outer div. |
| `hideDefaultButtons` | Set to `true` to supply your own controls. Defaults to `false`. |

### SDK lifecycle

The component supports `kakao.Postcode` and falls back to `daum.Postcode`. Widgets share a pending SDK request and leave host-provided scripts in place. By default the last widget to unmount removes the tag the library created. Set `removeScript: false` to keep that tag across mounts. A request that stalls for 15 seconds reports an error. Remounting one widget retries the SDK for all mounted widgets. When upgrading from 1.x, rename the old `options` prop to `scriptOptions`.

## 한국어 문서

React에서 카카오 우편번호 서비스를 이용해 한국 주소와 우편번호를 검색할 수 있습니다. React와 React DOM 16.8 이상이 필요합니다.

[라이브 데모 및 API 문서](https://potlid.github.io/react-kakao-postcode/)에서 **KO**를 선택하면 한국어 예제와 속성 설명을 볼 수 있습니다.

```sh
npm install react-kakao-postcode
```

### 기본 사용법

```tsx
import { useState } from 'react'
import ReactKakaoPostcode from 'react-kakao-postcode'

export default function AddressField() {
  const [address, setAddress] = useState('')

  return (
    <>
      <ReactKakaoPostcode
        onChange={data => setAddress(`[${data.zonecode}] ${data.address}`)}
      />
      <output>{address}</output>
    </>
  )
}
```

[배송지 예제](https://github.com/PotLid/react-kakao-postcode/blob/master/demo/src/components/Checkout.tsx)는 사용자가 선택한 도로명 주소나 지번 주소를 표시하고 상세주소 입력란으로 포커스를 옮깁니다. 우편번호 앞자리의 0을 유지하려면 `zonecode`를 문자열로 저장하세요.

### 훅과 다시 시도

[`useKakaoPostcode`](#headless-hook)는 기본적으로 팝업을 엽니다. 클릭 이벤트에서 `open({ q: query })` 또는 `ref.current?.open({ q: query })`을 호출하면 해당 검색에만 입력한 검색어가 적용됩니다. 인라인으로 사용하려면 `mode: 'embed'`를 지정하고 빈 div에 `embedRef`를 연결하세요.

`isReady`와 `isLoading`으로 버튼 상태를 제어하고, 로드에 실패하면 `error`를 확인한 후 `retry()` 또는 `ref.current?.retry()`로 다시 시도하세요.

### 지연 로딩

기본적으로 마운트 시 SDK를 불러옵니다. 컴포넌트에 `lazy`를 추가하거나 훅에 `lazy: true`를 전달하면 처음 필요할 때까지 로딩을 미룹니다.

- 인라인 모드에서는 `open()`을 호출하면 SDK 로딩이 끝난 뒤 위젯이 열립니다. 로딩 중 `close()`를 호출하면 열기 요청을 취소합니다.
- 팝업 모드에서는 입력란에 포커스가 올 때 `preload()` 또는 `ref.current?.preload()`로 미리 준비하고, 준비가 끝나면 클릭 이벤트에서 `open()`을 호출하세요. 준비 전에는 로딩만 시작합니다. 기본 버튼은 **load**에서 **open**으로 바뀝니다.

### 주요 속성

| 속성 | 설명 |
| --- | --- |
| `onChange` | 주소를 선택하면 우편번호(`zonecode`), 주소(`address`), 도로명 주소(`roadAddress`), 지번 주소(`jibunAddress`) 등이 담긴 객체를 받습니다. 필수 속성입니다. |
| `mode` | 기본값은 페이지 안에 표시하는 `'embed'`입니다. 새 창으로 열려면 `'popup'`을 사용하세요. |
| `postcodeOptions` | 크기, 테마, `showHNameGuide`, `showHNameGuideDetail` 등 [생성자 옵션](https://postcode.map.kakao.com/guide#attributes)을 설정합니다. |
| `openOptions` | `q`로 초기 검색어를 지정합니다. `autoClose: false`로 설정하면 여러 번 선택할 수 있습니다. `left`, `top`, `popupTitle`, `popupKey`는 팝업 전용입니다. |
| `onClose` | 카카오 SDK의 `FORCE_CLOSE` 또는 `COMPLETE_CLOSE` 이벤트를 전달합니다. 인라인 위젯을 직접 닫을 때는 호출되지 않습니다. |
| `onResize` / `onSearch` | 인라인 크기가 바뀌면 `{ width, height }`를, 검색 후에는 `{ q, count }`를 전달합니다. |
| `lazy` | `true`이면 열기 또는 미리 불러오기를 요청할 때까지 SDK 로딩을 미룹니다. 기본값은 `false`입니다. |
| `scriptId` | 삽입할 스크립트의 ID입니다. 기본값은 `kakao-script`입니다. |
| `scriptOptions` | 로드가 끝나면 `callback()`이, 실패하면 `onError(error)`가 호출됩니다. `removeScript`의 기본값은 `true`입니다. |
| `className` / `hideDefaultButtons` | 바깥쪽 div에 클래스를 적용하거나 기본 버튼을 숨깁니다. |

기본 로딩 방식에서는 SDK가 준비되면 버튼이 활성화됩니다. [직접 만든 버튼](#custom-trigger-and-load-errors)을 사용할 때는 `scriptOptions.callback`에서 준비 상태를 확인한 뒤 클릭 이벤트에서 `ref.current?.open()`을 호출하세요. `close()`는 인라인 위젯만 닫습니다.

여러 컴포넌트가 SDK 로딩을 공유합니다. 페이지에서 직접 추가한 스크립트는 삭제하지 않습니다. `removeScript: false`로 설정하면 마지막 컴포넌트가 사라져도 스크립트가 유지됩니다. 15초 안에 로드되지 않으면 오류를 알립니다. 컴포넌트 하나를 다시 마운트하면 다른 위젯도 함께 재시도합니다.

1.x에서 업그레이드할 때는 `options` 속성 이름을 `scriptOptions`로 바꿔 주세요.

## Development

Use Node.js 24 for development. Run `npm ci`, `npm run build`, `node e2e/package.mjs`, `npx playwright install --only-shell chromium` and `npm run test:e2e`. For the demo, run `npm --prefix demo ci` and `npm run demo:dev`. Run `npm run demo:build` followed by `npm run test:demo` to test retry behavior against the production build.

[Changelog](https://github.com/PotLid/react-kakao-postcode/blob/master/CHANGELOG.md) · [Releasing](https://github.com/PotLid/react-kakao-postcode/blob/master/RELEASING.md) · [MIT](https://github.com/PotLid/react-kakao-postcode/blob/master/LICENSE)
