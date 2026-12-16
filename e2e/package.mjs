// Exercise the built package through its public entry points in a DOM-free process.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import Postcode from 'react-kakao-postcode'

const require = createRequire(import.meta.url)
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
