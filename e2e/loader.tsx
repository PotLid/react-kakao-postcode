import * as React from 'react'
import { createRoot } from 'react-dom/client'
import ReactKakaoPostcode, { useKakaoPostcode, type ReactKakaoPostcodeHandle } from '../src/index'

const params = new URLSearchParams(location.search)

function Headless() {
    const [address, setAddress] = React.useState('')
    const [query, setQuery] = React.useState('판교역로')
    const { open, close, retry, preload, isLoading, isReady, error, embedRef } = useKakaoPostcode({
        lazy: params.has('lazy'),
        mode: params.has('embed') ? 'embed' : undefined,
        onChange: data => setAddress(data.address),
        openOptions: params.has('dynamic') ? (query === '판교역로' ? {} : { q: query, autoClose: false })
            : { q: 'default', autoClose: false },
    })
    return (
        <section>
            <output>{isReady ? 'ready' : isLoading ? 'loading' : error ? 'error' : 'idle'}</output>
            <input value={query} onChange={event => setQuery(event.target.value)} />
            <button onClick={() => open({ q: query })}>find</button>
            <button onClick={() => open()}>defaults</button>
            <button onClick={close}>dismiss</button>
            <button onClick={preload}>preload</button>
            <button onClick={retry}>retry</button>
            {params.has('embed') && <div ref={embedRef} />}
            <p>{address}</p>
        </section>
    )
}

function ScriptHarness() {
    const [mounted, setMounted] = React.useState({ first: false, second: false })
    const [revision, setRevision] = React.useState(0)
    const [events, setEvents] = React.useState<string[]>([])
    const first = React.useRef<ReactKakaoPostcodeHandle>(null)

    function record(name: string, event: string) {
        setEvents(prev => [...prev, `${name} ${event}`])
        if (name === 'first' && params.has('throw')) throw new Error('intentional subscriber error')
    }

    return (
        <>
            {(['first', 'second'] as const).map(name => (
                <React.Fragment key={name}>
                    <button onClick={() => setMounted(prev => ({ ...prev, [name]: !prev[name] }))}>
                        {name}
                    </button>
                    {mounted[name] && (
                        <ReactKakaoPostcode
                            ref={name === 'first' ? first : undefined}
                            mode={params.has('popup') ? 'popup' : 'embed'}
                            lazy={params.has('lazy')}
                            scriptId={params.get('id') ?? undefined}
                            onChange={() => undefined}
                            scriptOptions={{
                                removeScript: !params.has('keep'),
                                callback: () => record(name, `ready ${revision}`),
                                onError: params.has('defaultError') ? undefined : error => record(name, error.name),
                            }}
                        />
                    )}
                </React.Fragment>
            ))}
            <button onClick={() => setMounted({ first: true, second: true })}>both</button>
            <button onClick={() => setMounted({ first: false, second: true })}>replace</button>
            <button onClick={() => first.current?.retry()}>recover</button>
            <button onClick={() => setRevision(n => n + 1)}>update</button>
            {params.has('hook') && <Headless />}
            <ul>{events.map((event, i) => <li key={i}>{event}</li>)}</ul>
        </>
    )
}

const root = createRoot(document.getElementById('root')!)
root.render(params.has('strict') ? <React.StrictMode><ScriptHarness /></React.StrictMode> : <ScriptHarness />)
