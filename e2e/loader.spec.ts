import { test, expect, type Page } from '@playwright/test'

const sdkUrl = 'https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js'
const sdk = {
    contentType: 'application/javascript',
    body: 'window.sdkRuns = (window.sdkRuns || 0) + 1; window.kakao = { Postcode: function () {} }',
}

// Hold the real script request until the test finishes mounting and updating consumers.
async function delaySdk(page: Page, query = '') {
    let release!: () => void
    const gate = new Promise<void>(resolve => { release = resolve })
    let requests = 0
    await page.route(sdkUrl, async route => {
        requests++
        await gate
        await route.fulfill(sdk)
    })
    await page.goto('/loader.html' + query)
    return { release, requests: () => requests }
}

for (const outcome of ['success', 'failure']) {
    test(`a throwing ${outcome} callback cannot block another subscriber`, async ({ page }) => {
        const errors: string[] = []
        page.on('pageerror', error => { errors.push(error.message) })
        const success = outcome === 'success'
        await page.route(sdkUrl, route => success ? route.fulfill(sdk) : route.abort())
        await page.goto('/loader.html?throw')
        await page.getByText('both').click()

        const event = success ? 'ready 0' : 'Error'
        await expect(page.getByRole('listitem')).toHaveText([`first ${event}`, `second ${event}`])
        await expect(page.getByRole('button', { name: 'open' }).last()).toBeEnabled({ enabled: success })
        expect(errors).toEqual(['intentional subscriber error'])
    })
}

test('a shared ID collision reports once per mount and allows an explicit retry', async ({ page }) => {
    await page.route(sdkUrl, route => route.fulfill(sdk))
    await page.goto('/loader.html?id=root')
    const events = page.getByRole('listitem')
    await page.getByText('both').click()
    await expect(events).toHaveText(['first Error', 'second Error'])

    const second = page.getByRole('button', { name: 'second' })
    await second.click()
    await second.click()
    const failures = ['first Error', 'second Error', 'second Error']
    await expect(events).toHaveText(failures)
    await page.locator('div#root').evaluate(root => root.id = 'app')
    await page.getByText('recover').click()
    await expect(events).toHaveText([...failures, 'first ready 0', 'second ready 0'])
})

test('keyed replacement keeps the pending script and executes it once', async ({ page }) => {
    const load = await delaySdk(page)
    const script = page.locator('script#kakao-script')
    const pending = page.waitForRequest(sdkUrl)
    await page.getByText('first').click()
    await pending
    await script.evaluate(tag => tag.setAttribute('data-original', 'yes'))
    await page.getByText('replace').click()
    load.release()
    await expect(page.getByRole('listitem')).toHaveText(['second ready 0'])
    await expect(script).toHaveAttribute('data-original', 'yes')
    expect(await page.evaluate(() => (window as any).sdkRuns)).toBe(1)
    expect(load.requests()).toBe(1)
    await page.getByRole('button', { name: 'second' }).click()
    await expect(script).toHaveCount(0)
})

test('a pending SDK is shared and notifies only current subscribers with their latest callbacks', async ({ page }) => {
    const load = await delaySdk(page)
    const first = page.getByRole('button', { name: 'first' })
    const second = page.getByRole('button', { name: 'second' })
    const events = page.getByRole('listitem')
    const script = page.locator('script#kakao-script')

    await first.click()
    await expect(script).toHaveCount(1)
    await expect(page.getByRole('button', { name: 'open' })).toBeDisabled()
    await second.click()
    await first.click() // Unmount the original owner before the SDK finishes.
    await expect(script).toHaveCount(1)
    await first.click()
    await page.getByRole('button', { name: 'update' }).click()
    await expect(events).toHaveCount(0)

    load.release()
    await expect(events).toHaveCount(2)
    await expect(events.filter({ hasText: 'first ready 1' })).toHaveCount(1)
    await expect(events.filter({ hasText: 'second ready 1' })).toHaveCount(1)
    expect(load.requests()).toBe(1)

    await second.click()
    await expect(script).toHaveCount(1)
    await first.click()
    await expect(script).toHaveCount(0)
})

test('waits for a host-provided script and leaves it in place on unmount', async ({ page }) => {
    const load = await delaySdk(page)
    await page.evaluate(src => {
        const script = document.createElement('script')
        script.id = 'kakao-script'
        script.src = src
        script.dataset.owner = 'host'
        document.head.appendChild(script)
    }, sdkUrl)

    const toggle = page.getByRole('button', { name: 'first' })
    await toggle.click()
    await expect(page.getByRole('listitem')).toHaveCount(0)
    load.release()
    await expect(page.getByRole('listitem')).toHaveText(['first ready 0'])
    await toggle.click()
    await expect(page.locator('script#kakao-script[data-owner="host"]')).toHaveCount(1)
    expect(load.requests()).toBe(1)
})

test('reports a failed SDK load and retries on remount', async ({ page }) => {
    let requests = 0
    await page.route(sdkUrl, route => ++requests === 1 ? route.abort() : route.fulfill(sdk))
    await page.goto('/loader.html')
    const toggle = page.getByRole('button', { name: 'first' })
    const events = page.getByRole('listitem')
    await toggle.click()
    await expect(events).toHaveText(['first Error'])
    await toggle.click()
    await toggle.click()
    await expect(events).toHaveText(['first Error', 'first ready 0'])
    expect(requests).toBe(2)
})

test('StrictMode effect replay does not duplicate the load callback', async ({ page }) => {
    await page.route(sdkUrl, route => route.fulfill(sdk))
    await page.goto('/loader.html?strict')
    await page.getByRole('button', { name: 'first' }).click()
    await expect(page.getByRole('listitem')).toHaveText(['first ready 0'])
    await expect(page.locator('script#kakao-script')).toHaveCount(1)
})

test('a custom id is cleaned up after unmount, even during loading', async ({ page }) => {
    const load = await delaySdk(page, '?id=e2e-script')
    const toggle = page.getByRole('button', { name: 'first' })
    await toggle.click()
    await expect(page.locator('#e2e-script')).toHaveCount(1)
    await toggle.click()
    await expect(page.locator('#e2e-script')).toHaveCount(0)
    load.release()
})

test('removeScript false keeps a loaded tag and reuses the SDK', async ({ page }) => {
    const load = await delaySdk(page, '?keep')
    const toggle = page.getByRole('button', { name: 'first' })
    await toggle.click()
    load.release()
    await expect(page.getByRole('listitem')).toHaveCount(1)
    await toggle.click()
    await expect(page.locator('#kakao-script')).toHaveCount(1)
    await toggle.click()
    await expect(page.getByRole('listitem')).toHaveCount(2)
    expect(load.requests()).toBe(1)
})

test('a scriptId collision reports an error without removing unrelated DOM', async ({ page }) => {
    await page.goto('/loader.html?id=root')
    const toggle = page.getByRole('button', { name: 'first' })
    await toggle.click()
    await expect(page.getByRole('listitem')).toHaveText(['first Error'])
    await toggle.click()
    await expect(page.locator('div#root')).toBeVisible()
})

test('a script without a Postcode constructor shows an accessible error and can be retried', async ({ page }) => {
    let attempts = 0
    await page.route(sdkUrl, route => route.fulfill(++attempts === 1
        ? { ...sdk, body: 'window.kakao = { maps: {} }' } : sdk))
    await page.goto('/loader.html?defaultError')
    const toggle = page.getByRole('button', { name: 'first' })
    await toggle.click()
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page.getByRole('button', { name: 'open' })).toBeDisabled()
    await toggle.click()
    await toggle.click()
    await expect(page.getByRole('button', { name: 'open' })).toBeEnabled()
    await expect(page.getByRole('alert')).toHaveCount(0)
    expect(attempts).toBe(2)
})

test('reuses a pending host script with a different id', async ({ page }) => {
    const load = await delaySdk(page)
    await page.evaluate(src => {
        const host = document.createElement('script')
        host.src = src
        document.head.appendChild(host)
    }, sdkUrl)
    await page.getByRole('button', { name: 'first' }).click()
    load.release()
    await expect(page.getByRole('listitem')).toHaveText(['first ready 0'])
    await expect(page.locator('script#kakao-script')).toHaveCount(0)
    expect(load.requests()).toBe(1)
})

test('a preloaded SDK still works when another host script has the requested id', async ({ page }) => {
    await page.goto('/loader.html')
    await page.evaluate(() => {
        const host = document.createElement('script')
        host.id = 'kakao-script'
        host.src = 'data:text/javascript,void%200'
        document.head.appendChild(host)
        Object.assign(window, { daum: { Postcode: function () {} } })
    })
    const toggle = page.getByRole('button', { name: 'first' })
    await toggle.click()
    await expect(page.getByRole('listitem')).toHaveText(['first ready 0'])
    await expect(page.getByRole('button', { name: 'open' })).toBeEnabled()
    await toggle.click()
    await expect(page.locator('#kakao-script')).toHaveCount(1)
})

test('one remount recovers every widget from a shared failure', async ({ page }) => {
    let attempts = 0
    let fail!: () => void
    const gate = new Promise<void>(resolve => { fail = resolve })
    await page.route(sdkUrl, async route => {
        if (++attempts > 1) return route.fulfill(sdk)
        await gate
        await route.abort()
    })
    await page.goto('/loader.html')
    const toggle = (name: string) => page.getByRole('button', { name }).click()
    await toggle('first')
    await toggle('second')
    fail()
    const events = page.getByRole('listitem')
    await expect(events).toHaveText(['first Error', 'second Error'])
    await toggle('second')
    await toggle('second')
    await expect(events).toHaveText(['first Error', 'second Error', 'first ready 0', 'second ready 0'])
    await expect(page.locator('button:disabled')).toHaveCount(0)
    expect(attempts).toBe(2)
})

test('a host failure before mount times out, then retries without deleting the host tag', async ({ page }) => {
    await page.clock.install()
    let attempts = 0
    await page.route(sdkUrl, route => ++attempts === 1 ? route.abort() : route.fulfill(sdk))
    await page.goto('/loader.html')
    await page.evaluate(src => new Promise<void>(resolve => {
        const tag = document.createElement('script')
        tag.id = 'kakao-script'
        tag.src = src
        tag.onerror = () => resolve()
        document.head.appendChild(tag)
    }), sdkUrl)
    const toggle = page.getByRole('button', { name: 'first' })
    await toggle.click()
    await page.clock.fastForward(16000)
    await expect(page.getByRole('listitem')).toHaveText(['first Error'])
    await toggle.click()
    await toggle.click()
    await expect(page.getByRole('listitem')).toHaveText(['first Error', 'first ready 0'])
    await toggle.click()
    await expect(page.locator('#kakao-script')).toHaveCount(1)
    expect(attempts).toBe(2)
})

test('shares a protocol-relative host script on HTTP localhost', async ({ page }) => {
    const load = await delaySdk(page)
    let finish!: () => void
    const pending = new Promise<void>(resolve => { finish = resolve })
    await page.route(sdkUrl.replace('https:', 'http:'), async route => {
        await pending
        await route.fulfill(sdk)
    })
    await page.evaluate(src => {
        const tag = document.createElement('script')
        tag.src = src
        document.head.appendChild(tag)
    }, sdkUrl.slice('https:'.length))
    await page.getByRole('button', { name: 'first' }).click()
    await expect(page.getByRole('button', { name: 'open' })).toBeDisabled()
    finish()
    await expect(page.getByRole('listitem')).toHaveText(['first ready 0'])
    load.release()
    expect(load.requests()).toBe(0)
})

test('a retained request that finishes without a constructor can recover after unmount', async ({ page }) => {
    let finish!: () => void
    const pending = new Promise<void>(resolve => { finish = resolve })
    let attempts = 0
    await page.route(sdkUrl, async route => {
        if (++attempts > 1) return route.fulfill(sdk)
        await pending
        await route.fulfill({ ...sdk, body: 'window.kakao = {}' })
    })
    await page.goto('/loader.html?keep')
    const first = page.getByRole('button', { name: 'first' })
    await first.click()
    await expect(page.locator('#kakao-script')).toHaveCount(1)
    await first.click()
    finish()
    await expect(page.locator('#kakao-script')).toHaveCount(0)
    await first.click()
    await expect(page.getByRole('listitem')).toHaveText(['first ready 0'])
})

test('a hook retry recovers the component without remounting either consumer', async ({ page }) => {
    let attempts = 0
    let fail!: () => void
    const gate = new Promise<void>(resolve => { fail = resolve })
    await page.route(sdkUrl, async route => {
        if (++attempts > 1) return route.fulfill(sdk)
        await gate
        await route.abort()
    })
    await page.goto('/loader.html?hook', { waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: 'first' }).click()
    await expect(page.locator('output')).toHaveText('loading')
    fail()
    await expect(page.locator('output')).toHaveText('error')
    await page.getByText('retry').click()
    await expect(page.locator('output')).toHaveText('ready')
    await expect(page.getByRole('button', { name: 'open' })).toBeEnabled()
    await expect(page.getByRole('listitem')).toHaveText(['first Error', 'first ready 0'])
    expect(attempts).toBe(2)
})

test('default controls let the user retry without reloading the form', async ({ page }) => {
    let attempts = 0
    await page.route(sdkUrl, route => ++attempts === 1 ? route.abort() : route.fulfill(sdk))
    await page.goto('/loader.html?defaultError')
    await page.getByText('first').click()
    await page.getByRole('button', { name: '다시 시도' }).click()
    await expect(page.getByRole('button', { name: 'open' })).toBeEnabled()
    await expect(page.getByRole('alert')).toHaveCount(0)
})
