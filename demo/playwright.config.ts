import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4322/react-kakao-postcode/'

export default defineConfig({
  testDir: './tests',
  use: { baseURL },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4322 --strictPort',
    url: baseURL,
  },
})
