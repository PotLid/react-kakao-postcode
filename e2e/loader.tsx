import * as React from 'react'
import { createRoot } from 'react-dom/client'
import ReactKakaoPostcode from '../src/index'

const params = new URLSearchParams(location.search)

function ScriptHarness() {
    const [mounted, setMounted] = React.useState({ first: false, second: false })
    const [revision, setRevision] = React.useState(0)
    const [events, setEvents] = React.useState<string[]>([])

    return (
        <>
            {(['first', 'second'] as const).map(name => (
                <React.Fragment key={name}>
                    <button onClick={() => setMounted(prev => ({ ...prev, [name]: !prev[name] }))}>
                        {name}
                    </button>
                    {mounted[name] && (
                        <ReactKakaoPostcode
                            scriptId={params.get('id') ?? undefined}
                            onChange={() => undefined}
                            scriptOptions={{
                                removeScript: !params.has('keep'),
                                callback: () => setEvents(prev => [...prev, `${name} ready ${revision}`]),
                                onError: params.has('defaultError') ? undefined : (error: Error) => setEvents(prev => [...prev, `${name} ${error.name}`]),
                            }}
                        />
                    )}
                </React.Fragment>
            ))}
            <button onClick={() => setRevision(n => n + 1)}>update</button>
            <ul>{events.map((event, i) => <li key={i}>{event}</li>)}</ul>
        </>
    )
}

const root = createRoot(document.getElementById('root')!)
root.render(params.has('strict') ? <React.StrictMode><ScriptHarness /></React.StrictMode> : <ScriptHarness />)
