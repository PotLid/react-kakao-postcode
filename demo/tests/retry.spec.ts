import { expect, test } from '@playwright/test'
import { fileURLToPath } from 'node:url'

const sdk = fileURLToPath(new URL('../../e2e/fake-daum.js', import.meta.url))

for (const tab of ['embed', 'popup', 'theme']) {
  test(`${tab} shows progress and retries in place after an SDK error`, async ({ page }) => {
    let attempts = 0
    let fail!: () => void
    const firstRequest = new Promise<void>(resolve => { fail = resolve })
    await page.route('https://t1.kakaocdn.net/**', async route => {
      if (++attempts > 1) return route.fulfill({ path: sdk })
      await firstRequest
      return route.abort()
    })

    await page.goto('./')
    await page.locator(`#tab-${tab}`).click()
    const demo = page.locator('.playground-demo')
    if (tab === 'embed') {
      await expect(demo).toContainText('The first open')
      expect(attempts).toBe(0)
      await demo.getByRole('button', { name: 'open' }).click()
    }
    await expect(demo).toContainText('Loading Kakao Postcode')
    fail()
    await expect(demo.getByRole('button', { name: 'Retry' })).toBeVisible()
    await page.getByRole('button', { name: '한국어' }).click()
    await demo.getByRole('button', { name: '다시 시도' }).click()
    await demo.getByRole('button', { name: '열기' }).click()
    await expect(demo.getByRole('alert')).toHaveCount(0)
    await page.evaluate(() => (window as any).__postcodeCalls[0].triggerComplete({ zonecode: '01234' }))
    await expect(demo).toContainText('01234')
    expect(attempts).toBe(2)
  })
}
