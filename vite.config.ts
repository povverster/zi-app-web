import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createApiProxy } from './src/config/proxy.ts'
import { appRelease } from './src/config/version.ts'
import packageJson from './package.json' with { type: 'json' }

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxy = createApiProxy(env.API_PROXY_TARGET ?? 'http://localhost:5050')
  return {
    plugins: [react(), tailwindcss()],
    define: {
      __APP_RELEASE__: JSON.stringify(
        appRelease(packageJson.version, env.APP_BUILD, env.APP_DATE),
      ),
    },
    // Cache the React runtime independently from application changes.
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'react-runtime',
                test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              },
            ],
          },
        },
      },
    },
    server: { host: 'localhost', port: 5173, strictPort: true, proxy },
    preview: { host: 'localhost', port: 4173, strictPort: true, proxy },
  }
})
