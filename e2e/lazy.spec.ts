import { test, expect, type Page } from '@playwright/test'
import path from 'node:path'

// A held response lets us observe the cold state and cancel work before readiness.
async function setup(page: Page, options = '') {
    let release!: () => void
    const gate = new Promise<void>(resolve => { release = resolve })
    let requests = 0
    await page.route('https://t1.kakaocdn.net/**', async route => {
        requests++
        await gate
        await route.fulfill({ path: path.join(__dirname, 'fake-daum.js') })
    })
    await page.goto('/loader.html?lazy' + options)
    return { release, requests: () => requests }
}

test('lazy component loads only on demand and shares its first request', async ({ page }) => {
    const load = await setup(page)
    await page.getByText('first').click()
    await page.getByText('second').click()
    const buttons = page.getByRole('button', { name: 'open' })
    await expect(buttons.first()).toBeEnabled()
    await expect(page.locator('#kakao-script')).toHaveCount(0)
    await buttons.first().click()
    await buttons.last().click()
    await expect(buttons.first()).toBeDisabled()
    load.release()
    await expect(page.getByTestId('fake-embed-marker')).toHaveCount(2)
    expect(load.requests()).toBe(1)
})

test('hook queues the clicked query, then opens the embed once', async ({ page }) => {
    const load = await setup(page, '&hook&embed&strict')
    const state = page.locator('output')
    await expect(state).toHaveText('idle')
    await page.getByText('find').click()
    await expect(state).toHaveText('loading')
    await page.locator('input').fill('another query')
    load.release()
    await expect(state).toHaveText('ready')
    await expect(page.getByTestId('fake-embed-marker')).toHaveCount(1)
    expect(await page.evaluate(() => (window as any).__postcodeCalls[0].embedOpenOptions))
        .toEqual({ q: '판교역로', autoClose: false })
})

test('closing a pending embed cancels the open, without discarding the SDK', async ({ page }) => {
    const load = await setup(page, '&hook&embed')
    await page.getByText('find').click()
    await page.getByText('dismiss').click()
    load.release()
    await expect(page.locator('output')).toHaveText('ready')
    expect(await page.evaluate(() => (window as any).__postcodeCalls)).toEqual([])
    await page.getByText('defaults').click()
    await expect(page.getByTestId('fake-embed-marker')).toHaveCount(1)
    expect(load.requests()).toBe(1)
})

for (const action of ['find', 'preload']) {
    test('popup ' + action + ' waits for a fresh gesture after cold loading', async ({ page }) => {
        const load = await setup(page, '&hook')
        await expect(page.locator('output')).toHaveText('idle')
        await page.getByText(action).click()
        await expect(page.locator('output')).toHaveText('loading')
        load.release()
        await expect(page.locator('output')).toHaveText('ready')
        expect(await page.evaluate(() => (window as any).__postcodeCalls)).toEqual([])
        await page.getByText('find').click()
        expect(await page.evaluate(() => (window as any).__postcodeCalls[0].openOpenOptions.q)).toBe('판교역로')
        expect(load.requests()).toBe(1)
    })
}

test('cold popup controls label the separate load and open actions', async ({ page }) => {
    const load = await setup(page, '&popup')
    await page.getByText('first').click()
    await page.getByRole('button', { name: 'load', exact: true }).click()
    load.release()
    await page.getByRole('button', { name: 'open' }).click()
    expect(await page.evaluate(() => (window as any).__postcodeCalls.length)).toBe(1)
})

test('a pending embed ignores new defaults introduced after the click', async ({ page }) => {
    const load = await setup(page, '&hook&embed&dynamic')
    await page.getByText('defaults').click()
    await expect(page.locator('output')).toHaveText('loading')
    await page.locator('input').fill('changed')
    load.release()
    await expect(page.getByTestId('fake-embed-marker')).toHaveCount(1)
    expect(await page.evaluate(() => (window as any).__postcodeCalls[0].embedOpenOptions)).toEqual({})
    await page.getByText('dismiss').click()
    await page.getByText('defaults').click()
    expect(await page.evaluate(() => (window as any).__postcodeCalls[1].embedOpenOptions))
        .toEqual({ q: 'changed', autoClose: false })
})
