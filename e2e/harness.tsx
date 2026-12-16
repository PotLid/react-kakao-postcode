import * as React from 'react'
import { createRoot } from 'react-dom/client'
import ReactKakaoPostcode, { useKakaoPostcode, ReactKakaoPostcodeHandle, PostcodeCompleteData } from '../src/index'

const { useState, useRef } = React

function DefaultEmbedScenario() {
    const [result, setResult] = useState<PostcodeCompleteData | null>(null)
    const detail = useRef<HTMLInputElement>(null)
    return (
        <section data-testid="scenario-default">
            <ReactKakaoPostcode onChange={data => { setResult(data); detail.current?.focus() }} />
            <input aria-label="상세주소" ref={detail} />
            <pre data-testid="scenario-default-result">{result ? JSON.stringify(result) : ''}</pre>
        </section>
    )
}

function PopupScenario() {
    const [result, setResult] = useState<PostcodeCompleteData | null>(null)
    return (
        <section data-testid="scenario-popup">
            <ReactKakaoPostcode
                mode="popup"
                openOptions={{ q: 'seed-query', autoClose: false }}
                onChange={(data) => setResult(data)}
            />
            <pre data-testid="scenario-popup-result">{result ? JSON.stringify(result) : ''}</pre>
        </section>
    )
}

function CustomRefScenario() {
    const ref = useRef<ReactKakaoPostcodeHandle>(null)
    const [result, setResult] = useState<PostcodeCompleteData | null>(null)
    return (
        <section data-testid="scenario-ref">
            <ReactKakaoPostcode ref={ref} hideDefaultButtons onChange={(data) => setResult(data)} />
            <button data-testid="scenario-ref-trigger" onClick={() => ref.current && ref.current.open()}>custom open</button>
            <button data-testid="scenario-ref-seed" onClick={() => ref.current?.open({ q: '판교', autoClose: false })}>seed</button>
            <button data-testid="scenario-ref-close" onClick={() => ref.current && ref.current.close()}>custom close</button>
            <pre data-testid="scenario-ref-result">{result ? JSON.stringify(result) : ''}</pre>
        </section>
    )
}

function OptionsScenario() {
    return (
        <section data-testid="scenario-options">
            <ReactKakaoPostcode
                onChange={() => undefined}
                postcodeOptions={{
                    width: 640,
                    height: 480,
                    animation: false,
                    autoMappingRoad: false,
                    theme: { bgColor: '#123456' },
                }}
                openOptions={{ q: 'options-query' }}
            />
        </section>
    )
}

function CallbacksScenario() {
    const [closeState, setCloseState] = useState('')
    const [size, setSize] = useState<{ width: number, height: number } | null>(null)
    const [search, setSearch] = useState<{ q: string, count: number } | null>(null)
    return (
        <section data-testid="scenario-callbacks">
            <ReactKakaoPostcode
                onChange={() => undefined}
                onClose={(state) => setCloseState(state)}
                onResize={(s) => setSize(s)}
                onSearch={(data) => setSearch(data)}
            />
            <pre data-testid="scenario-callbacks-close">{closeState}</pre>
            <pre data-testid="scenario-callbacks-resize">{size ? JSON.stringify(size) : ''}</pre>
            <pre data-testid="scenario-callbacks-search">{search ? JSON.stringify(search) : ''}</pre>
        </section>
    )
}

function SessionScenario() {
    const [mode, setMode] = useState<'embed' | 'popup'>('embed')
    const [revision, setRevision] = useState(1)
    const [result, setResult] = useState('')
    const handle = useRef<ReactKakaoPostcodeHandle>(null)
    return (
        <section data-testid="session">
            <ReactKakaoPostcode
                ref={handle}
                mode={mode}
                onChange={data => setResult(revision + '-' + data.zonecode)}
                openOptions={{ autoClose: false }}
            />
            <button onClick={() => setMode(mode === 'embed' ? 'popup' : 'embed')}>switch</button>
            <button onClick={() => setRevision(revision + 1)}>update</button>
            <button onClick={() => { handle.current?.open(); handle.current?.open() }}>twice</button>
            <output>{result}</output>
        </section>
    )
}

// Save the actual handle a parent might pass to an async task before leaving a form.
function HookProbe({ mode, save }: { mode: 'embed' | 'popup', save: (open: () => void) => void }) {
    const search = useKakaoPostcode({ mode, lazy: true, onChange: () => {} })
    const [states, setStates] = useState<string[]>([])
    React.useLayoutEffect(() => {
        setStates(prev => [...prev, search.isLoading ? 'loading' : search.isReady ? 'ready' : 'idle'])
    }, [search.isLoading, search.isReady])
    return (
        <>
            {mode === 'embed' && <div ref={search.embedRef} />}
            <button onClick={() => save(search.open)}>save</button>
            <button onClick={() => search.open()}>show</button>
            <output>{states.join(' ')}</output>
        </>
    )
}

function ProbeScenario() {
    const [mode, setMode] = useState<'embed' | 'popup' | null>('popup')
    const saved = useRef<() => void>(() => {})
    return (
        <section data-testid="probe">
            {mode && <HookProbe mode={mode} save={open => { saved.current = open }} />}
            <button onClick={() => setMode('embed')}>inline</button>
            <button onClick={() => setMode(null)}>unmount</button>
            <button onClick={() => saved.current()}>invoke</button>
        </section>
    )
}

function App() {
    return (
        <React.Fragment>
            <DefaultEmbedScenario />
            <PopupScenario />
            <CustomRefScenario />
            <OptionsScenario />
            <CallbacksScenario />
            <SessionScenario />
            <ProbeScenario />
        </React.Fragment>
    )
}

const container = document.getElementById('root')
if (container) {
    createRoot(container).render(<App />)
}
