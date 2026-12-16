import { fileURLToPath, URL } from 'node:url'
import { searchForWorkspaceRoot } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import wails from '@wailsio/runtime/plugins/vite'

export default defineConfig(({ mode }) => {
  const isDemoBuild = mode === 'demo'
  const isTest = mode === 'test'
  return {
    base: isDemoBuild ? './' : '/',
    build: isDemoBuild
      ? {
          outDir: '../website/public/app-demo',
          emptyOutDir: true,
        }
      : undefined,
    server: {
      host: '127.0.0.1',
      port: Number(process.env.WAILS_VITE_PORT) || 9245,
      strictPort: true,
      fs: {
        allow: [
          searchForWorkspaceRoot(fileURLToPath(new URL('.', import.meta.url))),
          fileURLToPath(new URL('../build/appicon.png', import.meta.url)),
        ],
      },
    },
    resolve: {
      alias: [
        { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
        {
          find: '@wailsio/runtime-real',
          replacement: fileURLToPath(new URL('./node_modules/@wailsio/runtime', import.meta.url)),
        },
        ...(isTest
          ? []
          : [
              {
                find: /^@wailsio\/runtime$/,
                replacement: fileURLToPath(new URL('./src/demo/wails-proxy.ts', import.meta.url)),
              },
            ]),
      ],
    },
    plugins: [tailwindcss(), react(), ...(isDemoBuild || !isTest ? [] : [wails('./bindings')])],
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test-setup.ts'],
      clearMocks: true,
      css: { include: [/highlight\.js\/styles\//] },
    },
  }
})
