// Exercise the built package through its public entry points in a DOM-free process.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import Postcode from 'react-kakao-postcode'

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
const commonJS = require('react-kakao-postcode').default
for (const component of [Postcode, commonJS]) {
    const html = renderToStaticMarkup(createElement(component, { onChange: () => {} }))
    assert.match(html, /<button[^>]*>open<\/button>/)
    assert.doesNotMatch(html, /<script|<style/)
    assert.equal(renderToStaticMarkup(createElement(component, {
        mode: 'popup', hideDefaultButtons: true, onChange: () => {},
    })), '<div></div>')
}
