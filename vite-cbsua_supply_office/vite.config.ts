import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig(({ mode }) => {
  const publicEnvironment = loadEnv(mode, projectRoot, 'VITE_')
  const sensitivePublicKeys = Object.keys(publicEnvironment).filter(key =>
    /(?:^|_)(?:SECRET|PASSWORD|TOKEN|PRIVATE_KEY|API_KEY)(?:_|$)/i.test(key)
  )
  if (sensitivePublicKeys.length > 0) {
    throw new Error(`Sensitive values cannot use the VITE_ prefix: ${sensitivePublicKeys.join(', ')}`)
  }

  return {
    plugins: [react()],
    envPrefix: 'VITE_',
    build: {
      outDir: resolve(projectRoot, 'dist'),
      emptyOutDir: true,
      rollupOptions: {
        input: [resolve(projectRoot, 'index.html')],
      },
    },
    server: {
      proxy: {
        '/api': 'http://127.0.0.1:3001',
      },
    },
    preview: {
      proxy: {
        '/api': 'http://127.0.0.1:3001',
      },
    },
  }
})
