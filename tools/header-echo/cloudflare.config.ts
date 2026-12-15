import { bindings, defineConfig } from 'cf/config'

export default defineConfig(({ mode }) => {
  const peer = mode === 'peer'
  return {
    worker: {
      name: peer ? 'chheader-check-peer' : 'chheader-check',
      entrypoint: 'worker.js',
      compatibilityDate: '2026-09-12',
      workersDev: true,
      previewUrls: false,
      domains: [peer ? 'headers-peer.kahwee.com' : 'headers.kahwee.com'],
      assets: { runWorkerFirst: true },
      env: { ASSETS: bindings.assets() },
      observability: { enabled: false },
      limits: { cpuMs: 10 },
    },
  }
})
