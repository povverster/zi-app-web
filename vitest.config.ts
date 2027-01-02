import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { appRelease } from './src/config/version.ts'
import packageJson from './package.json' with { type: 'json' }

export default defineConfig({
  plugins: [react()],
  define: { __APP_RELEASE__: JSON.stringify(appRelease(packageJson.version)) },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
    clearMocks: true,
  },
})
