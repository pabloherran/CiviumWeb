import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      // La página simulada está en el mismo origen que la API para que jsdom
      // no haga la petición previa de CORS (OPTIONS), que el navegador real sí
      // resuelve con las cabeceras del backend.
      environmentOptions: { jsdom: { url: 'https://api.urvium.es/' } },
      setupFiles: ['./src/test/setup.ts'],
    },
  }),
)
