import {
  defineConfig,
  loadEnv,
  type PreviewServer,
  type ViteDevServer,
} from 'vite';
import react from '@vitejs/plugin-react';
import { validationProxy } from './server/validation-proxy.ts';

export default defineConfig(({ mode }) => {
  function configure(server: ViteDevServer | PreviewServer) {
    const env = loadEnv(mode, server.config.root, 'JADE_');
    server.middlewares.use(
      '/validations',
      validationProxy(
        env.JADE_API_URL ?? 'http://127.0.0.1:3000',
        env.JADE_WEB_ALLOWED_IDS ?? '',
      ),
    );
  }

  return {
    plugins: [
      react(),
      {
        name: 'jade-local-validation',
        configureServer: configure,
        configurePreviewServer: configure,
      },
    ],
    server: {
      cors: false,
      fs: { allow: ['.', '../../packages/schemas/dist', '../../node_modules'] },
    },
    preview: { cors: false },
  };
});
