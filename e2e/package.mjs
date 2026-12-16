// Exercise the built package through its public entry points in a DOM-free process.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import Postcode, { useKakaoPostcode } from 'react-kakao-postcode'

const require = createRequire(import.meta.url)
const esm = new URL(import.meta.resolve('react-kakao-postcode'))
const cjs = require.resolve('react-kakao-postcode')
assert.match(esm.pathname, /\.mjs$/)
assert.match(cjs, /\.js$/)
for (const file of [esm, cjs]) {
    // CommonJS may emit 'use strict' before the client directive.
    assert.match(readFileSync(file, 'utf8'), /^\s*(?:["']use strict["'];\s*)?["']use client["'];/)
}

const { createElement } = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const commonJS = require('react-kakao-postcode')

function Headless({ usePostcode }) {
    const search = usePostcode({ mode: 'embed', onChange: () => {} })
    assert.equal(search.isReady, false)
    assert.equal(typeof search.isLoading, 'boolean')
    assert.equal(search.error, null)
    for (const method of ['open', 'close', 'retry', 'preload']) assert.equal(typeof search[method], 'function')
    assert.ok(search.embedRef)
    return createElement('div', { ref: search.embedRef })
}

for (const [component, usePostcode] of [[Postcode, useKakaoPostcode], [commonJS.default, commonJS.useKakaoPostcode]]) {
    assert.equal(renderToStaticMarkup(createElement(Headless, { usePostcode })), '<div></div>')
    const html = renderToStaticMarkup(createElement(component, { onChange: () => {} }))
    assert.match(html, /<button[^>]*>open<\/button>/)
    assert.doesNotMatch(html, /<script|<style/)
    assert.equal(renderToStaticMarkup(createElement(component, {
        mode: 'popup', hideDefaultButtons: true, onChange: () => {},
    })), '<div></div>')
}
