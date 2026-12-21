import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from '@playwright/test'

const python =
  process.env.PYTHON ||
  [resolve('../.venv/Scripts/python.exe'), resolve('../.venv/bin/python')].find(existsSync) ||
  'python3'
const pythonCmd = /\s/.test(python) ? `"${python}"` : python

export default defineConfig({
  use: {
    baseURL: 'http://127.0.0.1:5198',
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  webServer: [
    {
      command: `${pythonCmd} -m uvicorn app.main:app --port 8123`,
      cwd: '../backend',
      url: 'http://127.0.0.1:8123/health',
      reuseExistingServer: true,
      env: { API_PORT: '8123' },
    },
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 5198',
      url: 'http://127.0.0.1:5198',
      reuseExistingServer: true,
      env: { API_PORT: '8123' },
    },
  ],
})
